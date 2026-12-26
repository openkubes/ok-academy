# OpenKubes Academy – Operator Curriculum (en)

Curriculum 0.4.0 · As of 2026-12-26 · bundle format 1 · Content CC BY 4.0

> Machine-readable source: academy.en.json. This file is a reading copy for AI tutors and people. Use commands only from the “Actions” section; the ok CLI has no command mappings yet.

## Maturity levels

- **Qualified** – Independently accepted for a specific release. Only qualified capabilities get practical labs.
- **Implemented** – Code exists and is tested, but has not yet been independently qualified for a release.
- **Experimental** – Proof of concept or technical preview. Behaviour and usage may still change.
- **Planned** – Direction decided or intended, but not built yet. The trainer describes only the goal here, not how to operate it.

Practical labs are bound only to OpenKubes releases this trainer records as qualified. OK CLI v1.2.0 is published, and the CLI quickstart (chapters 2–9) follows it on your own hosts. The trainer does not yet record a release as qualified, so it hosts no live labs.

## Chapter 0: Orientation

**Learning objectives:**

- Explain what OpenKubes promises and who it is for
- Distinguish the infrastructure models BYOH and Talos/KubeVirt Same-Plane
- Separate the operator and administrator roles
- Read the four maturity levels and apply them to capabilities

### 0.1 What is OpenKubes?

OpenKubes is a platform that lets teams build and run their own Kubernetes clusters on infrastructure of their choice. The goal is **sovereign Kubernetes**: clusters run on hosts the team controls, and every step of the lifecycle is traceable and protected.

The product vision puts it in one line: **Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.**

- **Any Infrastructure:** bare metal, cloud VMs or your own data centre – not tied to one provider.
- **One Command:** a single CLI (`ok`) is meant to serve several infrastructure models.
- **Sovereign Kubernetes:** the team keeps control of hosts, access and data.
- **Protected by Design:** security is built in, not bolted on.

> **Maturity: Experimental:** “One Command” is the direction. For BYOH, the lifecycle is still operated through Make today; operation through the `ok` CLI is being integrated and qualified (experimental).

*Sources: po-2026-12-11*

### 0.2 Two infrastructure models

OpenKubes currently knows two ways to provide clusters. Both are meant to run through the same CLI in future, but they differ fundamentally in where the hosts come from.

#### Talos/KubeVirt Same-Plane

Clusters are created as virtual machines (KubeVirt) running the Talos operating system on an existing platform. Operation: `ok up` or `ok up -f cluster.yaml`. The management cluster is always selected explicitly, never taken from the currently active kube context.

> **Maturity: Experimental:** CLI v1.0.1 is an internal technical preview for macOS ARM64 and Linux AMD64. It becomes an official release once all acceptance gates have passed.

#### Bring Your Own Host (BYOH)

The team brings existing Ubuntu hosts. A management cluster enrols these hosts and builds workload clusters from them. OpenKubes does not create the hosts itself – that is a separate step outside OpenKubes.

> **Maturity: Implemented:** BYOH is implemented in OKLab, which serves as the engine. Since OK CLI v1.2.0 you operate it with `ok init` → `ok up`. The release notes report live qualification for a workload with three control planes and one worker; this trainer does not record the release as qualified yet. Chapters 2–9 show the CLI path step by step.

This trainer focuses on **BYOH**. Talos/KubeVirt will follow later as its own infrastructure profile.

*Sources: po-2026-11-release, po-2026-12-11, ok241-ux-contract*

### 0.3 Operator and administrator

OpenKubes deliberately separates two roles. The separation is not a formality but a security boundary: whoever operates clusters does not decide alone which hosts and changes are allowed.

- **Operator:** creates workspaces, brings up the management cluster, enrols hosts, provisions and protects workload clusters, reads status and tears down.
- **Administrator:** creates the reservation authority once (`commission`) and seals, for each workload, which hosts and which intent are authorized (`authorize`).

Administrator steps require their own explicit confirmation. Technically enforced is the result: commission and authorize create sealed records whose digests the workload steps check.

Tearing down management is done from the management workspace by whoever has access to it and to the management host (role "Operator (Management)"). Keeping that apart from day-to-day operation is an organizational rule, not a technical check.

Chapter 1 shows exactly where these roles interlock.

*Sources: ok241-plan*

### 0.4 Maturity levels: what really exists?

OpenKubes is evolving quickly. So that nobody operates a capability that does not exist in that form yet, this trainer labels every capability with one of four maturity levels:

- **Qualified** – independently accepted for a specific release.
- **Implemented** – code exists and is tested, but not yet independently qualified.
- **Experimental** – proof of concept or technical preview.
- **Planned** – direction decided, but not built yet.

The trainer follows actual product maturity and does not anticipate it. We do not invent commands for planned capabilities. Practical labs are bound only to **qualified** releases – which is why this version contains no live labs yet.

The **Maturity** section lists all capabilities with their current level.

*Sources: po-academy-2026-12-12*

### 0.5 Core principles

A few principles run through the entire lifecycle. Once you understand them, you can judge many situations correctly without knowing every command.

- **Simple outside. Secure inside.** Operation stays simple; internal details such as gateway or direct connectivity are not concepts the operator has to work with.
- **Fail closed.** If a preflight check fails, OpenKubes stops before changing anything – with a STOP message. If an operation is interrupted or a check fails part-way, earlier steps may already have changed state: OpenKubes keeps the checkpoint, takes no further step and continues or reconciles only through that recorded phase (for example with `make recover` or by running the same command again). There is no universal rollback.
- **Nothing is adopted.** Ambiguous or foreign resources are never adopted automatically.
- **Explicit approval.** Sensitive changes need a confirmation bound to exactly the inputs that were checked.
- **Clean state.** A complete, verifiable decommissioning is part of the lifecycle.
- **Every line of code must justify its existence.** Fewer mechanisms, but reliable ones.

> **Remember:** A STOP message that prevents an unsafe change is a **correct outcome** – not an error to work around.

*Sources: ok241-plan, ok241-wp2, ga-blocker-b1, po-2026-12-10*

## Chapter 1: Architecture & concepts

**Learning objectives:**

- Name and distinguish operator workstation, management cluster, workload cluster and hosts
- Explain management and workload workspaces and their isolation
- Distinguish the roles of cluster.yaml, inventory.yaml and day0.yaml
- Explain the trust anchors: host key pinning, reservation authority, administrator binding, Guard
- Place artifact supply chain and Git provenance
- Describe infrastructure decoupling and the BYOH flow at a high level

### 1.1 The building blocks

```text
Operator workstation (Make (today), ok CLI (in qualification), Workspaces)
  ── SSH, pinned ──► Management host: Management cluster (kind) = Cluster API, BYOH provider, Guard, API audit
                    └─► Audit collector (outside the management host)
  ── Lifecycle ──► Workload cluster: Host 1: control plane, Host 2: worker (Ubuntu · AMD64, BYOH agent)
```
*Minimal 1+1 topology. Workstation, management and host architecture are separate questions; AMD64 is the supported BYOH host architecture, release qualification is still pending.*

- **Operator workstation:** the machine the operator works on. Make – and in future the `ok` CLI – runs from here.
- **Management host:** a dedicated host that runs the management cluster.
- **Management cluster:** controls the lifecycle of the workload clusters.
- **Workload hosts:** the Ubuntu hosts you bring, which become the control plane and workers of a workload cluster.
- **Workload cluster:** the Kubernetes cluster your applications will run on.

Important: these building blocks can have different processor architectures. The CLI runs, for example, on an ARM64 Mac, while AMD64 is the supported BYOH host architecture – release qualification of the full lifecycle is still pending, and ARM64 is not qualified. Workstation, management and host architecture are three separate questions.

*Sources: ok241-plan, scaleway-ops-gap*

### 1.2 The management cluster

In the BYOH model, the management cluster is **inherently** responsible for the lifecycle of the workload clusters. It is built standalone on a dedicated management host, independent of any workload.

Bootstrapping the management cluster includes, among other things:

- The management host's key is pinned from the configuration.
- The host is prepared (container runtime, system settings).
- Required artifacts are acquired and verified.
- A kind cluster with Cluster API and the BYOH provider is created.
- Guard is installed with an empty registry.
- API audit and an off-host collector are set up.

> **Maturity: Implemented:** Teardown and reinstall of the standalone management cluster are implemented: `make destroy` in the management workspace (only once every workload is torn down), then `make bootstrap` builds a fresh management cluster with a new identity. Not yet qualified.

