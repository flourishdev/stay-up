# Preliminary local results — 2026-12-22

Environment: Windows, Node 26.15.0, AMD Ryzen 9 5900X. One process hosted the server and clients over loopback. This is one short sample, not a decision-quality internet or sustained-load benchmark.

| Clients | Transport | Round median | Round p95 |  Maximum |
| ------: | --------- | -----------: | --------: | -------: |
|       2 | ws        |     0.273 ms |  0.544 ms | 2.153 ms |
|       2 | Colyseus  |     0.309 ms |  0.468 ms | 2.530 ms |
|       4 | ws        |     0.555 ms |  0.696 ms | 1.227 ms |
|       4 | Colyseus  |     0.612 ms |  0.761 ms | 1.126 ms |
|       8 | ws        |     0.751 ms |  1.550 ms | 2.341 ms |
|       8 | Colyseus  |     0.878 ms |  1.508 ms | 1.893 ms |

Each round includes server-side visibility projection, zero or more authorized step events, snapshot delivery to all clients and decoded receipt. It is not round-trip latency. The transport paths and native SDK encodings differ; logical JSON size is not wire traffic. No conclusion about relative production performance should be drawn from this sample.

Both fixture paths passed open→closed→open visibility and limited reconnect/token-replay assertions. The pinned Colyseus SDK's built-in reconnect places its credential in the WebSocket URL, conflicting with the current proposed design; see [the experiment README](./README.md). The ws reconnect check is a single-seat teaching fixture, not a complete admission, ownership or session implementation.

Independent code and security review identified and verified fixes to bidirectional visibility checks, event assertions and a timeout cleanup issue. Security review also identified the token-in-URL mismatch, verified using fake values. Remaining coverage includes actual movement, all initial and reconnect handshake frames, asynchronous stale-event races, capacity, rate limiting, credential expiry, concurrent reclaim, browser clients, CPU/memory under sustained load and production transport configuration. No framework has been selected.
