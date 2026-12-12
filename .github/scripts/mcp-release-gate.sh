#!/usr/bin/env bash
# Release gate of the MCP Worker deployment. Fails (never skips) when a live deployment is requested without
# the confirmation phrase or with the kill switch off. Inputs come from the environment:
# GITHUB_REF, GITHUB_SHA, DRY ("true"/"false"), EXPECTED (expected_sha), PHRASE, ENABLED (MCP_WORKER_DEPLOY_ENABLED).
set -euo pipefail
fail() { echo "::error::release gate: $*" >&2; exit 1; }
[ "${GITHUB_REF:-}" = "refs/heads/main" ] || fail "run from main only"
if [ "${DRY:-}" != "true" ] || [ -n "${EXPECTED:-}" ]; then
  [ "${EXPECTED:-}" = "${GITHUB_SHA:-}" ] || fail "expected_sha (${EXPECTED:-}) is not main (${GITHUB_SHA:-})"
fi
if [ "${DRY:-}" != "true" ]; then
  [ "${DRY:-}" = "false" ] || fail "dry_run must be true or false"
  [ "${PHRASE:-}" = "DEPLOY_MCP_OPENKUBES_ORG" ] || fail "live deployment requested without the confirmation phrase"
  [ "${ENABLED:-}" = "true" ] || fail "live deployment requested while the kill switch MCP_WORKER_DEPLOY_ENABLED is not true"
  echo "release gate: live deployment of $GITHUB_SHA allowed"
else
  echo "release gate: dry run"
fi
