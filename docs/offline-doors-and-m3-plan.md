# Offline Doors and M3 Planning

Status: planning handoff, not approval to implement. The two-room door prototype is implemented. The linked OpenSpec plans supersede the earlier draft sequence.

## Implementation order

1. [Korben’s house tasks](../openspec/changes/add-korben-house/tasks.md) and [design](../openspec/changes/add-korben-house/design.md): register the supplied tag v3 floor, blocker and standing-position layout. Confirm scale, door selection and spawns, and verify actual in-game clearance. Deliver the shared map and offline play before network integration.
2. [M3 tasks](../openspec/changes/add-private-multiplayer-rooms/tasks.md) and [design](../openspec/changes/add-private-multiplayer-rooms/design.md): see the [approved local transport and performance targets](m3-transport-decision.md). The evaluation below is historical.
3. M4 adds authoritative network tag and magical effects; M5 adds deduction. Fairy travel and fullscreen remain independent backlog proposals.

Each numbered work package is a review boundary. Use feature → test → main with owner-authorized merges. Run the repository format, lint, typecheck, unit, game build and browser scripts, plus new server checks where applicable. Record evidence and unresolved risks in each PR. Do not assume temporary spike files are available.

## 1. Offline door design

### Owner-approved constraints

- Walls and closed doors block sight and wand actions. An open doorway allows sight when no other blocker intervenes.
- Players can travel between spaces. The initial local tag door starts open and is interactive.
- A nearby player opens or closes a door with **F**. A person occupying the doorway does not prevent opening or closing.
- Opening and closing each take approximately one second. While a door is transitioning, it cannot be commanded to reverse direction; the transition completes first. This is a transition lock, not a separate post-transition cooldown.
- A closed door blocks passage. If it closes while someone occupies the doorway, assign that person to the room they are more in and allow them to move out into that room. If they are perfectly centered, add 0.0001 to both x and y coordinates to break the tie, then determine their room.
- Players can pass through a door while it is closing, until it is fully closed. Bots can operate doors too.
- Players can also pass through as soon as a door starts opening; wand actions work through the opening door. For the initial version, line of sight may switch to open immediately rather than tracking the moving door edge.
- For the initial version, sight and wand actions stay unblocked during closing until the door is fully closed.
- Movement obstacles and sight blockers remain separate concepts, derived from one consistent world state.
- The future server decides which player information each recipient may receive; client-side fog is not authorization.

### Existing prototype

The two-room implementation uses 60 units of reach from the nearest point on the doorway, a visible transition, text status and bot operation. Preserve it as the regression fixture. The house plan extends these rules to multiple independent portals.

## 2. M3 private multiplayer rooms

The milestone in PRODUCT.md is private rooms for 4–8 participants, synchronized players and server-controlled bots. M4 covers multiplayer tag and fog; M5 is the hidden-role game. Local offline line of sight does not complete any of these milestones.

### Owner decisions

- Players join a private room with an invitation code, without a separate host-approval step.
- When the host leaves, host control transfers to another player.
- A room can start with fewer human players and bots filling places; the host chooses the bots.
- A disconnected player's character stands still while they can reconnect; a bot does not take over that character.
- If all humans disconnect unintentionally, pause bots, reject new admissions and preserve the room for returning players for 60 seconds after the last disconnect. If no one returns within that window, clean up the room.
- If the last human deliberately leaves, close the room immediately and remove its bots.
- M3 can begin with a shared free-play lobby, leaving networked tag for M4, if this supports a higher-quality result.
- From the start, the server sends information about another player only when that player is visible to the recipient.

The room code is the user-facing entry method, not proof of a player's identity or ownership of an existing seat. A separate server-issued per-session reconnect credential can be handled transparently by the client, without requiring an account or another user-entered code. Its design, storage, lifetime and validation remain subject to security review.

### Preliminary technology comparison

On 2026-12-22, an initial package metadata check found `ws` 8.23.4 and `@colyseus/core` 0.18.30 both report MIT licensing; their declared minimum Node versions are 10 and 22 respectively. The project uses Node 26.15.0. These are only preliminary compatibility and package-license observations, not transitive dependency reviews, benchmark results or an architecture decision.

