export type DoorState =
  | { readonly kind: "open" }
  | { readonly kind: "closed" }
  | { readonly kind: "opening"; readonly startedAt: number }
  | { readonly kind: "closing"; readonly startedAt: number };

export const doorTransitionSeconds = 1;

/** Advance a transition using caller-supplied monotonic time in seconds. */
export function advanceDoor(state: DoorState, now: number): DoorState {
  if (!Number.isFinite(now)) throw new RangeError("Door time must be finite");
  if (state.kind === "open" || state.kind === "closed") return state;
  if (!Number.isFinite(state.startedAt) || now < state.startedAt)
    throw new RangeError("Door time must not move backwards");
  if (now - state.startedAt < doorTransitionSeconds) return state;
  return { kind: state.kind === "opening" ? "open" : "closed" };
}

/** Request a stable target; requests during a transition are not queued. */
export function requestDoor(
  state: DoorState,
  target: "open" | "closed",
  now: number,
): DoorState {
  const current = advanceDoor(state, now);
  if (current.kind === "opening" || current.kind === "closing") return current;
  if (current.kind === target) return current;
  return { kind: target === "open" ? "opening" : "closing", startedAt: now };
}

/** Movement is blocked only when the door is fully closed. */
export function doorAllowsPassage(state: DoorState, now: number): boolean {
  return advanceDoor(state, now).kind !== "closed";
}

/** Visual openness only; collision continues to use doorAllowsPassage. */
export function doorOpenFraction(state: DoorState, now: number): number {
  const current = advanceDoor(state, now);
  if (current.kind === "open") return 1;
  if (current.kind === "closed") return 0;
  const progress = (now - current.startedAt) / doorTransitionSeconds;
  return current.kind === "opening" ? progress : 1 - progress;
}
