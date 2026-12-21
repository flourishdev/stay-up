# Design

## Context

Existing tag geometry and navigation are cached for a fixed-open doorway; the approved door rules and occupant assignment are separate pure modules.

## Goals / Non-Goals

**Goals:** Integrate the approved rules with consistent local simulation, sight, presentation, bots and tests.

**Non-Goals:** Multiplayer, a final house layout, or a graphical visibility security boundary.

## Decisions

- Treat the door as open throughout transitions, with a simple door representation; preserve one-second transition locking.
- Keep one simulation-owned door state and derive geometry on changes, including invalidating cached fog and navigation. Use the same rule for human and bot actions.
- On fully closing, assign occupants using their symmetric footprint and approved tie-break. Movement must permit exit only into the assigned room.
- Use a small local interaction range and a deterministic bot policy: open a closed door for a route, or close an open door when a visible fairy is on the other side. These are provisional implementation choices, not final game rules.

## Risks / Trade-offs

- [Partial visibility or stale caches] → Test stationary-viewer fog, visible actors and tagging across state changes.
- [An occupant becomes trapped or crosses a closed door] → Test both sides, exact center and repeated movement.
- [Multiplayer privacy] → Local rendering and simulation do not provide server-side filtering.
