# Proposal: Explore Fullscreen Play

Backlog: [Issue #13](https://github.com/flourishdev/stay-up/issues/13). Status: early idea; implementation requires an approved design and specifications.

## Why

The owner would like an option for the game to be full screen in a future release.

## What Changes

- Explore a player-controlled fullscreen experience that maintains a usable game view and controls.
- Consider browser permissions, exiting fullscreen, supported devices, scaling, accessibility and fallback behavior.
- This is a backlog idea, not an implementation-ready specification or an approved milestone commitment.

## Capabilities

### New Capabilities

- `fullscreen-play`: A possible fullscreen display option for the browser game.

### Modified Capabilities

None identified yet; camera, display and accessibility requirements will be assessed during design.

## Open decisions

- Browser fullscreen versus a window-filling layout, and whether to support both.
- Where the control belongs, target browsers and devices, and expected behavior if fullscreen is unavailable or denied.
- Camera scaling, aspect ratio, UI layout, exit behavior and accessibility requirements.
- Milestone and whether the option applies to all game modes.

## Impact

Potential client display, input, UI, camera and browser-test changes. No dependency or implementation is approved by this proposal.
