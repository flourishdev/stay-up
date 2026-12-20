# Stay Up! — Product Vision and Requirements

> **Status:** Working product specification · **Version:** 0.2 · **Last updated:** 2026-12-13
>
> This document captures the current direction. Items marked **Proposed** are not final product decisions.

## 1. Elevator pitch

**Stay Up!** is a family-friendly, browser-based, angled top-down multiplayer game about the timeless struggle between bedtime and playtime. Kids race around a cozy house doing mischievous activities while one player, secretly a **sleep fairy disguised as a kid**, tries to put everyone peacefully to sleep without being discovered.

**Tagline:** *Just five more minutes...*

The game combines playful movement, social deduction, and lighthearted competition. Neither team is evil: the kids want more time to play; the fairy wants everyone to get some rest.

## 2. Product pillars

1. **Opposing goals, not good versus evil.** Both sides have understandable motivations. The fairy is caring and persistent, not malicious; the kids are playful and mischievous, not villains.
2. **Family-friendly suspense.** Suspicion and surprise without violence, cruelty, gore, or horror.
3. **Easy to join, fun with friends.** Short sessions, simple controls, and private rooms accessed through invitation codes.
4. **Readable, expressive action.** Movement and interactions must be clear at a glance, even with several players on screen.
5. **Small playable milestones.** Validate the feel of movement and tag before investing in the complete deduction game.

## 3. Audience and platform

- **Primary audience:** Families and groups of friends who enjoy accessible multiplayer party games.
- **Initial platform:** Desktop web browsers; keyboard controls.
- **Future consideration:** Mobile and touch input, subject to playtesting and scope.
- **Initial room size:** 4–8 players, with bots available to fill gaps and support testing.
- **Initial session model:** Private, friend-hosted rooms using shareable invitation codes; public matchmaking is out of initial scope.
- **Session duration:** **TBD** through playtesting.

## 4. Core fantasy and player roles

### Kids

Kids explore the bedroom or house, complete silly after-bedtime activities, avoid being put to sleep, and try to identify the disguised fairy. Example activities include:

- Sneaking candy.
- Jumping on beds.
- Investigating presents.
- Other age-appropriate bedtime mischief to be designed later.

### Sleep fairy

The fairy is an ordinary-looking child in every respect during normal play, using the same character models, movement and ordinary animations as other kids. Their secret role grants a deliberate proximity-based action: briefly pull out a wand, sprinkle fairy dust on a nearby child, then conceal the wand again. In the bedtime game, a successful action puts the target peacefully to sleep. Other players may witness the action when it is within their permitted field of view. Range, cooldowns, targeting, timing and counterplay are **TBD**.

### Fog of war

Each player has a limited view of the room and other players. Fog of war creates opportunities to act unseen and allows witnesses to discover suspicious behavior. Players must not see concealed wand actions or dust outside their permitted visibility. Walls and designated obstacles blocking sight are proposed; exact radius, occlusion, partial visibility, sound and reveal rules require specification and playtesting.

### Tone of outcomes

- **Fairy victory:** The kids are peacefully asleep and the room is finally quiet.
- **Kids' victory:** The kids earn more playtime; the fairy is comically exasperated.
- Losing should feel amusing rather than punishing.

## 5. Core gameplay loop — target vision

1. Friends enter a private room; bots can supplement the player count.
2. Players spawn as kids; one participant secretly receives the fairy role.
3. Kids move through the environment and perform mischief activities.
4. The fairy attempts to put kids to sleep without revealing their identity.
5. Players observe suspicious behavior and eventually participate in a social-deduction process.
6. A round ends when a defined team win condition is met.

**Not yet decided:** Exact role assignment, task quotas, meeting triggers, voting rules, sleeping-player participation, round timer, and win-condition thresholds. These require explicit design and playtesting before implementation.

## 6. First playable prototype: bedroom tag

The first milestone is **not** the full hidden-role game. It is a deliberately small, playable top-down tag experience that validates movement, readability, and interactions.

### Initial environment

- One single-screen bedroom or small house room.
- Beds, wardrobe, toy chest, window, door, dresser, rug, toys, and decorations.
- Solid furniture and boundaries have collision; some objects are decorative only.
- Clear pathways and sufficient open floor for running and chasing.
- No camera scrolling initially unless testing demonstrates a need.

### Controls and feel

- Keyboard movement with responsive acceleration/animation as appropriate.
- Top-down player movement with consistent collision handling.
- Clear visual indication of who is “it” during the tag prototype.
- Tag behavior must be easy to understand and test.
- Tagging uses the same deliberate proximity-based wand-and-fairy-dust action planned for the final game, rather than automatic contact alone.
- **Proposed prototype outcome:** transfer “it” to the tagged child instead of putting them to sleep. Keep the prototype role indicator separate from ordinary character artwork; remove public role indicators in hidden-role mode.

**Current local tag mode:** The owner accepted the M2 free-play tag experience.
One human can select among five child appearances and play with one to three
local bots. A successful tag transfers the visible fairy role; the tagged
participant rests for two seconds before becoming the fairy. This visible-fairy
presentation is specific to tag mode and does not decide hidden-role rules.

An offline bedroom line-of-sight implementation is being developed after M2:
the wardrobe blocks sight, but the bed and chest do not. Both bot targeting and
tag eligibility use that visibility. This first local implementation does not
settle the future house layout, other sight blockers, multiplayer visibility,
or the final hidden-role game's rules.

### Bot behavior

Bots arrive early so gameplay can be tested without recruiting a group:

