# Publishing trainer.openkubes.org

The OpenKubes Operator Trainer is the public Web Edition of the OpenKubes Academy. Its address is
`https://trainer.openkubes.org`; until the address change below it was `https://academy.openkubes.org`.
OpenKubes Academy stays the name of the project, of this repository and of its formats.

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
| Commit signatures | the 2 imported commits are **unsigned**, accepted as the documented import baseline (no rewrite); GitHub-made merge commits are signed |
| Branch protection / rulesets on `main` | **none yet** |
| Pages, environment, variable, DNS | **not configured yet** (admin settings below) |

### Commit signatures

Decision (2026-12-12): the two imported commits (`fe57854`, `0cdf741`) stay unsigned as the documented
import baseline; no rewrite, no force push. From then on `main` only receives pull request merges made by
GitHub, which GitHub signs ("Verified").

## One-time setup (needs organization admin rights)

1. **Repository:** done (public).
2. **Ruleset on `main`** ("Protect main", target: default branch, enforcement *Active*, **bypass list empty**):
   - restrict deletions, block force pushes (mandatory)
   - require a pull request before merging (mandatory); **squash merge** is the preferred merge path
   - required approvals: **0 for now**; "Require review from Code Owners": **off for now**
   - require status check **`validate`** (job of workflow `academy`) (mandatory)
   - require signed commits (mandatory). The two imported commits are accepted as the unsigned import
     baseline; merges made by GitHub (web UI or API) are signed by GitHub.

   Why no approvals yet: the only code owner is `@arashkaffamanesh`, and pull requests prepared by Claude are
   opened from that same account; GitHub does not allow approving your own pull request. A bypass is not
   used, because a ruleset bypass can also skip the other rules of the same ruleset, including the required
   status check. CODEOWNERS stays in place and requests the owner's review.

   Review and merge path until then: GPT reviews the pull request independently, the Product Owner
   authorizes the merge, and the pull request is squash-merged at the reviewed head SHA.
   As soon as a second maintainer is available as code owner, set required approvals to 1 and turn on
   "Require review from Code Owners".

3. **Pages:** Settings → Pages → Source: *GitHub Actions*. Custom domain `trainer.openkubes.org`,
   *Enforce HTTPS* once the certificate is issued.
4. **Environment `github-pages`:** deployment branches restricted to `main` (reviewers optional, as on openkubes.org).
5. **DNS** (zone `openkubes.org`): `trainer  CNAME  openkubes.github.io.` (no record for `academy`, see below)
   Verify the domain for the organization under Organization settings → Pages to prevent takeover.
6. **Emergency kill switch:** repository variable `ACADEMY_PAGES_RELEASE_ENABLED`. Decision (2026-12-12):
   it stays `true` in regular operation and serves only as an emergency kill switch. Set it to `false` to
   block every publication (the publish job is skipped) until the cause is resolved. All other safeguards –
   manual dispatch from reviewed `main`, dry run by default, exact SHA, confirmation phrase, `github-pages`
   environment, ruleset – and the manual release approval stay unchanged.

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
publish (the publish job requires `dry_run = false` and the confirmation phrase, and is blocked whenever the
kill switch is `false`).

GitHub UI: Actions → *Academy GitHub Pages release (manual only)* → Run workflow → branch `main`,
*dry_run* checked, other fields empty. Or: `make release-dry-run` with an authenticated `gh`.
Then download `academy-pages-candidate-<sha>` and check it locally: `python3 -m http.server -d <folder>`.

## Each release

    make test                      # locally: everything green
    # merge the reviewed PR to main, note the full SHA of main
    make release-dry-run           # on GitHub: build + all checks + runtime privacy audit, no publication
    make release SHA=<full sha of reviewed main>
    make status

After publication: open https://trainer.openkubes.org in a clean browser profile, switch EN/DE, check the
footer links, export progress once.

## Checks every release runs

`tests/run.sh` (schema and consistency validation, reproducible build, v0.2.0 content round trip, progress
migration, rule mutations, site privacy and integrity check) and `tests/site_privacy_audit.cjs` (real
browser, every view in both languages: no request to another origin, no cookies, no page errors, fonts
self-hosted).

## Address change: academy.openkubes.org → trainer.openkubes.org (one-time)

Decision (2026-12-12): the trainer moves to `trainer.openkubes.org`. Repository, curriculum, schemas, formats
(`openkubes.academy/...`) and the planned MCP architecture keep the Academy name and do not change.

What changes in the repository: `tools/site.py` builds and checks for `trainer.openkubes.org` and lists
`academy.openkubes.org` as retired; `editions/web/config.json` carries both (`site.canonicalHost`,
`site.retiredHosts`), and the site check and the browser audit fail if they disagree. The workflow logic,
the confirmation phrase and the release switch stay as they are. Publishing with GitHub Actions ignores the
`CNAME` file in `site/`; the address that is served is the custom domain in the Pages settings.

**Progress in local storage.** Browsers keep local storage per address, so `trainer.openkubes.org` cannot
read what a visitor saved on `academy.openkubes.org` (keys `okot.v1`, `okot.lang`), and nothing moves
automatically. Keys and the export format (`openkubes.academy/progress/v1`) stay unchanged, so
Progress → Export on the old address and Progress → Import on the new one carries everything over. While a
release of this version is served from a retired address, the trainer shows a notice above every view with
a link to the export and to the new address; on the new address and in the Claude Artifact it stays hidden.
The trainer sends nothing anywhere for this; there is no automatic transfer.

**Order of steps** (Product Owner; DNS and Pages settings are done by the Product Owner):

1. Check that `openkubes.org` is verified for GitHub Pages under Organization settings → Pages (verified
   domains). Verification also covers its immediate subdomains, so neither `academy` nor `trainer` can be
   claimed by a Pages site outside the organization.
2. Merge the pull request at the reviewed head SHA.
3. Optional transition release (recommended if visitors may have progress on the old address): while Pages
   still has `academy.openkubes.org` as custom domain, `make release-dry-run`, then `make release SHA=…` of
   that main. Visitors on the old address now see the notice and can export.
4. DNS: create `trainer  CNAME  openkubes.github.io.`
5. Settings → Pages → Custom domain `trainer.openkubes.org`; wait for the DNS check and the certificate, then
   *Enforce HTTPS*. From this moment `academy.openkubes.org` is no longer served: GitHub Pages does not
   redirect a previous custom domain. Progress saved there stays in those browsers but is no longer
   reachable through the trainer.
6. DNS: delete the `academy` record. Do not leave it pointing at `openkubes.github.io.`: a record for a
   domain that no Pages site uses is the classic takeover setup, and it would only produce GitHub 404 pages.
7. If the current main has not been released yet, release it now; then the smoke test on
   `https://trainer.openkubes.org` (both languages, footer links, export and import, no third-party
   requests) and `make status`.
8. The privacy notice of openkubes.org names `trainer.openkubes.org` (separate pull request in
   `openkubes/openkubes`).

Back out before step 6: set the custom domain back to `academy.openkubes.org`. After step 6 also restore the
`academy` record. A redirect from the old address would need a second site (a separate Pages repository for
`academy.openkubes.org`) and is not part of this change.

## Rollback

Re-run the release workflow with the SHA of the previous release. Pages serves only the last deployment;
there is no state to migrate. Taking the site offline: Settings → Pages → Unpublish.
