# Design

## Context

The data-only shared-wall model and single-room tag mode exist on the current branch. The owner selected a simple two-room layout and a camera that follows the human.

## Goals / Non-Goals

**Goals:** Integrate map geometry, collision, bot routing, visibility, rendering and a bounded player-following camera in local tag.

**Non-Goals:** No final house layout, door-opening controls, closed-door gameplay, multiplayer, hidden-role game or unapproved product mechanics.

## Decisions

- Use a simple fixed-open doorway and a data-defined two-room map. Existing single-room playground is preserved.
- Resolve human and bot movement against the same wall/opening and obstacle geometry; test long steps and doorway clearance.
- Expand deterministic bot pathfinding to the world and connect sight/target checks to the same map blockers.
- Draw the second room and world-space fog without adding dependency on final art. Camera follows the player's world position and is bounded to the 1500-by-510 visual world, including its decorative margins; the walkable floor is smaller.
- Keep authorization out of the client-only prototype; future multiplayer must filter state and effects server-side.

## Risks / Trade-offs

- Temporary visual room composition is not Corbin's house design and must be replaceable.
- Fog rendering cost scales with world size; avoid per-frame full-world redraw where possible and verify in-browser performance.
- Camera and geometry changes can break existing tests or bot movement; use deterministic unit and end-to-end regressions.