*Sources: ok241-plan, ok241-wp3, po-2026-12-11*

### 1.3 Workspaces and workspace isolation

All work happens in **workspaces**: private directories that are created explicitly. There are two kinds:

- **Management workspace:** belongs to the management cluster. Administrator steps run here too.
- **Workload workspace:** belongs to exactly one workload cluster and is bound to a management workspace.

A workload workspace does not take its connection data from the environment; it derives it from the completed receipt of the management bootstrap. If these pins later no longer match the real management cluster, OpenKubes stops.

#### What isolation means in practice

- Inputs come **only from the workspace's own files**, not from environment variables or command-line settings.
- Workspace files are readable by their owner only.
- Tools such as kubectl and kustomize live in the workspace, pinned and verified; an arbitrary kubectl from PATH is not used.
- A workspace cannot silently use another workspace's files.

> **Maturity: Implemented:** With OK CLI v1.2.0, `ok init` creates the workspaces for you and keeps them per installation context (lesson 3.1). The underlying OKLab interface is `make init WORKSPACE=…`, or with `MANAGEMENT=…` for a workload.

*Sources: ok241-wp1, ok241-wp4, ok241-wp5*

### 1.4 The configuration model

Three files carry the configuration. Each has exactly one job, and no information is maintained in two places.

- **cluster.yaml** – the single source of the desired topology: what the cluster should look like.
- **inventory.yaml** – the authoritative host inventory: which hosts exist and how they are trusted.
- **day0.yaml** – operational settings of the workspace, e.g. references to the reservation and administrator binding, or the target version for a workload upgrade.

There is no second topology definition in day0.yaml. When the topology changes, for example during a scale-out, the difference is computed against the last authorized, sealed baseline.

*Sources: po-2026-12-10*

### 1.5 Trust and authorization

OpenKubes trusts nothing just because it is reachable. Four mechanisms form the trust anchors:

- **Host key pinning:** host SSH keys come from the configuration. There is no trust on first use, and ~/.ssh is not consulted.
- **Reservation authority:** an immutable catalogue of the available hosts and endpoints. The administrator creates it once (`commission`), checked against an independently verified digest.
- **Administrator binding:** for each workload, the administrator seals which inventory and which intent are authorized (`authorize`). The binding's digest goes into the workload's day0.yaml.
- **Approval bound to inputs:** an approval applies to exactly the inputs that were checked. If they change, the approval no longer applies.

Together they ensure that a cluster is only created on hosts that are known, reserved and authorized.

*Sources: ok241-plan, ok241-wp3*

### 1.6 Guard: protection against silent replacement

Guard runs in the management cluster and protects registered workload clusters. The curriculum calls this protection the **No-Replacement Guard**: protected objects must not be silently replaced, deleted or taken over.

- `register-guard` registers the cluster UID under the administrator binding.
- `protect` sets a UID-bound protection marker and verifies that Guard actually denies an unauthorized change.
- During bootstrap, OpenKubes records the UIDs of the Guard objects directly from the create response. If an object with a different UID appears later, it is not adopted – the flow stops.

Protection works through the UID, not the name. A new object with the same name is a **different** object to OpenKubes.

> **Maturity: Implemented:** Details on registration and protection follow in chapter 5.

*Sources: ok241-plan, ok241-wp2*

### 1.7 Supply chain and provenance

A secure cluster is of little use if the tools and components it relies on could have been tampered with. Two concepts belong here:

#### Artifact supply chain

- Tools are verified against published checksums before they are used.
- The workspace's Python environment is built only from a lock file with hashes.
- Components come from a release lock and are checked by bundle verifiers. A development source cache is meant for development only and is visibly flagged in status.

> **Maturity: Implemented:** Universal Installer: OK CLI v1.2.0 carries a trust root with a release signing key. `ok init` selects the exact signed runtime shipped with the CLI, verifies it by digest and reuses or fetches it. This trainer does not record the release as qualified yet.

#### Git provenance

- Work is done from a reviewed, tagged state – not from an arbitrary working copy.
- Git history is signed; merges and pushes happen only after approval.

*Sources: ok241-wp4, po-2026-12-11*

### 1.8 Infrastructure decoupling

OpenKubes separates infrastructure from Kubernetes. In the Scaleway lab this is visible in two separate repositories: one builds the infrastructure, the other (OKLab) operates Kubernetes through Make and YAML.

- BYOH assumes that hosts already exist. Who creates them is not the job of the Kubernetes lifecycle.
- Host preparation is meant to be provider-neutral, so the same steps work at Scaleway, Hetzner or in your own data centre.
- Decommissioning in OpenKubes covers Kubernetes only. Workload destroy and management destroy remove clusters, enrollments, reservations and the management runtime, never the hosts or the infrastructure.
- **Host reuse:** a reset (native reset, hard clean, clean-host verification) leaves the hosts clean and verified, so they can serve a new workload. A reset does not release their reservations: recorded reservations are released only by workload destroy, after the Cluster and its enrollments are gone.
- **Enrollment retirement:** ends a host's BYOH enrollment. It is part of workload destroy and does not in principle prevent enrolling the same host again later through a new reservation and enrollment.
- Whether the underlying infrastructure is removed is a separate decision and responsibility of whoever operates it. A full clean-state acceptance then covers both layers, with evidence.

> **Maturity: Implemented:** Provider-neutral host preparation is implemented in OKLab (IG-13); live qualification is still pending.

*Sources: po-2026-12-10, po-2026-12-11*

### 1.9 The BYOH lifecycle at a glance

```text
Management     init → bootstrap → status → destroy
Administrator  commission → authorize
Workload       init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status
Day-2          scale-out → upgrade → reset → destroy
```

The flow has three parts: the management part, the administrator steps and the workload part. Operations and Day-2 follow afterwards.

- **Management:** create workspace → build management cluster.
- **Administrator:** create reservation authority → authorize workload.
- **Workload:** create workspace → prepare workload scope → reserve → enrol hosts → provision → register with Guard → protect → check status.
- **Decommissioning:** tear down each workload in its workload workspace; only then, if needed, tear down management in the management workspace. `make destroy` means something different in each of the two workspaces.

Every step has prerequisites, an expected outcome and safety invariants. You will find them in the **Actions** section, together with the concrete commands for Make and for the `ok` CLI.

> **Maturity: Experimental:** Some Day-2 capabilities are still blocked: a workload stops deliberately after a scale-out (GA blocker S-1), workload upgrade stops for workloads whose host tooling lacks direct API verification (GA blocker B-1; the protected `ok upgrade` of v1.2.0 covers the others), and scale-in comes after GA.

*Sources: ok241-plan, ga-blocker-s1, ga-blocker-b1*

## Chapter 2: Installation & chain of trust (placeholder)

**Learning objectives:**

- Install the CLI and check its version
- Explain how the installer is obtained and verified
- Check workstation prerequisites

### 2.1 Quickstart 1: Install the OK CLI

This quickstart takes you from an empty workstation to a running, verified Kubernetes cluster on your own hosts, and back to a clean state. You use one tool throughout: the `ok` CLI v1.2.0. Do the steps in this order: 2.1 → 4.1 → 3.1 → 5.1 → 6.1, then 8.1, 7.1 and 9.1 when you need them.

You need macOS ARM64 or Linux AMD64/ARM64 with OpenSSH and `jq` on your `PATH`.

#### Do it: install with Homebrew

- `brew tap openkubes/tap`
- `brew trust openkubes/tap` (Homebrew 7 and later only)
- `brew install openkubes/tap/ok`
- `ok version`

`ok version` must report v1.2.0. If an older `ok` comes first on your `PATH`, check the Homebrew copy with `"$(brew --prefix)/bin/ok" version`. Update later with `brew upgrade openkubes/tap/ok`. A CLI upgrade keeps the runtime that existing installations are bound to.

> **Remember:** The formula installs the official v1.2.0 bundle pinned by SHA-256; the four pinned values match the release notes. The official installation guide also offers a stricter route: download the bundle, check its SHA-256 against a value you obtained independently, verify its build attestation with `gh attestation verify`, then run `sh ./install-ok.sh --archive "$ARCHIVE" --sha256 "$SHA256" --link`.

> **Maturity: Implemented:** OK CLI v1.2.0 is a published release. The signed BYOH runtime is provided for macOS ARM64, Linux AMD64 and Linux ARM64.

*Sources: ok-cli-v1.2.0, ok-homebrew-tap-ok-1.2.0*

## Chapter 3: Workspace & configuration (placeholder)

