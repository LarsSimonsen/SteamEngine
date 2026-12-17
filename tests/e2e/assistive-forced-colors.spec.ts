import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { apiRoutes, calculatorRoutes } from "./assistive-pages";
import { preparePage, type Theme } from "./page-setup";

/**
 * Windows contrast themes (#48, phase 2; WCAG 1.4.1, 1.4.11, 2.4.7). In forced-colours mode the browser replaces
 * the page's colours with the user's few system colours and drops backgrounds and box shadows, so anything shown by
 * colour alone disappears. With Chrome's emulation of a dark and a light contrast theme, these checks require that
 * focus stays visible, selected toggle buttons and the current calculator tab look different from the others,
 * comparison differences stay marked, and graph curves stay visible and distinguishable. Axe runs in the same mode.
 */

const pages = [
    ...calculatorRoutes.map((route) => ({ route, family: route })),
    { route: "/catalog", family: "/catalog" },
    { route: "/catalog/material/kanthal-a1", family: "/catalog/material/kanthal-a1" },
    { route: "/compare/batteries?a=ampace-jp30p1-3000mah&b=ampace-jp40-4000mah", family: "/compare/batteries" },
    { route: "/compare/materials?a=kanthal-a1&b=kanthal-d", family: "/compare/materials" },
    { route: "/compare/mods?a=acesmok-ace50&b=ante-meridiem-axis", family: "/compare/mods" },
];
const comparisonFamilies = new Set(["/compare/batteries", "/compare/materials", "/compare/mods"]);

const wcagTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** What forced colours leave of an element's look, as one comparable string. */
const lookOf = (element: Element): string => {
    const style = getComputedStyle(element);
    // A transparent background shows the one behind it, so compare the colour seen, not the one set; a
    // translucent one is compared by its colour alone.
    let background = style.backgroundColor;
    for (let current = element.parentElement; current && /rgba\(.*, 0\)$|transparent/.test(background);
        current = current.parentElement) {
        background = getComputedStyle(current).backgroundColor;
    }
    const [red = 0, green = 0, blue = 0] = (background.match(/[\d.]+/g) ?? []).map(Number);
    return [
        style.color, `rgb(${red}, ${green}, ${blue})`, style.fontWeight, style.textDecorationLine,
        ...["Top", "Right", "Bottom", "Left"].map((side) => {
            const key = (property: string) => style.getPropertyValue(`border-${side.toLowerCase()}-${property}`);
            return key("style") === "none" ? "none" : `${key("width")} ${key("style")} ${key("color")}`;
        }),
        style.outlineStyle === "none" ? "none" : `${style.outlineWidth} ${style.outlineStyle} ${style.outlineColor}`,
    ].join(" | ");
};

/**
 * Lists marks that forced colours erase: toggle buttons whose pressed state, the current calculator tab and
 * comparison rows whose difference no longer show, and graph curves that vanish into the background or look the
 * same as another curve in the same graph.
 */
