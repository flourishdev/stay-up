import { bedroomSightBlockers, spawnPoints, type Point } from "./bedroom";
import { hasLineOfSight } from "./line-of-sight";
import type { Participant, TagState } from "./fairy-tag";

/** A fairy pursues the nearest visible player, or patrols when it cannot see one. */
export function botGoal(
  state: TagState,
  bot: Participant,
  elapsed: number,
): Point {
  if (state.fairyId === bot.id) {
    const visible = state.participants
      .filter(
        (participant) =>
          participant.id !== bot.id &&
          hasLineOfSight(
            bot.position,
            participant.position,
            bedroomSightBlockers,
          ),
      )
      .sort(
        (a, b) =>
          Math.hypot(
            a.position.x - bot.position.x,
            a.position.y - bot.position.y,
          ) -
            Math.hypot(
              b.position.x - bot.position.x,
              b.position.y - bot.position.y,
            ) || a.id.localeCompare(b.id),
      )[0];
    if (visible) return visible.position;
  }
  const destinations = Object.values(spawnPoints);
  const botIndex = Number(bot.id.slice(4));
  return destinations[
    (Math.floor(elapsed / 5) + botIndex) % destinations.length
  ];
}
