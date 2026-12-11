(()=>{'use strict';const R=window.WeekendRules;let screen,clockOffset=0,savedLobbyGain=null,resizeView=null,previewOpened=false,savedBuses=null,lobbyMusic=null;
const L=()=>window.WDLobby;
const state=()=>L()?.state;
const now=()=>Date.now()+clockOffset;
const clone=v=>JSON.parse(JSON.stringify(v||{}));
function notice(t){L()?._pf?.toast?.(t);}
function write(v){if(!state())throw Error('Game state is not loaded');state().weekend=clone(v);L()._att.save(true);}
function homeMusic(){
 if(!lobbyMusic){
  const music=lobbyMusic=new Audio('weekend/audio/music.mp3');
  music.loop=true;music.preload='auto';
  const nativePlay=music.play;
  music.play=function(...args){
   if(this!==lobbyMusic||screen?.dataset.mode==='game'||document.hidden||window.__wdAudioHeld)return Promise.reject(new DOMException('Home audio is inactive','AbortError'));
   if(window.__wdCanResumeAudio?.(lobbyContext)===false){lobbyResumePending=true;return Promise.reject(new DOMException('Home audio is interrupted','AbortError'));}
   return nativePlay.apply(this,args);
  };
 }
 return lobbyMusic;
}
let lobbyContext,lobbyResumePending=false;
function retryLobbyMusic(){
 if(!lobbyResumePending)return;
 if(!screen||screen.dataset.mode==='game'){lobbyResumePending=false;return;}
 if(document.hidden||document.visibilityState==='hidden'||window.__wdAudioHeld)return;
 resumeLobbyMusic();
}
try{
 navigator.audioSession?.addEventListener('statechange',retryLobbyMusic);
 window.__wdAudio?.addEventListener('statechange',retryLobbyMusic);
}catch(e){}
/* b174: stop the lobby BGM on every exit path. Pauses the existing element only (homeMusic() would create a new one). */
function pauseLobbyMusic(){lobbyResumePending=false;if(lobbyMusic){lobbyMusic.muted=true;lobbyMusic.pause();}try{if(lobbyContext&&lobbyContext.state==='running')lobbyContext.suspend();}catch(e){}}
function exitToLobby(){if(screen&&screen.dataset.mode!=='game')close();else pauseLobbyMusic();}
function playHomeMusic(){if(window.__wdCanResumeAudio?.(lobbyContext)===false){lobbyResumePending=true;return;}lobbyResumePending=false;const m=homeMusic(),settings=window.WDWeekendHost.audioSettings();m.muted=false;const mix=window.WeekendAudioMix,level=mix.musicLevel(settings,m.src,'home',window.AudioLevels);
 const AudioCtx=window.AudioContext||window.webkitAudioContext;
 if(AudioCtx && !m.weekendGainNode){try{
  lobbyContext??=new AudioCtx();lobbyContext.addEventListener('statechange',retryLobbyMusic);mix.connect(m,lobbyContext,lobbyContext.createMediaElementSource(m),level);
 }catch{ /* Use media element gain when Web Audio is unavailable. */ }}
 if(lobbyContext?.state==='suspended')lobbyContext.resume().catch(()=>{});
 mix.applyLevel(m,level);const request=m.play();window.weekendAudioInfo={status:'starting',owner:'host-entry-gesture'};request?.then(()=>{window.weekendAudioInfo={status:'playing',owner:'host-entry-gesture'}}).catch(e=>{window.weekendAudioInfo={status:e.name==='NotAllowedError'?'gesture-required':'error',error:String(e)}});}
function close(){lobbyResumePending=false;window.__wdWeekendAudioActive=false;if(lobbyMusic){lobbyMusic.pause();lobbyMusic.muted=true;lobbyMusic.weekendGainNode?.disconnect();lobbyMusic=null;lobbyContext?.close().catch(()=>{});lobbyContext=null;}const header=document.getElementById('wdl-top');if(header)header.style.visibility='';if(savedBuses&&window.__bgmX){for(const [key,gain]of Object.entries(savedBuses))if(window.__bgmX[key]?.gain)window.__bgmX[key].gain.value=gain;savedBuses=null;}if(screen){resizeView?.disconnect();resizeView=null;screen.remove();screen=null;document.getElementById('wdl-app')?.classList.remove('weekend-open');}if(savedLobbyGain!==null&&window.__bgmX?.L){window.__bgmX.L.gain.value=savedLobbyGain;savedLobbyGain=null;}refresh();}
function open(){if(!testUnlimited&&!R.calendar(now()).open){notice('불타는 주말은 금·토·일에 열려요');return}if(screen)return;
 window.__wdWeekendAudioActive=true;
 if(window.__bgmX)savedBuses=Object.fromEntries(Object.entries(window.__bgmX).filter(([,b])=>b?.gain).map(([key,b])=>[key,b.gain.value]));
 if(window.__bgmX?.L){savedLobbyGain=window.__bgmX.L.gain.value;window.__bgmX.L.gain.value=0;}if(window.__bgmX)for(const bus of Object.values(window.__bgmX))if(bus?.gain)bus.gain.value=0;
 playHomeMusic();
 screen=document.createElement('section');screen.id='wd-weekend-view';screen.setAttribute('role','dialog');screen.setAttribute('aria-label','불타는 주말');screen.setAttribute('aria-modal','true');
 const app=document.getElementById('wdl-app')||document.body,header=document.getElementById('wdl-top');
 const frame=document.createElement('iframe');frame.title='불타는 주말 리듬게임';frame.allow='autoplay';frame.src='weekend/index.html?v=20261205-fever1-safe-area&song=random';
 const safeQuery=new URLSearchParams(location.search),safeStyle=getComputedStyle(document.documentElement),safeTop=Math.max(Number(safeQuery.get('sat'))||0,parseFloat(safeStyle.getPropertyValue('--sat'))||0,window.__wdLiveSafe?.t||0,typeof SAFE!=='undefined'?SAFE.t:0),safeBottom=Math.max(Number(safeQuery.get('sab'))||0,window.__wdLiveSafe?.b||0,typeof SAFE!=='undefined'?SAFE.b:0);frame.src+='&sat='+Math.max(0,safeTop)+'&sab='+Math.max(0,safeBottom);const preview=new URLSearchParams(location.search).get('resultPreview');if(/^(127\.0\.0\.1|localhost)$/.test(location.hostname)&&['clear','failed'].includes(preview))frame.src+='&resultPreview='+preview;
 const nav=document.createElement('div');nav.className='subhead wd-weekend-nav';const exit=document.createElement('button');exit.className='wd-weekend-back';const arrow=document.createElement('img');arrow.src='weekend/home/assets/back-chevron-v48.webp';arrow.alt='';exit.append(arrow);exit.setAttribute('aria-label','뒤로가기');exit.setAttribute('data-press','');exit.onclick=e=>{e.stopPropagation();L()._pf.sfx?.('back');close();};nav.append(exit);screen.append(frame,nav);app.append(screen);app.classList.add('weekend-open');
 function fit(){if(!screen)return;if(screen.dataset.mode==='game'){screen.style.top='0px';return;}const a=app.getBoundingClientRect(),h=header?.getBoundingClientRect(),items=header?[...header.querySelectorAll('.pchip,.cur')].map(e=>e.getBoundingClientRect()).filter(r=>r.height>0):[];const bottom=items.length?Math.max(...items.map(r=>r.bottom))+5:(h?.bottom||a.top);screen.style.top=Math.max(0,bottom-a.top)+'px';}
 fit();if(typeof ResizeObserver!=='undefined'){resizeView=new ResizeObserver(fit);resizeView.observe(app);if(header)resizeView.observe(header);}

}
function claim(next,reward){const s=state();if(!s)throw Error('Account state missing');const fresh=R.claim(clone(s.weekend),now(),reward.stage);if(!fresh.ok)throw Error('Already claimed or locked');
 const cfg=window.WEEKEND_REWARDS?.rewards.find(r=>r.stage===reward.stage);if(!cfg?.confirmed||!['gold','gem','key','stone'].includes(cfg.type)||reward.type!==cfg.type||reward.amount!==cfg.amount)throw Error('Invalid reward');
 const previous={weekend:clone(s.weekend),gold:s.gold,gems:s.gems,keys:s.keys,enhStone:s.enhStone};
 s.weekend=fresh.state;
 try{L()._att.giveRw({[cfg.type]:cfg.amount},null,null,{src:'weekend'});L()._att.save(true);}catch(e){Object.assign(s,previous);L()._att.save(true);throw e;}
 L()._att.renderTop?.();refresh();
}
// b169 production: no test flags (TestFlight/practice builds follow the real calendar, energy 3, 2 entries/day). Only a local dev preview with ?weekendTest=1 unlocks.
const testUnlimited=false;   // b174 store release: dev preview flag removed (always the real calendar, energy and entry limit)
function fullTestEnergy(){if(testUnlimited&&state()&&state().en?.v!==30){state().en={...(state().en||{}),v:30,t:Date.now()};L()._att.renderTop?.();}}
function begin(token,options={}){fullTestEnergy();const s=state();if(!s)return{ok:false,reason:'게임 정보를 불러오는 중이에요'};if(s.weekend?.active?.token===token&&token)return{ok:true,token};L()._att.renderTop?.();const result=R.begin(clone(s.weekend),now(),token,{unlimitedEntries:testUnlimited,adExtra:!!options.adExtra});if(!result.ok)return result;const e=s.en,free=result.state.active.charged==='ad',cost=free?0:window.RankRewards.ENERGY_COST;if(!e||!Number.isFinite(e.v)||e.v<cost)return{ok:false,reason:`에너지가 부족해요 · 입장에 ${cost} 필요`};const previous=clone(s.weekend),before={...e};if(e.v>=30&&cost)e.t=Date.now();if(!testUnlimited)e.v-=cost;result.state.active.energyCost=testUnlimited?0:cost;s.weekend=result.state;try{L()._att.save(true);L()._att.renderTop?.();return{ok:true,token};}catch(error){s.weekend=previous;s.en=before;throw error;}}
function refund(token){const s=state(),active=s?.weekend?.active;if(!s||active?.token!==token)return;const cost=active.energyCost||0;s.weekend=R.refund(clone(s.weekend),now(),token);if(cost)s.en.v=Math.min(30,s.en.v+cost);L()._att.save(true);L()._att.renderTop?.();}
function complete(token,rank){const s=state();if(!s)throw Error('Account state missing');if(s.weekend?.lastResult?.token===token)return clone(window.RankRewards.normalizePending(s.weekend.lastResult));const result=R.finish(clone(s.weekend),now(),token);if(!result.ok)return null;const receipt={token,rank,rewards:window.RankRewards.roll(rank),granted:false};result.state.lastResult=receipt;
 // Count a completed real run once, independently of opening/collecting its reward.
 const previousWeekend=s.weekend,previousStats=s.stats;
 const nextStats={...(s.stats||{})},nextPf={...(nextStats.pf||{})};
 if(rank==='S')nextPf.danceS=Math.max(0,Number.isSafeInteger(nextPf.danceS)?nextPf.danceS:0)+1;
 nextStats.pf=nextPf;s.stats=nextStats;s.weekend=result.state;
 try{L()._att.save(true);}catch(error){s.weekend=previousWeekend;s.stats=previousStats;throw error;}
 return clone(receipt);}
function collect(token){const s=state(),receipt=s?.weekend?.lastResult;if(!receipt||receipt.token!==token||receipt.granted)return false;const previous={gold:s.gold,gems:s.gems,keys:s.keys,enhStone:s.enhStone};window.RankRewards.normalizePending(receipt);receipt.granted=true;try{const rw={};for(const item of receipt.rewards)rw[item.type]=item.amount;L()._att.giveRw(rw,null,null,{src:'weekend'});L()._att.save(true);L()._att.renderTop?.();return true}catch(error){Object.assign(s,previous);receipt.granted=false;throw error;}}

function setMode(mode){if(!screen)return;screen.dataset.mode=mode==='home'?'home':'game';if(mode!=='home')lobbyResumePending=false;if(mode==='home')playHomeMusic();else if(lobbyMusic){lobbyMusic.muted=true;lobbyMusic.pause();}const header=document.getElementById('wdl-top');if(header)header.style.visibility=mode==='home'?'':'hidden';const nav=screen.querySelector('.wd-weekend-nav');if(nav)nav.hidden=mode!=='home';if(mode!=='home')screen.style.top='0px';else{const app=document.getElementById('wdl-app'),items=header?[...header.querySelectorAll('.pchip,.cur')].map(e=>e.getBoundingClientRect()).filter(r=>r.height>0):[];screen.style.top=Math.max(0,(items.length?Math.max(...items.map(r=>r.bottom))+5:header?.getBoundingClientRect().bottom||0)-(app?.getBoundingClientRect().top||0))+'px';}}
window.WDWeekendHost={homeMusic,setMode,pauseMusic:pauseLobbyMusic,resumeMusic:resumeLobbyMusic,exitToLobby,isOpen:()=>!!screen,inGame:()=>!!screen&&screen.dataset.mode==='game',refreshBtn:refresh,now,testUnlimited,begin,refund,complete,collect,read:()=>{const value=clone(state()?.weekend);window.RankRewards.normalizePending(value.lastResult);return value;},write,claim,notice,close,audioSettings:()=>({master:window.__wdIOS?1:.6,bgm:window.__wd?.SET?.bgmOn===false?0:window.__wd?.SET?.bgmVol??state()?.set?.bgm??.5,sfx:window.__wd?.SET?.sfxOn===false?0:window.__wd?.SET?.sfxVol??state()?.set?.sfx??.75}),profile:()=>{const s=state()||{};return{nick:s.nick||'',gold:s.gold||0,gems:s.gems||0,energy:s.en?.v??0,avatar:s.avatar|0,frame:s.frame|0};},avatarHTML:(pi,fi)=>window.WDPF?.html?.(window.WDAv?.PORT?.[pi]?pi:4,Math.max(0,fi|0),'100%')||''};
function refresh(){const wb=document.querySelector('#wdl .home .dock>.wb-trigger');if(!wb)return;let button=document.querySelector('#wdl .home .wd-weekend-trigger');/* 12/12: 로비 오른쪽 줄로 옮겨져도 새로 안 만듦 (lobby-ui/lobby-v2.js) */const active=testUnlimited||R.calendar(now()).open;
 if(!active){button?.remove();return}if(!button){button=document.createElement('button');button.className='wd-weekend-trigger';button.setAttribute('aria-label','불타는 주말 입장');const icon=document.createElement('img');icon.src='weekend/assets/burning-weekend-entry.png';icon.alt='불타는 주말';button.append(icon);button.onclick=open;wb.before(button);}
 fullTestEnergy();const period=R.calendar(now()),snap=R.snapshot(state()?.weekend,now()),left=snap.entriesLeft;button.setAttribute('aria-label',period.launchWeek?'불타는 주말 입장, 이번 주 매일':'불타는 주말 입장, 금요일부터 일요일');button.title=`${period.launchWeek?'불타는 주말 · 이번 주 매일':'불타는 주말'} · 오늘 남은 입장 ${left}/${snap.entryLimit}`;
 if(testUnlimited&&!previewOpened&&typeof URLSearchParams!=='undefined'&&new URLSearchParams(location.search).get('weekend')==='1'&&!document.getElementById('wdl')?.hidden){previewOpened=true;requestAnimationFrame(open);}
}
const css=document.createElement('style');css.textContent=`#wdl .dock{position:relative}#wdl .wd-weekend-trigger{position:absolute;right:0;bottom:calc(100% + 7*var(--u));width:calc(66*var(--u));height:calc(66*var(--u));padding:0;border:0;background:none;cursor:pointer;filter:drop-shadow(0 2px 4px #001a33aa)}#wdl .wd-weekend-trigger img{width:100%;height:100%;object-fit:contain;transform-origin:50% 80%;animation:weekend-beat .5s linear infinite}#wdl .wd-weekend-trigger:active{transform:translateY(2px) scale(.97)}@keyframes weekend-beat{0%{transform:scale(1.09,.94)}18%{transform:translateY(-3%) scale(.98,1.04)}45%{transform:scale(1.025,.99)}75%,100%{transform:none}}@media(prefers-reduced-motion:reduce){#wdl .wd-weekend-trigger img{animation:none}}#wdl .weekend-open #wdl-top{background:#07142d!important}#wd-weekend-view{position:absolute;left:0;right:0;bottom:0;z-index:80;background:#061431;overflow:hidden}#wd-weekend-view iframe{position:absolute;inset:0;border:0;width:100%;height:100%;background:#061431}#wd-weekend-view .wd-weekend-nav{position:absolute;top:calc(2*var(--u));left:calc(9*var(--u));z-index:2;margin:0;padding:0;background:none}#wd-weekend-view .wd-weekend-nav[hidden]{display:none!important}#wd-weekend-view .wd-weekend-back{width:calc(40*var(--u));height:calc(40*var(--u));padding:0;border:0;background:none;box-shadow:none;cursor:pointer}#wd-weekend-view .wd-weekend-back img{width:100%;height:100%;object-fit:contain}`;document.head.append(css);
function resumeLobbyMusic(){if(!screen||screen.dataset.mode==='game'){lobbyResumePending=false;return;}try{const s=window.WDWeekendHost.audioSettings();if(!s||!(s.bgm>0)||window.__wdAudioHeld)return;if(window.__wdCanResumeAudio?.(lobbyContext)===false){lobbyResumePending=true;return;}if(lobbyContext&&lobbyContext.state==='suspended')lobbyContext.resume().catch(()=>{});playHomeMusic();}catch(e){}}
let calendarTimer;
function scheduleCalendarRefresh(){
  clearTimeout(calendarTimer);
  const at=now();
  const delay=R.calendar(at).nextReset-at;
  calendarTimer=setTimeout(()=>{
    refresh();
    scheduleCalendarRefresh();
  },Math.max(1,delay)+20);
}
function refreshOnResume(){
  if(document.hidden)return;
  refresh();
  scheduleCalendarRefresh();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden||document.visibilityState==='hidden')pauseLobbyMusic();
  else{resumeLobbyMusic();refreshOnResume();}
});
addEventListener('pagehide',pauseLobbyMusic);
addEventListener('pageshow',()=>{if(!document.hidden){resumeLobbyMusic();refreshOnResume();}});
for(const type of ['pointerdown','click'])window.addEventListener(type,e=>{if(screen&&screen.dataset.mode!=='game'&&e.target?.closest?.('#wdl-top'))close();},true);   /* b174: header profile/재화 = leave the weekend view */
setInterval(()=>{if(screen&&window.__bgmX)for(const bus of Object.values(window.__bgmX))if(bus?.gain)bus.gain.value=0;},100);
// The home view is attached lazily and may be rebuilt after the host initializes.
function watchHome(){
  const views=document.getElementById('wdl-views');
  if(views&&typeof MutationObserver!=='undefined'){
    const anchor='.dock > .wb-trigger';
    new MutationObserver(records=>{
      for(const record of records)for(const node of record.addedNodes){
        if(node.nodeType===1&&(node.matches(anchor)||node.querySelector(anchor))){
          refresh();
          return;
        }
      }
    }).observe(views,{childList:true,subtree:true});
  }
  refreshOnResume();
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',watchHome,{once:true});
else watchHome();

setInterval(refresh,15000);addEventListener('focus',refreshOnResume);
// Same-origin HTTP Date provides a coarse clock correction without writing a
// test record or sending account data. Bundled native files use the device clock.
if(/^https?:$/.test(location.protocol)){const sent=Date.now();fetch(location.href,{method:'HEAD',cache:'no-store'}).then(response=>{const date=Date.parse(response.headers.get('Date')||'');if(Number.isFinite(date))clockOffset=date+(Date.now()-sent)/2-Date.now();refreshOnResume();}).catch(()=>{});}
})();
