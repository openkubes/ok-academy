# OpenKubes Academy MCP Server

**One Curriculum. Multiple AI Tutors. Run Anywhere.**

A read-only, stateless [Model Context Protocol](https://modelcontextprotocol.io) server that serves the versioned
OpenKubes Academy curriculum (currently 0.2.1, English and German) to ChatGPT, Claude and any other MCP client.
Status: **WP2, qualified for Cloudflare Workers, not deployed.** No public endpoint and no DNS yet; see `DEPLOY.md`.

## Tools

All tools are read-only (`readOnlyHint: true`, `destructiveHint: false`, `idempotentHint: true`,
`openWorldHint: false`). Every tool takes `lang` (`en` default, or `de`) and an optional `curriculumVersion`
(only the served version, `0.2.1`, is accepted). Unknown arguments are rejected.

| Tool | Arguments | Returns |
| --- | --- | --- |
| `get_curriculum_info` | – | versions, licence, release binding, maturity levels, counts, manifest checksums |
| `list_chapters` | – | chapters with status, objectives, topics and lesson ids |
| `get_lesson` | `lessonId` | lesson Markdown, chapter, source references |
| `get_flashcards` | `chapter?` | flashcards |
| `get_quiz` | `chapter?`, `questionId?` | questions with options, answer id and explanation |
| `get_scenario` | `scenarioId?` | list of scenarios, or one scenario with answer and explanation |
| `get_action_contract` | `actionId?` | adapters, phases and action contracts with their command mappings as recorded |
| `get_maturity` | – | maturity levels, capability register, releases, lab levels, release binding |
| `get_references` | `sourceIds?` | source references |

Unknown ids, chapters, languages and versions are rejected with `isError: true` and a message that names the
known values. Results are copied from the bundle; nothing is generated, translated or mapped. Commands appear
only where an action contract records them (today: 19 verified Make mappings, no `ok` CLI mappings).

## Architecture decisions (WP1)

1. **Content source.** The JSON bundles `dist/academy.<lang>.json` are embedded at build time
   (`scripts/embed.mjs`, output not committed). On first use the server checks each bundle against
   `dist/manifest.json` (SHA-256 and byte size, bundle format, curriculum version). Any mismatch fails closed:
   the Node server refuses to start, the Worker answers 503. Content is deep-frozen. No runtime fetches.
2. **Transport.** MCP Streamable HTTP on `POST /mcp`, stateless (no session ids), JSON responses, using the
   official TypeScript SDK (`@modelcontextprotocol/sdk` 1.32.2, Web-standard transport). Every request gets a
   fresh server and transport; nothing survives between requests. `GET` and `DELETE` on `/mcp` answer 405
   (`Allow: POST`). `GET /healthz` reports the curriculum version for container probes.
3. **Provider-neutral core, thin adapters.** `src/core` uses only Web standards (Request/Response, Web Crypto)
   and runs unchanged in Node.js and Cloudflare Workers. `src/node` is the local server and the basis of the
   phase-2 OCI image; `src/worker` is the phase-1 Cloudflare adapter. No Durable Objects, KV, D1 or other storage.
4. **Limits.** Request bodies max 64 KiB (413). The complete HTTP response body (JSON-RPC envelope, `content`
   and `structuredContent`) max 256 KiB; a larger one is replaced by a JSON-RPC error for the same request id.
   Strict input schemas (ids `[A-Za-z0-9._-]{1,64}`, at most 50 source ids). The Node server sets header and
   request timeouts, and converts every request inside a guard: methods the Fetch API refuses (e.g. `TRACE`)
   get 405, unparsable request targets 400, and the process keeps serving.
5. **Origin validation.** A request with an `Origin` header must match `ALLOWED_ORIGINS` exactly, else 403
   (DNS-rebinding protection as required by the MCP transport spec). Requests without `Origin`
   (server-side clients) are allowed. The public list is decided at deployment.
6. **Rate limiting.** The application keeps no counters. Phase 1: the Workers Rate Limiting binding
   (`RATE_LIMITER`, 300 requests per 60 s per client IP and Cloudflare location, answer 429). Phase 2: the ingress
   of the workload cluster.
7. **Privacy.** No accounts, no stored learner progress, no cookies. The application never logs requests, tool
   arguments, results or IP addresses (tested); only start-up and fatal errors are logged. Platform request
   logs (Cloudflare, ingress) are configured at deployment.
8. **No mutations.** No Kubernetes credentials, no shell, no lifecycle actions; the server cannot reach anything.
9. **Supply chain.** Exact dependency versions, committed `package-lock.json`, `npm ci --ignore-scripts` in CI
   (job `mcp`, a required status check next to `validate`).
   Runtime dependencies: the MCP SDK and zod. No secrets in the repository.

## Run and test locally

    cd mcp
    npm ci --ignore-scripts
    npm test                     # build (embeds dist/) + MCP client tests against the Node and Worker adapters
    npm start                    # http://127.0.0.1:8787/mcp   (PORT, HOST, ALLOWED_ORIGINS)
    npm run build:worker         # Worker bundle build-worker/index.js (wrangler, no deployment)
    npm run test:worker          # the bundle in local workerd (wrangler dev): MCP client, limits, rate limit, integrity
    npx @modelcontextprotocol/inspector --cli http://127.0.0.1:8787/mcp --transport http --method tools/list

From the repository root: `make mcp-test`, `make mcp-serve`. CI job `mcp` in `.github/workflows/academy.yml` runs
both test suites.

The tests use the official MCP client: initialize, tools/list and tools/call for every tool in both languages,
compared with `dist/` read independently; negative cases (language, version, ids, unknown arguments, unknown
tool); HTTP rules (405, 403, 413, 415, 400 parse error, no session id); unexpected methods and request targets
on a raw socket (the process keeps serving); the response size limit at and one byte over the boundary;
manifest integrity (changed byte, missing or extra language, wrong checksum or format); and that nothing is
logged while serving.

## Deployment

- **Phase 1 (temporary):** Cloudflare Worker at its workers.dev address
  (`https://openkubes-academy-mcp.<account-subdomain>.workers.dev/mcp`): configuration `wrangler.toml`, manual
  workflow `.github/workflows/mcp-worker-deploy.yml`, Product Owner steps, privacy and rollback in `DEPLOY.md`.
- **Phase 2:** `https://mcp.openkubes.org/mcp`: the same core as an OCI container (`src/node`) on a permanent
  OpenKubes BYOH workload cluster at Scaleway; DNS stays in Route 53. Not on the management Kind cluster.

A new curriculum version reaches the server only through a rebuild from `dist/` and a release; the server
serves exactly one curriculum version at a time.
