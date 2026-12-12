# Publishing academy.openkubes.org

The public Web Edition is the static app in `editions/web` (the same files as the Claude Artifact),
assembled into `site/` and served by GitHub Pages from this repository. The release model is the one
openkubes.org already uses (`openkubes/openkubes`, workflow `ok196-pages-release.yml`): manual dispatch
from reviewed `main`, dry run by default, exact SHA, confirmation phrase, release switch variable and the
`github-pages` environment. No backend, no accounts, no cookies, no third-party requests.

## Status (2026-12-12)

| Item | State |
| --- | --- |
| Repository `openkubes/ok-academy` | public, `main` imported (2 commits, licenses included) |
| CI `academy` (`.github/workflows/academy.yml`) | runs on every push and pull request; first run on `main` green |
| Release workflow (`academy-pages-release.yml`) | on `main`, manual only, not run yet |
| History scan | no credentials or secrets (detect-secrets over every commit; only SHA-256 checksums in `manifest.json` flagged, expected); internal document locations replaced by "Internal engineering record (not public)" before the first push |
| Commit signatures | the 2 imported commits are **unsigned** (see below) |
| Branch protection / rulesets on `main` | **none yet** |
| Pages, environment, variable, DNS | **not configured yet** (admin settings below) |

### Commit signatures

The two imported commits are unsigned; the authoring environment has no signing key. Options:
1. Accept them as the unsigned import baseline (recorded here), and require signed commits from now on.
   Commits created by GitHub when a pull request is merged in the web UI are signed by GitHub ("Verified").
2. Or re-sign before protection is enabled: `git rebase --exec 'git commit --amend --no-edit -S' --root`,
   then force-push `main` once. Do this only before anyone else has cloned the repository.

## One-time setup (needs organization admin rights)

1. **Repository:** done (public).
2. **Ruleset on `main`** (Settings → Rules → Rulesets → New branch ruleset, target `main`, enforcement *Active*):
   restrict deletions · block force pushes · require a pull request before merging (1 approval,
   require review from Code Owners, dismiss stale approvals) · require status check **`validate`**
   (job of workflow `academy`) · require signed commits (after deciding on the two imported commits).
   Replace the placeholder team `@openkubes/academy-product-owners` in `.github/CODEOWNERS` with the real
   team or user before enabling the Code Owners requirement.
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

## Release dry run (no publication)

The dry run builds the site from `main`, runs every check including the browser privacy audit, and stores
the candidate as an artifact. It does not need Pages, the environment, the variable or DNS, and it cannot
publish (the publish job requires `dry_run = false`, the confirmation phrase and the release switch).

GitHub UI: Actions → *Academy GitHub Pages release (manual only)* → Run workflow → branch `main`,
*dry_run* checked, other fields empty. Or: `make release-dry-run` with an authenticated `gh`.
Then download `academy-pages-candidate-<sha>` and check it locally: `python3 -m http.server -d <folder>`.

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
