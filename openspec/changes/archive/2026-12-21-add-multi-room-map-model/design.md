# Design

## Context

The current game has one hard-coded bedroom and a pure rectangle-based sight test. See the proposal for the offline-first motivation and the owner's door visibility rules.

## Goals / Non-Goals

**Goals:** Reusable world-coordinate data, validation and sight geometry testable outside Phaser and usable by a future authoritative server.

**Non-Goals:** No house layout, playable second room, navigation migration, player movement changes, door-opening interaction, multiplayer service or final authorization implementation.

## Decisions

- Represent rooms as axis-aligned rectangles; a hallway is another room. Door openings lie on a shared wall between two distinct rooms. This initial constraint is simpler than arbitrary portals and can be revisited if the house design requires it.
- Keep movement obstacles and sight blockers independent. Door state affects sight geometry: open openings are clear unless another blocker intervenes; closed doors obstruct. The model represents door state but does not decide how state changes.
- Use the existing ground-plane sight calculation where appropriate. Tests use synthetic two-room fixtures rather than a proposed house layout.
- Shared-wall boundaries need a documented deterministic point-to-room policy if a room lookup is added. Door state effects on player movement, interaction permissions, and simultaneous transitions remain outside this data-only unit and must be designed before gameplay integration.

## Risks / Trade-offs

- The current bedroom simulation and bot navigation assume one room; data alone does not enable crossing rooms. Integrate and test them in a later approved change.
- Rectangular shared walls and a single doorway shape may not fit every eventual design; preserve clear data boundaries and revisit based on the actual house.
- Visibility geometry is not network security. The future server must filter snapshots and action events per recipient, including hidden wand actions and dust.
