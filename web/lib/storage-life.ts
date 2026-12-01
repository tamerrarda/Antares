/**
 * How long a depositor's entries stay live on-chain, and the one call that renews them.
 *
 * A position is three persistent entries: `Shares(user)`, `PendingDeposit(user)` and
 * `PendingWithdraw(user)`. Persistent entries have a time-to-live; one that runs out is archived,
 * not deleted, and since Protocol 23 any ordinary transaction that touches it restores it. So a
 * depositor normally never needs to think about this. `restore_position(user)` exists for the case
 * where nobody has touched a position for a long time: anyone may call it, it renews all three
 * entries (and the rounds they point at), and pausing the vault does not stop it.
 *
 * The keys are built by hand because the contract's `DataKey` is not part of the generated
 * bindings. A `#[contracttype]` enum variant with fields encodes as a vector of the variant's name
 * as a symbol followed by its fields, which is what `ledgerKeyFor` writes.
 */
import { Address, rpc, xdr } from "@stellar/stellar-sdk";

/** The three entries a position is made of, by their `DataKey` variant names. */
export const POSITION_ENTRIES = ["Shares", "PendingDeposit", "PendingWithdraw"] as const;
export type PositionEntry = (typeof POSITION_ENTRIES)[number];

/**
 * Seconds per ledger, for turning a ledger count into a duration. Close times vary around five to
 * six seconds; five gives the shorter, more cautious estimate, and the copy says "about".
 */
export const SECONDS_PER_LEDGER = 5;

export function ledgerKeyFor(vaultId: string, user: string, entry: PositionEntry): xdr.LedgerKey {
  return xdr.LedgerKey.contractData(
    new xdr.LedgerKeyContractData({
      contract: new Address(vaultId).toScAddress(),
      key: xdr.ScVal.scvVec([xdr.ScVal.scvSymbol(entry), new Address(user).toScVal()]),
      durability: xdr.ContractDataDurability.persistent(),
    }),
  );
}

export interface StorageLife {
  readonly latestLedger: number;
  /**
   * The entries that exist. RPC also returns archived ones, with a `liveUntil` already in the past
   * (measured on testnet: `0` for a pending deposit untouched for about 35 days).
   */
  readonly entries: readonly { readonly entry: PositionEntry; readonly liveUntil: number }[];
}

export type LifeSummary =
  | { readonly kind: "none" }
  | { readonly kind: "archived"; readonly entries: readonly PositionEntry[] }
  | { readonly kind: "live"; readonly secondsLeft: number };

/**
 * What to tell the depositor, from the entry that runs out first. Pure.
 *
 * Archived wins over live: one archived entry is the thing worth acting on even if the others have
 * months left.
 */
export function summariseLife(life: StorageLife, secondsPerLedger = SECONDS_PER_LEDGER): LifeSummary {
  if (life.entries.length === 0) return { kind: "none" };
  const archived = life.entries.filter((e) => e.liveUntil < life.latestLedger).map((e) => e.entry);
  if (archived.length > 0) return { kind: "archived", entries: archived };
  const soonest = Math.min(...life.entries.map((e) => e.liveUntil));
  return { kind: "live", secondsLeft: (soonest - life.latestLedger) * secondsPerLedger };
}

export async function readStorageLife(rpcUrl: string, vaultId: string, user: string): Promise<StorageLife> {
  const server = new rpc.Server(rpcUrl, { allowHttp: false });
  const keys = POSITION_ENTRIES.map((e) => ledgerKeyFor(vaultId, user, e));
  const res = await server.getLedgerEntries(...keys);
  const byKey = new Map(POSITION_ENTRIES.map((e, i) => [keys[i]!.toXDR("base64"), e]));
  const entries = res.entries.flatMap((r) => {
    const entry = byKey.get(r.key.toXDR("base64"));
    return entry === undefined || r.liveUntilLedgerSeq === undefined
      ? []
      : [{ entry, liveUntil: r.liveUntilLedgerSeq }];
  });
  return { latestLedger: res.latestLedger, entries };
}
