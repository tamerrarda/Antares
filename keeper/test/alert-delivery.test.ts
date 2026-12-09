/**
 * The delivery rules, each tested against the way a channel stops being read: the wrong kinds, a
 * repeat every pass, and a send abandoned when `--once` exits.
 */

import { strict as assert } from "node:assert";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { StrKey } from "@stellar/stellar-sdk";

import { due, makeChannel, requestFor, RESEND_AFTER, type Request } from "../alert-delivery.ts";
import type { Alert } from "../decide.ts";

const NOW = 1_787_000_000;
// Made-up contract ids: no real address may sit in code outside deployments/ (06-TEST-PLAN §8).
const fakeContract = (n: number): string => StrKey.encodeContract(Buffer.alloc(32, n));
const V = fakeContract(1);
const expiry: Alert = { kind: "expiry_passed_still_active", vault: V, message: "round 9 late" };
const runway: Alert = { kind: "feed_runway_low", vault: V, message: "feed low" };
const streak: Alert = { kind: "failure_streak", vault: V, message: "3 failures" };

test("only the two loss-shaped kinds are delivered", () => {
  const { send } = due([expiry, runway, streak], {}, NOW);
  assert.deepEqual(
    send.map((a) => a.kind),
    ["expiry_passed_still_active", "feed_runway_low"],
  );
  assert.equal(RESEND_AFTER.failure_streak, undefined);
});

test("a repeat inside the cadence is held, and sent once the cadence passes", () => {
  const first = due([runway], {}, NOW);
  assert.equal(first.send.length, 1);
  const tenMinutesLater = due([runway], first.ledger, NOW + 600);
  assert.equal(tenMinutesLater.send.length, 0, "a pass every 10 min must not ring every 10 min");
  const nextDay = due([runway], first.ledger, NOW + 86_400);
  assert.equal(nextDay.send.length, 1);
});

test("the cadence is per vault: one vault's alert does not hold another's", () => {
  const first = due([expiry], {}, NOW);
  const other = { ...expiry, vault: fakeContract(2) };
  assert.equal(due([other], first.ledger, NOW + 60).send.length, 1);
});

test("duplicates inside one pass collapse to one delivery", () => {
  assert.equal(due([expiry, expiry], {}, NOW).send.length, 1);
});

test("ntfy gets plain text with an ASCII title; anything else gets the JSON it always got", () => {
  const n = requestFor("https://ntfy.sh/some-long-random-topic", expiry);
  assert.match(n.headers["content-type"] ?? "", /^text\/plain/);
  assert.equal(n.headers["priority"], "urgent");
  assert.ok(/^[\x20-\x7e]+$/.test(n.headers["title"] ?? ""), "header values must be ASCII");
  assert.ok(n.body.includes("round 9 late"));

  const g = requestFor("https://hooks.example.com/x", expiry);
  assert.equal(g.headers["content-type"], "application/json");
  assert.deepEqual(JSON.parse(g.body), expiry);
});

test("flush waits for the send, and the ledger carries the cadence to the next run", async () => {
  const dir = await mkdtemp(join(tmpdir(), "alerts-"));
  const ledgerPath = join(dir, ".working", "alerts.json");
  const sent: Request[] = [];
  const slowPost = async (_u: string, r: Request) => {
    await new Promise((ok) => setTimeout(ok, 20));
    sent.push(r);
  };

  const run1 = makeChannel({
    url: "https://ntfy.sh/t",
    ledgerPath,
    now: () => NOW,
    post: slowPost,
    log: () => {},
  });
  run1.emit(runway);
  await run1.flush();
  assert.equal(sent.length, 1, "flush must not return before the send completes");
  const saved = JSON.parse(await readFile(ledgerPath, "utf8")) as Record<string, number>;
  assert.equal(saved[`feed_runway_low:${V}`], NOW);

  const run2 = makeChannel({
    url: "https://ntfy.sh/t",
    ledgerPath,
    now: () => NOW + 600,
    post: slowPost,
    log: () => {},
  });
  run2.emit(runway);
  await run2.flush();
  assert.equal(sent.length, 1, "the next one-shot run reads the ledger and holds the repeat");
});

test("a failed send is not recorded, so the next pass retries it", async () => {
  const dir = await mkdtemp(join(tmpdir(), "alerts-"));
  const ledgerPath = join(dir, "alerts.json");
  let attempts = 0;
  const failing = async () => {
    attempts++;
    throw new Error("HTTP 503");
  };
  const ch = makeChannel({
    url: "https://ntfy.sh/t",
    ledgerPath,
    now: () => NOW,
    post: failing,
    log: () => {},
  });
  ch.emit(expiry);
  await ch.flush();

  let delivered = 0;
  const ok = async () => {
    delivered++;
  };
  const retry = makeChannel({
    url: "https://ntfy.sh/t",
    ledgerPath,
    now: () => NOW + 600,
    post: ok,
    log: () => {},
  });
  retry.emit(expiry);
  await retry.flush();
  assert.equal(attempts, 1);
  assert.equal(delivered, 1);
});

test("an empty ALERT_WEBHOOK — what an unset secret becomes in Actions — logs and sends nothing", async () => {
  let posts = 0;
  const lines: string[] = [];
  const ch = makeChannel({
    url: "",
    ledgerPath: undefined,
    post: async () => {
      posts++;
    },
    log: (l) => lines.push(l),
  });
  ch.emit(expiry);
  await ch.flush();
  assert.equal(posts, 0);
  assert.equal(lines.length, 1);
  assert.match(lines[0] ?? "", /^ALERT \[expiry_passed_still_active\]/);
});
