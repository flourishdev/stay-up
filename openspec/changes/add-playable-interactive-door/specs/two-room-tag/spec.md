# Two-Room Tag Spec Delta

## MODIFIED Requirements

### Requirement: Two-room local play
Fairy tag SHALL provide two connected rooms with an initially open interactive doorway; the one-room playground SHALL remain available unchanged.

#### Scenario: Second-room furniture provides cover
- **WHEN** sight or a tag crosses a second-room wardrobe
- **THEN** the wardrobe blocks sight and the tag, and players and bots cannot walk through it

#### Scenario: Cross the doorway
- **WHEN** a player moves through the unobstructed doorway
- **THEN** the player can enter the other room and cannot pass through walls or solid obstacles
