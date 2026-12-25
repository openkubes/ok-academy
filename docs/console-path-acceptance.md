# Console learning path – release dependencies and acceptance checklist

Learning path **Install Your OpenKubes Console** (chapter 10, lessons 10.1–10.7, quiz q26–q27, scenario s09).
Target: Web Edition 0.7.0, curriculum 0.4.0, MCP server with curriculum 0.4.0.

**Status:** prepared (Phase 1, draft PR). Not merged, not published. Lessons 10.2–10.7 carry `[!planned]`
callouts. Their Console-specific steps are placeholders until the released chart is verified.

## Publication gate

The path is published only when all of the following are true:

1. A released Console chart and image exist (tag, chart version, OCI reference and digest).
2. Every Console-specific step in 10.1–10.7 has been replaced with the released values (section 2).
3. Both validation runs in section 3 have passed with recorded evidence.
4. The capabilities `console-helm-install`, `console-first-admin`, `console-local-cluster` and
   `console-resource-explorer` move from `planned` only as far as the evidence supports.
5. The Product Owner approves the merge and the coordinated Web 0.7.0 / MCP 0.4.0 release.

## 1. Release dependencies (Console workstream)

These items were observed read-only on `openkubes/ok-console` main `3a8c8b46d70c87c417363390ae72cc09b31835dc`
(2026-12-26). They are preparation notes, not release facts. The Console repository was not changed.

| # | Topic | Intended behaviour (PO) | Observed at `3a8c8b4` | Needed from the release |
| --- | --- | --- | --- | --- |
| D-1 | Chart reference | `oci://ghcr.io/openkubes/charts/ok-console` | Chart `openkubes-console` 0.1.0 in `deploy/helm/openkubes-console`, installed from the repository path; no published OCI chart | Published OCI reference, chart version, digest |
| D-2 | Image | Usable with no values | `image.digest` or `image.tag` required; README: "No Console image is published for this chart yet" | Published image, pinned by the chart default |
| D-3 | Required values | Plain `helm install` | `console.origin` (external HTTPS origin) required | Defaults that make the documented command work, or the exact values to set |
| D-4 | First Super Admin | One-time setup code, then TOTP | `kubectl exec … bootstrapAdmin.mjs`, attended TTY prompt; README says "no setup URL"; TOTP enrolled at first sign-in | How the setup code is issued, where it is shown, how long it is valid, how to get a new one |
| D-5 | Local Cluster | Same-cluster Producer on by default | `producer.enabled: false`; without a Producer the Console shows a built-in sample observation | Default Producer, its name and status as shown in the UI |
| D-6 | Certificates | Automatic provisioning | Chart CA generated in the cluster; the Console serves HTTPS with it when Local identity is on | How the browser trusts the certificate for `port-forward` (CA export or other) |
| D-7 | Database | Bundled PostgreSQL | PostgreSQL 16 StatefulSet with a PVC; `retainOnUninstall: false` | Storage size, StorageClass requirement, uninstall behaviour |
| D-8 | Browser access | `port-forward` | Service `<release>-console`, port 8787; without Ingress only `port-forward` reaches it (NetworkPolicy) | Service name and port for the documented release name |
| D-9 | Resource Explorer | Live resources | Add-on `resource-explorer` enabled by default | Resource kinds shown, refresh behaviour |
| D-10 | Requirements | — | `kubeVersion: ">=1.27.0-0"` | Minimum Kubernetes version, CPU, memory, required RBAC |

D-4 and D-5 differ from the intended behaviour, so they need the most attention at validation time.

## 2. Lesson update checklist (at release)

- [ ] 10.1: add minimum Kubernetes version, resources and RBAC (D-10); keep the generic checks.
- [ ] 10.2: confirm the install command; add `--version <released>`; list any required value (D-1–D-3).
- [ ] 10.3: replace `<console service>` and ports; add the certificate-trust step (D-6, D-8).
- [ ] 10.4: replace the planned steps with the released setup-code and TOTP flow (D-4).
- [ ] 10.5: confirm the Local Cluster name and states (D-5).
- [ ] 10.6: confirm the Resource Explorer scope (D-9).
- [ ] 10.7: add uninstall and volume behaviour and Console-specific checks (D-7).
- [ ] Replace `ok-console-chart-preview` with a release source entry (tag, chart digest, image digest).
- [ ] Remove or narrow every `[!planned]` callout that the evidence covers; EN and DE in the same commit.
- [ ] `sh tests/run.sh`, MCP `npm test` and `npm run test:worker` green.

## 3. Acceptance runs

Both runs follow the published lessons word for word. Record date, operator, versions and the outcome of every
step. Keep screenshots or terminal logs in the evidence store, without secrets, setup codes or TOTP seeds.

| Run | Cluster | Operator | Purpose |
| --- | --- | --- | --- |
| A-1 | Existing compatible cluster with a default StorageClass (reference cluster) | Independent operator | Path works on a non-OpenKubes cluster |
| A-2 | OpenKubes-provisioned RC6 BYOH cluster | Founder (Product Owner) | Part of the founder end-to-end acceptance: BYOH quickstart followed by the Console path |

### Checklist per run

| Step | Check | Expected | Result |
| --- | --- | --- | --- |
| 10.1 | `kubectl config current-context`, `get nodes`, `get storageclass`, `auth can-i create namespace`, `helm version` | right context; nodes Ready; one default StorageClass; `yes`; Helm ≥ 3.8 | |
| 10.2 | Released `helm install` command | release deployed; all pods Running and ready | |
| 10.3 | `port-forward` to the Console service | sign-in page opens over HTTPS without an unexplained warning | |
| 10.4 | First Super Admin with setup code and TOTP | account created; sign-out and sign-in with password + TOTP work; setup code cannot be reused | |
| 10.5 | Local Cluster | Local Cluster shown without registration; node count matches `kubectl get nodes` | |
| 10.6 | Resource Explorer | nodes, `openkubes` namespace and Console pods visible; pods match `kubectl get pods` | |
| 10.7 | Verification commands; `helm uninstall` | no failing pods or warning events; uninstall behaves as the lesson says | |
| s09 | Optional: cluster without a default StorageClass | database pod Pending, PVC not Bound, as the scenario describes | |
| Wording | EN and DE lesson texts | each step understandable without outside help; findings recorded | |

**Pass criterion:** every step reaches its expected result by following the lessons alone, with no undocumented
command or value. Any deviation is fixed in the lessons, or in the Console via its own workstream, before publication.
