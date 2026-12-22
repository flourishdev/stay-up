# M3 transport decision — local Colyseus selection

## Owner decision

Use Colyseus locally for its private rooms, seat reservations, SDK and reconnect lifecycle. Avoid maintaining those features on raw ws. Keep explicit per-viewer messages, game-specific permissions and bot capacity in our code. Only SDK handshake URLs may contain session credentials. Never log request URLs, headers, payloads or raw errors. Keep invitation codes separate. The implemented M3 setup uses one in-memory Node 26.15 process on loopback, with no paid infrastructure. Stop the service and use offline modes for rollback.

The owner subsequently approved reconnect credentials traversing their trusted private LAN without transport encryption for a stakeholder playtest. HTTPS/WSS is not a prerequisite for that private-LAN playtest. Anyone able to observe that traffic could potentially use a captured credential to take over its reserved seat; this exception does not authorize public internet hosting. Production continues to require TLS and a fresh security assessment. The currently implemented service remains loopback-only until LAN access is implemented separately.

Both pinned adapters ran the same v3 approach/retreat trace. At 8 seats p95 round delivery was 1.48 ms (ws) and 1.76 ms (Colyseus); captured per-seat payload totals were 22,740?24,940 and 14,800?16,080 bytes respectively over 80 rounds. Process CPU and RSS include clients and previous allocations, not isolated server costs. All 96 dependency lock entries had npm registry sources and integrity metadata; declared licenses MIT, Apache-2.0, ISC, BSD-3-Clause or 0BSD. npm audit returned zero findings; metadata is not signature verification.

Approved trial targets: 30 fixed steps/s, 20 replacement views/s, 60 FPS and p95 input-to-visible below 150 ms at eight seats on the local test machine.

## Integrated evidence and limitations

The product owner approved M3 as complete on December 22, 2026. This approval records product acceptance; it does not itself verify remote CI, authorize a merge, or change the measured performance results below.

On loopback, an isolated Chromium run with one player and seven server bots reported 60 FPS and 20 views/s. Twenty alternating movements yielded p95 key-to-camera draw times of 112.4 ms (development) and 111.9 ms (preview). A concurrent regression suite reported 58 FPS and 102-120 ms p95. These are sampled canvas draws, not display scanout or eight independent human clients. No WAN capacity or public deployment claim is made.

With eight independent Chromium contexts sharing the same machine (one moving, seven stationary), the preview host sampled 53 animation frames/s and 20 views/s. Across 40 alternating inputs, median key-to-camera draw was 94.3 ms and p95 was 112.5 ms. The latency target passed; the 60 FPS target was missed. This is a local contention test, not a distributed benchmark. Reproduce with `node scripts/room-load.mjs` against preview on port 5173 and rooms on 2567.

The pinned SDK handles credential rotation; application retries use its explicit reconnect method to avoid automatic retry logging. Stop the room process to roll back. M4 must authorize magic events immediately before dispatch and clear effects on visibility loss. See [room boundaries](m3-room-boundaries.md).
