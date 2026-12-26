# OpenKubes Quick Install

Try OpenKubes Console on your laptop with one command. No BYOH hosts and no OK CLI needed.

**You need:** macOS or Linux, a running Docker, plus `kind`, `kubectl` and Helm v3.8 or later.
With Homebrew: `brew install kind kubectl helm`.

```sh
mkdir ok-quick-install && cd ok-quick-install
curl -fsSLO https://raw.githubusercontent.com/openkubes/ok-academy/main/quick-install/Makefile
make quick-install
```

`make quick-install`:
1. checks Docker, Kind, kubectl and Helm;
2. creates a new Kind cluster `ok-console` (it stops if one with that name already exists);
3. checks that the cluster has a default StorageClass;
4. installs OpenKubes Console 0.1.1 with the standard Helm chart, without custom values;
5. waits for PostgreSQL and the Console, then prints a first-time setup code.

Then:
- `make open`: keep it running and open `https://localhost:8443`. Accept the one-time certificate warning, enter the
  setup code and choose your username and password. Recommended: turn on TOTP in Settings → Security.
- `make setup-code`: get a new code (each code works once, for 15 minutes).
- `make status`: show the release, pods and volume.

The kubeconfig of the Kind cluster is written to `./ok-console.kubeconfig`. Your `~/.kube/config`, your current
context and your other clusters are not touched.

**Remove everything:** `make quick-clean`. It asks you to type `ok-console`, then deletes the Kind cluster with the
Console database and all accounts. This cannot be undone.

To understand every step, follow the learning path "Install Your OpenKubes Console" at https://trainer.openkubes.org.
