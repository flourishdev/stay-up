# Bedroom playground spec delta

## Purpose

Let one player explore a readable bedroom and preview the magical interaction before playable tag is introduced.

## ADDED Requirements

### Requirement: Single-screen bedroom
The local game SHALL show one proportional cartoon child in a cozy bedroom from a fixed angled top-down view, with visible movement instructions.

#### Scenario: Open the playground
- **WHEN** the game finishes starting
- **THEN** the child, traversable room, and control instructions are visible without scrolling the game camera

### Requirement: Valid spawn points
The bedroom SHALL define multiple spawn points on reachable open floor and place the single local child at the designated default.

#### Scenario: Start from a designated marker
- **WHEN** the bedroom starts
- **THEN** exactly one child appears at the default marker, and every marker can fit the child's entire collision footprint within walkable space

### Requirement: Keyboard movement
The player SHALL be able to move the child with the keyboard, without moving faster diagonally than on a single axis.

#### Scenario: Move and release
- **WHEN** the player holds a supported direction and then releases it
- **THEN** the child moves in that direction with walk feedback and returns to idle after movement ends

#### Scenario: Move diagonally
- **WHEN** the player holds perpendicular directions together on open floor
- **THEN** the resulting movement speed does not exceed single-axis speed

### Requirement: Room and furniture collision
The child SHALL stay inside the walkable room and outside solid furniture footprints. Decorative floor details SHALL NOT block movement.

#### Scenario: Approach a boundary or furniture
- **WHEN** the player moves into a room edge or a solid furniture footprint
- **THEN** the child cannot enter the blocked area

#### Scenario: Cross decorative floor detail
- **WHEN** the player moves across a decorative detail on unobstructed floor
- **THEN** the child can pass through it

#### Scenario: Walk between furniture and walls
- **WHEN** the player follows the open aisles between solid furniture or between furniture and a wall
- **THEN** the child can pass between and behind furniture without entering a blocked footprint

### Requirement: Magical action preview
The player SHALL be able to press Space to preview the wand-and-dust animation without changing roles, putting anyone to sleep, or applying a tag.

#### Scenario: Preview the action
- **WHEN** the player presses Space
- **THEN** the child briefly reveals a wand, emits fairy dust, and returns to ordinary appearance without a gameplay outcome
