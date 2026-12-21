# Two-room tag spec delta

## Purpose

Enable local fairy tag across two connected rooms with coherent movement, visibility and a following camera.

## ADDED Requirements

### Requirement: Two-room local play
Fairy tag SHALL provide two connected rooms with an open doorway; the one-room playground SHALL remain available unchanged.

#### Scenario: Second-room furniture provides cover
- **WHEN** sight or a tag crosses a second-room wardrobe
- **THEN** the wardrobe blocks sight and the tag, and players and bots cannot walk through it

#### Scenario: Cross the doorway
- **WHEN** a player moves through the unobstructed doorway
- **THEN** the player can enter the other room and cannot pass through walls or solid obstacles

### Requirement: Following camera
The tag camera SHALL follow the human player while remaining bounded to the playable world.

#### Scenario: Move through the world
- **WHEN** the human moves between rooms
- **THEN** the camera follows without exposing space outside the map bounds

### Requirement: Room-aware tag and bot navigation
The local fairy-tag simulation SHALL apply the same movement and visibility geometry to participants, bots, tagging and local fog.

#### Scenario: Target across a wall
- **WHEN** a wall obstructs a potential tag or bot view
- **THEN** the wall blocks sight and the tag, and the bot cannot track the unseen target's current position

#### Scenario: Bot travels through doorway
- **WHEN** a reachable goal lies in the other room
- **THEN** a bot can navigate through the open doorway without crossing walls

### Requirement: Local visibility only
The two-room prototype SHALL NOT claim server-enforced information filtering or implement the hidden-role game.

#### Scenario: Future multiplayer
- **WHEN** multiplayer visibility is implemented later
- **THEN** the server must separately authorize and filter information per recipient
