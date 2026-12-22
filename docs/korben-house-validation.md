# Korben house validation and handoff

## Implemented

- Opt-in local house tag at `?mode=house`, preserving the existing playground and two-room tag.
- V3 floor and furniture geometry, six independently operated doors, layered artwork, camera, character selection, one to four bots, restart, fog, exact line-of-sight tagging and cast/sleep animations.
- Route checks use a 24-pixel grid and the actual 24-pixel movement radius. All supplied standing positions, opening markers, eight candidate spawns and both game-room entrances passed. A separate QA audit sampled a 12-pixel grid and all six closed doors. These are not exhaustive continuous-space proofs.
- A browser test travels from the kitchen into the space bedroom and back; other tests exercise a door, stationary fog changes, a tag, hidden dust and keyboard setup.
- Local checks at the time of the original handoff: 96 unit tests and 32 browser tests passed; later changes have their own validation results. The browser run builds and tests both development and production-preview modes.
- On 2026-12-22, the owner reported that their house playtest looked good. This records their feedback, not an assertion that all checklist items are complete.
- The owner reported that the house artwork was generated using ChatGPT. This records the stated origin; it is not a separate legal determination of usage rights.

## Performance observations

On the local Windows machine, one six-second headless Chromium sample with movement and all house doors closed measured 59.84 FPS, 16.7 ms p95, 16.8 ms p99 and 33.3 ms maximum frame interval. The same short run in two-room tag measured 60.0 FPS and 16.8 ms maximum. These observations are not a long playtest, a representative low-end-device benchmark, or memory measurements. A separate 50-call Node route sample measured p95 0.87 ms with cached static navigation versus 17.4 ms before caching; it is not a browser frame benchmark.

## Follow-up considerations

- Verify visual alignment and character clearance throughout the entire house, all six door animations, and bots opening doors during actual gameplay. The existing route and browser tests do not exhaustively cover these behaviors.
- Record any further source or rights details relevant to release; the owner identified ChatGPT as the artwork generator.
- Complete automated performance and memory comparisons on representative routes and devices, including longer blocked-goal bot runs.
- M3 now builds and consumes the shared, renderer-free house geometry on the server; the prior native Node module-boundary issue is handled by the server build.
- The asset-reference scripts use CommonJS and unused helpers; lint retains its normal application checks while applying narrow rule overrides to those source-art scripts.
- Independent code and QA reviews found and verified fixes for the door-end crash, blocked bot routes, casting feedback and keyboard setup. The owner subsequently accepted the house playtest; later changes should continue to receive their own reviews and CI checks.
