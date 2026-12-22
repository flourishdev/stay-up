import { it, expect } from "vitest";
import {
  Admission,
  allocateCode,
  compatible,
} from "../apps/server/src/admission";
import { version } from "../packages/shared/room";
it("reserves unique invitations even when the first random draw collides", () => {
  const used = new Set(["AAAAAA"]);
  let i = 0;
  expect(allocateCode(used, () => (i++ < 6 ? 0 : 1))).toBe("BBBBBB");
  expect(() => allocateCode(used, () => 0)).toThrow();
  expect(used.size).toBe(2);
});
it("rejects stale versions and client identity claims", () => {
  expect(compatible({ version })).toBe(true);
  for (const arg of [
    null,
    { version: "old" },
    { version, host: true },
    { version, seat: "existing" },
  ])
    expect(compatible(arg)).toBe(false);
});
it("limits admission attempts across connections, including boundary times", () => {
  const gate = new Admission(["http://127.0.0.1:4173"]);
  const ok = "http://127.0.0.1:4173";
  expect(gate.allow(undefined, 0, 0)).toBe(false);
  expect(gate.allow(ok + ".example", 0, 0)).toBe(false);
  expect(gate.allow(ok, 1025, 0)).toBe(false);
  for (let i = 0; i < 40; i++) expect(gate.allow(ok, 1024, 0)).toBe(true);
  expect(gate.allow(ok, 0, 9999)).toBe(false);
  expect(gate.allow(ok, 0, 10000)).toBe(true);
});
