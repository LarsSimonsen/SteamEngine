import { expect, test, type Page } from "@playwright/test";
import {
    apiRoutes,
    behaviourLocales,
    calculatorRoutes,
    englishOnlyRoutes,
    listingRoutes,
    localizedRoute,
    routeKey,
    structureRoutes,
} from "./assistive-pages";
import { preparePage } from "./page-setup";

/**
 * Assistive-technology checks that a browser test can make (#48, phase 1): the accessibility tree a screen
 * reader's headings, landmarks and form-field lists are built from, and using each calculator with the keyboard
 * only. They run locally before each deployment, with the axe sweep.
 */

/** Roles a screen reader lists or lands on; everything else (text, tables' cells, options, URLs) is left out. */
const keptRoles = new Set([
    "banner", "navigation", "main", "contentinfo", "complementary", "region", "form", "search",
    "dialog", "alertdialog", "group", "radiogroup", "tablist", "tab", "tabpanel", "table",
    "heading", "textbox", "searchbox", "spinbutton", "combobox", "listbox", "checkbox", "radio", "switch",
    "slider", "button", "status", "alert",
]);
const landmarkRoles = new Set([
    "banner", "navigation", "main", "contentinfo", "complementary", "region", "form", "search",
]);
const navigationRoles = new Set(["banner", "navigation", "contentinfo"]);

type Node = { readonly role: string; readonly name: string; readonly line: string; readonly ancestors: string[] };

/** Parses Playwright's ARIA snapshot YAML into role lines with their ancestor roles. */
const parseTree = (snapshot: string): Node[] => {
    const nodes: Node[] = [];
    const stack: { indent: number; role: string }[] = [];
    for (const raw of snapshot.split("\n")) {
        const match = /^(\s*)- '?([a-z]+)(?: "((?:[^"\\]|\\.)*)")?(.*)$/.exec(raw);
        if (!match || match[2] === "text") continue;
        const indent = match[1].length;
        while (stack.length > 0 && stack[stack.length - 1].indent >= indent) stack.pop();
        nodes.push({
            role: match[2],
            name: match[3] ?? "",
            line: raw.trim().replace(/^- /, ""),
            ancestors: stack.map((entry) => entry.role),
        });
        stack.push({ indent, role: match[2] });
    }
    return nodes;
};

/** The outline a screen reader user navigates by, indented by the kept ancestors only. */
const outline = (nodes: readonly Node[]): string => nodes
    .filter((node) => keptRoles.has(node.role) || (node.role === "link"
        && (node.ancestors.length === 0 || node.ancestors.some((role) => navigationRoles.has(role)))))
    .map((node) => {
        const depth = node.ancestors.filter((role) => keptRoles.has(role)).length;
        // Drop a trailing ":" that only introduces children, and the inline text of a collapsed node.
        const line = node.line.replace(/:$/, "").replace(/^(link "(?:[^"\\]|\\.)*"):.*$/, "$1");
        return `${"  ".repeat(depth)}- ${line}`;
    })
    .join("\n");

const structureProblems = (nodes: readonly Node[]): string[] => {
    const problems: string[] = [];
    const headings = nodes.filter((node) => node.role === "heading" && !node.ancestors.includes("dialog"))
        .map((node) => ({ name: node.name, level: Number(/\[level=(\d)\]/.exec(node.line)?.[1] ?? 0) }));
    const topLevel = headings.filter((heading) => heading.level === 1);
    if (topLevel.length !== 1) problems.push(`expected one h1, found ${topLevel.length}`);
    headings.forEach((heading, index) => {
        const previous = headings[index - 1];
        if (previous && heading.level > previous.level + 1) {
            problems.push(
                `heading "${heading.name}" (h${heading.level}) follows "${previous.name}" (h${previous.level})`,
            );
        }
    });
    const landmarks = nodes.filter((node) => landmarkRoles.has(node.role));
    for (const role of ["banner", "main", "contentinfo"]) {
        const count = landmarks.filter((node) => node.role === role && node.ancestors.length === 0).length;
        if (count !== 1) problems.push(`expected one top-level ${role}, found ${count}`);
    }
    for (const role of landmarkRoles) {
        const same = landmarks.filter((node) => node.role === role);
        if (same.length < 2) continue;
        const names = same.map((node) => node.name);
        if (names.some((name) => name === "")) problems.push(`${same.length} ${role} landmarks, not all named`);
        const duplicates = [...new Set(names.filter((name, index) => name && names.indexOf(name) !== index))];
        for (const name of duplicates) problems.push(`${role} "${name}" appears more than once`);
    }
    return problems;
};

