/**
 * Keeper pinger: a Cloudflare Worker whose only job is to start the keeper on time.
 *
 * GitHub's scheduler delivers a small fraction of a `*\/10` cron in this repository (measured at
 * about 3 %, with gaps of up to ten hours). Cloudflare's cron triggers are punctual, so this Worker
 * fires every ten minutes and calls the `workflow_dispatch` entry `keeper.yml` already has. Nothing
 * inside the keeper changes, and GitHub's own cron stays in place as an independent fallback.
 * `concurrency: keeper` in the workflow stops the two from overlapping.
 *
 * It holds one secret, `GITHUB_TOKEN`: a fine-grained token for this repository only, with
 * `Actions: read and write` and nothing else, set to expire. It cannot touch code, contracts or
 * funds. The worst a leaked token can do is start the keeper, which anyone can already run.
 *
 * Rollback: delete the Worker. The repository then behaves exactly as it did before.
 */

const REPO = "tamerrarda/Antares";
const WORKFLOW = "keeper.yml";
const REF = "main";

export default {
  async scheduled(_controller, env, ctx) {
    ctx.waitUntil(dispatch(env));
  },

  // No public surface: the Worker has no route and answers nothing. It is a timer, not a service.
  async fetch() {
    return new Response("Not found", { status: 404 });
  },
};

async function dispatch(env) {
  const res = await fetch(
    `https://api.github.com/repos/${REPO}/actions/workflows/${WORKFLOW}/dispatches`,
    {
      method: "POST",
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${env.GITHUB_TOKEN}`,
        "x-github-api-version": "2022-11-28",
        "user-agent": "keeper-pinger",
        "content-type": "application/json",
      },
      body: JSON.stringify({ ref: REF }),
    },
  );
  // 204 is success. Anything else lands in the Worker's logs (`wrangler tail`), and the measured
  // on-time rate (`scripts/keeper-ontime.ts`) is what shows whether it matters.
  if (res.status !== 204) {
    console.error(`dispatch failed: HTTP ${res.status} ${await res.text()}`);
  }
}
