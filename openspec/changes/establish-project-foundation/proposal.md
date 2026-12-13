# Proposal

## Why

Stay Up! has product and engineering guidance but no runnable client or repeatable verification workflow. Establish those in M0 so the first bedroom milestone can focus on gameplay rather than toolchain setup.

## What Changes

- Add one local browser smoke app and a production build. The app must visibly start without accounts, network services, or credentials.
- Establish reproducible contributor setup and automated checks for pull requests and pushes to main.
- Document local setup, OpenSpec and review workflow, and an owner-approved private security reporting route.
- Exclude gameplay, bedroom art, backend, multiplayer, deployment, and paid infrastructure.

## Capabilities

### New Capabilities

- `local-development`: Reproducible local setup, browser startup, quality gates, and contributor guidance.

### Modified Capabilities

## Impact

Adds a browser app, development dependencies and lockfile, a GitHub Actions workflow, and contributor documentation. No existing application, protocol, or game behavior changes. The owner approved Node 26.15.0 for local development and CI.
