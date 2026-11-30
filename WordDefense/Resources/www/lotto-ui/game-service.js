(function(){'use strict';
 const ENDPOINT='https://asia-northeast3-word-defense-adbf8.cloudfunctions.net/lottoApi';
 const pause=ms=>new Promise(r=>setTimeout(r,ms));
 function endpoint(){
  const n=window.WDNet;
  return n?.emu?`http://${n.emuHost||'127.0.0.1'}:5001/${n.cfg.projectId}/asia-northeast3/lottoApi`:ENDPOINT;
 }
 function ledger(s,uid){
  if(!Number.isSafeInteger(s.goldTotal)||s.goldTotal<0)throw Error('보상 정보를 확인하지 못했어요.');
  // Pending prize is committed on the server. Present it locally only after acknowledgement.
  const total=s.goldTotal-(s.pending?.gold||0);
  window.WDLobby._lotto.applyTotal(uid,total);
 }
 window.WDLottoService=function(){
  let lastUid=null,adBusy=false;
  async function call(action,data={}){
   if(['open','beginAd'].includes(action)&&!window.WDLotto?.unlocked())throw Error('모든 유물 Lv.1 이상이면 로또를 열 수 있어요.');
   const auth=await window.WDNet._.token();
   if(!auth?.uid||!auth.id)throw Error('계정 정보를 확인하지 못했어요.');
   const r=await fetch(endpoint(),{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+auth.id},
    body:JSON.stringify({action,...data}),signal:AbortSignal.timeout(20000)});
   const j=await r.json().catch(()=>({}));
   if(!r.ok||j.error)throw Object.assign(Error(j.error?.message||'서버 연결을 확인해주세요.'),{code:j.error?.code});
   const current=await window.WDNet._.token();
   if(current.uid!==auth.uid)throw Error('계정이 바뀌었어요. 로또를 다시 열어주세요.');
   lastUid=auth.uid;
   return {data:j,uid:auth.uid};
  }
  return {
   async state(){const {data,uid}=await call('state');ledger(data,uid);return data;},
   async open({requestId}){const {data,uid}=await call('open',{requestId});ledger(data,uid);return data;},
   async claim({receiptId}){const {data,uid}=await call('claim',{receiptId});ledger(data,uid);return data;},
   async battleStart(requestId,roomId){return (await call('battleStart',{requestId,roomId})).data;},
   async battleCollect(battleId,slot,uid){if(uid&&(await window.WDNet._.token()).uid!==uid)throw Error('계정을 다시 확인해주세요.');return (await call('battleCollect',{battleId,slot})).data;},
   async residentChoice(dialogueId){return (await call('residentChoice',{dialogueId})).data;},
   async residentCollect(dialogueId,uid){if(uid&&(await window.WDNet._.token()).uid!==uid)throw Error('계정을 다시 확인해주세요.');return (await call('residentCollect',{dialogueId})).data;},
   async watchAd({requestId}){
    if(adBusy)throw Error('광고 보상을 확인 중이에요.');
    const ads=window.WDAdsNative;
    if(!ads?.available?.()||ads.supportsSSV!==true)throw Error('광고를 준비 중이에요. 잠시 후 다시 시도해주세요.');
    adBusy=true;
    try{
     const {data,uid}=await call('beginAd',{requestId,platform:window.WDRemote.app()?.platform});
     const intent=data.ad;
     if(!intent?.nonce||intent.uid!==uid)throw Error('광고 정보를 확인하지 못했어요.');
     const result=await ads.showRewarded('lotto',{userId:uid,customData:intent.nonce,adUnit:intent.adUnit});
     if(result?.rewarded!==true){
      // No grant on dismiss, no fill, errors, timeout or VIP/client callback bypass.
      return {rewarded:false,tickets:data.tickets,message:'광고 시청이 완료되지 않았어요.'};
     }
     window.dispatchEvent(new Event('wd-rewarded-ad-complete'));
     for(const delay of [0,1500,2500,4000,6000,10000]){
      if(delay)await pause(delay);
      const {data:s,uid:current}=await call('state');
      if(current!==uid)throw Error('계정이 바뀌었어요. 로또를 다시 열어주세요.');
      ledger(s,uid);
      if(s.adAvailable===false||s.tickets>data.tickets)return {...s,rewarded:true};
     }
     return {rewarded:false,tickets:data.tickets,message:'광고 보상을 확인 중이에요. 잠시 후 로또를 다시 열어주세요.'};
    }finally{adBusy=false;}
   },
   get uid(){return lastUid;}
  };
 };
})();
