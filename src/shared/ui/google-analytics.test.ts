import { describe, expect, it, vi } from "vitest";
import { googleAnalyticsHeadMarkup, googleAnalyticsMeasurementId } from "./google-analytics";

// The ad and analytics code is kept for when it is switched back on; these tests run it switched on.
const thirdParty = vi.hoisted(() => ({ enabled: true }));
vi.mock("../third-party", () => ({ get adsAndAnalyticsEnabled() { return thirdParty.enabled; } }));

describe("Google Analytics configuration", () => {
    it("uses the current GA4 property in the generated page head", () => {
        const markup = googleAnalyticsHeadMarkup();

        expect(googleAnalyticsMeasurementId).toBe("G-XWQ8E2PCST");
        expect(markup).toContain(`googletagmanager.com/gtag/js?id=${googleAnalyticsMeasurementId}`);
        expect(markup).toContain(`gtag('config', '${googleAnalyticsMeasurementId}')`);
        expect(markup).not.toContain("UA-49119964-1");
    });

    it("adds nothing to the page head while ads and analytics are switched off", () => {
        thirdParty.enabled = false;
        try {
            expect(googleAnalyticsHeadMarkup()).toBe("");
        } finally {
            thirdParty.enabled = true;
        }
    });
});
