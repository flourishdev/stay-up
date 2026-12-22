import { connect as connectTcp, createServer } from "node:net";
import { once } from "node:events";
import { matchMaker } from "@colyseus/core";
import WebSocket from "ws";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { startRoomServer } from "../apps/server/src/room-server";
import { version } from "../packages/shared/room";

describe("room reconnect and shutdown lifecycle", () => {
  const origin = "https://stayup.flourishdev.com";
  let service: Awaited<ReturnType<typeof startRoomServer>>;
  let port: number;
  let now = 0;

  beforeAll(async () => {
    const probe = createServer();
    await new Promise<void>((resolve) => probe.listen(0, "127.0.0.1", resolve));
    const address = probe.address();
    if (!address || typeof address === "string")
      throw new Error("Missing port");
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
      { now: () => now },
    );
  });
  afterAll(async () => {
    await service?.shutdown();
  });

  async function request(path: string, body: unknown) {
    return fetch(`http://127.0.0.1:${port}/matchmake/${path}`, {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  }
  async function connect(
    reservation: {
      processId: string;
      roomId: string;
      sessionId: string;
      reconnectionToken?: string;
    },
    label: string,
  ) {
    const params = new URLSearchParams({ sessionId: reservation.sessionId });
    if (reservation.reconnectionToken)
      params.set("reconnectionToken", reservation.reconnectionToken);
    const socket = new WebSocket(
      `ws://127.0.0.1:${port}/${reservation.processId}/${reservation.roomId}?${params}`,
      { headers: { origin } },
    );
    let token = "";
    let closeCode = 0;
    socket.on("close", (code) => {
      closeCode = code;
    });
    socket.on("message", (data) => {
      const message = Buffer.from(data as Buffer);
      if (message[0] === 10) {
        token = message.subarray(2, 2 + message[1]).toString();
        socket.send(Buffer.from([10]));
      }
    });
    await vi.waitFor(() =>
      expect({ label, tokenReceived: !!token, closeCode }).toEqual({
        label,
        tokenReceived: true,
        closeCode: 0,
      }),
    );
    return { socket, token };
  }

  it("permits an in-time reconnect but rejects a reservation after absolute expiry", async () => {
    const created = await request("create/house", { version });
    expect(created.ok).toBe(true);
    const hostReservation = await created.json();
    const host = await connect(hostReservation, "host");
    const otherResponse = await request(`joinById/${hostReservation.roomId}`, {
      version,
    });
    const otherReservation = await otherResponse.json();
    const other = await connect(otherReservation, "other");
    const room = matchMaker.getLocalRoomById(
      hostReservation.roomId,
    ) as unknown as {
      world: { seats: Map<string, { online: boolean }> };
      clock: {
        delayed: Array<{ time: number; pause(): void; resume(): void }>;
      };
    };
    host.socket.terminate();
    await vi.waitFor(() =>
      expect(room.world.seats.get(hostReservation.sessionId)?.online).toBe(
        false,
      ),
    );
    now = 59999;
    const reconnect = await request(`reconnect/${hostReservation.roomId}`, {
      reconnectionToken: host.token,
    });
    expect(reconnect.ok).toBe(true);
    const reconnectReservation = await reconnect.json();
    reconnectReservation.reconnectionToken = host.token;
    const rejoined = await connect(reconnectReservation, "rejoined");
    await vi.waitFor(() =>
      expect(room.world.seats.get(hostReservation.sessionId)?.online).toBe(
        true,
      ),
    );
    rejoined.socket.terminate();
    await vi.waitFor(() =>
      expect(room.world.seats.get(hostReservation.sessionId)?.online).toBe(
        false,
      ),
    );
    // Pause the actual periodic cleanup callback while leaving the rest of the
    // Colyseus clock active, modeling suspension until an incoming request.
    const cleanupCallbacks = room.clock.delayed.filter(
      (timer) => timer.time === 50,
    );
    expect(cleanupCallbacks).toHaveLength(1);
    cleanupCallbacks[0].pause();
    try {
      now += 60000;
      expect(room.world.seats.has(hostReservation.sessionId)).toBe(true);
      const late = await request(`reconnect/${hostReservation.roomId}`, {
        reconnectionToken: rejoined.token,
      });
      if (late.ok) {
        const staleReservation = await late.json();
        const params = new URLSearchParams({
          sessionId: staleReservation.sessionId,
          reconnectionToken: rejoined.token,
        });
        const staleSocket = new WebSocket(
          `ws://127.0.0.1:${port}/${staleReservation.processId}/${staleReservation.roomId}?${params}`,
          { headers: { origin } },
        );
        let closed = false;
        let joined = false;
        staleSocket.on("error", () => {});
        staleSocket.on("close", () => {
          closed = true;
        });
        staleSocket.on("message", (data) => {
          if (Buffer.from(data as Buffer)[0] === 10) joined = true;
        });
        await vi.waitFor(() => expect(closed).toBe(true));
        expect(joined).toBe(false);
      }
      expect(room.world.seats.has(hostReservation.sessionId)).toBe(false);
    } finally {
      cleanupCallbacks[0].resume();
    }
    expect(room.world.seats.has(hostReservation.sessionId)).toBe(false);
    expect(room.world.seats.get(otherReservation.sessionId)?.online).toBe(true);
    other.socket.terminate();
    await vi.waitFor(() =>
      expect(room.world.seats.get(otherReservation.sessionId)?.online).toBe(
        false,
      ),
    );
    now += 60000;
    await vi.waitFor(() =>
      expect(Boolean(matchMaker.getLocalRoomById(hostReservation.roomId))).toBe(
        false,
      ),
    );
  });

  it("stops accepting requests and tolerates repeated shutdown", async () => {
    const response = await request("create/house", { version });
    expect(response.ok).toBe(true);
    const reservation = await response.json();
    const client = await connect(reservation, "shutdown");
    let closed = false;
    client.socket.on("close", () => {
      closed = true;
    });
    const requestReceived = once(service.http, "request");
    const pendingRequest = connectTcp(port, "127.0.0.1");
    let responseText = "";
    pendingRequest.on("error", () => {});
    pendingRequest.on("data", (data) => {
      responseText += data.toString();
    });
    await once(pendingRequest, "connect");
    const requestBody = JSON.stringify({ version });
    pendingRequest.write(
      `POST /matchmake/create/house HTTP/1.1\r\nHost: 127.0.0.1:${port}\r\nOrigin: ${origin}\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(requestBody)}\r\n\r\n${requestBody[0]}`,
    );
    await requestReceived;
    const firstShutdown = service.shutdown();
    const secondShutdown = service.shutdown();
    let settled = false;
    void secondShutdown.then(() => {
      settled = true;
    });
    await new Promise<void>((resolve) => setImmediate(resolve));
    expect(settled).toBe(false);
    pendingRequest.write(requestBody.slice(1));
    await vi.waitFor(() => expect(responseText).toMatch(/^HTTP\/1\.1 503 /));
    pendingRequest.destroy();
    await secondShutdown;
    expect(Boolean(matchMaker.getLocalRoomById(reservation.roomId))).toBe(
      false,
    );
    await firstShutdown;
    await vi.waitFor(() => expect(closed).toBe(true));
    expect(Boolean(matchMaker.getLocalRoomById(reservation.roomId))).toBe(
      false,
    );
    await expect(request("create/house", { version })).rejects.toThrow();
  });
});
