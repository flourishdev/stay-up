import {
  mkdtempSync,
  rmSync,
  writeFileSync,
  existsSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { execFileSync } from "node:child_process";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import { hostingBuildConfig } from "../apps/game/vite.config";

const root = mkdtempSync(join(tmpdir(), "stayup-hosting-test-"));
const generated = join(root, "firebase.internet.generated.json");
afterEach(() => rmSync(generated, { force: true }));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("generated Hosting config invalidation", () => {
  it("clears the old config before TypeScript can fail", () => {
    writeFileSync(generated, "stale");
    execFileSync(process.execPath, [
      resolve("scripts/clear-hosting-config.mjs"),
      root,
    ]);
    expect(existsSync(generated)).toBe(false);
  });

  it.each(["production", "development"])(
    "clears the old config for a direct %s Vite build",
    (mode) => {
      writeFileSync(generated, "stale");
      hostingBuildConfig(root, mode, {});
      expect(existsSync(generated)).toBe(false);
    },
  );

  it("clears the old config before rejecting a misconfigured internet build", () => {
    writeFileSync(generated, "stale");
    expect(() => hostingBuildConfig(root, "internet-playtest", {})).toThrow();
    expect(existsSync(generated)).toBe(false);
  });
});

describe("Firebase Hosting template", () => {
  it("serves the game build with a restrictive CSP, cache headers and only an SPA rewrite", () => {
    const config = JSON.parse(readFileSync(resolve("firebase.json"), "utf8"));
    expect(config.hosting.public).toBe("apps/game/dist");
    expect(config.hosting.rewrites).toEqual([
      { source: "**", destination: "/index.html" },
    ]);
    const headers = config.hosting.headers as Array<{
      source: string;
      headers: Array<{ key: string; value: string }>;
    }>;
    const global = headers.find((entry) => entry.source === "**");
    expect(global?.headers).toContainEqual({
      key: "Content-Security-Policy",
      value: expect.stringContaining("connect-src 'self';"),
    });
    expect(global?.headers).toContainEqual({
      key: "Cache-Control",
      value: "no-cache",
    });
    expect(
      headers.find((entry) => entry.source === "/assets/**")?.headers,
    ).toContainEqual({
      key: "Cache-Control",
      value: "public,max-age=31536000,immutable",
    });
  });
});
