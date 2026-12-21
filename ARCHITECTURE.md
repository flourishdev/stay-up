# Stay Up! — Technical Architecture

> **Status:** Proposed architecture · **Version:** 0.2 · **Last updated:** 2026-12-13
>
> This is a pragmatic starting design, not a claim that all components already exist. Implement only what the current milestone needs.

## 1. Goals and constraints

**Stay Up!** is a browser-based, 2D angled top-down multiplayer game with an initial single-player/bot prototype and later private rooms for 4–8 participants.

Architecture priorities:

1. **Playable early:** Favor a thin vertical slice over premature platform work.
2. **Type-safe and maintainable:** Strict TypeScript, clear module boundaries, readable interfaces.
3. **Testable game rules:** Keep core mechanics independent of rendering and transport where practical.
4. **Server-authoritative multiplayer:** Never trust clients to decide secret roles, valid tags, or victories.
5. **Low operating cost:** Start with one small server process when multiplayer is introduced; avoid unnecessary distributed infrastructure.
6. **Secure by design:** Validate network input and keep secret game information server-side.
7. **Automated quality gates:** Unit and functional tests run on every pull request and main-branch build.

## 2. Proposed technology stack

| Concern | Proposed choice | Rationale / decision status |
| --- | --- | --- |
| Language | **TypeScript**, strict mode | Agreed direction; shared types and familiar tooling |
| Browser game engine | **Phaser 3** | Proposed: established 2D rendering, sprites, input, collisions |
| Frontend tooling | **Vite** | Proposed: fast local development and static build output |
| Backend runtime | **Node.js + TypeScript** | Proposed: familiar ecosystem and persistent multiplayer server |
| Multiplayer framework | **Colyseus** | **Evaluate before adoption**: room lifecycle and state synchronization; avoid locking in before M3 |
| Unit tests | **Vitest** | Proposed: fast TS-friendly tests for shared logic and client code |
| Browser functional tests | **Playwright** | Proposed: real-browser startup, movement, and UI smoke tests |
| CI | **GitHub Actions** | Proposed: typecheck, lint, tests, builds on PRs and main |
| Specifications | **OpenSpec** | Desired requirements/change workflow; choose tooling/version at M0 |
| Package manager | **npm workspaces** | Proposed low-friction monorepo baseline; reconsider only if needed |

**Version policy:** Pin and review actual dependency versions during M0. Do not assume that the latest version of a library is compatible without checking its documentation and running tests.

## 3. Milestone-driven deployment model

### M0–M2: local-first browser prototype

```text
Keyboard input
      |
      v
Phaser browser client
  |         |
  |         +--> Renderer, animations, input, collision presentation
  |
  +--> Shared game rules / local simulation
              |
              +--> Human controller
              +--> Bot controllers
```

- Run locally with Vite.
- Do not require a server, database, cloud account, or login to test movement/tag.
- Separate *intent* (human or bot commands) from *game-rule resolution* so networking can be added later.
- Local physics/collision choices should be documented to avoid inconsistent behavior when authority moves server-side.

### M3 onward: server-authoritative rooms

```text
Browser client A ----\
Browser client B -----+---- WebSocket ----> Node.js game server
Browser client C ----/                       |
                                             +--> Room lifecycle and codes
                                             +--> Authoritative game simulation
                                             +--> Server-owned bots
                                             +--> Role and rule validation
                                             +--> State updates to clients
```

- Clients send bounded, validated **input intentions**, not trusted final positions or game outcomes.
- The server owns authoritative player state, tags, roles, sleep state, timers, and win conditions.
- Clients render server state, using interpolation/prediction only where justified by playtesting.
- The server sends **player-specific views** of state; hidden roles and privileged information must never be broadcast to unauthorized clients.
- Room codes identify private rooms but are **not a security boundary**; add appropriate join validation and rate limiting.

## 4. Proposed repository layout

