import { tagGraceSeconds, tagRange, type TagState } from "./fairy-tag";
import { houseCanSee } from "./house-visibility";
import type { Point, Rectangle } from "./map-geometry";

export const houseSpawnPoints: readonly Point[] = [
  { x: 1270, y: 2300 },
  { x: 1400, y: 2300 },
  { x: 1530, y: 2300 },
  { x: 1660, y: 2300 },
  { x: 1270, y: 2810 },
  { x: 1400, y: 2810 },
  { x: 1530, y: 2810 },
  { x: 1660, y: 2810 },
];

export function startHouseTag(botCount: number): TagState {
  if (!Number.isInteger(botCount) || botCount < 1 || botCount > 4)
    throw new RangeError("Choose between one and four bots.");
  return {
    participants: houseSpawnPoints
      .slice(0, botCount + 1)
      .map((position, index) => ({
        id: index === 0 ? "human" : `bot-${index}`,
        position: { ...position },
      })),
    fairyId: "human",
    tagAvailableAt: 0,
  };
}

/** Tags use exact sight, never the blurred visual mask. */
export function attemptHouseTag(
  state: TagState,
  actorId: string,
  now: number,
  blockers: readonly Rectangle[],
): TagState {
  if (actorId !== state.fairyId || now < state.tagAvailableAt) return state;
  const actor = state.participants.find(
    (participant) => participant.id === actorId,
  );
  if (!actor) return state;
  const target = state.participants
    .filter(
      (p) =>
        p.id !== actorId && houseCanSee(actor.position, p.position, blockers),
    )
    .map((participant) => ({
      participant,
      distance: Math.hypot(
        participant.position.x - actor.position.x,
        participant.position.y - actor.position.y,
      ),
    }))
    .filter((candidate) => candidate.distance <= tagRange)
    .sort(
      (a, b) =>
        a.distance - b.distance ||
        a.participant.id.localeCompare(b.participant.id),
    )[0];
  return target
    ? {
        ...state,
        fairyId: target.participant.id,
        tagAvailableAt: now + tagGraceSeconds,
      }
    : state;
}
