# Proposal

## Why

M0 proved that Stay Up! starts reliably in a browser. M1 should prove that a child is enjoyable to move around a readable bedroom before we add tag rules or other players.

## What Changes

- Add one fixed-screen bedroom with multiple designated spawn points and one locally controlled child.
- Add visible keyboard instructions, movement and idle/walk presentation, room boundaries, and solid furniture collision.
- Preview a deliberate wand-and-dust animation that returns the child to their ordinary appearance, without affecting game state.
- Keep bots, tag rules, sleep outcomes, multiplayer, fog of war, and additional rooms out of scope.

## Capabilities

### New Capabilities

- `bedroom-playground`: Local bedroom navigation and a presentation-only magical action.

### Modified Capabilities

## Impact

Extends the existing Phaser app and browser tests, adds testable movement logic and a small set of bedroom and character assets, and preserves the existing startup checks.
