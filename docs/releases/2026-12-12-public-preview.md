# Release evidence: OpenKubes Academy public preview, 2026-12-12

| | |
| --- | --- |
| URL | https://academy.openkubes.org |
| Source | `openkubes/ok-academy` main `63c52c8baec610130049d7c997045a324e2e8390` (PR #4, squash, signed by GitHub) |
| Versions | Web Edition 0.3.1 · curriculum 0.2.1 · bundle format 1 · progress schema 1 · evidence schema 0 (draft) |
| Make interface reference | `openkubes/ok-lab@a651bf345744df148cfb7f6dc88de6dc4e3e4f59` (not a qualified release) |
| Dry run | run 48920981512: build success (acceptance run, runtime privacy audit), publish skipped; candidate artifact `sha256:e32fd0ca…3f28` |
| Release | run 48921697309: reviewed-revision check success, build success, publish success; Pages artifact `sha256:964b7435…380a`, candidate artifact `sha256:9697aff4…375d` |
| Release switch | `ACADEMY_PAGES_RELEASE_ENABLED` back to `false` after the release (reported by the Product Owner) |

Artifact zip digests differ between runs because zip archives carry build timestamps; the content is reproducible
(`tools/academy.py check`), and the live manifest below equals `dist/manifest.json` of `63c52c8`.

## Live manifest (`/academy/manifest.json`, read from the public site)

| File | SHA-256 | equals `63c52c8` |
| --- | --- | --- |
| academy.en.json | `fff348c21e4b…` | yes |
| academy.de.json | `8c628a169879…` | yes |
| academy.en.md | `e5c90db9878d…` | yes |
| academy.de.md | `89cd0a800a8f…` | yes |

## Public smoke test (2026-12-12, real browser, clean site storage)

| Check | Result |
| --- | --- |
| HTTPS | site served over HTTPS; `http://academy.openkubes.org/` redirects to `https://` |
| EN | all 8 views render (Start, Learn, Cards, Quiz, Scenarios, Actions, Maturity, Progress) |
| DE | language switch works; all 8 views render in German; footer links Impressum / Datenschutz |
| Learning progress | lesson marked read, flashcard rated, points and streak shown (3 points, 1 day); export is `openkubes.academy/progress/v1` and contains the lesson |
| Quiz and scenarios | answer feedback and explanation shown |
| Actions | 19 copyable Make commands; 0 for the ok CLI; "Tear down management" present |
| Reset progress | progress emptied (`okot.v1` empty record), language kept (`okot.lang`), as stated in the privacy notice |
| Legal links | https://openkubes.org/legal/imprint/ and https://openkubes.org/legal/privacy/; privacy notice contains the Academy section and the Reset progress wording |
| Browser privacy | every request to `academy.openkubes.org` only; 0 cookies; 0 session storage; no service worker; no page errors; only `okot.v1` and `okot.lang` in local storage (test entries removed afterwards) |
| CI privacy audit | runtime audit in both release runs: no foreign hosts, 0 cookies, 0 page errors, fonts self-hosted |

## Open items after go-live

1. Privacy notice on openkubes.org still shows "Last updated: 23 November 2026" although the Academy section (PR openkubes/openkubes#569) is live; set the date once the legal review is confirmed.
2. Required approvals stay at 0 until a second maintainer is code owner (see RELEASE.md).
3. GitHub Actions warns that several actions still target Node.js 20; update in a separate maintenance PR.
4. Merged branches `docs/release-status`, `chore/codeowners`, `docs/ruleset-no-bypass`, `content/review-f01-f06` can be deleted.
5. The Claude Artifact edition still shows curriculum 0.2.0; republish it from `63c52c8` so both editions show the same curriculum.
