# Publishing academy.openkubes.org

The public Web Edition is the static app in `editions/web` (the same files as the Claude Artifact),
assembled into `site/` and served by GitHub Pages from this repository. The release model is the one
openkubes.org already uses (`openkubes/openkubes`, workflow `ok196-pages-release.yml`): manual dispatch
from reviewed `main`, dry run by default, exact SHA, confirmation phrase, release switch variable and the
`github-pages` environment. No backend, no accounts, no cookies, no third-party requests.

## One-time setup (needs organization admin rights)

1. **Repository:** create `openkubes/ok-academy` and push `main`.
   GitHub Pages on a *private* repository requires a paid organization plan, and everything on the site is
   public anyway. Decide: make the repository public at go-live (recommended), or confirm the plan.
2. **Branch protection / ruleset on `main`:** pull request required, status check `academy` required,
   CODEOWNERS review required, no force push. Replace the placeholder team in `.github/CODEOWNERS`.
3. **Pages:** Settings → Pages → Source: *GitHub Actions*. Custom domain `academy.openkubes.org`,
   *Enforce HTTPS* once the certificate is issued.
4. **Environment `github-pages`:** deployment branches restricted to `main` (reviewers optional, as on openkubes.org).
5. **DNS** (zone `openkubes.org`): `academy  CNAME  openkubes.github.io.`
   Verify the domain for the organization under Organization settings → Pages to prevent takeover.
6. **Release switch:** repository variable `ACADEMY_PAGES_RELEASE_ENABLED` = `false` until go-live.

## Go-live gates (Product Owner)

- [ ] **Content review** of curriculum 0.2.0 (chapters 0–1, practice, actions, maturity register) by a
      second person; English wording reviewed by a fluent speaker.
- [ ] **Privacy notice:** openkubes.org's privacy notice covers the subdomain: GitHub Pages hosting and
      browser local storage for progress and language (no cookies, no tracking, no third-party requests).
      The footer links to the existing imprint and privacy pages of openkubes.org.
- [ ] Dry run green: `make release-dry-run`, then download the `academy-pages-candidate-<sha>` artifact and check it.

## Each release

    make test                      # locally: everything green
    # merge the reviewed PR to main, note the full SHA of main
    make release-dry-run           # on GitHub: build + all checks + runtime privacy audit, no publication
    gh variable set ACADEMY_PAGES_RELEASE_ENABLED --body true --repo openkubes/ok-academy
    make release SHA=<full sha of reviewed main>
    gh variable set ACADEMY_PAGES_RELEASE_ENABLED --body false --repo openkubes/ok-academy
    make status

After publication: open https://academy.openkubes.org in a clean browser profile, switch EN/DE, check the
footer links, export progress once.

## Checks every release runs

`tests/run.sh` (schema and consistency validation, reproducible build, v0.2.0 content round trip, progress
migration, rule mutations, site privacy and integrity check) and `tests/site_privacy_audit.cjs` (real
browser, every view in both languages: no request to another origin, no cookies, no page errors, fonts
self-hosted).

## Rollback

Re-run the release workflow with the SHA of the previous release. Pages serves only the last deployment;
there is no state to migrate. Taking the site offline: Settings → Pages → Unpublish.
