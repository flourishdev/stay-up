import { networkInterfaces } from "node:os";
import { roomNetworkConfig } from "./network-config";
import { startRoomServer } from "./room-server";

const localIPv4 = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter((address) => address.family === "IPv4" && !address.internal)
  .map((address) => address.address);
const network = roomNetworkConfig(process.env, localIPv4);
// Internet startup remains disabled until resource controls pass review.
if (network.internet) throw new Error("Internet readiness is not verified");
const { shutdown } = await startRoomServer(network);
console.log(
  "Private rooms ready on",
  network.bindAddress,
  "port",
  network.port,
);
process.once("SIGTERM", () => void shutdown());
process.once("SIGINT", () => void shutdown());
