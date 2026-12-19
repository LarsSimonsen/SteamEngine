import { devices, defineConfig } from "@playwright/test";
import { screenReaderConfig } from "@guidepup/playwright";

const internalPort = process.env.PLAYWRIGHT_PORT ?? "4229";
const internalBaseUrl = `http://127.0.0.1:${internalPort}`;

// NVDA speech checks (#48, phase 3). NVDA is a single desktop instance and cannot read a headless browser, so the
// tests run one at a time in a visible window. They need a signed-in Windows desktop and take it over while they run.
export default defineConfig({
    ...screenReaderConfig,
    testDir: "./tests/nvda",
    reporter: "list",
    reportSlowTests: null,
    timeout: 5 * 60 * 1000,
    projects: [
        {
            name: "chromium",
            use: { ...devices["Desktop Chrome"], headless: false },
        },
    ],
    use: {
        ...screenReaderConfig.use,
        baseURL: process.env.PLAYWRIGHT_BASE_URL ?? internalBaseUrl,
    },
});
