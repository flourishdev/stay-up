// Isolated feasibility harness. This is not a production server or protocol.
import { registerHooks } from "node:module";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { performance } from "node:perf_hooks";
import { randomBytes } from "node:crypto";
import assert from "node:assert/strict";
import { Server, Room, matchMaker } from "@colyseus/core";
import { WebSocketTransport } from "@colyseus/ws-transport";
import { Client } from "@colyseus/sdk";
import { WebSocket, WebSocketServer } from "ws";

// Temporary loader only: the existing browser TS/JSON imports need a real
// shared package/build before they can be used directly by a Node server.
registerHooks({
  resolve(specifier, context, next) {
    if (
      context.parentURL?.includes("/apps/game/src/") &&
      specifier.startsWith("./") &&
      !specifier.endsWith(".json") &&
      !specifier.endsWith(".ts")
    )
      specifier += ".ts";
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.includes("/apps/game/src/house-data/") && url.endsWith(".json"))
      return {
        format: "module",
        source: `export default ${readFileSync(new URL(url), "utf8")}`,
        shortCircuit: true,
      };
    return next(url, context);
  },
});
const base = new URL("../../apps/game/src/", import.meta.url);
const { houseGeometry } = await import(new URL("house-geometry.ts", base));
const { houseStaticSightBlockers, houseActiveSightBlockers, houseCanSee } =
  await import(new URL("house-visibility.ts", base));
const { houseDoors, initialHouseDoorStates, toggleHouseDoor } = await import(
  new URL("house-doors.ts", base)
);
// Fake sentinels demonstrate the SDK's transport behavior without exposing
// an actual credential. This is a design mismatch, not a production deployment.
const endpointProbe = new Client("http://127.0.0.1:2567").buildEndpoint(
  { processId: "probe", roomId: "probe" },
  { sessionId: "fake-session", reconnectionToken: "fake-token" },
);
assert.equal(
  new URL(endpointProbe).searchParams.get("reconnectionToken"),
  "fake-token",
);
console.log(
  "FINDING: tested Colyseus SDK places reconnect token in the WebSocket URL",
);
const staticBlockers = houseStaticSightBlockers(houseGeometry);
const positions = [
  { x: 2425, y: 1800 },
  { x: 2550, y: 1800 },
  { x: 2390, y: 1760 },
  { x: 2580, y: 1760 },
  { x: 2380, y: 1840 },
  { x: 2600, y: 1840 },
  { x: 2350, y: 1800 },
  { x: 2630, y: 1800 },
];
let door = initialHouseDoorStates(houseDoors);
let actors = [];
let sent = 0;
let bytes = 0;
function projection(index, round) {
  const blocks = houseActiveSightBlockers(staticBlockers, houseDoors, door, 1);
  return {
    round,
    players: actors.filter((actor) =>
      houseCanSee(actors[index], actor, blocks),
    ),
  };
}
function record(value) {
  sent++;
  bytes += Buffer.byteLength(JSON.stringify(value));
  return value;
}
function durationStats(values) {
  const sorted = [...values].sort((a, b) => a - b);
  return {
    medianMs: sorted[Math.floor(sorted.length * 0.5)],
    p95Ms: sorted[Math.floor(sorted.length * 0.95)],
    maxMs: sorted.at(-1),
  };
}

class EvaluationRoom extends Room {
  drops = 0;
  async onCreate() {
    await this.setPrivate(true);
    this.maxClients = 8;
  }
  onDrop(client) {
    this.drops++;
    this.allowReconnection(client, 3).catch(() => {});
  }
}

