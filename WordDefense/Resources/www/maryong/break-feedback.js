/* Stun impact: hold the last rendered frame, then one boss recoil and one shake.
   The combat clock, damage and cooldowns continue during the 60 ms visual hold. */
(()=>{'use strict';
 const HOLD_MS=60,RECOIL_MS=180,SHAKE_MS=120,GAIN=.5;
 let event=null;
 const stats={triggers:0,heldFrames:0,shakes:0,audioPlays:0};
 const live=e=>!!e&&G===e.game&&G.wb===e.boss&&!G.over&&window.WDWorldBoss.isMaryong(G.wb)&&!window.WDLobby?.open&&!document.hidden;
 function trigger(){
  const canvas=document.getElementById('c');
  if(!G?.wb||!window.WDWorldBoss.isMaryong(G.wb)||G.over||document.hidden||window.WDLobby?.open||!canvas?.width)return false;
  if(live(event)&&nowMs()-event.at<HOLD_MS+RECOIL_MS)return false;
  window.WDMaryong?.cancelScreenShake?.();
  event={game:G,boss:G.wb,canvas,width:canvas.width,height:canvas.height,at:nowMs(),shaken:false};stats.triggers++;
  if(SFX.sample('maryongBreak',GAIN))stats.audioPlays++;
  return true;
 }
 const ease=p=>1-(1-p)**3;
 function motion(){
  if(!live(event))return null;const age=nowMs()-event.at;
  if(age<HOLD_MS)return{scale:1,dx:0,dy:0};
  const p=Math.max(0,Math.min(1,(age-HOLD_MS)/RECOIL_MS));
  const scale=p<.22?1-.03*ease(p/.22):p<.52?.97+.045*ease((p-.22)/.30):1+.015*(1-ease((p-.52)/.48));
  return{scale,dx:3*Math.sin(p*Math.PI*4)*Math.exp(-p*6),dy:0};
 }
 const baseRender=render;
 render=function(...args){
  if(event&&!live(event))event=null;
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
 document.addEventListener('visibilitychange',()=>{if(document.hidden)event=null;});
 SFX.preloadSample('maryongBreak');
 window.WDMaryongBreakFeedback=Object.freeze({trigger,motion,stats,HOLD_MS,RECOIL_MS,SHAKE_MS,GAIN,inspect:()=>event?{at:event.at,shaken:event.shaken,age:nowMs()-event.at}:null});
})();
