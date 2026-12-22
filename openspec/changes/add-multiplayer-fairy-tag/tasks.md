# Tasks

## 1. Authoritative simulation

- [x] 1.1 Add host-controlled free-play/tag modes and a versioned protocol; preserve the existing room lifecycle.
- [x] 1.2 Implement server-authoritative tag validation, role transfer, sleep/rest, fairy departure and reconnection behavior with deterministic unit tests.
- [x] 1.3 Give bots shared-rule tag decisions, chasing and fleeing with line-of-sight and obstacle handling; add targeted tests.

## 2. Safe presentation

- [x] 2.1 Send recipient-filtered current fairy and rest state and authorized effects without exposing hidden actors or historical events; test actual network payloads.
- [x] 2.2 Add accessible host controls, tag input and visible fairy, cast, dust and sleep animations, retaining room free play.

## 3. Validation and handoff

- [x] 3.6 Make multiplayer the default and only exposed application mode; remove retired playground and preview navigation while preserving shared game rules; update relevant tests and docs.
- [x] 3.4 Implement explicitly enabled LAN hosting and same-host client connections while preserving loopback defaults, exact origin checks and the approved trusted-LAN transport exception.
- [x] 3.5 Verify LAN startup, invitation, multiple clients, authorization, reconnect and loopback behavior; run independent security and code review and document start/stop instructions.
- [x] 3.0 Add invitation auto-join and eight uniquely assigned, server-validated child appearances; cover contention, bot swaps, human priority over bots at capacity, disconnected reservations and reconnect.

- [x] 3.1 Exercise multi-client tag, doors, visibility, bot, reconnect and role-loss flows in browser and integration tests; verify applicable performance.
- [x] 3.2 Update project documentation, including the previously deferred house documentation corrections.
- [x] 3.3 Run required checks and obtain independent QA, code and security reviews; address findings and prepare a playtest and review handoff.

Local validation after eight-character and capacity updates: 130 unit tests and
68 browser tests passed. An earlier eight-second sample with
one human and seven bots in tag mode measured 56 FPS initially, then 60 FPS and
approximately 20 updates/s. This is not a multi-device benchmark.

The owner reported the private-LAN playtest passed. Remote CI and merge approval
remain separate from local validation. Do not archive until acceptance.

LAN validation: unit and type checks passed, and development and production
preview integration tests passed with two browser contexts using the host's
actual LAN interface, including valid and hostile HTTP/WebSocket headers,
invitation, movement and reconnect. The owner subsequently reported the
private-network playtest passed. After retiring offline entry points, 40 browser
tests passed, plus 12 focused startup tests including root room creation.