```text
stay-up/
├── apps/
│   ├── game/                 # Phaser + Vite browser client (M0/M1)
│   └── server/               # Node multiplayer server (add at M3)
├── packages/
│   ├── game-logic/           # Pure game rules and simulation primitives
│   └── shared/               # Shared contracts/types, no secrets
├── openspec/                 # Requirements, proposals, accepted changes
├── .github/
│   └── workflows/            # CI pipelines
├── AGENTS.md                 # Codex/agent contributor guidance
├── PRODUCT.md                # Product intent and milestones
├── ARCHITECTURE.md           # This document
├── ART_DIRECTION.md          # Visual style and asset guidelines (planned)
├── README.md
├── package.json              # Workspace scripts
└── package-lock.json
```

**Incremental implementation:** Create directories when first needed. For M0, a single `apps/game` plus a small game-logic package is sufficient; an empty server project is optional and should not slow down the first playable build.

## 5. Module responsibilities

### `apps/game`

- Phaser scenes, rendering, camera, sprites, animations, audio, and user input.
- UI for menus, room joining, game state, and results.
- Local development adapter before networking exists; network adapter later.
- Should **not** be the source of truth for secret roles or multiplayer outcomes.

### `packages/game-logic`

- Game-state transitions and rule validation.
- Tag and sleep interaction rules.
- Movement intent contracts and simulation utilities where appropriate.
- Deterministic logic with injected time/randomness for reproducible tests.
- Bot decision interfaces; bot behavior should use the same action pathway as humans.
- Avoid Phaser imports so core rules can be unit tested without a browser.

### `packages/shared`

- Safe-to-share TypeScript types, message schemas, constants, and protocol versions.
- Runtime validation schemas for external messages, when networking begins.
- Never include private server state, secret role assignments for other players, or credentials in client bundles.

### `apps/server` (M3+)

- Room creation, joining, disconnection, and cleanup.
- Server simulation tick and authoritative state.
- Input validation, player ownership checks, rate limiting, and role-specific output filtering.
- Server-side bot execution and game lifecycle.
- Health checks and operational logging without leaking sensitive session data.

## 6. Game state and simulation

A minimal conceptual model:

```ts
interface PlayerState {
  id: string;
  position: { x: number; y: number };
  facing: 'up' | 'down' | 'left' | 'right';
  // Additional public state added only as needed.
}

interface MovementIntent {
  x: number; // normalized / bounded horizontal direction
  y: number; // normalized / bounded vertical direction
}
```

These are **illustrative**, not frozen API contracts. Keep private role data in separate server-only structures when introduced.

### Simulation principles

- Choose and document a fixed or otherwise deterministic update strategy before networking.
- Normalize movement and constrain speed so diagonal input is not faster by accident.
- Resolve movement against map bounds and solid obstacles.
- Separate collision shapes from decorative art.
- Make tag outcomes a game-rule decision, not a rendering overlap side effect.

### Reusable magical interaction

Use a shared gameplay action for both prototype tagging and the later fairy sleep ability. The proposed design separates action intent, eligibility validation, outcome resolution and presentation. Humans and bots submit the same kind of intent; the local simulation resolves it before multiplayer, and the authoritative server resolves it from M3 onward when the action is available. Validate actor eligibility, target eligibility, authoritative proximity, cooldown and any approved facing or obstruction rules. Never trust a client-selected outcome or claimed distance. The prototype is proposed to transfer “it”; the bedtime mode applies sleep. Wand and dust animation are presentation of the action, not the source of truth for its outcome. Keep exact timings and target selection in OpenSpec rather than hard-coding unapproved rules.

Use ordinary character assets for every role. A fixed angled top-down orthographic illustration and ground-plane collision/depth sorting preserve the 2D simulation.
- Treat bot actions and human actions consistently in rule validation.
- Introduce client-side prediction/interpolation only after measuring network feel.

## 7. Networking design (planned for M3)

### Messages

Use explicit, versioned message contracts. Likely categories:

- **Client → server:** join room, movement intent, interaction intent, ready state.
- **Server → client:** join result, room snapshot, public state updates, personal/private state, game events, errors.

**Security rule:** A client may request an action, but it cannot assert that the action succeeded.

### Room lifecycle

1. A host creates a private room and receives a short code.
2. Friends join using the code.
3. The server validates capacity and tracks connected participants.
4. Bots can fill available seats according to room configuration.
5. The server starts, updates, and ends rounds.
6. Disconnects, reconnection grace periods, abandoned rooms, and cleanup are handled explicitly.

Exact reconnection, host migration, and room persistence policies are **TBD**.

