#!/usr/bin/env bash
set -euo pipefail
APP="${1:?app}"
# Compare against the last verified TestFlight upload (79), with the same full
# image, battle and reentry checks on both sides. The older pre-release source
# failed its own monster-pixel gate before the candidate was ever exercised.
BASELINE=55265a55634bd03ea58c0e1b41f9cf85e476a9c4
mkdir -p dist
INDEX="$APP/www/index.html"
if [ ! -f "$INDEX" ]; then INDEX="$APP/index.html"; fi
test -s "$INDEX"
cmp "$INDEX" WordDefense/Resources/www/index.html
WEB="$(dirname "$INDEX")"
mkdir -p dist/current-diagnostic-www
rsync -a "$WEB/" dist/current-diagnostic-www/
RT="$(xcrun simctl list runtimes -j | python3 -c 'import json,sys; r=[x for x in json.load(sys.stdin)["runtimes"] if x.get("isAvailable") and x["platform"]=="iOS"]; wanted=__import__("os").environ.get("WD_DIAG_RUNTIME"); r=[x for x in r if not wanted or x["version"]==wanted]; assert r,"Requested iOS runtime unavailable"; print(sorted(r,key=lambda x:[int(p) for p in x["version"].split(".")])[-1]["identifier"])')"
export WD_DIAG_UDID="$(xcrun simctl create diag-paired-iphone11 com.apple.CoreSimulator.SimDeviceType.iPhone-11 "$RT")"
export WD_DIAG_KEEP_SIM=1
cleanup_pair() {
  rsync -a --delete dist/current-diagnostic-www/ "$WEB/"
  python3 - "$WD_DIAG_UDID" <<'PY'
import subprocess,sys
try: subprocess.run(['xcrun','simctl','shutdown',sys.argv[1]],timeout=30,check=False)
except subprocess.TimeoutExpired: print('WDDIAG_INFRA shutdown timed out',flush=True)
PY
}
trap cleanup_pair EXIT
git fetch --no-tags --depth=1 origin "$BASELINE"
mkdir -p dist/baseline-diagnostic-www
git archive "$BASELINE" WordDefense/Resources/www | tar -x -C dist/baseline-diagnostic-www
rsync -a --delete dist/baseline-diagnostic-www/WordDefense/Resources/www/ "$WEB/"
export WD_DIAG_RESET_APP=0
./scripts/ci_diag.sh "$APP" dist/diag-baseline
rsync -a --delete dist/current-diagnostic-www/ "$WEB/"
export WD_DIAG_RESET_APP=1
cmp "$INDEX" WordDefense/Resources/www/index.html
./scripts/ci_diag.sh "$APP" dist/diag
python3 scripts/compare_ui_perf.py dist/diag-baseline/diag.log dist/diag/diag.log dist/ui-performance-comparison.json "$BASELINE"