async function until(condition, label) {
  const deadline = performance.now() + 2500;
  while (!condition()) {
    if (performance.now() > deadline) throw new Error(`Timed out: ${label}`);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
}

async function runColyseus(count) {
  const http = createServer();
  const server = new Server({
    transport: new WebSocketTransport({ server: http }),
    greet: false,
    gracefullyShutdown: false,
  });
  server.define("evaluation", EvaluationRoom);
  const rooms = [];
  try {
    await server.listen(0, "127.0.0.1");
    const url = `http://127.0.0.1:${http.address().port}`;
    const first = await new Client(url).create("evaluation");
    rooms.push(first);
    await assert.rejects(new Client(url).join("evaluation"));
    for (let i = 1; i < count; i++)
      rooms.push(await new Client(url).joinById(first.roomId));
    const serverRoom = matchMaker.getLocalRoomById(first.roomId);
    const result = await exercise(
      "colyseus",
      rooms,
      async (index, type, value) => {
        if (!serverRoom) throw new Error("Local room lookup unavailable");
        const recipient = serverRoom.clients.find(
          (client) => client.sessionId === rooms[index].sessionId,
        );
        recipient.send(type, record(value));
      },
    );
    if (count === 2) {
      // Test a fresh snapshot after the doorway changes while disconnected.
      const original = rooms[1];
      const token = original.reconnectionToken;
      original.reconnection.enabled = false;
      original.connection.close();
      await until(() => serverRoom.drops >= 1, "first drop");
      door = toggleHouseDoor(initialHouseDoorStates(houseDoors), "space", 0);
      await assert.rejects(
        new Client(url).reconnect(`${first.roomId}:invalid`),
      );
      let resumed = await new Client(url).reconnect(token);
      assert.equal(resumed.sessionId, original.sessionId);
      assert.notEqual(resumed.reconnectionToken, token);
      const fresh = resumed.reconnectionToken;
      const received = new Promise((resolve, reject) => {
        const timeout = setTimeout(
          () => reject(new Error("Reconnect view timed out")),
          2500,
        );
        resumed.onMessage("view", (value) => {
          clearTimeout(timeout);
          resolve(value);
        });
      });
      const frames = [];
      resumed.connection.transport.ws.addEventListener("message", (event) =>
        frames.push(Buffer.from(event.data)),
      );
      const recipient = serverRoom.clients.find(
        (client) => client.sessionId === resumed.sessionId,
      );
      recipient.send("view", projection(1, 999));
      const view = await received;
      assert.deepEqual(view, projection(1, 999));
      assert.equal(
        view.players.some((actor) => actor.id === "child-1"),
        true,
      );
      assert.equal(
        view.players.some((actor) => actor.id === "child-0"),
        false,
      );
      assert.equal(Buffer.concat(frames).includes("child-0"), false);
      resumed.reconnection.enabled = false;
      resumed.connection.close();
      await until(() => serverRoom.drops >= 2, "second drop");
      await assert.rejects(new Client(url).reconnect(token));
      const attempts = await Promise.allSettled([
        new Client(url).reconnect(fresh),
        new Client(url).reconnect(fresh),
      ]);
      const accepted = attempts.filter(
        (attempt) => attempt.status === "fulfilled",
      );
      for (const attempt of accepted) rooms.push(attempt.value);
      assert.equal(
        accepted.length,
        1,
        "exactly one simultaneous reconnect should succeed",
      );
      resumed = accepted[0].value;
      assert.equal(resumed.sessionId, original.sessionId);
      rooms[1] = resumed;
      const afterRace = [];
      resumed.onMessage("view", (value) => afterRace.push(value));
      const winner = serverRoom.clients.find(
        (client) => client.sessionId === resumed.sessionId,
      );
      assert.ok(winner, "winning reconnect remains in the room");
      winner.send("view", projection(1, 1000));
      await until(
        () => afterRace.length > 0,
        "view following competing reconnect",
      );
      assert.deepEqual(afterRace[0], projection(1, 1000));
      assert.equal(
        afterRace[0].players.some((actor) => actor.id === "child-0"),
        false,
      );
      result.reconnect =
        "identity, fresh filtered view, rotated token, replay and competing reconnect checks passed";
    }
    return result;
  } finally {
    await Promise.allSettled([...new Set(rooms)].map((room) => room.leave()));
    await server.gracefullyShutdown(false);
  }
}

async function runWs(count) {
  const sockets = [];
  const peers = [];
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve) => server.once("listening", resolve));
  server.on("connection", (socket) => peers.push(socket));
  try {
    for (let i = 0; i < count; i++) {
      const socket = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
      await new Promise((resolve, reject) => {
        socket.once("open", resolve);
        socket.once("error", reject);
      });
      sockets.push(socket);
    }
    return await exercise("ws", sockets, async (index, type, value) => {
      peers[index].send(JSON.stringify({ type, data: record(value) }));
    });
  } finally {
    for (const socket of sockets) socket.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

// Minimal local reconnect experiment, not an admission or security design.
async function wsReconnectCheck() {
  const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
  await new Promise((resolve) => server.once("listening", resolve));
  let token = randomBytes(32).toString("hex");
  let active = false;
  let initialized = false;
  server.on("connection", (socket) => {
    let owned = false;
    socket.on("close", () => {
      if (owned) active = false;
    });
    socket.on("message", (raw) => {
      const request = JSON.parse(raw.toString());
      if (request.type === "join" && !active && !initialized) {
        active = true;
        initialized = true;
        owned = true;
        socket.send(JSON.stringify({ type: "welcome", id: "child-1", token }));
      } else if (
        request.type === "resume" &&
        !active &&
        request.token === token
      ) {
        active = true;
        owned = true;
        token = randomBytes(32).toString("hex");
        socket.send(JSON.stringify({ type: "welcome", id: "child-1", token }));
      } else if (request.type === "view" && owned) {
        socket.send(JSON.stringify({ type: "view", data: projection(1, 999) }));
      } else socket.send(JSON.stringify({ type: "rejected" }));
    });
  });
  const connect = async () => {
    const socket = new WebSocket(`ws://127.0.0.1:${server.address().port}`);
    await new Promise((resolve, reject) => {
      socket.once("open", resolve);
      socket.once("error", reject);
    });
    return socket;
  };
  const exchange = (socket, message) =>
    new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error("WebSocket reconnect timed out")),
        2500,
      );
      socket.once("message", (raw) => {
        clearTimeout(timeout);
        resolve(JSON.parse(raw.toString()));
      });
      socket.send(JSON.stringify(message));
    });
  const close = (socket) =>
    new Promise((resolve) => {
      socket.once("close", resolve);
      socket.close();
    });
  const sockets = [];
  try {
    actors = positions.slice(0, 2).map((p, i) => ({ id: `child-${i}`, ...p }));
    let socket = await connect();
    sockets.push(socket);
    const first = await exchange(socket, { type: "join" });
    let competing = await connect();
    sockets.push(competing);
    assert.deepEqual(
      await exchange(competing, { type: "resume", token: first.token }),
      {
        type: "rejected",
      },
    );
    await close(socket);
    await until(() => !active, "websocket first drop");
    door = toggleHouseDoor(initialHouseDoorStates(houseDoors), "space", 0);
    socket = await connect();
    sockets.push(socket);
    const frames = [];
    socket.on("message", (raw) => frames.push(Buffer.from(raw)));
    competing.on("message", (raw) => frames.push(Buffer.from(raw)));
    assert.equal((await exchange(socket, { type: "join" })).type, "rejected");
    assert.equal(
      (await exchange(socket, { type: "resume", token: "invalid" })).type,
      "rejected",
    );
    const attempts = await Promise.all([
      exchange(socket, { type: "resume", token: first.token }),
      exchange(competing, { type: "resume", token: first.token }),
    ]);
    assert.deepEqual(attempts.map((attempt) => attempt.type).sort(), [
      "rejected",
      "welcome",
    ]);
    if (attempts[1].type === "welcome")
      [socket, competing] = [competing, socket];
    const resumed = attempts.find((attempt) => attempt.type === "welcome");
    assert.equal(resumed.id, first.id);
    assert.notEqual(resumed.token, first.token);
    assert.deepEqual(
      await exchange(competing, { type: "resume", token: resumed.token }),
      {
        type: "rejected",
      },
    );
    const view = await exchange(socket, { type: "view" });
    assert.deepEqual(view.data, projection(1, 999));
    assert.equal(
      view.data.players.some((actor) => actor.id === "child-1"),
      true,
    );
    assert.equal(
      view.data.players.some((actor) => actor.id === "child-0"),
      false,
    );
    assert.equal(Buffer.concat(frames).includes("child-0"), false);
    await close(socket);
    await until(() => !active, "websocket second drop");
    socket = await connect();
    sockets.push(socket);
    assert.equal(
      (await exchange(socket, { type: "resume", token: first.token })).type,
      "rejected",
    );
    assert.equal(
      (await exchange(socket, { type: "resume", token: resumed.token })).id,
      first.id,
    );
    console.log(
      JSON.stringify({
        transport: "ws",
        reconnect:
          "fixture identity, fresh filtered view, token rotation, replay and competing reclaim checks passed",
      }),
    );
  } finally {
    for (const socket of sockets)
      if (socket.readyState === WebSocket.OPEN) socket.close();
    await new Promise((resolve) => server.close(resolve));
  }
}