- When **not “it”**, wander around the room and avoid obstacles.
- When **“it”**, pursue a player and attempt to tag them.
- Use the same movement and game-rule interfaces as human players wherever practical.
- Bot count should be configurable for development.

## 7. Visual and audio direction

### Art style — agreed

- **2D angled top-down (three-quarter orthographic), cartoon / hand-drawn** illustrations; **not pixel art**.
- Human/cartoon character proportions rather than chibi or oversized heads.
- Warm, cozy, colorful, approachable, slightly storybook-like aesthetic.
- Balanced environmental detail: lived-in furniture and toys without obscuring movement or interactions.
- Clean, gently organic outlines and soft shadows for depth.

### Visual hierarchy

1. Player characters — highest readability.
2. Interactive objects — clear affordances.
3. Furniture and obstacles — visually legible collision boundaries.
4. Decorative props — lower contrast and visual weight.
5. Background texture — quietest layer.

### Asset guidelines — proposed

- Transparent PNG runtime sprites, with original editable artwork retained separately.
- Consistent scale, anchor points, and collision silhouettes.
- Four-direction character animation where useful; initial idle/walk/run states, with sleep animations later.
- Validate real on-screen scale and readability in the engine before locking dimensions.

### Sound — TBD

Favor whimsical, gentle, non-threatening audio cues. Specific music, sound design, and accessibility settings will be determined later.

## 8. Development milestones

| Milestone | Outcome | Indicative scope |
| --- | --- | --- |
| **M0 — Project Foundation** | Reliable development workflow | Repository, TypeScript, Phaser, formatting/linting, unit and browser tests, CI, OpenSpec |
| **M1 — Bedroom Playground** | One human can move in a playable room | Map, sprites, keyboard input, animation, collisions, boundaries, initial wand/dust animation |
| **M2 — Computer Players** | Tag is playable with bots | Configurable bots, wandering, obstacle avoidance, chasing, proximity-based magical tagging |
| **M3 — Multiplayer Rooms** | Friends can enter the same room | Private room codes, 4–8 participants, server synchronization, server-controlled bots |
| **M4 — Multiplayer Tag** | Networked tag feels reliable | Authoritative magical tagging, fog of war, interaction rules, cooldowns, disconnect/reconnect behavior |
| **M5 — Bedtime Game** | Core hidden-role loop exists | Secret fairy, reuse of magical tagging with sleep outcome, mischief activities, phases, team victory conditions |
| **M6 — Social Deduction** | Players can investigate and decide | Discussion, voting or equivalent mechanism, role balancing, usability |
| **M7 — Polish & Release** | Safe, polished playable release | Security, performance, deployment, accessibility, mobile evaluation, monitoring |

Milestones represent **sequencing**, not commitments to dates. Keep detailed issue planning focused on the current and next milestone.

**Current direction:** The owner accepted M2 and elected to pursue reusable
offline map and visibility work before multiplayer rooms. M3 still denotes
multiplayer sessions, and M4 still includes server-authoritative networked fog
of war; early local visibility does not complete either milestone.

## 9. MVP boundaries

### In early scope

- A single coherent playable room.
- Responsive top-down controls and collisions.
- Bots for local testing and room filling.
- Private multiplayer rooms once the local prototype is proven.
- Eventually, one secret fairy role and a complete round loop.

### Not in early scope

- Public matchmaking and accounts/social graphs.
- Multiple maps or extensive cosmetic customization.
- Mobile-first controls.
- Complex AI or procedural world generation.
- Monetization, in-game purchases, or live-service features.

## 10. Product quality and accessibility

- Clear contrast and non-color-only indicators for important game state.
- Straightforward keyboard controls and visible control instructions.
- Sensible reduced-motion/audio settings as the product matures.
- Avoid chat or account features until their moderation, privacy, and safety implications are understood.
- Protect the secret role from being exposed through client data or debugging overlays in production.
- Favor predictable, readable game mechanics over visual effects that interfere with play.

## 11. Success criteria by stage

- **M1:** A player can launch the game in a browser, navigate the bedroom, and cannot pass through solid furniture or room boundaries.
- **M2:** A human can play a repeatable game of proximity-based magical tag against configurable bots; bots navigate the room well enough for meaningful testing.
- **M3–M4:** Multiple browser clients can join one private room, observe consistent player positions, and play a fair server-authoritative magical tag round with fog of war and no unauthorized action disclosure.
- **M5–M6:** A group can complete an understandable, fun round with a concealed fairy role and clear victory feedback.

Quantitative targets for frame rate, latency, round length, and retention are **TBD** and should be measured rather than invented.

## 12. Open product decisions

- What range, target selection, facing, cooldown and animation timing govern magical tagging? Can sleeping kids still participate?
- What visibility radius, occlusion, partial-action visibility and sound rules should fog of war use?
- How do kids identify or counter the fairy?
- Are meetings and voting part of the final loop, or is another deduction mechanic better?
- How many activities must kids complete to win?
- How should bot behavior work when the fairy is hidden?
- How long should rounds last, and how do we avoid players waiting idly?
- Should a later map be one bedroom, a multi-room house, or both?
- Is **Stay Up!** available as a public-facing game name? Check trademark and storefront conflicts before launch.

## 13. Specification workflow

This document describes **product intent**. Detailed, testable behavior should live in versioned **OpenSpec** changes/specifications. An approved spec should identify acceptance criteria before the corresponding implementation work begins. Product decisions that change the game vision should be reflected here.
