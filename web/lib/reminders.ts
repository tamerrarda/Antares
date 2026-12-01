/**
 * What goes into the two calendar files the app hands out from outside the vault page.
 *
 * **Every vault's next auction, in one file.** A buyer cares about whichever auction comes next,
 * not about one vault. Each upcoming opening becomes an event with an alarm fifteen minutes before,
 * so the reminder arrives while there is still time to open the app. An opening that is already
 * possible gets no event: an alarm in the past fires never or at once, and helps nobody.
 *
 * **When a queued deposit can be collected.** A deposit made during a round waits, and has to be
 * collected once after the round. The round ends at `auction_end` if nobody bought the option and
 * at `expiry` if somebody did, and which one is not known until the auction closes. So during an
 * auction the file carries both, and the reader deletes the one that did not happen, the same rule
 * the vault page's calendar already follows.
 *
 * Pure, so the copy and the times are tested rather than eyeballed after a download.
 */
import type { EpochInfo } from "@antares/bindings";

import type { Reminder } from "./calendar.ts";
import { auctionOf } from "./next-auction.ts";

/** How far ahead of the event the calendar alerts, in minutes. */
export const ALARM_MINUTES = 15;

export interface FleetVault {
  readonly vaultId: string;
  /** Human name, e.g. "3-day · 3%". */
  readonly name: string;
  readonly epoch: EpochInfo | null;
}

export function auctionReminders(vaults: readonly FleetVault[], nowSeconds: number): Reminder[] {
  return vaults.flatMap((v) => {
    const a = v.epoch === null ? null : auctionOf(v.vaultId, v.epoch);
    if (a === null || a.kind !== "opens" || a.at <= nowSeconds) return [];
    // Whatever the phase, the auction this points at belongs to the round after the current one.
    const round = v.epoch!.round + 1;
    return [
      {
        uid: `${v.vaultId.slice(0, 8)}-r${round}-auction`,
        at: a.at,
        title: `Antares — ${v.name} auction can open`,
        body: a.estimated
          ? `Projected from the current round ending on time, so it may move. The auction runs 45 ` +
            "minutes once opened. Check the app before you rely on this time."
          : "The earliest moment this auction can open. It usually opens within ten minutes of this " +
            "and then runs 45 minutes.",
        alarmMinutes: ALARM_MINUTES,
      },
    ];
  });
}

export function collectReminders(vaultId: string, name: string, e: EpochInfo): Reminder[] {
  const id = `${vaultId.slice(0, 8)}-r${e.round}`;
  const expiry: Reminder = {
    uid: `${id}-collect-expiry`,
    at: e.expiry,
    title: `Antares — collect your ${name} deposit`,
    body:
      "The round your deposit waited for ends about now if the option sold. Open the app and press " +
      "Collect as shares. Delete this if the round already ended at the auction.",
    alarmMinutes: 0,
  };
  if (e.phase.tag === "Auction") {
    return [
      {
        uid: `${id}-collect-lapse`,
        at: e.auction_end,
        title: `Antares — collect your ${name} deposit`,
        body:
          "If nobody bought the option, the round ends now and your deposit can be collected. Open " +
          "the app and press Collect as shares. Delete this if the option sold.",
        alarmMinutes: 0,
      },
      expiry,
    ];
  }
  return e.phase.tag === "Active" ? [expiry] : [];
}
