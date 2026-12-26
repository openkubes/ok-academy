# Console learning path – acceptance checklist

Learning path **Install Your OpenKubes Console** (chapter 10, lessons 10.1–10.7, quiz q26–q27, scenario s09).
It is independent of the BYOH quickstart and works on Kind or on an existing Kubernetes cluster.
Target: Web Edition 0.7.0, curriculum 0.4.0, MCP server with curriculum 0.4.0.

**Status:** lessons and the Quick Install (`quick-install/Makefile`) aligned with OpenKubes Console 0.1.1 (tag
`console-v0.1.1`). OK CLI v1.2.1 is not tagged yet; the BYOH lessons still describe v1.2.0. The PR is a draft: not
merged, not published.

## Sources

| Item | Value |
| --- | --- |
| Console | tag `console-v0.1.1` = `fa1765863acecd8a5d1f022ee249941219adeaa1`; chart `ok-console` 0.1.1 (appVersion 0.1.1, `kubeVersion >=1.27.0-0`); default origin `https://localhost:8443` |
| Install | `helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 0.1.1 --namespace openkubes --create-namespace --wait --timeout 10m`, no values |
| Quick Install | `make quick-install` in `quick-install/Makefile`: prerequisite check, Kind cluster `ok-console` with its own kubeconfig (`./ok-console.kubeconfig`), StorageClass check, the install above, waits for PostgreSQL and the Console, prints the setup code; `make quick-clean` asks for typed confirmation |
| Defaults used by the lessons | bundled PostgreSQL 16 on a 5 Gi PVC (default StorageClass, deleted on uninstall); Local identity with a chart CA certificate; observer on (`clusterName: local`); Resource Explorer add-on on; TOTP off (`security.localTotp: disabled`) |
| Names for release `ok-console` | Deployment and Service `ok-console-console`, port 8787 |
| Storage for development | Rancher Local Path Provisioner v0.0.32 (`local-path-storage.yaml`, sha256 `1389a68e…0e30a38c`), StorageClass `local-path`, not default until patched; patched only when no other default exists. Also in BYOH lesson 6.1. Automatic provisioning is planned for OK CLI v1.2.2 |

## Findings (no Console change made here)

F-1, F-2 and F-4 were handed over to the Console workstream; the v0.1.1 chart README addresses all three (correct
Deployment name, optional values with defaults, storage prerequisite). F-3 is a Trainer note only.

| # | Finding | Effect on the Trainer |
| --- | --- | --- |
| F-1 | The chart README uses `deploy/console-console` for the setup code. For release `ok-console` the chart creates `deploy/ok-console-console`, as `NOTES.txt` prints | Lessons use `ok-console-console` |
| F-2 | The README values table still marks `image.*` and `console.origin` as required, although the install section says no values are required | Lessons follow the install section; no values |
| F-3 | TOTP is off on a fresh installation; it is optional and can be enabled in Settings → Security | Lesson 10.5 recommends it as an optional security setting, not an installation requirement |
| F-4 | Without a default StorageClass, PostgreSQL stays `Pending` and `helm install --wait` waits until its timeout | Lesson 10.2 checks storage first; scenario s09 |

## Acceptance runs

Follow the lessons word for word, without help from Claude or Codex. Record date, operator, tool versions and the
result of every step. Store logs or screenshots in the evidence store, without setup codes, passwords or TOTP seeds.

| Run | Cluster | Operator |
| --- | --- | --- |
| Q-1 | Quick Install on macOS (Apple Silicon): `make quick-install` → `make open` → setup → `make quick-clean` | Founder or independent operator |
| Q-2 | Quick Install on Linux (AMD64), same steps | Independent operator |
| A-1 | Fresh standalone Kind cluster on a clean machine, Console v0.1.1 | Independent operator |
| A-2 | New BYOH cluster `ok-v121`, installed with OK CLI v1.2.1 (BYOH quickstart), then Console v0.1.1 | Founder (Product Owner) |

| Step | Check | Expected | A-1 | A-2 |
| --- | --- | --- | --- | --- |
| 10.1 | `kind create cluster --name ok-console` (A-1) or kubeconfig of `ok-v121` (A-2); `get nodes`, `auth can-i create namespace`, `helm version` | context correct; nodes `Ready`; `yes`; Helm ≥ 3.8 | | |
| 6.1 / 10.2 | `kubectl get storageclass`; if none: local-path apply, patch, `get pods -n local-path-storage` | one `(default)` class (Kind: `standard`, step skipped; BYOH: `local-path` after the patch); provisioner pod `Running` | | |
| 10.3 | `helm install …` without values | returns within 10 minutes; all pods `Running`; PVC `Bound` | | |
| 10.4 | `port-forward svc/ok-console-console 8443:8787` | `https://localhost:8443` opens the first-time setup page after the certificate warning | | |
| 10.5 | setup code, Super Admin; optional: TOTP in Settings → Security | account created and sign-in works; code cannot be reused; if TOTP is enabled, sign-in with password + code works | | |
| 10.6 | Clusters → `local`; Resource Explorer | `local` appears without registration; nodes and `openkubes` pods match `kubectl` | | |
| 10.7 | verification commands; read the warning; `helm uninstall`; `kind delete cluster` (A-1 only) | no failing pods; the warning appears before the cleanup commands; uninstall removes the release and its PVC | | |
| s09 | optional: cluster without default StorageClass | PostgreSQL `Pending`, PVC not `Bound` | | |
| Language | EN and DE texts | every step understandable without outside help | | |

**Pass:** every step reaches its expected result from the lessons alone, with no undocumented command or value.

**Quick Install (Q-1, Q-2):**

| Check | Expected | Q-1 macOS | Q-2 Linux |
| --- | --- | --- | --- |
| Missing tool or stopped Docker | clear message, nothing created | | |
| `make quick-install` on a clean machine | cluster created, Console 0.1.1 installed, PostgreSQL and Console ready, setup code printed, within about 10 minutes | | |
| `~/.kube/config` and current context | unchanged (compare before and after) | | |
| `make open`, setup code, sign-in | `https://localhost:8443` opens; Super Admin created; optional TOTP works | | |
| Second `make quick-install` | stops: cluster already exists | | |
| `make quick-clean` | wrong input cancels; typing `ok-console` deletes the cluster and `./ok-console.kubeconfig` | | |

The offline test `tests/test_quick_install.sh` (stub tools, part of `tests/run.sh`) covers the guard rails but is not
a qualification.

## Before publication

- [ ] Q-1 and Q-2 passed.
- [ ] OK CLI v1.2.1 and Console v0.1.1 released; lessons aligned with their actual behaviour in EN and DE (install
      command, names, setup-code flow, TOTP default, storage, uninstall). BYOH lessons updated from v1.2.0 to v1.2.1 if
      their commands or output change.
- [ ] A-1 and A-2 passed; evidence stored.
- [ ] Deviations fixed in the lessons (EN and DE together), or in the Console through its own workstream.
- [ ] `sh tests/run.sh`, MCP `npm test` and `npm run test:worker` green.
- [ ] Product Owner approves merge and the coordinated Web 0.7.0 / MCP 0.4.0 release.
