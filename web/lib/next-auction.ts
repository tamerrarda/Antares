/**
 * When the next auction is, across every vault, for a banner that sits on every page.
 *
 * A buyer who misses the 45-minute window has missed the round, and the app used to answer "when"
 * only on the vault page, one vault at a time. This answers it once for the whole fleet.
 *
 * Three kinds of answer, and the copy has to keep them apart:
 *
 * - **live**: an auction is running now; `endsAt` is the contract's own `auction_end`.
 * - **opens** with `estimated: false`: the vault is `Idle` and `next_open_at` is final. It is the
 *   *earliest* anyone may open the round, never a promise that somebody will. In practice the
 *   keeper opens it within about ten minutes after.
 * - **opens** with `estimated: true`: the round is still running, so the next opening is projected
 *   as `expiry + min_idle_gap`, which assumes the round closes on time.
 */
import type { EpochInfo } from "@antares/bindings";

export type NextAuction =
  | { readonly kind: "live"; readonly vaultId: string; readonly endsAt: number }
  | {
      readonly kind: "opens";
      readonly vaultId: string;
      readonly at: number;
      readonly estimated: boolean;
    };

/** One vault's answer, or `null` when nothing can be said from this view. */
export function auctionOf(vaultId: string, e: EpochInfo): NextAuction | null {
  const gap = Number(e.params.min_idle_gap);
  switch (e.phase.tag) {
    case "Auction":
      return { kind: "live", vaultId, endsAt: Number(e.auction_end) };
    case "Active":
      return { kind: "opens", vaultId, at: Number(e.expiry) + gap, estimated: true };
    case "Idle":
      // An auction that just closed empty is reported `Idle` with `outcome_pending`, and
      // `next_open_at` still carries the previous round's value until it is finalized.
      return e.outcome_pending
        ? { kind: "opens", vaultId, at: Number(e.auction_end) + gap, estimated: true }
        : { kind: "opens", vaultId, at: Number(e.next_open_at), estimated: false };
    default:
      return null;
  }
}

/**
 * The single most useful answer across the fleet: a live auction first (the one ending soonest),
 * otherwise the earliest opening. Vaults whose read failed are simply absent.
 */
export function nextAuction(
  rows: readonly { readonly vaultId: string; readonly epoch: EpochInfo | null }[],
): NextAuction | null {
  const all = rows.flatMap((r) => {
    const a = r.epoch === null ? null : auctionOf(r.vaultId, r.epoch);
    return a === null ? [] : [a];
  });
  const live = all.filter((a) => a.kind === "live");
  if (live.length > 0) return live.reduce((x, y) => (y.endsAt < x.endsAt ? y : x));
  const opens = all.filter((a) => a.kind === "opens");
  if (opens.length === 0) return null;
  return opens.reduce((x, y) => (y.at < x.at ? y : x));
}
