import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  webServer: {
    command: "../duoplay",
    url: "http://localhost:8112",
    env: { PORT: "8112", DUOPLAY_DATA: "./test-results/server-data" },
    reuseExistingServer: false,
  },
  timeout: 180000,
  use: {
    baseURL: "http://localhost:8112",
    viewport: { width: 390, height: 844 },
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH,
      args: [
        "--no-sandbox",
        "--use-fake-ui-for-media-stream",
        "--use-fake-device-for-media-stream",
        "--enable-unsafe-swiftshader",
      ],
    },
  },
});
