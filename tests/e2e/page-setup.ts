import type { Page, TestInfo } from "@playwright/test";
import { routeToLiveApi } from "./live-api";

export type Theme = "dark" | "light";

const themeStorageKey = "steamengine.theme.v1";

/**
 * Prepares a page for an accessibility check: sets the theme, aborts third-party requests such as ads and
 * analytics (they are not ours to fix), and either forwards calculation requests to the live API or blocks them.
 * Returns the calculation API requests a page without the API attempted; they are blocked.
 */
export const preparePage = async (page: Page, testInfo: TestInfo, theme: Theme, usesApi: boolean):
    Promise<string[]> => {
    const origin = new URL(String(testInfo.project.use.baseURL)).origin;
    const apiRequests: string[] = [];
    await page.addInitScript(([key, value]) => {
        localStorage.setItem(key, JSON.stringify({ version: 1, theme: value }));
    }, [themeStorageKey, theme] as const);
    await page.route((url) => url.origin !== origin, (route) => route.abort());
    if (usesApi) {
        await routeToLiveApi(page);
    } else {
        await page.route("**/api/**", (route) => {
            apiRequests.push(route.request().url());
            return route.abort();
        });
    }
    return apiRequests;
};
