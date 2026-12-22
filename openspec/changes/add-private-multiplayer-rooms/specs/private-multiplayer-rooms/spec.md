# Private multiplayer rooms

## Purpose

Support private synchronized house free play without disclosing concealed participants.

## ADDED Requirements

### Requirement: Private admission and host permissions

The service SHALL admit friends by valid room code without host confirmation, support four to eight total participants including bots, and reserve bot configuration for the current human host.

#### Scenario: Create and fill

- **WHEN** a human creates a room and friends join by code
- **THEN** the creator is host, fewer than four humans may fill with server bots, and occupied and reserved seats together never exceed eight

#### Scenario: Unauthorized requests

- **WHEN** a client submits an invalid code, joins a full room, tries to reclaim by code alone or changes bot count without host authority
- **THEN** the request fails without changing membership or disclosing private state

### Requirement: Server-owned simulation

The server SHALL resolve human and bot intentions against the same authoritative clock, collision and door rules.

#### Scenario: Concurrent inputs

- **WHEN** two participants issue conflicting door commands and move through the threshold
- **THEN** all eligible observers converge on one transition and legal positions, including the occupied-door rule

#### Scenario: Invalid input

- **WHEN** an input is malformed, excessive, stale, out of reach or claims a position or another seat
- **THEN** it cannot alter authoritative state and valid peers continue playing

### Requirement: Recipient-only delivery

The service SHALL authorize each recipient before delivery, including initial state, continuous updates, events and reconnects. Concealed participant details and roles SHALL NOT be sent.

#### Scenario: Visibility changes

- **WHEN** a participant disappears behind a closed door or furniture
- **THEN** subsequent payloads omit that participant and identifying effects, queued unauthorized events are discarded, and the client clears stale visuals until visibility returns

#### Scenario: Join or resume behind cover

- **WHEN** someone joins or resumes with a participant out of sight
- **THEN** even the first payload excludes the concealed participant and no roster, debug channel or event supplies the missing details

### Requirement: Session continuity

The service SHALL freeze dropped participants without bot takeover, support time-limited secure reclaim, transfer host to a connected human and release abandoned rooms.

#### Scenario: Host drops while moving

- **WHEN** a moving host disconnects with other humans connected
- **THEN** movement stops, exactly one successor gains host privileges and valid reclaim restores the original seat without displacing the successor

#### Scenario: Invalid reclaim and expiry

- **WHEN** a forged, expired or previously consumed credential is presented
- **THEN** no seat is reclaimed, expired reservations are released once and an abandoned room is removed after its grace period

#### Scenario: All humans disconnect

- **WHEN** the final connected human drops unintentionally
- **THEN** bots pause, new joins are denied, and only valid returns are allowed for up to 60 seconds after the final drop; without a return the room is disposed

#### Scenario: Last connected human leaves deliberately

- **WHEN** the final connected human explicitly leaves
- **THEN** the service immediately removes the room, its bots and outstanding reservations
