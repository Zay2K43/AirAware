import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "tests/browser",
  forbidOnly: !!process.env.CI,
  use: { baseURL: "http://127.0.0.1:4173" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // The main flow also runs in the engine behind Safari.
    { name: "iphone", testMatch: /(answer|choices|remember|language)\.spec\.ts/, use: { ...devices["iPhone 13"] } },
  ],
  webServer: {
    command: "tsx scripts/serve.ts",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: false,
  },
});
