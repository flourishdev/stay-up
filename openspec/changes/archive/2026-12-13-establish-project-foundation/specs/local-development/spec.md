# Local development spec delta

## Purpose

Give contributors a reproducible way to start, verify, and review the browser client before gameplay development begins.

## ADDED Requirements

### Requirement: Reproducible installation
The repository SHALL document an exact Node and npm baseline shared by local development and CI, with dependencies recorded in a committed lockfile.

#### Scenario: Clean install
- **WHEN** a contributor uses the documented baseline and runs `npm ci` from a fresh checkout
- **THEN** installation succeeds without modifying the lockfile

### Requirement: Local browser startup
The developer server and locally served production build SHALL display a visible ready state after the browser client initializes, without requiring credentials, accounts, or backend services.

#### Scenario: Load either build
- **WHEN** a supported Chromium browser opens either the running developer server or the locally served production build
- **THEN** the browser client displays its ready state without uncaught runtime errors

### Requirement: Automated quality checks
Pull requests and pushes to main SHALL run a lockfile install, format and lint checks, strict type checking, unit tests, a production build, and a headless browser startup test. The checks SHALL be runnable locally using documented commands.

#### Scenario: Clean CI run
- **WHEN** the workflow runs on a pull request or push to main
- **THEN** it reports the outcome of each applicable quality check and fails if any required check fails

### Requirement: Contributor and security guidance
The repository SHALL document its current scope, development and OpenSpec workflows, review gates, and an owner-approved private channel for vulnerability reports.

#### Scenario: Find contribution instructions
- **WHEN** a new contributor consults the repository documentation
- **THEN** they can find prerequisites, launch and verification commands, and how to request review or report a vulnerability privately
