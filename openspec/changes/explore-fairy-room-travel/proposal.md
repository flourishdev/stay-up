# Proposal: Explore Fairy Room Travel

Backlog: [Issue #12](https://github.com/flourishdev/stay-up/issues/12). Status: early idea; implementation requires an approved design and specifications.

## Why

Korben suggested a fairy-only way to travel between rooms, inspired by vent travel in Among Us. The idea could add movement options and suspense to the future hidden-role game.

## What Changes

- Explore a family-friendly way for the fairy to move between rooms using designated map connections.
- Preserve the fairy's secret identity and recipient-specific visibility: any future implementation must have the server authorize travel and avoid exposing hidden positions, roles or events to unauthorized clients.
- Treat Korben's shared house sketch as useful design context, not a finalized map or a decision on travel locations.
- This is a backlog idea, not an approved mechanic or an implementation-ready specification.

## Capabilities

### New Capabilities

- `fairy-room-travel`: A possible fairy-specific way to travel between designated locations.

### Modified Capabilities

None identified yet; map, player visibility and multiplayer requirements must be assessed during design.

## Open decisions

- Which locations connect, how players enter and choose destinations, and whether connections are fixed or selectable.
- Who can see, hear, block or use travel; how it interacts with the disguised fairy, witnesses and counterplay.
- Timing, cooldown, animations, accessibility, eligibility and how blocked or occupied destinations are handled.
- Milestone, gameplay mode and relationship to the final house layout.

## Impact

Potential map, gameplay, animation and server-authoritative visibility changes. No dependency or implementation is approved by this proposal.
