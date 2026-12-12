# OpenKubes Academy

**Learn. Practice. Operate. Validate.** · One Curriculum. Multiple AI Tutors. Any Infrastructure.

Single source of truth for OpenKubes learning content. Editions (Claude Artifact, Web, GPT, later Hands-on)
consume one versioned bundle built from this repository; none keeps content of its own.

## Layout

| Path | What | Owner |
| --- | --- | --- |
| `curriculum/curriculum.yaml` | Chapters, lesson list, objective and topic ids (language-neutral) | Content |
| `content/lessons/<lang>/*.md` | Lessons, Markdown with front matter | Content |
| `content/practice/practice.yaml` | Cards, quiz, scenarios: structure and answer ids | Content |
| `content/i18n/<lang>/*.yaml` | All translatable texts, keyed by id | Content |
| `contracts/actions.yaml` | Action contracts (phase, role, maturity, sources) | Content |
| `contracts/adapters/*.yaml` | Verified command mappings per adapter | **Product Owner** |
| `maturity/` | Maturity register, lab levels | **Product Owner** |
| `releases/compatibility.yaml` | Runtime releases and whether they are qualified | **Product Owner** |
| `sources/references.yaml` | Provenance registry | **Product Owner** |
| `labs/` | Lab specifications (none yet; qualified releases only) | **Product Owner** |
| `diagrams/` | Diagram definitions (labels in i18n) | Content |
| `schemas/` | JSON Schemas incl. `progress` (v1) and `evidence` (draft) | Code |
| `tools/` | `academy.py` (validate, build, check), progress converter | Code |
| `editions/web/` | The static trainer app = Web Edition = Claude Artifact | Code |
| `editions/gpt/` | GPT Edition instructions | Content |
| `dist/` | Built bundles and Markdown exports (committed, reproducible) | generated |

## Build and checks

    pip install -r requirements.txt        # build-time only: PyYAML, jsonschema
    python3 tools/academy.py build         # validate + write dist/ and editions/web/academy/
    sh tests/run.sh                        # full acceptance run (also in CI)

`tests/run.sh` runs: schema and consistency validation · reproducibility check of `dist/` · round trip
no-content-loss check against v0.2.0 (`tests/fixtures/v0.2.0`; every intentional change listed in `tests/fixtures/content-changes.json`) · progress migration · 13 rule mutations that
must be rejected.

Rules the validator enforces:
- Every id is unique; retired items stay in place (`retired: true`) so old progress files remain readable.
- Every language covers every id; nothing extra.
- Lessons, actions, command mappings and capabilities reference sources from `sources/references.yaml`.
- A command mapping exists only on an adapter that is at least *implemented*, only with sources, and only when the adapter names the full commit of the verified interface (`interface.ref`).
  A mapping becomes lab-eligible only when bound to a release marked `qualified: true`.
- Displayed text that looks like an executable command without a verified mapping fails the build.
- Labs may only reference qualified releases.

## Versions (independent, `versions.yaml`)

`curriculum` (content) · `bundleFormat` · `progressSchema` · `evidenceSchema` (draft) · `webEdition`.
The OpenKubes runtime is versioned in its own repositories and referenced via `releases/compatibility.yaml`.

## Editions

- **Web Edition / Claude Artifact:** `editions/web/` after `build`; same files in both places.
  Public site: `make site` assembles `site/` for **trainer.openkubes.org** (GitHub Pages; until 2026-12 at
  academy.openkubes.org, see `RELEASE.md`); publishing is
  manual and gated, see `RELEASE.md`. Fonts are self-hosted; the site loads nothing from other origins.
- **GPT Edition:** `dist/academy.<lang>.json` + `dist/academy.<lang>.md` + `editions/gpt/INSTRUCTIONS.md`.
- **MCP Server:** `mcp/` serves the `dist/` JSON bundles read-only over MCP (Streamable HTTP, stateless) to
  ChatGPT, Claude and other MCP clients; see `mcp/README.md`. Not deployed yet.

## Progress

Browsers keep their existing store; export and import use `openkubes.academy/progress/v1`
(`schemas/progress.schema.json`). Old v0.1/v0.2 exports are imported unchanged, or converted with
`node tools/migrate-progress.mjs old.json`. Progress is self-reported; competency evidence has its own
draft schema and is not implemented.

## Repository settings and publication

See `RELEASE.md` (one-time setup, go-live gates, release steps, rollback).

## Licenses

Code: Apache 2.0 (`LICENSE`). Content: CC BY 4.0 (`LICENSE-CONTENT.md`, legal code `LICENSE-CONTENT.txt`). Fonts: SIL OFL 1.1 (`editions/web/fonts/`). Favicons (`editions/web/favicon.svg`, `favicon-32.png`, `apple-touch-icon.png`): the OpenKubes cube logo from `openkubes/openkubes` `docs/openkubes-cube-v2.svg` (commit 3a0990c), PNGs rendered from it. The hero illustration `editions/web/assets/hero-cube.svg` is original artwork made for this repository (Apache 2.0). Third-party content keeps its own
license and attribution.
