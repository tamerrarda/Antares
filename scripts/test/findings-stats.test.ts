/**
 * The findings note's numbers: what a round offered, and what a buyer would have expected to make.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { fairValueBps } from "../check-params.ts";
import { edgeUsd, offerOf, sigmaRange, summarise } from "../findings-stats.ts";

const opened = {
  name: "epoch_opened",
  round: 2,
  strike: "2040000", // 0.204 USD
  openTwap: "2000000", // 0.200 USD → 2 % above spot
  openedAt: 1_000_000,
  expiry: 1_000_000 + 3 * 86_400,
  notionalOffered: "10000000000", // 1 000 XLM
  premiumStartBps: 325,
  premiumFloorBps: 72,
};

const epoch = (over: Record<string, unknown> = {}) => ({
  vault: "CA",
  round: 2,
  outcome: "Lapsed",
  openedAt: 1_000_000,
  fills: [
    { bidder: "GSELF", notional: "10000000000", txHash: "a" },
    { bidder: "GOTHER", notional: "10000000000", txHash: "b" },
  ],
  events: [opened],
  ...over,
});

test("an offer is read from the round's opening event, with the strike as it actually came out", () => {
  const o = offerOf(epoch(), new Set(["GSELF"]))!;
  assert.equal(o.tenorSeconds, 3 * 86_400);
  assert.ok(Math.abs(o.strikeBpsOtm - 200) < 1e-6);
  assert.equal(o.notionalXlm, 1000);
  assert.equal(o.spotUsd, 0.2);
  assert.deepEqual(
    o.fills.map((f) => f.who),
    ["self", "outside"],
  );
});

test("a round the keeper did not see open has no offer, rather than a made-up one", () => {
  assert.equal(offerOf(epoch({ events: [] }), new Set()), null);
});

test("edge is fair value minus price, times the offer's dollar value", () => {
  const o = offerOf(epoch(), new Set())!;
  const fair = fairValueBps(200, 3 * 86_400, 0.6);
  // 1 000 XLM × $0.20 = $200 of notional.
  assert.ok(Math.abs(edgeUsd(o, 0.6, 72) - (200 * (fair - 72)) / 10_000) < 1e-9);
  assert.ok(edgeUsd(o, 0.6, 325) < 0, "paying the opening price above fair value is a negative edge");
});

test("σ is reported as the lowest and highest of the windows the closes can cover", () => {
  const closes = Array.from({ length: 100 }, (_, i) => 0.2 * Math.exp(0.02 * Math.sin(i)));
  const s = sigmaRange(closes);
  assert.deepEqual(
    s.windows.map((w) => w.days),
    [30, 60, 90],
  );
  assert.equal(s.low, Math.min(...s.windows.map((w) => w.sigma)));
  assert.equal(s.high, Math.max(...s.windows.map((w) => w.sigma)));
  assert.throws(() => sigmaRange(closes.slice(0, 10)));
});

test("the summary counts outcomes and keeps our fills apart from outside ones", () => {
  const offers = [
    offerOf(epoch(), new Set(["GSELF"]))!,
    offerOf(epoch({ outcome: "Settled", round: 3 }), new Set(["GSELF"]))!,
  ];
  const s = summarise("CA", "3-day · 2%", 3, offers, { low: 0.5, high: 0.7 });
  assert.deepEqual(s.outcomes, { Lapsed: 1, Settled: 1 });
  assert.equal(s.withOffer, 2);
  assert.equal(s.rounds, 3);
  assert.deepEqual([s.selfFills, s.outsideFills], [2, 2]);
  assert.ok(s.edgeAtFloorUsd.low < s.edgeAtFloorUsd.high, "more volatility, more value to the buyer");
});
