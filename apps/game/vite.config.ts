import { readFileSync, rmSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, loadEnv } from "vite";
import {
  hostingContentSecurityPolicy,
  internetEndpoint,
} from "./src/internet-config.ts";

export function hostingBuildConfig(
  root: string,
  mode: string,
  env: Record<string, string>,
) {
  rmSync(resolve(root, "firebase.internet.generated.json"), { force: true });
  if (mode !== "internet-playtest") return {};

  const endpoint = internetEndpoint(
    env.VITE_ROOM_SERVER_URL ?? "",
    env.VITE_ROOM_SERVER_HOST ?? "",
  );
  return {
    define: { __INTERNET_ROOM_ENDPOINT__: JSON.stringify(endpoint) },
    build: { sourcemap: false },
    plugins: [
      {
        name: "internet-hosting-config",
        writeBundle() {
          const config = JSON.parse(
            readFileSync(resolve(root, "firebase.json"), "utf8"),
          );
          const policy = config.hosting.headers[0].headers.find(
            (header: { key: string }) =>
              header.key === "Content-Security-Policy",
          );
          if (!policy) throw new Error("Missing Firebase CSP header.");
          policy.value = hostingContentSecurityPolicy(endpoint);
          writeFileSync(
            resolve(root, "firebase.internet.generated.json"),
            `${JSON.stringify(config, null, 2)}\n`,
          );
        },
      },
    ],
  };
}

export default defineConfig(({ mode }) => {
  const root = resolve(import.meta.dirname, "../..");
  return hostingBuildConfig(root, mode, loadEnv(mode, process.cwd(), ""));
});
