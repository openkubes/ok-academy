# OpenKubes Academy MCP Server 0.1.0 – release record (WP1–WP3)

| Item | Value |
| --- | --- |
| Server | `openkubes-academy` 0.1.0 (`mcp/`), read-only, stateless MCP Streamable HTTP |
| Curriculum | 0.2.1 (unchanged), bundle format 1 |
| Bundle checksums (SHA-256, `dist/manifest.json`) | `academy.de.json` `8c628a169879b7a13267936db40caf04a9d79c25f0278194398423f8a76f36dd`<br>`academy.en.json` `fff348c21e4b8fc3ecbaa12788b8ef0dcd854510fafbded035af76f59455186e` |
| Public endpoint (phase 1, temporary) | `https://openkubes-academy-mcp.ak-c3b.workers.dev/mcp` (Cloudflare Workers, workers.dev) |
| Deployed commit | `1c2c3c2ffe35c0da090042ad4e6a381957e2aef1` |
| Worker bundle | `build-worker/index.js`, sha256 `eeec197200a00caecbfa6f47d0439a6071e699486397dc6b1b322100d08354ac` |
| Cloudflare version | `763645ea-e2bd-4bc5-aaa8-7a69bebf2ba4` |
| Status | live; ChatGPT and Claude native MCP integration qualified on 2026-12-12; WP3 technically closed |

## Tools

`get_curriculum_info`, `list_chapters`, `get_lesson`, `get_flashcards`, `get_quiz`, `get_scenario`,
`get_action_contract`, `get_maturity`, `get_references`. All read-only (`readOnlyHint: true`,
`destructiveHint: false`, `idempotentHint: true`, `openWorldHint: false`), EN and DE, strict input schemas.
Commands appear only where an action contract records a verified mapping (19 Make mappings, no `ok` CLI mappings).

## WP1 – MCP server (local)

| Item | Evidence |
| --- | --- |
| Pull request | #11, reviewed head `ba4170a53e77b0f9620bb225fadee753c78c1be0`, signed |
| Merge commit | `92ccf0b4244a0982a936d86443497621d75ec3ad` (squash, signed) |
| CI on main | academy run 48980702616: `validate` and `mcp` success |
| Tests | 93 tests with the official MCP client against the Node adapter (HTTP) and the Worker adapter (fetch handler): every tool and every lesson, scenario and action in EN and DE against `dist/`; negative cases; HTTP rules; manifest integrity (7 tamper cases); no application logging |
| Findings | MCP-F01 (High, guarded request conversion) and MCP-F02 (Medium, response limit on the full HTTP body) fixed before merge |

## WP2 – Cloudflare Workers qualification

| Item | Evidence |
| --- | --- |
| Pull request | #12, reviewed head `42c44a500f50322f457947d17ebb354ebfc0c4e8`, signed |
| Merge commit | `1c2c3c2ffe35c0da090042ad4e6a381957e2aef1` (squash, signed) |
| CI on main | academy run 48987430232: `validate` and `mcp` success (93 Node tests, 52 workerd tests, 28 gate tests) |
| Runtime | wrangler 4.173.1, miniflare 5.20261208.1, workerd 1.20261208.1, `compatibility_date` 2026-12-01; reproducible bundle |
| Workers-runtime tests | built bundle in local workerd with the official MCP client: nine tools EN/DE against `dist/`, protocol versions 2024-10-07 to 2025-11-25, Origin, request limit at/over 64 KiB, response limit 256 KiB, rate limit 429, integrity failure 503, smoke script |
| Findings | WP2-F01 (CI gate: latest academy run on the exact SHA, fail closed), WP2-F02 (public smoke test: initialize, tools/list, tools/call, curriculum and checksums), WP2-F03 (live request with wrong phrase or kill switch off fails) fixed before merge |
| Domain decision | `openkubes.org` stays in AWS Route 53; phase 1 on workers.dev only; no custom domain, no preview URLs |

## Cloudflare deployment (2026-12-12, Product Owner with GPT)

