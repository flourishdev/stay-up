# Stay Up! --- Art Direction

**Version:** 1.1\
**Status:** Agreed creative direction; technical asset specifications pending prototype validation.

## 1. Purpose

This document establishes the visual identity and asset production guidelines for Stay Up!, a family-friendly multiplayer social deduction game about children resisting bedtime and a disguised sleep fairy trying to restore quiet. Read alongside PRODUCT.md, ARCHITECTURE.md, AGENTS.md and applicable OpenSpec requirements.

## 2. Creative pillars

-   **Cozy and playful:** A warm, illustrated storybook world with familiar childhood spaces, toys and bedtime rituals.
-   **Mischief without malice:** Neither the children nor the sleep fairy is evil. Both pursue understandable, opposing goals.
-   **Expressive characters:** Personality comes through posture, faces, pajamas and animation rather than exaggerated proportions.
-   **Gameplay first:** Visual charm must never obscure navigation, interactions or important game state.
-   **Hand-drawn cartoon:** Clean, slightly organic outlines, soft shading and subtle dimensionality. Do not use pixel art as the target aesthetic.

## 3. Camera and perspective

Use a fixed, angled top-down (three-quarter) orthographic visual perspective. The viewer sees the tops and front-facing surfaces of furniture and characters, rather than looking directly overhead. Keep the room aligned to the horizontal and vertical gameplay axes; do not rotate the world into an isometric diamond grid.

Gameplay remains on a two-dimensional ground plane. The perspective is achieved through consistent sprite illustration and layering, not a requirement for a 3D engine. Use ground-contact points for positioning and depth sorting where appropriate. A character should appear in front of or behind furniture according to their position on the floor.

For M1, favor a single-screen bedroom with clearly visible playable boundaries. Larger maps and camera scrolling may be introduced later. Validate the precise viewing angle, scale and occlusion rules with the prototype before standardizing production assets. Avoid tall foreground objects that hide players or routes for extended periods.

## 4. Environment

### First map: the bedroom

Create a cozy, lived-in children's bedroom with balanced detail and generous open floor space for running and tag. Candidate furnishings include beds, wardrobe, dresser, toy chest, rug, window, door and scattered toys. Candy and presents may support future activities. Not every prop needs to be interactive in M1.

Use warm materials, soft shapes and recognizable silhouettes. Keep walkable routes visually obvious. Furniture collision footprints should correspond to their ground-level occupied space, rather than the entire visible sprite. Decorative floor elements should not imply obstacles unless they actually block movement.

### Visual hierarchy

  -----------------------------------------------------------------------------------------------------------------------
  Priority                Elements                                       Treatment
  ----------------------- ---------------------------------------------- ------------------------------------------------
  Highest                 Player characters and critical game feedback   Distinct silhouettes and strong local contrast

  High                    Interactive objects and objectives             Recognizable forms and clear interaction cues

  Medium                  Furniture and obstacles                        Readable boundaries, restrained detail

  Low                     Toys and decorative props                      Supporting color and texture

  Lowest                  Floor and background textures                  Subtle patterns, minimal distraction
  -----------------------------------------------------------------------------------------------------------------------

## 5. Characters

Use proportional human/cartoon anatomy, not chibi or oversized heads. Characters should read as children through age-appropriate proportions, clothing and movement. Provide varied appearances, hairstyles, skin tones and pajama designs without stereotypes. Maintain consistent apparent scale, perspective, outline treatment and ground-contact anchors.

The sleep fairy uses the same ordinary child character assets, clothing options, movement and idle animations as any other player. No unique fairy costume, wings, permanent wand, aura or other passive role tell is permitted. Only the deliberate magical action briefly reveals a wand and fairy dust. Any role-specific feedback must respect the visibility rules in the relevant gameplay specification.

### Magical tag animation

Use the same visual sequence in the initial tag prototype and final bedtime game: ordinary child pose, briefly reveal wand, sprinkle fairy dust toward a nearby target, conceal wand and return to ordinary animation. Keep the wand and dust separable from ordinary character art. The prototype uses tag feedback (role transfer is proposed); the bedtime game adds a peaceful sleep reaction. No violent impact or injury imagery. Exact animation duration, facing, movement restrictions and effect scale require prototype validation.

The fairy's magic should feel gentle and whimsical, not threatening. Sleeping characters should look comfortably asleep, never injured or dead. Victory and defeat presentation should remain playful and respectful of both sides.

## 6. Color, lighting and effects

Favor a warm, welcoming palette with soft nighttime blues, warm creams, muted wood tones and playful accents. These are directional suggestions, not approved fixed color swatches. Keep lighting consistent across assets, with soft shadows that ground objects and characters. Avoid photorealistic rendering, heavy darkness, excessive bloom and harsh horror imagery.

### Fog of war

