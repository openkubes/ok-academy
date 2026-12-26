#!/usr/bin/env sh
# Full acceptance run: validate, reproducible build check, v0.2.0 round trip, progress migration, rule mutations.
set -e
cd "$(dirname "$0")/.."
python3 tools/academy.py validate
python3 tools/academy.py check
node tests/test_v020_roundtrip.mjs
node tests/test_progress.mjs
python3 tests/test_rules.py
node --check editions/web/app/app.js
python3 tools/site.py build
python3 tools/site.py check
sh tests/test_ci_gate.sh
sh tests/test_quick_install.sh
echo "all checks passed"
