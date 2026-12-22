# Spec Delta

## MODIFIED Requirements

### Requirement: Local browser startup
The developer server and locally served production build SHALL display the multiplayer room interface after the browser client initializes without requiring accounts. Creating or joining a room SHALL require the room service, with a visible, recoverable error if the service is unavailable.

#### Scenario: Load either build
- **WHEN** a supported Chromium browser opens either the running developer server or the locally served production build
- **THEN** the browser client displays the create and join controls without uncaught runtime errors

#### Scenario: Room service unavailable
- **WHEN** the player attempts to create or join while the room service is unavailable
- **THEN** the client displays a recoverable connection error