| Run | Result |
| --- | --- |
| 48989488505 (dry run) | `build` success (gates, 93 + 52 tests, bundle stored); `deploy` skipped as intended |
| 48991269657, attempt 1 | `build` success: release gate allowed the live deployment of `1c2c3c2`; CI gate found academy run 48987430232 with `validate` and `mcp` green; 93 + 52 tests passed. `deploy` (job 150686349930) failed: `CLOUDFLARE_API_TOKEN` was empty at runtime, and Wrangler reported "In a non-interactive environment, it's necessary to set a CLOUDFLARE_API_TOKEN environment variable". The step then stopped at the URL check ("no workers.dev URL in the deploy output") because the pipeline did not pass on Wrangler's exit code (DM-03). Nothing was deployed. Cause confirmed independently by GPT and in the job log |
| Fix | both environment secrets (`CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`) set correctly in the GitHub environment `mcp-cloudflare`; no code change |
| 48991269657, attempt 2 (deploy re-run) | `deploy` success: bundle checksum `eeec1972…08354ac` verified (`sha256sum -c` OK), uploaded without re-bundling, version `763645ea-e2bd-4bc5-aaa8-7a69bebf2ba4`, URL `https://openkubes-academy-mcp.ak-c3b.workers.dev` |

**Public smoke test** (`scripts/smoke.mjs`, official MCP client, run 48991269657 attempt 2): the first
attempt saw `/healthz` 404 directly after the upload (the new workers.dev address was not yet live); the retry
10 s later passed:

    healthz ok (curriculum 0.2.1)
    GET /mcp 405 ok
    initialize ok (openkubes-academy 0.1.0, protocol 2025-11-25)
    tools/list ok (9 read-only tools)
    tools/call get_curriculum_info ok (curriculum 0.2.1, en and de, bundle checksums match dist/manifest.json)
    tools/call rejects an unknown id ok
    smoke: PASS

## ChatGPT native MCP qualification (GPT, 2026-12-12)

GPT tested the endpoint through the native ChatGPT integration: all nine tools reachable and working,
curriculum version 0.2.1 and the bundle checksums above confirmed, and eight content comparisons of selected
answers against the versioned `dist/` files successful. Recorded as reported by the Product Owner; the
detailed record is GPT's.

**ChatGPT plugin 1.0.1:** installed successfully with the official OpenKubes logo; plugin identity and MCP
endpoint unchanged; logo confirmed in the user interface. This was a cosmetic update.

**Post-update MCP smoke test (plugin 1.0.1, GPT, 2026-12-12):** `get_curriculum_info` called successfully through
the native ChatGPT MCP connection after the update: curriculum version 0.2.1, content counts and both bundle
checksums (`8c628a16…a76f36dd`, `fff348c2…59455186e`) unchanged.

## Claude native MCP qualification (Claude, 2026-12-12)

Custom connector "OpenKubes Academy" in the Cloudssky organization (Organization settings → Connectors,
custom connector (Web), URL without query string, sign-in method "No sign-in", access: all members). Tool
permissions: all nine tools "Always allow"; default for tools added later "Approval required".

| Call (native connector) | Result | Against `dist/` (main `1c2c3c2`) |
| --- | --- | --- |
| `get_curriculum_info` de | 0.2.1; 10 chapters (2 complete), 14 lessons, 37 flashcards, 24 quiz questions, 8 scenarios, 19 actions; checksums as above | identical |
| `list_chapters` en, curriculumVersion 0.2.1 | ch0 (0.1–0.5) and ch1 (1.1–1.9) complete; ch2–ch9 placeholders | identical |
| `get_lesson` 0.1 de and en | "Was ist OpenKubes?" / "What is OpenKubes?", 6 min, `[!experimental]` callout | Markdown byte-identical |
| `get_flashcards` de, chapter 0 | c01–c11 | identical |
| `get_quiz` en, chapter 0 | q01–q08, answers b,c,b,b,b,c,b,c | identical |
| `get_scenario` s01 de and en; list | "STOP beim Upgrade" / "STOP during upgrade", answer b; s01–s08 | identical |
| `get_action_contract` mgmt-init en and de | `make init WORKSPACE=~/openkubes/mgmt` verified; `ok-cli` command `null`; ok-lab `a651bf3`, not qualified | identical |
| `get_maturity` de | 4 levels, 17 capabilities (none qualified), releases not qualified, lab levels A–D | identical |
| `get_references` en, 2 ids | `ok-lab-a651bf3`, `po-2026-12-12-content-review` | identical |

