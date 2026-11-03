// Browser tests (npm run test:e2e). They create and delete users and data, so
// they must only ever run against the separate test database. Everything in
// this first section exists to make running them against live impossible.
import { existsSync, readFileSync } from "node:fs";
import { parseEnv } from "node:util";
import { defineConfig, devices } from "@playwright/test";

const LIVE_PROJECT_REF = "ylzusggwdoupdytszwha";
const ENV_FILE = ".env.test.local";
const PORT = 3100;
const BASE_URL = `http://localhost:${PORT}`;

if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const required = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SECRET_KEY",
] as const;
const missing = required.filter((name) => !process.env[name]);
if (missing.length > 0) {
  throw new Error(
    `Browser tests need their own database. Copy .env.test.example to ${ENV_FILE} and fill in: ${missing.join(", ")}`,
  );
}

const testUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const appUrl = existsSync(".env.local")
  ? parseEnv(readFileSync(".env.local", "utf8")).NEXT_PUBLIC_SUPABASE_URL
  : undefined;
if (testUrl.includes(LIVE_PROJECT_REF) || testUrl === appUrl) {
  throw new Error(
    `Refusing to run: ${ENV_FILE} points at the live database. Use a separate Supabase project.`,
  );
}

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  // The tests share one database, so one at a time.
  workers: 1,
  fullyParallel: false,
  // A dropped connection to Supabase can fail a run. A test that passes on its
  // second try is reported as "flaky", not hidden.
  retries: 1,
  // The dev server compiles each page the first time it's opened.
  timeout: 180_000,
  expect: { timeout: 30_000 },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: BASE_URL,
    // Your installed Chrome, so there's no browser to download.
    channel: "chrome",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chrome", use: { ...devices["Desktop Chrome"], channel: "chrome" } }],
  webServer: {
    command: `npx next dev -p ${PORT}`,
    url: BASE_URL,
    // Never reuse a running server: it would be connected to the live database.
    reuseExistingServer: false,
    timeout: 180_000,
    env: {
      NEXT_PUBLIC_SUPABASE_URL: testUrl,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      SUPABASE_SECRET_KEY: process.env.SUPABASE_SECRET_KEY!,
      // Demo links on the admin page must point here, not at the live site.
      NEXT_PUBLIC_SITE_URL: BASE_URL,
      // Its own build folder, so nothing is shared with your normal dev server.
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});
