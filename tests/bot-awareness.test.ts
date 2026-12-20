import { describe, expect, it } from "vitest";
import { botGoal } from "../apps/game/src/bot-awareness";
import { spawnPoints } from "../apps/game/src/bedroom";
import type { TagState } from "../apps/game/src/fairy-tag";

describe("fairy bot awareness", () => {
  const bot = { id: "bot-1", position: { x: 538, y: 240 } };
  const hidden = { id: "human", position: { x: 560, y: 207 } };
  const state: TagState = {
    participants: [bot, hidden],
    fairyId: bot.id,
    tagAvailableAt: 0,
  };

  it("searches a patrol destination instead of tracking an unseen player", () => {
    expect(botGoal(state, bot, 0)).toEqual(spawnPoints.b);
    const movedHidden = { ...hidden, position: { x: 600, y: 200 } };
    expect(
      botGoal({ ...state, participants: [bot, movedHidden] }, bot, 0),
    ).toEqual(spawnPoints.b);
    expect(botGoal(state, bot, 5)).toEqual(spawnPoints.c);
  });

  it("pursues a visible player and ignores a closer hidden one", () => {
    const visible = { id: "bot-2", position: { x: 490, y: 240 } };
    expect(
      botGoal({ ...state, participants: [bot, hidden, visible] }, bot, 0),
    ).toEqual(visible.position);
  });

  it("continues wandering when the bot is not the fairy", () => {
    expect(botGoal({ ...state, fairyId: "human" }, bot, 0)).toEqual(
      spawnPoints.b,
    );
  });

  it("selects the nearest visible target and resolves ties consistently", () => {
    const first = { id: "bot-a", position: { x: 500, y: 230 } };
    const second = { id: "bot-b", position: { x: 500, y: 250 } };
    const tie = { ...state, participants: [bot, second, first] };
    expect(botGoal(tie, bot, 0)).toEqual(first.position);
    const closer = { ...second, position: { x: 510, y: 250 } };
    expect(
      botGoal({ ...state, participants: [bot, first, closer] }, bot, 0),
    ).toEqual(closer.position);
  });
});
