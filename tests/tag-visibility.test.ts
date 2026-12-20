import { describe, expect, it } from "vitest";
import type { TagState } from "../apps/game/src/fairy-tag";
import {
  magicVisible,
  participantRoleSuffix,
  participantVisible,
  tagStatus,
} from "../apps/game/src/tag-visibility";

describe("local tag presentation visibility", () => {
  const viewer = { id: "human", position: { x: 538, y: 240 } };
  const hidden = { id: "bot-1", position: { x: 560, y: 207 } };
  const visible = { ...hidden, position: { x: 500, y: 240 } };
  const state: TagState = {
    participants: [viewer, hidden],
    fairyId: hidden.id,
    tagAvailableAt: 0,
  };

  it("conceals a hidden fairy's role and status and restores both when visible", () => {
    expect(participantVisible(viewer, hidden)).toBe(false);
    expect(tagStatus(state, viewer, 0, false)).toBe(
      "The fairy is out of sight",
    );
    expect(participantRoleSuffix(state, viewer, hidden, 0)).toBe("");
    const revealed = { ...state, participants: [viewer, visible] };
    expect(participantVisible(viewer, visible)).toBe(true);
    expect(tagStatus(revealed, viewer, 0, false)).toBe("bot-1 is the fairy");
    expect(participantRoleSuffix(revealed, viewer, visible, 0)).toBe(
      " — Fairy",
    );
  });

  it("does not expose a hidden fairy's resting state or identity", () => {
    const resting = { ...state, tagAvailableAt: 2 };
    expect(tagStatus(resting, viewer, 1, false)).toBe(
      "The fairy is out of sight",
    );
    expect(participantRoleSuffix(resting, viewer, hidden, 1)).toBe("");
    const revealed = { ...resting, participants: [viewer, visible] };
    expect(tagStatus(revealed, viewer, 1, false)).toBe(
      "bot-1 is resting — fairy transformation coming",
    );
    expect(participantRoleSuffix(revealed, viewer, visible, 1)).toBe(
      " — Resting",
    );
  });

  it("suppresses magic unless both endpoints are visible, and restores it when they are", () => {
    expect(
      magicVisible(viewer.position, hidden.position, visible.position),
    ).toBe(false);
    expect(
      magicVisible(viewer.position, visible.position, hidden.position),
    ).toBe(false);
    expect(magicVisible(viewer.position, undefined, visible.position)).toBe(
      false,
    );
    expect(
      magicVisible(viewer.position, visible.position, viewer.position),
    ).toBe(true);
    expect(
      tagStatus(
        state,
        viewer,
        0,
        magicVisible(viewer.position, hidden.position, visible.position),
      ),
    ).toBe("The fairy is out of sight");
    expect(
      tagStatus(
        state,
        viewer,
        0,
        magicVisible(viewer.position, visible.position, viewer.position),
      ),
    ).toBe("Fairy magic in motion");
  });

  it("always reports the human's own rest and hides a concealed effect actor's fairy label", () => {
    const humanFairy = { ...state, fairyId: "human", tagAvailableAt: 2 };
    expect(tagStatus(humanFairy, viewer, 1, false)).toBe(
      "You are resting — fairy transformation coming",
    );
    expect(
      participantRoleSuffix(humanFairy, viewer, hidden, 1, hidden.id),
    ).toBe("");
  });
});