async function exercise(name, clients, send) {
  actors = positions
    .slice(0, clients.length)
    .map((p, i) => ({ id: `child-${i}`, ...p }));
  const buffers = clients.map(() => []);
  const frames = clients.map(() => []);
  const events = clients.map(() => []);
  const unexpected = clients.map(() => []);
  clients.forEach((client, index) => {
    if (name === "colyseus") {
      client.onMessage("view", (value) => buffers[index].push(value));
      client.onMessage("step", (value) => events[index].push(value));
      client.onMessage("*", (type) => unexpected[index].push(type));
      client.connection.transport.ws.addEventListener("message", (event) =>
        frames[index].push(Buffer.from(event.data)),
      );
    } else {
      client.on("message", (raw) => {
        frames[index].push(Buffer.from(raw));
        const message = JSON.parse(raw.toString());
        if (message.type === "view") buffers[index].push(message.data);
        else if (message.type === "step") events[index].push(message.data);
        else throw new Error("Unexpected message type");
      });
    }
  });
  const durations = [];
  const cpuStart = process.cpuUsage();
  let queuedEvent;
  sent = 0;
  bytes = 0;
  for (let round = 0; round < 80; round++) {
    // v3 space-bedroom route: approach the threshold and retreat on each side.
    for (const [index, actor] of actors.entries()) {
      actor.x =
        positions[index].x +
        (index % 2 ? -1 : 1) * (10 - Math.abs((round % 20) - 10));
    }
    door =
      round < 20 || round >= 60
        ? initialHouseDoorStates(houseDoors)
        : toggleHouseDoor(initialHouseDoorStates(houseDoors), "space", 0);
    const started = performance.now();
    const frameStarts = frames.map((buffer) => buffer.length);
    if (round === 19) {
      assert.equal(
        projection(0, round).players.some((actor) => actor.id === "child-1"),
        true,
      );
      queuedEvent = { round: 20, actorId: "child-1" };
    }
    if (round === 20) await new Promise((resolve) => setImmediate(resolve));
    for (let i = 0; i < clients.length; i++) {
      const view = projection(i, round);
      // An event is authorized immediately before dispatch, not when queued.
      if (view.players.some((actor) => actor.id === "child-1"))
        await send(
          i,
          "step",
          round === 20 ? queuedEvent : { round, actorId: "child-1" },
        );
      await send(i, "view", view);
    }
    await Promise.all(
      buffers.map(
        (buffer) =>
          new Promise((resolve, reject) => {
            let settled = false;
            const deadline = setTimeout(() => {
              settled = true;
              reject(new Error("Timed out waiting for view"));
            }, 3000);
            const check = () => {
              if (settled) return;
              if (buffer.some((view) => view.round === round)) {
                settled = true;
                clearTimeout(deadline);
                resolve();
              } else setImmediate(check);
            };
            check();
          }),
      ),
    );
    durations.push(performance.now() - started);
    for (let i = 0; i < clients.length; i++) {
      const received = buffers[i].at(-1);
      const open = round < 20 || round >= 60;
      assert.deepEqual(received, {
        round,
        players: actors
          .filter((_, j) => open || j % 2 === i % 2)
          .map(({ id, x, y }) => ({ id, x, y })),
      });
      assert.deepEqual(
        events[i].filter((event) => event.round === round),
        received.players.some((actor) => actor.id === "child-1")
          ? [{ round, actorId: "child-1" }]
          : [],
      );
      assert.deepEqual(unexpected[i], []);
      if (i < 2) {
        const other = `child-${1 - i}`;
        const expectedVisible = round < 20 || round >= 60;
        assert.equal(
          received.players.some((actor) => actor.id === other),
          expectedVisible,
        );
        assert.equal(
          Buffer.concat(frames[i].slice(frameStarts[i])).includes(other),
          expectedVisible,
        );
      }
    }
  }
  return {
    transport: name,
    clients: clients.length,
    rounds: 80,
    delivery: durationStats(durations),
    processCpuMicros: process.cpuUsage(cpuStart),
    processRssBytes: process.memoryUsage().rss,
    receivedPayloadBytes: frames.map((list) =>
      list.reduce((n, frame) => n + frame.length, 0),
    ),
    logicalJsonBytesPerMessage: bytes / sent,
  };
}

for (const count of [2, 4, 8]) {
  console.log(JSON.stringify(await runWs(count)));
  console.log(JSON.stringify(await runColyseus(count)));
  if (count === 2) await wsReconnectCheck();
}