**Learning objectives:**

- Create management and workload workspaces
- Write cluster.yaml, inventory.yaml and day0.yaml correctly
- Recognise typical configuration errors from STOP messages

### 3.1 Quickstart 3: Configure with ok init

`ok init` is a wizard. It asks for your hosts and the audit collector, saves the answers in an installation context and verifies the signed runtime that belongs to your CLI.

#### Do it

- `ok init` (on a Linux operator host that keeps the audit archive itself: `ok init --audit-local`)
- `ok context`
- `ok context paths`

Enter the hosts and fingerprints you collected in lesson 4.1. If `ok init` is interrupted, run it again: it shows the saved answers, or continues with the confirmed configuration. `ok context` lists your contexts; `ok context paths` shows where the saved inputs, runtime, logs and evidence live.

#### Repeatable setup

- `ok init --context edge --inventory hosts.yaml` reads hosts from a native OKLab inventory.
- `ok init --file installation.json` reads the wizard answers from a private JSON file.

> **Remember:** A saved installation always keeps its original runtime binding. Upgrading the CLI does not move it.

*Sources: ok-cli-v1.2.0*

## Chapter 4: Preparing hosts (BYOH) (placeholder)

**Learning objectives:**

- Know the host requirements
- Pin host keys
- Prepare hosts in a provider-neutral way

### 4.1 Quickstart 2: Prepare your hosts

OpenKubes does not create machines. You bring them, and you prove to OpenKubes which machines they are.

#### What you need

- One Ubuntu 24.04 AMD64 VM for management.
- One Ubuntu VM for the control plane and one for the worker. AMD64 is the supported host architecture.
- Noninteractive root SSH from your workstation to all three, and access to their private Kubernetes API addresses.
- A Linux host for the audit archive, outside the management and workload VMs. Either a separate Linux operator host with systemd and root SSH to localhost (then `ok init --audit-local`), or an existing Linux collector.

#### Do it: pin each host key

For every host, and for the audit collector, write down the hostname, address and ED25519 SHA-256 fingerprint. Obtain the fingerprint independently: from the VM console, the provisioning console or an approved inventory. On the host's console, `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub` prints it.

> **Remember:** Do not copy the fingerprint from your first SSH connection. That would trust whatever answered, which is exactly what pinning is meant to rule out.

If you reuse a former management VM, check that its old containers and volumes are gone first.

*Sources: ok-cli-v1.2.0*

## Chapter 5: Creating clusters (placeholder)

**Learning objectives:**

- Build the management cluster
- Reserve, enrol, provision
- Register with Guard and protect
- Recognise approval points and confirm them correctly

### 5.1 Quickstart 4: Deploy with ok up

`ok up` installs the management cluster and your first workload. For a fresh installation it shows one plan for both roles: management administrator and workload operator.

#### Do it

- `ok up`

Read the plan before you approve. Check the pinned hosts, the audit destination and the operations. Then type `ok`. A reboot, a recovery or a changed scope gets its own approval.

Behind the plan, the engine bootstraps management, reserves and enrols the hosts, provisions the workload, registers it with the No-Replacement Guard and protects it.

> **Remember:** Add `--verbose` for more detail or `--json` for machine-readable events. Run evidence goes to `$XDG_STATE_HOME/ok/runs`, the full technical log to `$XDG_STATE_HOME/ok/logs`.

> **Maturity: Implemented:** The release notes report live qualification for a workload with three control planes and one worker. This quickstart's two-host workload follows the official quickstart but is not named in that qualification.

*Sources: ok-cli-v1.2.0*

## Chapter 6: Operations & evidence (placeholder)

**Learning objectives:**

- Read status and recognise a healthy state
- Evaluate audit and evidence
- Keep track of several workloads on one management cluster

### 6.1 Quickstart 5: Prove that your cluster works

A finished `ok up` is not the end. Prove the result yourself.

#### Do it

- `ok up` (again: a completed installation is verified, nothing changes)
- `ok status`
- `ok kubeconfig --cluster <name> --output <name>.kubeconfig`
- `kubectl --kubeconfig <name>.kubeconfig get nodes`

Use the workload name you entered in `ok init`. `ok kubeconfig` verifies access and writes a new private file. `ok kubeconfig --cluster management --output management.kubeconfig` does the same for management.

> **Remember:** Your cluster is ready when the repeated `ok up` asks for no approval, `ok status` reports no problem, and `kubectl` lists the control-plane and worker nodes.

#### Check persistent storage

Apps with a database, such as the OpenKubes Console, need persistent storage. A new BYOH cluster usually has no StorageClass yet.

- `export KUBECONFIG=$PWD/<name>.kubeconfig`
- `kubectl get storageclass`

If one class is marked `(default)`, you are done. If there is none, install the Rancher Local Path Provisioner for development and learning:

- `kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml`
- `kubectl patch storageclass local-path -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'` (only if no other class is marked `(default)`)
- `kubectl get pods -n local-path-storage` → the provisioner pod is `Running`
- `kubectl get storageclass` → `local-path (default)`

Local Path keeps each volume on the disk of one node. It is not replicated: if that node fails, its data is lost. Use replicated storage for production.

> **Maturity: Planned:** Automatic Local Path provisioning is planned for OK CLI v1.2.2. Until then, install it yourself as shown here.

*Sources: ok-cli-v1.2.0, local-path-provisioner-v0.0.32*

## Chapter 7: Day-2 operations (placeholder)

**Learning objectives:**

- Perform a scale-out safely
- Perform a workload upgrade safely
- Know the limits of the current version

### 7.1 Quickstart 7: Protected Kubernetes upgrade

`ok upgrade` performs a protected direct in-place Kubernetes upgrade of a workload. It keeps the No-Replacement Guard, TLS identity checks, per-host safety gates and a final verification.

#### Do it

- `ok upgrade check --cluster <name> --kubernetes-version vX.Y.Z`
- `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z`
- `ok upgrade status --cluster <name>`
- `ok upgrade verify --cluster <name>`

Always start with `check`. Then review the one bound plan of `run` and approve it. The CLI shows five numbered phases and groups each node under its phase. After successful verification and cleanup, the temporary upgrade grants are closed. Use only an approved target version.

> **Maturity: Implemented:** The release notes report live qualification for a workload with three control planes and one worker. The upgrade stops when effective Cilium Secret access is unsafe or cannot be verified. Workloads whose host tooling lacks direct API verification still stop (GA blocker B-1). There is no general rollback or snapshot restore.

*Sources: ok-cli-v1.2.0, ga-blocker-b1*

## Chapter 8: Failures & recovery (placeholder)

**Learning objectives:**

- Read STOP conditions and respond correctly
- Resume interrupted flows safely
- Detect differences between desired and actual state

### 8.1 Quickstart 6: Recover an interrupted operation

Network drops, closed laptops and Ctrl-C happen. OpenKubes records every lifecycle step, so you continue instead of starting over.

#### Do it

- `ok status`
- `ok recover`

`ok recover` continues the recorded interrupted operation. Use it only after an interruption. If `ok init` itself was interrupted, run `ok init` again instead.

#### Read a STOP correctly

A STOP is not a crash. OpenKubes found a condition it cannot prove safe and stopped. Read the message, fix the cause, then run the command again.

> **Remember:** Keep the original receipts and logs. Never delete workspace files to "start fresh"; that removes the record recovery depends on. There is no general rollback.

*Sources: ok-cli-v1.2.0*

## Chapter 9: Teardown & clean state (placeholder)

**Learning objectives:**

- Tear down and deregister a workload
- Hand over the hosts: reuse them, or have their owner remove the infrastructure
- Prove the clean state

### 9.1 Quickstart 8: Tear down cleanly

Tear down in the reverse order: workloads first, management last. Each teardown has its own approval.

#### Do it

- `ok down --cluster <name>`
- `ok status --cluster management`
- `ok down --cluster management`

Wait for the teardown success message before the next step. The teardown plan shows the recorded backup policy; read its data-loss warning before you approve.

#### Afterwards

- Keep the audit archive when you retire a cluster.
- Your hosts still exist. Reuse them, or have their owner remove them: OpenKubes never deletes infrastructure.
- To start again with the current CLI: `ok init --context <new-name>`.

> **Maturity: Implemented:** The release notes report that multicluster isolation and independent teardown were demonstrated. A fresh unattended multicluster deployment through the public CLI is not qualified, so this quickstart stays with one workload.

*Sources: ok-cli-v1.2.0*

