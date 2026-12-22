/**
 * The two calendar files' contents: which events exist, when, and that each one alerts in time to act.
 */
import type { EpochInfo, Phase } from "@antares/bindings";
import assert from "node:assert/strict";
import { test } from "node:test";

import { calendar } from "../lib/calendar.ts";
import {
  ALARM_MINUTES,
  auctionReminders,
  collectReminders,
  FLOOR_ALARM_MINUTES,
  floorReminder,
} from "../lib/reminders.ts";

const NOW = 1_800_000_000;
const GAP = 7_200;

function epoch(phase: Phase["tag"], over: Partial<EpochInfo> = {}): EpochInfo {
  return {
    round: 12,
    phase: { tag: phase } as Phase,
    outcome_pending: false,
    opened_at: BigInt(NOW - 3600),
    auction_end: BigInt(NOW + 900),
    expiry: BigInt(NOW + 259_200),
    next_open_at: BigInt(NOW - 7200),
    last_finalize_time: 0n,
    notional_offered: 0n,
    notional_sold: 0n,
    premium_collected: 0n,
    current_premium_bps: 0,
    strike: 0n,
    open_twap: 0n,
    locked_assets: 0n,
    shares_outstanding: 0n,
    last_pps: 0n,
    void_available_at: 0n,
    params: { min_idle_gap: BigInt(GAP), premium_floor_bps: 40 } as EpochInfo["params"],
    ...over,
  };
}

test("one event per vault with an upcoming opening, each alerting fifteen minutes before", () => {
  const r = auctionReminders(
    [
      { vaultId: "CAAAAAAAAA", name: "3-day · 3%", epoch: epoch("Active") },
      {
        vaultId: "CBBBBBBBBB",
        name: "7-day · 5%",
        epoch: epoch("Idle", { next_open_at: BigInt(NOW + 600) }),
      },
    ],
    NOW,
  );
  assert.deepEqual(
    r.map((x) => [x.at, x.alarmMinutes]),
    [
      [NOW + 259_200 + GAP, ALARM_MINUTES],
      [NOW + 600, ALARM_MINUTES],
    ],
  );
  assert.match(r[0]!.body, /may move/, "a projected time must say it is projected");
  assert.notEqual(r[0]!.uid, r[1]!.uid);
});

test("no event for a live auction, an opening already possible, or an unreadable vault", () => {
  const r = auctionReminders(
    [
      { vaultId: "A", name: "a", epoch: epoch("Auction") },
      { vaultId: "B", name: "b", epoch: epoch("Idle", { next_open_at: BigInt(NOW - 1) }) },
      { vaultId: "C", name: "c", epoch: null },
    ],
    NOW,
  );
  assert.deepEqual(r, []);
});

test("the alarm reaches the file as a VALARM fifteen minutes before the start", () => {
  const text = calendar(
    auctionReminders(
      [{ vaultId: "A", name: "a", epoch: epoch("Idle", { next_open_at: BigInt(NOW + 600) }) }],
      NOW,
    ),
  );
  assert.ok(text.includes("BEGIN:VALARM\r\nACTION:DISPLAY\r\nTRIGGER:-PT15M\r\n"));
  assert.equal((text.match(/END:VALARM/g) ?? []).length, 1);
});

test("a reminder without an alarm writes no VALARM", () => {
  const text = calendar([{ uid: "x", at: NOW, title: "t", body: "b" }]);
  assert.ok(!text.includes("VALARM"));
});

test("collecting: during an auction both endings, during the round its expiry, otherwise nothing", () => {
  assert.deepEqual(
    collectReminders("A", "a", epoch("Auction")).map((r) => r.at),
    [BigInt(NOW + 900), BigInt(NOW + 259_200)],
  );
  assert.deepEqual(
    collectReminders("A", "a", epoch("Active")).map((r) => r.at),
    [BigInt(NOW + 259_200)],
  );
  assert.deepEqual(collectReminders("A", "a", epoch("Idle")), []);
});

test("the lowest-price reminder exists only during an auction and alerts before it ends", () => {
  assert.deepEqual(floorReminder("CABCDEFGH", "3-day · 3%", epoch("Active")), []);
  assert.deepEqual(floorReminder("CABCDEFGH", "3-day · 3%", epoch("Idle")), []);
  const [r, ...rest] = floorReminder("CABCDEFGH", "3-day · 3%", epoch("Auction"));
  assert.equal(rest.length, 0);
  assert.equal(r!.at, BigInt(NOW + 900));
  assert.equal(r!.alarmMinutes, FLOOR_ALARM_MINUTES);
  assert.equal(r!.uid, "CABCDEFG-r12-floor");
  assert.match(r!.body, /0\.40 %/);
  assert.match(calendar([r!]), /TRIGGER:-PT10M/);
});
