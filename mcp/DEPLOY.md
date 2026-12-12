# Deploying the Academy MCP Server to Cloudflare Workers (WP2)

**Phase 1 (temporary hosting):** Worker `openkubes-academy-mcp` at the Cloudflare account's workers.dev address,
`https://openkubes-academy-mcp.<account-subdomain>.workers.dev/mcp`. Configuration `mcp/wrangler.toml`.
Status: **qualified locally, not deployed.** Every step below that touches Cloudflare or GitHub settings is done
by the Product Owner.

**Domain decision (2026-12-12):** `openkubes.org` stays entirely in AWS Route 53; no DNS migration to Cloudflare
and no custom domain or route for this Worker. `mcp.openkubes.org` is set up later on the permanent OpenKubes BYOH
workload cluster at Scaleway (phase 2, same core as an OCI container).

## What was qualified

| Item | Result |
| --- | --- |
| Toolchain | wrangler 4.173.1, miniflare 5.20261208.1, workerd 1.20261208.1; exact versions in `package-lock.json` |
| Compatibility | `compatibility_date = "2026-12-01"`, no compatibility flags (no `nodejs_compat` needed) |
| Build | `npm run build:worker` = `wrangler deploy --dry-run --outdir build-worker`; byte-identical across clean installs (sha256 shown by the workflow) |
| Runtime tests | `npm run test:worker`: the built bundle in local workerd (`wrangler dev`) with the official MCP client: all nine tools in EN and DE against `dist/`, negative cases, protocol versions 2024-10-07 to 2025-11-25, Origin, 64 KiB request limit (at and over), 256 KiB response limit, rate limit (429 + `Retry-After`), integrity failure (503), no application output, and the public smoke script |
| Node tests | the existing 93 tests unchanged and green |
| Deployment gates | `tests/test_ci_gate.sh`: CI gate (latest academy run, exact SHA, jobs validate and mcp) and release gate (phrase, kill switch) |

## Decisions

- **Anonymous, public, read-only.** The curriculum is published content (CC BY 4.0, also served at
  trainer.openkubes.org). The server exposes nothing else: no accounts, no learner data, no write tools, no
  credentials, no outbound requests. An access token would add a secret to every AI client without protecting
  anything, so access is anonymous. Abuse is bounded by the rate limit and the request/response limits.
- **One address.** Only the workers.dev address of this Worker (`workers_dev = true`); `preview_urls = false`, so
  no per-version preview URLs; no routes, no custom domain.
- **No storage.** No Durable Objects, KV, D1, R2, queues or service bindings; no sessions. The only binding is the
  Rate Limiting binding, whose counters Cloudflare keeps per location; the Worker cannot read them.
- **Browser origins.** `ALLOWED_ORIGINS = ""`: requests with an `Origin` header are rejected (403). ChatGPT and
  Claude call MCP servers from their backends without `Origin`. Add origins only if a browser-based client
  needs them (comma-separated, exact `https://host`).
- **Rate limit (accepted 2026-12-12).** 300 requests per 60 s per client IP and Cloudflare location, approximate.
  AI platforms share egress IPs, so this is an initial abuse guard, not a per-user quota. No further framework.

## Privacy and platform logging

- The application logs nothing (tested in Node and in workerd).
- `observability.enabled = false` and `observability.logs.enabled = false`: no Workers Logs and no traces are
  stored. No Logpush job, no Tail Worker, no Analytics Engine binding. `upload_source_maps = false`.
- Cloudflare still processes connection data (IP address, request metadata) to deliver and protect the service
  and shows aggregated metrics (request counts, errors, CPU time) in the dashboard. `wrangler tail` streams live
  requests only while someone runs it; do not use it in production without a reason.
- The privacy notice of openkubes.org gets a section for the MCP server: openkubes/openkubes#571 (draft), merged
  together with the go-live.

## Product Owner steps (first deployment)

1. **workers.dev subdomain.** In the Cloudflare account: Workers & Pages → the account's workers.dev subdomain
   (create it once if the account has none). The Worker URL is
   `https://openkubes-academy-mcp.<that-subdomain>.workers.dev`. No zone and no DNS record are needed.
2. **API token.** From the template *Edit Cloudflare Workers*, restricted to this account; remove zone permissions
   (no zone is used) and every other permission the deployment does not need; give it an expiry.
3. **GitHub environment** `mcp-cloudflare` in `openkubes/ok-academy`: deployment branch `main` only, optional
   required reviewer; environment secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Nothing in the
   repository.
4. **Kill switch:** repository variable `MCP_WORKER_DEPLOY_ENABLED` = `true` (set `false` to block every
   deployment; a live request then fails).
5. **Privacy notice:** merge openkubes/openkubes#571 together with the go-live.
6. **Dry run:** Actions → *MCP Worker deployment (manual only)* → branch `main`, `dry_run` checked. Checks main and
   the SHA, requires the latest academy CI run for that SHA to be completed and green with jobs `validate` and
   `mcp` (pending, failed or missing runs fail), runs all tests and stores the bundle.
7. **Deploy:** same workflow, `dry_run` unchecked, `expected_sha` = full SHA of the reviewed `main`,
   `deploy_confirmation` = `DEPLOY_MCP_OPENKUBES_ORG`. A wrong phrase or the kill switch off makes the run fail.
   The job uploads exactly the tested bundle (`--no-bundle`, sha256 checked), tags the version with the SHA, reads
   the workers.dev URL from the deploy output and runs `scripts/smoke.mjs` against it: `/healthz`, `GET /mcp` = 405,
   MCP initialize (stateless, server name), tools/list (nine read-only tools), tools/call `get_curriculum_info`
   in EN and DE with curriculum `0.2.1` and the bundle checksums of `dist/manifest.json`, and an unknown id
   rejected.
8. **Acceptance:** MCP Inspector or a real client against the workers.dev `/mcp` URL; then the ChatGPT
   integration (GPT).

The same smoke test can be run by hand: `cd mcp && npm ci --ignore-scripts && node scripts/smoke.mjs <url>`.

## Later deployments

Merge the reviewed change, wait for the academy CI run on `main`, then steps 6 and 7 with the new SHA. A new
curriculum version reaches the Worker only through `dist/` on `main` and a new deployment.

## Rollback

Cloudflare keeps previous Worker versions. With the API token in the shell (never committed):

    cd mcp
    npx wrangler deployments list            # current and previous deployments (version ids, messages with SHA)
    npx wrangler rollback <version-id> --message "rollback to <sha>"

Or in the dashboard: Workers & Pages → `openkubes-academy-mcp` → Deployments → *Rollback*. A rollback does not
change `main`; fix forward with a reviewed pull request and a new deployment.

**Take the service offline:** disable the workers.dev route of the Worker (Settings → Domains & Routes) or delete
the Worker. Then set `MCP_WORKER_DEPLOY_ENABLED` to `false`.

## Phase 2 (later, separate package)

`mcp.openkubes.org` on the OpenKubes BYOH workload cluster at Scaleway: the Node adapter (`src/node`) as an OCI
image, DNS in Route 53, rate limit at the ingress. Clients then move from the workers.dev URL to the new address:
update `mcp.endpoint` in `editions/web/config.json` (AI Tutor view of the trainer) and release the Web Edition,
and change the URL of every existing ChatGPT plugin and Claude connector.
