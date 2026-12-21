# Offline Doors and M3 Planning

Status: discussion draft, not approval to implement. M2 and the local two-room visibility work are accepted; the final house layout and multiplayer design remain open.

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

### Decisions awaiting owner input

- How close must someone be to operate a door? What bot behavior determines when it operates one?
- Does a door start open or closed? How is its state presented accessibly? Does a door need a separate animation or sound?

### Proposed reusable work units after decisions

1. **Rules and shared geometry:** define deterministic door state and interaction intents; derive sight, action and movement geometry consistently. Add boundary, invalid-intent and occupancy tests. No server or new final-house layout.
2. **Local integration:** connect visuals, input and bot behavior to the same rules; invalidate navigation and fog when a door changes. Add browser tests for movement, opening, closing, visibility and wand occlusion in both directions.
3. **Acceptance and documentation:** verify interaction clarity, update specifications and preserve the current single-room playground. The two-room layout remains provisional.

## 2. M3 private multiplayer rooms

The milestone in PRODUCT.md is private rooms for 4–8 participants, synchronized players and server-controlled bots. M4 covers multiplayer tag and fog; M5 is the hidden-role game. Local offline line of sight does not complete any of these milestones.

### Candidate sequence for approval

1. **Architecture decision:** compare a supported room framework with a small WebSocket service using primary documentation, lifecycle, recipient-specific filtering, testability, operations and cost. Choose only after owner review; no dependency or hosting commitment yet.
2. **Shared simulation boundary:** extract and test only the existing rules and geometry needed by the server without changing local play. Define deterministic clock and bot interfaces.
3. **Private room lifecycle:** authoritative create/join/leave, capacity, connection ownership and server-side bots; validate malformed and excessive inputs. Room codes are identifiers, not authorization credentials. Decide session ownership and reconnect policy before implementing.
4. **Synchronized movement:** server resolves movement and collision; clients send bounded intentions. Test multiple clients, invalid messages, disconnections and server ownership. Define interpolation only if measurements justify it.
5. **Visibility and M4 handoff:** authorize snapshots and events per recipient before sending them. Never send hidden player positions, roles or concealed magic to unauthorized clients, including reconnects and debug output. Verify actual payloads with negative tests, not just the rendered fog.

### Decisions and gates

- Confirm invitation/join authorization, participant capacity, bot-fill policy, reconnect ownership, intended hosting environment and costs before architecture approval.
- Define exact scope of M3 versus M4 so an early shared-room demo never broadcasts information the owner expects to remain hidden.
- No database, accounts, chat, public discovery, paid hosting or hidden-role rules are assumed. Security review, multi-client tests, CI and owner approval are required before release or merge.
