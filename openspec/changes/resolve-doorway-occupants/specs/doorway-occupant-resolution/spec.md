# Doorway Occupant Resolution Spec Delta

## Purpose

Determine an occupant's exit room when a closing door finishes around them.

## ADDED Requirements

### Requirement: Select the occupant's exit room

When a door closes around a participant, the simulation SHALL assign the participant to the connected room containing more of their symmetric footprint.

#### Scenario: Occupant straddles a shared wall
- **WHEN** the participant's center is on one side of the wall separating the two rooms
- **THEN** that side's room is selected without changing the participant's position

#### Scenario: Perfectly centered occupant
- **WHEN** the participant's center lies exactly on the separating wall
- **THEN** 0.0001 is added to both coordinates before selecting the room on the resulting side
