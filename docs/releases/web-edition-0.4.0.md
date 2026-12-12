# Web Edition 0.4.0 – address change and design refresh (released 2026-12-12)

| Item | Value |
| --- | --- |
| Web Edition | 0.4.0 |
| Curriculum | 0.2.1 (unchanged) |
| Progress schema | 1 (unchanged; local storage keys `okot.v1`, `okot.lang` unchanged) |
| New address | https://trainer.openkubes.org |
| Retired address | https://academy.openkubes.org |
| Release switch | `ACADEMY_PAGES_RELEASE_ENABLED` stays `true` (emergency kill switch only) |
| Status | released 2026-12-12 at https://trainer.openkubes.org from `d8b18f32d2de4ab1d9f36c72dccdb52563011cc6`; Web-Edition work package closed |

## Contents

- **Address change** (#8): the site is built and checked for `trainer.openkubes.org`; `academy.openkubes.org`
  is listed as retired. Visitors on the retired address see a notice with links to the export and to the new
  address; nothing is transferred automatically.
- **Design refresh** (#9): OpenKubes corporate identity (design tokens, official cube logo, Inter headings,
  hero with local illustration, progress panel, chapter cards with icons and availability labels), visible
  focus states, all eight navigation entries visible on small screens.
- **Privacy notice** (`openkubes/openkubes` #570): names `trainer.openkubes.org`; merge together with the
  address switch.

## Checks before publication

- `make test` on the merged `main`, then `make release-dry-run`: build, all checks and the browser audit
  (no third-party requests, no cookies, address notice only on the retired host, navigation at 320, 390 and
  768 px).

## Order of steps (Product Owner)

Follow "Address change" in `RELEASE.md`. Because the notice is part of 0.4.0, the optional transition
release is the 0.4.0 release itself:

1. `make release SHA=<main>` while Pages still has `academy.openkubes.org` as custom domain, so visitors there
   see the notice and can export.
2. DNS `trainer`, Pages custom domain `trainer.openkubes.org`, *Enforce HTTPS*.
3. Delete the DNS record `academy`.
4. Merge `openkubes/openkubes` #570.
5. Smoke test on https://trainer.openkubes.org: both languages, all eight views, footer links, export and
   import, no third-party requests; `make status`.

If no transition window is wanted, skip step 1 and release after step 2; the release is the same.

## Release evidence (2026-12-12)

### Release identity

| Item | Value |
| --- | --- |
| Released commit | `d8b18f32d2de4ab1d9f36c72dccdb52563011cc6` (tree `30ea7932b87c2d3ba317cbff6d260143da86403a`), signed |
| Contents | #7 kill-switch documentation (`87094a7`), #8 address change (`173ec29`), #9 design refresh and mobile navigation (`d8b18f3`) |
| CI on `main` | workflow `academy`, job `validate`: success (run 48972932438) |
| Dry run | run 48974300051: build success, publish skipped |
| Release | run 48974313120: build success, publish success, Pages deployment for `d8b18f3` |
| Validated candidate | `academy-pages-candidate-d8b18f32d2de4ab1d9f36c72dccdb52563011cc6`, sha256:66d96be6b13f2de09b74c2e7c2840a4d4bab23bdb41b24f5bc30b783990e9d81 |

Build and publish were also confirmed independently through GitHub by a second reviewer (GPT).

### Browser audit in the release run

- Privacy audit EN and DE: no third-party hosts, 0 cookies, 0 page errors, self-hosted fonts loaded.
- Address notice: hidden on `trainer.openkubes.org`, shown on `academy.openkubes.org` with links to the export and the new address.
- Navigation at 320, 390 and 768 px, EN and DE: all eight entries fully visible, no page overflow.

### Live file comparison

All 28 files served at `https://trainer.openkubes.org` were fetched without cache and hashed (SHA-256) in the
browser: all 28 are byte-identical to `site/` built from `d8b18f3`. The removed Spectral font files return 404.
Examples: `index.html` `b22af1e0…08fcb2`, `app/app.js` `05f7a633…a9f300`, `app/styles.css` `749f6cd4…57faec`,
`config.json` `aa28281b…72798b`, `academy/manifest.json` `a03cb52a…58532a`.

### Public smoke test

| Check | Result |
| --- | --- |
| HTTPS | served over HTTPS; `http://` redirects to `https://` |
| Version | header `v0.4.0 · Public preview`; footer `Curriculum 0.2.1` |
| Views | all eight views render in EN and DE; the active navigation entry matches the view |
| Start view | cube logo, hero illustration, 10 chapter cards; *Continue learning* opens lesson 0.1 |
| Actions | 19 exact Make commands, 0 ok-cli mappings (unchanged) |
| Progress | export schema `openkubes.academy/progress/v1` |
| Mobile (375 px) | all eight navigation entries visible, no horizontal overflow |
| Privacy | requests only to `trainer.openkubes.org`; 0 cookies; no service worker; footer links to the openkubes.org imprint and privacy notice; test storage removed afterwards |
| Retired address | `https://academy.openkubes.org` no longer loads |
| Privacy notice | `openkubes/openkubes` #570 merged; openkubes.org/legal/privacy names `trainer.openkubes.org` and explains the former address |

### Product Owner confirmation (2026-12-12)

- DNS record `academy.openkubes.org` deleted.
- `openkubes.org` verified for GitHub Pages at organization level.
- `trainer.openkubes.org` set as custom domain; *Enforce HTTPS* on.
- `ACADEMY_PAGES_RELEASE_ENABLED` stays `true` in regular operation (emergency kill switch only).

### Claude Artifact

The Claude Artifact "OpenKubes Operator Trainer" was republished from `d8b18f3` (version `1797079027-fdad`). Its
24 Web Edition files have the same SHA-256 values as the commit and the live site; hosting files (`CNAME`,
`.nojekyll`, licence texts at the site root) are not part of the artifact.

### Deferred, not part of this release

"Last updated" date of the privacy notice (pending legal review); second code owner, then required approvals 1
and code-owner review; Node.js 20 action deprecation; deleting merged branches. The Academy MCP Server is a
separate work package.
