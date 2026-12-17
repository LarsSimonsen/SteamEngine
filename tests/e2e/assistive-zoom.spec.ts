import { expect, test, type Page } from "@playwright/test";
import {
    apiRoutes,
    calculatorRoutes,
    listingRoutes,
    localizedRoute,
    structureRoutes,
} from "./assistive-pages";
import { preparePage } from "./page-setup";

/**
 * Zoom, reflow and text spacing (#48, phase 2; WCAG 1.4.4, 1.4.10, 1.4.12). Browser zoom shrinks the viewport in
 * CSS pixels, so a 1280 px wide window at 200 % and 400 % zoom lays the page out as a 640 px and a 320 px wide
 * one. At those widths, and with the WCAG text-spacing overrides, no content may need horizontal page scrolling,
 * run off the screen or be cut off by its container. Content in a container that scrolls on its own, such as a
 * wide table or graph, is allowed. Windows Magnifier only enlarges what the page shows at these sizes.
 */

const layouts = [
    { name: "at 400 % zoom (320 px)", width: 320, height: 800, spacing: false },
    { name: "at 200 % zoom (640 px)", width: 640, height: 900, spacing: false },
    { name: "with WCAG text spacing", width: 1280, height: 900, spacing: true },
] as const;

/** The overrides WCAG 1.4.12 lists, applied to every element as a user style sheet would. */
const textSpacing = `
    * {
        line-height: 1.5 !important;
        letter-spacing: 0.12em !important;
        word-spacing: 0.16em !important;
    }
    p { margin-bottom: 2em !important; }
`;

/** Lists content that runs off the screen or is cut off, and whether the page itself scrolls sideways. */
const layoutProblems = (page: Page): Promise<string[]> => page.evaluate(() => {
    const problems: string[] = [];
    const root = document.documentElement;
    if (root.scrollWidth > root.clientWidth + 1) {
        problems.push(`the page scrolls sideways: ${root.scrollWidth} px of content in ${root.clientWidth} px`);
    }
    const describe = (element: Element): string => {
        const text = (element.textContent ?? "").trim().replace(/\s+/g, " ").slice(0, 50)
            || element.getAttribute("aria-label") || "";
        return `${element.tagName.toLowerCase()}.${String(element.getAttribute("class") ?? "").split(" ")[0]}`
            + ` "${text}"`;
    };
    const style = (element: Element) => getComputedStyle(element);
    const clips = (value: string): boolean => value === "hidden" || value === "clip";
    const scrolls = (value: string): boolean => value === "auto" || value === "scroll";
    const hiddenFromView = (element: Element): boolean => {
        for (let current: Element | null = element; current; current = current.parentElement) {
            const computed = style(current);
            if (computed.display === "none" || computed.visibility === "hidden" || computed.opacity === "0") {
                return true;
            }
            // Visually hidden text for screen readers (.sr-only) is meant to be clipped.
            if (computed.clip !== "auto" && computed.position === "absolute") return true;
            if (current.getAttribute("aria-hidden") === "true" && current.matches("[inert], [hidden]")) return true;
        }
        return false;
    };
    const hasOwnText = (element: Element): boolean => [...element.childNodes]
        .some((node) => node.nodeType === Node.TEXT_NODE && /\S/.test(node.textContent ?? ""));
    const candidates = [...document.body.querySelectorAll("*")].filter((element) =>
        (hasOwnText(element) || element.matches("input, select, textarea, button, img, svg, canvas"))
        && !element.closest("svg *, dialog:not([open]), [hidden], template, noscript, script, style")
        // Chrome lays out a closed <details> element's content without showing it.
        && !(element.closest("details:not([open])") && !element.closest("summary")));
    const reported = new Set<Element>();
    for (const element of candidates) {
        const rect = element.getBoundingClientRect();
        if (rect.width <= 1 || rect.height <= 1 || hiddenFromView(element)) continue;
        let inScroller = false;
        let clippedBy: Element | undefined;
        for (let ancestor = element.parentElement; ancestor && ancestor !== document.body;
            ancestor = ancestor.parentElement) {
            const computed = style(ancestor);
            if (scrolls(computed.overflowX) && ancestor.scrollWidth > ancestor.clientWidth + 1) {
                inScroller = true;
                break;
            }
            if (clips(computed.overflowX) || clips(computed.overflowY)) {
                const box = ancestor.getBoundingClientRect();
                const outside = clips(computed.overflowX) && (rect.left < box.left - 1 || rect.right > box.right + 1)
                    || clips(computed.overflowY) && (rect.top < box.top - 1 || rect.bottom > box.bottom + 1);
                if (outside) {
                    clippedBy = ancestor;
                    break;
                }
            }
        }
        if (inScroller) continue;
        if (clippedBy && !reported.has(clippedBy)) {
            reported.add(clippedBy);
            problems.push(`${describe(element)} is cut off by ${describe(clippedBy).split(" ")[0]}`);
            continue;
        }
        if (clippedBy) continue;
        if (rect.left < -1 || rect.right > root.clientWidth + 1) {
            problems.push(`${describe(element)} runs off the screen (${Math.round(rect.left)}–`
                + `${Math.round(rect.right)} px of ${root.clientWidth} px)`);
            continue;
        }
        const own = style(element);
        if (hasOwnText(element) && element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1) {
            // A word too long for its box spills out, or is cut off when the box clips.
            problems.push(clips(own.overflowX) || own.textOverflow === "ellipsis"
                ? `${describe(element)} is cut off inside itself`
                : `${describe(element)} runs out of its box (${element.scrollWidth} px in ${element.clientWidth} px)`);
        }
        // Wrapped text, for example with wider text spacing, cut off at the bottom of a box that clips. A line
        // clamp (catalog card summaries) cuts text short on purpose, with an ellipsis, and is left out.
        if (hasOwnText(element) && clips(own.overflowY) && element.clientHeight > 0
            && own.getPropertyValue("-webkit-line-clamp") === "none"
            && element.scrollHeight > element.clientHeight + 1) {
            problems.push(`${describe(element)} is cut off at the bottom (${element.scrollHeight} px in `
                + `${element.clientHeight} px)`);
        }
    }
    return [...new Set(problems)].slice(0, 15);
});

const zoomRoutes = [
    ...[...structureRoutes, ...listingRoutes].map((family) => ({ family, route: family })),
    ...calculatorRoutes.map((family) => ({ family, route: localizedRoute("ar", family) })),
];

for (const { family, route } of zoomRoutes) {
    for (const layout of layouts) {
        test(`${route} reflows ${layout.name}`, async ({ page }, testInfo) => {
            await preparePage(page, testInfo, "dark", apiRoutes.has(family));
            await page.setViewportSize({ width: layout.width, height: layout.height });
            await page.goto(route, { waitUntil: "networkidle" });
            if (layout.spacing) await page.addStyleTag({ content: textSpacing });
            await page.waitForTimeout(300);
            expect(await layoutProblems(page), `Layout problems on ${route} ${layout.name}`).toEqual([]);
        });
    }
}
