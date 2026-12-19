import { expect, test } from "@playwright/test";
import { routeToLiveApi } from "./live-api";

test.beforeEach(async ({ page }) => {
    await routeToLiveApi(page);
});

const previewRoutes = [
    "/",
    "/about",
    "/batt",
    "/coil",
    "/converter",
    "/juice",
    "/modrange",
    "/ohm",
    "/tcr",
    "/wirewiz",
];

test("all Phase 0 preview routes render a page heading", async ({ page }) => {
    for (const route of previewRoutes) {
        await page.goto(route);
        await expect(page.locator("h1, h2").first()).toBeVisible();
        await expect(page.locator("body")).toHaveCSS("background-color", "rgb(34, 34, 34)");
    }
});
