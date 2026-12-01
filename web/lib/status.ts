/**
 * The public status page's numbers, from the keeper's `evidence/index.json`.
 *
 * The index is read at runtime from the `keeper-state` branch, because a static export cannot see
 * a file that changes every ten minutes. It is a view, not an authority: every row carries the
 * transaction that closed it and each fill carries its own, so anything shown here can be checked
 * on an explorer without trusting this page or the keeper that wrote the file.
 *
 * Pure, so what "on time" means is tested rather than implied by a chart.
 */

/** Overridable at build time only so the page can be checked against a local copy before release. */
export const INDEX_URL =
  process.env["NEXT_PUBLIC_STATUS_INDEX_URL"] ??
  "https://raw.githubusercontent.com/tamerrarda/Antares/keeper-state/evidence/index.json";

/** The keeper is asked to run every ten minutes; that is the slot an "on time" pass fills. */
export const SLOT_SECONDS = 600;

export interface StatusFill {
  readonly bidder: string;
  readonly who: "self" | "outside";
  readonly notional: string;
  readonly premium: string;
  readonly txHash: string;
}

export interface StatusRound {
  readonly vault: string;
  readonly round: number;
  readonly outcome: string;
  readonly openedAt: number;
  readonly expiry: number;
  readonly closedAt: number;
  readonly closeDelay: number | null;
  readonly closeTx: string | null;
  readonly fills: readonly StatusFill[];
  readonly complete: boolean;
}

export interface StatusIndex {
  readonly network: string;
  readonly generatedAt: number;
  readonly passes: readonly number[];
  readonly rounds: readonly StatusRound[];
}

/** Narrow untrusted JSON to the shape, or throw with the reason. Only the fields used are checked. */
export function parseIndex(raw: unknown): StatusIndex {
  const o = raw as Partial<StatusIndex> | null;
  if (o === null || typeof o !== "object") throw new Error("the index is not an object");
  if (typeof o.generatedAt !== "number") throw new Error("the index has no generatedAt");
  if (!Array.isArray(o.passes) || !Array.isArray(o.rounds))
    throw new Error("the index has no passes or rounds");
  return {
    network: typeof o.network === "string" ? o.network : "testnet",
    generatedAt: o.generatedAt,
    passes: o.passes.filter((t): t is number => typeof t === "number"),
    rounds: (o.rounds as unknown[]).filter((x): x is StatusRound => {
      const r = x as Partial<StatusRound> | null;
      return (
        typeof r === "object" &&
        r !== null &&
        typeof r.vault === "string" &&
        typeof r.round === "number" &&
        typeof r.closedAt === "number" &&
        Array.isArray(r.fills)
      );
    }),
  };
}

export interface KeeperTiming {
  /** The span actually measured: the full window, or less while the record is younger than it. */
  readonly windowSeconds: number;
  /** True while the pass record began inside the window, so the page says "since" rather than "last 24 h". */
  readonly partial: boolean;
  readonly passes: number;
  /** Share of ten-minute slots in the span that saw at least one pass. */
  readonly deliveredShare: number;
  /** Mean and worst gap between passes, counting the gaps to both edges of the span. */
  readonly meanGap: number;
  readonly worstGap: number;
  readonly lastPassAgo: number | null;
}

/** How many pass times the keeper keeps in the index (keeper/index-file.ts `PASS_HISTORY`). */
export const PASS_HISTORY = 288;

/**
 * The record of passes started on a known day, and the keeper had been running long before. So
 * while the record holds fewer than {@link PASS_HISTORY} entries, its first entry is where
 * measurement began, not a pass that ended a silence: the span starts there. Without this the
 * first day after release would report a keeper that "ran 0.7 % of the time", which it did not.
 */
export function keeperTiming(passes: readonly number[], now: number, windowHours = 24): KeeperTiming {
  const sorted = passes.filter((t) => t <= now).sort((a, b) => a - b);
  const full = now - windowHours * 3600;
  const first = sorted[0];
  const partial = first !== undefined && sorted.length < PASS_HISTORY && first > full;
  const start = partial ? first : full;
  const inside = sorted.filter((t) => t >= start);
  const windowSeconds = now - start;
  const slots = Math.max(1, Math.ceil(windowSeconds / SLOT_SECONDS));
  const hit = new Set(inside.map((t) => Math.min(slots - 1, Math.floor((t - start) / SLOT_SECONDS)))).size;
  const edges = [start, ...inside, now];
  const gaps = edges.slice(1).map((t, i) => t - edges[i]!);
  const last = sorted.at(-1);
  return {
    windowSeconds,
    partial,
    passes: inside.length,
    deliveredShare: inside.length === 0 ? 0 : Math.min(1, hit / slots),
    meanGap: gaps.reduce((a, b) => a + b, 0) / gaps.length,
    worstGap: Math.max(...gaps),
    lastPassAgo: last === undefined ? null : now - last,
  };
}

export interface VaultTally {
  readonly vault: string;
  readonly rounds: number;
  readonly sold: number;
  readonly lapsed: number;
  readonly other: number;
  readonly selfFills: number;
  readonly outsideFills: number;
  /** Median seconds from expiry to close over sold rounds, or null with none. */
  readonly medianCloseDelay: number | null;
}

export function tallyByVault(rounds: readonly StatusRound[]): VaultTally[] {
  const byVault = new Map<string, StatusRound[]>();
  for (const r of rounds) byVault.set(r.vault, [...(byVault.get(r.vault) ?? []), r]);
  return [...byVault.entries()].map(([vault, rs]) => {
    const delays = rs.flatMap((r) => (r.closeDelay === null ? [] : [r.closeDelay])).sort((a, b) => a - b);
    const fills = rs.flatMap((r) => r.fills);
    const sold = rs.filter((r) => r.outcome === "Settled").length;
    const lapsed = rs.filter((r) => r.outcome === "Lapsed").length;
    return {
      vault,
      rounds: rs.length,
      sold,
      lapsed,
      other: rs.length - sold - lapsed,
      selfFills: fills.filter((f) => f.who === "self").length,
      outsideFills: fills.filter((f) => f.who === "outside").length,
      medianCloseDelay: delays.length === 0 ? null : delays[Math.floor((delays.length - 1) / 2)]!,
    };
  });
}
