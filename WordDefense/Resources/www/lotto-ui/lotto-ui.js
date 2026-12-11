(function(){'use strict';
/* Independent UI component. Random draws and currency mutations belong to service. */
const LOTTO_TOTAL=window.WDLottoRules.TOTAL;
const LOTTO_RANKS=window.WDLottoRules.RANKS;
const assetURL=name=>new URL('lotto-ui/assets/'+name,document.baseURI).href;
const requestId=()=>globalThis.crypto.randomUUID?.()||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('');
// Receipts opened before the payout update retain their already-committed amount.
const PREVIOUS_GOLD=[3000000,500000,300000,80000,30000,1000];
function validateReceipt(r){
 if(!r||r.committed!==true||typeof r.id!=='string'||!r.id||!Number.isInteger(r.rank)||r.rank<1||r.rank>6||(r.gold!==LOTTO_RANKS[r.rank-1].gold&&r.gold!==PREVIOUS_GOLD[r.rank-1]))throw Error('당첨 결과를 확인하지 못했어요. 다시 열어주세요.');
 return r;
}
function createLottoPopup({service,container=document.body,onAcquire=()=>{},sound={},onClose=()=>{},canOpen=()=>true}){
 if(!service?.state||!service.open||!service.claim||!service.watchAd)throw Error('Lotto service adapter required');
 const root=document.createElement('div');root.className='lt-root';root.hidden=true;
 root.innerHTML=`<section class="lt-dialog" role="dialog" aria-modal="true" aria-label="행운의 로또" tabindex="-1">
 <img class="lt-frame" src="${assetURL('frame.webp')}" alt="">
 <button class="lt-button lt-close" data-lotto-close aria-label="닫기"><img src="${assetURL('close.webp')}" alt=""></button>
 <div class="lt-count"><img src="${assetURL('lotto-icon.webp')}" alt=""><span>보유 로또 <b data-count>—</b>개</span></div>
 <div class="lt-status" role="status" aria-live="polite"></div><i class="lt-halo"></i><i class="lt-rays" aria-hidden="true"></i>
 <button class="lt-ticket" aria-label="로또 열기" data-lotto-ticket><div class="lt-float"><div class="lt-impact"><img src="${assetURL('ticket.webp')}" alt=""><span class="lt-label">로또</span><div class="lt-shine"><i></i></div><div class="lt-flash" aria-hidden="true"></div></div></div></button>
 <div class="lt-stars" aria-hidden="true">${[[16,30,4],[79,31,3],[21,49,3],[77,49,4],[48,24,2],...Array.from({length:18},(_,i)=>[18+(i*19)%64,29+(i*7)%24,1.2+(i%3)*.6])].map(([x,y,s])=>`<i class="lt-star" style="--x:${x}%;--y:${y}%;--s:${s}%"></i>`).join('')}</div>
 <button type="button" class="lt-hint" data-lotto-claim>탭하여 수령</button>
 <button class="lt-button lt-open" data-lotto-open aria-label="로또 1개 열기"><img src="${assetURL('open.webp')}" alt=""><img class="lt-lock-plate" src="${window.__V19A?.['btn_w_gray.webp']||new URL('runtime-images/1fc44428ea7d653251a3176b.webp',document.baseURI).href}" alt=""><span class="lt-lock-text"><b>모든 속성검 +1 이상</b></span></button>
 <button class="lt-button lt-ad" data-lotto-ad aria-label="광고보기, 로또 1개 얻기"><img src="${assetURL('ad.webp')}" alt=""></button>
 <button class="lt-button lt-odds-button" data-lotto-odds aria-label="확률보기"><img src="${assetURL('odds.webp')}" alt=""></button>
 <div class="lt-odds-back" hidden><section class="lt-odds-panel" role="dialog" aria-modal="true" aria-label="로또 당첨 확률"><h3>당첨 확률</h3><table><thead><tr><th>등수</th><th>확률</th></tr></thead><tbody>${LOTTO_RANKS.map(r=>`<tr><td>${r.rank}등</td><td>${(r.weight/LOTTO_TOTAL*100).toFixed(r.rank===1?9:6)}%</td></tr>`).join('')}</tbody></table><button data-odds-close>확인</button></section></div>
 </section>`;
 container.append(root);
 const $=s=>root.querySelector(s),dialog=$('.lt-dialog'),ticket=$('.lt-ticket'),label=$('.lt-label'),status=$('.lt-status'),odds=$('.lt-odds-back');
 let phase='closed',tickets=0,receipt=null,openRequest=null,visible=false,generation=0,adBusy=false,adAvailable=true,claimBusy=false,lastFocus=null,destroyed=false;
 let nextAdAt,adDayTimer,adDayRead;
 const animations=new Set(),presented=new Set(),events=[];
 const adText=()=>adAvailable?'광고보상 오늘 0/1':'광고보상 오늘 1/1';
 function syncAdButton(){ $('[data-lotto-ad]').disabled=!visible||adBusy||!adAvailable||['loading','opening','claiming','requesting'].includes(phase); }
 function setAdDay(next){
  clearTimeout(adDayTimer);
  nextAdAt=Number.isFinite(next)?next:undefined;
  const delay=nextAdAt-Date.now();
  if(visible&&delay>0)adDayTimer=setTimeout(refreshAdDay,delay+20);
 }
 async function refreshAdDay(){
  if(!visible||document.hidden||adBusy||adDayRead||!Number.isFinite(nextAdAt))return;
  if(nextAdAt>Date.now()){setAdDay(nextAdAt);return;}
  const read=Promise.resolve().then(()=>service.state()),epoch=generation;
  adDayRead=read;
  try{
   const current=await read;
   if(adDayRead!==read||epoch!==generation||!visible)return;
   const previous=adText();
   adAvailable=current.adAvailable!==false;
   if(status.textContent===previous)status.textContent=adText();
   syncAdButton();setAdDay(current.nextAdAt);
  }catch(e){/* A later foreground or connection event can retry the read. */}
  finally{if(adDayRead===read)adDayRead=null;}
 }
 const emit=(type,detail={})=>{events.push({type,at:performance.now(),...detail});if(events.length>80)events.shift();root.dispatchEvent(new CustomEvent('lotto:'+type,{detail}));};
 function setPhase(next){phase=next;root.dataset.phase=next;dialog.classList.toggle('lt-opening',next==='opening');dialog.classList.toggle('lt-ready',next==='revealed');dialog.classList.toggle('lt-claiming',next==='claiming');dialog.classList.toggle('lt-locked',next==='locked');
  const locked=!canOpen(),openButton=$('[data-lotto-open]');openButton.classList.toggle('lt-condition',locked);dialog.classList.toggle('lt-relic-locked',locked);openButton.setAttribute('aria-label',locked?'해금 조건: 모든 속성검 +1 이상':'로또 1개 열기');
  if(visible&&!['closed','loading','error'].includes(next)&&!status.textContent)status.textContent=adText();
  $('[data-lotto-open]').disabled=!visible||adBusy||!canOpen()||!['idle','empty'].includes(next)||tickets<1;
  syncAdButton();
  ticket.disabled=!visible||adBusy||(!canOpen()&&next!=='revealed')||!['idle','revealed'].includes(next);$('[data-lotto-claim]').disabled=adBusy||next!=='revealed';ticket.setAttribute('aria-label',next==='revealed'?`${receipt.rank}등, 탭하여 수령`:'로또 열기');emit('phase',{phase:next});
 }
 function updateCount(n){if(!Number.isInteger(n)||n<0)throw Error('보유 수량을 확인하지 못했어요.');tickets=n;$('[data-count]').textContent=n;}
 const fail=e=>{status.textContent=e?.message||'잠시 후 다시 시도해주세요.';};
 function animate(node,keyframes,options){if(matchMedia('(prefers-reduced-motion: reduce)').matches)options={...options,duration:1,delay:0};const a=node.animate(keyframes,options);animations.add(a);a.finished.finally(()=>animations.delete(a)).catch(()=>{});return a;}
 function cancelEffects(){for(const a of animations)a.cancel();animations.clear();sound.stop?.();$('.lt-shine').style.opacity='0';}
 async function reveal(r,epoch){
  if(epoch!==generation||!visible)return;
  setPhase('opening');emit('reveal-start',{receiptId:r.id});
  const body=$('.lt-impact'),shine=$('.lt-shine'),band=$('.lt-shine i'),halo=$('.lt-halo'),flash=$('.lt-flash'),rays=$('.lt-rays');
  label.textContent='로또';dialog.classList.remove('lt-rank');
  const motion=animate(body,[
   {transform:'translateY(0) scale(1) rotate(0)'},
   {transform:'translateY(8px) scale(.90,.85) rotate(-3deg)',offset:.19,easing:'cubic-bezier(.8,0,1,.4)'},
   {transform:'translateY(-12px) scale(1.13,1.09) rotate(2deg)',offset:.30,easing:'cubic-bezier(.12,.8,.2,1)'},
   {transform:'translateY(3px) scale(.975,1.025) rotate(-.7deg)',offset:.51},
   {transform:'translateY(-2px) scale(1.015,.99) rotate(.2deg)',offset:.74},
   {transform:'translateY(0) scale(1) rotate(0)'}
  ],{duration:900,easing:'ease-out'});
  animate(shine,[{opacity:0},{opacity:1,offset:.08},{opacity:1,offset:.8},{opacity:0}],{duration:280,delay:145});
  animate(band,[{transform:'translateX(-100%) rotate(18deg)'},{transform:'translateX(650%) rotate(18deg)'}],{duration:270,delay:145,easing:'cubic-bezier(.65,0,.2,1)'});
  animate(flash,[{opacity:0},{opacity:.95,offset:.12},{opacity:.65,offset:.32},{opacity:0}],{duration:300,delay:170});
  animate(halo,[{opacity:0,transform:'translateY(-13%) scale(.45)'},{opacity:1,transform:'translateY(-13%) scale(1.28)',offset:.28},{opacity:.35,offset:.6},{opacity:0,transform:'translateY(-13%) scale(1.5)'}],{duration:850,delay:135});
  animate(rays,[{opacity:0,transform:'scale(.5) rotate(-12deg)'},{opacity:.85,transform:'scale(1.1) rotate(0deg)',offset:.2},{opacity:0,transform:'scale(1.35) rotate(12deg)'}],{duration:700,delay:180});
  const flip=animate(label,[{opacity:1},{opacity:0,offset:.65},{opacity:0}],{duration:280,fill:'forwards'});
  sound.play?.('open');emit('sound',{name:'open'});
  try{await flip.finished;}catch{return;}
  if(epoch!==generation||!visible)return;
  flip.cancel();label.textContent=r.rank+'등';dialog.classList.add('lt-rank');
  animate(label,[{opacity:0,transform:'translate(-50%,-50%) rotate(-15deg) scale(1.6)'},{opacity:1,transform:'translate(-50%,-50%) rotate(-15deg) scale(.91)',offset:.30},{transform:'translate(-50%,-50%) rotate(-15deg) scale(1.06)',offset:.58},{opacity:1,transform:'translate(-50%,-50%) rotate(-15deg) scale(1)'}],{duration:420,easing:'cubic-bezier(.18,.85,.3,1)'});
  for(const [i,n]of [...root.querySelectorAll('.lt-star')].entries()){
   const dx=(i%2?1:-1)*(12+(i*7)%36),dy=18+(i*11)%45;
   animate(n,[{opacity:0,transform:'translate3d(0,-5px,0) scale(.05)'},{opacity:1,transform:'translate3d(0,0,0) scale(1.3)',offset:.16},{opacity:.75,transform:'translate3d(0,0,0) scale(.65)',offset:.5},{opacity:0,transform:`translate3d(${dx}px,${dy}px,0) scale(0)`}],{duration:540+(i%4)*90,delay:(i*43)%330,easing:'ease-out'});
  }
  try{await motion.finished;}catch{return;}
  if(epoch===generation&&visible){setPhase('revealed');emit('revealed',{receiptId:r.id,rank:r.rank});}
 }
 async function show(){
  if(destroyed)throw Error('Destroyed popup');if(visible)return;
  visible=true;document.documentElement.classList.add('wd-lotto-visible');const epoch=++generation;lastFocus=document.activeElement;root.hidden=false;status.textContent='';/* 12/08 perf: 열자마자 focus()가 새 창 레이아웃을 강제(4x 195ms) → 다음 프레임에 (자연 레이아웃 뒤) 포커스 */requestAnimationFrame(()=>{if(!root.hidden&&epoch===generation)dialog.focus({preventScroll:true});});setPhase('loading');
  try{const s=await service.state();if(epoch!==generation||!visible)return;updateCount(s.tickets);openRequest=null;adAvailable=s.adAvailable!==false;status.textContent=adText();setAdDay(s.nextAdAt);receipt=s.pending?validateReceipt(s.pending):null;
   if(receipt){label.textContent=receipt.rank+'등';dialog.classList.add('lt-rank');setPhase('revealed');emit('restored',{receiptId:receipt.id});}
   else{label.textContent='로또';dialog.classList.remove('lt-rank');setPhase(!canOpen()?'locked':tickets?'idle':'empty');}
  }catch(e){if(epoch===generation){fail(e);setPhase('error');}}
 }
 function hide(){if(!visible)return;visible=false;adDayRead=null;setAdDay();document.documentElement.classList.remove('wd-lotto-visible');dialog.classList.remove('lt-odds-open');generation++;cancelEffects();odds.hidden=true;ticket.inert=false;root.hidden=true;setPhase('closed');lastFocus?.focus?.();onClose();}
 async function openTicket(){
  if(!visible||adBusy||!canOpen()||!['idle','empty'].includes(phase)||tickets<1)return;
  sound.unlock?.();status.textContent='';const epoch=generation;setPhase('requesting');openRequest ||= requestId();
  try{const s=await service.open({requestId:openRequest});const r=validateReceipt(s.receipt);openRequest=null;emit('draw-committed',{receiptId:r.id});
   if(epoch!==generation||!visible)return;
   updateCount(s.tickets);receipt=r;await reveal(r,epoch);
  }catch(e){if(epoch===generation&&visible){fail(e);setPhase(tickets?'idle':'empty');}}
 }
 async function receive(){
  if(!visible||adBusy||phase!=='revealed'||!receipt||claimBusy)return;
  const r=receipt,epoch=generation;claimBusy=true;status.textContent='';setPhase('claiming');
  try{const s=await service.claim({receiptId:r.id,requestId:r.id});if(s.receiptId!==r.id||s.gold!==r.gold||s.delivered!==true)throw Error('보상 수령을 확인하지 못했어요.');emit('reward-claimed',{receiptId:r.id});
   if(epoch!==generation||!visible)return;
   updateCount(s.tickets);openRequest=null;receipt=null;label.textContent='로또';dialog.classList.remove('lt-rank');setPhase(!canOpen()?'locked':tickets?'idle':'empty');
   if(!presented.has(r.id)){presented.add(r.id);emit('acquire',{receiptId:r.id,gold:r.gold});await onAcquire({gold:r.gold},{receiptId:r.id,alreadyCredited:true});}
  }catch(e){if(epoch===generation&&visible){fail(e);setPhase('revealed');}}
  finally{claimBusy=false;}
 }
 async function watchAd(){
  if(!visible||adBusy||!adAvailable||['loading','opening','claiming','requesting'].includes(phase))return;
  if(window.WDTut?.adFirst?.(()=>watchAd()))return;   /* 12/11 사용자 지시: 광고 첫 대사 = 어느 광고 버튼이든 처음 한 번 */
  adDayRead=null;adBusy=true;setPhase(phase);status.textContent='';const epoch=generation;
  try{const id=requestId(),s=await service.watchAd({requestId:id});if(s.rewarded!==true)throw Error(s.message||'광고 시청이 완료되지 않았어요.');if(epoch===generation&&visible){updateCount(s.tickets);adAvailable=s.adAvailable!==false;status.textContent='광고보상 오늘 1/1';setAdDay(s.nextAdAt);if(phase==='empty')phase='idle';const key='ad:'+id;if(!presented.has(key)){presented.add(key);emit('acquire',{requestId:id,lotto:1});await onAcquire({lotto:1},{requestId:id,alreadyCredited:true});}}}
  catch(e){if(e.code==='daily-limit')adAvailable=false;if(epoch===generation&&visible)fail(e);}
  finally{adBusy=false;if(visible){setPhase(phase);refreshAdDay();}}
 }
 function openOdds(){dialog.classList.add('lt-odds-open');odds.hidden=false;ticket.inert=true;$('[data-odds-close]').focus();}
 function closeOdds(){dialog.classList.remove('lt-odds-open');odds.hidden=true;ticket.inert=false;$('[data-lotto-odds]').focus();}
 $('[data-lotto-claim]').onclick=receive;$('[data-lotto-close]').onclick=hide;$('[data-lotto-open]').onclick=openTicket;$('[data-lotto-ad]').onclick=watchAd;$('[data-lotto-ticket]').onclick=()=>phase==='revealed'?receive():openTicket();$('[data-lotto-odds]').onclick=openOdds;$('[data-odds-close]').onclick=closeOdds;
 const keydown=e=>{if(!visible)return;if(e.key==='Escape'){e.preventDefault();odds.hidden?hide():closeOdds();}if(e.key==='Tab'){const scope=odds.hidden?dialog:odds;const nodes=[...scope.querySelectorAll('button:not(:disabled)')].filter(n=>n.getClientRects().length&&!n.closest('[hidden]'));if(!nodes.length)return;const i=nodes.indexOf(document.activeElement);if(e.shiftKey&&i<=0){e.preventDefault();nodes.at(-1).focus();}else if(!e.shiftKey&&i===nodes.length-1){e.preventDefault();nodes[0].focus();}}};
 root.addEventListener('click',e=>{if(e.target===root){e.preventDefault();e.stopPropagation();hide();}else if(e.target===odds){e.preventDefault();e.stopPropagation();closeOdds();}});
 root.addEventListener('keydown',keydown);const visibility=()=>{root.classList.toggle('lt-hidden',document.hidden);if(!document.hidden)refreshAdDay();};document.addEventListener('visibilitychange',visibility);
 window.addEventListener('pageshow',refreshAdDay);window.addEventListener('online',refreshAdDay);
 return {show,hide,open:openTicket,receive,watchAd,openOdds,closeOdds,element:root,snapshot:()=>({phase,tickets,adAvailable,receipt:receipt?{...receipt}:null,events:[...events]}),destroy(){hide();destroyed=true;document.removeEventListener('visibilitychange',visibility);window.removeEventListener('pageshow',refreshAdDay);window.removeEventListener('online',refreshAdDay);root.remove();}};
}

function createPreviewSound(){
 let audioContext,buffer,loading,source,activeGain,enabled=true,volume=.75,gainDb=-24;
 const C=globalThis.AudioContext||globalThis.webkitAudioContext;
 const level=()=>.72*1.2*Math.pow(10,gainDb/20)*(volume/.75);
 function sync(){if(activeGain&&audioContext)activeGain.gain.setTargetAtTime(enabled?level():0,audioContext.currentTime,.015);}
 async function load(){if(!C)return;audioContext ||= new C();loading ||= fetch(assetURL('lotto-swish.wav')).then(r=>r.arrayBuffer()).then(b=>audioContext.decodeAudioData(b)).then(b=>buffer=b);return loading;}
 load().catch(()=>{});
 return {
  unlock(){if(!C||!enabled)return;load().then(()=>{}).catch(()=>{});audioContext?.resume().catch(()=>{});},
  play(){if(!enabled||volume<=0||!buffer||!audioContext)return;this.stop();const node=source=audioContext.createBufferSource(),gain=activeGain=audioContext.createGain();node.buffer=buffer;gain.gain.value=level();node.connect(gain);gain.connect(audioContext.destination);node.onended=()=>{node.disconnect();gain.disconnect();if(source===node){source=null;activeGain=null;}};node.start();},
  stop(){try{source?.stop();}catch{}source=null;activeGain=null;},
  setVolume(v){volume=Math.max(0,Math.min(1,Number.isFinite(v)?v:.75));sync();},
  setGainDb(v){if(Number.isFinite(v)){gainDb=Math.max(-24,Math.min(0,v));sync();}},
  setEnabled(v){enabled=!!v;if(!enabled)this.stop();}
 };
}

window.WDLottoUI={createLottoPopup,createPreviewSound,LOTTO_RANKS,LOTTO_TOTAL};
})();
