/**
 * The numbers the month-2 findings note has to state, computed from the keeper's evidence files.
 *
 * The note must say how many rounds ran and on what terms, what premiums were offered, the buyer's
 * expected edge in dollars, and who filled. The last two are where a reader is most easily misled:
 *
 * - **Edge, not premium.** A round that nobody bought does not show that the option was overpriced.
 *   The vault is small, so even a fair-value edge is a few dollars, and a professional who declines
 *   is consistent with every hypothesis. So the note states, per round, what a buyer would have
 *   expected to make buying at the auction's floor, in dollars, beside the round count.
 * - **σ is measured, never assumed** (the rule `check-params.ts` is built on, and this reuses its
 *   Black-Scholes and its estimator). It is measured from XLM daily closes kept in a file, so the
 *   result can be recomputed, and reported as a low/high pair over several windows rather than one
 *   number, because which window is "right" is not something this script gets to decide.
 *
 * Fills are labelled against `deployments/self-addresses.json`: our own bidder tested the auction
 * and is not demand.
 *
 *   pnpm --filter @antares/scripts findings-stats -- --evidence <keeper-state>/evidence \
 *     --closes ../docs/discovery/data/xlm-closes-2026-12-01.json [--json]
 *
 *   pnpm --filter @antares/scripts findings-stats -- --fetch-closes <out.json>
 */
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { fairValueBps, realizedVolatility } from "./check-params.ts";

const BPS = 10_000;
const STROOPS = 1e7;
/** The feed's price scale as the vault reads it (seven decimals, like the asset itself). */
const PRICE_SCALE = 1e7;

/** What one round offered, read from its `epoch_opened` event. */
export interface Offer {
  readonly vault: string;
  readonly round: number;
  readonly outcome: string;
  readonly openedAt: number;
  readonly tenorSeconds: number;
  /** USD per XLM at open (the TWAP the strike was derived from). */
  readonly spotUsd: number;
  /** How far above spot the strike was, in bps, as it actually came out. */
  readonly strikeBpsOtm: number;
  readonly notionalXlm: number;
  readonly premiumStartBps: number;
  readonly premiumFloorBps: number;
  readonly fills: readonly {
    readonly who: "self" | "outside";
    readonly notionalXlm: number;
    readonly txHash: string;
  }[];
}

interface RawEpoch {
  vault: string;
  round: number;
  outcome: string;
  openedAt: number;
  fills: { bidder: string; notional: string; txHash: string }[];
  events: Record<string, unknown>[];
}

/** One round's offer, or null when the keeper did not see it open (the record names that gap). */
export function offerOf(e: RawEpoch, self: ReadonlySet<string>): Offer | null {
  const o = e.events.find((ev) => ev["name"] === "epoch_opened");
  if (o === undefined) return null;
  const spot = Number(o["openTwap"]) / PRICE_SCALE;
  const strike = Number(o["strike"]) / PRICE_SCALE;
  if (!(spot > 0) || !(strike > 0)) return null;
  return {
    vault: e.vault,
    round: e.round,
    outcome: e.outcome,
    openedAt: Number(o["openedAt"]),
    tenorSeconds: Number(o["expiry"]) - Number(o["openedAt"]),
    spotUsd: spot,
    strikeBpsOtm: (strike / spot - 1) * BPS,
    notionalXlm: Number(o["notionalOffered"]) / STROOPS,
    premiumStartBps: Number(o["premiumStartBps"]),
    premiumFloorBps: Number(o["premiumFloorBps"]),
    fills: e.fills.map((f) => ({
      who: self.has(f.bidder) ? "self" : "outside",
      notionalXlm: Number(f.notional) / STROOPS,
      txHash: f.txHash,
    })),
  };
}

/**
 * Dollars a buyer of the whole offer would expect to make at a given premium, if σ is right:
 * fair value minus price, times the notional's dollar value. Negative means overpaying.
 */
export function edgeUsd(offer: Offer, sigma: number, premiumBps: number): number {
  const fair = fairValueBps(offer.strikeBpsOtm, offer.tenorSeconds, sigma);
  return (offer.notionalXlm * offer.spotUsd * (fair - premiumBps)) / BPS;
}

/** σ over several trailing windows of daily closes, and the lowest and highest of them. */
export function sigmaRange(closes: readonly number[], windows = [30, 60, 90]) {
  const measured = windows
    .filter((d) => closes.length > d)
    .map((days) => ({ days, sigma: realizedVolatility(closes, days) }));
  if (measured.length === 0) throw new Error("not enough closes to measure σ over any window");
  const sigmas = measured.map((m) => m.sigma);
  return { windows: measured, low: Math.min(...sigmas), high: Math.max(...sigmas) };
}

const median = (xs: readonly number[]) => {
  if (xs.length === 0) return 0;
  const s = [...xs].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
};

