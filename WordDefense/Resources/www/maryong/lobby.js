(()=>{'use strict';
const style=document.createElement('style');style.textContent=`
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed){background:url('maryong/assets/button-2.png') center/contain no-repeat!important;border:0!important;color:transparent!important;font-size:0!important;-webkit-text-stroke:0!important;text-shadow:none!important;box-shadow:none!important;width:calc(132*var(--u))!important;height:calc(52.5*var(--u))!important;overflow:visible!important;padding:0!important}
#wdl .wb-trigger[data-r="worldBoss"]>img{display:none!important}
#wdl .wb-trigger[data-r="worldBoss"]:before{display:none!important}
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed)>svg{visibility:hidden!important}
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed){animation:maryong-button-breathe 3.8s ease-in-out infinite!important;transform-origin:50% 55%;will-change:transform;backface-visibility:hidden;isolation:isolate}
@keyframes maryong-button-breathe{0%,100%{transform:translateZ(0) scale(1)}50%{transform:translateZ(0) scale(1.012)}}
#wdl .wb-trigger[data-r="worldBoss"].maryong-button-tear{animation:maryong-button-knock 1.15s cubic-bezier(.22,.7,.3,1)!important}
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed):after{content:'';position:absolute;inset:20% 7%;opacity:0;border:0!important;box-shadow:0 0 12px #70fff1;background:none;border-radius:40%;z-index:-1;pointer-events:none}
#wdl .wb-trigger[data-r="worldBoss"].maryong-button-tear:after{animation:maryong-button-glow .8s ease-out}
@keyframes maryong-button-tear{0%,100%{transform:translateZ(0) scale(1)}14%{transform:translateZ(0) scale(.99,1.01)}30%{transform:translateZ(0) scale(1.035,.99)}50%{transform:translateZ(0) scale(1.012,.995);animation-timing-function:cubic-bezier(.22,1,.36,1)}70%{transform:translateZ(0) scale(1.003,.999)}90%{transform:translateZ(0) scale(1.0003,1)}}
@keyframes maryong-button-glow{0%,100%{opacity:0}35%{opacity:.7}60%{opacity:.2}}
#wdl .wbx .wbx-boss.wbx-bw{aspect-ratio:339/289!important;height:63.7cqh!important;bottom:calc(30cqh - 1cqw)!important}
#wdl .wbx .wbx-hpf .wbx-hpbar .wbx-hpn{-webkit-text-stroke-color:#000!important;paint-order:stroke fill!important}
#wdl-wipe.game-entry.worldboss-entry:not(#_w),#wdl-wipe.game-entry.worldboss-exit:not(#_w){background:#161426!important;isolation:isolate}
#wdl-wipe.game-entry.worldboss-entry::before,#wdl-wipe.game-entry.worldboss-exit::before{content:'';position:absolute;inset:0;margin:auto;width:min(100%,calc(100vh * 941 / 1672));height:100%;background:url('maryong/assets/loading-selected.png') center/cover no-repeat!important;z-index:-1}
#wdl-wipe.game-entry.worldboss-entry #wdl-wipe-img,#wdl-wipe.game-entry.worldboss-exit #wdl-wipe-img{display:none!important}
#wdl .wbx .wbx-boss :is(.wbx-halo,.wbx-eye){display:none!important}
#wdl .wbx .wbx-boss:before{content:'';position:absolute;left:50%;bottom:-2%;width:88%;height:11%;transform:translateX(-50%);background:radial-gradient(ellipse,rgba(7,8,15,.56) 0%,rgba(7,8,15,.26) 48%,rgba(7,8,15,0) 73%);border-radius:50%;z-index:0;pointer-events:none}
#wdl .wbx.maryong-roar .wbx-stage{animation:none!important}
#wdl .wdl-app.maryong-impact{animation:maryong-screen-impact 1s linear!important}
#maryong-lobby-dim{position:fixed;inset:0;z-index:98;pointer-events:none;background:#060913;opacity:0}
#maryong-lobby-dim.on{animation:maryong-lobby-dim .95s ease-out}
@keyframes maryong-lobby-dim{0%,100%{opacity:0}9%{opacity:.28}30%{opacity:.19}65%{opacity:.08}}
@keyframes maryong-screen-impact{0%,100%{translate:0 0}1.5%{translate:-18px 9px}3.5%{translate:16px -10px}6%{translate:-13px 8px}10%{translate:10px -6px}16%{translate:-7px 4px}25%{translate:5px -3px}40%{translate:-3px 2px}60%{translate:1px -1px}82%{translate:0 0}}
#wdl .wbx.maryong-roar .wbx-boss.wbx-bw{animation:maryong-tab-attack 1.8s ease-in-out!important}
#wdl .wbx .maryong-flash{position:absolute;inset:0;background:#d8dcff;opacity:0;pointer-events:none;z-index:8}
#wdl .wdl-app.maryong-impact .maryong-flash{animation:maryong-tab-flash .32s ease-out!important}
@keyframes maryong-tab-shake{0%,100%{translate:0 0}18%{translate:-3px 1px}36%{translate:3px -2px}54%{translate:-2px 1px}72%{translate:2px 0}}
@keyframes maryong-tab-attack{0%,100%{transform:translateX(-50%) scale(1)}22%{transform:translateX(-50%) scale(1.045,.97)}48%{transform:translate(-50%,-5px) scale(.98,1.045)}}
@keyframes maryong-tab-flash{0%,100%{opacity:0}12%{opacity:.3}45%{opacity:.08}}
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed){filter:drop-shadow(0 0 1.5px rgba(112,255,241,.24))}
#wdl .wb-trigger[data-r="worldBoss"]:not(.wb-failed):after{display:none!important}
@keyframes maryong-button-knock{0%,100%{transform:translate3d(0,0,0) rotate(0)}18%{transform:translate3d(0,-7px,0) rotate(-2deg);filter:drop-shadow(0 0 2.5px rgba(112,255,241,.38))}35%{transform:translate3d(0,2px,0) rotate(2deg)}52%{transform:translate3d(0,-3px,0) rotate(-1.2deg)}72%{transform:translate3d(0,1px,0) rotate(.5deg);animation-timing-function:cubic-bezier(.22,1,.36,1)}90%{transform:translate3d(0,.1px,0) rotate(.04deg)}}
#wdl .wbx:not(.maryong-roar) .wbx-boss.wbx-bw{animation:maryong-lobby-breath 3.8s ease-in-out infinite!important;transform-origin:50% 100%}
@keyframes maryong-lobby-breath{0%,100%{transform:translateX(-50%) scale(1)}50%{transform:translateX(-50%) scale(1.012)}}

/* Failed season/run: static subdued arena; result content remains unchanged. */
#wdl .wbx.wbx-failed .wbx-stage{background:#16151d!important}
#wdl .wbx.wbx-failed .wbx-bg{filter:grayscale(.8) brightness(.48)!important}
#wdl .wbx.wbx-failed .wbx-boss.wbx-bw{animation:none!important;filter:saturate(.35) brightness(.6)}
#wdl .wbx.wbx-failed :is(.wbx-glow,.wbx-mist,.maryong-flash){display:none!important}
html body .mback.wb-run-failed:not(#_wbFailure):not(#_wbFailure2):not(#_wbFailure3){background:linear-gradient(rgba(12,13,23,.82),rgba(25,14,22,.90)),url('maryong/assets/loading-selected.png') center/cover no-repeat!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
`;document.head.appendChild(style);
const api=window.WDMaryongLobby={nextAt:0,attacks:0,sounds:0};let current=null,until=0;
const loadingArt=new Image();loadingArt.src='maryong/assets/loading-selected.png';api.loading=loadingArt.decode();api.loading.catch(e=>console.error('Maryong loading image',e));
const dim=document.createElement('i');dim.id='maryong-lobby-dim';dim.setAttribute('aria-hidden','true');document.body.appendChild(dim);
let button=null,buttonAt=0,buttonEnd=0;setInterval(()=>{const next=document.querySelector('#wdl .wdl-app[data-route="home"] .wb-trigger[data-r="worldBoss"]:not(.wb-failed)');if(button!==next){button=next;buttonAt=performance.now()+7000+Math.random()*4000;}if(!button||!WDLobby.open||document.hidden)return;const now=performance.now();if(buttonEnd&&now>=buttonEnd){button.classList.remove('maryong-button-tear');buttonEnd=0;}if(now>=buttonAt){button.classList.add('maryong-button-tear');buttonEnd=now+1200;buttonAt=now+7000+Math.random()*4000;}},150);
function attack(){if(!current||document.hidden||!WDLobby.open||(current.classList.contains('wbx-killed')||current.classList.contains('wbx-failed')))return false;const page=current,img=page.querySelector('.wbx-boss>img');if(!img)return false;img.src='maryong/assets/idle.webp';page.classList.remove('maryong-roar');void page.offsetWidth;page.classList.add('maryong-roar');until=performance.now()+2100;api.attacks++;const valid=()=>current===page&&WDLobby.open&&!document.hidden&&page.isConnected;setTimeout(()=>{if(valid()){img.src=window.WDMaryong?.poseURL('roar')||'maryong/assets/roar-selected-source.png';SFX.sample('maryongRoarBig',.5);}},350);setTimeout(()=>{if(!valid())return;dim.classList.remove('on');const app=page.closest('.wdl-app');app.classList.remove('maryong-impact');void page.offsetWidth;dim.classList.add('on');app.classList.add('maryong-impact');try{if(SFX.sample('maryongLightning',.22))api.sounds++;}catch(e){}},800);return true;}
api.attack=attack;
setInterval(()=>{const page=document.querySelector('#wdl .wdl-app[data-route="worldBoss"] .wbx');if(page!==current){current=page;until=0;api.nextAt=Infinity;api.introWait=performance.now();if(page){page.querySelector('.wbx-boss>img').src='maryong/assets/idle.webp';page.querySelector('.wbx-boss').setAttribute('aria-label','마룡');page.querySelector('.wbx-name').textContent='마룡';const flash=document.createElement('i');flash.className='maryong-flash';page.querySelector('.wbx-stage').appendChild(flash);}}if(!current||!WDLobby.open||document.hidden)return;const now=performance.now();if(until&&now>=until){current.classList.remove('maryong-roar');current.querySelector('.wbx-boss>img').src='maryong/assets/idle.webp';until=0;}if(api.introWait){const left=window.WBBGM?.introLeft?.();if(left!=null){const pg=current,d=Math.max(0,left*1000+740);api.nextAt=now+d+9000+Math.random()*6000;api.introWait=0;setTimeout(()=>{if(current===pg&&WDLobby.open&&!document.hidden)attack();},d);}else if(now-api.introWait>4000){api.nextAt=now;api.introWait=0;}}/* 12/09 첫 포효 = 전투 시작 버튼이 처음 '크게' 튕기는 박(도입부 끝 + 1.35초, 마디 첫 박)에 포효가 터지게. 포효 소리는 attack 뒤 0.35초에 시작, 파일 안에서 크게 터지는 데까지 약 0.26초(roar-big-selected.wav 측정) → attack = 도입부 끝 + 0.74초. 곡이 안 나오면(브금 끔) 4초 뒤 */if(now>=api.nextAt){attack();api.nextAt=now+9000+Math.random()*6000;}},150);
})();
