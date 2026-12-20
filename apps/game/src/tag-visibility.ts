import type { Point } from "./bedroom";
import { isResting, type Participant, type TagState } from "./fairy-tag";
import { hasLineOfSight } from "./line-of-sight";
import { tagSightBlockers } from "./tag-world";

export function participantVisible(
  viewer: Participant,
  participant: Participant,
): boolean {
  return (
    participant.id === viewer.id ||
    hasLineOfSight(viewer.position, participant.position, tagSightBlockers)
  );
}

/** Only present a magic effect when both endpoints are visible to the viewer. */
export function magicVisible(
  viewer: Point,
  actor?: Point,
  target?: Point,
): boolean {
  return (
    !!actor &&
    !!target &&
    hasLineOfSight(viewer, actor, tagSightBlockers) &&
    hasLineOfSight(viewer, target, tagSightBlockers)
  );
}

export function tagStatus(
  state: TagState,
  viewer: Participant,
  now: number,
  effectVisible: boolean,
): string {
  if (effectVisible) return "Fairy magic in motion";
  if (isResting(state, viewer.id, now))
    return "You are resting — fairy transformation coming";
  const fairy = state.participants.find(
    (participant) => participant.id === state.fairyId,
  );
  if (!fairy || !participantVisible(viewer, fairy))
    return "The fairy is out of sight";
  if (isResting(state, fairy.id, now))
    return `${fairy.id} is resting — fairy transformation coming`;
  if (fairy.id !== viewer.id) return `${fairy.id} is the fairy`;
  return now >= state.tagAvailableAt
    ? "You are the fairy — Space to tag"
    : "You are the fairy — magic recharging";
}

export function participantRoleSuffix(
  state: TagState,
  viewer: Participant,
  participant: Participant,
  now: number,
  effectActor?: string,
): string {
  if (!participantVisible(viewer, participant)) return "";
  const displayedFairy =
    effectActor ??
    (isResting(state, state.fairyId, now) ? undefined : state.fairyId);
  if (participant.id === displayedFairy) return " — Fairy";
  if (isResting(state, participant.id, now)) return " — Resting";
  return "";
}