export interface VaultSummary {
  readonly vault: string;
  readonly name: string;
  readonly rounds: number;
  readonly withOffer: number;
  readonly outcomes: Readonly<Record<string, number>>;
  readonly first: number;
  readonly last: number;
  readonly tenorDays: number;
  readonly medianStrikeBpsOtm: number;
  readonly premiumStartBps: readonly number[];
  readonly premiumFloorBps: readonly number[];
  readonly medianNotionalXlm: number;
  readonly medianNotionalUsd: number;
  readonly fairBps: { readonly low: number; readonly high: number };
  /** Median per-round dollar edge of buying the whole offer at the floor, at σ low and high. */
  readonly edgeAtFloorUsd: { readonly low: number; readonly high: number };
  /** The same at the auction's opening price. */
  readonly edgeAtStartUsd: { readonly low: number; readonly high: number };
  readonly selfFills: number;
  readonly outsideFills: number;
}

export function summarise(
  vault: string,
  name: string,
  rounds: number,
  offers: readonly Offer[],
  sigma: { low: number; high: number },
): VaultSummary {
  const outcomes: Record<string, number> = {};
  for (const o of offers) outcomes[o.outcome] = (outcomes[o.outcome] ?? 0) + 1;
  const at = (s: number, f: (o: Offer) => number) => median(offers.map((o) => edgeUsd(o, s, f(o))));
  const fills = offers.flatMap((o) => o.fills);
  return {
    vault,
    name,
    rounds,
    withOffer: offers.length,
    outcomes,
    first: Math.min(...offers.map((o) => o.openedAt)),
    last: Math.max(...offers.map((o) => o.openedAt)),
    tenorDays: median(offers.map((o) => o.tenorSeconds)) / 86_400,
    medianStrikeBpsOtm: median(offers.map((o) => o.strikeBpsOtm)),
    premiumStartBps: [...new Set(offers.map((o) => o.premiumStartBps))].sort((a, b) => a - b),
    premiumFloorBps: [...new Set(offers.map((o) => o.premiumFloorBps))].sort((a, b) => a - b),
    medianNotionalXlm: median(offers.map((o) => o.notionalXlm)),
    medianNotionalUsd: median(offers.map((o) => o.notionalXlm * o.spotUsd)),
    fairBps: {
      low: median(offers.map((o) => fairValueBps(o.strikeBpsOtm, o.tenorSeconds, sigma.low))),
      high: median(offers.map((o) => fairValueBps(o.strikeBpsOtm, o.tenorSeconds, sigma.high))),
    },
    edgeAtFloorUsd: {
      low: at(sigma.low, (o) => o.premiumFloorBps),
      high: at(sigma.high, (o) => o.premiumFloorBps),
    },
    edgeAtStartUsd: {
      low: at(sigma.low, (o) => o.premiumStartBps),
      high: at(sigma.high, (o) => o.premiumStartBps),
    },
    selfFills: fills.filter((f) => f.who === "self").length,
    outsideFills: fills.filter((f) => f.who === "outside").length,
  };
}

// --------------------------------------------------------------------------------------------
// I/O
// --------------------------------------------------------------------------------------------

function readEpochs(dir: string): RawEpoch[] {
  return readdirSync(dir)
    .filter((n) => /^\d{4}-\d{2}-\d{2}-testnet\.json$/.test(n))
    .sort()
    .flatMap((n) => (JSON.parse(readFileSync(join(dir, n), "utf8")) as { epochs: RawEpoch[] }).epochs);
}

function vaultNames(root: string): Map<string, string> {
  const d = JSON.parse(readFileSync(join(root, "deployments/testnet.json"), "utf8")) as {
    instances: { vaultId: string; params: { epoch_duration: number; strike_bps_otm: number } }[];
  };
  return new Map(
    d.instances.map((i) => [
      i.vaultId,
      `${i.params.epoch_duration / 86_400}-day · ${i.params.strike_bps_otm / 100}%`,
    ]),
  );
}

