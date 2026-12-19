import type { ReactElement } from "react";
import "../../shared/styles/foundation.css";
import { contactEmailHref } from "../../shared/contact-email";
import { SiteLayout } from "../../shared/ui/site-layout";
import "./accessibility.css";

const repository = "https://github.com/LarsSimonsen/SteamEngine";
export const accessibilityIssueHref = `${repository}/issues/new?template=accessibility-problem.yml`;

const reportEmailHref = (): string => contactEmailHref(
    "Steam Engine accessibility problem",
    "Page:\n\nWhat I was trying to do:\n\nWhat happened:\n\nBrowser and assistive technology:\n",
);

/** The address is assembled only when the link is used, as elsewhere on the site, so it is not in the page. */
const prepareEmailLink = (link: HTMLAnchorElement): void => {
    link.href = reportEmailHref();
};

export const AccessibilityPage = (): ReactElement =>
    <SiteLayout basePath="./" currentRoute="accessibility" rootHref=".">
        <main id="main" className="page-content accessibility-page">
            <header className="accessibility-page__header">
                <p className="eyebrow">Steam Engine</p>
                <h1>Accessibility</h1>
                <p>Last updated: <time dateTime="2026-12-19">19 December 2026</time></p>
            </header>

            <section aria-labelledby="accessibility-summary">
                <h2 id="accessibility-summary">In brief</h2>
                <p>
                    Steam Engine should work for everyone, including people who use a screen reader, only a keyboard,
                    magnification, or a high-contrast theme. The target is the Web Content Accessibility Guidelines
                    (WCAG) 2.2 at level AA.
                </p>
            </section>

            <section aria-labelledby="accessibility-status">
                <h2 id="accessibility-status">Conformance status</h2>
                <p>
                    Steam Engine partially conforms to{" "}
                    <a href="https://www.w3.org/TR/WCAG22/" rel="noopener noreferrer">WCAG 2.2</a> level AA.
                    Partially conforms means that some parts of the site do not fully conform yet. They are listed
                    under <a href="#accessibility-limitations">Known limitations</a>.
                </p>
                <p>
                    This statement covers www.steam-engine.org: the home page, the calculators, the catalog and its
                    comparisons, the blog, and the About, Privacy, and Accessibility pages, in every language the site
                    is published in. It does not cover the archived calculators under <a href="/old/">/old</a>.
                </p>
            </section>

            <section aria-labelledby="accessibility-testing">
                <h2 id="accessibility-testing">How the site is tested</h2>
                <p>
                    In October 2026, every kind of page was reviewed against WCAG 2.2 level AA, and the problems found
                    were fixed. Since then, automated checks run before every release:
                </p>
                <ul>
                    <li>
                        The WCAG 2.2 A and AA rules of the axe accessibility engine, on every kind of page in English
                        in the light and the dark theme, and on the main pages in every language.
                    </li>
                    <li>
                        The structure a screen reader lists: landmarks, the heading outline, and every form field with
                        its name.
                    </li>
                    <li>
                        Every calculator used with the keyboard only: focus always visible and in a logical order,
                        and dialogs that keep focus, close with Escape, and return focus.
                    </li>
                    <li>
                        What pages announce to screen readers: each result once, after typing stops, and each error
                        once, tied to its field.
                    </li>
                    <li>
                        Pages at 320 CSS pixels wide (400 % zoom), at 200 % zoom, and with increased text spacing:
                        nothing scrolls sideways or is cut off.
                    </li>
                    <li>
                        Windows contrast themes: focus, selected buttons, the current calculator, comparison
                        differences, and graph lines stay visible.
                    </li>
                </ul>
                <p>
                    Before releases that change them, Ohm's law, Battery drain, and a battery comparison are also
                    tested with the NVDA screen reader in Chrome, checking what NVDA actually says. JAWS, VoiceOver,
                    and mobile screen readers have not been tested.
                </p>
            </section>

            <section aria-labelledby="accessibility-limitations">
                <h2 id="accessibility-limitations">Known limitations</h2>
                <ul>
                    <li>
                        In Firefox, screen readers can call a correct calculated value an "invalid entry" when it does
                        not fit the field's increment, for example a power of 4.9 W on a field that steps by 0.5 W.
                        The value is correct.
                    </li>
                    <li>
                        On the TCR calculator, some error messages are in English only, and the errors about the base
                        resistance and the calculation are not linked to a field.
                    </li>
                    <li>
                        On the Mod range calculator, an error can be announced while you are still typing a value.
                    </li>
                    <li>
                        Most translations were drafted by machine and are awaiting human review, so a label or message
                        can be awkward or wrong. Pages in such a language say so in the footer.
                    </li>
                    <li>
                        The archived calculators under /old are published as they were and have not been reviewed;
                        they are unlikely to meet WCAG 2.2.
                    </li>
                    <li>
                        The site has not yet been reviewed by an experienced screen reader user.
                    </li>
                </ul>
            </section>

            <section aria-labelledby="accessibility-technology">
                <h2 id="accessibility-technology">Technologies the site relies on</h2>
                <p>
                    Steam Engine relies on HTML, CSS, WAI-ARIA, and JavaScript. The calculators need JavaScript, and
                    most of them calculate through Steam Engine's online service, so they need a connection. The
                    automated checks run in Chromium, the engine of Chrome and Edge.
                </p>
            </section>

            <section aria-labelledby="accessibility-feedback">
                <h2 id="accessibility-feedback">Report a problem</h2>
                <p>
                    If something on Steam Engine is hard or impossible to use with your setup, please say so. Tell
                    us the page, what you were trying to do, what happened, and the browser and any assistive
                    technology you use. You can{" "}
                    <a href={accessibilityIssueHref} rel="noopener noreferrer">report it on GitHub</a>{" "}
                    or <a href="#accessibility-feedback" onFocus={(event) => prepareEmailLink(event.currentTarget)}
                        onClick={(event) => prepareEmailLink(event.currentTarget)}>email the site operator</a>.
                </p>
            </section>

            <section aria-labelledby="accessibility-assessment">
                <h2 id="accessibility-assessment">How this statement was made</h2>
                <p>
                    This statement was prepared on 19 December 2026 by the site operator, based on the review and
                    the checks described above. It is updated when they change or a limitation is fixed.
                </p>
            </section>
        </main>
    </SiteLayout>;
