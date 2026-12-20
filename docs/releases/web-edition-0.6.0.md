# Web Edition 0.6.0 / curriculum 0.3.0 – OK CLI v1.2.0 Quickstart (released 2026-12-20)

| Item | Value |
| --- | --- |
| Web Edition | 0.6.0 |
| Curriculum | 0.3.0 (bundle format 1, progress schema 1 unchanged) |
| MCP server | 0.1.0, redeployed with curriculum 0.3.0 |
| Status | released 2026-12-20 at https://trainer.openkubes.org from `0bddf37a780c68a3ad56518aa315fbfe7d29913d`; release frozen |

## Contents

- **Deploy Your First Kubernetes Cluster**: eight short EN/DE lessons that use only the OK CLI v1.2.0, one in
  each of chapters 2–9 (lessons 2.1–9.1). The Start page links them in the order they are done:
  2.1 install (Homebrew) → 4.1 hosts and key pinning → 3.1 `ok init` → 5.1 `ok up` → 6.1 `ok status`,
  `ok kubeconfig`, `kubectl get nodes` → 8.1 `ok recover` → 7.1 `ok upgrade` → 9.1 `ok down`.
- **Sources:** `openkubes/ok-cluster` tag v1.2.0 = `595c21d44c33ab36cc65107601cd12471ef3fae6` (release notes,
  `docs/byoh-quickstart.md`, `docs/byoh-installation.md`, `cmd/ok`); runtime `openkubes/ok-lab@291b9998…`;
  `openkubes/homebrew-tap@57d85b3` formula `ok` 1.2.0, whose four bundle SHA-256 values equal the release notes.
- **ok-cli adapter** mapped to `595c21d` for nine actions; release `ok-cli-v1.2.0` recorded as
  `qualified: false` (PO decision), `verifiedRelease: null` on every mapping.
- **Maturity (PO-approved):** `cli-byoh-commands`, `cli-universal-installer` and `byoh-workload-upgrade` moved
  from experimental to implemented.
- **Corrections (EN/DE):** installer, CLI and release-binding statements; B-1 narrowed (workloads without direct
  API verification still stop); S-1 kept. Practice items c04, s01 and s07 corrected under their ids; q02 retired
  (correct answer changed, id reserved, learner progress keeps it) and replaced by q25.
- Chapters 2–9 stay `placeholder`: each holds one quickstart lesson, their wider objectives are not covered yet.

## Qualification boundaries

The release notes report live qualification for one workload with three control planes and one worker, with
multicluster isolation and independent teardown demonstrated. A fresh unattended multicluster deployment through
the public CLI is not qualified. No general snapshot restore, rollback, disaster recovery or Protected Cluster Move.
The quickstart's 1+1 workload follows the official quickstart but is not named in that qualification. Lab level C
stays "Not included".

## Release evidence (2026-12-20)

