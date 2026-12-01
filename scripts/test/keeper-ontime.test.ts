/**
 * `keeper-ontime.ts`: the number the pinger is judged by must be measured from delivered runs and
 * must not flatter — an empty stretch at either end of the window is lateness too.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { measure, SLOT_SECONDS, type Run } from "../keeper-ontime.ts";

const END = new Date("2026-12-02T00:00:00Z");
const endS = END.getTime() / 1000;
const at = (s: number, event = "workflow_dispatch"): Run => ({
  createdAt: new Date(s * 1000).toISOString(),
  event,
});

test("a run in every ten-minute slot is 100 % delivered with a ten-minute mean gap", () => {
  const runs = Array.from({ length: 144 }, (_, i) => at(endS - 86_400 + i * SLOT_SECONDS + 30));
  const r = measure(runs, END, 24);
  assert.equal(r.slots, 144);
  assert.equal(r.slotsHit, 144);
  assert.equal(r.deliveredShare, 1);
  // 145 gaps (the two window edges included) share 24 h: just under ten minutes.
  assert.ok(r.meanGap !== null && Math.abs(r.meanGap - 86_400 / 145) < 1);
  assert.deepEqual(r.passes, { deliveredShare: true, meanGap: true });
});

test("GitHub's measured ~3 % fails both criteria", () => {
  const runs = [0, 5, 9, 14, 20].map((h) => at(endS - 86_400 + h * 3600 + 60, "schedule"));
  const r = measure(runs, END, 24);
  assert.ok(r.deliveredShare < 0.05);
  assert.deepEqual(r.passes, { deliveredShare: false, meanGap: false });
  assert.equal(r.byEvent["schedule"], 5);
});

test("two runs in one slot count the slot once", () => {
  const s = endS - 3600;
  const r = measure([at(s + 10), at(s + 20)], END, 1);
  assert.equal(r.slotsHit, 1);
  assert.equal(r.runs, 2);
});

test("an empty tail is a gap: the worst gap includes the stretch to the window's end", () => {
  const r = measure([at(endS - 86_400 + 60), at(endS - 86_400 + 660)], END, 24);
  assert.ok(r.worstGap !== null && r.worstGap > 23 * 3600);
  assert.equal(r.worstGapEndsAt, END.toISOString());
});

test("runs outside the window are ignored", () => {
  const r = measure([at(endS - 90_000), at(endS + 10)], END, 24);
  assert.equal(r.runs, 0);
  assert.equal(r.meanGap, null);
});
