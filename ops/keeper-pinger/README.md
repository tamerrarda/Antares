# keeper-pinger

A Cloudflare Worker that starts the keeper workflow every ten minutes.

GitHub's scheduler runs this repository's `*/10` keeper cron only a few percent of the time, with
gaps of several hours. Rounds still close, because closing is permissionless, but late. This Worker
calls the workflow's `workflow_dispatch` on a punctual cron. The keeper itself is unchanged, and
GitHub's cron stays as a fallback.

## Setup (once)

1. **Token.** GitHub → Settings → Developer settings → Fine-grained tokens → Generate:
   - Repository access: *Only select repositories* → `tamerrarda/Antares`
   - Permissions: **Actions: Read and write**. Nothing else.
   - Expiration: 90 days (renew before it lapses; the on-time rate will show it if you don't).
2. **Deploy** (Cloudflare free plan is enough):
   ```sh
   cd ops/keeper-pinger
   npx wrangler login
   npx wrangler secret put GITHUB_TOKEN   # paste the token
   npx wrangler deploy
   ```
3. **Check** that runs now arrive every ten minutes:
   ```sh
   gh run list --workflow keeper.yml -L 20 --json event,createdAt
   ```
   Runs started by the Worker show `event: workflow_dispatch`.

## What it can and cannot do

The token can start, cancel and re-run workflows in this one repository. It cannot read or change
code, secrets, contracts or funds. Starting the keeper is something anyone may do; every call the
keeper makes is permissionless.

## Rollback

`npx wrangler delete`. The repository is then exactly as it was before.

## Success criterion

Over 24 hours, at least 95 % of the ten-minute slots get a run and the mean gap is at most 12
minutes, measured by `pnpm --filter @antares/scripts keeper-ontime`. If that does not hold, the
Worker is the wrong instrument and an always-on host is next.
