# Proposal

## Why

Interactive doors need deterministic, reusable transition rules before the local game can integrate controls and changing geometry.

## What Changes

- Add isolated door transition rules with a one-second non-reversible transition and controlled time.
- Preserve person-independent operation; no occupancy check decides whether transitions start.
- Expose the approved movement passability rule: opening and closing are passable, fully closed is not.
- Leave input range, bots, sight and wand blocking, rendering and game integration for the separately planned follow-up.

## Capabilities

### New Capabilities

- `door-transitions`: Deterministic open and close transitions and command locking.

### Modified Capabilities

None.

## Impact

Pure local TypeScript rules and tests; no live game behavior or networking changes.
