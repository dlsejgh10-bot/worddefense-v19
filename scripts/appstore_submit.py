"""Submit the verified uploaded build for the explicitly requested store update.

Run only from the manual release workflow after TestFlight processing succeeds.
Never logs review credentials or modifies pricing, availability or user data.
"""
import json
import time
import os
import re
from pathlib import Path
import urllib.request
import urllib.error
import urllib.parse
import testflight_status as asc
from appstore_screenshots import update_ko_screenshots

VERSION = re.search(r'MARKETING_VERSION:\s*"([^"]+)"', Path('project.yml').read_text()).group(1)
APP = asc.app
BUILD = asc.build['id']

def api(method, path, data=None):
    if 'status' in globals():
        status['lastRequest']={'method':method,'path':path}
    body = None if data is None else json.dumps(data).encode()
    req = urllib.request.Request(asc.API+path, data=body, method=method,
        headers={'Authorization':'Bearer '+asc.token(),'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as response:
            body=response.read()
            return json.loads(body) if body else {}
    except urllib.error.HTTPError as error:
        errors=json.loads(error.read()).get('errors',[])
        if 'status' in globals():
            status['appleErrors']=errors
        raise RuntimeError(f'App Store HTTP {error.code}: '+ '; '.join(e.get('detail',e.get('title','')) for e in errors)) from None

status={'appId':APP,'version':VERSION,'buildNumber':os.environ['WD_BUILD_NUMBER'],'buildId':BUILD}
out=Path('dist/appstore-submission.json')
try:
    train=api('GET',f'builds/{BUILD}/preReleaseVersion')['data']['attributes']['version']
    assert train==VERSION, f'Uploaded version {train} does not match {VERSION}'
    versions=api('GET',f'apps/{APP}/appStoreVersions?limit=30')['data']
    existing=next((v for v in versions if v['attributes']['versionString']==VERSION),None)
    if not existing:
        existing=api('POST','appStoreVersions',{'data':{'type':'appStoreVersions',
            'attributes':{'platform':'IOS','versionString':VERSION,'releaseType':'AFTER_APPROVAL'},
            'relationships':{'app':{'data':{'type':'apps','id':APP}}}}})['data']
    vid=existing['id'];status['versionId']=vid
    state=existing['attributes'].get('appStoreState')
    if state in ('WAITING_FOR_REVIEW','IN_REVIEW'):
        attached=api('GET',f'appStoreVersions/{vid}/relationships/build').get('data')
        if attached and attached['id']!=BUILD:
            subs=api('GET',f'apps/{APP}/reviewSubmissions?limit=50')['data']
            status['existingSubmissions']=[{'id':sub['id'],'state':sub['attributes'].get('state')} for sub in subs]
            matches=[]
            for sub in subs:
                if sub['attributes'].get('state') not in ('WAITING_FOR_REVIEW','IN_REVIEW'): continue
                items=api('GET',f'reviewSubmissions/{sub["id"]}/items?limit=200&include=appStoreVersion')['data']
                if len(items)==1 and items[0].get('relationships',{}).get('appStoreVersion',{}).get('data',{}).get('id')==vid:
                    matches.append(sub)
            assert len(matches)==1, 'Cannot safely replace an unrelated or ambiguous submission'
            sid=matches[0]['id']
            api('PATCH',f'reviewSubmissions/{sid}',{'data':{'type':'reviewSubmissions','id':sid,'attributes':{'canceled':True}}})
            status['replacedSubmissionId']=sid
            for _ in range(12):
                state=api('GET',f'appStoreVersions/{vid}')['data']['attributes'].get('appStoreState')
                if state=='DEVELOPER_REJECTED':break
                time.sleep(5)
            assert state=='DEVELOPER_REJECTED', 'Review cancellation has not completed'
    if state not in ('PREPARE_FOR_SUBMISSION','DEVELOPER_REJECTED','REJECTED','METADATA_REJECTED'):
        attached=api('GET',f'appStoreVersions/{vid}/relationships/build').get('data')
        assert attached and attached['id']==BUILD, 'This version is closed or has a different build. Increment the marketing version before submitting this update.'
        status['state']=state
        status['alreadySubmitted']=True
    else:
        api('PATCH',f'appStoreVersions/{vid}/relationships/build',{'data':{'type':'builds','id':BUILD}})
        locs=api('GET',f'appStoreVersions/{vid}/appStoreVersionLocalizations?limit=200')['data']
        assert locs, 'Store version has no inherited localization. Manual metadata review required.'
        for loc in locs:
            locale=loc['attributes']['locale']
            text=('화면 표시 및 게임 오류 수정, 성능 개선' if locale.startswith('ko') else 'Fixed display and gameplay issues and improved performance.')
            attributes={'whatsNew':text}
            if locale.startswith('ko'):
                metadata=json.loads(Path('docs/store-maryong-ko.json').read_text())
                attributes={'whatsNew':metadata['whatsNew'],'description':metadata['description']}
            api('PATCH',f'appStoreVersionLocalizations/{loc["id"]}',{'data':{'type':'appStoreVersionLocalizations','id':loc['id'],'attributes':attributes}})
            verified=api('GET',f'appStoreVersionLocalizations/{loc["id"]}')['data']['attributes']
            assert all(verified.get(key)==value for key,value in attributes.items()), 'Store text read-back mismatch'
            status.setdefault('metadataVerified',[]).append(locale)
            if locale.startswith('ko'):update_ko_screenshots(api,APP,vid,loc['id'],status)
        if VERSION == '1.0.40' and os.environ['WD_BUILD_NUMBER'] == '91':
            detail=api('GET',f'appStoreVersions/{vid}/appStoreReviewDetail').get('data')
            assert detail, 'Existing review contact details are missing'
            tag='[Startup connectivity fix - build 91]'
            notes=detail.get('attributes',{}).get('notes') or ''
            if tag not in notes:
                notes += '\n\n'+tag+'\nCritical startup blocker: during a backend quota incident, the connectivity probe returned HTTP 429 RESOURCE_EXHAUSTED and the connection retry overlay prevented entering the game despite working internet. This was reproduced on TestFlight build 88. The failure is conditional and may not appear after the daily backend quota resets. Build 91 verifies connectivity using a separate static health endpoint without reading the game database and backs off retries. Reproduction of the previous failure: launch the app while its Firestore connectivity probe returns a quota error; the connection retry overlay remains visible. The fixed build starts normally with the static endpoint available. Please consider expedited review for this startup reliability fix.'
                api('PATCH',f'appStoreReviewDetails/{detail["id"]}',{'data':{'type':'appStoreReviewDetails','id':detail['id'],'attributes':{'notes':notes}}})
            status['criticalFixNotesSaved']=True
        if os.environ.get('WD_STORE_PREPARE_ONLY') == 'true':
            status['preparedOnly']=True
            status['state']=api('GET',f'appStoreVersions/{vid}')['data']['attributes'].get('appStoreState')
            out.write_text(json.dumps(status,indent=2))
            print(json.dumps(status),flush=True)
            raise SystemExit(0)
        subs=api('GET',f'apps/{APP}/reviewSubmissions?limit=50')['data']
        # Only reuse a draft already containing this exact version. Never submit unrelated items.
        submission=None
        empty_drafts=[]
        for sub in subs:
            if sub['attributes'].get('state')!='READY_FOR_REVIEW':continue
            items=api('GET',f'reviewSubmissions/{sub["id"]}/items?limit=200&include=appStoreVersion')['data']
            if len(items)==1 and items[0].get('relationships',{}).get('appStoreVersion',{}).get('data',{}).get('id')==vid:
                submission=sub;break
            if not items and sub['attributes'].get('platform') in (None,'IOS'):
                empty_drafts.append(sub)
        if not submission:
            # A prior failed item validation may leave an empty draft. Reuse
            # that exact app's empty draft instead of creating another one.
            assert len(empty_drafts)<=1, 'Multiple empty review drafts require inspection'
            submission=empty_drafts[0] if empty_drafts else api('POST','reviewSubmissions',{'data':{'type':'reviewSubmissions','attributes':{'platform':'IOS'},'relationships':{'app':{'data':{'type':'apps','id':APP}}}}})['data']
            status['submissionId']=submission['id']
            api('POST','reviewSubmissionItems',{'data':{'type':'reviewSubmissionItems','relationships':{
                'reviewSubmission':{'data':{'type':'reviewSubmissions','id':submission['id']}},
                'appStoreVersion':{'data':{'type':'appStoreVersions','id':vid}}}}})
        sid=submission['id'];status['submissionId']=sid
        result=api('PATCH',f'reviewSubmissions/{sid}',{'data':{'type':'reviewSubmissions','id':sid,'attributes':{'submitted':True}}})['data']
        status['state']=result['attributes'].get('state')
        status['releaseType']='AFTER_APPROVAL'
    out.write_text(json.dumps(status,indent=2))
    print(json.dumps(status),flush=True)
except Exception as error:
    status['error']=str(error);out.write_text(json.dumps(status,indent=2));raise
