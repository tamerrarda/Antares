# Customer interview script

Antares sells short-dated XLM call options, written by vaults of XLM holders and sold in a public
on-chain auction. Month 1 proved the mechanism on Stellar testnet. This script is how we find out
whether anyone wants to buy what the vaults sell, and what stops them.

It runs in two forms. Most participants answer a short written Google Form (about two minutes)
built from the core of this script: one question per hypothesis, mostly multiple choice. Anyone who
offers more time gets a 20–30 minute call that follows the full script below. Both produce the same
anonymised summary (template at the end).

## Ground rules for whoever runs it

- **Ask about what people did, not what they would do.** "When did you last…" beats "Would you…".
  Opinions about the future are cheap; past behaviour is evidence.
- **Do not pitch before the questions.** The explainer video is shown after section B, never
  before, so the answers in B are not shaped by our framing.
- **Silence and "no" are results.** A participant who would never buy this, and says why, is as
  useful as one who would.
- **No real money, no advice.** Everything runs on testnet. We do not tell anyone what to trade.

## Consent (read or shown first)

> This is a research conversation for Antares, an open-source options project on Stellar testnet.
> It takes about 20 minutes. We publish an anonymised summary — your role and what you said, never
> your name, handle, wallet address or contact details. You can skip any question or stop at any
> time. Do you agree?

## A. Who you are (everyone)

1. Which of these describes you best? *Hold XLM long-term · Trade XLM actively · Trade crypto, not
   much XLM · Build on Stellar · Run a trading desk or fund · Other*
2. Roughly how much XLM do you hold or move in a typical month? *None · <1 000 · 1 000–10 000 ·
   10 000–100 000 · >100 000 · Prefer not to say*
3. Which Stellar wallets or apps have you used in the last three months?
4. Have you ever bought or sold an option (on any asset, any venue)? If yes, where, and when was
   the last time?

## B. What you do today (everyone)

5. The last time you had a strong view that XLM would go up within a week, what did you do about
   it? (Bought spot, used leverage, did nothing, …) Why that and not something else?
6. Have you ever been liquidated or margin-called on a leveraged position? What happened?
7. When you hold XLM and expect to hold it for months, do you do anything to earn on it? What, and
   what made you choose it?
8. Have you ever stopped using a DeFi product because you did not trust who controlled it? What
   happened?

*— Explainer video is shown here (2–3 minutes). —*

## C. Buyer track (anyone who trades, or answered yes to 4 or 5)

9. In your own words: what would you be buying, and what is the most you could lose?
   *(Tests whether the product is understood — note mistakes, don't correct them until after.)*
10. Today's terms on one vault: a 3-day call, strike 3 % above spot; the auction starts at 2.80 %
    of notional and falls to 0.55 % over 45 minutes. At what price would you buy, if any? If none,
    why not?
11. The auction runs for 45 minutes, a few times a week. Would you realistically be there when it
    opens? What would get you there?
12. If you tried the app before this call: where did you get stuck, or what made you stop?
13. On mainnet with real XLM, what size would you buy in a typical week? *0 · <100 XLM ·
    100–1 000 · 1 000–10 000 · >10 000*
14. What would have to be true for you to place a bid next week on testnet?

## D. Depositor track (anyone who holds XLM, or answered 7)

15. In your own words: what do you give up by depositing, and what do you get?
16. A deposit is locked from one auction to the end of that round (3 or 7 days). Is that
    acceptable? What would be too long?
17. If you deposit while a round is running, your deposit waits, and after the round ends you have
    to come back and press "collect" once. Would you remember? What would remind you?
18. Nobody — including us — can freeze, redirect or delay your withdrawal. How much does that
    matter to you compared with yield? *Deciding factor · Nice to have · Don't care*
19. On mainnet with real XLM, how much would you deposit? *0 · <1 000 XLM · 1 000–10 000 ·
    10 000–100 000 · >100 000*

## E. Close (everyone)

20. What is the single biggest reason you would **not** use this?
21. Who else should we talk to?
22. Would you like to (a) join the mainnet waitlist with a stated size, (b) try a testnet bid or
    deposit with us in a recorded session, (c) neither?

## Summary template (one per participant, published anonymised)

```
ID:            B-03 / D-07 (B = buyer track, D = depositor track, BD = both)
Date, format:  2026-12-04, written form | call
Profile:       answers 1–4 in one line, no identifying detail
Today:         what they actually do (B)
Understood?:   yes / partly / no — and the specific misunderstanding
Price view:    the price they named, or the reason for none (C10)
Access:        would they be there for the window? what would get them there (C11)
Stuck at:      anything from C12 / D17
Trust:         D18 answer, one quote if useful
Size:          stated mainnet size (C13 / D19)
Biggest no:    E20, verbatim if possible
Next:          waitlist / user test / none
```

The questions map to the hypotheses in the customer development plan: H1 (a buyer exists above the
floor) → 10, 13; H2 (retail rather than desk) → 1, 2, 5; H3 (access, not price) → 10, 11, 12, 14;
H4 (holders deposit for a premium) → 7, 15, 19; H5 (trustlessness matters) → 8, 18; H6 (the
collect step is understood) → 17.
