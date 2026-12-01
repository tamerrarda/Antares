/**
 * The destinations that live outside this app, in one place.
 *
 * They appear in two surfaces — the app's footer and the landing page — and a link that is right
 * in one and stale in the other is worse than no link, so the app reads them from here and the
 * landing page's copy is checked against this file by `scripts/ci/static_rules.py`.
 *
 * `FEEDBACK` and `WAITLIST` are Google Forms: the short research questionnaire and the mainnet
 * waitlist. If either is ever emptied, the footer renders that control disabled rather than as a
 * `#` that looks like a destination and goes nowhere.
 */

/** The docs site. Source lives in this repository under `site/`; it publishes from `AntaresDocs`. */
export const DOCS = "https://docsantares.vercel.app/";

/** The repository the contract, the keeper, this interface and the docs source all live in. */
export const REPO = "https://github.com/tamerrarda/Antares";

/** The short research questionnaire: what would make someone buy, or deposit, and what stops them. */
export const FEEDBACK = "https://forms.gle/ZH9yB7JPrt4Vx2rs9";

/** The mainnet waitlist: role and intended size. Joining commits nobody to anything. */
export const WAITLIST = "https://forms.gle/LoGp3u3qPT2UArYa8";