### State visibility

Plan for **public state**, **per-player private state**, and **server-only state**. The hidden fairy role must not leak through a shared snapshot, browser bundle, network event, or client-side debug tool. Test this property directly once hidden roles exist.

### Fog of war and witnessed actions

**Local bedroom visibility:** `apps/game/src/map-geometry.ts` defines separate
movement-obstacle and sight-blocker rectangles, and `line-of-sight.ts` provides
a Phaser-independent finite segment test. A blocker touching the segment,
including an endpoint or corner, blocks sight; callers provide finite coordinates
and non-negative rectangle dimensions (zero thickness represents a wall).
Doorways can be represented by gaps between wall rectangles. In local tag the wardrobe blocks sight; the bed
and chest block movement but not sight. Tags require an unobstructed path, and
the fairy bot pursues visible players or patrols when none are visible. The
scene dims occluded floor and hides obstructed actors and effects. The
overlay uses a viewport-bounded visibility polygon, camera overscan and a
6-pixel Canvas 2D blur; entity visibility and tag decisions use the unblurred
ground-point test. This is an
approximate visual overlay over an exact ground-point test, not multiplayer
security. The basic `MapGeometry` interface contains only obstacle arrays; the
separate `MultiRoomMap` model below adds room bounds and doorway metadata. The
single-room playground still uses its existing furniture movement data.
Sight radius, additional furniture classifications and partial visibility remain
product decisions.

**Multi-room data model:** `apps/game/src/multi-room-map.ts` provides a pure,
data-only model of rectangular rooms, shared-wall doorways and independent
movement/sight obstacles. `validateMultiRoomMap` checks room IDs, finite positive
room and obstacle sizes, non-overlapping room interiors, distinct connected rooms,
and finite non-overlapping doorway openings on shared walls. `mapSightBlockers`
validates the map and derives zero-thickness wall segments with gaps for open
doors and blockers for closed doors; touching a segment blocks line of sight.
Hallways may be represented as rooms. The model does not create a house layout,
change bedroom gameplay or navigation, implement door controls, or decide how
door state affects movement. Future multiplayer must enforce recipient-specific
server filtering rather than trusting this local geometry or a visual mask.

**Two-room tag integration:** `tag-world.ts` defines a replaceable, initially open
two-room layout using that map model. Local tag movement, bot routing, sight,
magic and fog use open or closed geometry; the single-room playground remains
separate. The tag camera follows the human within the 1500-by-510 visual world
bounds, including decorative margins outside the walkable floor. This is not the
final house design or multiplayer. The local integration handles the current
vertical doorway only; the data model also supports horizontal doorways.

Target M4 for networked fog of war. The proposed architecture computes each player's authorized visibility on the server using authoritative positions and approved visibility geometry. Keep movement collision and sight obstruction metadata distinct where necessary. Render fog on the client from permitted information; a graphical mask alone is not a security boundary. Filter snapshots, entity updates, action events and associated effects per recipient, including wand and dust animations. A witness may infer the fairy's identity from legitimately observed actions, but events must not expose unrelated private role data. Define what actors, targets and partial witnesses may receive in OpenSpec. Avoid replaying concealed historical actions on reconnect or when an entity becomes visible again. Exact radius, occlusion algorithm, update cadence and audio rules remain open; validate framework support for recipient-specific replication before adoption.

Test visible versus concealed actions, visibility transitions, obstacle boundaries, reconnect snapshots and unauthorized event payloads using multiple clients. Inspect actual network data, not only rendered screens.

## 8. Bots and AI

Bot architecture should allow the same controller interface to produce intentions for either a human or a bot.

**M2 baseline:**

- Wander while not “it.”
- Chase the human or a suitable target while “it.”
- Respect collision and navigation constraints.
- Use simple, predictable logic before adopting complex pathfinding.
- Support deterministic seeds and test scenarios.

**M3+:** Run bots on the server to prevent client disagreements and cheating. Hidden-role bot behavior is a later product design question, not an M2 requirement.

## 9. Testing and continuous integration

### Unit tests — Vitest

