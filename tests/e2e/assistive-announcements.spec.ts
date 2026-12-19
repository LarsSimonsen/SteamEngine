import { expect, test, type Page } from "@playwright/test";
import { behaviourLocales, calculatorRoutes, localizedRoute } from "./assistive-pages";
import { preparePage } from "./page-setup";

/**
 * What the calculators offer a screen reader as live announcements (#48, phase 2; #34, #36). The tests read the
 * live regions' text as it changes, not what a screen reader says: a result summary only after typing stops, one
 * announcement per change, silence on page load, and error messages tied to their fields.
 */

type Edit = {
    /** Index of the field among the main content's visible, editable text and number inputs. */
    readonly field: number;
    /** A valid new value, typed one key at a time. */
    readonly value: string;
    /** A value the field rejects. */
    readonly invalid: string;
};

const edits: Record<(typeof calculatorRoutes)[number], Edit> = {
    "/ohm": { field: 0, value: "4.7", invalid: "-1" },
    "/coil": { field: 1, value: "0.3", invalid: "9" },
    "/wirewiz": { field: 0, value: "2.5", invalid: "-1" },
    "/batt": { field: 0, value: "40", invalid: "0" },
    "/modrange": { field: 0, value: "10", invalid: "0" },
    "/juice": { field: 0, value: "30", invalid: "-1" },
    "/converter": { field: 0, value: "12", invalid: "-5" },
    "/tcr": { field: 0, value: "20,100,200,300", invalid: "abc" },
};

/** Calculators whose results are offered as a one-sentence summary after an edit (#36). */
const summarised = new Set<string>(calculatorRoutes.filter((route) => route !== "/tcr"));

/** How long a summary waits for typing to stop (resultAnnouncementDelay), less a margin for timer jitter. */
const settleDelay = 900;

type Announcement = {
    readonly region: string;
    readonly text: string;
    readonly at: number;
    /** Whether it came from the shared result summary (#36). */
    readonly summary: boolean;
};

/**
 * Starts recording what every live region in the page offers to a screen reader: each change of a live region's
 * text, and each live region added with text, such as an alert. Nested regions are recorded separately, since a
 * screen reader announces both.
 */
