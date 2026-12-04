"""Replace Korean screenshots only on the new editable release, preserving live media."""
from pathlib import Path
import hashlib
import json
import time
import urllib.request


def update_ko_screenshots(api, app, version, localization, status):
    root=Path('docs/store-images-ko')
    manifest=json.loads((root/'manifest.json').read_text())
    target_type=manifest['screenshotDisplayType']
    files=manifest['order']
    assert 1<=len(files)<=10
    for item in files:
        assert hashlib.sha256((root/item['file']).read_bytes()).hexdigest()==item['sha256']
    protected_sets=set();protected_images=set()
    for v in api('GET',f'apps/{app}/appStoreVersions?limit=30')['data']:
        if v['id']==version or v['attributes'].get('appStoreState')!='READY_FOR_SALE':continue
        for loc in api('GET',f'appStoreVersions/{v["id"]}/appStoreVersionLocalizations?limit=200')['data']:
            if not loc['attributes']['locale'].startswith('ko'):continue
            for s in api('GET',f'appStoreVersionLocalizations/{loc["id"]}/appScreenshotSets?limit=200')['data']:
                protected_sets.add(s['id'])
                protected_images.update(x['id'] for x in api('GET',f'appScreenshotSets/{s["id"]}/appScreenshots?limit=200')['data'])
    sets=api('GET',f'appStoreVersionLocalizations/{localization}/appScreenshotSets?limit=200')['data']
    matches=[s for s in sets if s['attributes']['screenshotDisplayType']==target_type]
    assert len(matches)<=1
    current=matches[0] if matches else api('POST','appScreenshotSets',{'data':{'type':'appScreenshotSets','attributes':{'screenshotDisplayType':target_type},'relationships':{'appStoreVersionLocalization':{'data':{'type':'appStoreVersionLocalizations','id':localization}}}}})['data']
    sid=current['id'];assert sid not in protected_sets,'Cannot modify a screenshot set linked to a published release'
    old=api('GET',f'appScreenshotSets/{sid}/appScreenshots?limit=200')['data']
    assert not any(s['id'] in protected_images for s in old),'Cannot delete any published screenshot record'
    backup=Path('dist/store-screenshots-before.json');backup.write_text(json.dumps({'version':version,'set':sid,'screenshots':old},indent=2))
    expected={i['file']:hashlib.md5((root/i['file']).read_bytes()).hexdigest() for i in files}
    reusable={s['attributes']['fileName']:s for s in old if s['attributes'].get('sourceFileChecksum')==expected.get(s['attributes']['fileName']) and s['attributes'].get('assetDeliveryState',{}).get('state')=='COMPLETE'}
    for s in old:
        if s['attributes']['fileName'] not in reusable:api('DELETE',f'appScreenshots/{s["id"]}')
    ordered=[]
    for item in files:
        name=item['file'];data=(root/name).read_bytes();checksum=expected[name]
        shot=reusable.get(name)
        if shot is None:
            shot=api('POST','appScreenshots',{'data':{'type':'appScreenshots','attributes':{'fileName':name,'fileSize':len(data)},'relationships':{'appScreenshotSet':{'data':{'type':'appScreenshotSets','id':sid}}}}})['data']
            for operation in shot['attributes']['uploadOperations']:
                start=operation['offset'];part=data[start:start+operation['length']]
                headers={h['name']:h['value'] for h in operation['requestHeaders']}
                request=urllib.request.Request(operation['url'],data=part,headers=headers,method=operation['method'])
                with urllib.request.urlopen(request,timeout=120) as response:response.read()
            api('PATCH',f'appScreenshots/{shot["id"]}',{'data':{'type':'appScreenshots','id':shot['id'],'attributes':{'uploaded':True,'sourceFileChecksum':checksum}}})
        ordered.append({'type':'appScreenshots','id':shot['id']})
    api('PATCH',f'appScreenshotSets/{sid}/relationships/appScreenshots',{'data':ordered})
    deadline=time.monotonic()+600
    while time.monotonic()<deadline:
        actual=api('GET',f'appScreenshotSets/{sid}/appScreenshots?limit=200')['data']
        assert [s['id'] for s in actual]==[s['id'] for s in ordered],'Screenshot order did not match requested order'
        states=[s['attributes'].get('assetDeliveryState',{}).get('state') for s in actual]
        if 'FAILED' in states:raise RuntimeError('App Store screenshot processing failed')
        if all(s=='COMPLETE' for s in states):break
        time.sleep(5)
    else:raise TimeoutError('App Store screenshots still processing')
    result={'version':version,'setId':sid,'displayType':target_type,'order':[{'id':s['id'],'fileName':s['attributes']['fileName'],'checksum':s['attributes'].get('sourceFileChecksum'),'size':[s['attributes'].get('imageAsset',{}).get('width'),s['attributes'].get('imageAsset',{}).get('height')],'state':s['attributes']['assetDeliveryState']['state']} for s in actual],'publishedMediaPreserved':True}
    assert all(s['checksum']==expected[s['fileName']] for s in result['order'])
    Path('dist/store-screenshots-after.json').write_text(json.dumps(result,indent=2))
    status['screenshotsVerified']=result
    print('Korean store screenshots COMPLETE in requested order; published screenshots untouched',flush=True)