## Chapter 10: OpenKubes Console (placeholder)

**Learning objectives:**

- Check that a Kubernetes cluster is ready for the Console
- Install the Console with Helm and open it in the browser
- Create the first Super Admin with TOTP
- See the Local Cluster and its live resources, and verify the installation

### 10.1 Console 1: Prepare a Kubernetes cluster

The OpenKubes Console runs in a Kubernetes cluster and observes that same cluster. This path works on its own: you need no BYOH installation. Use a local Kind cluster to try it, or an existing cluster such as the one from the BYOH quickstart.

In a hurry? The Quick Install on the Start page runs all steps of this path with one command (`make quick-install`). This path explains each step.

You need Docker (for Kind), `kubectl` and Helm v3.8 or later. With Homebrew: `brew install kind kubectl helm`.

#### Do it: Kind on your machine

- `kind create cluster --name ok-console`
- `kubectl config current-context` → `kind-ok-console`

#### Or: an existing cluster

Point `kubectl` at its kubeconfig. For a BYOH cluster: `ok kubeconfig --cluster <name> --output <name>.kubeconfig` (lesson 6.1), then `export KUBECONFIG=$PWD/<name>.kubeconfig`. The Console needs Kubernetes 1.27 or later.

#### Check

- `kubectl get nodes` → all nodes `Ready`
- `kubectl auth can-i create namespace` → `yes`
- `helm version` → v3.8 or later

*Sources: ok-console-v0.1.1*

### 10.2 Console 2: Check persistent storage

The Console brings its own PostgreSQL database, which keeps its data on a 5 GiB persistent volume from the cluster's default StorageClass. Without one, the database pod stays `Pending` and the Console never starts.

#### Do it

- `kubectl get storageclass`

If one class is marked `(default)`, skip the rest of this lesson. Kind brings one (`standard`).

#### No default StorageClass? (development and learning)

Install the Rancher Local Path Provisioner:

- `kubectl apply -f https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml`
- `kubectl patch storageclass local-path -p '{"metadata":{"annotations":{"storageclass.kubernetes.io/is-default-class":"true"}}}'` (only if no other class is marked `(default)`)
- `kubectl get pods -n local-path-storage` → the provisioner pod is `Running`
- `kubectl get storageclass` → `local-path (default)`

> **Remember:** Local Path keeps each volume on the disk of one node. It is not replicated: if that node fails, its data is lost. Use replicated storage for production.

*Sources: ok-console-v0.1.1, local-path-provisioner-v0.0.32*

### 10.3 Console 3: Install with Helm

One standard Helm command installs the Console. No values are needed: the chart pulls the matching Console image, runs PostgreSQL, generates every password, key and certificate inside the cluster, and observes this cluster.

#### Do it

- `helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 0.1.1 --namespace openkubes --create-namespace --wait --timeout 10m`
- `kubectl -n openkubes get pods,pvc`

`helm install` returns when the Console is ready and prints the next steps. Every pod should be `Running` and the PVC `Bound`.

> **Remember:** If `helm install` waits and the database pod stays `Pending`, the cluster has no working default StorageClass. Go back to lesson 10.2.

> **Maturity: Implemented:** OpenKubes Console 0.1.1 (chart `ok-console` 0.1.1).

*Sources: ok-console-v0.1.1*

### 10.4 Console 4: Open the Console in your browser

For a first look you need no Ingress and no DNS. `kubectl port-forward` connects a port on your machine to the Console.

#### Do it

- `kubectl -n openkubes port-forward svc/ok-console-console 8443:8787`

Leave it running and open `https://localhost:8443`. Your browser warns once about the certificate: the chart created it inside the cluster. Accept it to continue. Stop the forwarding later with Ctrl-C.

> **Remember:** Port-forwarding uses your own Kubernetes credentials, so nobody else can reach the Console this way. For a public address with a trusted certificate, the chart supports an Ingress.

*Sources: ok-console-v0.1.1*

### 10.5 Console 5: Create the first Super Admin

A new Console has no account and no default password. It opens a first-time setup page. You claim it with a one-time setup code that only someone with access to the cluster can create.

#### Do it

- `kubectl -n openkubes exec deploy/ok-console-console -- /nodejs/bin/node bff/cli/setupCode.mjs`

Enter the code on the setup page together with the username and password you choose. You are now the Super Admin. Sign in.

The code works once and expires after 15 minutes. Running the command again replaces it.

#### Recommended: protect your account with TOTP

TOTP is optional and not needed to finish the installation. A new installation starts with it switched off. We recommend turning it on: open **Settings → Security**, scan the QR code with an authenticator app and confirm with the six-digit code. From then on you sign in with password plus code.

> **Remember:** Treat the setup code like a password: never paste it into chats or tickets.

*Sources: ok-console-v0.1.1*

### 10.6 Console 6: See your Local Cluster and live resources

You never register the cluster the Console runs in. The observer installed with the chart watches it, and the Console shows it as your Local Cluster: under **Clusters**, named `local`.

#### Do it

- After signing in, open **Clusters** and find `local`.
- Open the **Resource Explorer** for it.
- Find your nodes, the `openkubes` namespace and the Console's own pods.
- Compare with `kubectl get nodes` and `kubectl -n openkubes get pods`. Both views should match.

If the Local Cluster is missing, continue with lesson 10.7.

*Sources: ok-console-v0.1.1*

### 10.7 Console 7: Verify and troubleshoot

Your installation is done when every pod is ready, you can sign in, and the Local Cluster shows live resources. If something is missing, Kubernetes usually tells you why.

#### Do it

- `helm status ok-console -n openkubes`
- `kubectl -n openkubes get pods,pvc`
- `kubectl -n openkubes get events --sort-by=.lastTimestamp`
- `kubectl -n openkubes logs deploy/ok-console-console`

#### Typical causes

- PostgreSQL pod `Pending`, PVC not `Bound`: no default StorageClass (lesson 10.2).
- `port-forward` fails: the Console pod is not ready yet. Check events and logs.
- Setup code rejected: it was used or has expired. Create a new one (lesson 10.5).

#### Start over

**Warning:** these commands delete data that cannot be restored. `helm uninstall` also deletes the Console's database volume (PVC) with every account and setting. `kind delete cluster` deletes the whole Kind cluster. Run them only for a test installation you want to remove.

- `helm uninstall ok-console -n openkubes`
- `kind delete cluster --name ok-console` (Kind only)

*Sources: ok-console-v0.1.1*

## Flashcards

