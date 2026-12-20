# Multi-room map spec delta

## Purpose

Describe reusable room, doorway and sight geometry for the future house without selecting a particular layout.

## ADDED Requirements

### Requirement: Reusable connected rooms
The map model SHALL represent uniquely identified rectangular rooms, including hallways, and doorways that connect two distinct rooms along a shared wall. It SHALL reject invalid room geometry and doorway references.

#### Scenario: Connected rooms
- **WHEN** two valid rooms share a wall and a doorway opening lies within their shared wall
- **THEN** the map represents the two rooms as connected through that opening

#### Scenario: Invalid connection
- **WHEN** a doorway references a missing room, itself, or an opening outside the rooms' shared wall
- **THEN** map validation rejects the connection

### Requirement: Doorway visibility geometry
The map model SHALL distinguish open and closed doorways and expose sight obstruction geometry independently from movement obstacles.

#### Scenario: Open doorway
- **WHEN** an unobstructed sight segment crosses an open doorway
- **THEN** the doorway does not block line of sight

#### Scenario: Closed doorway or wall
- **WHEN** a sight segment crosses a closed doorway or wall
- **THEN** the geometry indicates sight is blocked and can be used to reject a wand action

### Requirement: Future server visibility boundary
The map model SHALL NOT be treated as an implementation of multiplayer information filtering.

#### Scenario: Multiplayer player information
- **WHEN** multiplayer is implemented
- **THEN** the server must send information about another player only when that player is visible to the recipient under the approved visibility rules
