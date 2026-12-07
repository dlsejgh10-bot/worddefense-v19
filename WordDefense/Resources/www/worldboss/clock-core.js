/* Shared server/client schedule. This module never infers a death time from login time. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDWorldBossClock=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const DAY=86400000,KST=32400000,SETTLE=43200000,LIVE=14*DAY,FAIL_SETTLE=600000;
 const midnight=t=>(Math.floor((t+KST)/DAY)+1)*DAY-KST;
 const valid=c=>!!c&&c.v===1&&c.bossId==='maryong'&&Number.isInteger(c.p)&&c.p>=0&&c.p<400&&Number.isSafeInteger(c.ps)&&c.ps>0&&Number.isSafeInteger(c.killAt)&&c.killAt>=0&&(!c.killAt||c.killAt>=c.ps);
 function phase(c,now){
  if(!valid(c)||!Number.isFinite(now))throw Error('Invalid world boss server clock');
  let p=c.p,start=c.ps,killAt=c.killAt;const transitions=[];
  for(let i=0;i<400;i++){
   const end=start+LIVE;
   if(killAt){const next=killAt+SETTLE;if(now<next)return{idx:p,start,end:killAt,settle:1,settleEnd:next,next,killAt,transitions};transitions.push({p,start,killed:true,next});p++;start=next;killAt=0;continue;}
   if(now<end)return{idx:p,start,end,transitions};
   const settleEnd=end+FAIL_SETTLE,next=midnight(settleEnd);
   if(now<settleEnd)return{idx:p,start,end,settle:1,settleEnd,next,transitions};
   if(now<next)return{idx:p,start,end,done:1,wait:1,settleEnd,next,transitions};
   transitions.push({p,start,killed:false,next});p++;start=next;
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
  const timing={bossId:id,p:sc.idx,ps:sc.start,burned:false,cleared:!!sc.killAt,killAt:sc.killAt||0,nextStart:sc.killAt?sc.settleEnd:0};
  for(const[k,v]of Object.entries(timing))if(w[k]!==v){w[k]=v;changed=true;}
  if(S.wb!==w){S.wb=w;changed=true;}
  return{w,sc,changed,ahead:false};
 }
 // Enable only after server rules, clock bootstrap and both triggers have verified deployment receipts.
 return Object.freeze({enabled:true,DAY,KST,SETTLE,LIVE,FAIL_SETTLE,midnight,valid,phase,align});
});
