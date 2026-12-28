# OpenKubes Academy – Operator Curriculum (en)

Curriculum 0.3.6 · As of 2026-12-28 · bundle format 1 · Content CC BY 4.0

> Machine-readable source: academy.en.json. This file is a reading copy for AI tutors and people. Use commands only from the “Actions” section; the ok CLI has no command mappings yet.

## Maturity levels

- **Qualified** – Independently accepted for a specific release. Only qualified capabilities get practical labs.
- **Implemented** – Code exists and is tested, but has not yet been independently qualified for a release.
- **Experimental** – Proof of concept or technical preview. Behaviour and usage may still change.
- **Planned** – Direction decided or intended, but not built yet. The trainer describes only the goal here, not how to operate it.

Practical labs are bound only to OpenKubes releases this trainer records as qualified. OpenKubes BYOH v1.2.4 is qualified for its documented HA Quickstart lifecycle, which chapters 2–9 follow on your own hosts. Recovery, zero-downtime upgrades and other platforms or topologies are outside that scope. The trainer hosts no live labs.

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

> **Maturity: Qualified:** “One Command” is the direction. For BYOH, OpenKubes CLI v1.2.4 (`ok init` → `ok up`) is released and production-ready within the qualified HA Quickstart scope. Capabilities outside that scope keep their own maturity level.

*Sources: po-2026-12-11*

### 0.2 Two infrastructure models

OpenKubes currently knows two ways to provide clusters. Both are meant to run through the same CLI in future, but they differ fundamentally in where the hosts come from.

#### Talos/KubeVirt Same-Plane

Clusters are created as virtual machines (KubeVirt) running the Talos operating system on an existing platform. Operation: `ok up` or `ok up -f cluster.yaml`. The management cluster is always selected explicitly, never taken from the currently active kube context.

> **Maturity: Qualified:** CLI v1.0.1 is the first Community Release for macOS ARM64, macOS AMD64 and Linux AMD64. Its acceptance covers one complete Same-Plane lifecycle on an already prepared management cluster. The multi-cluster lifecycle is not qualified, v1.0.1 is not production-certified, and its artifacts are not signed, notarized or attested.

#### Bring Your Own Host (BYOH)

The team brings existing Ubuntu hosts. A management cluster enrols these hosts and builds workload clusters from them. OpenKubes does not create the hosts itself – that is a separate step outside OpenKubes.

> **Maturity: Qualified:** BYOH is implemented in OKLab, which serves as the engine. With OpenKubes BYOH v1.2.4 you operate it with `ok init` → `ok up`. The v1.2.4 HA Quickstart is qualified for its documented lifecycle scope: five Ubuntu 24.04 hosts (management, three control planes, one worker). Chapters 2–9 show it step by step.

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
Operator workstation (Make (OKLab interface), ok CLI v1.2.4, Workspaces)
  ── SSH, pinned ──► Management host: Management cluster (kind) = Cluster API, BYOH provider, Guard, API audit
                    └─► Audit collector (outside the management host)
  ── Lifecycle ──► Workload cluster: Host 1: control plane, Host 2: worker (Ubuntu · AMD64, BYOH agent)
