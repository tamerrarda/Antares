# Findings, month 2

What month 2 (23 November → 22 December 2026) showed about demand for Antares, on Stellar testnet.
Every number here links to where it comes from.

## 1 · The rounds that ran

Three vaults ran rounds back to back all month, each auction selling a call option on XLM through a
45-minute descending-price auction. Figures are from
[scripts/findings-stats.ts](../scripts/findings-stats.ts), run on 22 December 2026 against the keeper's
evidence files and XLM daily closes up to 21 December.

| Vault | Rounds run (all time) | Strike above spot | Offered per round (median) | Price, start → floor | Fair value | Buyer's edge at the floor, per round |
|---|---|---|---|---|---|---|
| 3-day · 2% (aXLM-C) | 176 | 2.00% | 468 XLM ($67.78) | 3.25% → 0.72% | 1.68%–2.05% | $0.65 to $0.90 |
| 7-day · 3% (aXLM-A) | 111 | 3.00% | 221 XLM ($37.72) | 5.00% → 1.12% | 2.60%–3.17% | $0.56 to $0.77 |
| 3-day · 3% (aXLM-E) | 123 | 3.00% | 536 XLM ($92.59) | 2.80% → 0.55% | 1.34%–1.69% | $0.73 to $1.06 |

Fair value uses XLM volatility measured over 30, 60 and 90 days (70.0% to 80.5% a year), shown as a
low–high pair. Edge is fair value minus the price paid, times the dollar value of the whole offer.

- **The price is in the right place.** Fair value sits between the auction's opening price and its
  floor on every vault, so a buyer who waits gets a positive expected edge, and one who buys at the
  opening price pays over fair value (−$0.69 to −$1.35 per round).
- **The amounts are small.** The median round offers $38 to $93 of options, so even the best case is
  about a dollar of edge per round. A professional bidder has no reason to show up for that, whatever
  the price.
- Each round's transactions are on the [status page](https://antaresfinance.vercel.app/app/status/) and
  in the keeper's `evidence/index.json` on the `keeper-state` branch.

## 2 · Who used it

The full list, with a link to every transaction, is in
[discovery/OUTSIDE-ACTIVITY.md](discovery/OUTSIDE-ACTIVITY.md).

- **Four people outside the team** made 13 deposits (17,710 XLM) and 8 bids, all on 2 December. Those
  were the first outside bids the auctions have had, in round 67 on aXLM-E, round 120 on aXLM-C and
  round 100 on aXLM-A, all three of which sold out.
- Two of them collected deposits that had been waiting since August, on 2 December, the day after the
  collect-deposit prompt shipped.
- Six wallets from the founder's circle (188 XLM deposited, 10 bids) are not counted as demand.
- One of the four lent their key to the team on 9 December; the three bids made with it that day are
  counted as our own.
- Load testing used 130 wallets on 7 rounds and is not counted.

## 3 · What people told us

We recruited through the [post on X](https://x.com/antares_finance/status/2127702270619852894) and
asked people to fill in a [seven-question form](https://forms.gle/ZH9yB7JPrt4Vx2rs9). 17 people
answered. The answers, a one-line summary of each and charts are in [discovery/forms/](discovery/forms/).

- **Who they are:** 6 hold XLM long-term, 2 trade it actively, 2 trade crypto but rarely XLM, 3 build on
  Stellar, 1 trades options, 3 other.
- **Would they buy the option at 0.55%–2.80%?** 7 yes, even at the higher price; 6 only near the lower
  price; 1 not at these prices; 3 not sure what they would be buying.
- **What would get them to a 45-minute auction?** A calendar reminder (9), checking the website (8), a
  Telegram or X notification (3); 1 cannot be online at a fixed time; 1 not interested.
- **Would they deposit?** 6 yes, 9 depending on the premium, 2 no.
- **Does it matter that nobody can freeze or redirect funds?** The deciding factor for 9, nice to have
  for 6, not important for 2.
- **Had they tried the app?** 8 deposited, 4 bid, 2 opened it, 3 had not.

Three barriers came out of the answers, and each got a change in the app:

| Barrier | Change |
|---|---|
| Nearly half the buyers (6 of 13) would buy only near the lower price, which comes at the end of the auction | The auction card shows when the lowest price comes and offers a calendar reminder ten minutes before it |
| Three people were not sure what they would be buying | The bid panel spells out what you buy, what it costs now, that this is the most you can lose, and what you get back |
| A fixed-time auction is easy to miss | Calendar reminders for the next auction (shipped earlier in the month) and for the lowest price |

## 4 · The mainnet waitlist

17 people signed up on the [waitlist](https://forms.gle/LoGp3u3qPT2UArYa8); 19,998 automated
responses were removed. Details in [discovery/waitlist/](discovery/waitlist/).

- 6 want to buy options, 3 want to deposit, 8 both.
- Stated deposit sizes: under 1,000 XLM (1), 1,000–10,000 (7), 10,000–100,000 (7), over 100,000 (1),
  not depositing (1).
- Stated weekly buying: under 100 XLM (2), 100–1,000 (7), 1,000–10,000 (4), over 10,000 (3), not
  buying (1).

## 5 · Decision

**Continue.**