const forcedColourProblems = (page: Page): Promise<string[]> => page.evaluate((lookSource) => {
    const look = new Function(`return ${lookSource}`)() as (element: Element) => string;
    const problems: string[] = [];
    const name = (element: Element): string => (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 40)
        || element.getAttribute("aria-label") || element.tagName.toLowerCase();
    const visible = (element: Element): boolean => {
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && rect.height > 0 && getComputedStyle(element).visibility !== "hidden";
    };

    // A pressed toggle button against an unpressed one in the same group.
    // Switches name their state in their label ("Shown"/"Hidden") and legend toggles strike an inactive item
    // through, so they are left out, as in the shared forced-colours rule for pressed buttons.
    const ownState = ".encyclopedia-visibility-toggle, .catalog-manager__visibility-toggle, "
        + ".power-curve-graph__legend-toggle";
    for (const pressed of document.querySelectorAll(`[aria-pressed=true]:not(${ownState})`)) {
        if (!visible(pressed)) continue;
        // The nearest unpressed button: a sibling first, then one in the next enclosing container or two.
        let other: Element | undefined;
        for (let group = pressed.parentElement, depth = 0; group && depth < 3 && !other;
            group = group.parentElement, depth++) {
            other = [...group.querySelectorAll(`[aria-pressed=false]:not(${ownState})`)].find(visible);
        }
        if (other && look(pressed) === look(other)) {
            problems.push(`pressed "${name(pressed)}" looks the same as unpressed "${name(other)}"`);
        }
    }

    // The current calculator tab against the others.
    const current = document.querySelector(".site-nav__calculator-link[aria-current=page]");
    const tab = document.querySelector(".site-nav__calculator-link:not([aria-current])");
    if (current && tab && look(current) === look(tab)) {
        problems.push(`the current calculator tab "${name(current)}" looks the same as "${name(tab)}"`);
    }

    // A comparison row marked as different against one that is not, by the row or by its first cell.
    const different = document.querySelector("tbody tr.is-different:has(> th)");
    const same = different?.closest("table")?.querySelector("tbody tr:not(.is-different):has(> th)");
    if (different && !same) problems.push("a comparison shows only differing rows, so none can be compared");
    if (different && same && look(different) === look(same)
        && look(different.children[0]) === look(same.children[0])) {
        problems.push(`a comparison difference ("${name(different.children[0])}") is not marked`);
    }

    // Graph curves: visible against the background, and distinct from the other curves in the same graph.
    const channels = (colour: string): number[] => (colour.match(/[\d.]+/g) ?? []).map(Number);
    const luminance = (colour: string): number => {
        const [r, g, b] = channels(colour).map((value) => {
            const channel = value / 255;
            return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
        });
        return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const background = luminance(getComputedStyle(document.body).backgroundColor);
    for (const graph of document.querySelectorAll("main svg")) {
        const curves = [...graph.querySelectorAll(".se-svg-graph__curve")].filter(visible);
        const seen = new Map<string, Element>();
        for (const curve of curves) {
            const style = getComputedStyle(curve);
            const [, , , alpha = 1] = channels(style.stroke);
            const stroke = luminance(style.stroke);
            const contrast = (Math.max(stroke, background) + 0.05) / (Math.min(stroke, background) + 0.05);
            if (style.stroke === "none" || alpha < 1 || contrast < 3) {
                problems.push(`graph curve ${curve.getAttribute("class")} has too little contrast `
                    + `(${style.stroke}, ${contrast.toFixed(1)}:1)`);
            }
            const key = `${style.stroke} ${style.strokeDasharray} ${style.strokeWidth}`;
            const twin = seen.get(key);
            if (twin) {
                problems.push(`graph curves ${twin.getAttribute("class")} and ${curve.getAttribute("class")} `
                    + "look the same");
            }
            seen.set(key, curve);
        }
    }
    return problems;
}, lookOf.toString());

/** Tab stops, up to the footer, whose focus indicator forced colours erase (a box shadow is dropped). */
const focusProblems = async (page: Page): Promise<string[]> => {
    const problems: string[] = [];
    for (let index = 0; index < 400; index++) {
        await page.keyboard.press("Tab");
        const stop = await page.evaluate(() => {
            const element = document.activeElement;
            if (!element || element === document.body) return { done: true, problem: undefined };
            const done = element.closest("footer, [role=contentinfo]") !== null;
            const marked = (candidate: Element | null): boolean => {
                if (!candidate) return false;
                const style = getComputedStyle(candidate);
                return style.outlineStyle !== "none" && Number.parseFloat(style.outlineWidth) >= 1;
            };
            const label = element instanceof HTMLInputElement ? element.labels?.[0] ?? null : null;
            const ok = marked(element) || marked(label) || marked(element.parentElement);
            const text = (element.textContent ?? "").trim().slice(0, 30) || element.getAttribute("aria-label")
                || element.id || element.tagName.toLowerCase();
            return { done, problem: ok ? undefined : `no focus outline on ${element.tagName.toLowerCase()} "${text}"` };
        });
        if (stop.problem) problems.push(stop.problem);
        if (stop.done) break;
    }
    return [...new Set(problems)];
};

for (const theme of ["dark", "light"] as const satisfies readonly Theme[]) {
    for (const { route, family } of pages) {
        test(`${route} keeps its marks in a ${theme} contrast theme`, async ({ page }, testInfo) => {
            await preparePage(page, testInfo, theme, apiRoutes.has(family));
            await page.setViewportSize({ width: 1280, height: 900 });
            await page.emulateMedia({ forcedColors: "active", colorScheme: theme });
            await page.goto(route, { waitUntil: "networkidle" });
            if (comparisonFamilies.has(family)) {
                await expect(page.locator("tr.is-different").first(), `${route} shows no differences`)
                    .toBeAttached();
            }
            expect(await forcedColourProblems(page), `Marks lost on ${route}`).toEqual([]);
            expect(await focusProblems(page), `Focus not visible on ${route}`).toEqual([]);

            const results = await new AxeBuilder({ page }).withTags(wcagTags).analyze();
            expect(results.violations.flatMap((violation) => violation.nodes.map((node) =>
                `${violation.id}: ${node.target.flat().join(" ")}`)), `Axe violations on ${route}`).toEqual([]);
        });
    }
}
