# M3 transport evaluation — preliminary

This standalone local experiment is **not production multiplayer** and does not add dependencies to the game workspace. Use Node 26.15.0:

## Local playable preview

After installing the experiment dependencies, run `npm run playtest --prefix experiments/m3-transport` and open http://127.0.0.1:5191/ in two browser tabs on the same computer. Create a room in one tab, then copy its address into the other tab and select Join room. The link prefills the room code. Move with WASD or the arrow keys; use F near a door. The loopback address works only on the computer running the server.

This is an isolated WebSocket experiment, not a choice of production transport or completion of M3. It supports shared movement, doors and server-filtered visibility only. It has no bots, tagging, reconnect, internet access or production-grade room/session security. Closing the last tab removes the room. The server listens only on loopback; do not expose it to a network.

```sh
npm ci --prefix experiments/m3-transport --ignore-scripts
npm test --prefix experiments/m3-transport
```

The harness uses the existing v3 house geometry, line-of-sight and space-bedroom door via a temporary Node loader. It creates 2, 4 and 8 local clients for each transport and sends explicit per-recipient views plus a visible-only step event over 80 rounds: door open, closed and open again. It checks decoded views and subsequent raw frames for both sides of the doorway. Colyseus private room-type matchmaking rejection is also checked.

The timings include projection, delivery and event handling for a whole round on one local machine. The reported logical JSON bytes are **not** network wire bytes. This short scripted approach/retreat test does not establish internet latency, load capacity, real-time movement or framework superiority.

The two-client reconnect fixture also checks identity preservation, token rotation and replay rejection for both transports, and a newly filtered view after a door closes during the disconnect. Both fixtures send two reclaim attempts concurrently after a drop and expect exactly one success; Colyseus also delivers a fresh filtered view to the winner. The WebSocket check additionally rejects a competing reclaim while the seat is active. These are minimal fixtures, not full room-admission designs or proof of concurrency safety in production. Expected rejected Colyseus attempts produce error-looking framework log lines even when the test passes.

**Architecture finding:** The tested `@colyseus/sdk` 0.18.10 places its reconnect token in the WebSocket URL query. This was verified with fake sentinels, not by printing a real credential. It conflicts with the current M3 design's requirement not to place credentials in URLs and can expose them to URL logging. The experiment does not establish that a real token leaked. See the owner-approved local exception in the M3 transport decision.

Important gaps: neither adapter is a complete private-room implementation. Raw WebSocket room admission, multi-seat ownership, expiry, production-room reclaim races and rate limits are not tested. Colyseus initial/reconnect handshake frames, stale queues and production errors are not exhaustively inspected; its reconnect test attaches frame capture after the SDK reconnect completes. One event held across an event-loop turn is reauthorized after the door closes, but asynchronous queue races are not tested. Colyseus StateView is not used or assessed. The temporary loader is not a server-compatible shared package. No conclusion about production secrecy follows from this experiment.

Installed dependencies are pinned in this directory's lockfile. An audit on 2026-12-22 reported zero known vulnerabilities; audits do not establish security. Do not deploy this harness.
