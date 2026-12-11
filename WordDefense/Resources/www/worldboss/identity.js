/* Boss identity is independent of the current season and the player's portrait. */
(()=>{'use strict';
 const ACTIVE='maryong', COMPAT_SEASON=1;
 const traits={element:9,ccImmune:true,percentImmune:true,resistElement:9,resistMultiplier:.5,weakElement:8,weakMultiplier:2};
 const rewards=Object.freeze([['1등',10000,12],['2등',7500,10],['3등',6000,8],['4–10등',4000,6],['11–100등',2500,4],['상위 10%',1600,3],['상위 20%',1200,2],['상위 30%',900,2],['상위 50%',600,1],['상위 100%',300,1]].map(Object.freeze));
 const balance={maxHp:500000000,armor:200,rewards};
 /* 12/10 사용자 지시: 월보 속성별 보상. 보석은 지금 그대로, 열쇠 몫(열쇠 1 = 보석 300)을 속성별 물건으로 바꿈.
    보석 가치: 열쇠 300 · 강화석 500 · 스킬석 500 · 로또 40 · 골드 1,000 ≈ 38. 스킬석은 4–10등까지만 1–2개.
    칸 = [이름, 보석, 열쇠, 강화석, 스킬석, 골드, 로또] */
 const L=rewards.map(r=>r[0]),G=rewards.map(r=>r[1]);
 const mk=t=>Object.freeze(t.map((r,i)=>Object.freeze([L[i],G[i],...r])));
 const REW_TYPE=Object.freeze({
  key:rewards,
  gem:Object.freeze(rewards.map(r=>Object.freeze([r[0],r[1]+r[2]*300,0]))),   /* 12/11 사용자 지시: 빛 ≠ 어둠. 빛 = 열쇠 몫(열쇠 1 = 보석 300)을 보석으로 */
  /* 12/11 사용자 지시: 열쇠형 말고는 열쇠 0. 열쇠 몫(열쇠 1 = 보석 300)을 전부 그 속성 물건으로 바꿈 */
  stone:mk([[0,7],[0,6],[0,5],[0,4],[0,2],[0,2],[0,1],[0,1],[0,1],[0,1]]),
  lotto:mk([[0,0,0,0,48],[0,0,0,0,40],[0,0,0,0,33],[0,0,0,0,25],[0,0,0,0,15],[0,0,0,0,13],[0,0,0,0,8],[0,0,0,0,8],[0,0,0,0,4],[0,0,0,0,4]]),   /* 12/11 사용자 지시: 로또 1장 ≈ 골드 2,000 → 골드형 골드 ÷ 2,000 */
  gold:mk([[0,0,0,95000],[0,0,0,80000],[0,0,0,65000],[0,0,0,50000],[0,0,0,30000],[0,0,0,25000],[0,0,0,15000],[0,0,0,15000],[0,0,0,8000],[0,0,0,8000]]),
  sk:mk([[0,0,7],[0,0,6],[0,0,5],[0,0,4],[0,0,2],[0,0,2],[0,0,1],[0,0,1],[0,0,1],[0,0,1]])
 });
 /* 속성 번호(ELN): 0물리 1화염 2물 3얼음 4번개 5바람 6대지 7독 8빛 9어둠 */
 const EL_REW=Object.freeze(['gold','stone','lotto','sk','sk','lotto','stone','gold','gem','key']);
 const rewardsFor=el=>REW_TYPE[EL_REW[el]]||rewards;
 const catalog=Object.freeze({
  'void-gaze':Object.freeze({...balance,armor:50,id:'void-gaze',name:'공허의 시선',retired:true,traits:Object.freeze({...traits,id:'void-gaze',name:'공허의 시선'})}),
  'legacy-worldboss':Object.freeze({...balance,id:'legacy-worldboss',name:'월드 보스',retired:true}),
  maryong:Object.freeze({...balance,rewards:rewardsFor(traits.element),id:'maryong',name:'마룡',story:'어둠 속에서 깨어난 고대의 마룡.<br>모두의 힘을 모아야<br>쓰러뜨릴 수 있다.',retired:false,traits:Object.freeze({...traits,id:'maryong',name:'마룡'})})
 });
 const object=v=>v&&typeof v==='object'&&!Array.isArray(v);
 function get(id=ACTIVE){const c=catalog[id];if(!c)throw Error('Unknown world boss: '+id);return c;}
 function recordBossId(p,id=ACTIVE){get(id);return id===ACTIVE&&p!=null&&p<=COMPAT_SEASON?'void-gaze':id;}
 function migrate(S){
  const pf=(S.stats??={}).pf??={};
  if(!S.worldBossVersion){
   // Snapshot only pre-migration eligibility. QA unlockAll is never a grant.
   const best=pf.wbBest|0,oldRanks={...(object(pf.wbRankP)?pf.wbRankP:{})};
   const add=(p,r)=>{if(p>=0&&r>0)oldRanks[p]=oldRanks[p]>0?Math.min(oldRanks[p],r):r;};
   const fr=S.wb?.fr;if(fr)add(fr.p,fr.rank);
   for(const m of S.mails||[]){
    if(m?.bossId||m?.from!=='월드보스'||!['월드 보스 격파 보상','월드 보스 토벌 보상'].includes(m.title))continue;
    const match=/^(?:wb|wbf)(\d+)$/.exec(m.id||'');
    const rank=/([0-9]+)위/.exec(((m.lines||[]).join(' ')+' '+(m.body||'')).replace(/,/g,''));
    if(match&&rank)add(+match[1],+rank[1]);
   }
   const earned=!S.unlockAll&&((best>0&&best<=10)||Object.values(oldRanks).some(r=>r>0&&r<=10)||S.avatar===24);
   pf.legacyPortraits={...(object(pf.legacyPortraits)?pf.legacyPortraits:{}),...(earned?{p24:true}:{})};
   pf.wbRankByBoss={...(object(pf.wbRankByBoss)?pf.wbRankByBoss:{}),legacy:{...oldRanks}};pf.wbRankV=2;
   S.worldBosses=object(S.worldBosses)?S.worldBosses:{};
   if(!object(S.worldBosses[ACTIVE]))S.worldBosses[ACTIVE]=object(S.wb)?S.wb:{};
   if(!object(S.wbDaily))S.wbDaily={ed:S.wb?.ed,eu:S.wb?.eu||0};
   // Old queues retain their old server receipt keys; no second payout on upgrade.
   for(const it of S.wbPend||[])if(!it.bossId){it.bossId='legacy-worldboss';it.legacyReceipt=true;}
   S.worldBossVersion=1;
  }
  S.worldBosses=object(S.worldBosses)?S.worldBosses:{};
  if((S.worldBossVersion|0)<2){
   const m=S.worldBosses[ACTIVE];
   if(m?.p!=null&&m.p<=COMPAT_SEASON){
    const v=S.worldBosses['void-gaze'];
    if(!v)S.worldBosses['void-gaze']=m;
    else if(v!==m){for(const k of ['dmg','best','runs','ext'])v[k]=Math.max(v[k]||0,m[k]||0);for(const k of ['p','ps','paid','ed','eu','sp','fr','fs','cleared','killAt','nextStart'])if(m[k]!=null&&v[k]==null)v[k]=m[k];}
    delete S.worldBosses[ACTIVE];
   }
   if(m?.seasons)for(const [p,record]of Object.entries(m.seasons))if(+p<=COMPAT_SEASON){const v=S.worldBosses['void-gaze']??={bossId:'void-gaze'};if(v===m)record.bossId='void-gaze';else{(v.seasons??={})[p]={...record,bossId:'void-gaze'};delete m.seasons[p];}}
   const maps=pf.wbRankByBoss??={},ranks=maps[ACTIVE]||{};
   for(const [p,rank]of Object.entries(ranks))if(+p<=COMPAT_SEASON){const v=maps['void-gaze']??={};v[p]=v[p]>0?Math.min(v[p],rank):rank;delete ranks[p];}
   for(const it of S.wbPend||[])if(it.bossId===ACTIVE)it.bossId=recordBossId(it.p,it.bossId);
   S.worldBossVersion=2;
  }
  const id=recordBossId(S.wb?.p,S.wb?.bossId==='legacy-worldboss'?'legacy-worldboss':ACTIVE);
  S.wb=S.worldBosses[id]??={};S.wb.bossId=id;
  return S;
 }
 function state(S,id=ACTIVE,period){get(id);migrate(S);id=recordBossId(period??(id===ACTIVE?S.wb?.p:null),id);const w=S.worldBosses[id]??={};w.bossId=id;
  if(period!=null&&w.p==null){if(w.seasons?.[period])Object.assign(w,w.seasons[period]);w.p=period;}
  if(period!=null&&w.p!=null&&w.p!==period){const seasons=w.seasons??={};return seasons[period]??={bossId:id,p:period,dmg:0,best:0,runs:0};}
  return w;
 }
 function archive(w){if(w.p==null)return;const {seasons,...record}=w;(w.seasons??={})[w.p]={...record};}
 function ownsLegacyPortrait(S){migrate(S);return S.stats.pf.legacyPortraits?.p24===true;}
 function bestRank(S,id=ACTIVE){get(id);migrate(S);let best=0;for(const [p,rank]of Object.entries(S.stats.pf.wbRankByBoss?.[id]||{}))if(recordBossId(+p,id)===id&&rank>0&&(!best||rank<best))best=rank;return best;}
 function ownsMaryongPortrait(S){const rank=bestRank(S,'maryong');return rank>0&&rank<=10;}
 function recount(pf){
  const maps=pf.wbRankByBoss||{legacy:pf.wbRankP||{}},all={};let best=0,top=0;
  for(const [id,ranks]of Object.entries(maps))for(const [p,r]of Object.entries(ranks||{})){
   if(!(r>0))continue;const key=id==='legacy'?'s'+p:catalog[id]?serverSeason(p,id):id+':'+p;all[key]=all[key]>0?Math.min(all[key],r):r;
  }
  for(const r of Object.values(all)){if(r<=100)top++;if(!best||r<best)best=r;}
  pf.wbBest=best;pf.wbTop100=top;pf.wbTop100P=Object.keys(all).filter(k=>all[k]<=100);return pf;
 }
 function applyRank(S,p,rank,id=ACTIVE){get(id);migrate(S);id=recordBossId(p,id);if(!(rank>0))return;const pf=S.stats.pf,maps=pf.wbRankByBoss??={},ranks=maps[id]??={};const old=ranks[p];ranks[p]=old>0?Math.min(old,rank):rank;recount(pf);}
 // Season 1 is already live in build 86. Finish it on the original receipt/score
 // path so mixed app versions cannot split HP, ranks or issue a second reward.
 // All subsequent Maryong seasons and every new boss use a distinct namespace.
 function serverSeason(p,id=ACTIVE){get(id);p=Math.max(0,p|0);return id==='void-gaze'||id==='legacy-worldboss'||id===ACTIVE&&p<=COMPAT_SEASON?'s'+p:id+'_s'+p;}
 function mailId(p,id=ACTIVE,failed=false){return(failed?'wbf_':'wb_')+serverSeason(p,id);}
 function isMaryong(B){return !!B&&B.bossId===ACTIVE;}
 function prepareRun(run){if(!run)return null;const bossId=run.bossId||ACTIVE,c=get(bossId);if(c.retired||bossId!==ACTIVE)throw Error('World boss is unavailable: '+bossId);return{...run,bossId,recordBossId:recordBossId(run.period,bossId)};}
 window.WDWorldBoss=Object.freeze({rewardsFor,rewardTypes:REW_TYPE,elementRewards:EL_REW,activeId:ACTIVE,catalog,get,migrate,state,archive,recordBossId,ownsLegacyPortrait,bestRank,ownsMaryongPortrait,recount,applyRank,serverSeason,mailId,isMaryong,prepareRun});
})();
