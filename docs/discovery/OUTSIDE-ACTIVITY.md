# Outside activity in month 2

Every testnet deposit and bid in month 2 (23 November → 22 December 2026) that did not come from the
project's own accounts, with a link to each transaction. Testnet only: no real funds.

Activity falls into four groups, and only the first counts as outside use:

| Group | Addresses | What they did | Counted as outside use? |
|---|---|---|---|
| [People outside the team](#1--people-outside-the-team) | 4 | 13 deposits (17,710 XLM), 8 bids, 2 collected waiting deposits, 1 withdrawal request | yes |
| [People from the founder's circle](#2--people-from-the-founders-circle) | 6 | 12 deposits (188 XLM), 10 bids | no (see below) |
| [Our own, with a borrowed key](#3--our-own-with-a-borrowed-key) | 1 | 3 bids on 9 December | no, our own |
| [Testing](#4--testing) | 130 | load testing on 7 rounds | no, our own |

The [status page](https://antaresfinance.vercel.app/app/status/) labels a fill "self" only for the four
long-lived accounts in [deployments/self-addresses.json](../../deployments/self-addresses.json), so it
shows groups 2–4 as "outside". This page is the breakdown behind that label.

## 1 · People outside the team

Four addresses the project does not control. All their month-2 activity was on 2 December, when they
placed the first outside bids the auctions have had (rounds 67 on aXLM-E, 120 on aXLM-C and 100 on
aXLM-A). Three of them (`GC2XHP…`, `GCYLLS…`, `GCQCMG…`) had deposited in August; `GC2XHP…` and
`GCQCMG…` collected those long-waiting deposits on 2 December, the day after the collect-deposit prompt
shipped. Bid amounts are the size asked for, in XLM of options.

| Time (UTC) | Address | Action | Vault | Amount (XLM) | Transaction |
|---|---|---|---|---|---|
| 2026-12-02 10:58 | `GDWDVZ…BZVN` | deposit | aXLM-C (3-day) | 6,104 | [fd6fae87…](https://stellar.expert/explorer/testnet/tx/fd6fae87f5f489e67a070eeb189e2a2b8e41211b051d1dc63adc88f35372a1a0) |
| 2026-12-02 10:58 | `GDWDVZ…BZVN` | deposit | aXLM-E (3-day) | 571 | [f8596d06…](https://stellar.expert/explorer/testnet/tx/f8596d06d472e48b14f381d030f742ae1faeb163af562efcbceddcbc9bdf5f47) |
| 2026-12-02 19:18 | `GDWDVZ…BZVN` | bid | aXLM-E (3-day) | 200 | [0961fd6c…](https://stellar.expert/explorer/testnet/tx/0961fd6cebeb1dca2895c9797dc795bcfdc78869ba30c4620b175462c9d47bf0) |
| 2026-12-02 19:19 | `GDWDVZ…BZVN` | bid | aXLM-E (3-day) | 399 | [76791747…](https://stellar.expert/explorer/testnet/tx/7679174700f375935febad39205e91099875f077263616182a1222e8a1099836) |
| 2026-12-02 19:21 | `GDWDVZ…BZVN` | bid | aXLM-C (3-day) | 2,000 | [8b079202…](https://stellar.expert/explorer/testnet/tx/8b079202ff613ba0dc590a0816b339876eb1847dbfe5aadf6d33a4a6e8e1d131) |
| 2026-12-02 19:46 | `GDWDVZ…BZVN` | deposit | aXLM-A (7-day) | 1,800 | [4f21566a…](https://stellar.expert/explorer/testnet/tx/4f21566a43c26eac20fff08baa19aa96ce0c600dc04ff39fc8f26e7490bbea94) |
| 2026-12-02 19:47 | `GDWDVZ…BZVN` | bid | aXLM-E (3-day) | 1,753.6 | [000521c3…](https://stellar.expert/explorer/testnet/tx/000521c33c8013e88222ad81758d3955f2a469107ad1124c035c28c6df9c4e0d) |
| 2026-12-02 20:21 | `GDWDVZ…BZVN` | open auction (anyone may) | aXLM-A (7-day) |  | [298c737f…](https://stellar.expert/explorer/testnet/tx/298c737f63f29fc12a042d0addfa1cb69c1b9fe6ee78b405515c4af9810e70c3) |
| 2026-12-02 20:21 | `GDWDVZ…BZVN` | bid | aXLM-A (7-day) | 1,200 | [4a27b676…](https://stellar.expert/explorer/testnet/tx/4a27b6762602b5a74dc2b699b07806827518c028da5ee7218dd6fc780ba0481e) |
| 2026-12-02 10:50 | `GC2XHP…R35C` | collect waiting deposit | aXLM-E (3-day) |  | [d51182cb…](https://stellar.expert/explorer/testnet/tx/d51182cbb52f5eb75985097eb3886509eaeabab0de26151e2851aff122b994c1) |
| 2026-12-02 10:50 | `GC2XHP…R35C` | deposit | aXLM-E (3-day) | 203 | [9df99a7f…](https://stellar.expert/explorer/testnet/tx/9df99a7f19b1d855006b67fcd6c0a5bbaff77d6dd52addd264d81c53c999c4d0) |
| 2026-12-02 10:51 | `GC2XHP…R35C` | deposit | aXLM-C (3-day) | 123 | [44915e00…](https://stellar.expert/explorer/testnet/tx/44915e00ffc7065d8d5eb49b4456d13e2fc5ff6a0d3129d83deadf2a55dcc43e) |
| 2026-12-02 10:51 | `GC2XHP…R35C` | deposit | aXLM-A (7-day) | 132 | [5417552b…](https://stellar.expert/explorer/testnet/tx/5417552bc5b6a7d4cc363e5672319ae318b0cf683af91bd83eb46872c977948a) |
| 2026-12-02 10:52 | `GC2XHP…R35C` | deposit | aXLM-E (3-day) | 20 | [f2ca2538…](https://stellar.expert/explorer/testnet/tx/f2ca25381e99f0c852759280018bceba5082dd4488d64de9047b2fb2c851df52) |
| 2026-12-02 10:53 | `GC2XHP…R35C` | request withdrawal | aXLM-E (3-day) |  | [b1256f90…](https://stellar.expert/explorer/testnet/tx/b1256f9090c81df8104ecbbe3c5b7a829fa733e909901112d35a0c6c0cc9c10f) |
| 2026-12-02 10:54 | `GC2XHP…R35C` | deposit | aXLM-A (7-day) | 2,351 | [71e94753…](https://stellar.expert/explorer/testnet/tx/71e9475353532b6b66af5ced017ede19c23054ad8ac425f7b3b78586536e1e79) |
| 2026-12-02 19:27 | `GC2XHP…R35C` | bid | aXLM-E (3-day) | 3,000 | [5203d6cc…](https://stellar.expert/explorer/testnet/tx/5203d6cc112562a1e4a0bde78cb272cbc164531a79609e1d2b07dcc130a1ec0a) |
| 2026-12-02 19:42 | `GC2XHP…R35C` | deposit | aXLM-A (7-day) | 1,099 | [af95fdb3…](https://stellar.expert/explorer/testnet/tx/af95fdb316a8f1cf658c8206858178bb1d1ccc6358519a0e9116f1f33f9919c7) |
| 2026-12-02 19:31 | `GCYLLS…DOBW` | bid | aXLM-E (3-day) | 100 | [917fae14…](https://stellar.expert/explorer/testnet/tx/917fae14c7e861093f848dd61d1181c4fafbf9d13c14dc93b2b6958c55a60478) |
| 2026-12-02 10:47 | `GCQCMG…7PRI` | collect waiting deposit | aXLM-E (3-day) |  | [55b68e84…](https://stellar.expert/explorer/testnet/tx/55b68e8415ef1f69c43f01f340341818c63e4fdd71ce03ccfd7b2c4a3fe6bdb1) |
| 2026-12-02 10:47 | `GCQCMG…7PRI` | deposit | aXLM-E (3-day) | 1,097 | [77c68079…](https://stellar.expert/explorer/testnet/tx/77c680797192cc4a1b6fc698c619834798ab02107f85842063da63a0fc02945d) |
| 2026-12-02 10:48 | `GCQCMG…7PRI` | deposit | aXLM-A (7-day) | 1,905 | [4b4e19e6…](https://stellar.expert/explorer/testnet/tx/4b4e19e693e6a6b37684e8e0bf5816fc0f878f4a9b30aa8e74cd94f04962b255) |
| 2026-12-02 10:48 | `GCQCMG…7PRI` | deposit | aXLM-C (3-day) | 305 | [db510e74…](https://stellar.expert/explorer/testnet/tx/db510e74e66dac51a84b16b41371c6b17d28fa28f315dfca29e1a77ad3330b0c) |
| 2026-12-02 19:33 | `GCQCMG…7PRI` | bid | aXLM-E (3-day) | 900 | [71e100e1…](https://stellar.expert/explorer/testnet/tx/71e100e1f6c0ecf5fcb044392a4f7453bef8147885f72d7cb9f3d8649c6c2088) |
| 2026-12-02 19:41 | `GCQCMG…7PRI` | deposit | aXLM-A (7-day) | 2,000 | [19052be2…](https://stellar.expert/explorer/testnet/tx/19052be2b99098e3acbede1d80f5393b589b5fe075604701d7f0e79c60c2fd4c) |

## 2 · People from the founder's circle

Six addresses created on 2 December within 25 seconds of each other and used together: people from
the founder's circle trying the app, at least partly by script. They are outside the team, but small,
coordinated, and not independent, so they are not counted as outside use or demand.

| Time (UTC) | Address | Action | Vault | Amount (XLM) | Transaction |
|---|---|---|---|---|---|
| 2026-12-02 11:28 | `GB3FWV…L5ID` | deposit | aXLM-E (3-day) | 10 | [5274a9b7…](https://stellar.expert/explorer/testnet/tx/5274a9b788928ddff7085ad52232dbc6a14b4e5d379e028b038ed93b52af76b4) |
| 2026-12-02 19:59 | `GB3FWV…L5ID` | deposit | aXLM-A (7-day) | 10 | [210bd6ac…](https://stellar.expert/explorer/testnet/tx/210bd6ac05325d11a4e14f4fef93d4c919fcf52e74117740cf7957fbd1c8d17d) |
| 2026-12-02 11:28 | `GAEGUI…BZDM` | deposit | aXLM-E (3-day) | 20 | [2481672a…](https://stellar.expert/explorer/testnet/tx/2481672a648e88a4f76327df4aeac1d81cd7c5e5c2263f8d9d1a3a5628f7e564) |
| 2026-12-02 19:45 | `GAEGUI…BZDM` | bid | aXLM-E (3-day) | 251 | [9a4c18bb…](https://stellar.expert/explorer/testnet/tx/9a4c18bbc02c88aa83d4d9708a987972ecd17cd5590d7a83a73a0f17e55c9c7e) |
| 2026-12-02 20:02 | `GAEGUI…BZDM` | deposit | aXLM-A (7-day) | 20 | [898d2eaf…](https://stellar.expert/explorer/testnet/tx/898d2eaf22ce8fda4e6da9a92c536f25a0d3352d659b4419d7f8bf1e06c9f466) |
| 2026-12-02 20:56 | `GAEGUI…BZDM` | bid | aXLM-A (7-day) | 1,323 | [e6063af6…](https://stellar.expert/explorer/testnet/tx/e6063af6de13031facf201aa1614ebd0de78ead5a39c4ff816e02761f14a7ae4) |
| 2026-12-02 11:28 | `GBLH45…5PW6` | deposit | aXLM-E (3-day) | 20 | [0f0b905b…](https://stellar.expert/explorer/testnet/tx/0f0b905b9c2cd59997dcc519c1f9a357c3d013c50a50e5c686ae0923672bb2d8) |
| 2026-12-02 19:41 | `GBLH45…5PW6` | bid | aXLM-E (3-day) | 256 | [1e8605d8…](https://stellar.expert/explorer/testnet/tx/1e8605d897f130d03ab441dd10a5fd7ba946a764fcfa7d4ea2699fe0d7bd3789) |
| 2026-12-02 20:10 | `GBLH45…5PW6` | deposit | aXLM-A (7-day) | 20 | [e59dd52b…](https://stellar.expert/explorer/testnet/tx/e59dd52b90354affc7f3a245d3c096c7a8aad9e9d3c9508f0e860d1f63ae62f4) |
| 2026-12-02 20:49 | `GBLH45…5PW6` | bid | aXLM-A (7-day) | 1,170 | [e588286c…](https://stellar.expert/explorer/testnet/tx/e588286cfe81366d1f16091892cacb0091b2bbf09ff14af04eb077bf3038e040) |
| 2026-12-02 20:55 | `GBLH45…5PW6` | bid | aXLM-A (7-day) | 1,170 | [be151bcf…](https://stellar.expert/explorer/testnet/tx/be151bcf13a05e19d2f00868b856557ce0e6c10c380789740ee5a7829c0d0b05) |
| 2026-12-02 11:28 | `GAONY3…FYZY` | deposit | aXLM-E (3-day) | 20 | [67735096…](https://stellar.expert/explorer/testnet/tx/67735096dcc82e01d6407c8fb74d0810aea9f040e072218c2bf8459eb2fa4892) |
| 2026-12-02 20:04 | `GAONY3…FYZY` | deposit | aXLM-A (7-day) | 20 | [689418c6…](https://stellar.expert/explorer/testnet/tx/689418c69168d5799d84f9475bd9873946e4b882386d23dd2aa63da666d59fd8) |
| 2026-12-02 20:55 | `GAONY3…FYZY` | bid | aXLM-A (7-day) | 1,292 | [fbeb3cb6…](https://stellar.expert/explorer/testnet/tx/fbeb3cb61dc62459743e53e197cac063daf7c28f87d2d7dd314b1978581cbe76) |
| 2026-12-02 20:59 | `GAONY3…FYZY` | bid | aXLM-A (7-day) | 1,292 | [99b8c276…](https://stellar.expert/explorer/testnet/tx/99b8c276f6c4c87587dda9d97df6e8a303d0418719b2b967902b318eff3c8f21) |
| 2026-12-02 11:28 | `GAY54K…EJNA` | deposit | aXLM-E (3-day) | 14 | [e34561cd…](https://stellar.expert/explorer/testnet/tx/e34561cd4726a939fe5dc2045d8c123ba6610c23823935f395e08618eadd2bd9) |
| 2026-12-02 19:41 | `GAY54K…EJNA` | bid | aXLM-E (3-day) | 248 | [bffe3416…](https://stellar.expert/explorer/testnet/tx/bffe3416d509684d1098ab5e23b16cc4be99ed6190b87a0f4faaf664cd456de6) |
| 2026-12-02 20:11 | `GAY54K…EJNA` | deposit | aXLM-A (7-day) | 14 | [235a25a3…](https://stellar.expert/explorer/testnet/tx/235a25a3891d1a4fcb7a54d93f2b66683fe2875274e16c0af70f6b473029fa77) |
| 2026-12-02 20:52 | `GAY54K…EJNA` | bid | aXLM-A (7-day) | 2,154 | [464b3971…](https://stellar.expert/explorer/testnet/tx/464b3971bfea6094ea612931c17ff7c7ea7685f6fb380a46c324339b800c4136) |
| 2026-12-02 19:05 | `GARTUX…KUNB` | deposit | aXLM-E (3-day) | 10 | [ea23ecf0…](https://stellar.expert/explorer/testnet/tx/ea23ecf05fec5efc4061d4ff5e3e6f03639ce467a2de1aa42c95c8f1b25ae068) |
| 2026-12-02 20:00 | `GARTUX…KUNB` | deposit | aXLM-A (7-day) | 10 | [91ccd2a6…](https://stellar.expert/explorer/testnet/tx/91ccd2a620ef6e3e9a2ec96f93d54e4dc15c3ffb6ef070baa97ceaa2b932e01d) |
| 2026-12-02 21:00 | `GARTUX…KUNB` | bid | aXLM-A (7-day) | 297.78 | [6c62dfc2…](https://stellar.expert/explorer/testnet/tx/6c62dfc235446cc8859fe57759621c455e513ff0ebb49c4ec5cb4daca8a899a5) |

## 3 · Our own, with a borrowed key

The owner of `GDWDVZ…` (group 1) lent its key to the founder from the evening of 8 December to the
afternoon of 9 December. The three bids below, on aXLM-C round 146, were made by the founder while
recording the [explainer video](https://youtu.be/kOTdbJE6Sh8), so they count as our own. That round's
fills on the status page are these bids.

| Time (UTC) | Address | Action | Vault | Amount (XLM) | Transaction |
|---|---|---|---|---|---|
| 2026-12-09 11:49 | `GDWDVZ…BZVN` | bid | aXLM-C (3-day) | 1,000 | [fd87df13…](https://stellar.expert/explorer/testnet/tx/fd87df1379eebd175e92837a94130a3877d3c1a40dd045c510be50e3628b4389) |
| 2026-12-09 11:50 | `GDWDVZ…BZVN` | bid | aXLM-C (3-day) | 6,185.5 | [8bda8925…](https://stellar.expert/explorer/testnet/tx/8bda89259158a7231afb9634c540c8d7b575065296b28a5c3887ca384a9912fb) |
| 2026-12-09 12:05 | `GDWDVZ…BZVN` | bid | aXLM-C (3-day) | 100 | [47bbd862…](https://stellar.expert/explorer/testnet/tx/47bbd8623c6d6db0e5a142326f6df4d80f8f4c089fe063adcbcb8c3bb80b84e6) |

## 4 · Testing

Load testing by the project: 130 throwaway wallets deposited, bid and withdrew on seven rounds to
exercise the auction, settlement and withdrawal paths under many participants. None of it is demand.

| Vault | Round | Auction opened (UTC) |
|---|---|---|
| aXLM-E (3-day) | 90 | 2026-12-08 23:00 |
| aXLM-A (7-day) | 109 | 2026-12-11 20:00 |
| aXLM-E (3-day) | 110 | 2026-12-14 15:30 |
| aXLM-C (3-day) | 163 | 2026-12-14 15:30 |
| aXLM-E (3-day) | 126 | 2026-12-19 15:30 |
| aXLM-C (3-day) | 179 | 2026-12-19 15:30 |
| aXLM-A (7-day) | 113 | 2026-12-19 15:30 |

## How this list was made

The four groups cover every address, other than our own four, that called a vault in month 2. The callers came from each vault's
event history on [stellar.expert](https://stellar.expert/explorer/testnet/contract/CCYAHS4DJLGNDU7GTSDUJL4ZZ2X6VZI7IPHJM2W2SNVA6RDALEALBVEA)
(the public RPC keeps only the last seven days), and each address's calls from Horizon
(`/accounts/<address>/operations`). Failed transactions are left out.
