"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { deployment, instances } from "../../lib/deployment.ts";
import { amount, duration, when } from "../../lib/format.ts";
import {
  INDEX_URL,
  keeperTiming,
  parseIndex,
  tallyByVault,
  type StatusIndex,
  type StatusRound,
} from "../../lib/status.ts";
import { vaultName } from "../../lib/vault-name.ts";

const COLS = "150px 58px 150px 110px 1fr 120px";
const SHOWN = 40;

/**
 * Is the keeper running on time, and who has bought — every round the keeper has recorded, not
 * only the seven days the RPC still remembers.
 *
 * Read at runtime from the keeper's own evidence branch. If that read fails the page says so and
 * points at the Rounds page, which reads the chain directly for the last seven days.
 */
export default function StatusPage() {
  const [index, setIndex] = useState<StatusIndex | null>(null);
  const [error, setError] = useState<string | null>(null);
  const now = Math.floor(Date.now() / 1000);
  const d = deployment();

  useEffect(() => {
    let live = true;
    fetch(INDEX_URL, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return parseIndex(await r.json());
      })
      .then((i) => live && setIndex(i))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, []);

  const names = new Map(instances().map((i) => [i.vaultId, vaultName(i.epochDuration, i.strikeBpsOtm)]));
  const nameOf = (id: string) => names.get(id) ?? `${id.slice(0, 4)}…${id.slice(-4)}`;
  const tx = (h: string) => `https://stellar.expert/explorer/${d.network}/tx/${h}`;

  const head = (
    <div className="head">
      <div>
        <h1>Status</h1>
        <div className="phase" data-tone="quiet" style={{ marginTop: 14 }}>
          <span style={{ maxWidth: "78ch" }}>
            Whether the keeper runs on time, and every round it has recorded with who bought. Each row links
            to the transaction that closed it, so none of this has to be taken on trust.
          </span>
        </div>
      </div>
    </div>
  );

  if (error !== null) {
    return (
      <>
        {head}
        <article className="card">
          <h2>
            <span>The keeper&apos;s record could not be read</span>
            <em>{error}</em>
          </h2>
          <div className="body">
            <p className="sub" style={{ marginTop: 0 }}>
              The <Link href="/rounds/">Rounds page</Link> reads the last seven days straight from the chain
              and does not depend on this file.
            </p>
          </div>
        </article>
      </>
    );
  }

  if (index === null) {
    return (
      <>
        {head}
        <article className="card">
          <h2>
            <span>Reading the keeper&apos;s record…</span>
          </h2>
        </article>
      </>
    );
  }

  const timing = keeperTiming(index.passes, now);
  const tallies = tallyByVault(index.rounds);
  const outside = tallies.reduce((n, t) => n + t.outsideFills, 0);
  const pct = (x: number) => `${(x * 100).toFixed(1)}%`;

  return (
    <>
      {head}

      <article className="card">
        <h2>
          <span>Keeper on time</span>
          <em>
            {timing.partial
              ? `since this record began ${duration(timing.windowSeconds) ?? "just now"} ago`
              : "last 24 hours"}{" "}
            · asked to run every 10 minutes
          </em>
        </h2>
        <div className="stats">
          <div>
            <span className="k">Slots run</span>
            <span className="val">{pct(timing.deliveredShare)}</span>
            <span className="cap">
              {timing.passes} pass{timing.passes === 1 ? "" : "es"} in{" "}
              {Math.max(1, Math.ceil(timing.windowSeconds / 600))} ten-minute slot
              {Math.ceil(timing.windowSeconds / 600) > 1 ? "s" : ""}
            </span>
          </div>
          <div>
            <span className="k">Average gap</span>
            <span className="val">{duration(Math.round(timing.meanGap)) ?? "—"}</span>
            <span className="cap">between passes</span>
          </div>
          <div>
            <span className="k">Longest gap</span>
            <span className="val">{duration(timing.worstGap) ?? "—"}</span>
            <span className="cap">including the edges of the span</span>
          </div>
          <div>
            <span className="k">Last pass</span>
            <span className="val">
              {timing.lastPassAgo === null ? "—" : `${duration(timing.lastPassAgo) ?? "just now"} ago`}
            </span>
            <span className="cap">record written {when(index.generatedAt)}</span>
          </div>
        </div>
      </article>

      <article className="card">
        <h2>
          <span>Who bought</span>
          <em>
            {index.rounds.length} rounds recorded · {outside} fill{outside === 1 ? "" : "s"} from outside the
            project
          </em>
        </h2>
        <div className="tbl">
          <div className="tr th" style={{ gridTemplateColumns: "1fr 90px 90px 90px 110px 110px 150px" }}>
            <span>Vault</span>
            <span className="num">Rounds</span>
            <span className="num">Sold</span>
            <span className="num">No buyer</span>
            <span className="num">Our own fills</span>
            <span className="num">Outside fills</span>
            <span className="num">Median close after expiry</span>
          </div>
          {tallies.map((t) => (
            <div
              className="tr"
              key={t.vault}
              style={{ gridTemplateColumns: "1fr 90px 90px 90px 110px 110px 150px" }}
            >
              <span data-l="Vault">
                <b>{nameOf(t.vault)}</b>
              </span>
              <span data-l="Rounds" className="num">
                {t.rounds}
              </span>
              <span data-l="Sold" className="num">
                {t.sold}
              </span>
              <span data-l="No buyer" className="num">
                {t.lapsed}
              </span>
              <span data-l="Our own fills" className="num">
                {t.selfFills}
              </span>
              <span data-l="Outside fills" className="num">
                {t.outsideFills}
              </span>
              <span data-l="Median close after expiry" className="num">
                {t.medianCloseDelay === null ? (
                  <span className="muted">—</span>
                ) : (
                  duration(t.medianCloseDelay)
                )}
              </span>
            </div>
          ))}
        </div>
        <div className="body">
          <p className="sub" style={{ marginTop: 0, maxWidth: "82ch" }}>
            &quot;Our own&quot; means an address the project controls, listed publicly in the
            repository&apos;s <code>deployments/self-addresses.json</code>. Those fills tested the auction;
            they are not demand.
          </p>
        </div>
      </article>

      <article className="card">
        <h2>
          <span>Recent rounds</span>
          <em>
            newest {Math.min(SHOWN, index.rounds.length)} of {index.rounds.length}
          </em>
        </h2>
        <div className="tbl">
          <div className="tr th" style={{ gridTemplateColumns: COLS }}>
            <span>Vault</span>
            <span>Round</span>
            <span>Closed</span>
            <span>Outcome</span>
            <span>Bought by</span>
            <span className="num">Close tx</span>
          </div>
          {index.rounds.slice(0, SHOWN).map((r: StatusRound) => (
            <div className="tr" key={`${r.vault}-${r.round}`} style={{ gridTemplateColumns: COLS }}>
              <span data-l="Vault">{nameOf(r.vault)}</span>
              <span data-l="Round">
                <b>{r.round}</b>
              </span>
              <span data-l="Closed" className="muted">
                {when(r.closedAt)}
              </span>
              <span data-l="Outcome">
                <span className="pill" data-o={r.outcome === "Settled" ? "settled" : undefined}>
                  {r.outcome === "Lapsed" ? "No buyer" : r.outcome}
                </span>
              </span>
              <span data-l="Bought by">
                {r.fills.length === 0 ? (
                  <span className="muted">—</span>
                ) : (
                  r.fills.map((f) => (
                    <a
                      key={f.txHash}
                      href={tx(f.txHash)}
                      target="_blank"
                      rel="noreferrer"
                      style={{ marginRight: 8 }}
                    >
                      {f.who === "self" ? "us" : `${f.bidder.slice(0, 4)}…${f.bidder.slice(-4)}`} ·{" "}
                      {amount(BigInt(f.notional), 0)} XLM ↗
                    </a>
                  ))
                )}
              </span>
              <span data-l="Close tx" className="num">
                {r.closeTx === null ? (
                  <span className="muted">—</span>
                ) : (
                  <a href={tx(r.closeTx)} target="_blank" rel="noreferrer">
                    {r.closeTx.slice(0, 4)}…{r.closeTx.slice(-4)} ↗
                  </a>
                )}
              </span>
            </div>
          ))}
        </div>
      </article>
    </>
  );
}
