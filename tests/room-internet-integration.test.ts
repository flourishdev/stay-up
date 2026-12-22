import { createServer } from "node:net";
import { matchMaker } from "@colyseus/core";
import { pack } from "msgpackr";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startRoomServer } from "../apps/server/src/room-server";
import { version } from "../packages/shared/room";

describe("internet room controls on a loopback test listener", () => {
  let service: Awaited<ReturnType<typeof startRoomServer>>;
  let port: number;
  let failNext = true;
  let now = 0;
  const origin = "https://stayup.flourishdev.com";

  beforeAll(async () => {
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const address = probe.address();
    if (!address || typeof address === "string")
      throw new Error("Missing test port");
    port = address.port;
    await new Promise<void>((resolve, reject) =>
      probe.close((error) => (error ? reject(error) : resolve())),
    );
    service = await startRoomServer(
      {
        bindAddress: "127.0.0.1",
        port,
        origins: [origin],
        hosts: [`127.0.0.1:${port}`],
        lan: false,
        internet: true,
        idleMs: 900000,
        maxRooms: 1,
      },
      {
        now: () => now,
        beforeRoomPrivate: () => {
          if (failNext) {
            failNext = false;
            throw new Error("Synthetic failure");
          }
        },
      },
    );
  });

  afterAll(async () => {
    await service?.shutdown();
  });

  it("recovers a slot after creation failure, rejects concurrent excess, and frees it after disposal", async () => {
    const create = () =>
      fetch(`http://127.0.0.1:${port}/matchmake/create/house`, {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({ version }),
      });
    expect((await create()).ok).toBe(false);
    const responses = await Promise.all(Array.from({ length: 5 }, create));
    const successful = responses.filter((response) => response.ok);
    expect(successful).toHaveLength(1);
    const body = await successful[0].json();
    const room = matchMaker.getLocalRoomById(body.roomId);
    expect(room).toBeDefined();
    await room.disconnect();
    const next = await create();
    expect(next.ok).toBe(true);
    await matchMaker.getLocalRoomById((await next.json()).roomId).disconnect();
  });

  it("warns and resets on gameplay, warns a late joiner, and closes on expiry", async () => {
    const request = async (path: string) => {
      const response = await fetch(
        `http://127.0.0.1:${port}/matchmake/${path}`,
        {
          method: "POST",
          headers: { origin, "content-type": "application/json" },
          body: JSON.stringify({ version }),
        },
      );
      expect(response.ok).toBe(true);
      return response.json();
    };
    const connect = async (reservation: {
      processId: string;
      roomId: string;
      sessionId: string;
    }) => {
      const socket = new WebSocket(
        `ws://127.0.0.1:${port}/${reservation.processId}/${reservation.roomId}?sessionId=${reservation.sessionId}`,
        { headers: { origin } },
      );
      const messages: Buffer[] = [];
      socket.on("message", (data) => {
        const buffer = Buffer.from(data as Buffer);
        if (buffer[0] === 10) socket.send(Buffer.from([10]));
        messages.push(buffer);
      });
      await vi.waitFor(() =>
        expect(messages.some((m) => m[0] === 10)).toBe(true),
      );
      return { socket, messages };
    };
    const reservation = await request("create/house");
    const first = await connect(reservation);
    now = 840000;
    await vi.waitFor(() =>
      expect(first.messages.some((m) => m.includes("idle-warning"))).toBe(true),
    );
    first.socket.send(
      Buffer.concat([
        Buffer.from([13, 166]),
        Buffer.from("intent"),
        Buffer.from(pack({ type: "move", seq: 1, x: 1, y: 0 })),
      ]),
    );
    await vi.waitFor(() =>
      expect(first.messages.some((m) => m.includes("idle-active"))).toBe(true),
    );
    now += 840000;
    const second = await connect(
      await request(`joinById/${reservation.roomId}`),
    );
    await vi.waitFor(() =>
      expect(second.messages.some((m) => m.includes("idle-warning"))).toBe(
        true,
      ),
    );
    now += 60000;
    await vi.waitFor(() =>
      expect(first.messages.some((m) => m.includes("idle-expired"))).toBe(true),
    );
    await vi.waitFor(() =>
      expect(matchMaker.getLocalRoomById(reservation.roomId)).toBeUndefined(),
    );
    first.socket.terminate();
    second.socket.terminate();
  });

  it("allows legitimate preflight but bounds repeated preflight requests", async () => {
    const statuses: number[] = [];
    for (let i = 0; i < 45; i++) {
      const response = await fetch(
        `http://127.0.0.1:${port}/matchmake/create/house`,
        {
          method: "OPTIONS",
          headers: { origin, "access-control-request-method": "POST" },
        },
      );
      statuses.push(response.status);
    }
    expect(statuses.some((status) => status >= 200 && status < 300)).toBe(true);
    expect(statuses.at(-1)).toBe(429);
    const reconnectPreflight = await fetch(
      `http://127.0.0.1:${port}/matchmake/reconnect/AAAAAA`,
      {
        method: "OPTIONS",
        headers: { origin, "access-control-request-method": "POST" },
      },
    );
    expect(reconnectPreflight.status).toBe(429);
    const reconnect = await fetch(
      `http://127.0.0.1:${port}/matchmake/reconnect/AAAAAA`,
      {
        method: "POST",
        headers: { origin, "content-type": "application/json" },
        body: JSON.stringify({ reconnectionToken: "synthetic" }),
      },
    );
    expect(reconnect.status).not.toBe(429);
  });
});
