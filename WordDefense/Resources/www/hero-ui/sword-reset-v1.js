/* Update compensation mail: issue once, reset only after explicit acceptance. */
(function(root){
  'use strict';
  const campaign='light-sword-reset-next-update-v1';
  const lightSwordKey='7'; // Element 8 (빛), stored at el - 1.
  function create({state,table,save,now=Date.now}){
    // Snapshot this campaign's cost table when the client initializes.
    const costs=table.map(e=>Object.freeze({...e}));
    function quote(swords=state().swords){
      let gold=0,stone=0; const levels={};
      for(const [key,sword] of Object.entries(swords||{}).filter(([key])=>key===lightSwordKey)){
        const lv=sword?.lv;
        if(!Number.isInteger(lv)||lv<0||lv>costs.length)throw Error('강화 단계를 확인해주세요.');
        levels[key]=lv;
        let g=0,t=0;
        for(let i=0;i<lv;i++){const e=costs[i];if(!(e.rate>0&&e.rate<=100))throw Error('환급표 오류');g+=e.gold*100/e.rate;t+=e.stone*100/e.rate;}
        gold+=Math.ceil((g-1e-7)/100)*100;stone+=Math.ceil(t-1e-7);
      }
      return {gold,stone,levels};
    }
    const isMail=m=>!!(m&&m.campaign===campaign&&m.rw?.swordReset===1);
    function claim(m,accepted){
      const s=state();
      if(!accepted||!isMail(m)||!(s.mails||[]).includes(m))return null;
      if(m.got||s.swordResetClaims?.[campaign])return null;
      const rw=quote();
      for(const k of ['gold','enhStone'])if(!Number.isSafeInteger(s[k])||s[k]<0)throw Error('보유 재화를 확인해주세요.');
      if(!Number.isSafeInteger(s.gold+rw.gold)||!Number.isSafeInteger(s.enhStone+rw.stone))throw Error('환급 수량을 확인해주세요.');
      const old={swords:s.swords,gold:s.gold,stone:s.enhStone,claims:s.swordResetClaims,got:m.got,read:m.read};
      const at=now();
      s.swords={...s.swords};
      if(s.swords[lightSwordKey])s.swords[lightSwordKey]={...s.swords[lightSwordKey],lv:0};
      s.gold+=rw.gold;s.enhStone+=rw.stone;try{window.WDAcqTrack?.add({gold:rw.gold,stone:rw.stone},'swreset')}catch(e){}
      s.swordResetClaims={...old.claims,[campaign]:{at,gold:rw.gold,stone:rw.stone,levels:rw.levels}};
      m.got=at;m.read=m.read||at;
      let ok=false;try{ok=save(true)===true;}catch(e){}
      if(!ok){s.swords=old.swords;s.gold=old.gold;s.enhStone=old.stone;s.swordResetClaims=old.claims;m.got=old.got;m.read=old.read;throw Error('저장하지 못했어요. 초기화하지 않았으니 다시 받아주세요.');}
      return rw;
    }
    const draft=()=>({id:campaign,campaign,kind:'swreset',from:'운영진',title:'빛 속성검 초기화권',body:'받기 후 수락하면 빛 속성검의 강화가 초기화되고 골드와 강화석이 환급됩니다.',rw:{swordReset:1},t:now(),got:0,read:0});
    function issue(){
      const s=state();if(s.mailSeed?.[campaign]||s.swordResetClaims?.[campaign])return false;
      const mails=Array.isArray(s.mails)?s.mails:[],existing=mails.find(m=>isMail(m));
      const oldMails=s.mails,oldSeed=s.mailSeed;
      s.mails=existing?mails:[...mails,draft()];s.mailSeed={...oldSeed,[campaign]:1};
      let ok=false;try{ok=save(true)===true;}catch(e){}
      if(!ok){s.mails=oldMails;s.mailSeed=oldSeed;return false;}
      return !existing;
    }
    return Object.freeze({campaign,isMail,quote,claim,draft,issue,autoSend:true,rounding:{gold:100,stone:1,mode:'ceil-per-sword'}});
  }
  root.WDSwordResetFactory={create};
  if(typeof module==='object')module.exports={create};
})(typeof window==='object'?window:globalThis);
