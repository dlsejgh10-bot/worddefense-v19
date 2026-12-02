"""Compare real UI scenarios on the same CI host; do not claim physical-device FPS."""
import json, sys
from pathlib import Path

def read(path):
    rows=[]
    for line in Path(path).read_text(encoding='utf8',errors='replace').splitlines():
        marker=line.find('WDDIAG ')
        if marker<0:continue
        try:rows.append(json.loads(line[marker+7:].strip()))
        except ValueError:pass
    return {r['steady']:r for r in rows if isinstance(r,dict) and 'steady' in r}

before,after=read(sys.argv[1]),read(sys.argv[2])
required=['home','sword','relic','hero','shop','heroScroll','battlepass','battlepassScroll']
assert all(k in before and k in after for k in required), 'Incomplete UI performance scenarios'
rows=[]
regressions=[]
for key in required:
    a,b=before[key],after[key]
    assert a['frames']>0 and b['frames']>0, key
    row={'scenario':key,'before':a,'after':b,'p95Ratio':b['p95']/max(1,a['p95'])}
    rows.append(row)
    if b['p95']>max(a['p95']*2,a['p95']+50):regressions.append(key)
report={'scope':'Same CI host, iPhone 11 simulator; physical iPhone unverified',
        'baselineSource':sys.argv[4] if len(sys.argv)>4 else 'unspecified','rows':rows,'severeRegressions':regressions,
        'releaseGate':'Complete UI scenarios, functional diagnostics and no severe p95 regressions; not a claim of 60 FPS'}
Path(sys.argv[3]).write_text(json.dumps(report,indent=2)+'\n',encoding='utf8')
print(json.dumps(report))
assert not regressions, 'UI p95 regression: '+', '.join(regressions)
