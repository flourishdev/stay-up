# Proposal

## Why

The future house needs reusable room and doorway data so its layout and visibility rules are not hard-coded into one bedroom. The owner wants offline foundations before multiplayer.

## What Changes

- Introduce a reusable, renderer-independent model for rectangular rooms, shared-wall doorways, door states, movement obstacles and sight blockers.
- Support visibility queries that distinguish open and closed doors; walls and closed doors also obstruct wand actions.
- Use synthetic map fixtures only. Do not choose the house layout, create new rooms in the running game, add door controls, or introduce multiplayer.
- Preserve the owner's future multiplayer requirement: a server sends player information only to viewers authorized to see it. This local data-model unit does not implement that security boundary.

## Capabilities

### New Capabilities

- `multi-room-map`: Reusable room, doorway and obstruction geometry for future local and server simulations.

### Modified Capabilities

None; the existing playable bedroom and fairy-tag behavior remain unchanged by this data-model-only change.

## Impact

Adds pure TypeScript data and validation with tests and documentation. No new dependencies, actual house map, network service or user-facing gameplay is included.
