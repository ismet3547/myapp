import { defineConfig, devices } from "@playwright/test";
import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

if (existsSync(".env.local")) loadEnvFile(".env.local");
const baseURL=process.env.APP_URL || "http://127.0.0.1:3000";
if (!["localhost","127.0.0.1"].includes(new URL(baseURL).hostname)) throw new Error("Browser tests require a local app.");
const executablePath=process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE;
export default defineConfig({
  testDir:"tests/e2e",
  timeout:100_000,
  expect:{timeout:15_000},
  workers:1,
  use:{baseURL,timezoneId:"UTC",trace:"retain-on-failure",screenshot:"only-on-failure",launchOptions:{...(executablePath?{executablePath}:{})}},
  webServer:{command: process.env.E2E_PRODUCTION==="1"?"npm run start":"npm run dev",url:baseURL,timeout:120_000,reuseExistingServer:!process.env.CI},
  projects:[{name:"desktop",use:{...devices["Desktop Chrome"]}},{name:"mobile",use:{...devices["iPhone 15"],defaultBrowserType:"chromium"}}],
});
