# Door Transitions Spec Delta

## Purpose

Define deterministic opening and closing transitions for interactive doors.

## ADDED Requirements

### Requirement: Door transition lock

A door SHALL take one second to transition from open to closed or closed to open, and SHALL reject requests to reverse it while transitioning.

#### Scenario: Transition cannot reverse
- **WHEN** a door is opening or closing and an opposite request arrives before one second has elapsed
- **THEN** the door continues its original transition without restarting it

#### Scenario: Transition completes
- **WHEN** one second has elapsed since the transition started
- **THEN** the door reaches its requested state and can accept a new request

#### Scenario: Person in doorway
- **WHEN** a person occupies the doorway as a door is asked to open or close
- **THEN** occupancy does not prevent the transition from starting

### Requirement: Movement passability during transitions

A door SHALL permit passage throughout opening and closing and block passage when fully closed.

#### Scenario: Opening begins
- **WHEN** a closed door starts opening
- **THEN** the passage becomes available immediately

#### Scenario: Closing finishes
- **WHEN** a door is closing
- **THEN** passage remains available until the one-second transition completes
