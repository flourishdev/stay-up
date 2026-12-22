# Private multiplayer rooms (M3)

## Why

Friends need to share the house without giving clients hidden information. The browser experiment supports feasibility, not adoption or release.

## What Changes

- Compare transports on the [house](../add-korben-house/proposal.md), then obtain an architecture decision before adding dependencies.
- Add private code entry, host-managed server bots, host transfer, safe reconnect and synchronized movement and doors.
- Enforce visibility from the first message. Keep offline modes independent. Defer magical network tag to M4, deduction to M5, and hosting to separate approval.

## Capabilities

### New Capabilities

- `private-multiplayer-rooms`: Authoritative free play, private membership, continuity and recipient-specific information.

### Modified Capabilities

None. Local tag remains local.

## Impact

Shared simulation, Node server, browser lobby and rendering, protocol, security controls, workspace scripts, CI and integration tests. No accounts, chat, directory, database or paid services.
