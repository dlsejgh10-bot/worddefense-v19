/* Once-only shop reunion; the normal NPC dialogue presents the lines. */
(() => {
  'use strict';
  const id='shopReunionV1',reward={gem:50};
  const lobby=()=>window.WDLobby;
  const save=()=>{try{return lobby()?._att.save(true)===true;}catch(e){return false;}};
  function progress(){const p=lobby()?.state.welcomeAI;if(!p?.firstPlayed)return null;return p.shopReunion||(p.shopReunion={next:0,rewarded:false});}
  function beforeLine(index){
    const p=progress();if(!p||p.rewarded)return false;
    const old=p.next;p.next=Math.max(old,index+1);
    if(!save()){p.next=old;return false;}return true;
  }
  function finish(){
    const L=lobby(),S=L?.state,p=progress();if(!p)return false;
    if(p.rewarded||S.tut?.[id]===3)return true;
    const oldGold=S.gems,oldNext=p.next,oldDone=S.tut?.[id],oldRewarded=p.rewarded;
    S.tut=S.tut||{};S.tut[id]=3;S.gems=(S.gems||0)+reward.gem;try{window.WDAcqTrack?.add({gem:reward.gem},'tut')}catch(e){}p.next=2;p.rewarded=true;
    if(!save()){
      S.gems=oldGold;p.next=oldNext;p.rewarded=oldRewarded;
      if(oldDone===undefined)delete S.tut[id];else S.tut[id]=oldDone;return false;
    }
    try{L._att.renderTop();L._acq.acqRw({...reward});}catch(e){}
    return true;
  }
  window.WDShopGreeting={beforeLine,finish,next:()=>progress()?.next||0};
})();
