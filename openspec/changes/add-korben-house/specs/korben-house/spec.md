# Korben’s house

## Purpose

Provide a playable ten-room local house without replacing the accepted prototype.

## ADDED Requirements

### Requirement: Selectable and connected house

The game SHALL retain the existing playground and two-room tag and provide a separate house selection with ten named rooms, safe starts and a bounded following camera.

#### Scenario: Traverse the house

- **WHEN** a player explores from the kitchen with operable doors
- **THEN** every room is reachable and returnable, including via either game-room entrance, without walking through walls, solids or exterior void

#### Scenario: Start and move

- **WHEN** participants spawn and the human crosses room boundaries
- **THEN** starts are distinct on clear floor, the camera follows within world bounds and no room transition teleports the player

### Requirement: Consistent cover and doors

House play SHALL distinguish solid from sight-blocking furniture and apply one geometry state to movement, bot perception, fog and wand authorization.

#### Scenario: Supplied furniture classifications

- **WHEN** a participant encounters an orange or cyan furniture footprint in the supplied tag v3 layout
- **THEN** both block movement, while orange also blocks sight and wand actions and cyan does not

#### Scenario: Cover

- **WHEN** a wall, orange furniture or closed door separates participants
- **THEN** sight, targeted pursuit using hidden positions, identifying effects and wand hits through it are prevented

#### Scenario: Standing positions

- **WHEN** a supplied white-circle standing position is converted to the game's world coordinates
- **THEN** it is checked for actual character clearance and reachability without crossing obstacles

#### Scenario: Independent door operations

- **WHEN** a nearby human presses F or a bot requests an operable portal
- **THEN** only that portal animates for one second, competing reversal is ignored, passage, sight and wand paths remain open until fully closed and resume immediately on opening, including for stationary viewers

#### Scenario: Occupied threshold

- **WHEN** a door closes across an occupant
- **THEN** closure succeeds and the occupant can exit only to the majority side, breaking an exact tie by adding 0.0001 to both coordinates before assignment

### Requirement: Route around obstacles

Bots SHALL use legal paths and the same doorway rules as humans.

#### Scenario: Child spots the fairy

- **WHEN** a child bot has unobstructed line of sight to the active fairy
- **THEN** it seeks a reachable waypoint away from the fairy, without moving through obstacles

#### Scenario: Fairy is concealed

- **WHEN** a wall, closed door or opaque furniture blocks the bot's sight of the fairy
- **THEN** it does not use the fairy's concealed position to choose a fleeing route

#### Scenario: Four computer players

- **WHEN** a player selects four bots
- **THEN** the game starts with one human and four computer players, each using a distinct child appearance

#### Scenario: Route changes

- **WHEN** a planned route closes
- **THEN** the bot chooses a reachable alternative or approaches and operates the door, without crossing a solid or following an unseen participant’s live coordinates
