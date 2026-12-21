# Design

## Context

Current players use the same symmetric ground-plane footprint and rooms share axis-aligned walls. See the proposal for scope.

## Goals / Non-Goals

**Goals:** Deterministic room assignment and exact owner-specified tie adjustment, independent of room order.

**Non-Goals:** Detecting occupants, moving a participant out, enforcing collision or connecting the live game; these require the later door integration.

## Decisions

For the symmetric footprint, compare its center to the common wall's normal axis. Exact equality triggers the requested positive adjustment to both coordinates; choose the corresponding side after adjustment. Validate connected-room geometry rather than guessing if a malformed doorway is supplied.

## Risks / Trade-offs

- [Future asymmetric character footprints] → Revisit center-based assignment if the collision shape ceases to be symmetric.
- [Choosing a room alone does not enforce an exit] → The later integration must constrain movement without trapping the player or letting them cross the closed door.
