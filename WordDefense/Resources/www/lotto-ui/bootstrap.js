(function(){'use strict';
 let loading,popup,sound,backHooked=false,lastUnlocked,menuObserver;
 const enabled=()=>true;
 const unlocked=()=>{
  const sword=window.WDSword;
  return !!sword&&Array.from({length:9},(_,i)=>sword.info(i+1)).every(it=>Number.isFinite(it?.level)&&it.level>=1);
 };
 const menuStyle=document.createElement('style');menuStyle.textContent='#wdl .sb.wd-lotto-locked .sbi>img{filter:grayscale(.75) brightness(.52)!important}#wdl .sb.wd-lotto-locked>b{opacity:.65}#wdl .sb.wd-lotto-locked .sbi{position:relative}#wdl .wd-lotto-lock{position:absolute;right:0;bottom:0;width:16px!important;height:16px!important;display:grid;place-items:center;border:2px solid #332317;border-radius:5px;background:#ffebbc;color:#332317;z-index:3;overflow:hidden}#wdl .wd-lotto-lock svg{position:static!important;width:10px!important;height:10px!important;max-width:100%;max-height:100%}';document.head.append(menuStyle);
 function placePopup(){
  if(!popup||popup.element.hidden)return;
  const frame=document.querySelector('#wdl .wdl-app')?.getBoundingClientRect();
  if(!frame||frame.width<=0||frame.height<=0)return;
  const el=popup.element;el.style.setProperty('--lt-frame-width',(frame.width*.792)+'px');
  const box=el.querySelector('.lt-dialog').getBoundingClientRect();
  el.style.setProperty('--lt-x',Math.max(box.width/2+10,Math.min(innerWidth-box.width/2-10,frame.x+frame.width/2))+'px');
  el.style.setProperty('--lt-y',Math.max(box.height/2+10,Math.min(innerHeight-box.height/2-10,frame.y+frame.height/2))+'px');
 }
 function script(src){return new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=()=>{s.remove();reject(Error('로또 화면을 불러오지 못했어요.'));};document.head.append(s);});}
 async function load(){
  if(window.WDLottoUI&&window.WDLottoService)return;
  loading ||= (async()=>{
   let css=document.getElementById('wd-lotto-css');
   if(!css){css=document.createElement('link');css.id='wd-lotto-css';css.rel='stylesheet';css.href='lotto-ui/lotto.css?v=20261205-sword-unlock';document.head.append(css);}
   if(!window.WDLottoRules)await script('lotto-ui/lotto-rules.js');
   if(!window.WDLottoUI)await script('lotto-ui/lotto-ui.js?v=20261207-adacquire1');
   if(!window.WDLottoService)await script('lotto-ui/game-service.js?v=20261205-wb-elite1');
  })().catch(e=>{loading=null;throw e;});
  await loading;
 }
 async function show(){
  if(!enabled())return;
  mount();
  try{
   await load();
   if(!backHooked){
    const original=window.__wdBack;
    window.__wdBack=function(){
     if(popup&&!popup.element.hidden){
      const odds=popup.element.querySelector('.lt-odds-back');
      if(odds&&!odds.hidden)popup.closeOdds();else popup.hide();
      return true;
     }
     return original?original.apply(this,arguments):false;
    };
    backHooked=true;
   }
   if(!popup){
    sound=window.WDLottoUI.createPreviewSound();
    popup=window.WDLottoUI.createLottoPopup({service:window.WDLottoService(),sound,canOpen:unlocked,
     onAcquire:rw=>window.WDLobby._acq.acqRw(rw)});
   }
   const sfxVolume=window.WDLobby.state.set?.sfx??.75;
   sound.setVolume(sfxVolume);sound.setEnabled(sfxVolume>0);
   sound.unlock();
   const shown=popup.show();placePopup();await shown;placePopup();
  }catch(e){window.WDLobby?._pf.toast(e.message||'로또를 준비 중이에요.');}
 }
 function mount(){
  if(window.WDLobby)window.WDLobby._att.ACT.lottoOpen=show;
  const home=document.querySelector('#wdl .home'),col=home?.querySelector('.fside.l');
  if(!col)return;
  let button=home.querySelector('[data-act="lottoOpen"]');
  if(!enabled()){button?.remove();return;}
  if(!button){
   button=document.createElement('button');button.className='sb';button.dataset.act='lottoOpen';button.dataset.press='';button.setAttribute('aria-label','로또');
   button.innerHTML='<span class="sbi"><img class="lotto-button-art" src="lotto-ui/assets/lotto-menu-button-v2.webp" alt=""></span><b class="ol">로또</b>';
  }
  if(button.parentElement!==col)col.append(button);
  let menuImage=button.querySelector('.lotto-button-art');
  if(!menuImage){button.querySelectorAll('.lotto-frame,.lotto-symbol').forEach(im=>im.remove());menuImage=new Image();menuImage.className='lotto-button-art';menuImage.alt='';button.querySelector('.sbi').prepend(menuImage);}
  if(!menuImage.getAttribute('src')?.endsWith('lotto-menu-button-v2.webp'))menuImage.src='lotto-ui/assets/lotto-menu-button-v2.webp';
  // Keep the lottery in the native left stack, including cached home views.
  button.style.removeProperty('position');button.style.removeProperty('right');button.style.removeProperty('top');
  const open=unlocked();lastUnlocked=open;button.classList.toggle('wd-lotto-locked',!open);button.setAttribute('aria-disabled','false');button.setAttribute('aria-label',open?'로또':'로또 미리보기, 해금 조건 모든 속성검 +1 이상');button.title=open?'':'로또 미리보기 · 해금 조건: 모든 속성검 +1 이상';
  const icon=button.querySelector('.sbi'),badge=icon.querySelector('.wd-lotto-lock');
  if(open)badge?.remove();else if(!badge)icon.insertAdjacentHTML('beforeend','<i class="wd-lotto-lock" aria-hidden="true">'+window.WDLobby._pf.ic('lock')+'</i>');
 }
 function refreshUnlock(){if(enabled()&&unlocked()!==lastUnlocked)mount();}
 let battleService,pumping=false,wbRecoveryTimer;
 function recoverWorldbossWhenReady(){clearTimeout(wbRecoveryTimer);if(!localStorage.getItem('wd_lotto_wb_journal_v1'))return;if(!window.__wdStartupClosed){wbRecoveryTimer=setTimeout(recoverWorldbossWhenReady,250);return;}try{(battleService||=window.WDLottoService()).recoverWorldboss();}catch(e){}}
 const service=async()=>{await load();return battleService||=window.WDLottoService();};
 async function pumpDrops(){if(pumping)return;pumping=true;try{
  const S=window.WDLobby?.state;if(!S)return;recoverWorldbossWhenReady();
  for(const [id,f] of Object.entries(S.lottoDropPending||{})){
   try{const api=await service();if(f.kind==='resident')await api.residentCollect(f.dialogueId,f.uid);else await api.battleCollect(f.battleId,f.slot,f.uid);delete S.lottoDropPending[id];window.WDLobby._att.save(true);}catch(e){/* Durable receipt retries without minting another ticket. */}
  }
 }finally{pumping=false;}}
 window.WDLotto={enabled,unlocked,show,mount,refreshUnlock,
  worldbossKill(f){if(!window.WDLottoService)throw Error('로또를 준비 중이에요.');return (battleService||=window.WDLottoService()).worldbossKill(f);},
  async battleStart(id,roomId){return (await service()).battleStart(id,roomId);},
  async residentChoice(id){return (await service()).residentChoice(id);},
  queueResident(id,uid){const S=window.WDLobby?.state;if(!S||!uid)return false;S.lottoDropPending||={};S.lottoDropPending['resident:'+id]={kind:'resident',dialogueId:id,uid};if(!window.WDLobby._att.save(true))return false;pumpDrops();return true;},
  queueDrop(f){const S=window.WDLobby?.state;if(!S||!f.receiptId||!f.uid)return false;
   S.lottoDropPending||={};S.lottoDropPending[f.receiptId]={battleId:f.battleId,slot:f.slot,uid:f.uid};
   if(!window.WDLobby._att.save(true))return false;pumpDrops();return true;
  },pumpDrops,get popup(){return popup;}};
 setInterval(()=>{if(enabled())pumpDrops();},15000);window.addEventListener('online',pumpDrops);
 document.addEventListener('click',e=>{
  const target=e.target.closest?.('[data-act="lottoOpen"]');
  if(target&&!target.disabled){e.preventDefault();e.stopImmediatePropagation();show();}
 },true);
 const boot=()=>{
  if(window.WDLobby){window.WDLobby._att.ACT.lottoOpen=show;mount();recoverWorldbossWhenReady();}
  const views=document.getElementById('wdl-views');
  if(views&&!menuObserver){menuObserver=new MutationObserver(records=>{if(records.some(r=>r.target===views||r.target.matches?.('.view[data-vr="home"]')))mount();});menuObserver.observe(views,{childList:true,subtree:true});}
 };
 boot();window.addEventListener('load',boot,{once:true});window.addEventListener('wd-remote-config',boot);window.addEventListener('resize',()=>{mount();placePopup();});
})();
