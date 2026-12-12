#!/usr/bin/env sh
# Tests .github/scripts/require-academy-ci.sh with a fake `gh` that serves JSON fixtures and applies the
# script's own --jq filters with jq, so run selection (latest run, exact SHA, workflow path) is tested too.
set -eu
root=$(cd "$(dirname "$0")/.." && pwd)
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
cat > "$tmp/gh" <<'GH'
#!/usr/bin/env sh
# gh api <path> --jq <expr>
case "$2" in
  *"/actions/workflows/academy.yml/runs"*) data="$FAKE_RUNS" ;;
  *"/jobs"*) data="$FAKE_JOBS" ;;
  *) exit 1 ;;
esac
printf '%s' "$data" | jq -r "$4"
GH
chmod +x "$tmp/gh"
sha=0123456789abcdef0123456789abcdef01234567
other=fedcba9876543210fedcba9876543210fedcba98
P='.github/workflows/academy.yml'
run() { # id created status conclusion [sha] [path]
  printf '{"id":%s,"run_attempt":1,"created_at":"%s","status":"%s","conclusion":%s,"head_sha":"%s","path":"%s"}' \
    "$1" "$2" "$3" "$4" "${5:-$sha}" "${6:-$P}"
}
runs() { printf '{"workflow_runs":[%s]}' "$1"; }
job() { printf '{"name":"%s","status":"%s","conclusion":%s}' "$1" "$2" "$3"; }
jobs() { printf '{"jobs":[%s]}' "$1"; }
green=$(run 7 2026-12-12T10:00:00Z completed '"success"')
okjobs=$(jobs "$(job validate completed '"success"'),$(job mcp completed '"success"')")
pass=0; failed=0
expect() { # expect <0|1> <name> <runs-json> <jobs-json>
  if FAKE_RUNS="$3" FAKE_JOBS="$4" PATH="$tmp:$PATH" bash "$root/.github/scripts/require-academy-ci.sh" o/r "$sha" >/dev/null 2>&1; then got=0; else got=1; fi
  if [ "$got" = "$1" ]; then pass=$((pass+1)); echo "ok   $2"; else failed=$((failed+1)); echo "FAIL $2 (exit $got, expected $1)"; fi
}
expect 0 'latest run and both jobs green' "$(runs "$green")" "$okjobs"
expect 1 'no run for this SHA' "$(runs '')" "$okjobs"
expect 1 'only a run for another SHA' "$(runs "$(run 7 2026-12-12T10:00:00Z completed '"success"' "$other")")" "$okjobs"
expect 1 'only a run of another workflow file' "$(runs "$(run 7 2026-12-12T10:00:00Z completed '"success"' "$sha" .github/workflows/other.yml)")" "$okjobs"
expect 1 'run in progress' "$(runs "$(run 7 2026-12-12T10:00:00Z in_progress null)")" "$okjobs"
expect 1 'run queued' "$(runs "$(run 7 2026-12-12T10:00:00Z queued null)")" "$okjobs"
expect 1 'run failed' "$(runs "$(run 7 2026-12-12T10:00:00Z completed '"failure"')")" "$okjobs"
expect 1 'run cancelled' "$(runs "$(run 7 2026-12-12T10:00:00Z completed '"cancelled"')")" "$okjobs"
expect 1 'older green run, newer run still pending' "$(runs "$green,$(run 9 2026-12-12T11:00:00Z in_progress null)")" "$okjobs"
expect 1 'older green run, newer run failed' "$(runs "$green,$(run 9 2026-12-12T11:00:00Z completed '"failure"')")" "$okjobs"
expect 0 'older failed run, newer run green' "$(runs "$(run 5 2026-12-12T09:00:00Z completed '"failure"'),$green")" "$okjobs"
expect 1 'mcp job skipped' "$(runs "$green")" "$(jobs "$(job validate completed '"success"'),$(job mcp completed '"skipped"')")"
expect 1 'mcp job missing' "$(runs "$green")" "$(jobs "$(job validate completed '"success"')")"
expect 1 'validate job pending' "$(runs "$green")" "$(jobs "$(job validate in_progress null),$(job mcp completed '"success"')")"
expect 1 'duplicate validate job' "$(runs "$green")" "$(jobs "$(job validate completed '"success"'),$(job validate completed '"failure"'),$(job mcp completed '"success"')")"
if FAKE_RUNS='' FAKE_JOBS='' PATH="$tmp:$PATH" bash "$root/.github/scripts/require-academy-ci.sh" o/r abc >/dev/null 2>&1; then failed=$((failed+1)); echo "FAIL short SHA accepted"; else pass=$((pass+1)); echo "ok   short SHA rejected"; fi
# --- release gate (.github/scripts/mcp-release-gate.sh) ---
gate() { # gate <0|1> <name> <ref> <dry> <expected> <phrase> <enabled>
  if env GITHUB_REF="$3" GITHUB_SHA="$sha" DRY="$4" EXPECTED="$5" PHRASE="$6" ENABLED="$7" bash "$root/.github/scripts/mcp-release-gate.sh" >/dev/null 2>&1; then got=0; else got=1; fi
  if [ "$got" = "$1" ]; then pass=$((pass+1)); echo "ok   gate: $2"; else failed=$((failed+1)); echo "FAIL gate: $2 (exit $got, expected $1)"; fi
}
M=refs/heads/main; Y=DEPLOY_MCP_OPENKUBES_ORG
gate 0 'dry run without SHA'                      $M true  ''     ''    ''
gate 0 'dry run with matching SHA'                $M true  "$sha" ''    false
gate 1 'dry run with another SHA'                 $M true  "$other" '' ''
gate 1 'not main'                                 refs/heads/x true '' '' ''
gate 0 'live: SHA, phrase, kill switch on'        $M false "$sha" "$Y" true
gate 1 'live: wrong phrase fails'                 $M false "$sha" 'deploy' true
gate 1 'live: empty phrase fails'                 $M false "$sha" ''    true
gate 1 'live: kill switch off fails'              $M false "$sha" "$Y" false
gate 1 'live: kill switch unset fails'            $M false "$sha" "$Y" ''
gate 1 'live: missing SHA fails'                  $M false ''     "$Y" true
gate 1 'live: another SHA fails'                  $M false "$other" "$Y" true
gate 1 'unexpected dry_run value fails'           $M maybe "$sha" "$Y" true
echo "ci gate: $pass passed, $failed failed"
[ "$failed" = 0 ]
