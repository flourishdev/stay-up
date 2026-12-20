# Proposal

## Why

The approved multi-room geometry needs an actual playable integration to support the owner's hide-and-seek direction. The owner approved a simple two-room layout and a camera that follows the player.

## What Changes

- Connect two simple rooms by an open doorway for local fairy tag, using the shared-wall map model.
- Apply room and doorway geometry to movement, bot navigation, line of sight, tagging and fog.
- Keep the camera locked to the human player within world bounds.
- Preserve existing one-room playground behavior and local tag rules. Do not add door interaction, multiplayer, or claim the layout is the final house.

## Capabilities

### New Capabilities

- `two-room-tag`: Local fairy tag through two rooms with player-following camera and sight-aware play.

### Modified Capabilities

None; the original bedroom playground and its one-screen mode remain unchanged.

## Impact

Changes local tag world geometry, Phaser rendering and camera, movement, bot navigation, sight and tests. No network or new dependencies are introduced.