- **Colyseus:** The framework documents [rooms and per-client views](https://docs.colyseus.io/room), [state filtering](https://docs.colyseus.io/state/view), and [reconnection support](https://docs.colyseus.io/room/reconnection). This may reduce room-lifecycle work, but per-recipient filtering of all state, messages and reconnect snapshots must be proven for our exact use case; it is not automatically secure.
- **Node.js with `ws`:** The [ws project](https://github.com/websockets/ws) provides a WebSocket transport and server API. A custom service would give us direct control over each recipient's payload, but we would build and maintain room lifecycle, reconnection, validation and synchronization ourselves.
- **Original recommendation, superseded by the local transport decision:** Start with a small local Colyseus feasibility spike against pinned compatible versions. Demonstrate a private room, safe reconnect and recipient-specific state and event filtering with negative multi-client payload tests. Compare complexity and licensing/dependency health before a final owner decision. No paid hosting or production service is implied.

### Local feasibility evidence (2026-12-21)

An isolated Node 26.15.0 experiment used Colyseus core 0.18.30, WebSocket transport 0.18.5, SDK 0.18.10 and schema 5.0.53. No game dependency changed. Two SDK clients connected over loopback to one private room. The server kept seats outside replicated state and used the game's line-of-sight function to send explicit per-recipient replacement snapshots and step events on request.

- Joining by room type failed; joining by room ID succeeded. This tests private matchmaking, not a short-code admission service.
- With a test wall present, each client received only itself. Removing and restoring the wall revealed and removed the other player in both directions. Checks compared decoded payloads and searched outgoing WebSocket frames for fixture player IDs.
- After a drop with the wall absent, the wall was restored before reconnect. The reserved seat resisted a new join at capacity. Reconnect preserved identity, rotated the credential and returned only the permitted player. Invalid and replayed credentials failed. Two seats and a ten-second reservation were test settings, not product decisions.

**Recommendation:** Continue evaluating explicit projections rather than trusting automatic replication. This does not establish StateView safety, browser behavior, continuous updates, production admission security or performance. Next, test unsolicited updates across a door transition and reconnect, including stale queued events, with browser clients. Compare against a small WebSocket implementation before adoption. The isolated install reported no known audit vulnerabilities; this is not a security review.

### Live browser spike (2026-12-21)

The temporary loopback harness used isolated Chromium contexts, the browser SDK and the existing two-room movement, sight blockers and door transitions. It displayed snapshots as text, not the Phaser game. Two clients exercised horizontal movement across the doorway, competing door requests, closed-door collision, hidden movement and traversal during opening. A third joined to distinguish host succession order.

- A nominal 30 Hz timer delivered only 21.6 simulation steps/s on this machine. Accumulating elapsed time into fixed steps restored 30.0 steps/s and 20.0 recipient updates/s. Use a bounded catch-up policy before production.
- In one 2.50-second two-client sample, one browser received 1,728 WebSocket payload bytes/s. Both observed movement 45 ms after the automation started pressing keys. Server movement and projection callbacks took 7.3 ms/s combined. These are short loopback observations, not network RTT, total CPU, rendering performance or load-test results.
- During hidden motion and a closed-door reconnect, captured application messages contained only the expected self snapshot and no step events. A dropped host stopped moving, reclaimed the same position without reclaiming host, and succeeded only after both continuously connected players left. Use continuous connection age for this experiment, not original seat age.
- The first expiry run exposed duplicate removal: reservation rejection and final leave both attempted cleanup. With deletion in final leave only, the 60-second reservation expired and the empty room disposed after 61.02 seconds with zero seats. Expiry with another player still online remains untested.

Before adopting a transport, compare the same workload with a minimal WebSocket service. Still unproven: full rendering, admission and abuse protections, bots, network impairment, eight-player load and visibility under queued or stale actions. The experiment does not change the offline build.

### Decision boundary

The comparison and approval steps above are still pending. No database, accounts, public discovery, chat, paid hosting or production rollout is authorized. The first shared view must already enforce visibility; M4 extends this protection rather than introducing it.
