"use client";

import { resolveRpcUrl } from "@antares/common/networks";
import { useEffect, useState } from "react";

import { duration } from "../lib/format.ts";
import { readStorageLife, summariseLife, type LifeSummary } from "../lib/storage-life.ts";
import { vaultName } from "../lib/vault-name.ts";
import { network, writeClient } from "../lib/vault.ts";
import type { FleetRow } from "./useFleet.ts";
import { useAction } from "./useAction.ts";
import { useWallet } from "./useWallet.ts";

/**
 * Storage lifetime per vault, and the `restore_position` button.
 *
 * Rarely needed, and the copy says so: any ordinary transaction on a position renews it. The
 * button exists for a position nobody has touched in a long time, and it is the only control in
 * the app for a call that anyone may make on anyone's behalf.
 */
export function StorageLife({ rows }: { readonly rows: readonly FleetRow[] }) {
  const wallet = useWallet();
  const { busy, run } = useAction(wallet);
  const [life, setLife] = useState<ReadonlyMap<string, LifeSummary | "error">>(new Map());
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    if (wallet.address === null) return;
    const user = wallet.address;
    let live = true;
    const env = { NETWORK: process.env["NEXT_PUBLIC_NETWORK"] };
    const rpcUrl = resolveRpcUrl(network(env), env);
    void Promise.all(
      rows.map(async (r) => {
        try {
          const summary: LifeSummary | "error" = summariseLife(
            await readStorageLife(rpcUrl, r.instance.vaultId, user),
          );
          return [r.instance.vaultId, summary] as const;
        } catch {
          const failed: LifeSummary | "error" = "error";
          return [r.instance.vaultId, failed] as const;
        }
      }),
    ).then((pairs) => {
      if (live) setLife(new Map<string, LifeSummary | "error">(pairs));
    });
    return () => {
      live = false;
    };
  }, [rows, wallet.address, refresh]);

  if (wallet.address === null) return null;
  const shown = rows.filter((r) => {
    const s = life.get(r.instance.vaultId);
    return s !== undefined && s !== "error" && s.kind !== "none";
  });
  if (shown.length === 0) return null;

  async function extend(suffix: string) {
    if (wallet.address === null) return;
    const env = { NETWORK: process.env["NEXT_PUBLIC_NETWORK"] };
    const result = await run(
      `restore-${suffix}`,
      writeClient(wallet.address, env, suffix).restore_position({ user: wallet.address }),
    );
    if (result?.status === "sent") setRefresh((n) => n + 1);
  }

  return (
    <article className="card">
      <h2>
        <span>Storage lifetime</span>
        <em>rarely needed</em>
      </h2>
      <div className="body">
        <p className="sub" style={{ marginTop: 0, maxWidth: "82ch" }}>
          Your position is kept on-chain for a limited time and renewed whenever you use it. If nobody touches
          it for a long time it is archived, never deleted: your next transaction brings it back.{" "}
          <b>Extend</b> renews it now, without moving any funds.
        </p>
        {shown.map((r) => {
          const s = life.get(r.instance.vaultId) as LifeSummary;
          const suffix = r.instance.tokenSuffix;
          return (
            <div
              key={r.instance.vaultId}
              style={{
                display: "flex",
                flexWrap: "wrap",
                justifyContent: "space-between",
                alignItems: "center",
                gap: 12,
                marginTop: 12,
              }}
            >
              <span>
                <b>{vaultName(r.instance.epochDuration, r.instance.strikeBpsOtm)}</b>{" "}
                {s.kind === "archived" ? (
                  <span>· archived — still yours, and restored by any transaction or by Extend</span>
                ) : s.kind === "live" ? (
                  <span className="muted">· about {duration(s.secondsLeft) ?? "0 s"} left</span>
                ) : null}
              </span>
              <button
                type="button"
                className={`ghost${s.kind === "archived" ? " hot" : ""}`}
                disabled={busy !== null || wallet.wrongNetwork}
                onClick={() => void extend(suffix)}
              >
                {busy === `restore-${suffix}` ? "Waiting…" : "Extend"}
              </button>
            </div>
          );
        })}
      </div>
    </article>
  );
}
