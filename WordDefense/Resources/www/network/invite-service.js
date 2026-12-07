/* Invitation ownership and once-only reward receipts live in the invite API. */
(() => {
  'use strict';
  const endpoint='https://asia-northeast3-word-defense-adbf8.cloudfunctions.net/inviteApi';
  let current=null,pending=null;
  const lobby=()=>window.WDLobby;

  async function request(action,data={}) {
    const net=window.WDNet;
    if(!net?._?.token)throw Error('서버 연결을 준비 중이에요.');
    const account=await net._.token();
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),15000);
    try {
      const response=await fetch(endpoint,{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+account.id},body:JSON.stringify({action,...data}),signal:controller.signal});
      const result=await response.json();
      if(!response.ok||result.error)throw Error(result.error?.message||'초대 요청을 처리하지 못했어요.');
      if((await net._.token()).uid!==account.uid)throw Error('계정이 변경됐어요. 다시 확인해 주세요.');
      return {...result,accountUid:account.uid};
    } catch(error) {
      if(error.name==='AbortError')throw Error('연결이 늦어지고 있어요. 다시 시도해 주세요.');
      throw error;
    } finally {clearTimeout(timeout);}
  }

  async function state() {
    if(pending)return pending;
    pending=request('state',{legacyUsed:!!lobby()?.state.inv?.used}).then(value=>{
      current=value;
      return value;
    }).finally(()=>{pending=null;});
    return pending;
  }

  async function receive(ids) {
    await window.WDNet.pull();
    for(const id of ids)lobby()?._att.claimInviteMail('srv_'+id);
  }

  async function redeem(code) {
    await state();
    const result=await request('redeem',{code});
    current={...current,used:result.used};
    await receive(['invite_code_'+result.accountUid]);
    return result;
  }

  async function claim() {
    const result=await request('claim');
    current={...current,progress:result.progress,claimed:result.claimed};
    await receive(result.claimed.map(step=>'invite_step_'+result.accountUid+'_'+step));
    return result;
  }

  window.WDInvNet={state,redeem,claim,current:()=>current,
    async progress(){return (await state()).progress;},
    reportWave30:result=>request('wave30',{result})};
})();
