# Proposal

## Why

The accepted local fairy-tag game needs sight obstruction to support hiding and searching. A reusable geometry calculation can support later map and multiplayer work without equating local fog with information security.

## What Changes

- Define movement-obstacle and sight-blocker geometry separately and calculate ground-point line of sight.
- Make the bedroom wardrobe obstruct sight while the bed and chest do not.
- Display softened local fog, hide occluded participants and relevant effects, require visibility for tagging, and make fairy bots pursue visible targets or patrol.
- Keep the existing single room and local play. Multiplayer, full house layout, sight radius and server-side authorization are out of scope.

## Capabilities

### New Capabilities

- `bedroom-visibility`: Local sight geometry, presentation, bot awareness and tag eligibility.

### Modified Capabilities

None. The accepted `local-fairy-tag` requirements are synced to the main specifications; this visibility capability adds an obstruction condition to their existing tag and bot scenarios.

## Impact

Changes the local bedroom simulation, bot goals, tag eligibility, Phaser presentation, unit/browser tests and project documentation. No new dependencies or networking are introduced.
