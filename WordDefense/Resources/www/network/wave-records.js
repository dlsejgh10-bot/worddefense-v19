(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDWaveRecords=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const ELEMENTS=['물리','불','물','얼음','번개','바람','대지','독','빛','어둠'],GROUPS=[[0,1,2,3],[4,5],[6,7],[8,9,10]],KEY='wd_wave_record_queue_v2';
 let busy=false,again=false,queue=[];try{queue=JSON.parse(globalThis.localStorage?.getItem(KEY)||'[]');if(!Array.isArray(queue))queue=[];}catch(e){}
 const n=v=>Math.max(0,Math.min(9e12,Math.floor(+v||0)));
 const week=ms=>{const d=Math.floor((ms+32400000)/86400000);return d-((d+3)%7);};
 function snapshot(g){
  const stored=new Set([...(g.storage||[]),...(g.partnerStorage||[])]),seen=new Set(),units=[];
  for(const t of [...(g.towers||[]),...stored]){if(!t||seen.has(t))continue;seen.add(t);const group=GROUPS.findIndex(x=>x.includes(t.role));units.push({word:String(t.word||'대포').slice(0,24),tier:t.starterCannon?0:Math.min(6,n(t.len)),role:String(globalThis.__wd?.ROLES?.[t.role]?.name||'대포'),side:t.side==='partner'?'partner':'me',stored:stored.has(t)||!!t.stored,row:n(t.r),col:n(t.c),element:ELEMENTS[n(t.el)]||'물리',elementLevel:n(t.elLv),upgrade:t.starterCannon?n(t.cannonLevel):t.side==='partner'?null:n(g.upg?.[group])});if(units.length>=100)break;}
  return JSON.stringify({version:1,at:Date.now(),elapsedSeconds:n(g.t),gold:n(g.gold),accountGold:n(globalThis.WDLobby?.state?.gold),clover:n(g.stones),upgrades:(g.upg||[]).slice(0,4).map(n),units});
 }
 const allowed=g=>!!(g&&!g.wb&&!g.skillSandbox&&!g.omTest&&!globalThis.__wdIntro&&globalThis.WDNet?.on?.()&&(!globalThis.__wdQA||globalThis.WDNet.emu));
 function atWave(g,w){
  if(!allowed(g))return;if(w===1||!g._wdWaveRecord)g._wdWaveRecord={runId:Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,12),week:week(Date.now()),mode:globalThis.WD_DIFFICULTY==='hard'?'hard':'normal',snapshot75:'',gold75:0,capturedAt:0};
  if(w!==75||g._wdWaveRecord.snapshot75)return;const r=g._wdWaveRecord;r.snapshot75=snapshot(g);r.gold75=n(g.gold);r.capturedAt=JSON.parse(r.snapshot75).at;return enqueue(g,false);
 }
 function finish(g){if(!allowed(g))return;if(!g._wdWaveRecord)atWave(g,Math.max(1,n(g.wave)));return enqueue(g,!!g.over?.win&&g.wave>=75);}
 function persist(){try{globalThis.localStorage?.setItem(KEY,JSON.stringify(queue));}catch(e){}}
 const better=(a,b)=>!b||a.bestWave>b.bestWave||a.bestWave===b.bestWave&&a.cleared&&!b.cleared;
 async function enqueue(g,cleared){
  const N=globalThis.WDNet,r=g._wdWaveRecord;if(!r||!N?._)return;const s=globalThis.WDLobby?.state||{},record={uid:'',nick:String(s.nick||'').slice(0,40),build:String(N.build||'').slice(0,60),week:r.week,mode:r.mode,runId:r.runId,bestWave:Math.max(1,Math.min(75,n(g.wave))),cleared,gold75:r.gold75,snapshot75:r.snapshot75||snapshot(g)};/* 12/09: 75 전에 끝난 판도 마지막 배치를 남김 (관리 페이지 최고 웨이브 배치) */
  try{record.uid=(await N._.token()).uid;if(!record.uid)return;}catch(e){return;}
  record.score=record.bestWave*2+(record.cleared?1:0);const key=record.uid+':'+r.week+':'+r.mode,old=queue.find(x=>x.key===key),start=r.snapshot75?{...record,bestWave:75,cleared:false,score:150,capturedAt:r.capturedAt}:null;
  const item={key,record:better(record,old?.record)?record:old.record,start:!old?.start||start&&start.capturedAt>=old.start.capturedAt?start:old.start};queue=queue.filter(x=>x.key!==key);queue.push(item);queue=queue.slice(-8);persist();return flush();
 }
 async function write(path,r,shouldWrite){
  const N=globalThis.WDNet;for(let i=0;i<3;i++){let old;try{old=await N._.call(path,null,'GET');}catch(e){if(e.status!==404)throw e;}const prev=old?N._.dec({mapValue:{fields:old.fields||{}}}):null;if(!shouldWrite(r,prev))return;
   const update={name:N._.dn('wave_weeks',path.slice('/wave_weeks/'.length)),fields:N._.encF(r)},w={update,updateTransforms:[N._.REQ('updatedAt')],currentDocument:old?.updateTime?{updateTime:old.updateTime}:{exists:false}};
   try{await N._.call(':commit',{writes:[w]});return;}catch(e){if(e.status!==409)throw e;if(i===2)throw e;}
  }
 }
 async function flush(){
  const N=globalThis.WDNet;if(busy){again=true;return;}if(!N?._||!N.on()||globalThis.navigator?.onLine===false)return;busy=true;
  try{const a=await N._.token();for(const item of [...queue]){if(item.record.uid!==a.uid)continue;const base='/wave_weeks/w'+item.record.week+'_'+item.record.mode;
   if(item.start)await write(base+'/starts/'+a.uid,item.start,(r,p)=>!p||r.capturedAt>p.capturedAt);
   await write(base+'/entries/'+a.uid,item.record,better);queue=queue.filter(x=>x!==item);persist();
  }}catch(e){}finally{busy=false;if(again){again=false;setTimeout(flush,0);}}
 }
 if(globalThis.addEventListener){globalThis.addEventListener('online',flush);globalThis.addEventListener('visibilitychange',()=>{if(!document.hidden)flush();});setTimeout(flush,10000);}
 return {atWave,finish,flush,snapshot,week,better};
});
