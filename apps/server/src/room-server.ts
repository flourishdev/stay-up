import { createServer } from "node:http";
import {
  Server,
  Room,
  CloseCode,
  ClientState,
  type Client,
  ServerError,
} from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { World } from "./world";
import {
  Admission,
  InternetAdmission,
  allocateCode,
  compatible,
  reserveRoomCode,
} from "./admission";
import { FixedClock } from "../../../packages/shared/room";
import type { RoomNetworkConfig } from "./network-config";
import { RoomIdleTimeout } from "./idle-room";
import { ReconnectDeadlines } from "./reconnect-deadlines";

export async function startRoomServer(
  network: RoomNetworkConfig,
  hooks: { beforeRoomPrivate?: () => void; now?: () => number } = {},
) {
  const codes = new Set<string>();
  class House extends Room {
    world = new World();
    fixed = new FixedClock();
    closing = false;
    reconnectDeadlines = new ReconnectDeadlines(hooks.now);
    idle = network.internet
      ? new RoomIdleTimeout({ idleMs: network.idleMs, now: hooks.now })
      : undefined;
    idleWarned = false;
    private allocatedCode?: string;
    expireReservations() {
      const expired = this.reconnectDeadlines.expire();
      for (const id of expired) this.world.remove(id);
      if (
        expired.length &&
        !this.world.order.length &&
        [...this.world.seats.values()].every((seat) => seat.bot) &&
        !this.closing
      ) {
        this.closing = true;
        void this.disconnect();
      }
    }
    checkIdle() {
      this.expireReservations();
      if (!this.idle || this.closing) return !this.closing;
      const status = this.idle.status();
      if (status.kind === "expired") {
        this.closing = true;
        this.broadcast("idle-expired", {});
        void this.disconnect();
        return false;
      }
      if (status.kind === "warning" && !this.idleWarned) {
        this.idleWarned = true;
        this.broadcast("idle-warning", { remainingMs: status.remainingMs });
      }
      return true;
    }
    async onCreate() {
      try {
        this.allocatedCode = network.internet
          ? reserveRoomCode(codes, network.maxRooms ?? 1)
          : allocateCode(codes);
      } catch {
        throw new ServerError(503, "Room unavailable");
      }
      this.roomId = this.allocatedCode;
      try {
        this.maxClients = 8;
        this.maxMessagesPerSecond = 50;
        hooks.beforeRoomPrivate?.();
        await this.setPrivate(true);
        this.onMessage("intent", (client, value: unknown) => {
          if (client.state !== ClientState.JOINED || !this.checkIdle()) return;
          const accepted = this.world.command(client.sessionId, value);
          if (this.idle?.recordHumanInput(value, accepted) && this.idleWarned) {
            this.idleWarned = false;
            this.broadcast("idle-active", {});
          }
          if (!accepted) client.send("denied", true);
        });
        this.setSimulationInterval(
          (ms) => this.fixed.advance(ms, () => this.world.step()),
          10,
        );
        this.clock.setInterval(() => {
          if (!this.checkIdle()) return;
          for (const c of this.clients) {
            if (
              c.state !== ClientState.JOINED ||
              !this.world.seats.get(c.sessionId)?.online
            )
              continue;
            if (
              "bufferedAmount" in c.ref &&
              typeof c.ref.bufferedAmount === "number" &&
              c.ref.bufferedAmount > 65536
            ) {
              c.leave(CloseCode.MAY_TRY_RECONNECT);
              continue;
            }
            c.send("view", this.world.view(c.sessionId));
          }
        }, 50);
      } catch (error) {
        codes.delete(this.allocatedCode);
        this.allocatedCode = undefined;
        throw error;
      }
    }
    onAuth(_client: Client, options: unknown) {
      return (
        this.checkIdle() &&
        compatible(options) &&
        (this.world.seats.size < 8 || this.world.bots.length > 0) &&
        (!this.world.seats.size || !!this.world.order.length)
      );
    }
    guardHandshake(c: Client) {
      this.clock.setTimeout(() => {
        if (this.clients.includes(c) && c.state !== ClientState.JOINED)
          c.leave(CloseCode.MAY_TRY_RECONNECT);
      }, 5000);
    }
    warnAfterHandshake(c: Client, attempts = 0) {
      if (!this.idle || this.closing || !this.clients.includes(c)) return;
      if (c.state !== ClientState.JOINED) {
        if (attempts < 100)
          this.clock.setTimeout(
            () => this.warnAfterHandshake(c, attempts + 1),
            50,
          );
        return;
      }
      const status = this.idle.status();
      if (status.kind === "expired") this.checkIdle();
      else if (status.kind === "warning")
        c.send("idle-warning", { remainingMs: status.remainingMs });
    }
    onJoin(c: Client) {
      this.guardHandshake(c);
      if (!this.checkIdle() || !this.world.join(c.sessionId))
        throw new ServerError(403, "Unavailable");
      this.warnAfterHandshake(c);
    }
    onDrop(c: Client) {
      if (!this.world.seats.has(c.sessionId) || this.closing) return;
      this.world.drop(c.sessionId);
      this.reconnectDeadlines.reserve(c.sessionId);
      this.allowReconnection(c, 60).catch(() => {});
    }
    onReconnect(c: Client) {
      this.guardHandshake(c);
      if (!this.checkIdle() || !this.world.resume(c.sessionId))
        throw new ServerError(403, "Unavailable");
      this.reconnectDeadlines.remove(c.sessionId);
      this.warnAfterHandshake(c);
    }
    onLeave(c: Client) {
      this.reconnectDeadlines.remove(c.sessionId);
      const seat = this.world.seats.get(c.sessionId);
      if (!seat) return;
      const deliberate = seat.online;
      this.world.remove(c.sessionId);
      if (
        !this.world.order.length &&
        !this.closing &&
        (deliberate || this.world.seats.size === this.world.bots.length)
      ) {
        this.closing = true;
        void this.disconnect();
      }
    }
    onDispose() {
      if (this.allocatedCode) codes.delete(this.allocatedCode);
      this.allocatedCode = undefined;
    }
  }

  const inner = createServer();
  const quiet = () => {};
  const server = new Server({
    transport: new WebSocketTransport({ server: inner, maxPayload: 1024 }),
    greet: false,
    gracefullyShutdown: false,
    logger: {
      info: quiet,
      debug: quiet,
      warn: quiet,
      error: () => console.error("Room request failed."),
    },
  });
  server.define("house", House);
  await server.serverless();
  const { origins, port } = network;
  const admissions = new Admission(origins),
    internetAdmissions = new InternetAdmission(origins),
    upgrades = new Admission(origins);
  let shuttingDown = false;
  const http = createServer(
    network.internet ? { connectionsCheckingInterval: 1000 } : {},
    (req, res) => {
      if (shuttingDown) return res.writeHead(503).end();
      if (!network.hosts.includes(req.headers.host ?? ""))
        return res.writeHead(403).end();
      if (req.url === "/health" && req.method === "GET")
        return res.end("ready");
      if (
        !/^\/matchmake\/(create\/house|(?:joinById|reconnect)\/[A-HJ-NP-Z2-9]{6})$/.test(
          req.url ?? "",
        ) ||
        !["OPTIONS", "POST"].includes(req.method ?? "") ||
        req.headers["transfer-encoding"] ||
        req.headers["content-encoding"] ||
        !origins.includes(req.headers.origin ?? "")
      )
        return res.writeHead(403).end();
      if (
        req.method === "POST" ||
        (network.internet && req.method === "OPTIONS")
      ) {
        const size =
          req.method === "OPTIONS" ? 0 : Number(req.headers["content-length"]);
        const now = performance.now();
        const route =
          req.method === "OPTIONS"
            ? "preflight"
            : req.url?.startsWith("/matchmake/reconnect/")
              ? "reconnect"
              : req.url?.startsWith("/matchmake/create/")
                ? "create"
                : "join";
        const allowed = network.internet
          ? internetAdmissions.allow(req.headers.origin, size, now, route)
          : admissions.allow(req.headers.origin, size, now);
        if (!allowed) return res.writeHead(429).end();
      }
      if (req.method === "OPTIONS") return inner.emit("request", req, res);
      const chunks: Buffer[] = [];
      req.on("error", () => res.destroy());
      req.on("data", (chunk) => chunks.push(chunk));
      req.on("end", () => {
        if (shuttingDown) return res.writeHead(503).end();
        let body: unknown;
        try {
          body = JSON.parse(Buffer.concat(chunks).toString());
        } catch {
          return res.writeHead(400).end();
        }
        const resume = req.url?.startsWith("/matchmake/reconnect/");
        const valid = resume
          ? body &&
            typeof body === "object" &&
            Object.keys(body).length === 1 &&
            "reconnectionToken" in body &&
            typeof body.reconnectionToken === "string" &&
            /^[a-zA-Z0-9_-]{1,128}$/.test(body.reconnectionToken)
          : compatible(body);
        if (!valid) return res.writeHead(400).end();
        Object.assign(req, { body });
        inner.emit("request", req, res);
      });
    },
  );
  http.maxConnections = 64;
  if (network.internet) {
    // Bound incomplete requests; these are separate from WebSocket lifetimes.
    http.requestTimeout = 10_000;
    http.headersTimeout = 10_000;
  }
  http.on("upgrade", (req, socket, head) => {
    if (
      shuttingDown ||
      !network.hosts.includes(req.headers.host ?? "") ||
      !upgrades.allow(req.headers.origin, head.length, performance.now()) ||
      !/^\/[\w-]+\/[A-HJ-NP-Z2-9]{6}\?/.test(req.url ?? "")
    )
      return socket.destroy();
    inner.emit("upgrade", req, socket, head);
  });
  await new Promise<void>((resolve, reject) => {
    http.once("error", reject);
    http.listen(port, network.bindAddress, () => {
      http.off("error", reject);
      resolve();
    });
  });

  let shutdownPromise: Promise<void> | undefined;
  function shutdown(): Promise<void> {
    if (shutdownPromise) return shutdownPromise;
    shuttingDown = true;
    shutdownPromise = (async () => {
      const drains = await Promise.allSettled([
        new Promise<void>((resolve, reject) => {
          http.close((error) => (error ? reject(error) : resolve()));
        }),
        server.gracefullyShutdown(false),
      ]);
      if (drains.some((drain) => drain.status === "rejected")) {
        console.error("Room shutdown failed.");
        process.exitCode = 1;
      }
    })();
    return shutdownPromise;
  }
  return { http, shutdown };
}
