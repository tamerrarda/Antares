/**
 * `evidence/index.json`: one small file a browser can read instead of every dated evidence file.
 *
 * The dated files carry everything (events, σ series, every tx hash) and grow without bound; the
 * public status page needs one row per round and nothing else. It also needs to know which fills
 * came from us. Our own bidder is how the auction was tested, and a page that counted it as demand
 * would be making a claim the chain does not support. So each fill is labelled `self` or `outside`
 * against a public list of our own addresses kept on `main`, and every row carries its transaction
 * hashes so a reader can check the label on an explorer instead of trusting it.
 *
 * It also keeps the timestamps of the last {@link PASS_HISTORY} passes, which is the only record
 * of *when the keeper actually ran* that lives beside the evidence rather than in GitHub's run list.
 *
 * Derived, never authoritative: deleting it loses nothing, and the next pass rebuilds it from the
 * dated files. Writing it must never fail a pass, which is the caller's job to enforce.
 */
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import type { EpochEvidence, EvidenceFile } from "./evidence.ts";

/** About two days at a ten-minute cadence. */
export const PASS_HISTORY = 288;

export interface IndexFill {
  readonly bidder: string;
  readonly who: "self" | "outside";
  readonly notional: string;
  readonly premium: string;
  readonly txHash: string;
}

export interface IndexRound {
  readonly vault: string;
  readonly round: number;
  readonly outcome: string;
  readonly openedAt: number;
  readonly expiry: number;
  readonly closedAt: number;
  /**
   * Seconds from expiry to the close, for a round that sold. `null` for any other outcome: a round
   * that lapsed closes at the end of its auction, long before expiry, and has no lateness to report.
   */
  readonly closeDelay: number | null;
  /** The last transaction of the round, which is the one that closed it. */
  readonly closeTx: string | null;
  readonly fills: readonly IndexFill[];
  /** False when the keeper could not see the whole round; the dated file says what is missing. */
  readonly complete: boolean;
}

export interface IndexFileShape {
  readonly _what: string;
  readonly network: string;
  readonly generatedAt: number;
  /** Unix seconds of recent passes, oldest first. */
  readonly passes: readonly number[];
  /** Newest close first. */
  readonly rounds: readonly IndexRound[];
}

const WHAT =
  "One row per closed round, derived from the dated evidence files beside it and rebuilt on every " +
  "keeper pass. Fills are labelled self or outside against deployments/self-addresses.json on main; " +
  "every row carries its transaction hashes so the label can be checked on an explorer.";

export function roundRow(e: EpochEvidence, self: ReadonlySet<string>): IndexRound {
  return {
    vault: e.vault,
    round: e.round,
    outcome: e.outcome,
    openedAt: e.openedAt,
    expiry: e.expiry,
    closedAt: e.closedAt,
    closeDelay: e.outcome === "Settled" ? e.closedAt - e.expiry : null,
    closeTx: e.txHashes.at(-1) ?? null,
    fills: e.fills.map((f) => ({
      bidder: f.bidder,
      who: self.has(f.bidder) ? "self" : "outside",
      notional: f.notional,
      premium: f.premium,
      txHash: f.txHash,
    })),
    complete: e.historyGaps.complete,
  };
}

/** Pure: the index from the dated files' contents, the previous pass history and this pass's time. */
export function buildIndex(
  files: readonly EvidenceFile[],
  network: string,
  self: ReadonlySet<string>,
  previousPasses: readonly number[],
  now: number,
): IndexFileShape {
  const rounds = files
    .flatMap((f) => f.epochs)
    .map((e) => roundRow(e, self))
    .sort((a, b) => b.closedAt - a.closedAt || a.vault.localeCompare(b.vault));
  const passes = [...previousPasses.filter((t) => t < now), now].slice(-PASS_HISTORY);
  return { _what: WHAT, network, generatedAt: now, passes, rounds };
}

/** The public list on `main`: `{ "addresses": [{ "address": "G…", "role": "…" }] }`. */
export function readSelfAddresses(path: string): Set<string> {
  const parsed = JSON.parse(readFileSync(path, "utf8")) as { addresses?: { address?: unknown }[] };
  return new Set((parsed.addresses ?? []).flatMap((a) => (typeof a.address === "string" ? [a.address] : [])));
}

/** Reads `<root>/*-<network>.json`, rebuilds `<root>/index.json`, returns the round count. */
export function writeIndex(root: string, network: string, self: ReadonlySet<string>, now: number): number {
  const suffix = `-${network}.json`;
  const files = existsSync(root)
    ? readdirSync(root)
        .filter((n) => /^\d{4}-\d{2}-\d{2}-/.test(n) && n.endsWith(suffix))
        .sort()
        .map((n) => JSON.parse(readFileSync(join(root, n), "utf8")) as EvidenceFile)
    : [];
  const path = join(root, "index.json");
  let previous: number[] = [];
  if (existsSync(path)) {
    try {
      const old = JSON.parse(readFileSync(path, "utf8")) as Partial<IndexFileShape>;
      previous = Array.isArray(old.passes) ? old.passes.filter((t) => typeof t === "number") : [];
    } catch {
      // A corrupt index is rebuilt from the dated files; only the pass history is lost.
    }
  }
  const index = buildIndex(files, network, self, previous, now);
  writeFileSync(path, `${JSON.stringify(index, null, 2)}\n`);
  return index.rounds.length;
}
