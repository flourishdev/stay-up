# Spec Delta

## Purpose

Prepare an open-access internet playtest while preserving local and LAN play, limiting resource use and protecting private player state.

## ADDED Requirements

### Requirement: Explicit and safe deployment modes
The service SHALL default to the existing loopback mode and retain the explicit LAN mode. Internet-playtest mode SHALL require complete validated configuration and SHALL fail closed when it is invalid or incomplete. Ordinary production browser builds SHALL NOT implicitly enable internet mode.

#### Scenario: Missing internet configuration
- **WHEN** internet-playtest mode is requested without a valid port, exact browser origin, backend host or required resource-limit configuration
- **THEN** startup fails before listening on a public interface

#### Scenario: Existing modes
- **WHEN** existing local or LAN commands are used without internet mode
- **THEN** their endpoint, bind and admission behavior remains unchanged

### Requirement: Exact network boundaries
Internet matchmaking SHALL use HTTPS and gameplay SHALL use WSS. HTTP hosts, browser origins and WebSocket upgrades SHALL use independently validated exact allowlists, reject missing and null browser origins, and support legitimate preflight. Health checks SHALL remain minimal and separate from game routes.

#### Scenario: Untrusted origin or host
- **WHEN** a browser request or WebSocket upgrade has an absent, null or unapproved origin or a disallowed host
- **THEN** it is rejected without exposing room data

### Requirement: Safe client endpoint configuration
The explicitly configured frontend backend endpoint SHALL contain no credentials and SHALL NOT fall back to insecure transport or accept overrides from invitation URLs, URL parameters or browser storage. Unnecessary public debug and monitoring routes SHALL be disabled.

#### Scenario: Untrusted endpoint override
- **WHEN** an invitation or browser setting attempts to override the configured backend
- **THEN** the client continues to use the approved secure endpoint

### Requirement: Password-free access with bounded resources
Internet mode SHALL allow anyone with the website link to create a room without a playtest or host password. A room code selects the room to join but is not an identity credential. The server SHALL enforce a configurable active-room maximum initially one, eight participants including bots and reserved seats, bounded request rates and safe cleanup.

#### Scenario: Creating and joining
- **WHEN** a visitor creates a room or joins an available room using its code
- **THEN** no playtest or host password is required, subject to capacity and rate limits

#### Scenario: Capacity and closure
- **WHEN** a configured room or seat limit is reached
- **THEN** additional requests fail without displacing reserved humans or exceeding the limits

### Requirement: Credential safety and limited-playtest risk
Session and reconnect credentials SHALL NOT appear in invitation URLs, application or browser console logs, errors or diagnostics. The owner accepts potential infrastructure request-log exposure as a temporary risk for the limited stakeholder playtest; the exposure SHALL be investigated with synthetic credentials and reviewed again before broader release.

#### Scenario: Credential-bearing upstream request URL
- **WHEN** the installed SDK places a reusable credential in a request URL that may be captured by infrastructure
- **THEN** the finding and owner-accepted limited-playtest risk are documented, and the exposure is assessed before broader release

### Requirement: Restricted application logging
Application logs SHALL use explicitly selected structured fields, minimize player data and SHALL NOT log raw request URLs or bodies, authorization headers or connection options.

#### Scenario: Error and debug paths
- **WHEN** requests, connection failures or shutdown errors contain sensitive data
- **THEN** application diagnostics omit raw credentials and unnecessary public debug endpoints do not expose them

### Requirement: Resilient room lifecycle
The server SHALL retain authoritative simulation and recipient-only views, apply reconnect ownership and expiration using absolute time when timers may pause, clean up rooms, and drain cleanly on shutdown. The client SHALL use bounded retries with backoff and jitter and show recoverable errors. A server restart MAY lose in-memory rooms and SHALL NOT claim to restore them.

#### Scenario: Reservation expires while the server is suspended
- **WHEN** a reconnect attempt arrives after its absolute 60-second reservation expiry
- **THEN** the seat cannot be reclaimed even if a cleanup timer did not run

#### Scenario: Termination
- **WHEN** the server receives a shutdown signal
- **THEN** it stops admitting rooms and releases resources without logging credentials

### Requirement: Idle room timeout
Internet-playtest rooms SHALL close after a configurable period without human gameplay input, defaulting to 15 minutes, with a warning one minute before closure. Human gameplay input SHALL reset the timer; bots, network heartbeats and server updates SHALL NOT. The existing 60-second reconnect reservation remains separate. Elapsed time SHALL be checked after suspension or resumption, not solely by an in-process timer.

#### Scenario: Warning and activity
- **WHEN** a room reaches 14 minutes of inactivity under the default configuration
- **THEN** connected players are warned, and subsequent human gameplay input resets the inactivity period

#### Scenario: Idle room closes
- **WHEN** 15 minutes elapse without human gameplay input under the default configuration
- **THEN** the room closes and releases its resources, even if bots or network heartbeats were active

### Requirement: Locally verifiable release preparation
The repository SHALL provide a reproducible non-root container build, Firebase Hosting templates, documented cost and rollback guidance and automated configuration, security and multiplayer tests without requiring cloud credentials, live cloud services or real access secrets in CI. Public playtesting SHALL NOT be declared ready until blocking findings and controlled cloud validation are resolved.

#### Scenario: CI without cloud credentials
- **WHEN** the normal checks run without Google Cloud credentials or a billing-enabled project
- **THEN** locally applicable checks execute with synthetic fixtures and no deployment occurs
