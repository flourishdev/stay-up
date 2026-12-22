import { describe, expect, it } from "vitest";
import {
  hostingContentSecurityPolicy,
  internetEndpoint,
} from "../apps/game/src/internet-config";

const host = "stay-up-rooms-123.us-central1.run.app";
const origin = `https://${host}`;

describe("internet room configuration", () => {
  it("accepts only the configured HTTPS Cloud Run origin", () => {
    expect(internetEndpoint(origin, host)).toBe(origin);
    expect(internetEndpoint(`${origin}/`, host)).toBe(origin);
  });
  it.each([
    ["", host],
    [origin, ""],
    [`http://${host}`, host],
    [`https://${host}:2567`, host],
    [`https://user:password@${host}`, host],
    [`${origin}/path`, host],
    [`${origin}?`, host],
    [`${origin}#`, host],
    [origin, "other.run.app"],
    ["https://attacker.example", "attacker.example"],
    ["https://x.run.app.attacker.example", "x.run.app.attacker.example"],
    [origin, `*.${host}`],
  ])("rejects an untrusted endpoint or host", (url, expected) => {
    expect(() => internetEndpoint(url, expected)).toThrow(TypeError);
  });
  it("allows only the exact HTTPS and WSS backend in CSP", () => {
    expect(hostingContentSecurityPolicy(origin)).toContain(
      `connect-src 'self' ${origin} wss://${host};`,
    );
  });
});
