# Console learning path – acceptance checklist

Learning path **Install Your OpenKubes Console** (chapter 10, lessons 10.1–10.7, quiz q26–q27, scenario s09).
It is independent of the BYOH quickstart and works on Kind or on an existing Kubernetes cluster.
Target: Web Edition 0.7.0, curriculum 0.4.0, MCP server with curriculum 0.4.0.

**Status:** lessons rewritten against OpenKubes Console 0.1.0 and the Product Owner's hands-on findings. The PR is a
draft: not merged, not published.

## Sources

| Item | Value |
| --- | --- |
| Console | signed tag `console-v0.1.0` = `bc3775be3bd168f4908a091d66bc7dce21192fbc`; chart `ok-console` 0.1.0 (appVersion 0.1.0, `kubeVersion >=1.27.0-0`) |
| Install | `helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --namespace openkubes --create-namespace --wait --timeout 10m`, no values |
| Defaults used by the lessons | bundled PostgreSQL 16 on a 5 Gi PVC (default StorageClass, deleted on uninstall); Local identity with a chart CA certificate; observer on (`clusterName: local`); Resource Explorer add-on on; TOTP off (`security.localTotp: disabled`) |
| Names for release `ok-console` | Deployment and Service `ok-console-console`, port 8787 |
| Storage for development | Rancher Local Path Provisioner v0.0.31 (`local-path-storage.yaml`, sha256 `bed8d03e…b432f78d`), StorageClass `local-path`, not default until patched |

## Findings for the Console workstream (no Console change made here)

| # | Finding | Effect on the Trainer |
| --- | --- | --- |
| F-1 | The chart README uses `deploy/console-console` for the setup code. For release `ok-console` the chart creates `deploy/ok-console-console`, as `NOTES.txt` prints | Lessons use `ok-console-console` |
| F-2 | The README values table still marks `image.*` and `console.origin` as required, although the install section says no values are required | Lessons follow the install section; no values |
| F-3 | TOTP is off on a fresh installation; the Super Admin enables it in Settings → Security | Lesson 10.5 has an explicit TOTP step |
| F-4 | Without a default StorageClass, PostgreSQL stays `Pending` and `helm install --wait` waits until its timeout | Lesson 10.2 checks storage first; scenario s09 |

## Acceptance runs

Follow the lessons word for word, without help from Claude or Codex. Record date, operator, tool versions and the
result of every step. Store logs or screenshots in the evidence store, without setup codes, passwords or TOTP seeds.

| Run | Cluster | Operator |
| --- | --- | --- |
| A-1 | Kind, created from scratch on a clean machine | Independent operator |
| A-2 | OpenKubes RC6 BYOH cluster: BYOH quickstart, then the Console path | Founder (Product Owner) |

| Step | Check | Expected | A-1 | A-2 |
| --- | --- | --- | --- | --- |
| 10.1 | `kind create cluster --name ok-console` (A-1) or kubeconfig (A-2); `get nodes`, `auth can-i create namespace`, `helm version` | context correct; nodes `Ready`; `yes`; Helm ≥ 3.8 | | |
| 10.2 | `kubectl get storageclass`; local-path steps if needed | one `(default)` class (Kind: `standard`; BYOH: `local-path` after the patch) | | |
| 10.3 | `helm install …` without values | returns within 10 minutes; all pods `Running`; PVC `Bound` | | |
| 10.4 | `port-forward svc/ok-console-console 8443:8787` | `https://localhost:8443` opens the first-time setup page after the certificate warning | | |
| 10.5 | setup code, Super Admin, TOTP in Settings → Security | account created; code cannot be reused; sign-in with password + TOTP works | | |
| 10.6 | Clusters → `local`; Resource Explorer | `local` appears without registration; nodes and `openkubes` pods match `kubectl` | | |
| 10.7 | verification commands; `helm uninstall`; `kind delete cluster` (A-1) | no failing pods; uninstall removes the release and its PVC | | |
| s09 | optional: cluster without default StorageClass | PostgreSQL `Pending`, PVC not `Bound` | | |
| Language | EN and DE texts | every step understandable without outside help | | |

**Pass:** every step reaches its expected result from the lessons alone, with no undocumented command or value.

## Before publication

- [ ] A-1 and A-2 passed; evidence stored.
- [ ] Deviations fixed in the lessons (EN and DE together), or in the Console through its own workstream.
- [ ] `sh tests/run.sh`, MCP `npm test` and `npm run test:worker` green.
- [ ] Product Owner approves merge and the coordinated Web 0.7.0 / MCP 0.4.0 release.