```
*Minimal 1+1 topology. Workstation, management and host architecture are separate questions; AMD64 is the supported BYOH host architecture; ARM64 hosts are not qualified.*

- **Operator workstation:** the machine the operator works on. The released `ok` CLI v1.2.4 runs from here; its `ok init` → `ok up` workflow is qualified within the documented HA Quickstart scope. The OKLab Make interface is the engine's historical interface reference, documented separately and not qualified.
- **Management host:** a dedicated host that runs the management cluster.
- **Management cluster:** controls the lifecycle of the workload clusters.
- **Workload hosts:** the Ubuntu hosts you bring, which become the control plane and workers of a workload cluster.
- **Workload cluster:** the Kubernetes cluster your applications will run on.

Important: these building blocks can have different processor architectures. The CLI runs, for example, on an ARM64 Mac, while AMD64 is the supported BYOH host architecture and ARM64 hosts are not qualified. Workstation, management and host architecture are three separate questions.

*Sources: ok241-plan, scaleway-ops-gap*

### 1.2 The management cluster

In the BYOH model, the management cluster is **inherently** responsible for the lifecycle of the workload clusters. It is built standalone on a dedicated management host, independent of any workload.

Bootstrapping the management cluster includes, among other things:

- The management host's key is pinned from the configuration.
- The host is prepared (container runtime, system settings).
- Required artifacts are acquired and verified.
- A kind cluster with Cluster API and the BYOH provider is created.
- Guard is installed with an empty registry.
- Kubernetes API audit is set up; logs stay on the audited hosts by default, and an external collector is optional.

> **Maturity: Implemented:** Tearing down an exclusively owned, empty management cluster with `ok down --cluster management` is part of the qualified v1.2.4 Quickstart. Rebuilding a fresh management cluster afterwards (OKLab: `make destroy` in the management workspace, then `make bootstrap`, with a new identity) is implemented but not qualified.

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

> **Maturity: Implemented:** With OK CLI v1.2.4, the workspaces are created for you and kept per installation context: `ok init` prepares the management workspace (Step 4), and `ok up` prepares the workload workspace (Step 5). The underlying OKLab interface is `make init WORKSPACE=…`, or with `MANAGEMENT=…` for a workload.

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

> **Maturity: Qualified:** Universal Installer: OpenKubes BYOH v1.2.4 ships the CLI with its signed runtime. `ok installer verify` checks the runtime by digest against the CLI's trust root, and `ok init` uses exactly that runtime. Qualified within the v1.2.4 HA Quickstart scope. Apple notarization is pending.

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

> **Maturity: Qualified:** Provider-neutral host preparation (OKLab, IG-13) is qualified in the BYOH v1.2.4 HA Quickstart (`make discover`, `make ready`) on five Ubuntu 24.04 hosts.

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

> **Maturity: Experimental:** Some Day-2 capabilities are still blocked: a workload stops deliberately after a scale-out (GA blocker S-1), workload upgrade stops for workloads whose host tooling lacks direct API verification (GA blocker B-1; the protected `ok upgrade` of v1.2.4 covers the others), and scale-in comes after GA.

*Sources: ok241-plan, ga-blocker-s1, ga-blocker-b1*

## Chapter 2: Step 1 · Install the ok CLI (placeholder)

**Learning objectives:**

- Prepare the Admin Node tools
- Download the package and verify its checksum
- Install the CLI and the signed runtime

### 2.1 Step 1: Install the ok CLI

This Quickstart builds a highly available Kubernetes cluster on your own hosts with the released OpenKubes BYOH v1.2.4. Go through the steps in order and use Next at the end of each step. You type every command on your **Admin Node**, the computer you operate from. You never log in to the hosts by hand, except to read their SSH fingerprints in Step 3.

#### The whole path at a glance

- Step 1: one command installs everything (this page).
- Step 2: go to the workspace and copy `hosts.yaml.tpl` to `hosts.yaml`.
- Step 3: enter the IP addresses of your servers, then run `make quickstart`.
- Step 4: `ok init` saves your installation.
- Step 5: `ok up` builds the cluster.
- Step 6: `ok kubeconfig` and `kubectl get nodes`.

#### What you need

- An Admin Node: Linux amd64, Linux arm64 or an Apple Silicon Mac, with a normal user account (not root) and a network route to your hosts.
- Five Ubuntu 24.04 amd64 hosts: one management host, three control planes and one worker. Step 3 lists everything they need.
- One private IPv4 address for the Kubernetes API frontend in front of the three control planes. Step 3 explains it.

#### Install the Admin Node tools

Ubuntu or Debian Admin Node:

```sh
sudo apt-get update
sudo apt-get install -y git make python3 ruby openssh-client jq curl tar iproute2
```

kubectl, the Kubernetes client, installed for your user only:

```sh
arch=$(dpkg --print-architecture)
mkdir -p ~/.local/bin
curl -fLo /tmp/kubectl "https://dl.k8s.io/release/v1.36.6/bin/linux/$arch/kubectl"
curl -fLo /tmp/kubectl.sha256 "https://dl.k8s.io/release/v1.36.6/bin/linux/$arch/kubectl.sha256"
echo "$(cat /tmp/kubectl.sha256)  /tmp/kubectl" | sha256sum -c - && install -m 0755 /tmp/kubectl ~/.local/bin/kubectl
```

On a Mac, run `xcode-select --install` for Git, Make and Python 3, then `brew install jq kubectl`. macOS already includes Ruby, OpenSSH, curl and tar.

#### Install OpenKubes

One command installs the ok CLI, the signed BYOH runtime and your workspace `~/openkubes/byoh-v1.2.4` with the `Makefile`, the host tools and the `hosts.yaml` template. Run it as your normal user, not with sudo.

```sh
curl -fsSL https://get.openkubes.ai/ok-cli | sh
export PATH="$HOME/.local/bin:$PATH"
ok version
```

Require `ok version` to print `v1.2.4 1f38b2da92275930a4aea453ae4cfb96a0e95d36`. The installer ends with `OpenKubes BYOH v1.2.4 is ready.` and prints the next commands.

The installer downloads the official v1.2.4 package, checks its SHA-256 against a value pinned in the installer, and then runs the package's own installers: they verify every file, install the CLI under `~/.local` and verify the signed runtime. To read the installer before running it:

```sh
curl -fsSLo ok-cli.sh https://get.openkubes.ai/ok-cli
less ok-cli.sh
sh ok-cli.sh
```

> **Remember:** Prefer every step by hand? The page `byoh-v1.2.4.html` of this trainer shows the manual package download and verification of the qualified Quickstart. Homebrew (`brew install openkubes/tap/ok`) installs the CLI alone; the Quickstart also needs the runtime and the workspace from the installer. On a Mac, Apple notarization is still pending: keep Gatekeeper enabled.

> **Maturity: Qualified:** OpenKubes BYOH v1.2.4 HA Quickstart, for its documented lifecycle: download and verification, configuration, make ready, ok init, ok up, kubeconfig, protected upgrade and teardown. Scope: Linux amd64/arm64 or Apple Silicon operator computers, five Ubuntu 24.04 hosts and an external TCP 6443 frontend. Recovery, continuous API availability during upgrades and other platforms or topologies are outside the qualified scope.

*Sources: ok-byoh-v1.2.4*

## Chapter 3: Step 2 · Workspace (placeholder)

**Learning objectives:**

- Start every session in the workspace
- Know where every configuration file comes from
- Tell an installation context from a cluster

### 3.1 Step 2: Prepare your workspace

Your workspace is the folder the installer created in Step 1: `~/openkubes/byoh-v1.2.4`. Every command from here on runs in it, and everything you configure or generate stays in it.

#### Start here, in every new terminal

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
ok version
```

`cluster` is the name of your cluster. It must match the `cluster:` line in `hosts.yaml`; keep `first-byoh`. `out` is the folder where Step 3 writes the generated files. Each later step starts with this block, so you can stop and continue another day.

#### What is in the workspace

```sh
ls
```

- `hosts.yaml.tpl`: the template for your host list. You copy it to `hosts.yaml` and edit only that copy.
- `Makefile`, `quickstart.py`, `prepare_host.py`: the host checks you run in Step 3 with `make quickstart`.
- `out/first-byoh/`: created in Step 3. It holds `hosts.yaml` and `installation.json`, generated from your verified hosts. Never edit these two files.
- `upgrade-check.yaml`: an optional test workload for Step 7.
- `install.sh`, `cli/`, `runtime/`, `release.digest`, `SHA256SUMS`: what Step 1 installed and verified.
- `TRAINER.md` and `README.md`: the same Quickstart, shipped with the package.

