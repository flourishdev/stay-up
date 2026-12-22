// Loopback-only disposable playtest. Not the approved multiplayer architecture.
import { registerHooks } from "node:module";
import { readFileSync, createReadStream } from "node:fs";
import { createServer } from "node:http";
import { randomInt, randomUUID } from "node:crypto";
import { WebSocketServer, WebSocket } from "ws";

registerHooks({
  resolve(specifier, context, next) {
    if (context.parentURL?.includes("/apps/game/src/") && specifier.startsWith("./") &&
        !specifier.endsWith(".json") && !specifier.endsWith(".ts")) specifier += ".ts";
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.includes("/apps/game/src/house-data/") && url.endsWith(".json"))
      return { format: "module", source: `export default ${readFileSync(new URL(url), "utf8")}`, shortCircuit: true };
    return next(url, context);
  },
});

const source = new URL("../../apps/game/src/", import.meta.url);
const { houseGeometry } = await import(new URL("house-geometry.ts", source));
const { houseSpawnPoints } = await import(new URL("house-tag.ts", source));
const { moveInHouse, houseMovementSolids, resolveClosingHouseDoor } = await import(new URL("house-movement.ts", source));
const { houseDoors, initialHouseDoorStates, nearbyHouseDoor, toggleHouseDoor } = await import(new URL("house-doors.ts", source));
const { advanceDoor, doorOpenFraction } = await import(new URL("door-transitions.ts", source));
const { houseCanSee, houseStaticSightBlockers, houseActiveSightBlockers, clipHouseSightBlockers } = await import(new URL("house-visibility.ts", source));
const { visibilityPolygon } = await import(new URL("visibility-polygon.ts", source));
const layout = JSON.parse(readFileSync(new URL("../../apps/game/src/house-data/layout.json", import.meta.url)));
const art = new URL("../../apps/game/public/art/", import.meta.url);
const solids = houseMovementSolids(houseGeometry);
const staticSight = houseStaticSightBlockers(houseGeometry);
const rooms = new Map();
const port = Number(process.env.STAYUP_PLAYTEST_PORT || 5191);

const server = createServer((request, response) => {
  if (request.method !== "GET") return response.writeHead(405).end();
  let pathname;
  try { pathname = new URL(request.url, "http://localhost").pathname; }
  catch { return response.writeHead(400).end(); }
  if (pathname === "/") {
    response.setHeader("Content-Type", "text/html; charset=utf-8");
    return createReadStream(new URL("./playtest.html", import.meta.url)).pipe(response);
  }
  if (pathname === "/layout") {
    response.setHeader("Content-Type", "application/json");
    return response.end(JSON.stringify({ objects: layout.objects, width: houseGeometry.width, height: houseGeometry.height }));
  }
  if (/^\/art\/(?:house-preview\/(?:tile-[01]-[01]|prop-[a-z0-9-]+)|(?:lavender|rocket|sunset|flower|teal)-new-sheet)\.png$/.test(pathname)) {
    response.setHeader("Content-Type", "image/png");
    const file = createReadStream(new URL(pathname.slice(5), art));
    file.on("error", () => { if (!response.headersSent) response.writeHead(404); response.end(); });
    return file.pipe(response);
  }
  response.writeHead(404).end();
});
const wss = new WebSocketServer({ noServer: true, maxPayload: 1024 });
server.on("upgrade", (request, socket, head) => {
  if (request.headers.origin !== `http://127.0.0.1:${port}` || request.url !== "/socket") return socket.destroy();
  wss.handleUpgrade(request, socket, head, (ws) => wss.emit("connection", ws));
});
const send = (socket, value) => { if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(value)); };
function makeCode() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code;
  do { code = Array.from({ length: 6 }, () => alphabet[randomInt(alphabet.length)]).join(""); } while (rooms.has(code));
  return code;
}
wss.on("connection", (socket) => {
  let player, room;
  let messages = 0, windowStart = Date.now();
  socket.on("error", () => {});
  socket.on("message", (raw) => {
    if (Date.now() - windowStart >= 1000) { messages = 0; windowStart = Date.now(); }
    if (++messages > 80) return socket.close(1008, "Too many messages");
    let message;
    try { message = JSON.parse(raw.toString()); } catch { return; }
    if (!message || typeof message !== "object" || Array.isArray(message)) return;
    if (!player && (message.type === "create" || message.type === "join")) {
      if (message.type === "create") {
        const code = makeCode();
        room = { code, players: [], doors: initialHouseDoorStates(houseDoors), elapsed: 0 };
        rooms.set(code, room);
      } else if (typeof message.code === "string" && /^[A-Z2-9]{6}$/.test(message.code)) room = rooms.get(message.code);
      if (!room || room.players.length >= 8) { send(socket, { type: "error", message: "Room not found or full." }); room = undefined; return; }
      const slot = houseSpawnPoints.findIndex((_, index) => !room.players.some((entry) => entry.slot === index));
      const appearance = ["lavender", "rocket", "sunset", "flower", "teal"][slot % 5];
      player = { id: randomUUID(), socket, slot, position: { ...houseSpawnPoints[slot] }, input: { x: 0, y: 0 }, inputAt: 0, facing: 1, appearance };
      room.players.push(player);
      send(socket, { type: "joined", code: room.code, id: player.id });
    } else if (player && message.type === "move" && [-1, 0, 1].includes(message.x) && [-1, 0, 1].includes(message.y)) {
      player.input = { x: message.x, y: message.y };
      if (message.x !== 0) player.facing = message.x;
      player.inputAt = Date.now();
    } else if (player && message.type === "door") {
      const door = nearbyHouseDoor(houseDoors, player.position, 60);
      if (door) room.doors = toggleHouseDoor(room.doors, door.id, room.elapsed);
    }
  });
  socket.on("close", () => {
    if (!room || !player) return;
    room.players = room.players.filter((entry) => entry !== player);
    if (!room.players.length) rooms.delete(room.code);
  });
});

