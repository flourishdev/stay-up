import { defineConfig } from "@playwright/test";

const devUrl = "http://127.0.0.1:4173";
const previewUrl = "http://127.0.0.1:4174";
const previewCommand =
  "npm run preview --workspace @stay-up/game -- --host 127.0.0.1 --port 4174 --strictPort";

export default defineConfig({
  testDir: "./tests/browser",
  // Browser tests share one server and its process-wide admission budget.
  workers: 1,
  use: { browserName: "chromium" },
  projects: [
    { name: "development", use: { baseURL: devUrl } },
    { name: "production-preview", use: { baseURL: previewUrl } },
  ],
  webServer: [
    {
      command: "npm run rooms",
      url: "http://127.0.0.1:2567/health",
      reuseExistingServer: !process.env.CI,
    },
    {
      command:
        "npm run dev --workspace @stay-up/game -- --host 127.0.0.1 --port 4173 --strictPort",
      url: devUrl,
    },
    {
      command:
        process.env.PLAYWRIGHT_USE_EXISTING_BUILD === "1"
          ? previewCommand
          : `npm run build --workspace @stay-up/game && ${previewCommand}`,
      url: previewUrl,
    },
  ],
});
