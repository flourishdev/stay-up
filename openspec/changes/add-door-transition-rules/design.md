# Design

## Context

The existing map models only static open or closed doors. The owner approved a one-second transition lock and occupancy-independent commands.

## Goals / Non-Goals

**Goals:** Isolate deterministic state progression using caller-supplied time and test exact transition boundaries.

**Non-Goals:** F-key input, distance checks, occupancy resolution, collision, sight, rendering, bots or multiplayer. Those require separate integration and outstanding product decisions.

## Decisions

Represent stable and transitioning states explicitly; resolve elapsed transitions before handling a new request. Do not queue or reverse commands during transition. Passage is allowed throughout opening and closing and blocked only once fully closed. Caller-supplied time avoids timers and makes later server integration testable.

## Risks / Trade-offs

- [This isolated unit does not make doors playable] → Keep the existing fixed-open map unchanged until interaction and geometry integration are designed and tested.
