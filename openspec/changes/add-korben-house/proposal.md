# Korben’s house

## Why

Replace guesswork about traversal and cover with a playable offline house before networking. Keep the accepted two-room game as a regression reference.

## What Changes

- Add an opt-in local Fairy Tag house using the tag v3 ten-room layout, supplied movement/sight footprint classifications and two distinct game-room entrances.
- Share validated geometry across movement, door operation, visibility, wand and bot routing. Keep art separate and camera bounded.
- Defer default-map replacement, new furniture, meeting behavior, fairy shortcuts, fullscreen and networking.

## Capabilities

### New Capabilities

- `korben-house`: Offline house selection, traversal, visibility and navigation.

### Modified Capabilities

None. Existing playground and two-room entry points retain their behavior.

## Impact

Game simulation, Phaser presentation, asset preparation, fixtures and browser tests. Provides the versioned map input for [M3](../add-private-multiplayer-rooms/proposal.md). No new runtime dependency proposed.