setInterval(() => {
  for (const room of rooms.values()) {
    room.elapsed += 0.05;
    for (const door of houseDoors) {
      const previous = room.doors[door.id], current = advanceDoor(previous, room.elapsed);
      if (previous.kind === "closing" && current.kind === "closed")
        for (const player of room.players) player.position = resolveClosingHouseDoor(houseGeometry, solids, door, player.position, 24);
      room.doors = { ...room.doors, [door.id]: current };
    }
    const blockers = houseActiveSightBlockers(staticSight, houseDoors, room.doors, room.elapsed);
    for (const player of room.players) {
      if (Date.now() - player.inputAt > 500) player.input = { x: 0, y: 0 };
      const length = Math.max(1, Math.hypot(player.input.x, player.input.y));
      player.position = moveInHouse(houseGeometry, solids, houseDoors, room.doors, player.position,
        { x: player.input.x * 196.43 * 0.05 / length, y: player.input.y * 196.43 * 0.05 / length }, 24, room.elapsed, true);
    }
    for (const player of room.players) {
      const x = Math.max(0, Math.min(houseGeometry.width - 800, player.position.x - 400));
      const y = Math.max(0, Math.min(houseGeometry.height - 510, player.position.y - 255));
      const viewport = { x, y, width: 800, height: 510 };
      const visible = room.players.filter((other) => other === player || houseCanSee(player.position, other.position, blockers));
      const doors = houseDoors.filter((door) => houseCanSee(player.position,
        { x: (door.start.x + door.end.x) / 2, y: (door.start.y + door.end.y) / 2 },
        houseActiveSightBlockers(staticSight, houseDoors.filter((other) => other.id !== door.id), room.doors, room.elapsed)))
        .map((door) => ({ id: door.id, start: door.start, end: door.end, fraction: doorOpenFraction(room.doors[door.id], room.elapsed) }));
      send(player.socket, { type: "state", self: player.id, players: visible.map((p) => ({
        id: p.id, position: p.position, appearance: p.appearance, facing: p.facing, moving: p.input.x !== 0 || p.input.y !== 0,
      })), viewport, doors, polygon: visibilityPolygon(player.position, viewport, clipHouseSightBlockers(blockers, viewport)) });
    }
  }
}, 50).unref();
server.listen(port, "127.0.0.1", () => console.log(`Local multiplayer playtest: http://127.0.0.1:${port}/`));