- **c01** (ch. 0) What is the OpenKubes product vision? → Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.
- **c02** (ch. 0) Which two infrastructure models does OpenKubes currently know? → Bring Your Own Host (BYOH) and Talos/KubeVirt Same-Plane.
- **c03** (ch. 0) Who creates the hosts in BYOH? → Not OpenKubes. The hosts already exist or are created in a separate infrastructure step.
- **c04** (ch. 0) How is the BYOH lifecycle operated today? → Through the ok CLI v1.2.0 (ok init → ok up), with OKLab as its engine. The OKLab Make interface remains available underneath.
- **c05** (ch. 0) Which two steps are reserved for the administrator? → commission (create the reservation authority) and authorize (seal the workload binding).
- **c06** (ch. 0) The four maturity levels in the trainer? → Qualified, Implemented, Experimental, Planned.
- **c07** (ch. 0) What are practical labs bound to? → Only to qualified OpenKubes releases.
- **c08** (ch. 0) What does “fail closed” mean? → A failed preflight stops before anything changes (STOP). An interrupted operation keeps its checkpoint and continues or reconciles only through the recorded phase; there is no universal rollback.
- **c09** (ch. 0) Is a STOP message that prevents an unsafe change an error? → No. It is a correct outcome for the operator.
- **c10** (ch. 0) What does “Simple outside. Secure inside.” mean? → Simple operation on the outside; internal details such as gateway or direct connectivity are not operator concepts.
- **c11** (ch. 0) How is the management cluster selected with ok up? → Always explicitly, never from the currently active kube context.
- **c12** (ch. 1) What is the management cluster responsible for in the BYOH model? → The lifecycle of the workload clusters.
- **c13** (ch. 1) What does the management cluster run on? → As a kind cluster on a dedicated management host.
- **c14** (ch. 1) Which components does the management bootstrap set up? → Cluster API with the BYOH provider, Guard with an empty registry, API audit with an off-host collector.
- **c15** (ch. 1) Which two kinds of workspace are there? → Management workspace and workload workspace.
- **c16** (ch. 1) Where does a workload workspace get its management pins from? → From the completed receipt of the management bootstrap.
- **c17** (ch. 1) Where do inputs come from in a workspace? → Only from the workspace's own files – not from environment variables or Make settings.
- **c18** (ch. 1) Which kubectl does a workspace use? → The pinned and verified kubectl inside the workspace, not one from PATH.
- **c19** (ch. 1) Role of cluster.yaml? → Single source of the desired topology.
- **c20** (ch. 1) Role of inventory.yaml? → Authoritative host inventory.
- **c21** (ch. 1) Role of day0.yaml? → Operational settings of the workspace, e.g. reservation and administrator digests or the upgrade target version. No second topology.
- **c22** (ch. 1) What does host key pinning mean in OpenKubes? → SSH keys come from the configuration; no trust on first use, ~/.ssh is not used.
- **c23** (ch. 1) What is the reservation authority? → An immutable catalogue of hosts and endpoints, created once by the administrator.
- **c24** (ch. 1) What does the administrator binding seal? → A workload's inventory and intent hashes.
- **c25** (ch. 1) What is an approval bound to? → Exactly the inputs that were checked. If they change, it no longer applies.
- **c26** (ch. 1) What does register-guard do? → Registers the cluster UID in the Guard registry under the administrator binding.
- **c27** (ch. 1) When is a workload considered protected? → When the UID-bound protection marker is set and a Guard denial has been proven.
- **c28** (ch. 1) Is a new object with the same name the same object for OpenKubes? → No. The UID decides; an object with a different UID is not adopted.
- **c29** (ch. 1) What does artifact supply chain mean in the trainer? → Tools and components are verified against checksums or release locks before they are used.
- **c30** (ch. 1) What does Git provenance mean? → Working from a reviewed, tagged state; signed Git history; merges only after approval.
- **c31** (ch. 1) What is the status of the Universal Installer? → Implemented: published with OK CLI v1.2.0. ok init verifies the signed runtime by digest against the CLI's trust root. Not yet recorded as qualified in this trainer.
- **c32** (ch. 1) What does infrastructure decoupling mean? → Infrastructure and the Kubernetes lifecycle are separate; BYOH assumes existing hosts.
- **c33** (ch. 1) What belongs to a complete decommissioning? → Kubernetes decommissioned with evidence (workload destroy, then management destroy if needed). Removing the infrastructure is a separate step by its owner – or the cleaned hosts are reused.
- **c34** (ch. 1) Order of the workload part? → init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status.
- **c35** (ch. 1) What does make destroy do – and what not? → Depends on the workspace. Workload workspace: workload teardown and deregistration; management, siblings and infrastructure stay. Management workspace: management teardown, only when it is empty; the host stays.
- **c36** (ch. 1) Why are workstation and host architecture separate questions? → The CLI runs e.g. on ARM64 Macs, while AMD64 is the supported BYOH host architecture (release qualification still pending).
- **c37** (ch. 1) What must be true before make destroy in the management workspace? → Every workload is torn down first and management is verified empty: no clusters, enrollments, reservations or Guard registrations. The host stays.

## Quiz

**q01** (ch. 0) What does the BYOH model assume?

- (a) OpenKubes creates the VMs at the cloud provider
- (b) The hosts already exist and are reachable
- (c) Talos is installed on all hosts
- (d) The management cluster runs on a workload host

Answer: (b). With BYOH the team brings existing Ubuntu hosts. Creating the hosts is a separate step outside OpenKubes.

**q03** (ch. 0) Which step belongs to the administrator?

- (a) make provision
- (b) make authorize
- (c) make enroll
- (d) make lifecycle-status

Answer: (b). commission and authorize are administrator steps with their own confirmation.

**q04** (ch. 0) Why does this version contain no live labs?

- (a) Because the trainer only runs in the browser
- (b) Because labs are bound only to releases the trainer records as qualified, and none is recorded yet
- (c) Because Multipass does not run on Macs
- (d) Because the sandbox is too expensive

Answer: (b). The trainer follows product maturity. Practical labs come with a qualified release.

**q05** (ch. 0) A flow stops with STOP and reports “nothing was changed”. How should you read that?

- (a) As an error that must be bypassed immediately
- (b) As a correct, safe outcome to read and understand
- (c) As a hint to adjust environment variables
- (d) As a sign to delete the workspace

Answer: (b). A preflight rejection: the check failed before any change. Fail closed protects the state; reading the STOP message is the correct operator response.

**q06** (ch. 0) How is the management cluster selected with ok up for Talos/KubeVirt?

- (a) From the active kube context
- (b) Automatically the first cluster found
- (c) Always explicitly
- (d) Through an environment variable

Answer: (c). The management cluster is never taken from the currently active context.

**q07** (ch. 0) Which statement fits “Simple outside. Secure inside.”?

- (a) The operator chooses between gateway and direct connectivity
- (b) Internal connectivity details are not operator concepts
- (c) Security checks are optional
- (d) Operation requires many parameters

Answer: (b). Gateway or direct connectivity are implementation details. The operator works with simple concepts.

**q08** (ch. 0) What happens to ambiguous or foreign resources?

- (a) They are adopted automatically
- (b) They are deleted automatically
- (c) They are never adopted automatically
- (d) They are renamed

Answer: (c). OpenKubes never adopts ambiguous resources automatically.

**q09** (ch. 1) Where does the management cluster run in the BYOH model?

- (a) On the operator workstation
- (b) As a kind cluster on a dedicated management host
- (c) On the first worker
- (d) At the cloud provider as managed Kubernetes

Answer: (b). The management cluster is built standalone on a dedicated management host.

**q10** (ch. 1) Where does a workload workspace get its management pins from?

- (a) From ~/.kube/config
- (b) From environment variables
- (c) From the completed management receipt
- (d) From the administrator by email

Answer: (c). The pins are derived from the management bootstrap receipt.

**q11** (ch. 1) Which file is the single source of the desired topology?

- (a) day0.yaml
- (b) inventory.yaml
- (c) cluster.yaml
- (d) authority.json

Answer: (c). cluster.yaml describes the topology; inventory.yaml the host inventory; day0.yaml operational settings.

**q12** (ch. 1) Which file is the authoritative host inventory?

- (a) cluster.yaml
- (b) inventory.yaml
- (c) day0.yaml
- (d) tools.env

Answer: (b). inventory.yaml is the authoritative host inventory.

**q13** (ch. 1) An operator passes a setting as an environment variable instead of in the workspace file. What happens?

- (a) It takes precedence over the file
- (b) It is applied in addition
- (c) The flow stops before anything is read or written
- (d) It is silently discarded

Answer: (c). In a workspace, inputs come only from files. Foreign settings lead to STOP.

**q14** (ch. 1) What applies to host key pinning?

- (a) The host is trusted on first contact
- (b) Keys come from ~/.ssh/known_hosts
- (c) Keys come from the configuration; no trust on first use
- (d) Pinning is optional

Answer: (c). OpenKubes uses no trust on first use and does not consult ~/.ssh.

**q15** (ch. 1) How often is the reservation authority created?

- (a) For every workload
- (b) Once
- (c) On every scale-out
- (d) On every upgrade

Answer: (b). The catalogue is immutable and created once with commission.

**q16** (ch. 1) What does make authorize seal?

- (a) The Kubernetes version
- (b) A workload's inventory and intent hashes
- (c) The operator's SSH keys
- (d) The Guard installation

Answer: (b). The administrator binding defines which inventory and intent are authorized for the workload.

**q17** (ch. 1) When is the protect step successful?

- (a) As soon as the label is set
- (b) When a Guard denial has been proven
- (c) When the cluster is reachable
- (d) When the administrator agrees

Answer: (b). Protection only counts once Guard has demonstrably denied an unauthorized change.

**q18** (ch. 1) A Guard object with the same name but a different UID appears. What does OpenKubes do?

- (a) Adopts it
- (b) Silently replaces it
- (c) Stops and does not adopt it
- (d) Ignores the UID

Answer: (c). Only objects whose UID comes from the flow's own create response are resumed. Anything else stops.

**q19** (ch. 1) Which statement about the Universal Installer is true today?

- (a) It is qualified and published
- (b) It is published with OK CLI v1.2.0 and verifies the signed runtime by digest; the trainer does not record it as qualified yet
- (c) It is only planned
- (d) It fully replaces OKLab

Answer: (b). Implemented: published with v1.2.0; qualification is recorded separately.

**q20** (ch. 1) What belongs to Git provenance?

