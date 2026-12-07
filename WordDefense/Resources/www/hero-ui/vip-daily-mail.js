(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDVipDailyMail=api;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 function issue({state:S,day,active,paid=false,gems=600,now=Date.now(),save}){
  if(!active||!Number.isSafeInteger(day)||Number(S.vipDay)>=day)return false;
  const id='vip_daily_'+day,old={mails:S.mails,day:S.vipDay,toast:S.vipToast};
  const mails=Array.isArray(S.mails)?S.mails:[],exists=mails.some(m=>m?.id===id);
  S.mails=exists?mails:mails.concat({id,kind:'vipDaily',paid:!!paid,from:'VIP 담당',title:'VIP 매일 보석',body:'오늘의 VIP 보석 600개가 도착했어요. 우편에서 받아 주세요.',rw:{gem:gems},t:now,got:0,read:0});
  // vipDay also records legacy direct grants: never clear it during migration.
  S.vipDay=day;S.vipToast=0;
  let ok=false;try{ok=save()===true;}catch(e){}
  if(!ok){for(const [key,value]of [['mails',old.mails],['vipDay',old.day],['vipToast',old.toast]]){if(value===undefined)delete S[key];else S[key]=value;}return false;}
  return !exists;
 }
 const isPaid=m=>!!m&&(m.kind==='iap'||m.kind==='vipDaily'||/^vip_daily_\d+$/.test(String(m.id||''))||m.paid===true);
 return {issue,isPaid};
});