#### Create your host file

```sh
test -f hosts.yaml || cp hosts.yaml.tpl hosts.yaml
chmod 600 hosts.yaml
ls -l hosts.yaml
```

`hosts.yaml` must be readable only by you. You fill it in during Step 3.

#### Context and cluster are two different things

In Step 4, `ok init` saves an **installation context** named `first-byoh` in your user configuration on the Admin Node: the reviewed inputs, the pinned runtime and a management workspace. At that point no Kubernetes cluster exists yet and nothing has changed on your hosts. Only `ok up` in Step 5 builds the clusters. `ok context` lists your contexts; `ok context paths` shows where one keeps its inputs, logs and evidence.

*Sources: ok-byoh-v1.2.4*

## Chapter 4: Step 3 · Hosts, SSH access and prerequisites (placeholder)

**Learning objectives:**

- Enter host and API addresses in hosts.yaml
- Set up SSH access and verify host identities
- Prepare the hosts and generate the installation files

### 4.1 Step 3: Hosts, SSH access and prerequisites

OpenKubes does not create machines. In this step you enter the IP addresses of your five servers, give the Admin Node SSH access, and let `make quickstart` check and prepare everything. At the end, two generated files exist; nothing has been installed yet.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Enter your IP addresses

`hosts.yaml` starts as a copy of this template:

```sh
# Copy to hosts.yaml. Replace these examples with your own addresses and keep host-local audit by default.
format: ok-byoh-quickstart/v1
cluster: first-byoh
ssh_user: ubuntu
management:
  guest_ip: 10.40.0.10
  # ssh_endpoint: management-vpn.example.test
api_ip: 10.40.0.30
control_plane:
  - guest_ip: 10.40.0.11
  - guest_ip: 10.40.0.12
  - guest_ip: 10.40.0.13
worker:
  guest_ip: 10.40.0.14
```

Change only the IP addresses: the management host, `api_ip` (the API frontend, explained below), the three control planes and the worker. Keep everything else. Change `ssh_user` only if your servers use a login other than `ubuntu`.

```sh
nano hosts.yaml
```

- Use the private IPv4 address of each server.
- `api_ip` must not be the address of any server.
- Leave the `ssh_endpoint` line commented out; separate SSH addresses are outside the qualified scope.

#### What your hosts need

- Five hosts with Ubuntu 24.04 amd64: one management host, three control planes, one worker.
- One private IPv4 address per host, assigned to exactly one network interface. Not inside `10.244.0.0/16` or `10.96.0.0/12`; Kubernetes uses those ranges itself.
- The same Linux account on every host (`ubuntu` by default) that accepts your Admin Node's SSH key and may run `sudo` without a password.
- Time synchronization active, no pending reboot, and every host able to reach the others' private addresses.
- Internet access for packages and container images.
- TCP port 6443 reachable from the Admin Node and from all hosts, on the management host's address and on the API frontend address.

#### The API frontend

The three control planes share one Kubernetes API address, `api_ip`. You provide it: a TCP load balancer on a separate private IPv4 address that forwards port 6443 to port 6443 of the three control-plane addresses. A cloud load balancer or a small HAProxy machine works. It must exist before Step 5; until the control planes are running, its backends show as down, which is expected.

#### Give the Admin Node SSH access

Whenever SSH shows a host's fingerprint for the first time, compare it before you type `yes`: on the host's console (from your provider, not over the network), run `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`. Both must show the same `SHA256:…` value. If they differ, type `no` and investigate.

Create an SSH key if you do not have one yet, then authorize it for `ssh_user` on all five hosts. Most cloud providers let you add the public key when you create the machine. Otherwise, copy it once per host, with your host's address in place of the example:

```sh
test -f ~/.ssh/id_ed25519.pub || ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519
cat ~/.ssh/id_ed25519.pub
ssh-copy-id -i ~/.ssh/id_ed25519.pub ubuntu@10.40.0.10
```

#### Check and prepare the hosts

```sh
make quickstart
```

`make quickstart` runs `make discover` and then `make ready`:

- `make discover` connects to every server and shows its fingerprint. For a server you have not contacted yet, SSH asks about it; check it as described above. All five servers must appear as `ubuntu 24.04 amd64` without `FAIL`.
- `make ready` may ask two questions. `Type prepare first-byoh to approve these entries` lists exactly which servers get your key for direct root access, which the installation needs; type it only if the list is what you expect. `Type without-backup to accept this policy` means a later teardown that you approve may delete Kubernetes data without making a backup first; type it only if you accept that.

Then it checks root SSH, time synchronization, pending reboots and routes between the servers. If a check fails, it prints `FAIL` with the reason and changes nothing more; fix the cause and run `make quickstart` again. You can also run `make discover` and `make ready` one at a time. Success ends with `Wrote out/first-byoh/installation.json and hosts.yaml` and the `ok init` command for Step 4.

```sh
ls -l "$out"
```

*Sources: ok-byoh-v1.2.4*

## Chapter 5: Steps 4–5 · ok init and ok up (placeholder)

**Learning objectives:**

- Create the installation context with ok init
- Know what exists after ok init: a context, no cluster
- Review and approve the ok up plan
- Check the result with ok status

### 5.1 Step 4: Create the installation context with ok init

`ok init` reads the two files generated in Step 3, verifies the signed runtime and saves everything as the installation context `first-byoh` on your Admin Node. It does not touch your hosts.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Do it

```sh
ok init --context "$cluster" --inventory "$out/hosts.yaml" --file "$out/installation.json"
ok context
```

Require `Installation configured for first-byoh. Run ok up to install Kubernetes.` `ok context` must show `first-byoh` as the active context.

#### What exists now