- (a) Working from any branch
- (b) Working from a reviewed, tagged state with signed history
- (c) Automatic merges
- (d) Force-pushing after every run

Answer: (b). Provenance means: reviewed state, signed history, approval before merge.

**q21** (ch. 1) In a workload workspace, what does make destroy tear down?

- (a) Workload, management and infrastructure
- (b) Only the workload, including deregistration
- (c) Only the infrastructure
- (d) Only the management cluster

Answer: (b). destroy is workload teardown and deregistration. Management and infrastructure remain untouched.

**q22** (ch. 1) Which order is correct for the workload part?

- (a) enroll → reserve → provision → protect
- (b) bootstrap → reserve → enroll → provision → register-guard → protect
- (c) provision → reserve → enroll → protect
- (d) protect → register-guard → provision

Answer: (b). Prepare the workload scope, reserve, enrol hosts, provision, register and protect.

**q23** (ch. 1) The CLI runs on an ARM64 Mac. What follows for the hosts?

- (a) The hosts must be ARM64 too
- (b) Nothing automatically – host architecture is a separate question; AMD64 is the supported host architecture
- (c) The hosts must run macOS
- (d) The hosts need no agent

Answer: (b). Workstation, management and host architecture are separate questions.

**q24** (ch. 1) What does infrastructure decoupling mean for decommissioning?

- (a) make destroy removes everything, including the hosts
- (b) OpenKubes decommissions Kubernetes; removing the infrastructure is a separate step with its own owner
- (c) OpenKubes deletes the VMs at the cloud provider
- (d) Decommissioning is optional

Answer: (b). Workload and management destroy never remove hosts or infrastructure. Cleaned hosts can be reused; removing the infrastructure is decided and done by its owner.

**q25** (ch. 0) Which maturity level does this trainer give operating BYOH through ok init → ok up in OK CLI v1.2.0?

- (a) Qualified
- (b) Implemented
- (c) Experimental
- (d) Planned

Answer: (b). The commands are published in v1.2.0 and mapped. The release notes report a live qualification for one topology, but the trainer does not yet record the release as qualified.

**q26** (ch. 10) Why do you run kubectl config current-context before installing the Console?

- (a) To start the Console's database
- (b) To download the Helm chart
- (c) To make sure Helm and kubectl act on the cluster you mean
- (d) To create the openkubes namespace

Answer: (c). Helm and kubectl use the current kubeconfig context. Checking it first prevents an installation in the wrong cluster.

**q27** (ch. 10) Which cluster setting does the Console's bundled database need, so that its data volume can be created?

- (a) A default StorageClass
- (b) An Ingress controller
- (c) A LoadBalancer service
- (d) A second namespace

Answer: (a). The database keeps its data on a persistent volume. Without a default StorageClass its claim stays unbound and the pod stays Pending.

## Scenarios

**s01 – STOP during upgrade** (ch. 0) You start a workload upgrade on a workload whose host tooling lacks direct API verification. The output ends with: “STOP: workload upgrade is not available yet for this workload (GA blocker B-1); nothing was changed.”

- (a) Retry the upgrade command with different parameters
- (b) Accept the outcome as correct, check status read-only, and do not upgrade until the blocker is resolved
- (c) Comment out the check in the code
- (d) Rebuild the workload

Safe response: (b). A preflight rejection: nothing was changed. Read-only check commands remain available.

**s02 – Just a quick variable** (ch. 1) A colleague suggests passing the path to the reservation authority as an environment variable on the command line to save time.

- (a) Do it – as long as it works
- (b) Put the value into the workspace's day0.yaml; environment settings are refused in workspaces
- (c) Set it in ~/.bashrc
- (d) Run the workspace without a reservation

Safe response: (b). Workspace isolation: inputs come only from the workspace's own files. An environment variable leads to STOP.

**s03 – New host key** (ch. 1) While enrolling a host, OpenKubes reports that the SSH key does not match the pin in the inventory. The host was reinstalled yesterday.

- (a) Just accept the key
- (b) Verify the new key through a trusted channel and update the inventory deliberately; then obtain approvals again
- (c) Turn off pinning
- (d) Copy the key from ~/.ssh/known_hosts

Safe response: (b). No trust on first use. A changed key is an inventory change that is checked and approved deliberately.

**s04 – Foreign Guard object** (ch. 1) While resuming an interrupted bootstrap, OpenKubes finds a Guard deployment with a matching name but a UID that is not in the checkpoint. The flow stops.

- (a) Delete the object and restart without looking
- (b) Keep the checkpoint, clarify where the object came from, and only then clean up deliberately
- (c) Overwrite the checkpoint with the new UID
- (d) Disable Guard

Safe response: (b). Nothing is adopted. An object with a foreign UID may have been replaced; that must be clarified before continuing.

**s05 – Wrong management cluster** (ch. 1) After maintenance work, a workload workspace reports that the management cluster's identity does not match the pins.

- (a) Run make init again so the pins are updated
- (b) Stop and clarify whether the management cluster was replaced; pins are not updated silently
- (c) Edit the pins by hand
- (d) Switch the active kube context

Safe response: (b). Differing pins lead to STOP. Re-running init does not silently update them.

**s06 – Tearing down a workload** (ch. 1) A test cluster is no longer needed. A colleague asks whether everything is gone and no more costs arise after make destroy.

- (a) Yes, everything is gone
- (b) No: destroy only tears down and deregisters the workload; the cleaned hosts and the infrastructure stay – reuse them or have their owner remove them separately
- (c) Only the workers are gone
- (d) Only the management cluster is gone

Safe response: (b). Infrastructure decoupling: Kubernetes decommissioning and infrastructure removal are separate steps with separate owners.

**s07 – New feature in a presentation** (ch. 0) For a customer meeting, a slide is supposed to show how to add a worker with “ok scale”.

- (a) Show the command; it will surely come
- (b) Make clear that the CLI defines no scale command; label adding workers as not available
- (c) Rename the Make command as a CLI command
- (d) Use the slide without a note

Safe response: (b). The trainer – and all materials – follow product maturity and do not invent commands.

**s08 – Scale-out and after** (ch. 1) After a successful, sealed scale-out, a subsequent make reset stops with a reference to GA blocker S-1.

- (a) Bypass the check
- (b) Understand the behaviour as a known, deliberate block and wait for the planned fix; do not change the state by hand
- (c) Reset inventory.yaml to the old state
- (d) Remove the worker manually

Safe response: (b). Fail closed: until the fix for S-1 lands, operations on a scaled workload stop in preflight, before any change.

**s09 – The Console does not start** (ch. 10) After helm install, the Console's database pod has been Pending for ten minutes. kubectl get pvc shows its claim as Pending, and kubectl get storageclass shows no class marked (default).

- (a) Delete the pod until it starts
- (b) Uninstall and install again with the same command
- (c) Give the cluster a default StorageClass (or have its administrator do so), then check that the claim becomes Bound
- (d) Wait for the Console to fix it by itself

Safe response: (c). The persistent volume claim cannot be bound without a StorageClass. Fix the cause in the cluster; restarting or reinstalling changes nothing.

## Actions

- **OKLab (Make)** – Implemented, Interface reference: ok-lab commit a651bf3 (not a qualified release). Today's way to operate the BYOH lifecycle. Commands verified against ok-lab commit a651bf3.
- **ok CLI (BYOH)** – Implemented, v1.2.0. Mapped to the published v1.2.0 source (installation context). Live qualification in the release notes covers a workload with three control planes and one worker; this trainer does not yet record the release as qualified.

### Create management workspace (mgmt-init)

Phase: management · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make init WORKSPACE=~/openkubes/mgmt`; ok-cli: `ok init (one wizard for management and workload)`

Prerequisites:
- Reviewed, tagged OKLab checkout
- Python to build the workspace environment

Outcome:
- Private workspace with a hash-verified Python environment
- kubectl and kustomize in pinned versions inside the workspace

Invariants:
- Nothing is written if the workspace is not trusted
- Foreign files in the workspace are not overwritten

Validation:
- Re-running init in the same workspace only validates and repairs the scaffolding

*Sources: ok-lab-a651bf3, ok241-plan*

### Build management cluster (mgmt-bootstrap)

Phase: management · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make bootstrap`; ok-cli: `ok up (one reviewed plan for management and workload)`

Prerequisites:
- Management workspace created
- Management host reachable, host key in the configuration

Outcome:
- kind cluster with Cluster API and BYOH provider
- Guard with an empty registry
- API audit with an off-host collector
- Completed management receipt

