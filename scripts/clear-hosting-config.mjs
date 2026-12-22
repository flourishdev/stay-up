import { rmSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root =
  process.argv[2] ?? resolve(dirname(fileURLToPath(import.meta.url)), "..");
rmSync(resolve(root, "firebase.internet.generated.json"), { force: true });