- An installation context: your reviewed inputs, the runtime it is bound to, and the management workspace on the Admin Node.
- No Kubernetes cluster. The management host and the four cluster hosts are unchanged. `kubectl` has nothing to connect to yet.

Running `ok init` again with the same files is safe: it confirms the saved context. If you change `hosts.yaml` later, use a new context name instead.

> **Remember:** A saved context keeps its runtime binding. Upgrading the CLI later does not move an existing context to another runtime.

*Sources: ok-byoh-v1.2.4*

### 5.2 Step 5: Build the cluster with ok up

`ok up` turns the context into running clusters: first the management cluster on the management host, then your highly available workload cluster on the three control planes and the worker. It shows the complete plan once and needs one approval.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Do it

```sh
ok context
ok up
```

`ok context` must show `first-byoh`. `ok up` then prints the installation plan: runtime, management host, API address and the hosts it will change. Check that these are your hosts, then type `ok` to approve. The plan covers everything up to the protected workload; if the plan changes while it runs, `ok up` stops instead of continuing.

It takes a while. Keep the terminal open until it ends. If it stops with a `STOP` message, nothing unsafe was done; read the message and see the recovery chapter at the end of the course.

#### Check the result

```sh
ok status --cluster "$cluster"
ok status --cluster management
```

Require both to report a healthy installation, with your workload cluster under Guard protection. Running `ok up` again later only verifies the finished installation.

> **Remember:** Add `--verbose` for more detail or `--json` for machine-readable events.

*Sources: ok-byoh-v1.2.4*

## Chapter 6: Step 6 · Verify and access the cluster (placeholder)

**Learning objectives:**

- Export a kubeconfig
- Check API health and nodes
- Keep the access credentials private

### 6.1 Step 6: Verify and access the cluster

Export a kubeconfig for your workload cluster and prove that it works.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Do it

```sh
ok kubeconfig --cluster "$cluster" --output "$out/workload.kubeconfig"
export KUBECONFIG="$PWD/$out/workload.kubeconfig"
kubectl get --raw=/readyz
kubectl get nodes -o wide
```

Require `ok` from `/readyz` and four `Ready` nodes at v1.36.6: three control planes and one worker, with the internal IPs from your `hosts.yaml`. `ok status --cluster "$cluster"` must show Guard protection.

The kubeconfig grants administrator access: keep it private. `ok kubeconfig` never overwrites a file; to export again, choose a new file name. In a new terminal, run the start block and the `export KUBECONFIG=…` line again.

*Sources: ok-byoh-v1.2.4*

## Chapter 7: Step 7 · Upgrade (placeholder)

**Learning objectives:**

- Prepare a protected upgrade
- Run ok upgrade run and verify the result
- Know the limits of the qualified upgrade

### 7.1 Step 7: Protected Kubernetes upgrade