const openPage = async (page: Page, testInfo: Parameters<typeof preparePage>[1], route: string, family: string):
    Promise<void> => {
    await preparePage(page, testInfo, "dark", apiRoutes.has(family));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route, { waitUntil: "networkidle" });
};

for (const locale of behaviourLocales) {
    for (const family of [...structureRoutes, ...listingRoutes]) {
        if (locale !== "en" && englishOnlyRoutes.has(family)) continue;
        const route = localizedRoute(locale, family);
        const key = routeKey(locale, family);
        const snapshot = locale === "en" && (structureRoutes as readonly string[]).includes(family)
            || locale === "ar" && (calculatorRoutes as readonly string[]).includes(family);
        test(`${route} has a sound heading and landmark structure${snapshot ? " and outline" : ""}`,
            async ({ page }, testInfo) => {
                await openPage(page, testInfo, route, family);
                const nodes = parseTree(await page.locator("body").ariaSnapshot());
                expect(structureProblems(nodes), `Structure problems on ${route}`).toEqual([]);
                if (snapshot) expect(`${outline(nodes)}\n`).toMatchSnapshot(`${key}.txt`);
            });
    }
}

type FocusStop = {
    readonly label: string;
    readonly container: string;
    readonly top: number;
    readonly left: number;
    readonly right: number;
    readonly visible: boolean;
    readonly onScreen: boolean;
    readonly inFooter: boolean;
    readonly isBody: boolean;
    readonly editable: boolean;
    readonly inMain: boolean;
};

/** Describes the focused element; an input hidden by .sr-only is judged by its label, which shows the focus. */
const focusStop = (page: Page): Promise<FocusStop> => page.evaluate(() => {
    const element = document.activeElement as HTMLElement | null;
    if (!element || element === document.body) {
        return { label: "body", container: "", top: 0, left: 0, right: 0, visible: true, onScreen: true,
            inFooter: false, isBody: true, editable: false, inMain: false };
    }
    const hasIndicator = (target: Element | null): boolean => {
        if (!target) return false;
        const style = getComputedStyle(target);
        return (style.outlineStyle !== "none" && parseFloat(style.outlineWidth) > 0) || style.boxShadow !== "none";
    };
    const shown = element.getBoundingClientRect().width > 2 ? element : element.closest("label") ?? element;
    const rect = shown.getBoundingClientRect();
    const container = element.closest("dialog, header, nav, footer, aside, fieldset, section, form, [role=region]");
    const name = element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 40) ?? "";
    const type = element instanceof HTMLInputElement ? element.type : "";
    return {
        label: `${element.tagName.toLowerCase()}${type ? `[${type}]` : ""} "${name}"`,
        container: container ? `${container.tagName}#${container.id}.${container.className}` : "",
        // Page coordinates, so scrolling between two stops does not change their order.
        top: rect.top + scrollY,
        left: rect.left + scrollX,
        right: rect.right + scrollX,
        visible: hasIndicator(element) || hasIndicator(element.closest("label")) || hasIndicator(element.parentElement),
        onScreen: rect.bottom > 0 && rect.top < innerHeight && rect.right > 0 && rect.left < innerWidth,
        inFooter: element.closest("footer") !== null,
        isBody: false,
        editable: element instanceof HTMLInputElement && ["text", "number", "search", ""].includes(element.type)
            && !element.readOnly && !element.disabled,
        inMain: element.closest("main") !== null,
    };
});

/** Tabs through the page from the top until focus reaches the footer or wraps. */
const tabWalk = async (page: Page, maximum = 400): Promise<FocusStop[]> => {
    const stops: FocusStop[] = [];
    for (let index = 0; index < maximum; index++) {
        await page.keyboard.press("Tab");
        const stop = await focusStop(page);
        if (stop.isBody || stop.inFooter) break;
        stops.push(stop);
    }
    return stops;
};

const focusProblems = (stops: readonly FocusStop[], rtl: boolean): string[] => {
    const problems: string[] = [];
    stops.forEach((stop, index) => {
        if (!stop.visible) problems.push(`no visible focus indicator on ${stop.label}`);
        if (!stop.onScreen) problems.push(`${stop.label} is focused off screen`);
        const previous = stops[index - 1];
        if (!previous || previous.container !== stop.container) return;
        // Within one panel, focus may move down, along a row, or up into the next column. Moving up without moving
        // forward in the reading direction means the Tab order and the visual order disagree.
        const up = stop.top < previous.top - 8;
        const forward = rtl ? stop.right < previous.right - 8 : stop.left > previous.left + 8;
        if (up && !forward) problems.push(`focus moves back from ${previous.label} to ${stop.label}`);
    });
    return problems;
};

