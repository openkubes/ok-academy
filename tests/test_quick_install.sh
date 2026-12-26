#!/bin/sh
# Offline test of quick-install/Makefile with stub docker, kind, kubectl and helm.
# Checks the guard rails: prerequisites, dedicated kubeconfig, existing-cluster stop, StorageClass check,
# pinned zero-values install, and the confirmed cleanup.
set -u
ROOT=$(cd "$(dirname "$0")/.." && pwd)
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
mkdir -p "$T/bin" "$T/work"; cp "$ROOT/quick-install/Makefile" "$T/work/Makefile"
LOG="$T/calls.log"; export LOG
for c in docker kind kubectl helm; do
cat > "$T/bin/$c" <<STUB
#!/bin/sh
echo "$c \$*" >> "\$LOG"
case "$c \$*" in
  "helm version"*) echo "\${HELM_VERSION:-v3.16.2}";;
  "kind get clusters"*) [ -n "\${EXISTING:-}" ] && echo "\$EXISTING";;
  "kind create cluster"*) f=\$(echo "\$*" | sed -n 's/.*--kubeconfig \([^ ]*\).*/\1/p'); : > "\$f";;
  "kubectl"*"get storageclass"*) [ -z "\${NO_SC:-}" ] && echo true;;
  "kubectl"*"setupCode.mjs"*) echo "SETUP-CODE-123";;
esac
exit 0
STUB
chmod +x "$T/bin/$c"; done
PATH="$T/bin:/usr/bin:/bin"; export PATH
pass=0; fail=0
ok() { pass=$((pass+1)); }; no() { fail=$((fail+1)); echo "FAIL: $1"; }
run() { : > "$LOG"; (cd "$T/work" && make --no-print-directory "$@") > "$T/out" 2>&1; }

# 1 missing prerequisite
mv "$T/bin/helm" "$T/helm.off"; run quick-install && no "missing helm accepted" || { grep -q "Missing: helm" "$T/out" && ok || no "missing helm message"; }
mv "$T/helm.off" "$T/bin/helm"
# 2 old Helm
HELM_VERSION=v3.7.1 run quick-install && no "old helm accepted" || { grep -q "v3.8 or later" "$T/out" && ok || no "old helm message"; }
# 3 existing cluster: stop before create
EXISTING=ok-console run quick-install && no "existing cluster accepted" || { grep -q "kind create" "$LOG" && no "created despite existing" || ok; }
# 4 no default StorageClass: no helm install
rm -f "$T/work/ok-console.kubeconfig"
NO_SC=1 run quick-install && no "missing StorageClass accepted" || { grep -q "helm.* install" "$LOG" && no "installed without StorageClass" || ok; }
rm -f "$T/work/ok-console.kubeconfig"
# 5 happy path
if run quick-install; then ok; else no "happy path failed"; cat "$T/out"; fi
grep -q "kind create cluster --name ok-console --kubeconfig $T/work/ok-console.kubeconfig" "$LOG" && ok || no "dedicated kubeconfig for kind"
grep -q "helm --kubeconfig $T/work/ok-console.kubeconfig install ok-console oci://ghcr.io/openkubes/charts/ok-console --version 0.1.1 --namespace openkubes --create-namespace --wait --timeout 10m" "$LOG" && ok || no "pinned zero-values install"
grep -q -- "--set\|--values\|-f " "$LOG" && no "custom values used" || ok
grep -E "^(kubectl|helm) " "$LOG" | grep -v "helm version" | grep -vq -- "--kubeconfig $T/work/ok-console.kubeconfig" && no "command without dedicated kubeconfig" || ok
grep -q "rollout status statefulset/ok-console-postgresql" "$LOG" && grep -q "rollout status deploy/ok-console-console" "$LOG" && ok || no "waits for PostgreSQL and Console"
grep -q "SETUP-CODE-123" "$T/out" && ok || no "setup code shown"
# 6 cleanup: wrong confirmation keeps the cluster, right one deletes it
: > "$LOG"; (cd "$T/work" && echo nope | make --no-print-directory quick-clean) > "$T/out" 2>&1 && no "wrong confirmation accepted" || { grep -q "kind delete" "$LOG" && no "deleted on wrong confirmation" || ok; }
: > "$LOG"; (cd "$T/work" && echo ok-console | make --no-print-directory quick-clean) > "$T/out" 2>&1 && grep -q "kind delete cluster --name ok-console" "$LOG" && [ ! -f "$T/work/ok-console.kubeconfig" ] && ok || no "confirmed cleanup"
# 7 cleanup without a Quick Install cluster from this folder refuses
: > "$LOG"; (cd "$T/work" && echo ok-console | make --no-print-directory quick-clean) > "$T/out" 2>&1 && no "cleanup without marker" || { grep -q "kind delete" "$LOG" && no "deleted without marker" || ok; }

echo "quick-install: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
