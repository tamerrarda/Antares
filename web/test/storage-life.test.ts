/**
 * The storage-lifetime summary, and the key encoding it depends on. The archived case is the one
 * that matters, and it was measured rather than assumed: RPC returns an archived entry with a
 * `liveUntil` in the past (`0`), not by leaving it out.
 */
import assert from "node:assert/strict";
import { test } from "node:test";

import { Address, StrKey, xdr } from "@stellar/stellar-sdk";

import { ledgerKeyFor, summariseLife } from "../lib/storage-life.ts";

// Made-up addresses: no real address may sit in code outside deployments/ (06-TEST-PLAN §8).
const VAULT = StrKey.encodeContract(Buffer.alloc(32, 1));
const USER = StrKey.encodeEd25519PublicKey(Buffer.alloc(32, 2));

test("the key is a persistent contract-data key holding [Symbol(variant), Address(user)]", () => {
  const k = ledgerKeyFor(VAULT, USER, "PendingDeposit").contractData();
  assert.equal(k.durability(), xdr.ContractDataDurability.persistent());
  assert.equal(Address.fromScAddress(k.contract()).toString(), VAULT);
  const parts = k.key().vec()!;
  assert.equal(parts[0]!.sym().toString(), "PendingDeposit");
  assert.equal(Address.fromScVal(parts[1]!).toString(), USER);
});

test("no entries means nothing to say", () => {
  assert.deepEqual(summariseLife({ latestLedger: 100, entries: [] }), { kind: "none" });
});

test("the soonest live entry sets the time left", () => {
  const s = summariseLife({
    latestLedger: 1_000,
    entries: [
      { entry: "Shares", liveUntil: 1_000 + 17_280 * 30 },
      { entry: "PendingWithdraw", liveUntil: 1_000 + 17_280 * 10 },
    ],
  });
  assert.deepEqual(s, { kind: "live", secondsLeft: 17_280 * 10 * 5 });
});

test("one archived entry outweighs the others' months of life", () => {
  const s = summariseLife({
    latestLedger: 6_019_404,
    entries: [
      { entry: "Shares", liveUntil: 6_500_000 },
      { entry: "PendingDeposit", liveUntil: 0 },
    ],
  });
  assert.deepEqual(s, { kind: "archived", entries: ["PendingDeposit"] });
});
