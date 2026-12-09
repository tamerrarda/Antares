/**
 * The keeper's measured on-time rate: how many of its ten-minute slots actually got a run.
 *
 * The workflow asks for a run every ten minutes; what matters is how many arrive. This reads the
 * delivered runs from GitHub (`gh run list`), never the cron line, and reports:
 *
 * - **delivered share**: ten-minute slots in the window that contain at least one run;
 * - **mean and worst gap** between consecutive runs. The worst gap is what decides whether a round
 *   can be left unclosed long enough to lose a bidder's payout;
 * - the split by trigger (`schedule` = GitHub's cron, `workflow_dispatch` = the pinger or a human).
 *
 * Success criterion for the pinger: ≥95 % delivered and a mean gap ≤12 min over 24 h.
 *
 * ```
 * pnpm --filter @antares/scripts keeper-ontime            # last 24 h
 * pnpm --filter @antares/scripts keeper-ontime --hours 168
 * pnpm --filter @antares/scripts keeper-ontime --json     # machine-readable, for the evidence pack
 * ```
 */

import { execFileSync } from "node:child_process";

export const SLOT_SECONDS = 600;

export interface Run {
  readonly createdAt: string;
  readonly event: string;
}

export interface OnTime {
  readonly windowStart: string;
  readonly windowEnd: string;
  readonly runs: number;
  readonly byEvent: Record<string, number>;
  readonly slots: number;
  readonly slotsHit: number;
  readonly deliveredShare: number;
  /** Seconds; `null` with fewer than two runs. */
  readonly meanGap: number | null;
  readonly worstGap: number | null;
  readonly worstGapEndsAt: string | null;
  readonly passes: { readonly deliveredShare: boolean; readonly meanGap: boolean };
}

/**
 * Pure: the statistics over `[end - hours, end)`.
 *
 * Gaps include the stretch from the window's start to the first run and from the last run to the
 * window's end, because an empty start or end is lateness too.
 */
export function measure(runs: readonly Run[], end: Date, hours: number): OnTime {
  const endS = Math.floor(end.getTime() / 1000);
  const startS = endS - hours * 3600;
  const times = runs
    .map((r) => ({ t: Math.floor(Date.parse(r.createdAt) / 1000), event: r.event }))
    .filter((r) => Number.isFinite(r.t) && r.t >= startS && r.t < endS)
    .sort((a, b) => a.t - b.t);

  const byEvent: Record<string, number> = {};
  for (const r of times) byEvent[r.event] = (byEvent[r.event] ?? 0) + 1;

  const slots = Math.floor((endS - startS) / SLOT_SECONDS);
  const hit = new Set(times.map((r) => Math.floor((r.t - startS) / SLOT_SECONDS)));
  const slotsHit = [...hit].filter((s) => s >= 0 && s < slots).length;

  let meanGap: number | null = null;
  let worstGap: number | null = null;
  let worstGapEndsAt: string | null = null;
  if (times.length >= 2) {
    const points = [startS, ...times.map((r) => r.t), endS];
    let sum = 0;
    for (let i = 1; i < points.length; i++) {
      const g = points[i]! - points[i - 1]!;
      sum += g;
      if (worstGap === null || g > worstGap) {
        worstGap = g;
        worstGapEndsAt = new Date(points[i]! * 1000).toISOString();
      }
    }
    meanGap = sum / (points.length - 1);
  }

  const deliveredShare = slots === 0 ? 0 : slotsHit / slots;
  return {
    windowStart: new Date(startS * 1000).toISOString(),
    windowEnd: new Date(endS * 1000).toISOString(),
    runs: times.length,
    byEvent,
    slots,
    slotsHit,
    deliveredShare,
    meanGap,
    worstGap,
    worstGapEndsAt,
    passes: {
      deliveredShare: deliveredShare >= 0.95,
      meanGap: meanGap !== null && meanGap <= 12 * 60,
    },
  };
}

export function formatDuration(s: number | null): string {
  if (s === null) return "n/a";
  const h = Math.floor(s / 3600);
  const m = Math.round((s % 3600) / 60);
  return h > 0 ? `${h} h ${m} m` : `${m} m`;
}

function fetchRuns(hours: number): Run[] {
  // Generous limit: at a punctual ten-minute cadence a week is ~1 000 runs.
  const limit = Math.min(5000, Math.ceil((hours * 3600) / SLOT_SECONDS) * 2 + 50);
  const out = execFileSync(
    "gh",
    ["run", "list", "--workflow", "keeper.yml", "-L", String(limit), "--json", "createdAt,event"],
    { encoding: "utf8" },
  );
  return JSON.parse(out) as Run[];
}

function main(): void {
  const args = process.argv.slice(2);
  const i = args.indexOf("--hours");
  const hours = i >= 0 ? Number(args[i + 1]) : 24;
  if (!Number.isFinite(hours) || hours <= 0) {
    console.error("--hours must be a positive number");
    process.exit(2);
  }
  const r = measure(fetchRuns(hours), new Date(), hours);
  if (args.includes("--json")) {
    console.log(JSON.stringify(r, null, 2));
    return;
  }
  const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
  console.log(`keeper on-time, ${r.windowStart} → ${r.windowEnd} (${hours} h)`);
  console.log(`  runs              ${r.runs}  ${JSON.stringify(r.byEvent)}`);
  console.log(
    `  delivered share   ${pct(r.deliveredShare)}  (${r.slotsHit}/${r.slots} ten-minute slots)  ${r.passes.deliveredShare ? "PASS ≥95 %" : "FAIL <95 %"}`,
  );
  console.log(
    `  mean gap          ${formatDuration(r.meanGap)}  ${r.passes.meanGap ? "PASS ≤12 m" : "FAIL >12 m"}`,
  );
  console.log(`  worst gap         ${formatDuration(r.worstGap)}  (ending ${r.worstGapEndsAt ?? "n/a"})`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
