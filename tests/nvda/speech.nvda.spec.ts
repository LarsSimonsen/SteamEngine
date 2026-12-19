import { nvdaTest as test, type NVDAPlaywright as Nvda } from "@guidepup/playwright";
import { WindowsKeyCodes, WindowsModifiers } from "@guidepup/guidepup";
import { expect, type Page, type TestInfo } from "@playwright/test";
import { preparePage } from "../e2e/page-setup";

/**
 * What NVDA says on the three flows #48 names: Ohm's law, Battery drain and a battery comparison. The DOM checks in
 * tests/e2e count what pages offer to a screen reader; these check what NVDA makes of it, which differs: NVDA also
 * reads a description that changes on the focused field, and a value off a number field's step as invalid.
 *
 * Input goes through Playwright's keyboard: Guidepup's own typing is unreliable on Windows (digits come out as
 * Num Lock messages). Guidepup records speech only while one of its commands runs, so page actions are wrapped
 * in nvda.capture(), and such an action must not call nvda itself, since the commands share one queue.
 */

/** The phrases NVDA speaks during an action, which includes a wait for late announcements. */
const speech = async (nvda: Nvda, page: Page, action: () => Promise<void>, wait = 3000): Promise<string[]> => {
    const { spokenPhrase } = await nvda.capture(async () => {
        await action();
        await page.waitForTimeout(wait);
    }, { capture: true });
    return spokenPhrase.split(". ").filter(Boolean);
};

/** Page text as NVDA speaks it at its default symbol level. */
const asSpoken = (text: string): string => text
    .replaceAll(">", " greater ").replaceAll("<", " less ").replaceAll("/", " slash ").replaceAll("%", " percent ")
    .replace(/\s+/g, " ").trim();

const count = (phrases: readonly string[], text: string): number =>
    phrases.filter((phrase) => phrase.replace(/\s+/g, " ").includes(asSpoken(text))).length;

const open = async (page: Page, nvda: Nvda, testInfo: TestInfo, route: string): Promise<void> => {
    await preparePage(page, testInfo, "dark", true);
    await page.goto(route, { waitUntil: "load" });
    await page.waitForLoadState("networkidle");
    await nvda.navigateToWebContent();
};

const typeValue = async (page: Page, value: string): Promise<void> => {
    await page.keyboard.press("Control+A");
    await page.keyboard.type(value, { delay: 150 });
};

/** Edits a calculator field: the field is read with its name, the result once, and an invalid value's error once. */
const checkCalculatorField = async (page: Page, nvda: Nvda, field: string, valid: string, invalid: string) => {
    const focus = await speech(nvda, page, () => page.getByRole("spinbutton", { name: field }).click(), 1500);
    expect(focus, "the field is read with its name and role").toContainEqual(
        expect.stringMatching(new RegExp(`^${field}, spin button, editable`)));

    // The summary waits for typing to stop and for the live API.
    const result = await speech(nvda, page, () => typeValue(page, valid), 6000);
    const summary = (await page.locator("[data-result-summary]").textContent())?.trim() ?? "";
    expect(summary, "the page offers a result summary").not.toBe("");
    expect(count(result, summary), `the summary is spoken once in ${JSON.stringify(result)}`).toBe(1);

    const committed = await speech(nvda, page, async () => {
        await typeValue(page, invalid);
        await page.keyboard.press("Tab");
    });
    const error = (await page.getByRole("alert").first().textContent())?.trim() ?? "";
    expect(error, "the page shows an error").not.toBe("");
    expect(count(committed, error), `the error is spoken once in ${JSON.stringify(committed)}`).toBe(1);
    expect(committed.join(" "), "the next field is not read as invalid").not.toContain("invalid entry");

    const back = await speech(nvda, page, () => page.keyboard.press("Shift+Tab"), 1500);
    expect(back, "the field is read as invalid, with its error").toContainEqual(expect.stringMatching(
        new RegExp(`^${field}, spin button, invalid entry, .*${asSpoken(error)}`)));
};

test("Ohm's law: headings, a field, the result and an error", async ({ page, nvda }, testInfo) => {
    await open(page, nvda, testInfo, "/ohm");
    await nvda.clearSpokenPhraseLog();
    await nvda.nextHeading();
    await nvda.nextHeading();
    expect(await nvda.spokenPhraseLog()).toEqual([
        "main landmark, Ohm's law, heading, level 1",
        "Values, region, Values, heading, level 2",
    ]);
    // Tab then lands on Current, whose calculated value (1.68 A) is off its step of 0.1.
    await checkCalculatorField(page, nvda, "Voltage U", "4.2", "-1");
});

test("Battery drain: a field, the result and an error", async ({ page, nvda }, testInfo) => {
    await open(page, nvda, testInfo, "/batt");
    await checkCalculatorField(page, nvda, "Output power", "40", "0");
});

test("Battery comparison: table cells are read with their row and column headers", async ({ page, nvda },
    testInfo) => {
    await open(page, nvda, testInfo, "/compare/batteries?a=ampace-jp30p1-3000mah&b=ampace-jp40-4000mah");
    const cell = (keyCode: (typeof WindowsKeyCodes)[keyof typeof WindowsKeyCodes]) => nvda.perform(
        { keyCode: [keyCode], modifiers: [WindowsModifiers.Control, WindowsModifiers.Alt] }, { capture: true });

    await nvda.clearSpokenPhraseLog();
    for (let table = 0; table < 3; table++) await nvda.perform(nvda.keyboardCommands.moveToNextTable);
    expect(await nvda.lastSpokenPhrase()).toMatch(/^Electrical, table, with \d+ rows and 3 columns/);

    const electrical = page.getByRole("table", { name: "Electrical" });
    const rowHeader = (await electrical.locator("tbody tr").first().locator("th").textContent())?.trim() ?? "";
    // From the corner: down into the first row's header, across both batteries, then down a row.
    await cell(WindowsKeyCodes.Down);
    await cell(WindowsKeyCodes.Right);
    await cell(WindowsKeyCodes.Right);
    await cell(WindowsKeyCodes.Down);
    const [down, first, second, nextDown] = (await nvda.spokenPhraseLog()).slice(-4);
    // NVDA reads the header that changed: the column header going across, the row header going down.
    expect(down, "the first row is read with its header").toContain(rowHeader.replace(/\s*\(.*\)$/, ""));
    expect(first, "going across reads the first battery").toMatch(/^Ampace JP ?30P ?1, column 2, /);
    expect(second, "going across reads the second battery").toMatch(/^Ampace JP ?40.*, column 3, /);
    expect(nextDown, "going down reads the next row header").toMatch(/, row 3, /);
});
