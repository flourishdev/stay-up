import { configDefaults, defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    // Retired offline-only browser tests are retained for history, not execution.
    exclude: [
      ...configDefaults.exclude,
      "tests/browser/**",
      "tests/legacy-browser/**",
    ],
  },
});
