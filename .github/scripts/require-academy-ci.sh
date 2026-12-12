#!/usr/bin/env bash
# Fails closed unless the latest run of the academy workflow (.github/workflows/academy.yml) for a push to main
# on exactly this SHA is completed and green, with jobs "validate" and "mcp" both completed and successful in
# that run's latest attempt. Missing, pending, cancelled, skipped or failed runs or jobs all fail.
# Usage: require-academy-ci.sh <owner/repo> <full-sha>        (needs GH_TOKEN with actions: read)
set -euo pipefail
repo="${1:?owner/repo}"; sha="${2:?sha}"
fail() { echo "::error::CI gate: $*" >&2; exit 1; }
[[ "$sha" =~ ^[0-9a-f]{40}$ ]] || fail "not a full commit SHA: $sha"

run=$(gh api "repos/$repo/actions/workflows/academy.yml/runs?head_sha=$sha&event=push&branch=main&per_page=100" \
  --jq "[.workflow_runs[] | select(.head_sha == \"$sha\" and .path == \".github/workflows/academy.yml\")] | sort_by(.created_at, .id) | last // empty | [.id, .run_attempt, .status, (.conclusion // \"none\")] | @tsv")
[ -n "$run" ] || fail "no academy workflow run for a push to main on $sha"
read -r id attempt status conclusion <<<"$run"
echo "academy run $id attempt $attempt: $status / $conclusion"
[ "$status" = "completed" ] || fail "academy run $id is $status (pending runs fail closed)"
[ "$conclusion" = "success" ] || fail "academy run $id concluded $conclusion"

jobs=$(gh api "repos/$repo/actions/runs/$id/attempts/$attempt/jobs?per_page=100" --jq '.jobs[] | [.name, .status, (.conclusion // "none")] | @tsv')
for name in validate mcp; do
  rows=$(awk -F'\t' -v n="$name" '$1 == n' <<<"$jobs")
  [ "$(grep -c . <<<"$rows" || true)" = "1" ] || fail "job $name missing or ambiguous in run $id"
  IFS=$'\t' read -r _ jstatus jconclusion <<<"$rows"
  echo "job $name: $jstatus / $jconclusion"
  [ "$jstatus" = "completed" ] && [ "$jconclusion" = "success" ] || fail "job $name is $jstatus / $jconclusion"
done
echo "CI gate: academy validate and mcp green on $sha"
