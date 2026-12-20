# Design

## Context

The existing bedroom uses pure movement and rectangular collision footprints, a Phaser renderer and one human. See the proposal and local-fairy-tag delta for scope and requirements. M1's accepted bedroom delta remains active and unsynced.

## Goals / Non-Goals

**Goals:** Keep local play deterministic and testable; use shared movement and action resolution for bots and human; preserve room navigation and the hidden-role distinction.

**Non-Goals:** No lobby, network protocol, cutscene implementation, secret role or final production art pipeline.

## Decisions

- **Simulation:** Introduce a small pure local simulation for participants, intent, movement and tag resolution; Phaser presents its state. Scene-only rules would be quicker but less testable and harder to reuse.
- **Navigation:** Start with simple pathfinding over the existing room footprints and deterministic tie-breaking, rather than direct steering alone, because furniture can block a chase. Verify actual routes and avoid a general-purpose AI framework.
- **Fairy art:** Seek owner approval of a full creature concept before producing runtime poses. Preserve source and provenance, and use separable presentation so tag mode does not redefine hidden-role assets. Eventual cutscene suitability is a design goal, not a promise of finished cutscene assets.
- **Child appearances:** Five photo-inspired, owner-approved child concepts use normalized apparent standing height and the same collision footprint. The selection is fixed per participant for the local session; bots use distinct appearances. Each has separate idle/walk and six-pose sleep sheets. The reference photo itself is not stored in the repository.
- **Playtest tuning:** Two bots by default, selectable one to three; human starts as it; nearest eligible target within 55 world units, ties resolved deterministically; a two-second rest following transfer, and no facing or line-of-sight restriction. Failed attempts do not transfer. Values are playtest starting points.
- **Control:** Space triggers a tag attempt only when the human is it; retain clear feedback and a keyboard-accessible restart. Tag free play has no score or automatic end.
- **Tag rest:** Every tagged participant cannot move or tag for two seconds from role transfer. A six-pose child animation plays over about 0.4 seconds, followed by rest and a rise as the fairy during the final 0.25 seconds. This replaces the earlier bot-only pause and 1.5-second tag grace period. The pose sheet is reusable prototype art; other characters and directional sets need separate artwork.

## Risks / Trade-offs

- Fairy imagery could imply the hidden-role game reveals the role → keep its transformation strictly mode-specific and document the difference.
- Directly generated animation may vary between frames → owner reviews the creature and in-engine readability before acceptance.
- Tight spaces can trap bots or make tags unfair → deterministic navigation tests and actual playtesting; revise tuning before acceptance.
- The room has three existing spawn points → support one to three bots only after adding and validating enough distinct clear starting positions.
