#!/usr/bin/env node
/**
 * The keeper's entry point.
 *
 * Config is **env only** (08-OFFCHAIN §1), contract ids are **plural** — one process loops over
 * every deployed instance (D-47) — and per-instance state is derived from `epoch()` each pass and
 * never cached across restarts.
 *
 * ```
 * RPC_URL=…  NETWORK_PASSPHRASE=…  VAULT_IDS=C…,C…  FEED_ID=C…  KEEPER_SECRET=S…  pnpm --filter @antares/keeper start
 * ```
 *
 * # What happens when this process is not running
 *
 * Rounds open and close later than they otherwise would, and nothing else. Every entry point it
 * calls is permissionless, so a depositor, a bidder or a passer-by can do the same work from the
 * UI or a CLI — three public documents say so, and the trust model's whole keeper argument rests on
 * it. **Switching this off is meant to be boring** (D-09), and the σ samples are the only thing that
 * cannot be recovered afterwards.
 */

import { Keypair, rpc } from "@stellar/stellar-sdk";

import { makeChannel } from "./alert-delivery.ts";
import { fileStore } from "./archive.ts";
import { readSelfAddresses, writeIndex } from "./index-file.ts";
import { makeArchivist } from "./archivist.ts";
import { rpcSource } from "./rpc-source.ts";
import { archivePass, loop, type Sink } from "./runner.ts";
import { makeVaultClient, makeVaultReader } from "./vault.ts";

function need(name: string): string {
  const v = process.env[name]?.trim();
  if (!v) {
    console.error(`\nMissing ${name}. See the header of keeper/index.ts.\n`);
    process.exit(2);
  }
  return v;
}

async function main(): Promise<void> {
  const rpcUrl = need("RPC_URL");
  const passphrase = need("NETWORK_PASSPHRASE");
  const vaultIds = need("VAULT_IDS")
    .split(",")
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  const feedId = need("FEED_ID");
  const assetSymbol = process.env["ASSET_SYMBOL"]?.trim() ?? "XLM";

  // **Archiving needs no key, and waiting for one is how history gets lost.** Every read this mode
  // makes is a simulation against a public address; it decides nothing and signs nothing. The
  // unrecoverable job therefore does not wait on the recoverable one's credential — see
  // `archivePass`, and D-90 for what the waiting cost the first time.
  const archiveOnly = process.argv.includes("--archive-only");
  const signer = archiveOnly ? null : Keypair.fromSecret(need("KEEPER_SECRET"));

  const server = new rpc.Server(rpcUrl);
  // Delivery rules live in `alert-delivery.ts`: two kinds only, a resend cadence, and awaited
  // before a one-shot run exits. The ledger sits beside the evidence so `keeper-state` carries it
  // from one `--once` run to the next.
  const channel = makeChannel({
    url: process.env["ALERT_WEBHOOK"],
    ledgerPath: `${process.env["EVIDENCE_ROOT"]?.trim() ?? "evidence"}/.working/alerts.json`,
  });
  const sink: Sink = {
    debug: (m, f) => {
      if (process.env["LOG_LEVEL"] === "debug") console.log(`debug ${m}`, f ?? "");
    },
    info: (m, f) => console.log(`info  ${m}`, f ?? ""),
    warn: (m, f) => console.warn(`warn  ${m}`, f ?? ""),
    alert: (a) => channel.emit(a),
  };

  const vaults =
    signer === null
      ? []
      : vaultIds.map((vaultId) =>
          makeVaultClient({ server, passphrase, vaultId, signer, feedId, assetSymbol }),
        );

  // The archive is not optional in production and is constructed here rather than inside `loop`,
  // because where the evidence lands is deployment configuration and the loop has no business
  // knowing a filesystem exists. `EVIDENCE_ROOT` defaults beside the repo's own `evidence/`.
  const evidenceRoot = process.env["EVIDENCE_ROOT"]?.trim() ?? "evidence";
  const network = process.env["NETWORK"]?.trim() ?? "testnet";
  const archivist = makeArchivist({
    rpc: rpcSource(server),
    store: fileStore(evidenceRoot),
    root: evidenceRoot,
    network,
  });

  // The browser-readable index beside the dated files. Rebuilt after every pass and never allowed
  // to fail one: it is derived, and the next pass rebuilds it.
  const refreshIndex = () => {
    try {
      const selfPath = process.env["SELF_ADDRESSES"]?.trim() || "deployments/self-addresses.json";
      const n = writeIndex(evidenceRoot, network, readSelfAddresses(selfPath), Math.floor(Date.now() / 1000));
      console.log(`keeper: index rebuilt, ${n} round(s)`);
    } catch (error) {
      console.log(`keeper: index not rebuilt (${error instanceof Error ? error.message : String(error)})`);
    }
  };

  console.log(`keeper: archiving to ${evidenceRoot}/ — a round not watched from its opening is not written`);

  if (signer === null) {
    // `SOURCE_ADDRESS` is any account that exists on this network — the simulations quote a
    // sequence number from it and nothing else. It is read from the deployment record rather than
    // written here for the same reason the vault ids are.
    const sourceAddress = need("SOURCE_ADDRESS");
    const readers = vaultIds.map((vaultId) =>
      makeVaultReader({ server, passphrase, vaultId, sourceAddress, feedId, assetSymbol }),
    );
    console.log(`keeper: --archive-only over ${readers.length} vault(s); nothing will be signed`);
    await archivePass(readers, sink, archivist);
    refreshIndex();
    await channel.flush();
    console.log("keeper: archive pass complete");
    return;
  }

  console.log(`keeper: ${vaults.length} vault(s), signer ${signer.publicKey()}`);
  console.log("keeper: holds no admin key; every call it makes is permissionless (D-09)");

  // One pass over every vault, then exit — for a scheduler that owns the interval instead of us.
  //
  // **Not a second code path.** It is `loop` with a `running` that is false after the first sweep,
  // so a cron and a daemon execute the same `pass` in the same order and a bug cannot exist in one
  // and not the other. The exit code is the *scheduler's* concern, not the vault's: a pass that
  // could not settle is normal (somebody else did, or the guard said no) and must not be reported
  // as a failed job, so `--once` exits 0 unless the process itself could not run.
  if (process.argv.includes("--once")) {
    let swept = false;
    await loop(vaults, sink, {
      archivist,
      running: () => {
        if (swept) return false;
        swept = true;
        return true;
      },
    });
    refreshIndex();
    await channel.flush();
    console.log("keeper: one pass complete");
    return;
  }

  let running = true;
  for (const sig of ["SIGINT", "SIGTERM"] as const) {
    process.on(sig, () => {
      console.log(`keeper: ${sig} — finishing the pass and stopping. Rounds still close without us.`);
      running = false;
    });
  }

  await loop(vaults, sink, { running: () => running, archivist });
}

await main();
