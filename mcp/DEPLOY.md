# Deploying the Academy MCP Server to Cloudflare Workers (WP2)

Target: `https://mcp.openkubes.org/mcp` (Worker `openkubes-academy-mcp`, configuration `mcp/wrangler.toml`).
Status: **qualified locally, not deployed.** Every step below that touches Cloudflare, GitHub settings or DNS is
done by the Product Owner.

## What was qualified

| Item | Result |
| --- | --- |
| Toolchain | wrangler 4.173.1, miniflare/workerd 5.20261208.1 / 1.20261208.1, exact versions in `package-lock.json` |
| Compatibility | `compatibility_date = "2026-12-01"`, no compatibility flags (no `nodejs_compat` needed) |
| Build | `npm run build:worker` = `wrangler deploy --dry-run --outdir build-worker`; byte-identical across clean installs (sha256 printed by the workflow) |
| Runtime tests | `npm run test:worker`: the built bundle in local workerd (`wrangler dev`, Miniflare) with the official MCP client: all nine tools in EN and DE against `dist/`, negative cases, protocol versions 2024-10-07 to 2025-11-25, Origin, 64 KiB request limit (at and over), 256 KiB response limit, rate limit (429 + `Retry-After`), integrity failure (503), no application output |
| Node tests | the existing 93 tests unchanged and green |

## Decisions

- **Anonymous, public, read-only.** The curriculum is published content (CC BY 4.0, also served at
  trainer.openkubes.org). The server exposes nothing else: no accounts, no learner data, no write tools, no
  credentials, no outbound requests. An access token would add a secret to every AI client without protecting
  anything, so access is anonymous. Abuse is bounded by the rate limit and the request/response limits.
- **One hostname.** Custom Domain `mcp.openkubes.org`; `workers_dev = false` and `preview_urls = false`, so there is
  no `*.workers.dev` address and no per-version preview URL.
- **No storage.** No Durable Objects, KV, D1, R2, queues or service bindings; no sessions. The only binding is the
  Rate Limiting binding, whose counters Cloudflare keeps per location; the Worker cannot read them.
- **Browser origins.** `ALLOWED_ORIGINS = ""`: requests with an `Origin` header are rejected (403). ChatGPT and
  Claude call MCP servers from their backends without `Origin`. Add origins only if a browser-based client
  needs them (comma-separated, exact `https://host`).
- **Rate limit.** 300 requests per 60 s per client IP and Cloudflare location (approximate). AI platforms share
  egress IPs, so the limit is an abuse guard, not a per-user quota; tune after go-live.

## Privacy and platform logging

- The application logs nothing (tested in Node and in workerd).
- `observability.enabled = false` and `observability.logs.enabled = false`: no Workers Logs and no traces are
  stored. No Logpush job, no Tail Worker, no Analytics Engine binding. `upload_source_maps = false`.
- Cloudflare still processes connection data (IP address, request metadata) to deliver and protect the service
  and shows aggregated metrics (request counts, errors, CPU time) in the dashboard. `wrangler tail` streams live
  requests only while someone runs it; do not use it in production without a reason.
- Consequence for the privacy notice: openkubes.org must name `mcp.openkubes.org`, Cloudflare as the hosting
  provider and the rate limit by IP; see the separate privacy-notice pull request in `openkubes/openkubes`.

## Product Owner steps (first deployment)

1. **Cloudflare zone.** A Workers Custom Domain needs `openkubes.org` as an **active zone in the Cloudflare
   account** that runs the Worker. As far as recorded here, the DNS of openkubes.org is managed in Route 53, not
   on Cloudflare; please confirm. If it is not on Cloudflare, decide one of:
   - move the `openkubes.org` zone to Cloudflare (nameserver change; recreate all existing records first,
     including `trainer`, GitHub Pages records, mail records and the `_github-pages-challenge` TXT), or
   - choose another hostname in a zone that is already on Cloudflare (then change `routes` in `wrangler.toml`
     in a separate pull request).
   Without an active zone the deploy fails at the route step; nothing else is created.
2. **API token.** Create a Cloudflare API token from the template *Edit Cloudflare Workers*, restricted to this
   account and to the zone `openkubes.org` (it must be allowed to manage the Worker, its routes/Custom Domain and
   the zone's DNS record for `mcp`). Remove every permission the deployment does not use; give it an expiry.
3. **GitHub environment** `mcp-cloudflare` in `openkubes/ok-academy`: deployment branch `main` only, optional
   required reviewer; environment secrets `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Nothing in the
   repository.
4. **Kill switch:** repository variable `MCP_WORKER_DEPLOY_ENABLED` = `true` (set `false` to block every
   deployment).
5. **Privacy notice:** merge the `openkubes/openkubes` privacy pull request together with the go-live.
6. **Dry run:** Actions → *MCP Worker deployment (manual only)* → branch `main`, `dry_run` checked. Checks the
   SHA, requires green `validate` and `mcp` on it, runs all tests and stores the bundle.
7. **Deploy:** same workflow, `dry_run` unchecked, `expected_sha` = full SHA of the reviewed `main`,
   `deploy_confirmation` = `DEPLOY_MCP_OPENKUBES_ORG`. The job uploads exactly the tested bundle
   (`--no-bundle`, sha256 checked), tags the version with the SHA and runs a smoke test (`/healthz`, `tools/list`,
   `GET /mcp` = 405). The first deploy creates the DNS record and certificate for `mcp.openkubes.org`.
8. **Acceptance:** MCP Inspector or a real client against `https://mcp.openkubes.org/mcp`; then the ChatGPT
   integration (GPT).

## Later deployments

Merge the reviewed change, then steps 6 and 7 with the new SHA. A new curriculum version reaches the Worker
only through `dist/` on `main` and a new deployment.

## Rollback

Cloudflare keeps previous Worker versions. With the API token in the shell (never committed):

    cd mcp
    npx wrangler deployments list            # current and previous deployments (version ids, messages with SHA)
    npx wrangler rollback <version-id> --message "rollback to <sha>"

Or in the dashboard: Workers & Pages → `openkubes-academy-mcp` → Deployments → *Rollback*. A rollback does not
change `main`; fix forward with a reviewed pull request and a new deployment.

**Take the service offline:** remove the Custom Domain `mcp.openkubes.org` from the Worker (Settings → Domains
& Routes) or delete the Worker. Then set `MCP_WORKER_DEPLOY_ENABLED` to `false`.