Invariants:
- No write to the host before a matching host key pin
- Approval applies only to the checked inputs
- Guard objects are only resumed with the UID they were created with, never adopted

Validation:
- Status shows management identity, providers, Guard, registry and audit coverage

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp2, ok241-wp3, ok241-wp4*

### Check management status (mgmt-status)

Phase: management · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make status`; ok-cli: `ok status`

Prerequisites:
- Management cluster built

Outcome:
- Read-only overview of identity, providers, Guard, registry and audit

Invariants:
- Changes nothing

Validation:
- No difference between receipt and live state

*Sources: ok-lab-a651bf3, ok241-plan*

### Tear down management (mgmt-destroy)

Phase: management · Role: Operator (Management) · Maturity: Implemented

Commands: make-oklab: `make destroy`; ok-cli: `ok down --cluster management (only after every workload is gone)`

Prerequisites:
- Run in the standalone management workspace, with SSH access to the management host
- Every workload torn down first: no clusters, machines, enrollments, pending BYOH certificate requests or bootstrap credentials, Guard registrations, reservations or unrelated workloads on management (checked live)
- Lifecycle slot idle; live management identity matches the completed bootstrap
- Typed confirmation of the exact host, API endpoint, management UID and container

Outcome:
- Owned Kind runtime, its anonymous volumes and the management API listener removed
- Evidence archived on the host and in the workspace (teardown/<UID>)
- make bootstrap in the same workspace can build a fresh management cluster (new UID, new commissioning, new workload workspaces)

Invariants:
- A fence blocks new lifecycle operations during teardown
- Host, networking, named volumes, images, system packages and SSH stay
- While a teardown is unresolved only destroy and lifecycle-status run; re-running make destroy reconciles the same checkpoint and never removes twice
- Changed inputs or sources lead to STOP
- Run by whoever has access to the management workspace and host: separating this from daily operation is an organizational rule, not a technical check

Validation:
- MANAGEMENT DESTROYED
- Original container, Kind cluster and API listener verified gone

*Sources: ok-lab-a651bf3, po-2026-12-12-content-review*

### Create reservation authority (commission)

Phase: administrator · Role: Administrator · Maturity: Implemented

Commands: make-oklab: `make commission`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Management cluster ready
- authority.json in the management workspace
- Independently verified digest of the authority

Outcome:
- Immutable catalogue of hosts and endpoints

Invariants:
- Once only; never recreated
- Path must be inside the management workspace
- Separate administrator confirmation

Validation:
- Digest matches the approved value

*Sources: ok-lab-a651bf3, ok241-plan*

### Authorize workload (authorize)

Phase: administrator · Role: Administrator · Maturity: Implemented

Commands: make-oklab: `make authorize WORKLOAD=<workspace>`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Reservation authority created
- Workload workspace with inventory and intent

Outcome:
- Sealed administrator binding for exactly this workload
- Digest to enter in the workload's day0.yaml

Invariants:
- Binds inventory and intent hashes
- Separate administrator confirmation

Validation:
- Digest in the workload's day0.yaml matches the binding

*Sources: ok-lab-a651bf3, ok241-plan*

### Create workload workspace (wl-init)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make init WORKSPACE=~/openkubes/cluster-a MANAGEMENT=~/openkubes/mgmt`; ok-cli: `ok init (one wizard for management and workload)`

Prerequisites:
- Completed management receipt with ready: true

Outcome:
- Workload workspace with pins from the management receipt

Invariants:
- Pins come only from the receipt, not from the environment
- Differing pins lead to STOP instead of a silent update

Validation:
- Live identity of the management cluster matches the pins

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp1*

### Prepare workload scope (wl-bootstrap)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make bootstrap`; ok-cli: `ok up (one reviewed plan for management and workload)`

Prerequisites:
- Workload workspace bound to the completed management receipt
- Workload authorized from management; its administrator digest recorded in day0.yaml
- Management already hardened (global BYOH RBAC) and Guard ready
- Workload namespace new or empty (no Clusters, no host enrollments); lifecycle slot idle when the namespace is created

Outcome:
- Namespace for the workload and its scoped BYOH grants for the inventory hosts
- Bootstrap receipt recording the verified workload scope

Invariants:
- Typed confirmation of the namespace and its scoped grants
- A changed scope or management identity leads to STOP
- The namespace is created once, through the administrator request path under the lifecycle slot
- Inputs only from workspace files

Validation:
- Re-running on a ready scope prints BOOTSTRAP PASS and changes nothing
- Required before make reserve

*Sources: ok-lab-a651bf3*

### Reserve (reserve)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make reserve`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Workload workspace
- Workload scope prepared (make bootstrap)
- Reservation and administrator digests in day0.yaml

Outcome:
- Reserved hosts and endpoints

Invariants:
- Only entries from the immutable catalogue
- Approval bound to the digest

Validation:
- Reservation matches the catalogue and the binding

*Sources: ok-lab-a651bf3, ok241-plan*

### Enrol hosts (enroll)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make enroll`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Reservation complete
- Host keys in the inventory

Outcome:
- Hosts enrolled with agent and hard-clean tool

Invariants:
- Host keys pinned from the inventory
- Certificate requests approved only when they match, revocation proven
- Post-install verification is a gate

Validation:
- Post-install verification passed

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp3*

### Provision (provision)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make provision`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Hosts enrolled

Outcome:
- Workload cluster via ClusterClass
- Workload audit streams joined to the collector

Invariants:
- Inputs exclusively from workspace files

Validation:
- Cluster reachable, control plane ready

*Sources: ok-lab-a651bf3, ok241-plan*

### Register with Guard (register-guard)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make register-guard`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Workload provisioned
- Administrator binding

Outcome:
- Cluster UID in the Guard registry

Invariants:
- Registration under the administrator binding
- Entries of other clusters are preserved

Validation:
- Registry contains the cluster's UID

*Sources: ok-lab-a651bf3, ok241-plan*

### Protect (protect)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make protect`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Registered with Guard

Outcome:
- UID-bound protection marker

Invariants:
- Protection only counts once a Guard denial has been proven

Validation:
- Proven Guard denial

*Sources: ok-lab-a651bf3, ok241-plan*

### Check lifecycle status (lifecycle-status)

Phase: workload · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make lifecycle-status`; ok-cli: `ok status --cluster <name>`

Prerequisites:
- Workload workspace

Outcome:
- Read-only overview of the lifecycle

Invariants:
- Changes nothing

Validation:
- Expected step completed

*Sources: ok-lab-a651bf3, ok241-plan*

### Scale-out (scale-out)

Phase: day2 · Role: Operator + Administrator · Maturity: Experimental

Commands: make-oklab: `make scale-out`; ok-cli: `not part of the beginner CLI path` (no verified mapping)

Prerequisites:
- Addition authorized by the administrator

Outcome:
- One additional worker per run

Invariants:
- Difference against the sealed baseline
- On failure the previous authorized state is preserved
- After a scale-out, further operations stop deliberately (GA blocker S-1)

Validation:
- New baseline only after a verified scale-out

*Sources: ga-blocker-s1, ok-lab-a651bf3, ok241-plan, po-2026-12-10*

### Workload upgrade (upgrade)

Phase: day2 · Role: Operator · Maturity: Experimental

Commands: make-oklab: `make upgrade`; ok-cli: `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z (after ok upgrade check)`

Prerequisites:
- Target version in day0.yaml

Outcome:
- For standalone management workspaces currently: STOP without change (GA blocker B-1)

Invariants:
- Fail closed until the blocker is resolved
- Check and status commands remain available read-only

Validation:
- “nothing was changed” in the STOP message

*Sources: ga-blocker-b1, ok-lab-a651bf3, ok241-plan*

### Reset (reset)

Phase: day2 · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make reset`; ok-cli: `not part of the beginner CLI path` (no verified mapping)

Prerequisites:
- Workload workspace

Outcome:
- Native reset, hard clean, clean-host verification

Invariants:
- Resumable after interruption

Validation:
- Hosts verified as clean

*Sources: ok-lab-a651bf3, ok241-plan*

### Tear down workload (destroy)

Phase: day2 · Role: Operator · Maturity: Implemented

Commands: make-oklab: `make destroy`; ok-cli: `ok down --cluster <name>`

Prerequisites:
- Run in the target workload workspace
- Typed confirmation; each step asks again
- Backup receipt or a deliberate decision to proceed without backup
- For a commissioned workload: original provision complete, lifecycle slot idle, every sibling workload registered, protected and stable