async function fetchCloses(out: string): Promise<void> {
  const url = "https://api.binance.com/api/v3/klines?symbol=XLMUSDT&interval=1d&limit=121";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Binance answered HTTP ${res.status}`);
  const rows = (await res.json()) as [number, string, string, string, string][];
  // The last row is today's, still forming; a close that has not happened is not a close.
  const done = rows.slice(0, -1);
  const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);
  const file = {
    _what:
      "XLM/USDT daily closes used to measure σ for the month-2 findings note. Kept so the edge figures " +
      "can be recomputed: scripts/findings-stats.ts reads this file and nothing else for volatility.",
    asset: "XLMUSDT",
    cadence: "daily",
    source: `Binance spot klines, GET ${url.slice(url.indexOf("/api"))}`,
    measuredAt: new Date().toISOString(),
    firstClose: day(done[0]![0]),
    lastClose: day(done.at(-1)![0]),
    closes: done.map((r) => Number(r[4])),
  };
  writeFileSync(out, `${JSON.stringify(file, null, 2)}\n`);
  console.log(`wrote ${file.closes.length} closes ${file.firstClose} → ${file.lastClose} to ${out}`);
}

const usd = (x: number) => `${x < 0 ? "−" : ""}$${Math.abs(x).toFixed(2)}`;
const pct = (bps: number) => `${(bps / 100).toFixed(2)}%`;
const date = (t: number) => new Date(t * 1000).toISOString().slice(0, 10);

function render(
  summaries: readonly VaultSummary[],
  sigma: ReturnType<typeof sigmaRange>,
  closes: string,
): string {
  const lines: string[] = [];
  lines.push(
    `σ (annualised, XLM/USDT daily closes, ${closes}): ` +
      sigma.windows.map((w) => `${w.days} d ${(w.sigma * 100).toFixed(1)}%`).join(", ") +
      ` → low ${(sigma.low * 100).toFixed(1)}%, high ${(sigma.high * 100).toFixed(1)}%`,
    "",
    "| Vault | Rounds | Period | Outcomes | Strike above spot | Offered (median) | Premium start → floor | Fair value (σ low–high) | Buyer's edge at floor, per round | Fills: ours / outside |",
    "|---|---|---|---|---|---|---|---|---|---|",
  );
  for (const s of summaries) {
    lines.push(
      `| ${s.name} | ${s.rounds}${s.withOffer < s.rounds ? ` (${s.withOffer} with terms recorded)` : ""} | ` +
        `${date(s.first)} → ${date(s.last)} | ` +
        `${Object.entries(s.outcomes)
          .map(([k, v]) => `${k === "Lapsed" ? "no buyer" : k.toLowerCase()} ${v}`)
          .join(", ")} | ` +
        `${pct(s.medianStrikeBpsOtm)} | ${Math.round(s.medianNotionalXlm).toLocaleString("en-US")} XLM (${usd(s.medianNotionalUsd)}) | ` +
        `${s.premiumStartBps.map(pct).join("/")} → ${s.premiumFloorBps.map(pct).join("/")} | ` +
        `${pct(s.fairBps.low)}–${pct(s.fairBps.high)} | ${usd(s.edgeAtFloorUsd.low)} to ${usd(s.edgeAtFloorUsd.high)} | ` +
        `${s.selfFills} / ${s.outsideFills} |`,
    );
  }
  lines.push(
    "",
    "Edge = (fair value − premium paid) × the offer's dollar value, for a buyer taking the whole offer. " +
      "At the auction's opening price the median edge per round is " +
      summaries
        .map((s) => `${s.name} ${usd(s.edgeAtStartUsd.low)} to ${usd(s.edgeAtStartUsd.high)}`)
        .join("; ") +
      ".",
  );
  return lines.join("\n");
}

export async function main(argv: readonly string[]): Promise<number> {
  const args = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 1) {
    const a = argv[i]!;
    if (a.startsWith("--")) args.set(a.slice(2), argv[i + 1]?.startsWith("--") === false ? argv[i + 1]! : "");
  }
  if (args.has("fetch-closes")) {
    await fetchCloses(args.get("fetch-closes")!);
    return 0;
  }
  const root = join(import.meta.dirname, "..");
  const evidence = args.get("evidence");
  const closesPath = args.get("closes");
  if (!evidence || !closesPath) {
    console.error("usage: findings-stats --evidence <dir> --closes <file> [--json]");
    return 2;
  }
  const self = new Set(
    (
      JSON.parse(readFileSync(join(root, "deployments/self-addresses.json"), "utf8")) as {
        addresses: { address: string }[];
      }
    ).addresses.map((a) => a.address),
  );
  const closesFile = JSON.parse(readFileSync(closesPath, "utf8")) as {
    closes: number[];
    firstClose: string;
    lastClose: string;
  };
  const sigma = sigmaRange(closesFile.closes);
  const names = vaultNames(root);
  const epochs = readEpochs(evidence);
  const byVault = new Map<string, RawEpoch[]>();
  for (const e of epochs) byVault.set(e.vault, [...(byVault.get(e.vault) ?? []), e]);
  const summaries = [...byVault.entries()].map(([vault, es]) =>
    summarise(
      vault,
      names.get(vault) ?? vault.slice(0, 6),
      es.length,
      es.flatMap((e) => {
        const o = offerOf(e, self);
        return o === null ? [] : [o];
      }),
      sigma,
    ),
  );
  if (args.has("json")) console.log(JSON.stringify({ sigma, summaries }, null, 2));
  else console.log(render(summaries, sigma, `${closesFile.firstClose} → ${closesFile.lastClose}`));
  return 0;
}

if (process.argv[1]?.endsWith("findings-stats.ts")) {
  process.exit(await main(process.argv.slice(2)));
}
