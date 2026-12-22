import { describe, expect, it } from "vitest";
import { roomNetworkConfig } from "../apps/server/src/network-config";

describe("private LAN network configuration", () => {
  it("defaults to loopback and only the existing local browser origins", () => {
    const config = roomNetworkConfig({}, ["192.168.1.42"]);
    expect(config).toMatchObject({
      bindAddress: "127.0.0.1",
      port: 2567,
      lan: false,
    });
    expect(config.origins).toContain("http://localhost:5173");
    expect(config.origins).not.toContain("http://192.168.1.42:5173");
    expect(config.hosts).toEqual(["127.0.0.1:2567", "localhost:2567"]);
  });

  it.each(["10.0.2.7", "172.16.4.2", "172.31.255.1", "192.168.1.42"])(
    "binds only the explicitly selected assigned private IP %s",
    (ip) => {
      const config = roomNetworkConfig({ STAYUP_LAN_IP: ip }, [ip]);
      expect(config).toMatchObject({ bindAddress: ip, port: 2567, lan: true });
      expect(config.origins).toContain(`http://${ip}:5173`);
      expect(config.origins).not.toContain(`http://${ip}.evil.example:5173`);
      expect(config.origins).not.toContain("http://localhost:5173");
      expect(config.origins).not.toContain("http://127.0.0.1:5173");
      expect(config.hosts).toContain(`${ip}:2567`);
      expect(config.hosts).not.toContain(`${ip}:9999`);
      expect(config.hosts).not.toContain("localhost:2567");
    },
  );

  it("accepts explicit ports without broadening host and origin", () => {
    const ip = "192.168.1.42";
    const config = roomNetworkConfig(
      { STAYUP_LAN_IP: ip, STAYUP_ROOM_PORT: "1234", STAYUP_WEB_PORT: "4321" },
      [ip],
    );
    expect(config.port).toBe(1234);
    expect(config.origins).toContain(`http://${ip}:4321`);
    expect(config.origins).not.toContain(`http://${ip}:5173`);
    expect(config.hosts).toContain(`${ip}:1234`);
    expect(config.hosts).not.toContain(`${ip}:2567`);
  });

  it.each([
    "",
    "0.0.0.0",
    "127.0.0.1",
    "8.8.8.8",
    "172.15.1.1",
    "172.32.1.1",
    "192.169.1.1",
    "192.168.1.43",
    "localhost",
    "::1",
    "192.168.001.42",
    "192.168.1.42:5173",
  ])("rejects unsafe, malformed or unassigned address %j", (ip) => {
    expect(() =>
      roomNetworkConfig({ STAYUP_LAN_IP: ip }, ["192.168.1.42"]),
    ).toThrow();
  });

  it.each(["0", "65536", "-1", "NaN", "3.5", "3000x", ""])(
    "rejects invalid port %j",
    (port) => {
      expect(() => roomNetworkConfig({ STAYUP_ROOM_PORT: port }, [])).toThrow();
      expect(() => roomNetworkConfig({ STAYUP_WEB_PORT: port }, [])).toThrow();
    },
  );
});

describe("internet network configuration", () => {
  const valid = {
    STAYUP_NETWORK_MODE: "internet",
    PORT: "8080",
    STAYUP_FRONTEND_ORIGIN: "https://stayup.flourishdev.com",
    STAYUP_BACKEND_HOST: "rooms-123.us-central1.run.app",
  };

  it("binds publicly only with exact approved boundaries", () => {
    expect(roomNetworkConfig(valid, [])).toEqual({
      bindAddress: "0.0.0.0",
      port: 8080,
      origins: [valid.STAYUP_FRONTEND_ORIGIN],
      hosts: [valid.STAYUP_BACKEND_HOST],
      lan: false,
      internet: true,
      idleMs: 900000,
      maxRooms: 1,
    });
  });

  it.each([
    { PORT: undefined },
    { PORT: "0" },
    { PORT: "65536" },
    { STAYUP_FRONTEND_ORIGIN: undefined },
    { STAYUP_FRONTEND_ORIGIN: "null" },
    { STAYUP_FRONTEND_ORIGIN: "http://stayup.flourishdev.com" },
    { STAYUP_FRONTEND_ORIGIN: "https://stayup.flourishdev.com/" },
    { STAYUP_FRONTEND_ORIGIN: "https://user:password@stayup.flourishdev.com" },
    { STAYUP_BACKEND_HOST: undefined },
    { STAYUP_BACKEND_HOST: "*.run.app" },
    { STAYUP_BACKEND_HOST: "rooms.run.app.evil.test" },
    { STAYUP_BACKEND_HOST: "https://rooms.run.app" },
    { STAYUP_BACKEND_HOST: "rooms.run.app:443" },
    { STAYUP_LAN_IP: "192.168.1.42" },
    { STAYUP_IDLE_TIMEOUT_MS: "59999" },
    { STAYUP_IDLE_TIMEOUT_MS: "invalid" },
  ])("fails closed for invalid or conflicting settings %#", (changes) => {
    expect(() => roomNetworkConfig({ ...valid, ...changes }, [])).toThrow();
  });

  it("rejects an unrecognized explicit mode", () => {
    expect(() =>
      roomNetworkConfig({ STAYUP_NETWORK_MODE: "Internet" }, []),
    ).toThrow();
  });
});
