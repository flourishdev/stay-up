# local-fairy-tag Specification

## Purpose

Provide an open-ended local magical tag activity against computer-controlled children in the bedroom.

## Requirements

### Requirement: Start and restart free play
The game SHALL start and restart a local tag session with one human and a configurable number of bots, and SHALL NOT impose a timer or victory condition.

#### Scenario: Restart a session
- **WHEN** the player restarts
- **THEN** participants return to valid starting positions and exactly one is designated it

### Requirement: Visible fairy in tag mode
The participant who is it SHALL appear as a distinct fairy creature, while all other participants appear as children. This presentation SHALL be limited to tag mode.

#### Scenario: Role transfers
- **WHEN** a valid tag transfers it to another participant
- **THEN** the recipient lies down as a child, rests, and rises as the fairy within the two-second pause, while the former fairy returns to child form

### Requirement: Deliberate magical tag
Only the participant who is it SHALL attempt a deliberate magical tag; a successful attempt SHALL transfer it to one eligible nearby participant.

#### Scenario: Valid target
- **WHEN** it attempts a tag and an eligible target is within the configured range and has unobstructed line of sight
- **THEN** exactly one target receives the role, and wand and dust feedback is shown only if both action endpoints are visible to the human viewer

#### Scenario: Miss or ineligible actor
- **WHEN** a participant who is not it attempts to tag, or no eligible target is in range
- **THEN** the role does not transfer

#### Scenario: Prevent immediate return
- **WHEN** a role transfer has just occurred
- **THEN** the tagged participant cannot move or tag during the two-second rest, whether human or bot

### Requirement: Computer players
Bots SHALL navigate the same bedroom collision geometry as the human, wander when not it, and pursue and attempt a magical tag when it.

#### Scenario: Bot encounters an obstacle
- **WHEN** a bot's direct route is blocked by furniture
- **THEN** it finds a traversable route without entering solid furniture or leaving the room

#### Scenario: Bot is it
- **WHEN** a bot is it and another participant is eligible
- **THEN** after a two-second head start measured from becoming it, it pursues and attempts to tag using the same eligibility rules as the human

#### Scenario: Bot becomes it
- **WHEN** a bot becomes it
- **THEN** it stays in place and cannot tag for two seconds before chasing

### Requirement: Readable local play
The game SHALL identify the human and the current fairy when visible using cues that do not rely on color alone, and SHALL display the controls and current tag availability without disclosing an obstructed participant's role.

#### Scenario: Role changes
- **WHEN** the fairy role changes
- **THEN** the player can identify the new fairy when visible and whether the human can currently tag, without revealing a fairy who is out of sight

### Requirement: Distinct child appearances
The player SHALL be able to select one of five child appearances before starting or restarting tag. Bots SHALL use distinct appearances, and each participant SHALL retain their selected appearance when returning to child form.

#### Scenario: Choose an appearance
- **WHEN** the player selects an appearance and starts a session
- **THEN** the human uses that appearance and each bot uses a different appearance

#### Scenario: Return to child form
- **WHEN** a participant stops being the fairy
- **THEN** that participant returns to their own child appearance
