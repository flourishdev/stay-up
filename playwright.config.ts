import { defineConfig } from "@playwright/test";

const devUrl = "http://127.0.0.1:4173";
const previewUrl = "http://127.0.0.1:4174";

export default defineConfig({
  testDir: "./tests/browser",
  use: { browserName: "chromium" },
  projects: [
    { name: "development", use: { baseURL: devUrl } },
    { name: "production-preview", use: { baseURL: previewUrl } },
  ],
  webServer: [
    {
      command:
        "npm run dev --workspace @stay-up/game -- --host 127.0.0.1 --port 4173 --strictPort",
      url: devUrl,
    },
    {
      command:
        "npm run build --workspace @stay-up/game && npm run preview --workspace @stay-up/game -- --host 127.0.0.1 --port 4174 --strictPort",
      url: previewUrl,
    },
  ],
});
