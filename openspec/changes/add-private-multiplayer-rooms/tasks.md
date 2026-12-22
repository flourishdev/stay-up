# M3 work packages

## 1. Transport decision, not adoption

Progress: Colyseus selected for loopback with owner-approved SDK handshake exception and 30/20 Hz, 60 FPS, <150 ms p95 targets. See [decision](../../../docs/m3-transport-decision.md) and [boundaries](../../../docs/m3-room-boundaries.md). Private rooms run via npm run rooms. Eight local browser contexts: 20 views/s, 112.5 ms p95, 53 FPS. The 60 FPS target, remote CI and owner signoff remain outstanding.

- [x] 1.1 Recreate isolated Colyseus and ws adapters on the same approved versioned house fixture and repeatable routes. Pin versions; compare licenses, provenance, audits and maintenance cost.
- [x] 1.2 Run the design comparison with 2/4/8 seats, capture decoded visibility evidence and performance distributions. Include denial, replay, hidden reconnect and stale events. Record residual risks and obtain architecture, lifecycle, hosting assumptions and performance budget approval before integration.

## 2. Shared rules and private rooms

- [x] 2.1 Package the proven map contract and pure simulation for browser and server. Test deterministic parity, version rejection, fixed-step catch-up limits and offline startup without a service.
- [x] 2.2 Define typed protocol, projection allowlists and threat model before sending any world data. Add size, origin, frequency, membership, malformed payload, stale sequence and unauthorized action tests.
- [x] 2.3 Implement private creation, code join, host-only bot configuration and capacity. Test collisions, concurrent joins, reserved seats, invalid counts, impersonation and code guessing controls.
- [x] 2.4 Implement leave/drop, frozen seats, credential rotation, succession and cleanup. Test three humans, bots excluded, competing resumes, timeout boundaries with and without remaining humans, and repeated disposal.

## 3. Live free play

- [x] 3.1 Implement server movement, bot steering, door arbitration and per-recipient replacement views together. Verify hidden actors, roles and events absent from all initial, update, reconnect, debug and error paths before enabling browser delivery.
- [x] 3.2 Build accessible create/join, host controls, connection status, retry and leave UI. Connect authorized views to the house camera and fog; discard stale visual history. Preserve offline modes.
- [x] 3.3 Run real multi-context browser journeys covering collision, door races, lost visibility, disconnection during motion, host transfer, rejoin and network disruption. Compare against approved budgets at eight seats.

## 4. Acceptance

- [x] 4.1 Add server, integration, security and browser checks to CI. Document local startup, environment placeholders, operational limits, rollback and M4 event-authorization handoff.
- [ ] 4.2 Obtain independent QA, code and security reviews; resolve findings, rerun checks, verify CI and request owner approval before promotion and OpenSpec sync/archive.
