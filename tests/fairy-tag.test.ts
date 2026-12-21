import { describe, expect, it } from "vitest";
import {
  attemptTag,
  botMayChase,
  isResting,
  moveParticipant,
  tagGraceSeconds,
  tagRange,
  startTagSession,
  type TagState,
} from "../apps/game/src/fairy-tag";

const state: TagState = {
  participants: [
    { id: "human", position: { x: 200, y: 400 } },
    { id: "bot-b", position: { x: 200 + tagRange, y: 400 } },
    { id: "bot-a", position: { x: 200, y: 400 + tagRange } },
  ],
  fairyId: "human",
  tagAvailableAt: 0,
};

describe("local fairy tag rules", () => {
  it("rejects a tag through a closed door but permits it when open", () => {
    const nearby: TagState = {
      participants: [
        { id: "human", position: { x: 735, y: 305 } },
        { id: "bot-1", position: { x: 765, y: 305 } },
      ],
      fairyId: "human",
      tagAvailableAt: 0,
    };
    expect(attemptTag(nearby, "human", 0, true)).toBe(nearby);
    expect(attemptTag(nearby, "human", 0, false).fairyId).toBe("bot-1");
  });
  it("blocks a nearby tag across second-room wardrobe cover", () => {
    const hidden: TagState = {
      participants: [
        { id: "human", position: { x: 950, y: 230 } },
        { id: "bot-1", position: { x: 970, y: 205 } },
      ],
      fairyId: "human",
      tagAvailableAt: 0,
    };
    expect(attemptTag(hidden, "human", 0)).toBe(hidden);
  });
  it("prevents tags through the wardrobe and chooses a visible target instead", () => {
    const hidden: TagState = {
      participants: [
        { id: "human", position: { x: 538, y: 240 } },
        { id: "bot-1", position: { x: 560, y: 207 } },
      ],
      fairyId: "human",
      tagAvailableAt: 0,
    };
    expect(attemptTag(hidden, "human", 0)).toBe(hidden);
    const withVisible = {
      ...hidden,
      participants: [
        ...hidden.participants,
        { id: "bot-2", position: { x: 500, y: 240 } },
      ],
    };
    expect(attemptTag(withVisible, "human", 0).fairyId).toBe("bot-2");
    const botFairy = { ...hidden, fairyId: "bot-1" };
    expect(attemptTag(botFairy, "bot-1", 0)).toBe(botFairy);
  });
  it.each([
    [
      { x: 122, y: 260 },
      { x: 145, y: 240 },
    ],
    [
      { x: 582, y: 359 },
      { x: 605, y: 339 },
    ],
  ])(
    "allows nearby tags across sight-transparent furniture",
    (actor, target) => {
      const tagState: TagState = {
        participants: [
          { id: "human", position: actor },
          { id: "bot-1", position: target },
        ],
        fairyId: "human",
        tagAvailableAt: 0,
      };
      expect(attemptTag(tagState, "human", 0).fairyId).toBe("bot-1");
      const botFairy = { ...tagState, fairyId: "bot-1" };
      expect(attemptTag(botFairy, "bot-1", 0).fairyId).toBe("human");
    },
  );
  it("starts or restarts with distinct spawn positions and one human fairy", () => {
    for (const count of [1, 2, 3]) {
      const initial = startTagSession(count);
      expect(initial.participants).toHaveLength(count + 1);
      expect(
        new Set(
          initial.participants.map(
            ({ position }) => `${position.x},${position.y}`,
          ),
        ).size,
      ).toBe(count + 1);
      expect(initial.fairyId).toBe("human");
      expect(startTagSession(count)).toEqual(initial);
    }
    expect(() => startTagSession(0)).toThrow(RangeError);
    expect(() => startTagSession(4)).toThrow(RangeError);
  });
  it("selects one nearest participant at the range boundary with stable ties", () => {
    expect(attemptTag(state, "human", 0).fairyId).toBe("bot-a");
  });

  it("rejects non-fairies and out-of-range targets", () => {
    expect(attemptTag(state, "bot-a", 0)).toBe(state);
    const isolated = { ...state, participants: state.participants.slice(0, 1) };
    expect(attemptTag(isolated, "human", 0)).toBe(isolated);
    const out = {
      ...state,
      participants: [
        state.participants[0],
        { id: "bot", position: { x: 200 + tagRange + 0.01, y: 400 } },
      ],
    };
    expect(attemptTag(out, "human", 0)).toBe(out);
  });

  it("applies the same grace period to the new fairy regardless of controller", () => {
    const tagged = attemptTag(state, "human", 0);
    expect(attemptTag(tagged, "bot-a", tagGraceSeconds - 0.01)).toBe(tagged);
    expect(attemptTag(tagged, "bot-a", tagGraceSeconds).fairyId).toBe("human");
  });

  it("gives a newly tagged bot two seconds before it chases", () => {
    const tagged = attemptTag(state, "human", 10);
    expect(tagged.fairyId).toBe("bot-a");
    expect(botMayChase(tagged, "bot-a", 10)).toBe(false);
    expect(botMayChase(tagged, "bot-a", 11.999)).toBe(false);
    expect(botMayChase(tagged, "bot-a", 12)).toBe(true);
    expect(botMayChase(tagged, "bot-b", 12)).toBe(false);
    const returned = attemptTag(tagged, "bot-a", 12);
    expect(returned.fairyId).toBe("human");
    expect(
      moveParticipant(returned, "human", { x: 1, y: 0 }, 0.1, 14)
        .participants[0].position.x,
    ).toBeGreaterThan(200);
  });

  it("moves human and bot through the same collision resolver", () => {
    const shared = {
      ...state,
      participants: [
        { id: "human", position: { x: 216, y: 419 } },
        { id: "bot", position: { x: 216, y: 419 } },
      ],
    };
    const human = moveParticipant(shared, "human", { x: 0, y: -1 }, 10, 0);
    const both = moveParticipant(human, "bot", { x: 0, y: -1 }, 10, 0);
    expect(both.participants[0].position).toEqual(
      both.participants[1].position,
    );
    expect(both.participants[0].position.y).toBe(308);
  });

  it("rests the tagged participant for two seconds, regardless of controller", () => {
    const bot = attemptTag(state, "human", 10);
    expect(isResting(bot, "bot-a", 10)).toBe(true);
    expect(moveParticipant(bot, "bot-a", { x: 1, y: 0 }, 0.1, 11)).toBe(bot);
    expect(isResting(bot, "bot-a", 11.999)).toBe(true);
    expect(isResting(bot, "bot-a", 12)).toBe(false);
    expect(isResting(bot, "human", 10)).toBe(false);
    const human = attemptTag(bot, "bot-a", 12);
    expect(moveParticipant(human, "human", { x: 1, y: 0 }, 0.1, 13)).toBe(
      human,
    );
    expect(isResting(human, "human", 13.999)).toBe(true);
    expect(attemptTag(human, "human", 13.999)).toBe(human);
    expect(isResting(human, "human", 14)).toBe(false);
    expect(isResting(startTagSession(1), "human", 0)).toBe(false);
  });
});
