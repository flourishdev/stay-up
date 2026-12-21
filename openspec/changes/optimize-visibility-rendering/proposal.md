# Proposal

## Why

Rebuilding fog across the entire house during movement reduces frame rate and scales poorly as the map grows.

## What Changes

- Calculate a viewport-limited visibility shape from the existing world blockers and draw softened visual fog from it.
- Preserve authoritative local line-of-sight checks for gameplay and compare geometry against them.
- Measure rendering cost before and after and cover walls, corners, furniture and doorways.

## Capabilities

### New Capabilities

- `visibility-rendering`: Efficient local rendering of line-of-sight fog.

### Modified Capabilities

None.

## Impact

Local rendering and geometry tests; no networking, server authorization, gameplay rules, new dependencies or final house layout.