- Movement normalization and bounds.
- Collision and interaction rules.
- Tag eligibility and state transitions, including range boundaries, invalid targets, cooldowns, bot parity and mode-specific outcomes.
- Bot behavior under controlled scenarios.
- Later: sleep mechanics, role visibility, victory conditions; fog-of-war filtering and witness event authorization in M4.

### Browser tests — Playwright

- Game loads without console/runtime errors.
- Player appears and responds to keyboard input.
- Player cannot move through a representative obstacle.
- Later: two-browser room join and a basic multiplayer interaction.

### CI — GitHub Actions

Run on pull requests and pushes to the main branch:

1. Install from the committed lockfile (`npm ci`).
2. Lint and format checks.
3. Typecheck.
4. Unit tests.
5. Production build.
6. Relevant Playwright functional tests.

Keep CI deterministic; cache dependencies where useful. Avoid marking failing tests as optional. Browser tests should use headless browsers and predictable fixtures.

## 10. Security and privacy

- Validate all untrusted input at the server boundary; enforce type, size, range, frequency, and room membership.
- Authorize actions against the server's current game state.
- Do not trust client-reported position, tag results, identity, or role.
- Never expose secret roles to unauthorized players.
- Use TLS (`https`/`wss`) in production.
- Rate-limit room creation, join attempts, and gameplay actions.
- Avoid storing unnecessary personal information; private rooms should not require accounts initially.
- Keep credentials in environment variables or managed secrets; never commit `.env` files containing secrets.
- Use dependency scanning, lockfiles, and routine upgrades.
- Plan moderation and child-safety measures before adding free-text chat or public discovery.
- Record minimal operational logs; avoid logging private room codes unnecessarily.

## 11. Hosting and operations (deferred)

For M0–M2, local development and a static preview are enough. For multiplayer, prefer a small service capable of maintaining persistent WebSocket connections. **Do not assume short-lived serverless request handlers can host active game rooms.**

Start with a single region and one server instance if measured capacity permits. Horizontal scaling, shared room registries, managed databases, and Kubernetes are **not** initial requirements. Evaluate hosting cost, idle shutdown, monitoring, backups (if persistent data is added), and deployment rollback before M3/M7.

## 12. Engineering workflow

1. Capture intended behavior in an OpenSpec proposal/spec with acceptance criteria.
2. Create a small GitHub issue linked to the relevant milestone.
3. Implement the smallest playable/testable change.
4. Add or update unit and functional tests with the code.
5. Open a pull request; CI must pass before merging.
6. Review implementation, gameplay feel, and spec alignment.
7. Update this document when an architectural decision changes.

Use `AGENTS.md` to guide Codex and other coding agents. Agents may propose code, tests, and documentation, but a human reviews and approves changes. Avoid asking an agent to implement an entire future milestone in one pass.

## 13. Architectural decisions to validate

| Decision | When | Validation question |
| --- | --- | --- |
| Phaser 3 + Vite compatibility | M0 | Does a clean TS project build and run with our chosen versions? |
| Game-logic separation | M1 | Can movement/tag rules be tested without starting Phaser? |
| Collision ownership | M1–M3 | Can client rendering and server simulation agree on obstacles and movement? |
| Bot navigation approach | M2 | Can simple steering navigate the actual bedroom reliably? |
| Colyseus vs. custom WebSockets | Before M3 | Does the framework simplify room lifecycle and authority enough to justify its complexity? |
| Simulation/update frequency | Before M3 | What rate meets gameplay feel and hosting constraints? |
| Deployment provider | Before M3 | What is the lowest-cost reliable host for persistent WebSockets? |
| Hidden-role state partitioning | Before M5 | Can tests prove unauthorized clients never receive the role? |

## 14. Non-goals for initial architecture

- Microservices, distributed event buses, or Kubernetes.
- A database before persistence is required.
- Complex authentication or public social features.
- General-purpose entity-component frameworks beyond what the game needs.
- Building a custom engine or network protocol without demonstrated need.

## 15. Next implementation step

The owner accepted the local M2 fairy-tag experience and the provisional
two-room visibility implementation. An initial local interactive door is under
review; the final house layout remains to be specified. Do not treat local geometry or rendering as
server-side authorization. Multiplayer rooms and server-owned simulation remain
later work. See [offline doors and M3 planning](docs/offline-doors-and-m3-plan.md).
