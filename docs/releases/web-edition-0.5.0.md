# Web Edition 0.5.0 – AI Tutor (prepared, not released)

| Item | Value |
| --- | --- |
| Web Edition | 0.5.0 |
| Curriculum | 0.2.1 (unchanged; `dist/academy.{en,de}.json` and their checksums unchanged) |
| MCP server | 0.1.0 (unchanged, not redeployed) |
| Status | prepared; publication by the Product Owner |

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