Outcome:
- Guard registration and protection withdrawn, native reset, hosts hard-cleaned and verified clean
- Enrollments retired, recorded reservations released
- Hosts and infrastructure stay; cleaned hosts can serve a new workload

Invariants:
- Management cluster, sibling workloads, namespace and its receipts and infrastructure remain untouched
- Reservations are released only after the Cluster and its enrollments are gone
- One management-wide lifecycle claim covers the whole run; sibling workloads must stay unchanged
- Interrupted: claim and checkpoints are kept; before the Cluster delete make recover restores the target, make destroy continues the same claim. There is no universal rollback

Validation:
- DESTROYED: <lab>
- Workload no longer registered with Guard; recorded reservations released

*Sources: ok-lab-a651bf3, ok241-plan, po-2026-12-12-content-review*

### Scale-in (scale-in)

Phase: day2 · Role: Operator · Maturity: Planned

Commands: make-oklab: `make scale-in (stops: post-GA)`; ok-cli: `not defined yet` (no verified mapping)

Outcome:
- STOP without side effects: not in this release

Invariants:
- No change

*Sources: ok-lab-a651bf3, ok241-plan*

## Maturity register

| Area | Capability | Maturity | Note |
| --- | --- | --- | --- |
| CLI | ok up for Talos/KubeVirt Same-Plane | Experimental | v1.0.1 internal technical preview (macOS ARM64, Linux AMD64); official release after all acceptance gates pass |
| BYOH | Lifecycle via OKLab (Make) | Implemented | Operator UX Contract; interface reference ok-lab a651bf3; GA qualification in progress |
| BYOH | Standalone management bootstrap | Implemented | Dedicated management host |
| BYOH | Reserve, enrol, provision, Guard, protect | Implemented | Runs inside ok up (OK CLI v1.2.0); live-qualified per the release notes for three control planes and one worker |
| BYOH | Provider-neutral host preparation | Implemented | IG-13; live qualification pending |
| BYOH | Scale-out | Experimental | After a scale-out, further operations stop deliberately (GA blocker S-1, fix planned) |
| BYOH | Workload upgrade | Implemented | Protected direct in-place upgrade with ok upgrade (v1.2.0), live-qualified per the release notes for three control planes and one worker; workloads without direct API verification still stop (GA blocker B-1) |
| BYOH | Scale-in | Planned | Post-GA |
| BYOH | Management cluster teardown and reinstall | Implemented | Teardown (make destroy in the management workspace) and reinstall implemented with tests; not qualified; formal IG-14 closure not confirmed |
| BYOH | Several workloads on one management cluster | Experimental | Several workloads on one management cluster; multi-cluster lifecycle as a whole remains experimental |
| BYOH | Coordinated workload destroy | Implemented | One lifecycle claim; sibling workloads verified unchanged; implemented with tests, not qualified |
| BYOH | HA topology 3+2 | Planned | Blocked in the first run |
| BYOH | ARM64 hosts | Planned | AMD64 is the supported host architecture; ARM64 is not qualified for the full lifecycle; the incompatible component is still to be identified |
| CLI | ok init / ok up / ok status / ok kubeconfig / ok recover / ok upgrade / ok down for BYOH | Implemented | Published in OK CLI v1.2.0 and mapped in the ok-cli adapter; not yet recorded as qualified in this trainer |
| CLI | Universal Installer (signed OCI release) | Implemented | Shipped with OK CLI v1.2.0; trust root with a release key; ok init verifies the signed runtime by digest |
| Operations | Audit with off-host collector | Implemented | Mandatory for GA |
| Operations | Clean-state acceptance incl. infrastructure | Planned | Mandatory acceptance criterion; goal is a supported teardown without ad-hoc changes |
| Console | Standard Helm installation with bundled PostgreSQL and generated certificates | Implemented | OpenKubes Console 0.1.1: no values required; needs a default StorageClass |
| Console | First Super Admin with a one-time setup code; optional TOTP | Implemented | Console 0.1.1: setup code via kubectl exec, valid once for 15 minutes; TOTP off by default, enabled in Settings → Security |
| Console | Automatic Local Cluster discovery (bundled observer) | Implemented | Console 0.1.1: observer enabled by default; this cluster appears as local |
| Console | Live Kubernetes resources and Resource Explorer | Implemented | Console 0.1.1: Resource Explorer add-on enabled by default |

## Lab levels

- **A Browser** (Included in this version): Learning and simulation without infrastructure: lessons, flashcards, quizzes, scenarios, action catalogue.
- **B Local infrastructure** (Not included): VMs on your own machine. For the full BYOH lifecycle only on AMD64 machines (the supported host architecture); ARM64 is not qualified.
- **C Cloud or user-provided infrastructure** (Not included): Real hosts, e.g. at Scaleway or Hetzner. Only after qualification, bound to a qualified release.
- **D Hosted sandbox** (Deferred): Isolated, time-limited training environment per learner. Deferred; will start later with manually provisioned labs.

## Sources

- **ga-blocker-b1** – Workload upgrade limit in the reviewed Make interface (B-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ga-blocker-s1** – Scale-out follow-up limit in the reviewed Make interface (S-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **local-path-provisioner-v0.0.32** – Rancher Local Path Provisioner v0.0.32 (https://raw.githubusercontent.com/rancher/local-path-provisioner/v0.0.32/deploy/local-path-storage.yaml, 2026-12-26)
- **ok-cli-v1.2.0** – OpenKubes v1.2.0 (OK CLI release notes, BYOH quickstart and installation guide) (openkubes/ok-cluster tag v1.2.0 = commit 595c21d44c33ab36cc65107601cd12471ef3fae6: GitHub release notes, docs/byoh-quickstart.md, docs/byoh-installation.md, cmd/ok, 2026-12-20)
- **ok-console-v0.1.1** – OpenKubes Console 0.1.1 (Helm chart ok-console 0.1.1) (https://github.com/openkubes/ok-console/tree/console-v0.1.1/deploy/helm/openkubes-console, 2026-12-26)
- **ok-homebrew-tap-ok-1.2.0** – OpenKubes Homebrew tap: formula ok 1.2.0 (openkubes/homebrew-tap@57d85b3198f9ff6f0be6a9be19c9e9b08db3883d (Formula/ok.rb, README.md), 2026-12-20)
- **ok-lab-a651bf3** – OKLab at the reviewed interface commit (Makefile, lib/day0.py, lib/management_teardown.py, docs/day0-deployment.md, tests) (openkubes/ok-lab@a651bf345744df148cfb7f6dc88de6dc4e3e4f59 (tree 7941a257312b4ce4e4f0d39e4a653a4523012907), 2026-12-12)
- **ok241-plan** – OKLab operator contract for the reviewed Make interface (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md, 2026-12-12)
- **ok241-ux-contract** – OKLab operator roles and Day-0 workspace commands (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#commands, 2026-12-12)
- **ok241-wp1** – Management and workload workspaces (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#workspaces, 2026-12-12)
- **ok241-wp2** – Standalone management bootstrap and Guard checkpoints (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#fresh-management-on-a-dedicated-host, 2026-12-12)
- **ok241-wp3** – Existing BYOH host preparation and SSH identity verification (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#prepare-existing-byoh-hosts, 2026-12-12)
- **ok241-wp4** – Development installer pins and supply-chain limits (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#supply-chain-limits-of-the-development-installer, 2026-12-12)
- **ok241-wp5** – Workspace input files and tool pins (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#workspace-inputs-files-only, 2026-12-12)
- **po-2026-11-release** – Release planning for the OK CLI v1.0.x series (https://github.com/openkubes/ok-cluster/releases/tag/v1.0.1, 2026-11-30)
- **po-2026-12-10** – Operator roles, scale-out baseline and host preparation (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#commands, 2026-12-10)
- **po-2026-12-11** – Infrastructure placements and the signed Installer interface (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#run-a-signed-installer-release, 2026-12-11)
- **po-2026-12-12-content-review** – Curriculum 0.2.1 content review findings F-01 to F-06 (https://github.com/openkubes/ok-academy/pull/4, 2026-12-12)
- **po-academy-2026-12-12** – OpenKubes Academy curriculum migration and public preview (https://github.com/openkubes/ok-academy/blob/3b089e94c97787d2bf4a9c3e1334ac4b1a5c6eae/docs/releases/2026-12-12-public-preview.md, 2026-12-12)
- **scaleway-ops-gap** – Infrastructure inventory handoff and operator prerequisites (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#prerequisites, 2026-12-12)
