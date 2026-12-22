import { isIP } from "node:net";

export interface RoomNetworkConfig {
  bindAddress: string;
  port: number;
  origins: string[];
  hosts: string[];
  lan: boolean;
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
