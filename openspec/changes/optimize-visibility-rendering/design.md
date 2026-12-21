# Design

## Context

See the proposal. Fog is currently sampled across the full world, blurred and uploaded after movement. Exact gameplay visibility is already separate.

## Goals / Non-Goals

**Goals:** Bound visual computation to the camera view, retain soft shadow edges, and measure before/after costs.

**Non-Goals:** Multiplayer authorization, changed gameplay sight rules, dynamic doors, or adopting workers without measurements.

## Decisions

- Compute visibility polygons from the viewer and rectangle and wall segment endpoints, clip output to the viewport, and rasterize the resulting shape. Retain line-segment intersection for game rules. Validate the polygon against the exact predicate rather than replacing gameplay checks.
- Include blockers outside the viewport when they can occlude its contents. Camera movement invalidates the render even if the player is stationary.
- Keep fog visual only; the eventual authoritative server filters state and events per recipient. A graphical mask never protects private state.
- Benchmark representative camera positions and blocker counts. Consider worker threads only if measurements justify their complexity.

## Risks / Trade-offs

- [Boundary precision, corners and thin walls] → Compare against the reference predicate and add doorway and edge cases; do not treat blurred pixels as authorization.
- [Asynchronous visual lag] → Prefer synchronous local rendering; ensure the viewport and viewer position invalidate the shape.
- [Future mutable geometry] → Recompute when sight blockers change; don't assume the current fixed-open doorway forever.

## Initial measurement

On the local integrated Chromium browser, 100 iterations with the current two-room blockers averaged approximately 2.49 ms for the former full-world 8-pixel line-of-sight grid and 0.23 ms for polygon geometry. This compares geometry calculations only, not canvas blur, rendering, end-to-end FPS, other hardware, or production performance.
