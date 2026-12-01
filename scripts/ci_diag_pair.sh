#!/usr/bin/env bash
set -euo pipefail
APP="${1:?app}"
BASELINE=1b90066a1da902166724267b5ba4308cdb28562e
mkdir -p dist
INDEX="$APP/www/index.html"
if [ ! -f "$INDEX" ]; then INDEX="$APP/index.html"; fi
test -s "$INDEX"
cmp "$INDEX" WordDefense/Resources/www/index.html
cp "$INDEX" dist/current-diagnostic-index.html
trap 'cp dist/current-diagnostic-index.html "$INDEX"' EXIT
git fetch --no-tags --depth=1 origin "$BASELINE"
git show "$BASELINE:WordDefense/Resources/www/index.html" > "$INDEX"
./scripts/ci_diag.sh "$APP" dist/diag-baseline
cp dist/current-diagnostic-index.html "$INDEX"
cmp "$INDEX" WordDefense/Resources/www/index.html
./scripts/ci_diag.sh "$APP" dist/diag
python3 scripts/compare_ui_perf.py dist/diag-baseline/diag.log dist/diag/diag.log dist/ui-performance-comparison.json
