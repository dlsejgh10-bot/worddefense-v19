"""Replace only WordDefense's approved, unpublished 1.0.39(86) with 1.0.40(88)."""
import ast,base64,json,os,subprocess,time,urllib.request,urllib.error
from pathlib import Path
APP='6835731122'
OLD_ID='7b8457dc-f097-493a-9379-ec586f58627a'
TARGET_BUILD='8b8a3a73-16d5-491d-bc60-1e55208e6786'
KEY=Path.home()/'private_keys'/('AuthKey_'+os.environ['ASC_KEY_ID']+'.p8')
source=ast.parse(Path('scripts/testflight_status.py').read_text())
exec(compile(ast.Module(body=[n for n in source.body if isinstance(n,ast.FunctionDef) and n.name in ('b64','token')],type_ignores=[]),'asc-auth','exec'))
out=Path('dist/appstore-replacement.json');out.parent.mkdir(exist_ok=True)
status={'appId':APP,'oldVersionId':OLD_ID,'targetVersion':'1.0.40','targetBuild':'88','publishedOldVersion':False}
def persist():out.write_text(json.dumps(status,ensure_ascii=False,indent=2))
def api(method,path,data=None):
    assert 'ReleaseRequest' not in path,'Publication is outside this operation'
    status['lastRequest']={'method':method,'path':path};persist()
    req=urllib.request.Request('https://api.appstoreconnect.apple.com/v1/'+path,data=None if data is None else json.dumps(data).encode(),method=method,headers={'Authorization':'Bearer '+token(),'Content-Type':'application/json'})
    try:
        with urllib.request.urlopen(req,timeout=30) as r:
            b=r.read();return json.loads(b) if b else {}
    except urllib.error.HTTPError as e:
        j=json.loads(e.read());status['appleErrors']=j.get('errors',[]);persist();raise RuntimeError('Apple HTTP '+str(e.code)+': '+str(status['appleErrors'])) from None
try:
    old=api('GET','appStoreVersions/'+OLD_ID)['data'];assert old['attributes']['platform']=='IOS'
    versions=api('GET','apps/'+APP+'/appStoreVersions?limit=30')['data'];assert any(v['id']==OLD_ID for v in versions),'Version does not belong to this app'
    build=api('GET','builds/'+TARGET_BUILD)['data'];assert build['attributes']['version']=='88' and build['attributes']['processingState']=='VALID'
    train=api('GET','builds/'+TARGET_BUILD+'/preReleaseVersion')['data'];assert train['attributes']['version']=='1.0.40'
    a=old['attributes'];status['before']={k:a.get(k) for k in ['versionString','appStoreState','releaseType']};persist()
    if a['appStoreState']=='PENDING_DEVELOPER_RELEASE':
        assert a['versionString']=='1.0.39'
        linked=api('GET','appStoreVersions/'+OLD_ID+'/build')['data'];assert linked['attributes']['version']=='86','Old approved build changed; stop'
        submission=api('GET','appStoreVersions/'+OLD_ID+'/appStoreVersionSubmission').get('data')
        assert submission and submission.get('id'),'No cancellable version submission; use official UI'
        api('DELETE','appStoreVersionSubmissions/'+submission['id']);status['withdrawn']=True;persist()
        for _ in range(12):
            old=api('GET','appStoreVersions/'+OLD_ID)['data']
            if old['attributes']['appStoreState']=='DEVELOPER_REJECTED':break
            time.sleep(5)
    assert old['attributes']['appStoreState'] in ['DEVELOPER_REJECTED','PREPARE_FOR_SUBMISSION'],'Version is not editable; old version was not published'
    assert old['attributes']['versionString'] in ['1.0.39','1.0.40']
    api('PATCH','appStoreVersions/'+OLD_ID+'/relationships/build',{'data':None})
    api('PATCH','appStoreVersions/'+OLD_ID,{'data':{'type':'appStoreVersions','id':OLD_ID,'attributes':{'versionString':'1.0.40','releaseType':'AFTER_APPROVAL'}}})
    api('PATCH','appStoreVersions/'+OLD_ID+'/relationships/build',{'data':{'type':'builds','id':TARGET_BUILD}})
    current=api('GET','appStoreVersions/'+OLD_ID)['data'];attached=api('GET','appStoreVersions/'+OLD_ID+'/relationships/build')['data']
    assert current['attributes']['versionString']=='1.0.40' and attached['id']==TARGET_BUILD
    status.update({'replaced':True,'state':current['attributes']['appStoreState'],'attachedBuildId':attached['id']});persist()
    subprocess.run(['python3','scripts/appstore_submit.py'],check=True)
    status['reviewSubmissionCompleted']=True;persist()
except Exception as e:
    status['error']=str(e);persist();raise
