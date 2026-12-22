# House work packages

## 1. Registration and scope

Progress: the owner approved the proposed door and spawn layout; actual scale, visual registration and source rights remain to verify.

- [ ] 1.1 Inventory the tag v3 package, source rights, PNG dimensions, placement order and transparency; check its layout.json, floors.json, standing-points.json and referenced assets against the composite without executing uploaded scripts. Inventory drafted in docs/korben-house-asset-inventory.md; provenance and visual registration remain to be verified.
- [ ] 1.2 Reuse the supplied clearance overlay (orange blocks movement and sight; cyan blocks movement only; white points are proposed reachable standing positions). Overlay room IDs, proposed door spans, eight spawns and a representative sprite at scale; resolve alignment and remaining door/spawn choices before locking geometry.

## 2. Shared geometry

Progress: v3 floors, furniture, independent doors and swept movement are implemented. Grid checks cover the supplied points, openings and spawns; extraction parity, portal validation and broader edge cases remain.

- [ ] 2.1 Extract only renderer-free map inputs from tag-world and tag-scene; preserve existing public modes. Add parity tests for two-room positions, collisions, sight and doors.
- [ ] 2.2 Convert v3 floor rectangles, object footprint flags and standing points to the shared map coordinates; author missing shared seams, portals and safe starts. Reject malformed fixtures; test all links both ways, two independent F–H paths, map edges, actual character clearance, standing-point reachability and spawn reachability.
- [ ] 2.3 Replace single-door assumptions with per-ID transitions and segment reach. Test both axes, simultaneous independent doors, reversal lock, exact center, stationary visibility refresh and swept collision.

## 3. Playable offline house

Progress: house tag, fog, layered furniture, bot routing and setup controls are connected. A kitchen–space-bedroom browser round trip and both game-room entrances pass; fuller bot, animation, performance and memory validation remains.

- [ ] 3.1 Prepare runtime layers and add an opt-in house selector with fallback. Verify scale, depth, bounded camera, exterior mask and readable door feedback in browser.
- [ ] 3.2 Connect movement, wand, fog, labels and effects to shared blockers. Test orange and cyan furniture separately: both block movement; only orange blocks sight and wand actions. Add negative tests through walls and closing/opening boundaries.
- [ ] 3.3 Route bots across multiple portals with local avoidance. Test alternatives, doorway operation, unreachable goals, invalidation and no tracking behind cover.
- [ ] 3.4 Automate a kitchen-to-bedroom trip, return and both playroom exits. Compare baseline frame times and memory; record route, hardware, player count and regressions.

## 4. Handoff

Progress and measured limitations are recorded in docs/korben-house-validation.md. CI, owner acceptance and a server-compatible module boundary remain.

- [ ] 4.1 Publish versioned fixture, deterministic routes and asset regeneration instructions for M3. Update game docs, run repository checks and obtain independent QA/code review.
- [ ] 4.2 Resolve findings, verify CI and request owner acceptance before promotion and OpenSpec sync/archive.
