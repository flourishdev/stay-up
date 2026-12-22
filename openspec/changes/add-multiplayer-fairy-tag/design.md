# Design

## Context

M3 sends per-recipient replacement views from a 30 Hz authoritative server. Offline house tag already implements proximity and exact sight checks, the visible fairy, a two-second rest and bots. See the proposal for scope.

## Goals / Non-Goals

**Goals:** Reuse proven rules and assets while making gameplay authoritative, deterministic and recipient-filtered. Keep the existing room lifecycle intact.

**Non-Goals:** Hidden-role deduction, victory conditions, public hosting, accounts and secret-role networking.

## Decisions

- Process authenticated player intentions and bot intentions in the same server simulation. Never accept claimed positions, role, targets or timestamps from clients. Reuse pure tag and sight logic where appropriate; a client-authoritative alternative would allow inconsistent or forged outcomes.
- Preserve continuous play with no round timer or victory screen. Match existing local range, two-second rest, fairy appearance, cast/sleep presentation and bot grace, with the host controlling the mode.
- Construct each view from current authoritative visibility. Authorize any transient wand/dust event at dispatch, and omit hidden endpoints and historical concealed events on reappearance or reconnect. Merely masking client-side data is insufficient.
- Existing M3 movement, door, room capacity, reconnection grace, succession, slow-client limits and no-human suspension remain in force. A disconnected fairy stands still and retains the role during the reservation; the fairy role is reassigned when their seat is removed after leaving or expiry.
- Use current assets and rendering; identify fairy and sleep state only for permitted visible actors and the recipient's own character. Do not expose a full role roster.
- Treat a valid room code in an invitation URL as a single automatic join request; on failure leave a usable manual join form. The server validates each authenticated player's own appearance choice against eight designs and reserves it for that seat, including while disconnected. Reject designs held by another human without revealing their identity; when a human selects a bot's design, swap the bot to that human's previous design. Preserve choices across reconnect and fairy transitions; reject forged identities and unrecognized designs. Do not broadcast a visibility-independent roster of who occupies each design.
- Human admissions take priority over bots at the eight-seat limit: atomically evict one bot and admit the human, while preserving disconnected human reservations. A full all-human room remains unavailable. If a departing bot holds the fairy role, use the established fairy reassignment rule.
- Exclusivity can reveal one character's availability through a selection attempt, including whether it is held by a human rather than a bot. Avoid sending a global occupancy roster or owner identities; revisit this limited inference before the hidden-role game.
- LAN playtesting is opt-in and binds to a selected local private-network interface; loopback remains the default. The browser connects to the same host that served the page, and invitation links retain that host. Matchmaking and WebSocket origin checks use explicit expected origins rather than a wildcard. The owner approved unencrypted reconnect traffic on this trusted private network only; no public deployment is implied.
- The main application entry now opens multiplayer rooms, including for retired offline-mode URLs. Remove obsolete navigation and presentation paths while preserving pure house rules and assets shared with the server; do not conflate this with deployment authorization.

## Risks / Trade-offs

- [Event payload leakage] → Test actual network messages for actor-only, target-only, both-visible and neither-visible witnesses, including reconnect and visibility loss.
- [Desynchronization or conflicting tags] → Resolve deterministic server steps and test race, cooldown, exact range and door boundaries.
- [Performance] → Profile representative multi-client scenes and retain the recorded M3 eight-client baseline; do not claim the previous 60 FPS target was met.
- [Disconnected fairy] → Preserve the role through reconnection, and reassign on departure or expiry. Test both paths.
- [LAN traffic] → Reconnect credentials on unencrypted LAN traffic can be observed by network participants. Retain existing session, origin, admission and visibility protections; never log credentials. Production requires a separate security review and encrypted transport.

## Migration Plan

Introduce a versioned protocol for tag mode while keeping room free play available. Retire offline game entry points but keep shared rule code. Test via feature → test → main. Roll back by reverting the change and restarting the in-memory room server.
