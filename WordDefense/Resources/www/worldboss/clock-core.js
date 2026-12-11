/* Shared server/client schedule. This module never infers a death time from login time. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDWorldBossClock=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const DAY=86400000,KST=32400000,SETTLE=43200000,LIVE=14*DAY,FAIL_SETTLE=600000;
 // 12/08 v2 rules, active only from season `cut` (set on the server doc after the forced update):
 // 12/11 user decision: kill finished by 동네주민 (doc vk === that season p) -> next HP unchanged.
 // 7-day seasons, kill -> next HP x1.5, fail -> next HP x2/3 (no floor; 12/08 user decision), bosses rotate by `order`.
 // Without `cut` the schedule is identical to the original 14-day, fixed 5억 rules (old apps stay compatible).
 const LIVE2=10*DAY,   /* 12/10 사용자 지시: 새 규칙 기간 7일 → 10일 (서버·앱 같은 값) */ BASE_HP=500000000,HP_CAP=1e13,ID=/^[a-z][a-z0-9-]{1,31}$/;
 const midnight=t=>(Math.floor((t+KST)/DAY)+1)*DAY-KST;
 const optInt=(v,lo,hi)=>v==null||(Number.isSafeInteger(v)&&v>=lo&&v<=hi);
 const validOrder=o=>o==null||(Array.isArray(o)&&o.length>=1&&o.length<=16&&o.every(x=>typeof x==='string'&&ID.test(x)));
 const valid=c=>!!c&&c.v===1&&typeof c.bossId==='string'&&(c.order==null?c.bossId==='maryong':validOrder(c.order)&&c.order.includes(c.bossId))&&Number.isInteger(c.p)&&c.p>=0&&c.p<400&&Number.isSafeInteger(c.ps)&&c.ps>0&&Number.isSafeInteger(c.killAt)&&c.killAt>=0&&(!c.killAt||c.killAt>=c.ps)&&optInt(c.cut,0,399)&&optInt(c.hp,1,HP_CAP);
 const isNew=(c,p)=>c.cut!=null&&p>=c.cut;
 const liveOf=(c,p)=>isNew(c,p)?LIVE2:LIVE;
 const bossOf=(c,p)=>{if(!isNew(c,p))return p===c.p?c.bossId:'maryong';const o=c.order||['maryong'];return o[(p-c.cut)%o.length];};
 const nextHp=(c,p,hp,killed)=>!isNew(c,p+1)||p+1===c.cut?BASE_HP:killed&&c.vk===p?hp:killed?Math.min(HP_CAP,Math.round(hp*1.5)):Math.max(1,Math.round(hp*2/3));
 function phase(c,now){
  if(!valid(c)||!Number.isFinite(now))throw Error('Invalid world boss server clock');
  let p=c.p,start=c.ps,killAt=c.killAt,hp=isNew(c,c.p)&&c.hp?c.hp:BASE_HP;const transitions=[];
  for(let i=0;i<400;i++){
   const end=start+liveOf(c,p),bossId=bossOf(c,p);
   if(killAt){const next=killAt+SETTLE;if(now<next)return{idx:p,start,end:killAt,settle:1,settleEnd:next,next,killAt,hp,bossId,transitions};transitions.push({p,start,killed:true,next,hp,bossId});hp=nextHp(c,p,hp,true);p++;start=next;killAt=0;continue;}
   if(now<end)return{idx:p,start,end,hp,bossId,transitions};
   const settleEnd=end+(isNew(c,p)?SETTLE:FAIL_SETTLE),next=midnight(settleEnd);   /* 12/11 사용자 지시: 새 규칙 기수는 못 잡아도 정산 12시간 (잡았을 때와 같음) */
   if(now<settleEnd)return{idx:p,start,end,settle:1,settleEnd,next,hp,bossId,transitions};
   if(now<next)return{idx:p,start,end,done:1,wait:1,settleEnd,next,hp,bossId,transitions};
   transitions.push({p,start,killed:false,next,hp,bossId});hp=nextHp(c,p,hp,false);p++;start=next;
  }
  throw Error('World boss server clock exceeded supported seasons');
 }
 function align(S,c,now,identity){
  const sc=phase(c,now),old=S.wb;
  // Preserve unknown future local records; a stale response must never erase them.
  if(old?.p>sc.idx)return{w:old,sc,changed:false,ahead:true};
  const id=identity.recordBossId(sc.idx,identity.activeId),all=S.worldBosses??={};let w=all[id],changed=false;
  if(old?.p!=null&&old.p!==sc.idx){identity.archive(old);changed=true;}
  if(!w||w.p!==sc.idx){if(w?.p!=null)identity.archive(w);const seasons=w?.seasons||{};w=seasons[sc.idx]?{...seasons[sc.idx]}:{bossId:id,p:sc.idx,dmg:0,ext:0,best:0,runs:0};w.seasons=seasons;all[id]=w;changed=true;}
  const timing={bossId:id,p:sc.idx,ps:sc.start,burned:false,cleared:!!sc.killAt,killAt:sc.killAt||0,nextStart:sc.killAt?sc.settleEnd:0,mx:sc.hp};
  for(const[k,v]of Object.entries(timing))if(w[k]!==v){w[k]=v;changed=true;}
  if(S.wb!==w){S.wb=w;changed=true;}
  return{w,sc,changed,ahead:false};
 }
 // Enable only after server rules, clock bootstrap and both triggers have verified deployment receipts.
 return Object.freeze({enabled:true,DAY,KST,SETTLE,LIVE,LIVE2,FAIL_SETTLE,BASE_HP,HP_CAP,midnight,valid,liveOf,bossOf,nextHp,phase,align});
});
