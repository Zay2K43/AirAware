import { defineConfig } from "vitest/config";

export default defineConfig({
  // Browser tests live in tests/browser and are run by Playwright instead.
  test: { include: ["{src,shared,collector,research,scripts}/**/*.test.ts"] },
});
