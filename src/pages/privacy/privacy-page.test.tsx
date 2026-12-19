import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { PrivacyPage } from "./privacy-page";

// The ad and analytics code is kept for when it is switched back on; these tests run it switched on.
const thirdParty = vi.hoisted(() => ({ enabled: true }));
vi.mock("../../shared/third-party", () => ({ get adsAndAnalyticsEnabled() { return thirdParty.enabled; } }));

describe("privacy page", () => {
    beforeEach(() => {
        document.body.innerHTML = '<div id="root" data-locale="en"></div>';
        window.SteamEngineAds = undefined;
    });
    afterEach(cleanup);

    it("describes local and remote processing without claiming everything stays in the browser", () => {
        render(<PrivacyPage />);

        expect(screen.getByRole("heading", { name: "Privacy" })).toBeInTheDocument();
        expect(screen.getByText(/send the values needed for a calculation/)).toBeInTheDocument();
        expect(screen.getByText(/Google Analytics/)).toBeInTheDocument();
        expect(screen.getByRole("link", { name: "Privacy" })).toHaveAttribute("href", "/privacy");
    });

    it("opens the provider's privacy choices when its runtime is available", async () => {
        const showPrivacyOptions = vi.fn().mockResolvedValue(undefined);
        window.SteamEngineAds = { showPrivacyOptions };
        render(<PrivacyPage />);

        fireEvent.click(screen.getByRole("button", { name: "Privacy and cookie settings" }));

        await waitFor(() => expect(showPrivacyOptions).toHaveBeenCalledOnce());
    });

    it("describes no analytics, advertising or consent choices while they are switched off", () => {
        thirdParty.enabled = false;
        try {
            render(<PrivacyPage />);

            expect(screen.getByText(/currently shows no advertising and uses no analytics/)).toBeInTheDocument();
            expect(screen.queryByText(/Google Analytics/)).not.toBeInTheDocument();
            expect(screen.queryByRole("heading", { name: "Advertising and consent" })).not.toBeInTheDocument();
            expect(screen.queryByRole("button", { name: "Privacy and cookie settings" })).not.toBeInTheDocument();
            expect(screen.queryByText(/your consent/)).not.toBeInTheDocument();
        } finally {
            thirdParty.enabled = true;
        }
    });
});
