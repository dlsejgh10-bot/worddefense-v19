/* Daily normal-game bounty. All rewards use the existing account save and reward path. */
(()=>{
 'use strict';
 const L=()=>window.WDLobby,OFFSET=9*3600000,DAY=86400000,UNLOCK_COUNT=10;
 const pool=[
  {id:'slime',name:'킹슬라임',vis:'v_slime_b',strength:1,stage:10},
  {id:'goblin',name:'킹고블린',vis:'v_goblin_b',strength:2,stage:30},
  {id:'golem',name:'킹골렘',vis:'v_golem_b',strength:3,stage:50},
  {id:'skeleton',name:'킹해골',vis:'v_skeleton_b',strength:4,stage:75}
 ];
 const day=now=>Math.floor((now+OFFSET)/DAY),nextReset=now=>(day(now)+1)*DAY-OFFSET;
 const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;};
 const account=()=>String(window.WDNet?.uid?.()||L()?._pf.ensureUid?.()||L()?.state.uid||'guest');
 let popup=null;const portraits=new Map(),countedKills=new WeakSet();
 function state(now=Date.now()){
  const s=L()?.state;if(!s)return null;const d=day(now),sharedTarget=pool[hash('bounty-target|'+d)%pool.length].id;
  const uid=account();
  if(!s.bounty||s.bounty.day!==d||(s.bounty.account&&s.bounty.account!==uid)){s.bounty={day:d,account:uid,target:sharedTarget,goal:1+hash(uid+'|goal|'+d)%3,kills:0,done:false,claimed:false};L()._pf.save(true);}
  if(!s.bounty.account){s.bounty.account=uid;L()._pf.save(true);}
  // Earlier local previews had a one-kill goal; retain their existing completion/claim.
  const b=s.bounty;b.goal=Math.max(1,Math.min(3,b.goal|0||1));b.kills=Math.max(0,Math.min(b.goal,b.kills|0||(b.done?b.goal:0)));
  // Same KST date, same target for every account. Preserve existing progress/claim on migration.
  if(b.target!==sharedTarget){b.target=sharedTarget;L()._pf.save(true);}
  if(!Number.isInteger(b.skBonus)){b.skBonus=b.claimed?0:hash(uid+'|skill-bonus|'+d)%20===0/* 12/11 사용자 지시: 스킬석 보너스 10% → 5% */?1+hash(uid+'|skill-count|'+d)%3:0;L()._pf.save(true);}
  if(typeof b.talkEligible!=='boolean'){b.talkEligible=hash(uid+'|bounty-talk|'+d)%100<50;b.talkId='BQ'+d+'_'+hash(uid).toString(16).padStart(8,'0');L()._pf.save(true);}
  return s.bounty;
 }
 const target=now=>pool.find(p=>p.id===state(now)?.target)||pool[0];
 const reward=(p=target(),b=state())=>Math.min(8000,Math.max(100,Math.round(8000*p.strength/4*b.goal/3/100)*100));
 function completed(){return Math.max(0,L()?._pf.pfS().bounty|0);}
 function noteKill(m,game,now=Date.now()){
  if(!m?.boss||m.wbBoss||!m.dead||game?.wb||game?.skillSandbox||window.WD_DIFFICULTY!=='normal')return false;
  const b=state(now),p=target(now);if(!b||b.done||m.vis!==p.vis||countedKills.has(m))return false;
  countedKills.add(m);
  b.kills=Math.min(b.goal,(b.kills|0)+1);
  if(b.kills>=b.goal){b.done=true;b.completedAt=now;L().pfAdd('bounty',1);}
  L()._pf.save(true);refresh();return true;
 }
 function claim(now=Date.now()){
  const b=state(now);if(!b||!b.done||b.claimed)return false;
  b.claimed=true;b.claimedAt=now;const p=target(now);
  // Persist credit and claim together before the acquisition animation can defer saving.
  const gold=reward(p,b),sk=b.skBonus||0;try{window.WDAcqTrack?.add({gold,sk},'bounty')}catch(e){}L().state.gold+=gold;L().state.skStone=(L().state.skStone||0)+sk;L()._pf.save(true);L()._att.renderTop();
  L()._acq.acqRw(sk?{gold,sk}:{gold});refresh();return true;
 }
 function portrait(p){
  if(portraits.has(p.id))return portraits.get(p.id);
  const sp=typeof SPR!=='undefined'&&SPR.mobs[p.vis];if(!sp?.c?.width)return '';
  const im=sp.c,probe=document.createElement('canvas');probe.width=im.width;probe.height=im.height;const g=probe.getContext('2d');g.drawImage(im,0,0);const px=g.getImageData(0,0,im.width,im.height).data;let l=im.width,t=im.height,r=0,b=0;
  for(let y=0;y<im.height;y++)for(let x=0;x<im.width;x++)if(px[(y*im.width+x)*4+3]>32){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}
  if(r<=l||b<=t)return '';
  const c=document.createElement('canvas');c.width=c.height=420;const q=c.getContext('2d'),w=r-l,h=b-t,k=Math.min(395/w,408/h);q.imageSmoothingQuality='high';q.drawImage(im,l,t,w,h,210-w*k/2,420-h*k,w*k,h*k);const uri=c.toDataURL();portraits.set(p.id,uri);return uri;
 }
 function timeText(now){let s=Math.max(0,Math.floor((nextReset(now)-now)/1000));const h=Math.floor(s/3600);s%=3600;return [h,Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':');}
 function refresh(){
  const b=state();if(!b)return;const p=target();document.querySelectorAll('.sb[data-k="bounty"] .ndot').forEach(e=>e.hidden=!(b.done&&!b.claimed));
  if(!popup?.isConnected)return;const el=popup.querySelector('.bty-sheet');if(!el)return;
  el.dataset.target=p.id;el.dataset.finalBoss=String(p.stage===75);el.dataset.state=b.claimed?'claimed':b.done?'ready':'hunting';
  el.querySelector('.bty-name').textContent=p.name;el.querySelector('.bty-gold-main b').textContent=reward(p,b).toLocaleString('ko-KR');const bonus=el.querySelector('.bty-bonus');bonus.hidden=!b.skBonus;bonus.querySelector('b').textContent='+'+(b.skBonus||0);el.querySelector('.bty-gold').classList.toggle('with-bonus',!!b.skBonus);el.querySelector('.bty-time b').textContent=timeText(Date.now());
  el.querySelector('.bty-progress').textContent=`처치 ${b.kills} / ${b.goal}`;
  const im=el.querySelector('.bty-portrait img'),src=portrait(p);if(src&&im.src!==src)im.src=src;
  const button=el.querySelector('.bty-claim');button.disabled=!b.done||b.claimed;button.textContent=b.claimed?'사냥 완료':'받기';el.querySelector('.bty-stamp').textContent=b.claimed?'사냥 완료':b.done?'처치 완료':'현상금';
 }
 function greet(){
  const tut=window.WDTut;
  if(!popup?.isConnected||!L()?._b146.loaded()||!tut?.bounty||tut.open||document.visibilityState==='hidden'||document.getElementById('wd-acq'))return false;
  const visible=e=>!!e&&getComputedStyle(e).display!=='none'&&e.getBoundingClientRect().height>0;
  if(!visible(popup)||!visible(document.getElementById('wdl')))return false;
  if([...document.querySelectorAll('#wdl-ov .mback')].filter(visible).some(e=>e!==popup))return false;
  const b=state(),p=target(),lines=window.WDBountyLines?.[p.id],id=b.talkId;
  if(!b.talkEligible||!lines?.length||tut.get(id)===3)return false;
  if(!Number.isInteger(b.talkIndex)||b.talkIndex<0||b.talkIndex>=lines.length){b.talkIndex=Math.floor(Math.random()*lines.length);L()._pf.save(true);}
  return tut.bounty(lines[b.talkIndex],id);
 }
 function open(){
  if(!L()||popup?.isConnected)return;state();const coin=L()._att.IMG.coin,ic=L()._pf.ic;
  popup=L().modal(`<div class="bty-sheet"><img class="bty-frame" src="bounty/assets/wanted-frame.png" alt=""><h2>현상금</h2><button class="x wd-x bty-close" data-act="close" aria-label="닫기">${ic('close')}</button><strong class="bty-wanted">WANTED</strong><i class="bty-rule"></i><div class="bty-portrait"><img alt="오늘의 일반게임 보스"><span class="bty-stamp">현상금</span></div><b class="bty-name"></b><b class="bty-progress"></b><div class="bty-gold"><span class="bty-gold-main"><img src="${coin}" alt="골드"><b></b></span><span class="bty-bonus" hidden><img src="${L()._att.IMG.skst}" alt="스킬석"><b></b></span></div><div class="bty-time">남은 시간 <b></b></div><button class="wd-btn green big bty-claim" data-press type="button">받기</button></div>`,{x:false,cls:'bounty-poster',dismiss:true,onclose(){popup=null;}});
  const current=popup;current.querySelector('.bty-close').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();L().closeModal(current);});
  popup.querySelector('.bty-claim').addEventListener('click',e=>{e.preventDefault();e.stopPropagation();claim();});refresh();greet();
 }
 window.WDBounty={open,state,target,pool,reward,claim,noteKill,completed,canUnlockHunter:()=>completed()>=UNLOCK_COUNT,day,nextReset,unlockCount:UNLOCK_COUNT};
 const nativeKill=killMob;killMob=function(m,how,src){const was=!!m?.dead,result=nativeKill.apply(this,arguments);if(!was&&m?.dead)noteKill(m,G);return result;};
 Object.assign(window.__wd,{killMob});
 setInterval(()=>{if(L()?._b146.loaded()){refresh();greet();}},1000);
})();
