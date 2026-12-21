# Proposal

## Why

When a door closes around a participant, the simulation needs a deterministic, reusable way to select the room into which they can exit.

## What Changes

- Add pure doorway occupant side assignment with the owner's exact centered-position tie-break.
- Test vertical and horizontal doorways, both room orderings and the tie adjustment.
- Leave movement escape enforcement, transition timing, inputs, bots and live gameplay to the later integration.

## Capabilities

### New Capabilities

- `doorway-occupant-resolution`: Select a doorway occupant's exit room when a door closes.

### Modified Capabilities

None.

## Impact

Standalone geometry logic and tests only; no network or live game behavior changes.
