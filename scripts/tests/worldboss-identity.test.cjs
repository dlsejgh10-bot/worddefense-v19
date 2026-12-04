const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'../../WordDefense/Resources/www');
const code=fs.readFileSync(path.join(root,'worldboss/identity.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
function setup(extra={}){const c={window:{},...extra};vm.createContext(c);vm.runInContext(code,c);return{api:c.window.WDWorldBoss,c};}
const clone=x=>JSON.parse(JSON.stringify(x));
test('regression: Maryong top 10 formerly unlocked Void Gaze; now it never does',()=>{
 const {api}=setup(),S={stats:{pf:{wbBest:0}}};api.migrate(S);api.applyRank(S,2,1,'maryong');
 const oldPredicate=S.stats.pf.wbBest>0&&S.stats.pf.wbBest<=10;
 assert.equal(oldPredicate,true);assert.equal(api.ownsLegacyPortrait(S),false);
 api.applyRank(S,3,1,'maryong');assert.equal(api.ownsLegacyPortrait(clone(S)),false);
});
test('Maryong portrait unlocks only from Maryong settled top 10, persists, and leaves Void Gaze untouched',()=>{
 const {api}=setup(),S={stats:{pf:{wbBest:1,wbRankP:{0:1}}}};api.migrate(S);
 assert.equal(api.ownsLegacyPortrait(S),true);assert.equal(api.ownsMaryongPortrait(S),false);
 api.applyRank(S,2,1,'void-gaze');assert.equal(api.ownsMaryongPortrait(S),false);
 api.applyRank(S,2,11,'maryong');assert.equal(api.ownsMaryongPortrait(S),false);
 api.applyRank(S,3,10,'maryong');assert.equal(api.ownsMaryongPortrait(S),true);
 assert.equal(api.bestRank(clone(S),'maryong'),10);assert.equal(api.ownsMaryongPortrait(clone(S)),true);assert.equal(api.ownsLegacyPortrait(S),true);
 const fresh={};api.migrate(fresh);api.applyRank(fresh,2,1,'maryong');assert.equal(api.ownsMaryongPortrait(fresh),true);assert.equal(api.ownsLegacyPortrait(fresh),false);
});
test('existing earned/equipped Void Gaze portrait survives recalculation and reload',()=>{
 for(const previous of [{wbBest:10},{wbRankP:{0:4}}]){const {api}=setup(),S={avatar:24,stats:{pf:previous},wb:{p:1,dmg:345,best:200,paid:0}};
  api.migrate(S);api.applyRank(S,2,99);api.recount(S.stats.pf);const saved=clone(S);
  assert.equal(api.ownsLegacyPortrait(saved),true);assert.equal(saved.avatar,24);assert.equal(api.state(saved).dmg,345);assert.equal(api.state(saved).paid,0);
 }
});
test('pre-list saves reconstruct earned portrait from actual settlement mail',()=>{
 const {api}=setup(),S={mails:[{id:'wb0',from:'월드보스',title:'월드 보스 격파 보상',lines:['누적 피해 123','9위 · 4–10등']} ]};
 assert.equal(api.ownsLegacyPortrait(S),true);assert.equal(S.stats.pf.wbRankByBoss.legacy[0],9);
});
test('QA unlockAll does not become a permanent portrait grant',()=>{
 const {api}=setup(),S={unlockAll:true,avatar:24,stats:{pf:{wbBest:1}}};api.migrate(S);S.unlockAll=false;assert.equal(api.ownsLegacyPortrait(S),false);
});
test('separate boss state never overwrites another boss and survives serialization',()=>{
 const {api}=setup(),S={wb:{p:2,dmg:777,ext:444,eu:2,ed:'today'}};api.migrate(S);
 const m=api.state(S),v=api.state(S,'void-gaze');v.dmg=123;v.p=2;
 assert.equal(m.dmg,777);assert.equal(m.ext,444);assert.equal(S.wbDaily.eu,2);
 const saved=clone(S);assert.equal(api.state(saved).dmg,777);assert.equal(api.state(saved,'void-gaze').dmg,123);
});
test('ranks are per boss and per season; shared achievements count receipts once',()=>{
 const {api}=setup(),S={stats:{pf:{wbRankP:{0:3},wbBest:3}}};api.migrate(S);
 api.applyRank(S,0,3,'legacy-worldboss');api.applyRank(S,2,1,'maryong');api.applyRank(S,2,2,'void-gaze');api.applyRank(S,2,5,'maryong');
 assert.equal(S.stats.pf.wbRankByBoss.maryong[2],1);assert.equal(S.stats.pf.wbRankByBoss['void-gaze'][2],2);assert.equal(S.stats.pf.wbTop100,3);
});
test('a run ending after season rollover credits its captured season only',()=>{
 const {api}=setup(),S={wb:{p:2,dmg:700,best:600,runs:2}};const w=api.state(S);api.archive(w);w.p=3;w.dmg=0;w.runs=0;
 const old=api.state(S,'maryong',2);old.dmg+=100;old.runs++;
 assert.equal(w.dmg,0);assert.equal(w.runs,0);assert.equal(old.dmg,800);assert.equal(old.runs,3);
 const saved=clone(S);assert.equal(api.state(saved,'maryong',2).dmg,800);assert.equal(api.state(saved).p,3);
});
test('ongoing Void Gaze season stays Void Gaze despite its Maryong presentation',()=>{
 const {api}=setup(),S={avatar:24,wb:{p:1,dmg:12345,best:10000,paid:0,eu:1,ed:'today'},stats:{pf:{wbBest:5,wbRankP:{0:5}}}};
 api.migrate(S);assert.equal(api.state(S).bossId,'void-gaze');assert.equal(api.state(S).dmg,12345);assert.equal(api.state(S).paid,0);assert.equal(S.wbDaily.eu,1);
 const run=api.prepareRun({period:1});assert.equal(run.bossId,'maryong');assert.equal(run.recordBossId,'void-gaze');
 api.applyRank(S,1,1,'maryong');assert.equal(api.ownsMaryongPortrait(S),false);assert.equal(api.ownsLegacyPortrait(S),true);
 const old=api.state(S,'maryong',1);api.archive(old);const next=api.state(S,'maryong',2);S.wb=next;
 assert.equal(next.dmg,undefined);assert.equal(next.bossId,'maryong');old.dmg+=55;assert.equal(next.dmg,undefined);assert.equal(old.dmg,12400);
 api.applyRank(S,2,10,'maryong');assert.equal(api.ownsMaryongPortrait(S),true);
 assert.equal(api.serverSeason(1),'s1');assert.equal(api.serverSeason(2),'maryong_s2');
});
test('local v1 migration removes legacy-season rank attribution from Maryong',()=>{
 const {api}=setup(),S={worldBossVersion:1,wb:{p:1,bossId:'maryong',dmg:77},worldBosses:{maryong:{p:1,bossId:'maryong',dmg:77}},stats:{pf:{legacyPortraits:{p24:true},wbRankByBoss:{maryong:{1:1,2:11}}}}};
 api.migrate(S);assert.equal(S.worldBossVersion,2);assert.equal(api.state(S).bossId,'void-gaze');assert.equal(api.state(S).dmg,77);assert.equal(api.bestRank(S,'maryong'),11);assert.equal(api.ownsMaryongPortrait(S),false);
 const saved=clone(S);api.migrate(saved);assert.equal(api.state(saved).dmg,77);assert.equal(api.ownsLegacyPortrait(saved),true);
});
test('v1 historical season archives survive migration before and after the first independent season',()=>{
 for(const current of [1,2]){const {api}=setup(),m={p:current,dmg:88,seasons:{0:{p:0,dmg:555,bossId:'maryong'}}},S={worldBossVersion:1,wb:m,worldBosses:{maryong:m},stats:{pf:{}}};api.migrate(S);assert.equal(api.state(S,'maryong',0).dmg,555);assert.equal(api.state(S,'maryong',0).bossId,'void-gaze');assert.equal(api.state(S,'maryong',current).dmg,88);}
});
test('retired/unknown bosses cannot start; ordinary battle remains ordinary',()=>{
 const {api}=setup();assert.equal(api.prepareRun(null),null);assert.equal(api.prepareRun({hp:10}).bossId,'maryong');
 assert.throws(()=>api.prepareRun({bossId:'void-gaze'}),/unavailable/);assert.throws(()=>api.prepareRun({bossId:'future-unregistered'}),/Unknown/);
 assert.equal(api.isMaryong({bossId:'void-gaze'}),false);assert.equal(api.isMaryong({bossId:'maryong'}),true);
});
test('season in flight retains receipt; future seasons have distinct server and mail keys',()=>{
 const {api}=setup();assert.equal(api.serverSeason(1),'s1');assert.equal(api.serverSeason(2),'maryong_s2');
 assert.equal(api.serverSeason(2,'void-gaze'),'s2');assert.notEqual(api.mailId(2),api.mailId(2,'void-gaze'));
 const S={wbPend:[{id:'wb0',p:0,dmg:55,cl:1}]};api.migrate(S);const q=S.wbPend[0];
 assert.equal(q.id,'wb0');assert.equal(q.cl,1);assert.equal(api.serverSeason(q.p,q.bossId),'s0');
});
test('actual claim code uses separate receipts, detects duplicates and preserves old claims',async()=>{
 const writes=[],receipts=new Map();const N={_:{token:async()=>({uid:'qa'}),dn:(a,b)=>a+'/'+b,encF:x=>x,REQ:x=>x,call:async(p,b)=>{
  if(p===':commit'){const w=b.writes[0],key=w.update.name;writes.push(key);if(receipts.has(key))throw{status:409};receipts.set(key,w.update.fields);return{};}
  const k=p.slice(1);if(receipts.has(k))return receipts.get(k);throw{status:404};
 }}};const {api,c}=setup({wbNet:()=>N});c.wbSid=api.serverSeason;
 const start=html.indexOf('async function wbClaim('),end=html.indexOf('async function wbDel(',start);vm.runInContext(html.slice(start,end),c);
 assert.equal(await c.wbClaim(2,'maryong'),true);assert.equal(await c.wbClaim(2,'void-gaze'),true);assert.equal(await c.wbClaim(2,'maryong'),false);
 assert.equal(await c.wbClaim(1,'maryong'),true);assert.equal(await c.wbClaim(1,'legacy-worldboss'),false);
 assert.ok(writes.includes('wb_claims/qa_maryong_s2'));assert.ok(writes.includes('wb_claims/qa_s2'));
});
test('actual score posting addresses the captured boss/season, including old pending scores',async()=>{
 const names=[],N={_:{token:async()=>({uid:'qa'}),dn:(a,b)=>a+'/'+b,encF:x=>x,REQ:x=>x,call:async(p,b)=>{names.push(b.writes[0].update.name);return{};}}};
 const S={wb:{p:3,dmg:900}}, {api,c}=setup({S,PORT:{4:{}},save:()=>{},wbNet:()=>N,wbMyNick:()=> '검수',wbNickFor:async()=> '검수',WB_RUN_MAX:100000000,WB_STEP:100000000});
 api.migrate(S);c.wbSid=api.serverSeason;const start=html.indexOf('async function wbPost('),end=html.indexOf('/* 11/22:',start);vm.runInContext(html.slice(start,end),c);
 await c.wbPost(2,55,55,'maryong');await c.wbPost(2,99,99,'legacy-worldboss');
 assert.deepEqual(names,['wb_scores/maryong_s2/entries/qa','wb_scores/s2/entries/qa']);
 assert.equal(api.state(S).dmg,900);assert.equal(api.state(S,'maryong',2).sp.dmg,55);assert.equal(api.state(S,'legacy-worldboss',2).sp.dmg,99);
});
test('damage traits resolve target boss identity, not a loaded Maryong animation module',()=>{
 const {c}=setup();vm.runInContext(fs.readFileSync(path.join(root,'hero-ui/boss-traits.js'),'utf8'),c);
 const t=c.window.WDBossTraits;assert.equal(t.data.id,'maryong');assert.equal(t.multiplier({wbBoss:true,wbBossId:'maryong'},9),.5);
 assert.equal(t.multiplier({wbBoss:true,wbBossId:'void-gaze'},8),2);assert.equal(t.multiplier({wbBoss:true,wbBossId:'other'},8),1);assert.equal(t.multiplier({},8),1);
});
test('Maryong pattern and break modules do nothing for another boss',()=>{
 const {c}=setup({G:{wb:{bossId:'void-gaze',strikes:[]}},drawTop:()=>{},cellRect:()=>{throw Error('must not enqueue');}});
 vm.runInContext(fs.readFileSync(path.join(root,'maryong/attacks.js'),'utf8'),c);vm.runInContext(fs.readFileSync(path.join(root,'maryong/break.js'),'utf8'),c);
 assert.equal(c.window.MaryongAttackModel.cast('x'),false);c.window.MaryongAttackModel.schedule(1);
 assert.equal(c.window.WDMaryongBreak.state(),null);assert.equal(c.G.wb.strikes.length,0);
});
