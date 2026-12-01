/**
 * The status page's index: one row per round, our own fills labelled as ours, and a write that
 * rebuilds from the dated files rather than trusting what it wrote last time.
 */
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import type { EpochEvidence, EvidenceFile } from "../evidence.ts";
import { buildIndex, PASS_HISTORY, writeIndex } from "../index-file.ts";

const SELF = "GSELF";

function epoch(over: Partial<EpochEvidence>): EpochEvidence {
  return {
    vault: "CA",
    round: 1,
    outcome: "Lapsed",
    openedAt: 1000,
    expiry: 5000,
    closedAt: 3700,
    txHashes: ["open", "close"],
    events: [],
    fills: [],
    sigmaRealized: null,
    historyGaps: { missedLedgers: 0, skipped: [], complete: true },
    ...over,
  };
}

const file = (epochs: EpochEvidence[]): EvidenceFile => ({
  _what: "",
  network: "testnet",
  date: "x",
  epochs,
});

test("fills are labelled self or outside, and only a sold round has a close delay", () => {
  const sold = epoch({
    round: 2,
    outcome: "Settled",
    closedAt: 5300,
    fills: [
      { bidder: SELF, notional: "1", premium: "2", txHash: "f1" },
      { bidder: "GOTHER", notional: "3", premium: "4", txHash: "f2" },
    ],
  });
  const idx = buildIndex([file([epoch({}), sold])], "testnet", new Set([SELF]), [], 9000);
  assert.deepEqual(
    idx.rounds.map((r) => [r.round, r.closeDelay, r.closeTx]),
    [
      [2, 300, "close"],
      [1, null, "close"],
    ],
    "newest close first",
  );
  assert.deepEqual(
    idx.rounds[0]!.fills.map((f) => f.who),
    ["self", "outside"],
  );
});

test("the pass history appends this pass, drops anything not before it, and stays bounded", () => {
  const old = Array.from({ length: PASS_HISTORY + 5 }, (_, i) => i);
  const idx = buildIndex([], "testnet", new Set(), [...old, 99_999], 1_000);
  assert.equal(idx.passes.length, PASS_HISTORY);
  assert.equal(idx.passes.at(-1), 1_000);
  assert.ok(!idx.passes.includes(99_999), "a time after this pass is not history");
});

test("writeIndex reads only this network's dated files and keeps the pass history across writes", () => {
  const root = mkdtempSync(join(tmpdir(), "idx-"));
  writeFileSync(join(root, "2026-11-30-testnet.json"), JSON.stringify(file([epoch({})])));
  writeFileSync(join(root, "2026-11-30-mainnet.json"), JSON.stringify(file([epoch({ round: 9 })])));
  assert.equal(writeIndex(root, "testnet", new Set(), 100), 1);
  assert.equal(writeIndex(root, "testnet", new Set(), 200), 1);
  const written = JSON.parse(readFileSync(join(root, "index.json"), "utf8")) as { passes: number[] };
  assert.deepEqual(written.passes, [100, 200]);
});
