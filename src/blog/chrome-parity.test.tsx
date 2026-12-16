import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { SiteLayout } from "../shared/ui/site-layout";
import { renderShell } from "./generator";

// The blog generator writes its own copy of the site header and footer, so a
// change to the React chrome must be mirrored there by hand. This compares the
// two so a missed copy fails here instead of shipping a mismatched blog.
const chromeClassPattern = /^(app-shell|skip-link|site-|brand|theme-toggle)/;

// The blog is English-only, so it has no language switcher; the cache button
// is a localhost-only maintainer tool.
const ignoredSubtrees = ".language-switcher, .site-footer__cache-button";

const chromeStructure = (root: Element): string[] => [root, ...root.querySelectorAll("*")]
    .filter((element) => element.closest(ignoredSubtrees) === null)
    .map((element) => [...element.classList].filter((name) => chromeClassPattern.test(name)))
    .filter((classes) => classes.length > 0)
    .map((classes) => classes.sort().join("."));

const linkLabels = (root: Element, selector: string): string[] =>
    [...root.querySelectorAll(selector)].map((link) => link.textContent?.trim() ?? "");

describe("blog chrome parity", () => {
    beforeEach(() => {
        localStorage.clear();
        document.body.innerHTML = '<div id="root" data-locale="en"></div>';
        window.history.replaceState({}, "", "/");
    });
    afterEach(cleanup);

    it("matches the React site header and footer", () => {
        const { container } = render(
            <SiteLayout basePath="./" rootHref=".">
                <main>Content</main>
            </SiteLayout>,
        );
        const reactShell = container.querySelector(".app-shell");
        const blogShell = new DOMParser()
            .parseFromString(renderShell("Blog", "Description", "/blog", "<p>Content</p>"), "text/html")
            .querySelector(".app-shell");
        expect(reactShell).not.toBeNull();
        expect(blogShell).not.toBeNull();
        if (reactShell === null || blogShell === null) return;

        expect(chromeStructure(blogShell)).toEqual(chromeStructure(reactShell));
        for (const selector of [".site-nav__global > a", ".site-nav__calculator-link", ".site-footer a"]) {
            expect(linkLabels(blogShell, selector)).toEqual(linkLabels(reactShell, selector));
        }
    });
});
