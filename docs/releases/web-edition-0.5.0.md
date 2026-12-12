# Web Edition 0.5.0 – AI Tutor (released 2026-12-12)

| Item | Value |
| --- | --- |
| Web Edition | 0.5.0 |
| Curriculum | 0.2.1 (unchanged; `dist/academy.{en,de}.json` and their checksums unchanged) |
| MCP server | 0.1.0 (unchanged, not redeployed) |
| Status | released 2026-12-12 at https://trainer.openkubes.org from `0b81254e656588ec87f04357ca1b2346af1ed526`; WP3.1 closed; feature freeze until the BYOH qualification |

## Contents

- New view **AI Tutor** (`#tutor`, label "AI Tutor" in both languages) after Learn: how to learn with ChatGPT or
  Claude through the OpenKubes Academy MCP server.
- **MCP endpoint** shown from `config.json` (`mcp.endpoint`), labelled "Public Preview – endpoint may change",
  with a copy button and the note that existing connectors must be updated when the address changes.
- **Internal vs. external access:** ChatGPT plugin "OpenKubes Academy" in the Kubernauts ChatGPT workspace; Claude
  connector "OpenKubes Academy" in the Cloudssky Claude organisation. External steps follow the OpenAI help article
  "Connecting custom MCP servers in ChatGPT" and the Claude help article "Get started with custom connectors using
  remote MCP"; ChatGPT only for supported accounts and workspace permissions, no public plugin listing claimed.
- **Five tutor prompts** (lesson 0.1, chapter-1 quiz, scenario s01, action contract mgmt-init, maturity) in EN and
  DE with a copy button. Each copied prompt tells the assistant to use only the Academy MCP tools and to say so and
  stop if they are not connected, instead of answering from memory or inventing content or commands.
- Navigation wraps on all widths, so all nine entries stay visible (320, 390, 768 px tested).

## Privacy

No embedded chat, no requests to AI services, no automatic connection, no learning progress leaves the browser.
External links open in a new tab with `rel="noopener noreferrer"`; allowed link hosts are checked by
`tools/site.py`. The privacy notice of openkubes.org covers the MCP server (openkubes/openkubes#571); its **legal
review is still open**.

## Checks

`tests/run.sh` (including site check for endpoint, link hosts and `noopener noreferrer`) and the browser privacy
audit (EN/DE: AI Tutor endpoint, five prompts with the guard, external links, no stored data; navigation at 320,
390 and 768 px). Screenshots: desktop and mobile, EN and DE.

## Freeze

After this release: feature freeze for the Web Edition until the BYOH qualification.

## Release evidence (2026-12-12)

| Item | Value |
| --- | --- |
| Pull request | #15, reviewed head `df5edc4e19cb5a3b1bc8c3414849035e0aebc8c7`, signed |
| Merge commit | `0b81254e656588ec87f04357ca1b2346af1ed526` (squash), signature valid; tree identical to the reviewed head |
| CI on `main` | `validate` and `mcp` success |
| Dry run | run 49015271295: `build` success, `publish` skipped |
| Release | run 49015434622: `build` success (browser audit incl. AI Tutor EN/DE and navigation 320/390/768 px), `publish` success; candidate artifact `academy-pages-candidate-0b81254…`, sha256:23b709296f39c831d8ce7da3b0a16050e59977b8c01a39228afd3c8e413a9e1e |

**Live files:** all 28 files served at `https://trainer.openkubes.org` were fetched without cache and hashed
(SHA-256) in the browser: byte-identical to `site/` built from `0b81254`. Curriculum bundles unchanged:
`academy.de.json` `8c628a16…a76f36dd`, `academy.en.json` `fff348c2…59455186e`. Changed files of this release, e.g.
`app/app.js` `ce7b6474…933fe1de`, `config.json` `23a78aad…77d6138b`, `index.html` `9b13d260…b2833a`.

**Live smoke test:**

| Check | Result |
| --- | --- |
| Version | header `v0.5.0 · Public preview` |
| Navigation | nine entries, "AI Tutor" after Learn/Lernen in EN and DE; all nine views render, active entry matches |
| AI Tutor | endpoint equals `config.json`; label "Public Preview – endpoint may change" / "… Adresse kann sich ändern"; internal access names the Kubernauts ChatGPT workspace and the Cloudssky Claude organisation |
| Copy functions | 6 of 6 buttons per language (endpoint + five prompts) copied the expected text; every prompt carries `lang=en`/`lang=de` and the no-MCP guard |
| External links | five per language (chatgpt.com, help.openai.com, claude.ai ×2, support.claude.com), all `target="_blank"` with `rel="noopener noreferrer"` |
| Mobile (375 px) | all nine navigation entries visible, no horizontal overflow |
| Privacy | requests only to `trainer.openkubes.org`; 0 cookies; no service worker; no AI service contacted; test storage removed afterwards |

**Claude Artifact:** "OpenKubes Operator Trainer" republished from `0b81254` as version `1797103388-5d69` (label
"Web Edition 0.5.0 (0b81254)", shared with the organisation). Its 24 Web Edition files have the same SHA-256 values
as the commit and the live site; only the hosting files `CNAME`, `.nojekyll`, `LICENSE` and `LICENSE-CONTENT.txt`
are not part of the artifact.

**Unchanged:** curriculum 0.2.1, MCP server 0.1.0 (no redeployment), privacy notice legal review still open.
