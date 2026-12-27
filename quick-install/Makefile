# OpenKubes Quick Install: OpenKubes Console on a local Kind cluster.
#
#   make quick-install   create the Kind cluster "ok-console" and install the Console
#   make open            open the Console at https://localhost:8443 (port-forward)
#   make setup-code      print a new first-time setup code
#   make status          show the release, pods and volume
#   make quick-clean     delete the Kind cluster after typed confirmation
#
# Only the Kind cluster created here is used. Its kubeconfig is written to ./ok-console.kubeconfig, so your
# ~/.kube/config, your current context and every other cluster stay untouched.

CLUSTER         := ok-console
CONSOLE_VERSION := 0.1.1
CHART           := oci://ghcr.io/openkubes/charts/ok-console
NAMESPACE       := openkubes
RELEASE         := ok-console
KUBECONFIG_FILE := $(CURDIR)/ok-console.kubeconfig
K               := kubectl --kubeconfig "$(KUBECONFIG_FILE)"
H               := helm --kubeconfig "$(KUBECONFIG_FILE)"

.PHONY: help check quick-install setup-code open status quick-clean

help:
	@echo "make quick-install   create the Kind cluster $(CLUSTER) and install OpenKubes Console $(CONSOLE_VERSION)"
	@echo "make open            open the Console at https://localhost:8443"
	@echo "make setup-code      print a new first-time setup code"
	@echo "make status          show the release, pods and volume"
	@echo "make quick-clean     delete the Kind cluster $(CLUSTER) (asks for confirmation)"

check:
	@echo "==> Checking prerequisites"
	@for c in docker kind kubectl helm; do \
	  command -v $$c >/dev/null 2>&1 || { echo "Missing: $$c. Install it and try again (see README.md)."; exit 1; }; \
	done
	@docker info >/dev/null 2>&1 || { echo "Docker is not running. Start Docker and try again."; exit 1; }
	@v=$$(helm version --template "{{.Version}}" 2>/dev/null); \
	case "$$v" in v3.[0-7].*|v2.*|"") echo "Helm v3.8 or later is required (found: $${v:-none})."; exit 1;; esac
	@echo "    docker, kind, kubectl and helm are ready"

quick-install: check
	@if kind get clusters 2>/dev/null | grep -qx "$(CLUSTER)"; then \
	  echo "A Kind cluster named $(CLUSTER) already exists. Use it with \"make status\" or remove it with \"make quick-clean\"."; \
	  exit 1; \
	fi
	@echo "==> Creating the Kind cluster $(CLUSTER)"
	@kind create cluster --name "$(CLUSTER)" --kubeconfig "$(KUBECONFIG_FILE)" --wait 120s
	@echo "==> Checking for a default StorageClass"
	@$(K) get storageclass -o jsonpath='{range .items[*]}{.metadata.annotations.storageclass\.kubernetes\.io/is-default-class}{"\n"}{end}' | grep -qx true || \
	  { echo "No default StorageClass found. See Trainer lesson 10.2, then run \"make quick-clean\" and try again."; exit 1; }
	@echo "==> Installing OpenKubes Console $(CONSOLE_VERSION) (standard chart, no custom values)"
	@$(H) install $(RELEASE) $(CHART) --version $(CONSOLE_VERSION) --namespace $(NAMESPACE) --create-namespace --wait --timeout 10m
	@echo "==> Waiting for PostgreSQL and the Console"
	@$(K) -n $(NAMESPACE) rollout status statefulset/$(RELEASE)-postgresql --timeout=5m
	@$(K) -n $(NAMESPACE) rollout status deploy/$(RELEASE)-console --timeout=5m
	@$(MAKE) --no-print-directory setup-code
	@echo ""
	@echo "Next:"
	@echo "  1. Run \"make open\" and keep it running."
	@echo "  2. Open https://localhost:8443 and accept the one-time certificate warning."
	@echo "  3. Enter the setup code with the username and password you choose. You are the Super Admin."
	@echo "  4. Recommended: turn on TOTP in Settings > Security."

setup-code:
	@echo "==> First-time setup code (valid once, for 15 minutes; do not share it)"
	@$(K) -n $(NAMESPACE) exec deploy/$(RELEASE)-console -- /nodejs/bin/node bff/cli/setupCode.mjs

open:
	@echo "Open https://localhost:8443 in your browser. Stop with Ctrl-C."
	@$(K) -n $(NAMESPACE) port-forward svc/$(RELEASE)-console 8443:8787

status:
	@$(H) status $(RELEASE) --namespace $(NAMESPACE)
	@$(K) -n $(NAMESPACE) get pods,pvc

quick-clean:
	@test -f "$(KUBECONFIG_FILE)" || { echo "No Quick Install cluster from this folder (missing $(KUBECONFIG_FILE)). Nothing deleted."; exit 1; }
	@echo "WARNING: this deletes the Kind cluster $(CLUSTER) and everything in it, including the Console database"
	@echo "volume (PVC) with all accounts and settings. It cannot be undone."
	@printf "Type %s to confirm: " "$(CLUSTER)"; read answer; \
	[ "$$answer" = "$(CLUSTER)" ] || { echo "Cancelled. Nothing was deleted."; exit 1; }
	@kind delete cluster --name "$(CLUSTER)" --kubeconfig "$(KUBECONFIG_FILE)"
	@rm -f "$(KUBECONFIG_FILE)"
	@echo "Removed the Kind cluster $(CLUSTER)."
