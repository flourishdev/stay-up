import { describe, expect, it } from "vitest";
import { reserveRoomCode } from "../apps/server/src/admission";
import { roomNetworkConfig } from "../apps/server/src/network-config";

describe("internet room capacity", () => {
  const env = {
    STAYUP_NETWORK_MODE: "internet",
    PORT: "8080",
    STAYUP_FRONTEND_ORIGIN: "https://stayup.flourishdev.com",
    STAYUP_BACKEND_HOST: "rooms-123.us-central1.run.app",
  };

  it("defaults to one room and validates explicit limits", () => {
    expect(roomNetworkConfig(env, []).maxRooms).toBe(1);
    expect(
      roomNetworkConfig({ ...env, STAYUP_MAX_ROOMS: "2" }, []).maxRooms,
    ).toBe(2);
    for (const invalid of ["", "0", "-1", "1.5", "17", "Infinity"])
      expect(() =>
        roomNetworkConfig({ ...env, STAYUP_MAX_ROOMS: invalid }, []),
      ).toThrow();
  });

  it("reserves before asynchronous creation and releases capacity on removal", async () => {
    const used = new Set<string>();
    const attempts = await Promise.allSettled(
      Array.from({ length: 8 }, async () => {
        const code = reserveRoomCode(used, 1);
        await Promise.resolve();
        return code;
      }),
    );
    expect(
      attempts.filter((attempt) => attempt.status === "fulfilled"),
    ).toHaveLength(1);
    expect(used.size).toBe(1);
    used.clear();
    expect(reserveRoomCode(used, 1)).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
  });
});
