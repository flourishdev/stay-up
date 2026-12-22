import { isIP } from "node:net";

export interface RoomNetworkConfig {
  bindAddress: string;
  port: number;
  origins: string[];
  hosts: string[];
  lan: boolean;
  internet?: boolean;
  idleMs?: number;
  maxRooms?: number;
}

function portNumber(value: string | undefined, fallback: number): number {
  if (value === undefined) return fallback;
  if (!/^\d+$/.test(value)) throw new Error("Invalid network port");
  const port = Number(value);
  if (!Number.isSafeInteger(port) || port < 1 || port > 65535)
    throw new Error("Invalid network port");
  return port;
}

/** Explicit, single-interface private LAN configuration; never a wildcard bind. */
export function roomNetworkConfig(
  env: NodeJS.ProcessEnv,
  localIPv4: readonly string[],
): RoomNetworkConfig {
  if (
    env.STAYUP_NETWORK_MODE !== undefined &&
    env.STAYUP_NETWORK_MODE !== "internet"
  )
    throw new Error("Invalid network mode");
  if (env.STAYUP_NETWORK_MODE === "internet") {
    if (env.STAYUP_LAN_IP !== undefined || env.PORT === undefined)
      throw new Error("Invalid internet network configuration");
    const port = portNumber(env.PORT, 0);
    const idleValue = env.STAYUP_IDLE_TIMEOUT_MS ?? "900000";
    if (!/^\d+$/.test(idleValue)) throw new Error("Invalid idle timeout");
    const idleMs = Number(idleValue);
    if (!Number.isSafeInteger(idleMs) || idleMs < 60000)
      throw new Error("Invalid idle timeout");
    const maxRoomsValue = env.STAYUP_MAX_ROOMS ?? "1";
    if (!/^\d+$/.test(maxRoomsValue)) throw new Error("Invalid room limit");
    const maxRooms = Number(maxRoomsValue);
    if (!Number.isSafeInteger(maxRooms) || maxRooms < 1 || maxRooms > 16)
      throw new Error("Invalid room limit");
    const origin = env.STAYUP_FRONTEND_ORIGIN;
    const host = env.STAYUP_BACKEND_HOST;
    let frontend: URL;
    try {
      frontend = new URL(origin ?? "");
    } catch {
      throw new Error("Invalid internet frontend origin");
    }
    if (
      frontend.protocol !== "https:" ||
      frontend.origin !== origin ||
      frontend.username ||
      frontend.password ||
      frontend.hostname === "localhost" ||
      isIP(frontend.hostname) !== 0
    )
      throw new Error("Invalid internet frontend origin");
    // Host is the exact external Cloud Run hostname, not an arbitrary URL or
    // a forwarded header supplied by a request.
    if (
      !host ||
      host.length > 253 ||
      !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+run\.app$/.test(host)
    )
      throw new Error("Invalid internet backend host");
    return {
      bindAddress: "0.0.0.0",
      port,
      origins: [origin],
      hosts: [host],
      lan: false,
      internet: true,
      idleMs,
      maxRooms,
    };
  }
  const port = portNumber(env.STAYUP_ROOM_PORT, 2567);
  const webPort = portNumber(env.STAYUP_WEB_PORT, 5173);
  const requested = env.STAYUP_LAN_IP;
  const origins = [4173, 4174, 5173].flatMap((p) => [
    `http://127.0.0.1:${p}`,
    `http://localhost:${p}`,
  ]);
  const hosts = [
    new URL(`http://127.0.0.1:${port}`).host,
    new URL(`http://localhost:${port}`).host,
  ];
  if (requested === undefined)
    return { bindAddress: "127.0.0.1", port, origins, hosts, lan: false };

  if (isIP(requested) !== 4) throw new Error("LAN IP must be an IPv4 address");
  const [a, b] = requested.split(".").map(Number);
  if (
    !(
      a === 10 ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    ) ||
    !localIPv4.includes(requested)
  )
    throw new Error("LAN IP must be an assigned private IPv4 address");

  return {
    bindAddress: requested,
    port,
    origins: [new URL(`http://${requested}:${webPort}`).origin],
    hosts: [new URL(`http://${requested}:${port}`).host],
    lan: true,
  };
}
