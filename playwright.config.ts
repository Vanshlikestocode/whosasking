import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e", timeout: 60000, workers: 1, reporter: "line",
  use: { baseURL: "http://127.0.0.1:4291", launchOptions: { args: ["--use-angle=metal", "--enable-gpu"] } },
  webServer: { command: "node e2e/serve.ts", url: "http://127.0.0.1:4291/", reuseExistingServer: false },
});