`ok upgrade run` performs a protected in-place Kubernetes upgrade from v1.36.6 to v1.36.7. It checks readiness, upgrades host by host, verifies the result and closes its temporary permissions in one approved run.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
export KUBECONFIG="$PWD/$out/workload.kubeconfig"
```

#### Optional: persistence check

Create a test namespace with a small workload from `upgrade-check.yaml` and record a marker before the upgrade.

```sh
ns=ok-upgrade-check
kubectl create namespace "$ns"
kubectl apply -f upgrade-check.yaml
kubectl -n "$ns" rollout status deployment/upgrade-check --timeout=120s
kubectl -n "$ns" exec deployment/upgrade-check -- sh -ec 'set -C; cat /proc/sys/kernel/random/uuid > /data/marker; sync'
kubectl -n "$ns" exec deployment/upgrade-check -- sha256sum /data/marker > pre-upgrade.sha256
```

#### Do it

Confirm backups, healthy quorum, disruption budgets and a maintenance window. Review the protected plan.

```sh
ok upgrade run --cluster "$cluster" --kubernetes-version v1.36.7
ok status --cluster "$cluster"
kubectl get --raw=/readyz
kubectl get nodes -o wide
```

Require four `Ready` nodes at v1.36.7, verified protection, closed grants and intact application data. If you created the test workload, require `/data/marker: OK`:

```sh
kubectl -n "$ns" exec -i deployment/upgrade-check -- sha256sum -c - < pre-upgrade.sha256
```

> **Remember:** A single worker can mean application downtime during the upgrade. Continuous API availability is not qualified.

*Sources: ok-byoh-v1.2.4*

## Chapter 8: Step 8 · Teardown (placeholder)

**Learning objectives:**

- Tear down the workload cluster
- Remove an empty management cluster only on purpose
- Know what a teardown deletes

### 8.1 Step 8: Teardown only when intended

**Warning:** teardown deletes workload data, including local volumes. Verify backups and scope first.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Do it

```sh
ok context
ok down --cluster "$cluster"
```

#### Management cluster

Only after verified cleanup and a separate approval to remove an exclusively owned, empty management cluster:

```sh
ok status --cluster management
ok down --cluster management
```

*Sources: ok-byoh-v1.2.4*

## Chapter 9: Recovery (outside the qualified scope) (placeholder)

**Learning objectives:**

- Read STOP messages and respond correctly
- Continue an interrupted operation
- Know that recovery is not qualified

### 9.1 Recovery: when something stops

OpenKubes stops when it cannot prove that a step is safe. A STOP is not a crash.

#### Start here

```sh
cd ~/openkubes/byoh-v1.2.4
export PATH="$HOME/.local/bin:$PATH"
cluster=first-byoh
out="./out/$cluster"
```

#### Do it

- Stop and keep the private log. Do not delete workspace files.
- Read the message and fix the cause.
- `ok status --cluster "$cluster"`
- For an interrupted lifecycle operation: `ok recover --cluster "$cluster"`

> **Maturity: Implemented:** This lesson is outside the qualified HA Quickstart scope. `ok recover` is part of the v1.2.4 CLI but was not qualified. Guarded cleanup can resume a verified interrupted teardown after authorization. There is no general rollback.

*Sources: ok-byoh-v1.2.4*

## Chapter 10: OpenKubes Console (optional, local) (placeholder)

**Learning objectives:**

- Install the OpenKubes Console v1.2.5 locally with one command
- Open the Console and create the first Super Admin
- Install the Console with standard Helm and remove it again

### 10.1 Optional: Try the OpenKubes Console locally

The OpenKubes Console is the web interface for OpenKubes. This optional page installs the released **OpenKubes Console v1.2.5** on your own computer in a local kind cluster, so you can look at it without servers. It is separate from the BYOH Quickstart: it does not need your hosts and does not change your BYOH cluster.

#### What you need

- A Mac or Linux computer with a normal user account and about 4 GB of free memory.
- Docker (Docker Desktop on a Mac, Docker Engine on Linux), running.
- `kind`, `helm` and `kubectl`. With Homebrew on a Mac or Linux:

```sh
brew install kind helm kubectl
```

#### Install the Console with one command

```sh
curl -fsSL https://get.openkubes.ai/ok-console | sh
```

The script creates the kind cluster `ok-console` with its own kubeconfig `~/.kube/ok-console` (your other clusters and your current kubectl context stay untouched) and installs the official, signed Helm chart (the same chart as in "Install with Helm" below).

If anything is missing, the script stops with a message that says what to do. Your shell stays open.

Prefer to read the script first? Download it, read it, then run it:

```sh
curl -fsSLo ok-console.sh https://get.openkubes.ai/ok-console
less ok-console.sh
sh ok-console.sh
```

#### Open the Console

Keep this running in its own terminal:

```sh
kubectl --kubeconfig ~/.kube/ok-console -n openkubes port-forward svc/ok-console-console 8443:8787
```

Open https://localhost:8443 and accept the one-time browser warning for the chart-generated certificate.

#### Create the first Super Admin

Get a single-use setup code (valid for 15 minutes):

```sh
kubectl --kubeconfig ~/.kube/ok-console -n openkubes exec deploy/ok-console-console -- /nodejs/bin/node bff/cli/setupCode.mjs
```

Enter the code in the Console with the username and password you choose (password: at least 15 characters). Then sign in and follow the Console's prompts.

#### Remove the local Console

```sh
kind delete cluster --name ok-console
```

This deletes the local Console, including its data.

#### Install with Helm on an existing cluster

Already have a Kubernetes cluster with a default StorageClass? Install the Console there with a standard Helm install. It uses your current kubectl context:

```sh
helm install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 1.2.5 --namespace openkubes --create-namespace --wait --timeout 10m
```

Then open the Console and create the first Super Admin as above, with the same commands without `--kubeconfig ~/.kube/ok-console`. Remove it again with `helm uninstall ok-console --namespace openkubes`. The database volume and the generated Secrets are kept on purpose, so a later install keeps the data. To delete the data too, then run `kubectl delete namespace openkubes`, but only if nothing else runs in that namespace.

> **Maturity: Implemented:** OpenKubes Console v1.2.5 is a signed release. The one-line installer, which runs the standard Helm install of the official chart, was tested on fresh kind clusters. The local kind setup is for trying the Console. It is not part of the qualified BYOH HA Quickstart.

*Sources: ok-console-v1.2.5*

## Flashcards

- **c01** (ch. 0) What is the OpenKubes product vision? → Any Infrastructure. One Command. Sovereign Kubernetes. Protected by Design.
- **c02** (ch. 0) Which two infrastructure models does OpenKubes currently know? → Bring Your Own Host (BYOH) and Talos/KubeVirt Same-Plane.
- **c03** (ch. 0) Who creates the hosts in BYOH? → Not OpenKubes. The hosts already exist or are created in a separate infrastructure step.
- **c04** (ch. 0) How is the BYOH lifecycle operated today? → Through the ok CLI v1.2.4 (ok init → ok up), with OKLab as its engine. The OKLab Make interface remains available underneath.
- **c05** (ch. 0) Which two steps are reserved for the administrator? → commission (create the reservation authority) and authorize (seal the workload binding).
- **c06** (ch. 0) The four maturity levels in the trainer? → Qualified, Implemented, Experimental, Planned.
- **c07** (ch. 0) What are practical labs bound to? → Only to qualified OpenKubes releases.
- **c08** (ch. 0) What does “fail closed” mean? → A failed preflight stops before anything changes (STOP). An interrupted operation keeps its checkpoint and continues or reconciles only through the recorded phase; there is no universal rollback.
- **c09** (ch. 0) Is a STOP message that prevents an unsafe change an error? → No. It is a correct outcome for the operator.
- **c10** (ch. 0) What does “Simple outside. Secure inside.” mean? → Simple operation on the outside; internal details such as gateway or direct connectivity are not operator concepts.
- **c11** (ch. 0) How is the management cluster selected with ok up? → Always explicitly, never from the currently active kube context.
- **c12** (ch. 1) What is the management cluster responsible for in the BYOH model? → The lifecycle of the workload clusters.
- **c13** (ch. 1) What does the management cluster run on? → As a kind cluster on a dedicated management host.
- **c14** (ch. 1) Which components does the management bootstrap set up? → Cluster API with the BYOH provider, Guard with an empty registry, Kubernetes API audit (host-local by default; external collector optional).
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
- **c31** (ch. 1) What is the status of the Universal Installer? → Qualified within the OpenKubes BYOH v1.2.4 HA Quickstart scope: ok installer verify checks the signed runtime by digest against the CLI's trust root. Apple notarization pending.
- **c32** (ch. 1) What does infrastructure decoupling mean? → Infrastructure and the Kubernetes lifecycle are separate; BYOH assumes existing hosts.
- **c33** (ch. 1) What belongs to a complete decommissioning? → Kubernetes decommissioned with evidence (workload destroy, then management destroy if needed). Removing the infrastructure is a separate step by its owner – or the cleaned hosts are reused.
- **c34** (ch. 1) Order of the workload part? → init → bootstrap → reserve → enroll → provision → register-guard → protect → lifecycle-status.
- **c35** (ch. 1) What does make destroy do – and what not? → Depends on the workspace. Workload workspace: workload teardown and deregistration; management, siblings and infrastructure stay. Management workspace: management teardown, only when it is empty; the host stays.
- **c36** (ch. 1) Why are workstation and host architecture separate questions? → The CLI runs e.g. on ARM64 Macs, while AMD64 is the supported BYOH host architecture (ARM64 hosts are not qualified).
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

**q28** (ch. 0) OpenKubes BYOH v1.2.4 is qualified. Why does the trainer still offer no hosted live labs?

- (a) Because the qualification is not valid
- (b) Because you run the qualified Quickstart on your own hosts; hosted lab environments are deferred
- (c) Because Multipass does not run on Macs
- (d) Because the Quickstart needs no hosts

Answer: (b). The trainer follows product maturity. The qualified Quickstart runs on your own five hosts; hosted sandboxes (lab level D) are deferred.

**q29** (ch. 1) Which statement about the Universal Installer is true today?

- (a) It is only planned
- (b) It ships with OpenKubes BYOH v1.2.4, and ok installer verify checks the signed runtime by digest
- (c) It fully replaces OKLab
- (d) It needs no verification

Answer: (b). Qualified within the v1.2.4 HA Quickstart scope. Apple notarization is still pending.

**q30** (ch. 0) What does the qualification of OpenKubes BYOH v1.2.4 cover?

- (a) Every platform and topology, with zero-downtime upgrades
- (b) The documented HA Quickstart lifecycle, from download to teardown, on the stated hosts and platforms
- (c) Only the recovery lesson
- (d) Nothing yet; it is planned

Answer: (b). The qualification is limited to the documented lifecycle. Recovery, continuous API availability during upgrades and other platforms or topologies are outside it.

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

## Actions

- **OKLab (Make)** – Implemented, Interface reference: ok-lab commit a651bf3 (not a qualified release). Historical OKLab engine interface, documented separately and not qualified. Commands verified against ok-lab commit a651bf3.
- **ok CLI (BYOH)** – Qualified, v1.2.4. Released ok CLI v1.2.4, the qualified operational interface within the documented HA Quickstart scope. ok recover is outside that scope.

### Create management workspace (mgmt-init)

Phase: management · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make init WORKSPACE=~/openkubes/mgmt`; ok-cli: `ok init (one wizard; saves the installation context and prepares the management workspace)`

