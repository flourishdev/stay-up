import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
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
import { Admission, allocateCode, compatible } from "./admission";
import { FixedClock } from "../../../packages/shared/room";
import { roomNetworkConfig } from "./network-config";

const codes = new Set<string>();
class House extends Room {
  world = new World();
  fixed = new FixedClock();
  closing = false;
  async onCreate() {
    this.roomId = allocateCode(codes);
    this.maxClients = 8;
    this.maxMessagesPerSecond = 50;
    await this.setPrivate(true);
    this.onMessage("intent", (client, value: unknown) => {
      if (client.state !== ClientState.JOINED) return;
      if (!this.world.command(client.sessionId, value))
        client.send("denied", true);
    });
    this.setSimulationInterval(
      (ms) => this.fixed.advance(ms, () => this.world.step()),
      10,
    );
    this.clock.setInterval(() => {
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
  }
  onAuth(_client: Client, options: unknown) {
    return (
      !this.closing &&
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
  onJoin(c: Client) {
    this.guardHandshake(c);
    if (this.closing || !this.world.join(c.sessionId))
      throw new ServerError(403, "Unavailable");
  }
  onDrop(c: Client) {
    if (!this.world.seats.has(c.sessionId) || this.closing) return;
    this.world.drop(c.sessionId);
    this.allowReconnection(c, 60).catch(() => {});
  }
  onReconnect(c: Client) {
    this.guardHandshake(c);
    if (this.closing || !this.world.resume(c.sessionId))
      throw new ServerError(403, "Unavailable");
  }
  onLeave(c: Client) {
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
    codes.delete(this.roomId);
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
const localIPv4 = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);
const network = roomNetworkConfig(process.env, localIPv4);
const { origins, port } = network;
const admissions = new Admission(origins),
  upgrades = new Admission(origins);
const http = createServer((req, res) => {
  if (!network.hosts.includes(req.headers.host ?? ""))
    return res.writeHead(403).end();
  if (req.url === "/health" && req.method === "GET") return res.end("ready");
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
    req.method === "POST" &&
    !admissions.allow(
      req.headers.origin,
      Number(req.headers["content-length"]),
      performance.now(),
    )
  )
    return res.writeHead(429).end();
  if (req.method === "OPTIONS") return inner.emit("request", req, res);
  const chunks: Buffer[] = [];
  req.on("error", () => res.destroy());
  req.on("data", (chunk) => chunks.push(chunk));
  req.on("end", () => {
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
});
http.maxConnections = 64;
http.on("upgrade", (req, socket, head) => {
  if (
    !network.hosts.includes(req.headers.host ?? "") ||
    !upgrades.allow(req.headers.origin, head.length, performance.now()) ||
    !/^\/[\w-]+\/[A-HJ-NP-Z2-9]{6}\?/.test(req.url ?? "")
  )
    return socket.destroy();
  inner.emit("upgrade", req, socket, head);
});
http.listen(port, network.bindAddress, () =>
  console.log("Private rooms ready on", network.bindAddress, "port", port),
);
