# Proposal

## Why

M2 turns the bedroom into an open-ended local tag activity, so one player can test chasing and magical interactions with bots. It may inform a future lobby activity, but does not implement a lobby.

## What Changes

- Add configurable computer players that navigate, wander, chase and use the same movement and tag rules as the human.
- The participant who is it appears as a distinct fairy creature; after a valid magical tag, the recipient becomes the fairy and the previous fairy returns to child form.
- Keep tag free play without a round timer or win condition, with a way to restart.
- Design a complete fairy creature suitable for evaluating eventual cutscene reuse, subject to owner art approval; this does not require cutscenes now.
- Retain the disguised ordinary-child fairy in the future hidden-role game; this visible transformation is specific to tag mode.

## Capabilities

### New Capabilities

- `local-fairy-tag`: Local free-play magical tag, bot participation and tag-mode role presentation.

### Modified Capabilities

None. The active M1 bedroom delta is not yet synced to a main specification; this proposal builds on its room without replacing its requirements.

## Impact

Extends the browser game, local simulation, art and tests. No networking, hidden-role mechanics, lobby, cutscenes, sleep outcomes or new infrastructure are included. Numeric tuning and fairy art require owner review before implementation.