const recordAnnouncements = (page: Page): Promise<void> => page.evaluate(() => {
    const selector = "[role=status],[role=alert],[role=log],[aria-live]:not([aria-live=off]),"
        + "output:not([aria-live])";
    const record = window as unknown as { announcements: Announcement[] };
    record.announcements = [];
    const last = new Map<Element, string>();
    let next = 0;
    const describe = (region: Element): string => {
        if (!(region as HTMLElement).dataset.liveRegion) (region as HTMLElement).dataset.liveRegion = String(next++);
        return `${region.tagName.toLowerCase()}.${String(region.className).split(" ")[0]}`
            + `#${(region as HTMLElement).dataset.liveRegion}`;
    };
    for (const region of document.querySelectorAll(selector)) last.set(region, region.textContent?.trim() ?? "");
    const regionsOf = (node: Node): Element[] => {
        const element = node.nodeType === Node.ELEMENT_NODE ? node as Element : node.parentElement;
        const regions: Element[] = [];
        for (let current = element?.closest(selector); current; current = current.parentElement?.closest(selector)) {
            regions.push(current);
        }
        if (element) regions.push(...element.querySelectorAll(selector));
        return regions;
    };
    new MutationObserver((mutations) => {
        const changed = new Set<Element>();
        for (const mutation of mutations) {
            for (const region of regionsOf(mutation.target)) changed.add(region);
            for (const node of mutation.addedNodes) for (const region of regionsOf(node)) changed.add(region);
        }
        for (const region of changed) {
            if (!region.isConnected) continue;
            const text = region.textContent?.trim() ?? "";
            if (last.get(region) === text) continue;
            last.set(region, text);
            if (text === "") continue;
            record.announcements.push({
                region: describe(region),
                text,
                at: performance.now(),
                summary: region.matches("[data-result-summary]"),
            });
        }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
});

const announcements = (page: Page): Promise<Announcement[]> =>
    page.evaluate(() => (window as unknown as { announcements: Announcement[] }).announcements);

const describeAll = (list: readonly Announcement[]): string[] => list.map(({ region, text }) =>
    `${region}: ${text.slice(0, 100)}`);

const openCalculator = async (page: Page, testInfo: Parameters<typeof preparePage>[1], route: string):
    Promise<void> => {
    await preparePage(page, testInfo, "dark", true);
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto(route, { waitUntil: "load" });
};

/** The field an edit changes: visible, editable text and number inputs in the main content, in document order. */
const editField = (page: Page, index: number) => page.locator("main")
    .locator(":is(input[type=number], input[type=text], input:not([type])):visible:not([readonly], [disabled])")
    .nth(index);

/** Replaces the field's value by typing, one key at a time; returns the time of the last key press. */
const typeInto = async (page: Page, index: number, value: string): Promise<number> => {
    await editField(page, index).focus();
    await page.keyboard.press("ControlOrMeta+A");
    await page.keyboard.type(value, { delay: 150 });
    return page.evaluate(() => performance.now());
};

for (const locale of behaviourLocales) {
    for (const family of calculatorRoutes) {
        const route = localizedRoute(locale, family);
        const edit = edits[family];

        test(`${route} is silent on load and announces an edit once, after typing stops`, async ({ page },
            testInfo) => {
            await openCalculator(page, testInfo, route);
            await recordAnnouncements(page);
            await page.waitForLoadState("networkidle");
            await page.waitForTimeout(2000);
            expect(describeAll(await announcements(page)), `${route} announces something on page load`)
                .toEqual([]);

            const lastKey = await typeInto(page, edit.field, edit.value);
            if (summarised.has(family)) {
                // The summary waits for the result from the live API, then for typing to have stopped.
                await expect.poll(async () => (await announcements(page)).some(({ summary }) => summary),
                    { message: `${route} announced no result summary`, timeout: 10_000 }).toBe(true);
            }
            // Long enough for a second announcement to show up.
            await page.waitForTimeout(2000);
            const heard = await announcements(page);
            expect(describeAll(heard.filter(({ at }) => at < lastKey)), `${route} announces while typing`)
                .toEqual([]);
            if (!summarised.has(family)) {
                expect(heard.length, `${route} announces more than once`).toBeLessThanOrEqual(1);
                return;
            }
            expect(describeAll(heard), `${route} must announce one result summary`).toHaveLength(1);
            expect(heard[0].summary, `${route} announced something other than the result summary`).toBe(true);
            expect(heard[0].at - lastKey, `${route} announced before typing had stopped: ${describeAll(heard)}`)
                .toBeGreaterThanOrEqual(settleDelay);
        });

        for (const pause of [false, true]) {
            test(`${route} ties an invalid value's error to its field and announces it once`
                + `${pause ? ", after a pause" : ""}`, async ({ page }, testInfo) => {
                await openCalculator(page, testInfo, route);
                await page.waitForLoadState("networkidle");
                await recordAnnouncements(page);
                await typeInto(page, edit.field, edit.invalid);
                // Pausing lets the page calculate and commit the value while the field still has focus.
                if (pause) await page.waitForTimeout(2000);
                await page.keyboard.press("Tab");
                await page.waitForTimeout(2500);
                const field = editField(page, edit.field);
                const state = await field.evaluate((input) => {
                    const ids = (input.getAttribute("aria-describedby") ?? "").split(/\s+/).filter(Boolean);
                    const description = ids.map((id) => document.getElementById(id))
                        .filter((element): element is HTMLElement => element !== null && element.offsetParent !== null)
                        .map((element) => element.textContent?.trim() ?? "").join(" ");
                    return { invalid: input.getAttribute("aria-invalid") === "true", description };
                });
                const heard = await announcements(page);
                expect(state, `${route}: the error is not tied to the field (announced: ${describeAll(heard)})`)
                    .toEqual({ invalid: true, description: expect.stringMatching(/\S/) });
                // A note that the results keep the last valid value may follow; a result summary must not.
                expect(describeAll(heard.filter(({ text }) => text.includes(state.description))),
                    `${route} must announce the error once`).toHaveLength(1);
                expect(describeAll(heard.filter(({ summary }) => summary)),
                    `${route} announces results for an invalid value`).toEqual([]);
            });
        }
    }
}
