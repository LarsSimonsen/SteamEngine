/**
 * Page families for the assistive-technology checks (#48). They mirror the families in #48: home, the eight
 * calculators, the catalog hub and one entry of each kind, the comparison pages, the blog, about, privacy and the accessibility statement.
 */

export const calculatorRoutes = [
    "/ohm",
    "/coil",
    "/wirewiz",
    "/batt",
    "/modrange",
    "/juice",
    "/converter",
    "/tcr",
] as const;

/** Pages whose structure does not depend on how many catalog entries or blog posts exist. */
export const structureRoutes = [
    "/",
    ...calculatorRoutes,
    "/catalog/material/kanthal-a1",
    "/catalog/battery/lg-18650hg2",
    "/catalog/mod/acesmok-ace50",
    "/catalog/concept/ohms-law",
    "/compare/batteries",
    "/compare/materials",
    "/compare/mods",
    "/blog/2019/08/05/qa-how-to-use-heat-flux-for-clapton-coils",
    "/about",
    "/privacy",
    "/accessibility",
] as const;

/** Lists that grow with the catalog and the blog; only their heading and landmark rules are checked. */
export const listingRoutes = ["/catalog", "/blog"] as const;

/** Pages that exist only in English. */
export const englishOnlyRoutes = new Set<string>([
    "/catalog/battery/lg-18650hg2",
    "/catalog/mod/acesmok-ace50",
    "/catalog/concept/ohms-law",
    "/blog",
    "/blog/2019/08/05/qa-how-to-use-heat-flux-for-clapton-coils",
    "/about",
    "/privacy",
    "/accessibility",
]);

/** Pages that call the calculation API, so they need the live-API forwarding. */
export const apiRoutes = new Set<string>([
    ...calculatorRoutes,
    "/catalog/material/kanthal-a1",
    "/catalog/mod/acesmok-ace50",
]);

/** English, a right-to-left locale, and one more, as #48 asks. */
export const behaviourLocales = ["en", "ar", "nb"] as const;

export const localizedRoute = (locale: string, route: string): string =>
    locale === "en" ? route : `/${locale}${route === "/" ? "" : route}`;

/** Readable snapshot and test names: "/catalog/mod/acesmok-ace50" in "ar" becomes "ar-catalog-mod-acesmok-ace50". */
export const routeKey = (locale: string, route: string): string =>
    `${locale}${route === "/" ? "-home" : route.replace(/[^a-z0-9]+/gi, "-").replace(/-$/, "")}`;