Prerequisites:
- Verified ok CLI and its signed runtime
- Prepared inventory and installation file

Outcome:
- Saved installation context with the reviewed inputs and its runtime binding

Invariants:
- Nothing is written if the workspace is not trusted
- Foreign files in the workspace are not overwritten

Validation:
- Re-running ok init reviews the saved answers or continues with the confirmed configuration

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Build management cluster (mgmt-bootstrap)

Phase: management · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make bootstrap`; ok-cli: `ok up (one reviewed plan for management and workload)`

Prerequisites:
- Installation context selected (ok context)
- Management host reachable, host key pinned from the reviewed inputs

Outcome:
- kind cluster with Cluster API and BYOH provider
- Guard with an empty registry
- Kubernetes API audit, retained on the audited hosts by default; an external collector is optional
- Completed management receipt

Invariants:
- No write to the host before a matching host key pin
- One reviewed plan and one approval cover management and workload; a material change stops the operation
- Guard objects are only resumed with the UID they were created with, never adopted

Validation:
- Status shows management identity, providers, Guard, registry and audit coverage

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp2, ok241-wp3, ok241-wp4, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Check management status (mgmt-status)

Phase: management · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make status`; ok-cli: `ok status`

Prerequisites:
- Management cluster built

Outcome:
- Read-only overview of identity, providers, Guard, registry and audit

Invariants:
- Changes nothing

Validation:
- No difference between receipt and live state

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Tear down management (mgmt-destroy)

Phase: management · Role: Operator (Management) · Maturity: Qualified

Commands: make-oklab: `make destroy`; ok-cli: `ok down --cluster management (only after every workload is gone)`

Prerequisites:
- Run in the standalone management workspace, with SSH access to the management host
- Every workload torn down first: no clusters, machines, enrollments, pending BYOH certificate requests or bootstrap credentials, Guard registrations, reservations or unrelated workloads on management (checked live)
- Lifecycle slot idle; live management identity matches the completed bootstrap
- Separate approval of the reviewed teardown plan for the exclusively owned, empty management cluster

Outcome:
- Owned Kind runtime, its anonymous volumes and the management API listener removed
- Evidence archived on the host and in the workspace (teardown/<UID>)
- A fresh management cluster can be built later (new UID, new commissioning, new workload workspaces)

Invariants:
- A fence blocks new lifecycle operations during teardown
- Host, networking, named volumes, images, system packages and SSH stay
- While a teardown is unresolved only teardown and status run; re-running the teardown reconciles the same checkpoint and never removes twice
- Changed inputs or sources lead to STOP
- Run by whoever has access to the management workspace and host: separating this from daily operation is an organizational rule, not a technical check

Validation:
- MANAGEMENT DESTROYED
- Original container, Kind cluster and API listener verified gone

*Sources: ok-lab-a651bf3, po-2026-12-12-content-review, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Create reservation authority (commission)

Phase: administrator · Role: Administrator · Maturity: Qualified

Commands: make-oklab: `make commission`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Management cluster ready
- Reservation authority built from the reviewed inventory within the ok up plan

Outcome:
- Immutable catalogue of hosts and endpoints

