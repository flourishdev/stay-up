# Proposal

## Why

The owner-approved private-LAN playtest passed, but the current server is deliberately restricted to loopback or a selected private interface. Prepare a limited internet playtest without exposing the game or provisioning infrastructure during this change.

## What Changes

- Prepare explicit, fail-closed internet-playtest configuration for Firebase Hosting and one Cloud Run room process while preserving ordinary local and LAN operation.
- Allow anyone with the website link to create a room without a password, with server-enforced resource caps, safe lifecycle and reconnection handling, without accounts or distributed services.
- Prepare a verified production container, Firebase Hosting configuration, synthetic local tests, review evidence and an operational runbook.
- Investigate SDK credential handling and platform logs; the owner accepts potential exposure temporarily for a limited stakeholder playtest, with review before broader release. No logging exclusion is assumed to sanitize prior collection.
- Close idle internet-playtest rooms after a configurable period, default 15 minutes without human gameplay input, with a warning one minute before closure.
- Keep existing authoritative game rules, visibility protections, private room invitations and 60-second reservations. A room code identifies the room to join; it is not a password or identity credential.

## Capabilities

### New Capabilities

- `internet-playtest`: Explicit internet-playtest configuration, bounded public room creation and lifecycle, safe transport and locally verifiable deployment readiness.

### Modified Capabilities

None in the archived main specifications: local development and LAN behavior remain intact. The active M3/M4 room specifications describe local and LAN behavior and do not authorize internet exposure.

## Impact

Room server, shared protocol, client entry, build configuration, Firebase Hosting files, container build, tests and operational documentation. No cloud authentication, deployment, DNS, IAM or paid resources are authorized. The user-provided Cloud Run sizing and project are planning targets, not verified capacity or an approved budget.
