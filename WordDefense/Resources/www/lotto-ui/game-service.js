(function(){'use strict';
 const day=()=>Math.floor((Date.now()+32400000)/86400000),clone=x=>JSON.parse(JSON.stringify(x));
 const fail=(message,code)=>Object.assign(Error(message),{code});
 function owner(){const l=window.WDLobby;if(!l?.state)throw fail('게임 정보를 준비 중이에요.');return l;}
 function wallet(){const l=owner();let a=l.state.lottoLocal;if(!a){const walletId='game-'+l._pf.ensureUid();a={v:1,walletId,tickets:l.state.lottoTickets||0,goldTotal:l.state.lottoCredited?.[walletId]||0,pending:null,lastAdDay:-1,claims:{},runs:{},collected:{},residents:{}};l.state.lottoLocal=a;if(!l._att.save(true)){delete l.state.lottoLocal;throw fail('저장 공간을 확인해주세요.');}}return a;}
 function commit(change){const l=owner(),before=wallet(),next=clone(before),result=change(next);l.state.lottoLocal=next;if(!l._att.save(true)){l.state.lottoLocal=before;throw fail('저장 공간을 확인해주세요. 보상 기록은 유지돼요.');}return result;}
 function state(){const a=wallet();return {tickets:a.tickets,pending:a.pending?clone(a.pending):null,goldTotal:a.goldTotal,adAvailable:a.lastAdDay!==day(),day:day(),nextAdAt:(day()+1)*86400000-32400000};}
 function ledger(){const a=wallet();owner()._lotto.applyTotal(a.walletId,a.goldTotal-(a.pending?.gold||0));}
 async function ready(unlock=false){if(!window.WDConnection||!await window.WDConnection.ensure())throw fail('인터넷 연결을 확인해주세요.','offline');if(unlock&&!window.WDLotto.unlocked())throw fail('모든 속성검 +1 이상이면 로또를 열 수 있어요.','locked');}
 function trim(map,limit,keep){const keys=Object.keys(map);for(const key of keys.slice(0,Math.max(0,keys.length-limit)))if(key!==keep)delete map[key];}
 const WB_JOURNAL='wd_lotto_wb_journal_v1';
 const identity=()=>owner().state.lottoLocal?.walletId||'game-'+owner()._pf.ensureUid();
 function journal(){try{const j=JSON.parse(localStorage.getItem(WB_JOURNAL)||'{}');return j&&typeof j==='object'&&!Array.isArray(j)?j:{};}catch(e){return {};}}
 function worldbossKill(f){
  const {battleId,slot,bossId,period}=f;
  if(typeof battleId!=='string'||!/^worldboss-[A-Za-z0-9-]{8,80}$/.test(battleId)||!/^wb:[1-5]$/.test(slot)||!Number.isFinite(f.roll)||f.roll<0||f.roll>=1)throw fail('월드보스 드랍 정보를 확인해주세요.');
  const uid=identity(),key=uid+':'+battleId+':'+slot,j=journal(),saved=owner().state.lottoLocal?.runs[battleId]?.elites?.[slot];
  const entry=j[key]||{uid,battleId,slot,bossId,period,roll:f.roll};
  if(!saved){j[key]=entry;try{localStorage.setItem(WB_JOURNAL,JSON.stringify(j));}catch(e){/* Main wallet save may still succeed. */}}
  const a=wallet(),prior=a.runs[battleId];
  if(prior&&prior.kind!=='worldboss')throw fail('월드보스 판 정보를 확인해주세요.');
  if(!prior?.elites?.[slot])commit(n=>{const r=n.runs[battleId]||={id:battleId,kind:'worldboss',bossId,period,createdAt:Date.now(),elites:{}};const won=entry.roll<.1;r.elites[slot]={won,paid:won,at:Date.now()};if(won)n.tickets++;trim(n.runs,64,battleId);});
  const remaining=journal();delete remaining[key];try{if(Object.keys(remaining).length)localStorage.setItem(WB_JOURNAL,JSON.stringify(remaining));else localStorage.removeItem(WB_JOURNAL);}catch(e){/* A saved result safely makes replay a no-op. */}
  const result=wallet().runs[battleId].elites[slot];return {won:result.won,receiptId:battleId+':'+slot,battleId,slot,uid:wallet().walletId};
 }
 function recoverWorldboss(){const uid=identity();for(const f of Object.values(journal()))if(f?.uid===uid)try{worldbossKill(f);}catch(e){/* Keep the journal until storage recovers. */}}
 window.WDLottoService=function(){recoverWorldboss();let adBusy=false;return {
  async state(){await ready();ledger();return state();},
  async open({requestId}){await ready(true);if(typeof requestId!=='string'||requestId.length<8||requestId.length>100)throw fail('로또를 다시 열어주세요.');const a=wallet();if(a.claims[requestId])throw fail('이미 받은 결과예요. 로또를 다시 열어주세요.');if(!a.pending){if(a.tickets<1)throw fail('보유한 로또가 없어요.','no-tickets');const prize=window.WDLottoRules.draw();commit(n=>{n.tickets--;n.goldTotal+=prize.gold;if(!Number.isSafeInteger(n.goldTotal))throw fail('보상 정보를 확인해주세요.');n.pending={id:requestId,rank:prize.rank,gold:prize.gold,committed:true,openedAt:Date.now()};});}ledger();return {...state(),receipt:clone(wallet().pending)};},
  async claim({receiptId}){await ready();const a=wallet(),receipt=a.pending?.id===receiptId?a.pending:a.claims[receiptId];if(!receipt)throw fail('당첨 결과를 확인해주세요.');if(a.pending?.id===receiptId)commit(n=>{n.claims[receiptId]={...n.pending,claimedAt:Date.now()};n.pending=null;trim(n.claims,128,receiptId);});ledger();return {...state(),receiptId,gold:receipt.gold,delivered:true};},
  async battleStart(requestId,roomId){await ready();const id=roomId?'coop-'+roomId:'solo-'+requestId;let run=wallet().runs[id];if(!run){const random=roomId?window.WDRunDrops.seeded('run-drops-v1:'+roomId):Math.random;run={id,events:window.WDRunDrops.plan(random,true),createdAt:Date.now()};commit(n=>{n.runs[id]=run;trim(n.runs,64,id);});}return {...clone(run),uid:wallet().walletId};},
  worldbossKill,recoverWorldboss,
  async battleCollect(battleId,slot,uid){await ready();const a=wallet();if(uid&&uid!==a.walletId)throw fail('계정을 다시 확인해주세요.');const run=a.runs[battleId];if(run?.kind==='worldboss'){if(!run.elites?.[slot]?.won||!run.elites[slot].paid)throw fail('드랍 정보를 확인해주세요.');return {tickets:a.tickets,collected:true,battleId,slot};}if(!run?.events.some(e=>e.k==='lotto'&&e.slot===slot))throw fail('드랍 정보를 확인해주세요.');if(!a.collected[battleId])commit(n=>{n.collected[battleId]=Date.now();n.tickets++;trim(n.collected,512,battleId);});return {tickets:wallet().tickets,collected:true,battleId};},
  async residentChoice(dialogueId){await ready();if(!/^[A-Za-z][A-Za-z0-9_]{0,79}$/.test(dialogueId))throw fail('대화를 다시 확인해주세요.');if(!wallet().residents[dialogueId])commit(n=>{n.residents[dialogueId]={lotto:Math.random()<.5,collected:false};});return {...clone(wallet().residents[dialogueId]),uid:wallet().walletId};},
  async residentCollect(dialogueId,uid){await ready();const a=wallet();if(uid&&uid!==a.walletId)throw fail('계정을 다시 확인해주세요.');if(!a.residents[dialogueId]?.lotto)throw fail('대화 보상을 확인해주세요.');if(!a.residents[dialogueId].collected)commit(n=>{n.residents[dialogueId].collected=true;n.tickets++;});return {tickets:wallet().tickets,collected:true};},
  async watchAd(){await ready();if(adBusy)throw fail('광고 보상을 확인 중이에요.');if(wallet().lastAdDay===day())throw fail('오늘 광고 보상을 이미 받았어요.','daily-limit');const ads=window.WDAdsNative;const uid=wallet().walletId;adBusy=true;try{const result=ads?.available?.()?await ads.showRewarded('lotto'):{rewarded:true,stub:true};if(result?.rewarded!==true)return {...state(),rewarded:false,message:'광고 시청이 완료되지 않았어요.'};if(wallet().walletId!==uid)throw fail('계정이 바뀌었어요. 로또를 다시 열어주세요.');if(wallet().lastAdDay===day())throw fail('오늘 광고 보상을 이미 받았어요.','daily-limit');commit(n=>{n.lastAdDay=day();n.tickets++;});window.dispatchEvent(new Event('wd-rewarded-ad-complete'));return {...state(),rewarded:true};}finally{adBusy=false;}},
  get uid(){return wallet().walletId;}
 };};
})();
