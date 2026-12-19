import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { legacyPageWithoutThirdParty } from "./legacy-third-party";

const legacyRoot = path.resolve("legacy-ad-site");
const legacyPages = fs.readdirSync(legacyRoot).filter((name) => name.endsWith(".html"))
    .map((name) => ({ name, html: fs.readFileSync(path.join(legacyRoot, name), "utf8") }));

describe("archived pages without ads and analytics", () => {
    it("removes the AdSense tag, the ad slot, the ad runtime and analytics from every archived page", () => {
        expect(legacyPages.some(({ html }) => html.includes("data-ad-placement"))).toBe(true);
        for (const { name, html } of legacyPages) {
            const stripped = legacyPageWithoutThirdParty(html, false);

            expect(stripped, name).not.toMatch(/googlesyndication|data-ad-placement|advertising\/runtime|analytics\.js/);
            expect(stripped.split("</html>").length, name).toBe(html.split("</html>").length);
            expect(stripped.length, name).toBeGreaterThan(html.length * 0.8);
        }
    });

    it("leaves archived pages as they are while ads and analytics are switched on", () => {
        for (const { name, html } of legacyPages) expect(legacyPageWithoutThirdParty(html, true), name).toBe(html);
    });
});
