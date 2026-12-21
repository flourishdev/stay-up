# Proposal

## Why

The accepted local two-room map has a fixed-open doorway. The owner approved interactive doors before multiplayer.

## What Changes

- Connect F-key and bot door interaction to the one-second transition rules in local fairy tag.
- Apply door state to movement, sight, wand actions, visual fog and bot navigation; allow passage and sight during opening and closing until fully closed.
- Resolve occupants to the side they are more in when a door closes; use the approved exact tie adjustment, and allow safe exit without crossing the closed door.
- Keep the current provisional layout, single-room playground, local tag rules and server-security boundary unchanged.

## Capabilities

### New Capabilities

- `local-interactive-doors`: Local door interaction, transition, obstruction and safe occupancy behavior.

### Modified Capabilities

- `two-room-tag`: Replace the fixed-open requirement with an initially open interactive doorway.

## Impact

Local simulation, geometry, bot routing, rendering, controls and tests. No multiplayer or new dependencies.
