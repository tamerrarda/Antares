/**
 * The fleet-wide "next auction" answer. The trap is the same one `phase.test.ts` guards: a live
 * round's `next_open_at` belongs to the round before and is in the past, so reading it outside a
 * finalized `Idle` would announce an auction that already happened.
 */
import type { EpochInfo, Phase } from "@antares/bindings";
import assert from "node:assert/strict";
import { test } from "node:test";

import { auctionOf, nextAuction } from "../lib/next-auction.ts";

const NOW = 1_800_000_000;
const GAP = 7_200;

function epoch(over: Partial<EpochInfo> & { phase: Phase }): EpochInfo {
  return {
    round: 12,
    outcome_pending: false,
    opened_at: BigInt(NOW - 3600),
    auction_end: BigInt(NOW + 900),
    expiry: BigInt(NOW + 259_200),
    next_open_at: BigInt(NOW - 7200), // stale on purpose, as on a live round
    last_finalize_time: 0n,
    notional_offered: 0n,
    notional_sold: 0n,
    premium_collected: 0n,
    current_premium_bps: 0,
    strike: 0n,
    open_twap: 0n,
    locked_assets: 0n,
    shares_outstanding: 0n,
    last_pps: 0n,
    void_available_at: 0n,
    params: { min_idle_gap: BigInt(GAP) } as EpochInfo["params"],
    ...over,
  };
}

const auction = { tag: "Auction" } as Phase;
const active = { tag: "Active" } as Phase;
const idle = { tag: "Idle" } as Phase;

test("a running auction is live and ends at the contract's auction_end", () => {
  assert.deepEqual(auctionOf("A", epoch({ phase: auction })), {
    kind: "live",
    vaultId: "A",
    endsAt: NOW + 900,
  });
});

test("a running round projects expiry + min_idle_gap, marked as an estimate, never the stale next_open_at", () => {
  const a = auctionOf("A", epoch({ phase: active }));
  assert.deepEqual(a, { kind: "opens", vaultId: "A", at: NOW + 259_200 + GAP, estimated: true });
});

test("a finalized Idle vault gives next_open_at as a floor, not an estimate", () => {
  const a = auctionOf("A", epoch({ phase: idle, next_open_at: BigInt(NOW + 600) }));
  assert.deepEqual(a, { kind: "opens", vaultId: "A", at: NOW + 600, estimated: false });
});

test("an auction that just lapsed is Idle with outcome_pending: projected from auction_end", () => {
  const a = auctionOf("A", epoch({ phase: idle, outcome_pending: true, auction_end: BigInt(NOW - 60) }));
  assert.deepEqual(a, { kind: "opens", vaultId: "A", at: NOW - 60 + GAP, estimated: true });
});

test("across the fleet a live auction wins over any opening, and the earliest opening wins otherwise", () => {
  const rows = [
    { vaultId: "A", epoch: epoch({ phase: idle, next_open_at: BigInt(NOW + 60) }) },
    { vaultId: "C", epoch: epoch({ phase: auction }) },
    { vaultId: "E", epoch: null },
  ];
  assert.equal(nextAuction(rows)?.vaultId, "C");

  const quiet = [
    { vaultId: "A", epoch: epoch({ phase: active }) },
    { vaultId: "C", epoch: epoch({ phase: idle, next_open_at: BigInt(NOW + 3600) }) },
  ];
  assert.deepEqual(nextAuction(quiet), { kind: "opens", vaultId: "C", at: NOW + 3600, estimated: false });
});

test("no readable vault means no answer, not a made-up one", () => {
  assert.equal(nextAuction([{ vaultId: "A", epoch: null }]), null);
});