**21 of 21 content comparisons passed. Negative tests (3):** `get_lesson` 9.9, `get_quiz` q999 and
`get_flashcards` chapter 42 were rejected with the list of valid values. Languages and versions outside
`en`/`de` and `0.2.1` are already blocked by the published schema in the client and rejected by the server in
the automated tests.

## Security and privacy configuration

- Anonymous, public, read-only: no accounts, no write tools, no credentials, no outbound requests, no stored
  learner data or request content. The application writes no logs (tested).
- Stateless: fresh server per request, no session id; no Durable Objects, KV, D1, R2, queues or services.
- Request body ≤ 64 KiB (413), complete response body ≤ 256 KiB; strict schemas; unknown ids rejected.
- `ALLOWED_ORIGINS = ""`: requests with an `Origin` header get 403 (ChatGPT and Claude call without one).
- Rate Limiting binding: 300 requests per 60 s per client IP and Cloudflare location, approximate, accepted as
  initial abuse guard.
- Cloudflare: Workers Logs and traces off, no source maps, no Logpush or Tail Worker; `workers_dev = true`,
  `preview_urls = false`. Cloudflare still processes connection data and shows aggregated metrics.
- Deployment: manual workflow only, exact SHA, CI gate and release gate (phrase, kill switch
  `MCP_WORKER_DEPLOY_ENABLED`), secrets only in the GitHub environment `mcp-cloudflare`; rollback with
  `wrangler rollback` or the dashboard (`mcp/DEPLOY.md`).
- Privacy notice: openkubes/openkubes#571 merged (`a5066a95a5466b495690e8c2037101ef3a7eac17`): section on the MCP
  server, Cloudflare Workers under a workers.dev address, rate-limit counters, Workers Logs off. **Legal review
  is still open**; "Last updated" was intentionally left unchanged until then.

## Phase 2 – migration to the permanent BYOH workload cluster (planned)

`https://mcp.openkubes.org/mcp` on the permanent OpenKubes BYOH workload cluster at Scaleway: the same core
through the Node adapter (`mcp/src/node`) as an OCI image, DNS in Route 53, rate limit at the ingress; not on the
management Kind cluster. Then: change `mcp.endpoint` in `editions/web/config.json` (shown in the trainer's AI Tutor
view since Web Edition 0.5.0) and release the Web Edition, move the existing ChatGPT and Claude connectors (internal
and any external ones) to the new URL, update the privacy notice,
and retire the workers.dev Worker (disable its route or delete it, set `MCP_WORKER_DEPLOY_ENABLED` to `false`).
Separate, approved work package.

## Deferred maintenance

| Id | Area | Item |
| --- | --- | --- |
| DM-01 | MCP core (editorial) | `get_curriculum_info` returns the bundle checksums under `integrity.bundles` without naming the algorithm (the manifest field is `sha256`); add `integrity.algorithm: "sha256"` with a test. |
| DM-02 | Curriculum text (editorial) | The release-binding text ("… enthält v0.1 keine Live-Labs" / "… v0.1 …") and the status of lab level A ("In v0.1 enthalten") still name the first prototype; fix in curriculum 0.2.2 (EN and DE). |
| DM-03 | Deployment workflow (hardening) | The deploy step pipes `wrangler deploy` into `tee` without `pipefail`. In attempt 1 of run 48991269657 Wrangler's error (missing `CLOUDFLARE_API_TOKEN`) was visible in the log, but its non-zero exit code was not passed on, so the step failed only later at the URL check. Add `set -o pipefail` (or check Wrangler's exit status) so the step fails at the Wrangler call itself. Separate workflow hardening; no functional impact on the successful deployment. |
| DM-04 | Privacy | "Last updated" of the privacy notice after the open legal review. |
| — | Repository | Earlier deferred items (second code owner and required approvals, Node.js 20 action deprecation, deleting merged branches) remain open. |
