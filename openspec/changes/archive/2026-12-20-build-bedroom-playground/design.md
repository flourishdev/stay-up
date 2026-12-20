# Design

## Context

The M0 app starts a minimal Phaser scene and exposes a visible ready state. The [local development spec](../../specs/local-development/spec.md) and existing Chromium startup checks remain applicable.

## Goals / Non-Goals

**Goals:** Validate movement feel, collision readability, and the art direction with one room and one child.

**Non-Goals:** No tag resolution, targeting, cooldown balance, bots, networking, or full asset pipeline.

## Decisions

- **Movement and collision:** Keep deterministic ground-plane movement and collision in a small pure TypeScript module. Phaser translates keyboard input into direction and renders the result. Compared with scene-owned Phaser physics, this allows unit tests without a browser and preserves a path to reuse for bots and later authority. Keep the module in the app until a second consumer needs a package; do not build a general physics engine.
- **Room and art:** Use separate furniture footprints, decorative artwork, and ground-contact anchors. Test a single layout and representative hand-drawn character before investing in a larger asset set. Determine exact dimensions and art scale in that first layout review.
- **Controls:** Offer arrow keys and WASD for movement and Space for the magical action. In M1, Space previews the animation only; M2 will use it for playable tag. Treat exact speed and animation timings as playtest values, not protocol contracts.
- **Presentation:** Trigger wand and dust separately from ordinary child artwork. Keep the preview presentation-only instead of simulating target selection or authoring temporary tag rules.
- **Verification:** Unit-test movement and bounds, extend the existing browser suite for keyboard movement and representative collision, and check layering and readability in-browser. Preserve the current dev and production startup checks.

## First layout and child concept

This is a ground-plane sketch, not the camera view or final artwork. The
back wall is at the top; the camera looks down from the open front.

```text
┌──────────────────────────────────────┐
│                 Window               │
│      Walkable rear aisle             │
│    ████ Bed          Wardrobe ████   │
│    ████                              │
│   B        ┌─────────────┐           │
│            │ Open rug    │   █ Chest │
│            └─────────────┘           │
│       A               C       Door   │
└──────────────────────────────────────┘
```

- **Spawn points:** A is the default start below the rug; B and C are
  alternate map markers on open floor. Store the markers with the room
  layout and keep all of them clear of furniture and within bounds.
  M1 spawns one child at A; no spawn selector or multi-player assignment.
- **Routes:** The rug is decorative and walkable. Inset the bed, wardrobe,
  and chest from nearby walls and leave room between their footprints.
  Each aisle must fit the child's full collision footprint with clearance,
  connect to open floor, and let the child pass behind furniture without
  getting trapped or disappearing behind it for an extended stretch.
- **Collision and layering:** Only the room perimeter and the bed, wardrobe,
  and chest footprints block movement. The door is scenery, not an exit.
  Sort the child by their feet and furniture by its front ground edge so
  the child can appear naturally behind or in front of furniture.
- **Representative child:** A proportional, hand-drawn child in teal
  pajamas and warm yellow slippers. Keep the silhouette simple, the feet
  distinct against the floor, and the ordinary pose free of role cues.
  Use the same ground-contact anchor in idle and walking poses; keep the
  temporary wand and dust separate from the child artwork.

## Risks / Trade-offs

- Perspective and solid footprints can disagree visually; review furniture from both sides and tune anchors against the walkable floor.
- A polished first asset set could lock in the wrong scale; approve one representative room and child before producing more assets.
