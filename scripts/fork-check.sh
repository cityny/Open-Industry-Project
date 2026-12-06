#!/usr/bin/env bash
# Quick checks for the fork while working (about a minute instead of ten). Runs, on what changed since the last commit
# on origin/mejoras: the type check, eslint on the changed files, the tests that import them, the two text/style
# gates that any UI change can trip, and the part build check when a part changed.
#   scripts/fork-check.sh          changed files only
#   scripts/fork-check.sh --full   everything CI runs without the browser (npm run check -- --quick)
# GitHub Actions still runs the full set on push, so this is the fast loop, not the last word. docs/fork-workflow.md.
set -u
cd "$(dirname "$0")/.."
if [ "${1:-}" = "--full" ]; then exec npm run check -- --quick; fi

base=$(git merge-base HEAD origin/mejoras 2>/dev/null || echo HEAD)
changed=$( (git diff --name-only "$base"; git ls-files --others --exclude-standard) | sort -u | grep -E '^(src|scripts|examples)/' || true)
ts=$(echo "$changed" | grep -E '\.(ts|tsx)$' || true)
fail=0
step() { echo "== $1"; }

step "types"
npx tsc -b || fail=1

if [ -n "$ts" ]; then
  step "eslint ($(echo "$ts" | wc -l) files)"
  # shellcheck disable=SC2086
  npx eslint --cache --cache-location node_modules/.cache/eslint-fork $ts --quiet || fail=1
  step "tests that import them"
  # shellcheck disable=SC2086
  npx vitest related $ts --run --passWithNoTests || fail=1
fi

step "i18n and theme gates"
npx vitest run src/editor/i18nCoverage.test.ts src/editor/appearance.test.ts src/core/keymap.test.ts || fail=1

if echo "$changed" | grep -q '^examples/parts/'; then
  step "built parts match their part.js"
  npm run -s build-parts -- --check || fail=1
fi

[ $fail = 0 ] && echo "OK" || echo "FAILED"
exit $fail
