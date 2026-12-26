import { defineConfig } from "@playwright/test";

// tests/kit-config.spec.ts needs no browser and no site. A broken SvelteKit
// config also stops the dev server playwright.config.ts starts, and then the
// run ends as "Timed out waiting from config.webServer" with no test named.
// `pnpm test:smoke` runs the spec here first, so its own message is what you
// read (#84).
export default defineConfig({
  testDir: "./tests",
  testMatch: "kit-config.spec.ts",
  outputDir: "test-results/no-server",
  forbidOnly: !!process.env.CI,
  reporter: "list",
});