for (const locale of behaviourLocales) {
    for (const family of calculatorRoutes) {
        const route = localizedRoute(locale, family);
        test(`${route} can be used with the keyboard only`, async ({ page }, testInfo) => {
            await openPage(page, testInfo, route, family);
            const stops = await tabWalk(page);
            expect(stops.length, `${route} has no focus stops before the footer`).toBeGreaterThan(0);
            expect(focusProblems(stops, locale === "ar"), `Focus problems on ${route}`).toEqual([]);

            // Change the first editable field in the main content with the keyboard, and expect the page to answer.
            await page.goto(route, { waitUntil: "networkidle" });
            let stop: FocusStop | undefined;
            for (let index = 0; index < 120; index++) {
                await page.keyboard.press("Tab");
                stop = await focusStop(page);
                if (stop.isBody || stop.inFooter || (stop.inMain && stop.editable)) break;
            }
            expect(stop?.inMain && stop.editable, `${route} has no field reachable with Tab`).toBe(true);
            const main = page.locator("main");
            const before = await main.innerText();
            const current = await page.evaluate(() => (document.activeElement as HTMLInputElement).value);
            const value = Number.parseFloat(current.replace(",", "."));
            await page.keyboard.press("ControlOrMeta+A");
            await page.keyboard.type(Number.isFinite(value) && value !== 0 ? String(value * 2) : "1");
            await expect.poll(() => main.innerText(), { message: `${route} did not respond to keyboard input` })
                .not.toBe(before);
        });
    }
}

/**
 * Whether focus is in the open modal dialog. After the dialog's last control Chrome moves focus to its own toolbar,
 * which the page sees as the body, and then back into the dialog; the page behind the dialog stays inert.
 */
const focusInModal = (page: Page, selector: string): Promise<boolean> => page.evaluate((dialogSelector) => {
    const element = document.activeElement;
    return element === document.body || element?.closest(dialogSelector) !== null;
}, selector);

/** Opens a dialog with the keyboard and checks that it takes focus, keeps it, closes on Escape and returns it. */
const checkManagerDialog = (route: string, opener: string): void => {
    test(`${route} "${opener}" dialog handles focus`, async ({ page }, testInfo) => {
        await openPage(page, testInfo, route, route);
        const button = page.getByRole("button", { name: opener });
        let reached = false;
        for (let index = 0; index < 200 && !reached; index++) {
            await page.keyboard.press("Tab");
            reached = await button.evaluate((element) => element === document.activeElement);
        }
        expect(reached, `"${opener}" is not reachable with Tab`).toBe(true);
        await page.keyboard.press("Enter");
        const dialog = page.locator("dialog[open]");
        await expect(dialog).toBeVisible();
        expect(await dialog.evaluate((element) => element.contains(document.activeElement)),
            "focus did not move into the dialog").toBe(true);
        for (let index = 0; index < 40; index++) {
            await page.keyboard.press("Tab");
            expect(await focusInModal(page, "dialog[open]"), `focus left the dialog after ${index + 1} Tab presses`)
                .toBe(true);
        }
        await page.keyboard.press("Escape");
        await expect(dialog).toHaveCount(0);
        expect(await button.evaluate((element) => element === document.activeElement), "focus did not return")
            .toBe(true);
    });
};

checkManagerDialog("/batt", "Manage batteries");
checkManagerDialog("/modrange", "Manage mods");

test("the calculation error dialog takes focus and closes on Escape", async ({ page }, testInfo) => {
    const origin = new URL(String(testInfo.project.use.baseURL)).origin;
    await page.route((url) => url.origin !== origin, (route) => route.abort());
    await page.route("**/api/**", (route) => route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ error: "Test failure" }),
    }));
    await page.goto("/ohm", { waitUntil: "networkidle" });
    // Ohm's law only asks the API once an input changes.
    await page.getByLabel("Voltage U").focus();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type("4");
    const dialog = page.getByRole("alertdialog");
    await expect(dialog).toBeVisible();
    expect(await dialog.evaluate((element) => element.contains(document.activeElement)),
        "focus did not move into the error dialog").toBe(true);
    for (let index = 0; index < 10; index++) {
        await page.keyboard.press("Tab");
        expect(await focusInModal(page, "[role=alertdialog]"),
            `focus left the error dialog after ${index + 1} Tab presses`).toBe(true);
    }
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
});
