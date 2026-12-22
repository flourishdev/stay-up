# Spec Delta

## Purpose

Enable friends and bots to play continuous Fairy Tag in an authoritative private room without revealing players or actions through obstacles.

## ADDED Requirements

### Requirement: Multiplayer is the main game
The application SHALL open the private multiplayer rooms interface at its main URL. Retired offline playground and preview modes SHALL NOT be accessible as game modes through the application entry point. Shared rules and assets needed by the current game SHALL remain available internally.

#### Scenario: Open the main page
- **WHEN** a player opens the game without mode parameters
- **THEN** they can create or join a multiplayer room

#### Scenario: Open an obsolete preview link
- **WHEN** a player opens a previously supported offline mode URL
- **THEN** the current multiplayer rooms interface is shown instead of the retired preview

### Requirement: Opt-in private-LAN playtest
The system SHALL allow the host to explicitly start a private-LAN playtest accessible to devices on the same network, while retaining loopback-only behavior by default. It SHALL enforce explicit allowed browser origins and retain existing room authorization and visibility controls.

#### Scenario: Shared invitation
- **WHEN** a participant opens a LAN invitation from another device on the same network
- **THEN** the invitation joins the room through the host's LAN address without connecting to the participant's own loopback address

#### Scenario: LAN mode is not enabled
- **WHEN** the standard local server is started without LAN configuration
- **THEN** it listens on loopback and does not accept connections through a LAN interface

#### Scenario: Unapproved origin
- **WHEN** a matchmaking or WebSocket request originates from an unapproved origin
- **THEN** the server rejects it

### Requirement: Invitation auto-join
The client SHALL automatically attempt to join when opened with a valid room code in the invitation URL or when a player enters a complete valid code, and SHALL retain a usable manual retry form if the attempt fails.

#### Scenario: Open an invitation
- **WHEN** a player opens an invitation containing a valid existing room code
- **THEN** the client attempts to join without another join button press

#### Scenario: Unavailable room
- **WHEN** automatic admission fails
- **THEN** the player sees a failure message and can enter another room code

#### Scenario: Enter a room code
- **WHEN** a player types or pastes a complete valid room code
- **THEN** the client attempts to join without a join button press

### Requirement: Player character selection
Every human participant SHALL be able to choose their own child appearance from the eight designs, independently of host status. The server SHALL enforce one appearance per participant, including bots and disconnected reserved seats, and retain each choice across fairy transformations and reconnects. The server SHALL NOT disclose hidden participants' identities through the selector.

#### Scenario: Change appearance
- **WHEN** a participant selects an available appearance
- **THEN** the authoritative view reflects their choice for themselves and authorized observers

#### Scenario: Unauthorized or invalid choice
- **WHEN** a client supplies another player's identity or an unrecognized appearance
- **THEN** the server rejects the command without changing any player's appearance

#### Scenario: Character already held by another human
- **WHEN** a player selects an appearance reserved by a different human, including a disconnected human
- **THEN** the server rejects the selection without identifying its owner

#### Scenario: Character held by a bot
- **WHEN** a player selects an appearance held by a bot
- **THEN** the player receives that appearance and the bot receives the player's previous appearance

#### Scenario: Human joins a full room with bots
- **WHEN** a human joins a room with eight participants including at least one bot
- **THEN** the server removes one bot and admits the human without exceeding eight participants

#### Scenario: Full room has no bots
- **WHEN** a human attempts to join a room whose eight seats are held by humans, including reserved disconnected humans
- **THEN** admission is denied without removing a human reservation

### Requirement: Continuous room tag
The system SHALL allow the host to start open-ended Fairy Tag in a private room without a round timer or victory condition and SHALL retain existing free play.

#### Scenario: Host starts tag
- **WHEN** the host starts an eligible tag session
- **THEN** participating humans and bots share one authoritative tag state with exactly one fairy

#### Scenario: Unauthorized mode change
- **WHEN** a non-host attempts to start or change the room mode
- **THEN** the server rejects the request without changing the mode

### Requirement: Authoritative tag
The server SHALL validate actor, movement, range, exact line of sight, door state and two-second rest before transferring the fairy role to one eligible participant. Humans and bots SHALL obey the same rules.

#### Scenario: Eligible tag
- **WHEN** the fairy uses a valid tag on a visible eligible participant in range
- **THEN** exactly one participant becomes the fairy and rests as a child for two seconds before moving or tagging

#### Scenario: Blocked or invalid tag
- **WHEN** a non-fairy, resting fairy or an actor without an eligible unobstructed target requests a tag
- **THEN** the role remains unchanged

#### Scenario: Closed door
- **WHEN** a closed door or wall blocks exact line of sight between fairy and target
- **THEN** the tag cannot pass through it

### Requirement: Visibility-filtered presentation
The server SHALL send actors, role presentation and transient effects only to recipients authorized to see them at dispatch, without revealing concealed roles, positions or actions on reconnect or later visibility.

#### Scenario: Visible action
- **WHEN** both endpoints of a successful action are visible to a recipient
- **THEN** that recipient may receive the corresponding wand and dust presentation

#### Scenario: Concealed endpoint
- **WHEN** either action endpoint is hidden from a recipient
- **THEN** the recipient receives no effect that exposes the hidden endpoint or its identity

### Requirement: Bot play
Bots SHALL navigate, flee when seeing the fairy, and chase and tag when they are the fairy, respecting the same blockers and two-second rest as humans.

#### Scenario: Bot becomes fairy
- **WHEN** a bot receives the fairy role
- **THEN** it rests for two seconds before chasing or tagging

### Requirement: Safe reconnection
Disconnected human seats SHALL continue to obey the existing room reservation and stationary-seat rules, and reconnecting players SHALL receive only their current authorized view.

#### Scenario: Reconnect after a hidden action
- **WHEN** a player reconnects after an action they could not see
- **THEN** the client receives no replay of that hidden action

#### Scenario: Fairy disconnects and returns
- **WHEN** the fairy disconnects and reconnects within their reservation
- **THEN** their character remains stationary during disconnection and they retain the fairy role

#### Scenario: Fairy leaves or reservation expires
- **WHEN** the fairy deliberately leaves or their reservation expires
- **THEN** the server assigns the fairy role to another participant so play can continue
