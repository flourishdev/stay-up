# Design

## Context

The local single-room game has ground-plane collision and deterministic bot navigation; see the proposal for motivation. This change is recorded after implementation and owner playtest approval of the visual edge.

## Goals / Non-Goals

**Goals:** Keep geometry reusable without Phaser, use the same sight blockers for tags and bot awareness, and show understandable occlusion.

**Non-Goals:** No multi-room topology, networking, hidden-role game, radius or facing restriction, or production security boundary.

## Decisions

- Use finite point-to-point intersection against independent axis-aligned rectangular sight blockers; touching blocks sight. This avoids coupling to movement collision and keeps the calculation testable outside rendering. Door gaps can be represented as separate rectangles.
- Use the wardrobe footprint as the first blocker. Other furniture remains movement-only; future classifications need owner decisions.
- Draw an 8-unit sampled fog overlay with a 6-pixel blur; participant and rule decisions remain exact ground-point tests. This trades visual precision for a softer edge.
- Chase the nearest visible target with deterministic tie-breaking; patrol existing spawn destinations when none are visible, instead of tracking hidden positions.

## Risks / Trade-offs

- The overlay is approximate and blur/filter support and performance vary by browser and hardware; verify visually and profile before broader deployment.
- Sprite/label concealment and effect suppression are local presentation only. A multiplayer server must filter snapshots and events per recipient.
- Direct browser coverage verifies hidden fairy status and magic-effect suppression through a role transfer; exact visual-pixel fidelity remains outside that test's scope.
- Accepted M2's requirements are synced to the main `local-fairy-tag` specification; read its tag and pursuit requirements together with this change's added visibility condition.
