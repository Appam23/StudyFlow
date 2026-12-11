import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.mjs",
  reporter: "list",
  use: {
    browserName: "chromium",
    headless: true,
  },
});
