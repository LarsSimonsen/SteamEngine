import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { axeViolations } from "../../shared/test-axe";
import { AccessibilityPage, accessibilityIssueHref } from "./accessibility-page";

describe("accessibility statement", () => {
    beforeEach(() => {
        document.body.innerHTML = '<div id="root" data-locale="en"></div>';
    });
    afterEach(cleanup);

    it("states the target, the conformance status and the known limitations", () => {
        render(<AccessibilityPage />);

        expect(screen.getByRole("heading", { level: 1, name: "Accessibility" })).toBeInTheDocument();
        expect(screen.getByText(/partially conforms to/)).toHaveTextContent("WCAG 2.2 level AA");
        const limitations = screen.getByRole("region", { name: "Known limitations" });
        expect(limitations.querySelectorAll("li").length).toBeGreaterThan(0);
        expect(screen.getByRole("link", { name: "Known limitations" })).toHaveAttribute("href",
            "#accessibility-limitations");
    });

    it("offers a GitHub issue form and an email that is assembled only when it is used", () => {
        render(<AccessibilityPage />);

        expect(screen.getByRole("link", { name: "report it on GitHub" })).toHaveAttribute("href",
            accessibilityIssueHref);
        expect(accessibilityIssueHref).toContain("template=accessibility-problem.yml");
        const email = screen.getByRole("link", { name: "email the site operator" });
        expect(email).toHaveAttribute("href", "#accessibility-feedback");
        fireEvent.focus(email);
        expect(email.getAttribute("href")).toMatch(/^mailto:[^?]+@[^?]+\?subject=Steam\+Engine\+accessibility/);
    });

    it("has no axe violations", async () => {
        const { container } = render(<AccessibilityPage />);

        expect(await axeViolations(container)).toEqual([]);
    });
});
