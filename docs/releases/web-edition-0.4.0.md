# Web Edition 0.4.0 – address change and design refresh (prepared, not released)

| Item | Value |
| --- | --- |
| Web Edition | 0.4.0 |
| Curriculum | 0.2.1 (unchanged) |
| Progress schema | 1 (unchanged; local storage keys `okot.v1`, `okot.lang` unchanged) |
| New address | https://trainer.openkubes.org |
| Retired address | https://academy.openkubes.org |
| Release switch | `ACADEMY_PAGES_RELEASE_ENABLED` stays `true` (emergency kill switch only) |
| Status | prepared; publication, DNS and Pages settings by the Product Owner |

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
