# Before and after screenshots

The same pages, at the same size (1440 × 1000, desktop, no wallet connected), before and after the
month-2 changes. Open a file in `before/` and its namesake in `after/` side by side.

- **before/**: taken on 1 December 2026, before any month-2 code was written.
- **after/**: taken on 21 December 2026 at 23:00 UTC, built from `main` with live testnet data.

| Page | Before | After | What changed |
|---|---|---|---|
| Vault | [before](before/app-desktop.png) | [after](after/app-desktop.png) | The next-auction bar under the header, with one calendar file for all three vaults (alarm 15 minutes before); while a round runs, the deposit panel says a deposit waits for the round to end and can be taken back before then |
| Rounds | [before](before/rounds-desktop.png) | [after](after/rounds-desktop.png) | The next-auction bar |
| Claims | [before](before/claims-desktop.png) | [after](after/claims-desktop.png) | The next-auction bar; the footer now links to the status page, the feedback form (disabled before) and the mainnet waitlist |
| My positions | [before](before/positions-desktop.png) | [after](after/positions-desktop.png) | The next-auction bar |
| Landing | [before](before/landing-desktop.png) | [after](after/landing-desktop.png) | Unchanged at the top; its footer (below the picture) now links to the feedback form and the mainnet waitlist |
| Status | (new page) | [after](after/status-desktop.png), [full page](after/status-desktop-full.png) | New: keeper timing over the last 24 hours, and every recorded round per vault with who bought it |

## With a wallet connected

Some changes only show to a connected wallet. These were taken with the project's own walkthrough
bidder (`GCTF…HDGH`, listed in
[deployments/self-addresses.json](../../../deployments/self-addresses.json)) after it deposited 20
testnet XLM while a round was running, so the deposit has to wait.

| Picture | What it shows |
|---|---|
| [Vault, right after the deposit](after/app-wallet-deposit-waiting.png) | The deposit panel says the deposit is waiting for the round to end and how to collect it |
| [Vault, full page](after/app-wallet-full.png) | "You have 20.0 XLM waiting", with the **Remind me to collect it** calendar file and **Take it back** |
| [My positions, full page](after/positions-wallet-full.png) | The waiting deposit in the total and per vault; the **Storage lifetime** section with its **Extend** button |
| [Vault, after the round ended](after/app-wallet-collect.png) | The prompt under the banner, shown on every page: "20.0 XLM is waiting … collect it once to turn it into shares", with **Collect as shares**; the vault panel offers the same |

## Changes from the written interviews

The changes made for the barriers in [FINDINGS-MONTH2.md](../../FINDINGS-MONTH2.md#3--what-people-told-us),
taken on 22 December 2026 with the same bidder.

| Picture | What it shows |
|---|---|
| [Auction card](after/auction-lowest-price.png) | Under "Auction ends in", **Lowest price**: the floor and when it comes, that waiting is cheaper but the option can sell out first, and a calendar reminder for ten minutes before it |
| [Bid panel](after/auction-bid-panel.png) | What you buy, what it costs now and that this is the most you can lose, and what you get back |
| [My positions, Storage lifetime](after/positions-extend.png) | **Extend** is now a proper button, highlighted when a position has been archived |
