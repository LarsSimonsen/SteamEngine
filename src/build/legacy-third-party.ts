import { adsAndAnalyticsEnabled } from "../shared/third-party";

const adsenseTag = /[ \t]*<script async src="https:\/\/pagead2\.googlesyndication\.com\/[^"]*"\s+crossorigin="anonymous"><\/script>\r?\n/g;
const adBlock = /[ \t]*<!-- steam-engine-ad:start[^>]*-->[\s\S]*?<!-- steam-engine-ad:end -->\r?\n/g;
const analyticsTag = /[ \t]*<script defer src="analytics\.js[^"]*"><\/script>\r?\n/g;

/**
 * The archived /old pages carry their own AdSense tag, ad slot and analytics script. While ads and analytics are
 * switched off, they are removed as the pages are copied, so `legacy-ad-site/` stays as published.
 */
export const legacyPageWithoutThirdParty = (html: string, enabled = adsAndAnalyticsEnabled): string => enabled
    ? html
    : html.replace(adsenseTag, "").replace(adBlock, "").replace(analyticsTag, "");