Invariants:
- Once only; never recreated
- Path must be inside the management workspace
- Administrator approval is part of the reviewed ok up plan, in which the operator acts in both roles

Validation:
- Digest matches the approved value

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Authorize workload (authorize)

Phase: administrator · Role: Administrator · Maturity: Qualified

Commands: make-oklab: `make authorize WORKLOAD=<workspace>`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Reservation authority created
- Workload workspace with inventory and intent

Outcome:
- Sealed administrator binding for exactly this workload
- Administrator digest recorded for the workload

Invariants:
- Binds inventory and intent hashes
- Administrator approval is part of the reviewed ok up plan, in which the operator acts in both roles

Validation:
- The workload's recorded administrator digest matches the binding

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Create workload workspace (wl-init)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make init WORKSPACE=~/openkubes/cluster-a MANAGEMENT=~/openkubes/mgmt`; ok-cli: `ok up (prepares the workload workspace after the management bootstrap, inside the reviewed plan)`

Prerequisites:
- Management bootstrap completed with a ready receipt; with the ok CLI this happens earlier in the same ok up run, and ok init does not require it

Outcome:
- Workload workspace with pins from the management receipt

Invariants:
- Pins come only from the receipt, not from the environment
- Differing pins lead to STOP instead of a silent update

Validation:
- Live identity of the management cluster matches the pins

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp1, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Prepare workload scope (wl-bootstrap)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make bootstrap`; ok-cli: `ok up (one reviewed plan for management and workload)`

Prerequisites:
- Workload workspace bound to the completed management receipt
- Workload authorized from management; its administrator digest recorded
- Management already hardened (global BYOH RBAC) and Guard ready
- Workload namespace new or empty (no Clusters, no host enrollments); lifecycle slot idle when the namespace is created

Outcome:
- Namespace for the workload and its scoped BYOH grants for the inventory hosts
- Bootstrap receipt recording the verified workload scope

Invariants:
- Namespace and scoped grants are approved within the reviewed ok up plan
- A changed scope or management identity leads to STOP
- The namespace is created once, through the administrator request path under the lifecycle slot
- Inputs only from workspace files

Validation:
- Re-running on a ready scope prints BOOTSTRAP PASS and changes nothing
- Required before reservation

*Sources: ok-lab-a651bf3, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Reserve (reserve)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make reserve`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Workload workspace
- Workload scope prepared
- Reservation and administrator digests recorded for the workload

Outcome:
- Reserved hosts and endpoints

Invariants:
- Only entries from the immutable catalogue
- Approval bound to the digest

Validation:
- Reservation matches the catalogue and the binding

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Enrol hosts (enroll)

Phase: workload · Role: Operator · Maturity: Qualified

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

*Sources: ok-lab-a651bf3, ok241-plan, ok241-wp3, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Provision (provision)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make provision`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Hosts enrolled

Outcome:
- Workload cluster via ClusterClass
- Workload API audit retained on the audited hosts by default; joined to an external collector only if one is configured

Invariants:
- Inputs exclusively from workspace files

Validation:
- Cluster reachable, control plane ready

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Register with Guard (register-guard)

Phase: workload · Role: Operator · Maturity: Qualified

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

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Protect (protect)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make protect`; ok-cli: `part of ok up (inside the reviewed plan)` (no verified mapping)

Prerequisites:
- Registered with Guard

Outcome:
- UID-bound protection marker

Invariants:
- Protection only counts once a Guard denial has been proven

Validation:
- Proven Guard denial

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

### Check lifecycle status (lifecycle-status)

Phase: workload · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make lifecycle-status`; ok-cli: `ok status --cluster <name>`

Prerequisites:
- Workload workspace

Outcome:
- Read-only overview of the lifecycle

Invariants:
- Changes nothing

Validation:
- Expected step completed

*Sources: ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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

