# Proposal

## Why

M3 provides shared rooms and visibility-filtered movement, but players cannot yet play Fairy Tag together. M4 brings the approved open-ended tag activity into those rooms while preserving server authority and visibility boundaries.

## What Changes

- Allow the host to start continuous multiplayer Fairy Tag, retaining room free play.
- Resolve movement restrictions, eligible tags, fairy transfer and the two-second rest on the server for humans and bots.
- Present visible fairy, sleep, cast and dust animations without disclosing obscured players or actions.
- Define and test disconnect, reconnect, leaving, bot and host succession interactions.
- Automatically join valid room invitations and let every human choose a unique child appearance from eight designs.
- Support an explicitly enabled private-LAN playtest using the owner's approved unencrypted transport exception; keep same-computer play as the default.
- Make multiplayer Fairy Tag the primary game and remove the retired offline playground and preview modes from the public user experience.
- Preserve reusable game rules and prepare future hidden-role work without implementing it.

## Capabilities

### New Capabilities

- `multiplayer-fairy-tag`: Authoritative continuous tag and authorized presentation in private multiplayer rooms.

### Modified Capabilities

- `local-development`: The main interface no longer offers an offline playground; room creation and joining require the room service.

## Impact

Private room server, shared protocol, room client rendering and controls, bot behavior, automated tests and project documentation. No public hosting, accounts, secret roles or deduction rules.
