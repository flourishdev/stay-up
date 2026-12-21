# Bedroom visibility spec delta

## Purpose

Provide reusable local sight geometry and an understandable bedroom hiding experience for fairy tag.

## ADDED Requirements

### Requirement: Separate sight and movement geometry
The local bedroom SHALL treat movement obstacles and sight blockers as distinct geometry. The wardrobe SHALL block sight; the bed and chest SHALL NOT block sight.

#### Scenario: Sight through a doorway-sized opening
- **WHEN** the segment between two ground positions passes through an opening between blockers without touching either blocker
- **THEN** the positions have clear line of sight

#### Scenario: Sight touches a blocker
- **WHEN** the segment between two ground positions intersects or touches a sight blocker, including its edge or corner
- **THEN** the positions do not have clear line of sight

### Requirement: Conceal obstructed participants in local play
The local fairy-tag view SHALL dim obstructed floor and hide obstructed participants and their labels. Hidden participant role and rest details SHALL NOT be presented in the local player list or status.

#### Scenario: Participant moves behind the wardrobe
- **WHEN** another participant moves behind the wardrobe relative to the human player
- **THEN** that participant and label are hidden until line of sight is restored

#### Scenario: A magic action is not fully visible
- **WHEN** either the actor or target of a magic action is obstructed from the human player
- **THEN** the local wand and dust effect is not shown

### Requirement: Visible-target tag and bot pursuit
An otherwise valid magical tag SHALL require unobstructed line of sight. A fairy bot SHALL pursue the nearest visible participant, or patrol when none is visible.

#### Scenario: Target behind the wardrobe
- **WHEN** a participant attempts to tag a target within range but the wardrobe blocks sight
- **THEN** that target is not eligible, for either a human or bot actor

#### Scenario: Fairy bot loses sight
- **WHEN** the fairy bot sees no other participant
- **THEN** it patrols rather than pursuing an unseen participant's current position

### Requirement: Local visibility is not multiplayer authorization
The local visual effect SHALL NOT be treated as a security boundary for future multiplayer or hidden-role data.

#### Scenario: Future network implementation
- **WHEN** multiplayer visibility is implemented
- **THEN** authoritative server-side filtering of state and action events is required separately from local rendering
