import { describe, expect, it } from "vitest";
import { roomEndpoint } from "../apps/game/src/room-endpoint";

describe("room service endpoint", () => {
  it.each([
    ["http://127.0.0.1:5173/?mode=rooms", "http://127.0.0.1:2567"],
    ["http://localhost:4173/?room=ABC234", "http://localhost:2567"],
    ["http://192.168.1.42:5173/?room=ABC234", "http://192.168.1.42:2567"],
    ["https://game.example/?room=ABC234", "https://game.example:2567"],
    ["http://[::1]:5173/", "http://[::1]:2567"],
  ])("uses the page origin hostname and scheme for %s", (page, expected) => {
    expect(roomEndpoint(page)).toBe(expected);
  });

  it("ignores URL credentials, path and query when selecting the server", () => {
    expect(
      roomEndpoint("http://user:pass@192.168.1.42:5173/?host=attacker.example"),
    ).toBe("http://192.168.1.42:2567");
  });

  it("rejects non-web page schemes", () => {
    expect(() => roomEndpoint("file:///tmp/index.html")).toThrow(TypeError);
  });
});