Phase: day2 · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make upgrade`; ok-cli: `ok upgrade run --cluster <name> --kubernetes-version vX.Y.Z (one approved workflow with its own readiness checks)`

Prerequisites:
- Backups, healthy quorum, disruption budgets and a maintenance window are confirmed
- The protected upgrade plan is reviewed before its single approval

Outcome:
- ok CLI v1.2.4 (qualified HA Quickstart): ok upgrade run checks readiness, prepares, upgrades host by host from v1.36.6 to v1.36.7, verifies and closes temporary grants in one approved workflow; a separate ok upgrade check is not required
- Not zero-downtime; a single worker can mean application downtime, and continuous API availability is not qualified
- Older workloads without direct API verification, including the OKLab interface reference a651bf3: STOP without change (GA blocker B-1)

Invariants:
- Fail closed where B-1 applies, until the blocker is resolved
- Check and status commands remain available read-only

Validation:
- ok CLI: four Ready nodes at v1.36.7, verified protection, closed grants and intact application data
- Where B-1 applies: “nothing was changed” in the STOP message

*Sources: ga-blocker-b1, ok-lab-a651bf3, ok241-plan, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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

Phase: day2 · Role: Operator · Maturity: Qualified

Commands: make-oklab: `make destroy`; ok-cli: `ok down --cluster <name>`

Prerequisites:
- Target workload selected (ok context)
- One approval of the reviewed teardown plan, including its data-loss warning and the recorded backup policy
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
- Interrupted: claim and checkpoints are kept; recovery is outside the qualified scope. There is no universal rollback

Validation:
- DESTROYED: <lab>
- Workload no longer registered with Guard; recorded reservations released

*Sources: ok-lab-a651bf3, ok241-plan, po-2026-12-12-content-review, ok-byoh-v1.2.4, po-2026-12-27-byoh-v1.2.4*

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
| CLI | ok up for Talos/KubeVirt Same-Plane | Qualified | Qualified in the v1.0.1 Community Release on an already prepared management cluster (macOS ARM64, macOS AMD64, Linux AMD64); one complete lifecycle accepted. Multi-cluster lifecycle not qualified; not production-certified; artifacts not signed, notarized or attested pass |
| BYOH | Lifecycle via OKLab (Make) | Implemented | Operator UX Contract; historical interface reference ok-lab a651bf3; not qualified. The qualified BYOH path is ok CLI v1.2.4 |
| BYOH | Standalone management bootstrap | Qualified | Qualified in the BYOH v1.2.4 HA Quickstart: dedicated management host |
| BYOH | Reserve, enrol, provision, Guard, protect | Qualified | Qualified in the BYOH v1.2.4 HA Quickstart (ok up): three control planes and one worker |
| BYOH | Provider-neutral host preparation | Qualified | Qualified in the BYOH v1.2.4 HA Quickstart (make discover, make ready) on five Ubuntu 24.04 hosts |
| BYOH | Scale-out | Experimental | After a scale-out, further operations stop deliberately (GA blocker S-1, fix planned) |
| BYOH | Workload upgrade | Qualified | Qualified in the BYOH v1.2.4 HA Quickstart: protected in-place upgrade v1.36.6 to v1.36.7. Not zero-downtime: a single worker can mean application downtime; continuous API availability is not qualified. Older workloads without direct API verification still stop (GA blocker B-1) |
| BYOH | Scale-in | Planned | Post-GA |
| BYOH | Management cluster teardown and reinstall | Implemented | Rebuild after teardown (make destroy in the management workspace, then make bootstrap) implemented with tests; not qualified; formal IG-14 closure not confirmed. Teardown with ok down --cluster management is in the qualified v1.2.4 Quickstart |
| BYOH | Several workloads on one management cluster | Experimental | Several workloads on one management cluster; multi-cluster lifecycle as a whole remains experimental |
| BYOH | Coordinated workload destroy | Implemented | One lifecycle claim; sibling workloads verified unchanged; implemented with tests, not qualified |
| BYOH | HA topology 3+2 | Planned | Blocked in the first run |
| BYOH | ARM64 hosts | Planned | AMD64 is the supported host architecture; ARM64 is not qualified for the full lifecycle; the incompatible component is still to be identified |
| CLI | OpenKubes CLI for BYOH (ok init / up / status / kubeconfig / recover / upgrade / down) | Qualified | OpenKubes CLI v1.2.4 is released and production-ready within the qualified BYOH v1.2.4 HA Quickstart scope: ok init, ok up, ok status, ok kubeconfig, ok upgrade, ok down. ok recover is outside the qualified scope |
| CLI | Universal Installer (signed OCI release) | Qualified | Qualified in the BYOH v1.2.4 HA Quickstart: ok installer verify checks the signed runtime by digest. Apple notarization pending |
| Operations | Audit with off-host collector | Implemented | Mandatory for GA |
| Operations | Clean-state acceptance incl. infrastructure | Planned | Mandatory acceptance criterion; goal is a supported teardown without ad-hoc changes |

## Lab levels

- **A Browser** (Included in this version): Learning and simulation without infrastructure: lessons, flashcards, quizzes, scenarios, action catalogue.
- **B Local infrastructure** (Not included): VMs on your own machine. For the full BYOH lifecycle only on AMD64 machines (the supported host architecture); ARM64 is not qualified.
- **C Cloud or user-provided infrastructure** (Not included): Real hosts, e.g. at Scaleway or Hetzner. Only after qualification, bound to a qualified release.
- **D Hosted sandbox** (Deferred): Isolated, time-limited training environment per learner. Deferred; will start later with manually provisioned labs.

## Sources

- **ga-blocker-b1** – Workload upgrade limit in the reviewed Make interface (B-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ga-blocker-s1** – Scale-out follow-up limit in the reviewed Make interface (S-1) (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/day0-deployment.md#lifecycle-commands, 2026-12-12)
- **ok-byoh-v1.2.4** – OpenKubes BYOH v1.2.4 (release and qualified HA Quickstart) (https://github.com/openkubes/ok-cluster/releases/tag/v1.2.4, 2026-12-27)
- **ok-cli-v1.0.1** – OpenKubes v1.0.1, First Community Release (Talos/KubeVirt Same-Plane CLI) (https://github.com/openkubes/ok-cluster/releases/tag/v1.0.1, 2026-11-15)
- **ok-cli-v1.2.0** – OpenKubes v1.2.0 (OK CLI release notes, BYOH quickstart and installation guide) (openkubes/ok-cluster tag v1.2.0 = commit 595c21d44c33ab36cc65107601cd12471ef3fae6: GitHub release notes, docs/byoh-quickstart.md, docs/byoh-installation.md, cmd/ok, 2026-12-20)
- **ok-console-v1.2.5** – OpenKubes Console v1.2.5 (signed release) and the get.openkubes.ai/ok-console installer (https://github.com/openkubes/ok-console/releases/tag/console-v1.2.5, 2026-12-28)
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
- **po-2026-12-27-byoh-v1.2.4** – Product Owner decision: BYOH v1.2.4 HA Quickstart qualified for its documented lifecycle scope (openkubes/ok-academy PR, 2026-12-27)
- **po-2026-12-27-cli-v1.2.4** – Product Owner decision: OpenKubes CLI v1.2.4 released and production-ready within its qualified scope (openkubes/ok-academy follow-up to PR, 2026-12-27)
- **po-academy-2026-12-12** – OpenKubes Academy curriculum migration and public preview (https://github.com/openkubes/ok-academy/blob/3b089e94c97787d2bf4a9c3e1334ac4b1a5c6eae/docs/releases/2026-12-12-public-preview.md, 2026-12-12)
- **scaleway-ops-gap** – Infrastructure inventory handoff and operator prerequisites (https://github.com/openkubes/ok-lab/blob/a651bf345744df148cfb7f6dc88de6dc4e3e4f59/docs/operator-ux-contract.md#prerequisites, 2026-12-12)
