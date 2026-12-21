import { spawnPoints, type Point } from "./bedroom";
import { hasLineOfSight } from "./line-of-sight";
import {
  closedTagSightBlockers,
  moveInTagWorld,
  tagSightBlockers,
} from "./tag-world";

export interface Participant {
  id: string;
  position: Point;
}

export interface TagState {
  participants: Participant[];
  fairyId: string;
  tagAvailableAt: number;
}

export const tagRange = 55;
export const tagGraceSeconds = 2;
export const botChaseDelaySeconds = 2;

export function isResting(state: TagState, id: string, now: number): boolean {
  return (
    id === state.fairyId &&
    state.tagAvailableAt > 0 &&
    now < state.tagAvailableAt
  );
}

export function botMayChase(state: TagState, id: string, now: number): boolean {
  return (
    id === state.fairyId &&
    now >= state.tagAvailableAt - tagGraceSeconds + botChaseDelaySeconds
  );
}

export function startTagSession(botCount: number): TagState {
  if (!Number.isInteger(botCount) || botCount < 1 || botCount > 3) {
    throw new RangeError("Choose between one and three bots.");
  }
  const starts = Object.values(spawnPoints);
  return {
    participants: starts.slice(0, botCount + 1).map((position, index) => ({
      id: index === 0 ? "human" : `bot-${index}`,
      position: { ...position },
    })),
    fairyId: "human",
    tagAvailableAt: 0,
  };
}

export function moveParticipant(
  state: TagState,
  id: string,
  direction: Point,
  seconds: number,
  now: number,
  doorClosed = false,
): TagState {
  if (isResting(state, id, now)) return state;
  return {
    ...state,
    participants: state.participants.map((participant) =>
      participant.id === id
        ? {
            ...participant,
            position: moveInTagWorld(
              participant.position,
              direction,
              seconds,
              doorClosed,
            ),
          }
        : participant,
    ),
  };
}

export function attemptTag(
  state: TagState,
  actorId: string,
  now: number,
  doorClosed = false,
): TagState {
  if (actorId !== state.fairyId || now < state.tagAvailableAt) return state;
  const actor = state.participants.find(
    (participant) => participant.id === actorId,
  );
  if (!actor) return state;
  const target = state.participants
    .filter(
      (participant) =>
        participant.id !== actorId &&
        hasLineOfSight(
          actor.position,
          participant.position,
          doorClosed ? closedTagSightBlockers : tagSightBlockers,
        ),
    )
    .map((participant) => ({
      participant,
      distance: Math.hypot(
        participant.position.x - actor.position.x,
        participant.position.y - actor.position.y,
      ),
    }))
    .filter(({ distance }) => distance <= tagRange)
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.participant.id.localeCompare(b.participant.id),
    )[0];
  if (!target) return state;
  return {
    ...state,
    fairyId: target.participant.id,
    tagAvailableAt: now + tagGraceSeconds,
  };
}
