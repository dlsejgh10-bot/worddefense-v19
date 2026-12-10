(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDRunDrops=api;})(typeof window==='object'?window:globalThis,function(){'use strict';
 // One independent draw per reward per 75-wave run. Boss slots carry twice
 // the weight of elite slots; ordinary monsters never participate.
 function slots(){const a=[];for(let w=1;w<=75;w++){
  const boss=w===75||(w%10===0&&w!==70),elite=w===70||(w%5===0&&!boss&&w<=70);
  if(!boss&&!elite)continue;
  for(const p of ['top','bot'])for(let i=1;i<=(w===70?10:1);i++)a.push(w+':'+p+':'+i);
 }return a;}
 const SLOTS=slots(),RATES=Object.freeze({gem:.01,stone:.01,sk:.01,key:.01,lotto:.03,relic:.005});
 const weight=s=>{const w=Number(s.split(':')[0]);return w===75||(w%10===0&&w!==70)?2:1;};
 const WEIGHTED=SLOTS.flatMap(s=>Array(weight(s)).fill(s));
 const BOSS_SLOTS=Object.freeze(SLOTS.filter(s=>weight(s)===2));
 // 12/10 사용자 지시 (드랍 규칙): 판당 최대 1개인 물품은 미리 넣어둠 → 보스(10~75웨) 중 하나가 들고 있음.
 // 여러 번 나올 수 있는 물품(골드·보석 기본 보상)은 보스·정예 잡을 때마다 추첨.
 const EARLY_BOSS=BOSS_SLOTS;   // 12/10 사용자 지시: 10~40 고정 아님 → 모든 보스(10~75웨) 중 하나
 // Basic monster rewards are independent of the unchanged per-run special rolls.
 // 34 elites, 12 bosses, 2 final bosses: E[gold]=2500, E[gems]=30.
 const BASIC=Object.freeze({eliteGold:74/187,bossGold:1,bossGem:2/7});
 function basicRoll(m,random=Math.random){
  if(!m||(!m.elite&&!m.boss))return[];
  const boss=!!m.boss,hard=(typeof G!=='undefined'&&G&&G.hard&&!G.wb)?2:1,mult=(boss?(Number(m.wave)===75?4:2):1)*hard,out=[];   /* 12/09 하드 = 재화 골드 2배 (노말 평균 2500 → 하드 5000) */
  if(boss||random()<BASIC.eliteGold)out.push({k:'gold',n:(1+Math.floor(random()*10))*10*mult});
  if(boss&&random()<BASIC.bossGem)out.push({k:'gem',n:random()<.5?5:10});
  return out;
 }
 function plan(random=Math.random,lotto=true,relicCount=(typeof window==='object'?window.WDLobby?.RELICS?.length:0)||0){const events=[];for(const k of Object.keys(RATES)){
  if(k==='lotto'&&!lotto)continue;
  if(k==='relic'){
   if(Number.isSafeInteger(relicCount)&&relicCount>0&&random()<RATES.relic)events.push({slot:EARLY_BOSS[Math.floor(random()*EARLY_BOSS.length)],k,n:1,ri:Math.floor(random()*relicCount)});
   continue;
  }
  if(random()<RATES[k])events.push({slot:EARLY_BOSS[Math.floor(random()*EARLY_BOSS.length)],k,n:k==='gem'?100:k==='sk'?1+Math.floor(random()*5):1});
 }return events;}
 function seeded(seed){let h=2166136261;for(const c of seed)h=Math.imul(h^c.charCodeAt(0),16777619);return()=>{h+=0x6D2B79F5;let t=h;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
 function install({getGame,wrap,spawn,flush}){
  function start(g){
   if(!g||g.wb||g.runDrops)return;
   const id=g.netGid||crypto.randomUUID(),d=g.runDrops={id,events:null,killed:{},basicSeen:{},seen:{},born:{},requesting:false,retryAt:0};g.basicDrops=true;
   if(!window.WDLotto?.enabled())d.events=plan(g.netGid?seeded('run-drops-v1:'+id):Math.random,false);
   else prepare(g);
  }
  async function prepare(g){const d=g.runDrops;if(!d||d.requesting||d.events)return;d.requesting=true;
   try{const b=await window.WDLotto.battleStart(d.id,g.netGid||null);d.id=b.id;d.events=b.events;d.uid=b.uid;drain(g);}
   catch(e){d.retryAt=performance.now()+15000;}finally{d.requesting=false;}
  }
  function drain(g){const d=g.runDrops;if(!d?.events)return;for(const e of d.events){
   const m=d.killed[e.slot],id=d.id+':'+e.k+':'+e.slot;if(!m||d.seen[id])continue;
   const group=d.events.filter(o=>o.slot===e.slot);d.seen[id]=true;spawn(g,e,m,{receiptId:id,battleId:d.id,slot:e.slot,uid:d.uid,special:true,offsetX:(group.indexOf(e)-(group.length-1)/2)*56});
  }if(g.over)flush(g);}
  wrap('newGame',o=>function(){const old=getGame();if(old&&!old.wb)flush(old);const r=o.apply(this,arguments);const g=getGame();queueMicrotask(()=>{if(getGame()===g)start(g);});return r;});
  window.addEventListener('pagehide',()=>{const g=getGame();if(g&&!g.wb)flush(g);});
  function killed(g,m){if(!g||g.wb||(!m.boss&&!m.elite)||!m.dropSlot)return;start(g);const d=g.runDrops;
   if(!d.basicSeen[m.dropSlot]){d.basicSeen[m.dropSlot]=true;
    const rewards=basicRoll({...m,wave:Number(m.dropSlot.split(':')[0])},seeded('basic-v1:'+d.id+':'+m.dropSlot));
    rewards.forEach((e,i)=>spawn(g,e,m,{receiptId:'basic-v1:'+d.id+':'+m.dropSlot+':'+e.k,offsetX:(i-(rewards.length-1)/2)*56}));
   }
   if(!d.killed[m.dropSlot])d.killed[m.dropSlot]={x:m.x,y:m.y};drain(g);}
  wrap('spawnMob',o=>function(q){const g=getGame();if(g&&!g.wb){start(g);if(q.boss||q.elite){
   const d=g.runDrops,p=g.netGid&&!window.WDCoop?.state().host?(q.portal==='top'?'bot':'top'):q.portal,key=q.wave+':'+p;
   q._dropSlot=key+':'+(d.born[key]=(d.born[key]||0)+1);
  }}const n=g?.mobs.length,r=o.apply(this,arguments);if(q._dropSlot){if(g?.mobs.length>n)g.mobs[g.mobs.length-1].dropSlot=q._dropSlot;
   else if(g?.netGid)killed(g,{boss:q.boss,elite:q.elite,wave:q.wave,dropSlot:q._dropSlot,x:80,y:240}); // Host killed it before this client's spawn; own reward still appears once.
  }return r;});
  return {kill:killed,
   update(g){if(!g||g.wb)return;start(g);const d=g.runDrops;if(!d.events&&performance.now()>=d.retryAt)prepare(g);},start};
 }
 return {SLOTS,BOSS_SLOTS,RATES,BASIC,basicRoll,WEIGHTED,weight,plan,seeded,install};
});
