/* Stun impact: hold the last rendered frame, then one boss recoil and one shake.
   The combat clock, damage and cooldowns continue during the 60 ms visual hold. */
(()=>{'use strict';
 const HOLD_MS=60,RECOIL_MS=180,SHAKE_MS=120,FOCUS_MS=10000,GAIN=.4,HIT_GAIN=.14,HIT_MS=150;
 let event=null,hitEvent=null,slowEvent=null,lastHitSound=-Infinity;
 const stats={triggers:0,heldFrames:0,shakes:0,audioPlays:0,focusFrames:0,focusActivations:0,focusStops:0,hitContacts:0,hitReactions:0,hitAudioPlays:0,slowFrames:0};
 const live=e=>!!e&&G===e.game&&G.wb===e.boss&&!G.over&&window.WDWorldBoss.isMaryong(G.wb)&&!window.WDLobby?.open&&!document.hidden;
 function trigger(){
  const canvas=document.getElementById('c');
  if(!G?.wb||!window.WDWorldBoss.isMaryong(G.wb)||G.over||document.hidden||window.WDLobby?.open||!canvas?.width)return false;
  if(live(event)&&nowMs()-event.at<HOLD_MS+RECOIL_MS)return false;
  window.WDMaryong?.cancelScreenShake?.();
  event={game:G,boss:G.wb,canvas,width:canvas.width,height:canvas.height,at:nowMs(),shaken:false};stats.triggers++;hitEvent=null;slowEvent={game:G,boss:G.wb,at:event.at,last:event.at};lastHitSound=event.at;
  if(SFX.sample('maryongBreak',GAIN))stats.audioPlays++;
  try{const game=G,boss=G.wb,s=window.WDMaryongBreak?.state();if(s&&window.WDFever)s.feverShown=!!WDFever.play(3,{sound:false,element:window.WDBossTraits?.forMob(boss.boss)?.element??9,anchor:(()=>{const q=window.__wdWBG.gateGeo(),r=document.getElementById('c').getBoundingClientRect(),k=r.width/W;return{x:r.left+fzX(q.cx)*k,y:r.top+fzY(q.by-q.h*.5)*k};})(),isActive:()=>G===game&&G.wb===boss&&!G.over&&!window.WDLobby?.open});}catch(_){}
  return true;
 }
 const ease=p=>1-(1-p)**3;
 function entryMotion(){
  if(!live(event))return null;const age=nowMs()-event.at;
  if(age<HOLD_MS)return{scale:1,dx:0,dy:0};
  const p=Math.max(0,Math.min(1,(age-HOLD_MS)/RECOIL_MS));
  const scale=p<.22?1-.03*ease(p/.22):p<.52?.97+.045*ease((p-.22)/.30):1+.015*(1-ease((p-.52)/.48));
  return{scale,dx:3*Math.sin(p*Math.PI*4)*Math.exp(-p*6),dy:0};
 }

 function hit(forced=false){
  if(!G?.wb||!window.WDWorldBoss.isMaryong(G.wb)||(!forced&&!window.WDMaryongBreak?.stunned())||G.over||document.hidden||window.WDLobby?.open)return false;
  const now=nowMs();stats.hitContacts++;
  if(!live(hitEvent)||now-hitEvent.at>=100){hitEvent={game:G,boss:G.wb,at:now,forced,strength:.012};stats.hitReactions++;}
  else {hitEvent.strength=Math.min(.016,hitEvent.strength+.0006);hitEvent.forced=hitEvent.forced||forced;}
  if(now-lastHitSound>=110){lastHitSound=now;if(SFX.sample('maryongBreak',HIT_GAIN))stats.hitAudioPlays++;}
  return true;
 }
 function motion(){
  if(live(event)&&nowMs()-event.at<HOLD_MS+RECOIL_MS)return entryMotion();
  if(!live(hitEvent)||(!hitEvent.forced&&!window.WDMaryongBreak?.stunned()))return null;
  const age=nowMs()-hitEvent.at;if(age<0||age>=HIT_MS)return null;
  const p=age/HIT_MS,a=hitEvent.strength;
  const scale=p<.25?1-a*ease(p/.25):p<.6?1-a+a*1.6*ease((p-.25)/.35):1+a*.6*(1-ease((p-.6)/.4));
  return{scale,dx:0,dy:-.5*Math.sin(p*Math.PI)};
 }
 // Random thin anime speed lines, sustained by the actual ten-second stun.
 // One viewport canvas, capped pixel ratio and 25 redraws/sec; no blur or copies.
 let focusRoot,focusCanvas,focusCtx,focusBoss=null,focusAlpha=-1,focusPaused=false;
 let focusW=0,focusH=0,focusDpr=1,lastFocusFrame=-Infinity,rayClock=0;
 let focusGame={cx:0,cy:0,rx:1,ry:1};
 const rays=Array.from({length:104},()=>({}));
 function hideFocus(){if(focusRoot&&!focusRoot.hidden){focusRoot.hidden=true;stats.focusStops++;}focusBoss=null;focusAlpha=-1;}
 function spawnRay(r,now,prewarm=false){
  const side=Math.random()*4|0,u=Math.random(),cx=focusGame.cx,cy=focusGame.cy;
  let x,y;if(side===0){x=u*focusW;y=0;}else if(side===1){x=focusW;y=u*focusH;}else if(side===2){x=u*focusW;y=focusH;}else{x=0;y=u*focusH;}
  r.vx=x-cx;r.vy=y-cy;r.life=110+Math.random()*130;r.born=now-(prewarm?Math.random()*r.life:0);
  const edgeNorm=Math.hypot(r.vx/focusGame.rx,r.vy/focusGame.ry);r.tip=(.52+Math.random()*.025)/edgeNorm;r.pull=.04/edgeNorm;r.outer=1.04+Math.random()*.25;r.color=Math.random()<.48?0:1;r.thick=Math.random()<.18?1:0;
  const rgb=r.color?'255,243,216':'23,19,33',inner=.50/edgeNorm,outer=1.02/edgeNorm;
  r.gradient=focusCtx.createLinearGradient(cx+r.vx*inner,cy+r.vy*inner,cx+r.vx*outer,cy+r.vy*outer);
  for(const [at,a] of [[0,0],[.18,0],[.40,.22],[.72,.8],[1,1]])r.gradient.addColorStop(at,'rgba('+rgb+','+a+')');

 }
 function mountFocus(){
  if(focusRoot)return;
  const style=document.createElement('style');style.textContent='#wd-break-focus{position:fixed;inset:0;z-index:13;pointer-events:none;overflow:hidden;contain:strict}#wd-break-focus[hidden]{display:none!important}#wd-break-focus>canvas{width:100%;height:100%;display:block}';document.head.appendChild(style);
  focusRoot=document.createElement('div');focusRoot.id='wd-break-focus';focusRoot.hidden=true;focusRoot.setAttribute('aria-hidden','true');
  focusCanvas=document.createElement('canvas');focusCtx=focusCanvas.getContext('2d');focusRoot.appendChild(focusCanvas);document.body.appendChild(focusRoot);
  const lobby=document.getElementById('wdl');if(lobby)new MutationObserver(()=>{if(window.WDLobby?.open)hideFocus();}).observe(lobby,{attributes:true,attributeFilter:['hidden']});
 }
 function drawFocusFrame(now,reset=false){
  const w=innerWidth,h=innerHeight,dpr=Math.min(1.5,devicePixelRatio||1);
  if(w!==focusW||h!==focusH||dpr!==focusDpr){focusW=w;focusH=h;focusDpr=dpr;focusCanvas.width=Math.ceil(w*dpr);focusCanvas.height=Math.ceil(h*dpr);reset=true;}
  if(reset){
   const r=document.getElementById('c').getBoundingClientRect();
   focusGame={cx:r.left+r.width*.5,cy:r.top+r.height*.47,rx:Math.max(1,r.width*.5),ry:Math.max(1,r.height*.5)};
  }
  if(!reset&&now-lastFocusFrame<40)return;
  const started=performance.now();lastFocusFrame=now;
  const g=focusCtx,cx=focusGame.cx,cy=focusGame.cy;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h);g.lineCap='round';

  for(const r of rays){
   if(reset||!r.life||now-r.born>=r.life)spawnRay(r,now,reset);
   const p=Math.max(0,(now-r.born)/r.life),q=Math.min(1,p/.42),z=q-1;
   const pull=1+2.70158*z*z*z+1.70158*z*z;
   const alpha=Math.max(0,Math.min(1,p/.12,(1-p)/.34));
   r.alpha=alpha;
   const tip=r.tip-r.pull*pull;r.x0=cx+r.vx*r.outer;r.y0=cy+r.vy*r.outer;r.x1=cx+r.vx*tip;r.y1=cy+r.vy*tip;
  }
  for(const r of rays){if(r.alpha<.01)continue;g.strokeStyle=r.gradient;g.globalAlpha=(r.color?.36:.27)*r.alpha;g.lineWidth=r.thick?1.5:.7;g.beginPath();g.moveTo(r.x0,r.y0);g.lineTo(r.x1,r.y1);g.stroke();}
  g.globalAlpha=1;stats.focusDraws=(stats.focusDraws||0)+1;stats.focusDrawMs=(stats.focusDrawMs||0)+performance.now()-started;
 }
 function syncFocus(){
  const B=G?.wb,s=window.WDMaryongBreak?.state();
  if(!B||!s||!window.WDWorldBoss.isMaryong(B)||G.over||B.boss?.dead||window.WDLobby?.open||document.hidden||!(B.t<s.stunUntil)){hideFocus();return;}
  mountFocus();let reset=false;
  if(focusRoot.hidden||focusBoss!==B){focusRoot.hidden=false;focusBoss=B;stats.focusActivations++;focusAlpha=-1;rayClock=nowMs();lastFocusFrame=-Infinity;reset=true;}
  const elapsed=Math.max(0,10-(s.stunUntil-B.t)),alpha=Math.min(1,elapsed/.09,(s.stunUntil-B.t)/.25);
  if(alpha!==focusAlpha){focusRoot.style.opacity=String(Math.max(0,alpha));focusAlpha=alpha;}
  const paused=!!(G.wbPause||G.settingsOpen);
  if(!paused||reset)drawFocusFrame(nowMs()-rayClock,reset);
  else lastFocusFrame=-Infinity;
  focusPaused=paused;stats.focusFrames++;
 }
 const baseUpdate=update;
 update=function(dt,...args){
  let step=dt;
  if(slowEvent){
   if(!live(slowEvent)){slowEvent=null;}else{
    const now=nowMs(),from=slowEvent.last,span=Math.max(0,now-from),covered=Math.max(0,Math.min(now,slowEvent.at+500)-from);
    const fraction=span>0?Math.min(1,covered/span):(now<slowEvent.at+500?1:0);
    step=dt*(1-.65*fraction);if(fraction>0)stats.slowFrames++;slowEvent.last=now;
    if(now>=slowEvent.at+500)slowEvent=null;
   }
  }
  return baseUpdate.call(this,step,...args);
 };
 if(window.__wd)window.__wd.update=update;
 const baseRender=render;
 render=function(...args){
  syncFocus();
  if(event&&!live(event))event=null;
  if(hitEvent&&(!live(hitEvent)||(!hitEvent.forced&&!window.WDMaryongBreak?.stunned())||nowMs()-hitEvent.at>=HIT_MS))hitEvent=null;
  if(event){
   if(event.canvas.width!==event.width||event.canvas.height!==event.height)event=null;
   else if(nowMs()-event.at<HOLD_MS){stats.heldFrames++;return;}
  }
  if(event&&!event.shaken){event.shaken=true;window.WDMaryong?.screenShake(10,SHAKE_MS);stats.shakes++;}
  const result=baseRender.apply(this,args);
  if(event&&nowMs()-event.at>=HOLD_MS+RECOIL_MS)event=null;
  return result;
 };
 if(window.__wd)window.__wd.render=render;
 document.addEventListener('visibilitychange',()=>{if(document.hidden){event=null;hitEvent=null;slowEvent=null;hideFocus();}});
 window.addEventListener('pagehide',hideFocus);
 SFX.preloadSample('maryongBreak');
 window.WDMaryongBreakFeedback=Object.freeze({trigger,hit,portalHit:()=>hit(true),motion,stats,HOLD_MS,RECOIL_MS,SHAKE_MS,FOCUS_MS,GAIN,HIT_GAIN,HIT_MS,inspect:()=>event?{at:event.at,shaken:event.shaken,age:nowMs()-event.at}:null});
})();
