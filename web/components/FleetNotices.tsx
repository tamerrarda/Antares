"use client";

import { useEffect, useState } from "react";

import { downloadCalendar } from "../lib/calendar.ts";
import { instances } from "../lib/deployment.ts";
import { amount, duration, when } from "../lib/format.ts";
import { nextAuction } from "../lib/next-auction.ts";
import { canRedeemPending } from "../lib/phase.ts";
import { auctionReminders } from "../lib/reminders.ts";
import { vaultName } from "../lib/vault-name.ts";
import { writeClient } from "../lib/vault.ts";
import { useAction } from "./useAction.ts";
import { useFleet } from "./useFleet.ts";
import { useWallet } from "./useWallet.ts";

const BASE = process.env["NEXT_PUBLIC_BASE_PATH"] ?? "";

/**
 * Two notices that belong on every page, read from one pass over the fleet.
 *
 * **When the next auction is.** A buyer who arrives outside the 45-minute window has nothing to
 * do, and until now only the vault page said when the next one opens, one vault at a time.
 *
 * **A deposit waiting to be collected.** A deposit made while a round runs waits, and after the
 * round it has to be collected once. Depositors who were never told left a vault unable to open a
 * round for two months, because the prompt lived only on the vault page they never came back to.
 * Now any page they open says so, with the button.
 */
export function FleetNotices() {
  const wallet = useWallet();
  const [refresh, setRefresh] = useState(0);
  const { rows } = useFleet(wallet.address, refresh);
  const { busy, run } = useAction(wallet);
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));

  useEffect(() => {
    const t = setInterval(() => setNow(Math.floor(Date.now() / 1000)), 15_000);
    return () => clearInterval(t);
  }, []);

  const byId = new Map(instances().map((i) => [i.vaultId, i]));
  const nameOf = (vaultId: string) => {
    const i = byId.get(vaultId);
    return i === undefined ? "a vault" : `the ${vaultName(i.epochDuration, i.strikeBpsOtm)} vault`;
  };
  const linkTo = (vaultId: string) => `${BASE}/?v=${byId.get(vaultId)?.tokenSuffix ?? ""}`;

  const next = nextAuction(rows.map((r) => ({ vaultId: r.instance.vaultId, epoch: r.epoch })));

  const collectable = rows.filter(
    (r) =>
      r.epoch !== null && r.position !== null && r.position.pending_deposit > 0n && canRedeemPending(r.epoch),
  );

  const upcoming = auctionReminders(
    rows.map((r) => ({
      vaultId: r.instance.vaultId,
      name: vaultName(r.instance.epochDuration, r.instance.strikeBpsOtm),
      epoch: r.epoch,
    })),
    now,
  );
  const remindMe =
    upcoming.length === 0 ? null : (
      <>
        {" · "}
        <button
          type="button"
          className="linkish"
          onClick={() => downloadCalendar("antares-next-auctions.ics", upcoming)}
        >
          remind me ({upcoming.length === 1 ? "calendar" : `${upcoming.length} vaults, calendar`})
        </button>
      </>
    );

  async function collect(suffix: string) {
    if (wallet.address === null) return;
    const env = { NETWORK: process.env["NEXT_PUBLIC_NETWORK"] };
    const client = writeClient(wallet.address, env, suffix);
    const result = await run(`redeem-${suffix}`, client.redeem_shares({ from: wallet.address }));
    if (result?.status === "sent") setRefresh((n) => n + 1);
  }

  return (
    <>
      {collectable.map((r) => (
        <div key={r.instance.vaultId} className="notice notice-act" role="status">
          <span>
            <b>{amount(r.position!.pending_deposit)} XLM is waiting</b> in the{" "}
            {vaultName(r.instance.epochDuration, r.instance.strikeBpsOtm)} vault. The round it waited for has
            ended; collect it once to turn it into shares.
          </span>
          <button
            type="button"
            className="ghost hot"
            disabled={busy !== null || wallet.wrongNetwork}
            onClick={() => void collect(r.instance.tokenSuffix)}
          >
            {busy === `redeem-${r.instance.tokenSuffix}` ? "Waiting…" : "Collect as shares"}
          </button>
        </div>
      ))}

      {next !== null && (
        <div className="notice" role="status">
          {next.kind === "live" ? (
            <span>
              <b>Auction live</b> · {nameOf(next.vaultId)} · {duration(next.endsAt - now) ?? "closing"} left ·{" "}
              <a href={linkTo(next.vaultId)}>go to the auction →</a>
              {remindMe}
            </span>
          ) : next.estimated ? (
            <span>
              <b>Next auction</b> · {nameOf(next.vaultId)} · around {when(next.at)}, if the current round
              closes on time · <a href={linkTo(next.vaultId)}>see the vault →</a>
              {remindMe}
            </span>
          ) : next.at > now ? (
            <span>
              <b>Next auction</b> · {nameOf(next.vaultId)} · can open from {when(next.at)} (in{" "}
              {duration(next.at - now)}), usually within ten minutes of that ·{" "}
              <a href={linkTo(next.vaultId)}>see the vault →</a>
              {remindMe}
            </span>
          ) : (
            <span>
              <b>Next auction</b> · {nameOf(next.vaultId)} · can open now, usually within ten minutes ·{" "}
              <a href={linkTo(next.vaultId)}>see the vault →</a>
              {remindMe}
            </span>
          )}
        </div>
      )}
    </>
  );
}
