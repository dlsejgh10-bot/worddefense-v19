"""Read store version/build and screenshot metadata without changing the app."""
import ast
import json
from pathlib import Path
import os
import base64
import subprocess
import time
import urllib.request
import urllib.parse

# Reuse only the existing JWT function, never import its polling side effects.
source=ast.parse(Path('scripts/testflight_status.py').read_text())
safe=ast.Module(body=[n for n in source.body if isinstance(n,ast.FunctionDef) and n.name in ('b64','token')],type_ignores=[])
KEY=Path.home()/'private_keys'/('AuthKey_'+os.environ['ASC_KEY_ID']+'.p8')
exec(compile(safe,'testflight-auth','exec'))
def get(path):
    req=urllib.request.Request('https://api.appstoreconnect.apple.com/v1/'+path,headers={'Authorization':'Bearer '+token()})
    with urllib.request.urlopen(req,timeout=30) as r:return json.load(r)
app='6835731122'
out={'appId':app,'versions':[],'builds':[]}
for b in get('builds?'+urllib.parse.urlencode({'filter[app]':app,'sort':'-uploadedDate','limit':8}))['data']:
    out['builds'].append({'id':b['id'],**b['attributes']})
for v in get(f'apps/{app}/appStoreVersions?limit=5')['data']:
    row={'id':v['id'],**v['attributes'],'localizations':[]}
    for loc in get(f'appStoreVersions/{v["id"]}/appStoreVersionLocalizations?limit=200')['data']:
        if not loc['attributes']['locale'].startswith('ko'):continue
        l={'id':loc['id'],'locale':loc['attributes']['locale'],'sets':[]}
        for ss in get(f'appStoreVersionLocalizations/{loc["id"]}/appScreenshotSets?limit=200')['data']:
            l['sets'].append({'id':ss['id'],**ss['attributes'],'screenshots':get(f'appScreenshotSets/{ss["id"]}/appScreenshots?limit=200')['data']})
        row['localizations'].append(l)
    out['versions'].append(row)
Path('dist').mkdir(exist_ok=True)
Path('dist/store-metadata.json').write_text(json.dumps(out,indent=2))
print(json.dumps({'versions':[{'version':v['versionString'],'state':v['appStoreState']} for v in out['versions']],'builds':[b['version'] for b in out['builds']]}))
