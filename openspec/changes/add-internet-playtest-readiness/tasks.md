# Tasks

## 1. Baseline and security decision

- [x] 1.1 Verify the merged baseline, approved scope, locked dependency behavior and existing local/LAN tests; preserve unrelated changes.
- [x] 1.2 Complete a focused review of SDK reservation, reconnect, error and logging paths; document which identifiers are credentials, the owner-accepted limited-playtest risk, mitigation options, and synthetic-only Cloud Run validation. Reassess before broader release.
- [x] 1.3 Record the owner's password-free access decision and design server-enforced resource controls, including reconnect semantics, race behavior and room limits.

## 2. Internet-mode readiness

- [ ] 2.1 Implement explicit, fail-closed internet server configuration, validated bind/port and exact Host/Origin boundaries; retain loopback/LAN defaults and test HTTP, WebSocket and preflight paths.
- [ ] 2.2 Add a separately selected validated HTTPS/WSS client endpoint with no invitation/storage overrides, preserve local/LAN behavior, and test configuration and connection failures.
- [ ] 2.3 Implement password-free access, the active room cap, seat limits, rate/resource controls and cleanup; test malformed, expired, concurrent and closure paths.
- [ ] 2.4 Implement graceful shutdown and bounded reconnect backoff/jitter with absolute expiry; cover timeout, shutdown/reconnect races, all-human disconnect and cold-resumption expiry cleanup, idempotent disposal, restart, suspended timers, stale/competing credentials and preserved game/visibility invariants.
- [x] 2.5 Add configurable idle room timeout (default 15 minutes) and a one-minute warning, reset only by human gameplay input; test bot/heartbeat exclusion, warning/reset, closure, and absolute-time checks after suspension.

## 3. Build and operations preparation

- [ ] 3.1 Verify Node/npm image and architecture compatibility; create non-root reproducible container and locally validate startup/shutdown, or record tool-specific blockers and precise verification commands.
- [x] 3.2 Prepare Firebase Hosting config, explicit internet build, exact-endpoint CSP, caching and no multiplayer rewrite; validate exposed files and headers with synthetic endpoints.
- [ ] 3.3 Extend eight-seat load measurements as appropriate and document CPU, memory, network, message and reconnect evidence without claiming unmeasured cloud behavior.
- [ ] 3.4 Write a runbook covering local/LAN, configuration, security findings, Cloud Run/Firebase/DNS, costs, synthetic cloud verification, approval gates, shutdown, rollback and cleanup.

## 4. Validation and owner handoff

- [ ] 4.1 Run all required format, lint, typecheck, unit, build, browser and dependency-audit checks; add configuration, authorization, log-redaction/debug exposure, security, visibility and lifecycle regressions without weakening existing tests.
- [ ] 4.2 Obtain independent QA, code and focused security reviews, resolve findings and report any remaining blocker, Docker/tool limitation, unverified cloud behavior and cost decision.
- [ ] 4.3 Present separate local, LAN, internet-app, controlled-cloud and public-playtest readiness assessments. Do not deploy, authenticate, provision, change IAM/DNS/billing, publish secrets, push or merge without authorization.

## Workflow follow-up

- After acceptance and review, sync and archive using the installed OpenSpec workflow.
