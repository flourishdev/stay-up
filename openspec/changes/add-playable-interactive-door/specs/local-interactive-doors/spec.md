# Local Interactive Doors Spec Delta

## Purpose

Allow local players and bots to operate a door with consistent movement and visibility.

## ADDED Requirements

### Requirement: Operate the local door

The local tag game SHALL allow a nearby human to toggle the door with F and allow bots to operate it. Each transition SHALL take one second and reject reversal while in progress.

#### Scenario: Toggle and transition lock
- **WHEN** a nearby player presses F while the door is stationary
- **THEN** the door begins changing state and further requests do not reverse it until the transition finishes

#### Scenario: Visible transition
- **WHEN** the door opens or closes
- **THEN** its visual position changes throughout the one-second transition

### Requirement: Doorway obstruction

The fully closed door SHALL block movement, sight and wand actions. Opening and closing transitions SHALL allow passage, sight and wand actions.

#### Scenario: Closing completes
- **WHEN** a door becomes fully closed
- **THEN** crossing, line of sight and wand actions through it are blocked

#### Scenario: Opening starts
- **WHEN** a closed door begins opening
- **THEN** crossing, line of sight and wand actions become available immediately

### Requirement: Occupant safe exit

The door SHALL close even if a participant occupies its opening and SHALL let each occupant leave into their assigned room without crossing to the other room through the closed door.

#### Scenario: Centered occupant
- **WHEN** a participant is exactly centered when the door closes
- **THEN** 0.0001 is added to both coordinates before selecting the exit room

### Requirement: Geometry changes refresh local visibility

The local scene SHALL update fog, participant and effect visibility, tag eligibility and bot navigation when the door's obstruction changes.

#### Scenario: Stationary viewer
- **WHEN** the door changes obstruction while the viewer is stationary
- **THEN** the displayed fog and actor visibility update without requiring viewer movement
