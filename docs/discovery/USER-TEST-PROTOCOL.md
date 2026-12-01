# Moderated user test protocol

Five or more recorded sessions on Stellar testnet: two or three on the app as it was at the start
of month 2 (baseline), and three or more after the changes. The point is to separate "nobody wants
this" from "nobody could work out how to do it".

## Setup

- Participant uses **their own** browser and Freighter wallet on testnet. If they have none, the
  first task is installing it, and the time it takes is recorded too.
- Testnet XLM from Friendbot (`https://friendbot.stellar.org/?addr=<address>`), funded by the
  participant, not by us.
- The session is scheduled so an auction is live, or opens within its first 15 minutes. The status
  page shows the next opening.
- Screen and voice recorded with consent. The published version blurs the wallet address.

## Moderator rules

Ask the participant to think aloud. Do not help unless they have been stuck for two minutes, and
mark the moment you do: an assisted task is a failed task. Never explain the product before task 1.

## Tasks

| # | Task (read out as written) | Success = |
|---|---|---|
| 1 | "Open the app. Tell me what you think this is for." | describes either side correctly in their words |
| 2 | "Find out when you could next buy an option." | names the time of the next auction or sees it is live |
| 3 | "Put 100 testnet XLM into a vault." | deposit transaction confirmed |
| 4 | "If your deposit is waiting, find out what you need to do next." | names the collect step and when |
| 5 | "Buy an option for the smallest size the auction allows." (100 XLM notional) | bid transaction confirmed |
| 6 | "Before you confirm: what is the most you could lose on this?" | says the premium, and only the premium |
| 7 | "Find your position and tell me what happens at expiry." | finds it and describes the payout rule |

## Recorded per session

Time per task, success / assisted / failed, the exact words at each point of confusion, the
transaction hashes for tasks 3 and 5, and a final question: *"What would stop you from doing this
with real XLM?"*

## Output

One row per session in the findings note, with a link to the recording and the explorer links.