Planned for networked tag (M4), fog of war should clearly distinguish visible and concealed space without turning the cozy bedroom into a horror setting. Use a restrained, readable treatment; exact mask style and visibility boundaries are pending validation. Wand, dust, character reactions and other dynamic effects must not bleed into concealed areas or reveal unauthorized activity. The renderer consumes permitted visibility and events; it does not determine gameplay authorization. Test layering and partial visibility with representative furniture and multiple characters.

Reserve strong contrast and saturated accents for important gameplay information. Sleep effects may use gentle sparkles, drifting stars or sleep symbols; validate their readability and role visibility before adoption. Avoid rapid flashing and provide reduced-motion alternatives for nonessential effects where practical.

## 7. Animation

  Animation      Target milestone / intent
  -------------- --------------------------------------------------------
  Idle           M1; subtle, readable resting pose
  Walk/run       M1; responsive movement with consistent ground contact
  Wand/dust      M1 initial animation; M2/M4 playable magical tagging
  Tag feedback   M2/M4; clear, nonviolent feedback
  Interact       Later activities; communicate action clearly
  Sleep          M5; gentle transition into peaceful sleep
  Celebration    Later polish; playful outcome feedback

Plan for four-direction character animation (up, down, left, right). Diagonal movement can reuse suitable directional animations initially. Mirroring is acceptable only where asymmetric details remain correct. Keep motion responsive; animation must not unnecessarily delay movement or input. Exact frame counts, frame rates and animation timing are prototype decisions.

## 8. Asset production standards

-   Retain editable source artwork separately from optimized runtime exports.
-   Prefer transparent PNG exports for character and object sprites initially; evaluate atlases and alternative formats when needed.
-   Keep floor, furniture, decorative props, characters and effects separable where collision, layering or interaction requires it.
-   Use consistent sprite dimensions or frame bounds within an animation set, stable ground-contact anchors, and consistent scale across characters.
-   Keep collision geometry and gameplay metadata separate from artwork. Use explicit footprints and interaction points.
-   Use lowercase kebab-case asset names and descriptive identifiers, e.g. `kid-blue-pajamas-walk-down.png`.
-   Avoid baked-in UI text, gameplay indicators or hidden-role information in reusable sprites.
-   Record asset origin, author, license and attribution requirements. Use only assets with appropriate rights for the intended distribution; do not copy reference-game artwork.
-   Optimize runtime assets for browser loading and rendering without sacrificing readability. Validate texture sizes and memory usage before committing to production budgets.

Suggested organization (confirm with ARCHITECTURE.md and the implementation proposal):

``` text
art/                         # Editable artwork and visual references
  concepts/
  source/
apps/game/                   # Game application
  public/assets/             # Proposed runtime asset location
    characters/
    environments/
    props/
    effects/
    ui/
```

Do not create unused directories or introduce an asset pipeline prematurely. Runtime asset paths and packaging should follow the approved build architecture.

## 9. UI and accessibility

Use friendly, legible typography and clear visual feedback. Menus and HUD elements should complement the illustrated world without competing with gameplay. Do not rely on color alone to identify players, objectives or state; combine color with names, shapes, icons or patterns as appropriate. Maintain readable contrast and test at supported desktop viewport sizes. Avoid excessive screen shake, flashing or visually overwhelming effects. Mobile layout and touch controls are future scope.

## 10. Prototype and review process

The Art & UX agent should propose a bedroom layout and representative character before large-scale asset production. The Product Owner approves the creative direction; the Technical Lead validates integration feasibility; QA checks readability, layering and gameplay behavior. Use OpenSpec for changes that affect gameplay requirements or acceptance criteria.

M1 visual acceptance checklist:

-   [ ] Bedroom and characters share a consistent angled top-down perspective.
-   [ ] Art is hand-drawn cartoon rather than pixel art, with proportional characters.
-   [ ] Walkable routes and obstacles are easy to distinguish.
-   [ ] Characters remain identifiable during movement and around furniture.
-   [ ] Depth sorting and collision footprints behave consistently.
-   [ ] Assets render without unintended clipping, seams or animation jitter.
-   [ ] Visual style supports the cozy, family-friendly tone.
-   [ ] Asset provenance and usage rights are documented.

Concept images are references, not automatically production-ready assets. Review actual in-engine screenshots and playtests before approving a reusable asset standard.

## 11. Decisions and open questions

**Agreed:** Ordinary child appearance for the secret fairy; temporary wand and dust action reused for tag; fog of war with observable permitted actions; hand-drawn cartoon style; proportional characters; balanced environmental detail; angled top-down orthographic visual perspective; playful, nonviolent conflict; initial bedroom map.

**Pending prototype validation:** Exact camera angle, world-to-sprite scale, sprite resolution, animation frame counts, final palette, lighting direction, texture atlas strategy, occlusion treatment, fog mask style, wand/dust timing and asset performance budgets.

**Deferred:** Additional rooms, larger maps, mobile-specific UI, extensive character customization and final release polish.

Update this document when creative decisions are approved. Keep it aligned with the product specification and architecture; do not treat suggested implementation details as finalized requirements.
