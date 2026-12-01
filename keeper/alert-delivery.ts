/**
 * Which alerts leave the process, how often, and in what shape.
 *
 * Three rules, each the answer to a specific way an alert channel stops being read:
 *
 * 1. **Only the two loss-shaped kinds are delivered.** `expiry_passed_still_active` is a bidder's
 *    payout running out of time; `feed_runway_low` is rounds about to stop opening. `failure_streak`
 *    is latency-shaped — the next pass usually clears it — and stays in the log. A channel that
 *    reports lateness fires on most passes and is muted within a week.
 * 2. **The same alert is re-sent on a cadence, not on every pass.** Once the scheduler delivers a
 *    pass every ten minutes, a feed below its runway threshold would otherwise ring 144 times a day
 *    for two weeks. The cadence is per kind, because the two clocks differ by orders of magnitude:
 *    an unclosed round has hours, an unsponsored feed has days.
 * 3. **Delivery is awaited before a one-shot process exits.** `--once` returns as soon as the pass
 *    does; a fire-and-forget `fetch` started inside it may never be sent.
 *
 * Because `--once` keeps no memory between runs, the last-sent times live in a small file beside
 * the evidence, which the workflow already commits to `keeper-state`. Losing that file costs one
 * duplicate notification, never a missed one.
 */

import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

import type { Alert, AlertKind } from "./decide.ts";

/** Seconds between repeats of the same (kind, vault) alert. Absent kinds are never delivered. */
export const RESEND_AFTER: Partial<Record<AlertKind, number>> = {
  expiry_passed_still_active: 3_600,
  feed_runway_low: 86_400,
};

/** `"<kind>:<vault>"` → unix seconds it was last delivered. */
export type DeliveryLedger = Record<string, number>;

const keyOf = (a: Alert): string => `${a.kind}:${a.vault}`;

/**
 * The alerts due for delivery now, and the ledger as it will be once they are sent. Pure.
 *
 * Duplicates inside one pass collapse to one delivery.
 */
export function due(
  alerts: readonly Alert[],
  ledger: DeliveryLedger,
  now: number,
): { send: Alert[]; ledger: DeliveryLedger } {
  const next: DeliveryLedger = { ...ledger };
  const send: Alert[] = [];
  for (const a of alerts) {
    const every = RESEND_AFTER[a.kind];
    if (every === undefined) continue;
    const last = next[keyOf(a)];
    if (last !== undefined && now - last < every) continue;
    next[keyOf(a)] = now;
    send.push(a);
  }
  return { send, ledger: next };
}

export interface Request {
  readonly headers: Record<string, string>;
  readonly body: string;
}

/**
 * The HTTP request for one alert.
 *
 * ntfy (D-95) shows the body as the notification text and reads title and priority from headers,
 * so it gets plain text; anything else gets the alert as JSON, the generic webhook shape this
 * channel always had. Header values stay ASCII — kinds and contract ids are.
 */
export function requestFor(url: string, a: Alert): Request {
  if (isNtfy(url)) {
    return {
      headers: {
        "content-type": "text/plain; charset=utf-8",
        title: `Antares ${a.kind} ${a.vault.slice(0, 8)}`,
        priority: a.kind === "expiry_passed_still_active" ? "urgent" : "high",
        tags: "warning",
      },
      body: `${a.vault}\n\n${a.message}`,
    };
  }
  return { headers: { "content-type": "application/json" }, body: JSON.stringify(a) };
}

function isNtfy(url: string): boolean {
  try {
    const host = new URL(url).hostname;
    return host === "ntfy.sh" || host.endsWith(".ntfy.sh");
  } catch {
    return false;
  }
}

export interface ChannelOptions {
  /** `ALERT_WEBHOOK`; empty or absent means log only. */
  readonly url: string | undefined;
  /** Where the ledger is kept between one-shot runs; absent keeps it in memory only. */
  readonly ledgerPath: string | undefined;
  readonly now?: () => number;
  readonly post?: (url: string, req: Request) => Promise<void>;
  readonly log?: (line: string) => void;
}

export interface Channel {
  emit(alert: Alert): void;
  /** Wait for every delivery started so far and persist the ledger. Never throws. */
  flush(): Promise<void>;
}

const TIMEOUT_MS = 10_000;

async function defaultPost(url: string, req: Request): Promise<void> {
  const res = await fetch(url, {
    method: "POST",
    headers: req.headers,
    body: req.body,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
}

export function makeChannel(opts: ChannelOptions): Channel {
  const url = opts.url?.trim() || undefined;
  const now = opts.now ?? (() => Math.floor(Date.now() / 1000));
  const post = opts.post ?? defaultPost;
  const log = opts.log ?? ((l: string) => console.error(l));

  let ledger: DeliveryLedger | null = null;
  let dirty = false;
  const loading = load(opts.ledgerPath).then((l) => (ledger = l));
  const pending: Promise<void>[] = [];

  return {
    emit(alert) {
      log(`ALERT [${alert.kind}] ${alert.vault}: ${alert.message}`);
      if (url === undefined) return;
      pending.push(
        loading.then(async () => {
          const d = due([alert], ledger ?? {}, now());
          if (d.send.length === 0) return;
          // Marked before the send so a duplicate in the same pass collapses; un-marked if the
          // send fails, so a failed delivery is retried next pass instead of silenced for a day.
          const key = keyOf(alert);
          const before = ledger?.[key];
          ledger = d.ledger;
          try {
            await post(url, requestFor(url, alert));
            dirty = true;
          } catch (e) {
            if (before === undefined) delete ledger[key];
            else ledger[key] = before;
            log(`alert delivery failed: ${e instanceof Error ? e.message : String(e)}`);
          }
        }),
      );
    },
    async flush() {
      await Promise.all(pending);
      if (dirty && ledger !== null && opts.ledgerPath !== undefined) {
        try {
          await mkdir(dirname(opts.ledgerPath), { recursive: true });
          await writeFile(opts.ledgerPath, `${JSON.stringify(ledger, null, 2)}\n`);
        } catch (e) {
          log(`alert ledger not saved: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
    },
  };
}

async function load(path: string | undefined): Promise<DeliveryLedger> {
  if (path === undefined) return {};
  try {
    const parsed: unknown = JSON.parse(await readFile(path, "utf8"));
    if (parsed === null || typeof parsed !== "object" || Array.isArray(parsed)) return {};
    const out: DeliveryLedger = {};
    for (const [k, v] of Object.entries(parsed)) if (typeof v === "number") out[k] = v;
    return out;
  } catch {
    return {};
  }
}