| Item | Value |
| --- | --- |
| Pull request | #17, reviewed head `3b53f20a4309571f82ed27839710b799ca4ba05d`, signed; GPT review passed, PO GO |
| Merge commit | `0bddf37a780c68a3ad56518aa315fbfe7d29913d` (squash, 2026-12-20 19:58 UTC), signature verified; tree identical to the reviewed head |
| CI on `main` | `validate` and `mcp` success |
| Web release | [run 50673136912](https://github.com/openkubes/ok-academy/actions/runs/50673136912): `build` success (incl. browser audit), `publish` success; candidate `academy-pages-candidate-0bddf37…` sha256:0b189a92d72b839b4d96d06dcc58ae3c674d0a7a198fe208571edab853af1f40 |
| MCP deploy | [run 50673351439](https://github.com/openkubes/ok-academy/actions/runs/50673351439): `build` success, `deploy` success; Worker build sha256:e60e2668baee756e8df4fddeaa3469131be985acb1e04af9576d25c6a7353a56; Cloudflare version `9044266d-3a37-4452-a59a-05c0a0d26ee9` |
| MCP smoke (in workflow) | healthz curriculum 0.3.0; initialize `openkubes-academy 0.1.0`, protocol 2025-11-25; 9 read-only tools; bundle checksums equal `dist/manifest.json`; unknown id rejected; PASS |

No separate dry run was dispatched for this release; both workflows ran their full build and test gates before
publishing.

**Manifest checksums (`dist/manifest.json` at `0bddf37`):**

| File | SHA-256 |
| --- | --- |
| `academy.de.json` | `6b1ed49171a4ad8f9b888d37bb4797e017727d896049d9681a81d621ce2d7a88` |
| `academy.en.json` | `fe43e2b6be8a86372027801b1a20bbc7b3519f815ec027f249d1c37b3724acb8` |
| `academy.de.md` | `e92bbc4548b2b26b6c21d500cdb853f90a353c797197cb6d4e6c14bd1f39775a` |
| `academy.en.md` | `34f600369dafcc440843e87a24e7ce9e847632de0f5b7388577a1a0203e77d93` |

**Live files:** all 28 files served at `https://trainer.openkubes.org` were fetched without cache and hashed in the
browser: byte-identical to `site/` built from `0bddf37` (e.g. `app/app.js` `d222ade2…7ddf1f0e`, `index.html`
`9b13d260…b2833a`, `academy/manifest.json` `6db9c0c1…a18901`).

**Web/MCP parity:** the MCP server serves the same bundle checksums as the live site (de `6b1ed491…`,
en `fe43e2b6…`).

**Live smoke test (EN and DE):**

| Check | Result |
| --- | --- |
| Version | header `v0.6.0`; footer "Curriculum 0.3.0" |
| Start page | hero button "Deploy your first cluster" / "Ersten Cluster bereitstellen"; panel "Deploy Your First Kubernetes Cluster" / "Ihren ersten Kubernetes-Cluster bereitstellen" with eight steps in doing order |
| Navigation | hero and quickstart buttons open lesson 2.1 in both languages; step 8 (EN) opens 9.1, step 7 (DE) opens 7.1 |

**Native MCP verification** (Claude connector "OpenKubes Academy", all nine tools, 2026-12-20):

| Tool | Result |
| --- | --- |
| `get_curriculum_info` (en) | 0.3.0, asOf 2026-12-20; 10 chapters (2 complete), 22 lessons, 37 cards, 24 quiz, 8 scenarios, 19 actions |
| `list_chapters` (de) | chapters 2–9 `placeholder`, one quickstart lesson each |
| `get_lesson` 2.1 (en) | Homebrew steps, sources `ok-cli-v1.2.0`, `ok-homebrew-tap-ok-1.2.0` |
| `get_flashcards` ch. 0 (de) | c04 corrected |
| `get_quiz` q25 (en) | answer b (Implemented) |
| `get_scenario` s07 (de) | corrected option b |
| `get_action_contract` upgrade (en) | ok-cli mapping `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z`, `verifiedRelease: null` |
| `get_maturity` (en) | `ok-cli-v1.2.0` `qualified: false`; three approved maturity changes present |
| `get_references` (en) | both new sources returned |

**Claude Artifact:** "OpenKubes Operator Trainer" updated from `0bddf37` to version `1797797221-d82e`
(shared with the organisation, unchanged). Its 24 Web Edition files have the same SHA-256 values as the live site;
the hosting files `CNAME`, `.nojekyll`, `LICENSE` and `LICENSE-CONTENT.txt` are not part of the artifact.

## Remaining limitations

- `ok-cli-v1.2.0` is not recorded as qualified; no live labs.
- Lessons were written from source and documentation; no command was executed for this release.
- Privacy notice legal review is still open; deferred maintenance DM-01 to DM-04 unchanged.

## Follow-ups (non-blocking)

1. **Connector metadata:** clients that cached the 0.2.1 tool list still show the old `curriculumVersion` enum and
   `list_chapters` description. Calls without a version pin return 0.3.0. Refresh or reconnect the Claude and
   ChatGPT connectors where needed.
2. **Legacy Make-layer text:** the `upgrade` action outcome still says standalone management workspaces stop with
   B-1. It describes the ok-lab `a651bf3` Make interface and now appears next to the `ok upgrade` mapping; clarify it
   in a later content pass.

## Freeze

This release is frozen. No further feature development until the next approved work package.
