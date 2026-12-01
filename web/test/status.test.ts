/**
 * What the status page claims about the keeper's punctuality and about who bought.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { keeperTiming, parseIndex, tallyByVault, type StatusRound } from "../lib/status.ts";

const NOW = 1_800_000_000;
const DAY = 86_400;

test("a pass in every ten-minute slot is 100% delivered with ten-minute gaps", () => {
  const passes = Array.from({ length: 144 }, (_, i) => NOW - DAY + 300 + i * 600);
  const t = keeperTiming(passes, NOW);
  assert.equal(t.deliveredShare, 1);
  assert.equal(t.passes, 144);
  assert.ok(t.worstGap <= 600);
});

test("the gap to the window's edges counts, so a keeper that stopped looks stopped", () => {
  const t = keeperTiming([NOW - DAY + 60], NOW);
  assert.equal(t.worstGap, DAY - 60);
  assert.equal(t.lastPassAgo, DAY - 60);
  assert.equal(t.deliveredShare, 1 / 144);
});

test("no passes: nothing delivered, one gap the length of the window", () => {
  const t = keeperTiming([], NOW);
  assert.deepEqual([t.passes, t.deliveredShare, t.worstGap, t.lastPassAgo], [0, 0, DAY, null]);
});

function round(over: Partial<StatusRound>): StatusRound {
  return {
    vault: "A",
    round: 1,
    outcome: "Lapsed",
    openedAt: 0,
    expiry: 0,
    closedAt: 0,
    closeDelay: null,
    closeTx: null,
    fills: [],
    complete: true,
    ...over,
  };
}

test("tallies keep self and outside fills apart, and the median delay counts sold rounds only", () => {
  const fill = (who: "self" | "outside") => ({ bidder: "G", who, notional: "1", premium: "1", txHash: "t" });
  const [a] = tallyByVault([
    round({ outcome: "Settled", closeDelay: 30, fills: [fill("self")] }),
    round({ outcome: "Settled", closeDelay: 900, fills: [fill("outside")] }),
    round({ outcome: "Settled", closeDelay: 60 }),
    round({}),
    round({ outcome: "Unresolved" }),
  ]);
  assert.deepEqual(a, {
    vault: "A",
    rounds: 5,
    sold: 3,
    lapsed: 1,
    other: 1,
    selfFills: 1,
    outsideFills: 1,
    medianCloseDelay: 60,
  });
});

test("parseIndex refuses a file that is not an index, and drops malformed rows", () => {
  assert.throws(() => parseIndex(null));
  assert.throws(() => parseIndex({ generatedAt: 1 }));
  const i = parseIndex({ generatedAt: 1, passes: [1, "x"], rounds: [round({}), { vault: 3 }] });
  assert.deepEqual([i.passes, i.rounds.length, i.network], [[1], 1, "testnet"]);
});
