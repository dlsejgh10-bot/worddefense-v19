#!/usr/bin/env bash
# CI only: run the Debug simulator app on an iPhone 11 (414x896 @2x, notch + home indicator), let scripts/wd_diag.js
# drive the tabs, and screenshot each step. Measurements are printed as WDDIAG lines and saved to $OUT/diag.log.
set -euo pipefail
APP="${1:?app}"; OUT="${2:-dist/diag}"; mkdir -p "$OUT"
cp -f "$(dirname "$0")/wd_diag.js" "$APP/wd_diag.js"
# Bound simulator infrastructure failures separately from game diagnostics.
xcrun simctl list runtimes -j > "$OUT/runtimes.json"
RT="$(python3 - "$OUT/runtimes.json" <<'PY'
import json,sys,os
r=[x for x in json.load(open(sys.argv[1]))['runtimes'] if x.get('isAvailable') and x['platform']=='iOS']
wanted=os.environ.get('WD_DIAG_RUNTIME')
r=[x for x in r if not wanted or x['version']==wanted]
assert r, 'Requested iOS simulator runtime unavailable'
print(sorted(r,key=lambda x:[int(p) for p in x['version'].split('.')])[-1]['identifier'])
PY
)"
echo "WDDIAG_INFRA runtime $RT"
UDID="${WD_DIAG_UDID:-}"
if [ -z "$UDID" ]; then UDID="$(xcrun simctl create diag-iphone11 com.apple.CoreSimulator.SimDeviceType.iPhone-11 "$RT")"; fi
LP=""
cleanup() {
  [ -z "$LP" ] || kill "$LP" 2>/dev/null || true
  if [ "${WD_DIAG_KEEP_SIM:-0}" != 1 ]; then
    python3 - "$UDID" <<'PY'
import subprocess,sys
try: subprocess.run(['xcrun','simctl','shutdown',sys.argv[1]],timeout=30,check=False)
except subprocess.TimeoutExpired: print('WDDIAG_INFRA shutdown timed out',flush=True)
PY
  fi
}
trap cleanup EXIT
python3 - "$UDID" <<'PY'
import subprocess,sys
try: subprocess.run(['xcrun','simctl','boot',sys.argv[1]],timeout=90,check=False)
except subprocess.TimeoutExpired: print('WDDIAG_INFRA boot request timed out; checking bootstatus',flush=True)
PY
python3 - "$UDID" "$APP" <<'PY'
import subprocess,sys,os,pathlib,time
steps=[
 ('boot',['xcrun','simctl','bootstatus',sys.argv[1],'-b'],600),
 ('simulator-ui',None,60),
 ('install',['xcrun','simctl','install',sys.argv[1],sys.argv[2]],480)]
# A new simulator has no installed app. Avoid its slow, unnecessary uninstall.
if os.environ.get('WD_DIAG_RESET_APP')=='1':
 steps.insert(1,('uninstall',['xcrun','simctl','uninstall',sys.argv[1],'com.wordgame.worddefense'],180))
for label,args,timeout in steps:
 print('WDDIAG_INFRA '+label+' start',flush=True)
 try:
  if label=='simulator-ui':
   # LaunchServices can hang after a fresh simulator's data migration. Launch
   # the same Apple Simulator executable directly; keep all frame/snapshot gates.
   pid_file=pathlib.Path('dist')/('simulator-ui-'+sys.argv[1]+'.pid')
   running=False
   if pid_file.exists():
    try: os.kill(int(pid_file.read_text()),0);running=True
    except (OSError,ValueError): pass
   if not running:
    developer=subprocess.check_output(['xcode-select','-p'],text=True,timeout=15).strip()
    executable=pathlib.Path(developer)/'Applications/Simulator.app/Contents/MacOS/Simulator'
    if not executable.is_file():raise RuntimeError('Apple Simulator executable unavailable')
    with open('dist/simulator-ui.log','ab') as log:
     process=subprocess.Popen([str(executable),'-CurrentDeviceUDID',sys.argv[1]],stdout=log,stderr=subprocess.STDOUT)
    pid_file.write_text(str(process.pid));time.sleep(2)
    if process.poll() is not None:raise RuntimeError('Simulator UI exited before app installation')
  else: subprocess.run(args,check=True,timeout=timeout)
 except (subprocess.TimeoutExpired,subprocess.CalledProcessError):
  print('WDDIAG_INFRA '+label+' failed',flush=True)
  try: subprocess.run(['xcrun','simctl','list','devices','booted'],timeout=15)
  except subprocess.TimeoutExpired: print('WDDIAG_INFRA device list timed out',flush=True)
  raise
 print('WDDIAG_INFRA '+label+' complete',flush=True)
PY
xcrun simctl launch --console --terminate-running-process "$UDID" com.wordgame.worddefense > "$OUT/console.log" 2>&1 &
LP=$!
echo "WDDIAG_INFRA app launched, waiting for driver"
# The full paired suite on the Intel runner exceeded the old poll-count budget
# before reaching battle. Bound wall time and retain every DONE/screenshot gate.
DIAG_WAIT_START=$SECONDS
DIAG_WAIT_SECONDS=${WD_DIAG_TIMEOUT_SECONDS:-1800}
i=0
while [ $((SECONDS - DIAG_WAIT_START)) -lt "$DIAG_WAIT_SECONDS" ]; do
  sleep 1
  i=$((i + 1))
  grep -q 'WDDIAG DONE' "$OUT/console.log" 2>/dev/null && break
  grep -q 'WDDIAG ERROR' "$OUT/console.log" 2>/dev/null && break
  if [ $((i % 30)) -eq 0 ]; then
    echo "WDDIAG_INFRA waiting tick $i"
    grep 'WDDIAG' "$OUT/console.log" | tail -n 3 || true
  fi
  kill -0 "$LP" 2>/dev/null || { echo 'WDDIAG_INFRA app console exited'; break; }
done
if ! grep -q 'WDDIAG DONE\|WDDIAG ERROR' "$OUT/console.log"; then
  echo "WDDIAG_INFRA driver wait expired after $((SECONDS - DIAG_WAIT_START))s"
fi
grep 'WDDIAG' "$OUT/console.log" | tee "$OUT/diag.log" || true
if ! grep -q 'WDDIAG DONE' "$OUT/console.log"; then tail -n 60 "$OUT/console.log"; fi
DATA=$(xcrun simctl get_app_container "$UDID" com.wordgame.worddefense data)
cp "$DATA"/Documents/diag-shots/*.png "$OUT/" 2>/dev/null || true

grep -q 'WDDIAG ERROR' "$OUT/console.log" && exit 1
grep -q 'WDDIAG DONE' "$OUT/console.log" || exit 1
for name in lobby herotop heroend battlepass shop relic battle battleheavy battlereentry; do test -s "$OUT/$name.png" || exit 1; done
