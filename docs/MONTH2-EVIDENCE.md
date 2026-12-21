# Month 2 evidence

Everything delivered in month 2, in one place, for a reader with no technical background. Each line
is a link you can open; nothing here has to be taken on trust. Sprint: 23 November → 22 December
2026. Network: Stellar testnet only, no real funds, contracts unchanged.

_This page is filled in as the month goes; a line still marked **pending** has not been delivered
yet._

## 1 · Customer discovery and findings

| What | Where |
|---|---|
| Interview script | [docs/discovery/INTERVIEW-SCRIPT.md](discovery/INTERVIEW-SCRIPT.md) |
| Interview form (the questions participants answer) | https://forms.gle/ZH9yB7JPrt4Vx2rs9 |
| Recruitment post on X ([@antares_finance](https://x.com/antares_finance)) | https://x.com/antares_finance/status/2127702270619852894 |
| Written interviews: the form responses, anonymised, with summary charts and a short summary | **pending** (exported at month end) |
| Mainnet waitlist (linked from every page of the app) | https://forms.gle/LoGp3u3qPT2UArYa8 |
| Waitlist export: number of sign-ups and stated sizes | **pending** (exported at month end) |
| Participant explainer video (captioned) | https://youtu.be/kOTdbJE6Sh8 (3 minutes, English captions uploaded, not auto-generated) |
| Findings note, ending in continue / pivot / park | **pending** |
| Round and buyer-edge figures behind the note | [scripts/findings-stats.ts](../scripts/findings-stats.ts), with the price data it used in [docs/discovery/data/](discovery/data/) |

## 2 · Web app improvements

| What | Where |
|---|---|
| Live app | https://antaresfinance.vercel.app/app/ |
| Next-auction notice on every page, with a calendar reminder (alarm 15 minutes before) | the bar under the header on any page of the app |
| Prompt to collect a waiting deposit, on every page, with a one-click button | shown to a connected wallet that has one |
| "Remind me to collect it" calendar file after a deposit that has to wait | the deposit panel on the vault page |
| Storage lifetime and the Extend (`restore_position`) control | [My positions](https://antaresfinance.vercel.app/app/positions/) |
| Changes targeting the barriers found in interviews and tests | **pending** |
| Screenshots before the changes | [docs/discovery/screenshots/before/](discovery/screenshots/before/) |
| Screenshots after the changes | [docs/discovery/screenshots/](discovery/screenshots/) (before and after side by side, with what changed on each page); barrier-driven changes: **pending** |
| Product demo before month 2 | https://youtu.be/DZVIbPifVng |
| Product demo after month 2 | **pending** |
| User-test recordings (at least 5, during live auctions, before and after the changes) | **pending** |
| Testnet bids and deposits made by participants (explorer links) | outside the user tests: [docs/discovery/OUTSIDE-ACTIVITY.md](discovery/OUTSIDE-ACTIVITY.md) (every non-team deposit and bid, with testing marked as such); during the user tests: **pending** |
| Commits that shipped the changes | `8df5c6f` (next-auction notice, collect-deposit prompt, calendar reminders, storage lifetime and Extend), `a97eef5` and `3b5d801` (status page); barrier-driven changes: **pending** |

## 3 · Reliable operation and public status

| What | Where |
|---|---|
| Public status page: every round per vault, its outcome, and whether it was filled by our own bidder or an outside address | https://antaresfinance.vercel.app/app/status/ |
| Our own addresses, which the status page labels "self" | [deployments/self-addresses.json](../deployments/self-addresses.json) |
| Transaction hashes for every closed round, with explorer links | on the [status page](https://antaresfinance.vercel.app/app/status/) (every fill links to its transaction), and as data in the [keeper-state branch, evidence/index.json](https://github.com/tamerrarda/Antares/blob/keeper-state/evidence/index.json) |
| Who the "outside" fills on the status page are (outside people, the founder's circle, testing) | [docs/discovery/OUTSIDE-ACTIVITY.md](discovery/OUTSIDE-ACTIVITY.md) |
| Keeper on-time statistics | on the [status page](https://antaresfinance.vercel.app/app/status/) (last 24 hours). Measured 2026-12-09 13:21 UTC with [scripts/keeper-ontime.ts](../scripts/keeper-ontime.ts) from GitHub's own run log: last 24 hours 144 of 144 ten-minute slots (100 %), last 7 days 1,008 of 1,008 (100 %); mean gap 10 minutes, worst 10 minutes (target ≥ 95 % and ≤ 12 minutes) |
| Scheduler: an external timer that starts the keeper every 10 minutes | [ops/keeper-pinger/](../ops/keeper-pinger/) |
| Alert when a round passes its expiry without being closed | [keeper/alert-delivery.ts](../keeper/alert-delivery.ts) |
| Privacy-respecting analytics on the app and the docs (no cookies) | dashboard screenshot: **pending** |
| Closed-round records written by the keeper | [keeper-state branch, evidence/](https://github.com/tamerrarda/Antares/tree/keeper-state/evidence) |
