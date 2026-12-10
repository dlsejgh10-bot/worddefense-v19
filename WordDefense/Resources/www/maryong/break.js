/* Maryong's own break mechanic is independent of ordinary CC immunity. */
(()=>{'use strict';
 const current=()=>window.WDWorldBoss.isMaryong(G?.wb)?G.wb:null;
 function state(){const B=current();if(!B)return null;return B.maryongBreak||(B.maryongBreak={required:200,hits:0,stunUntil:0,readyAt:0,round:0,bannerAt:-999});}
 function stunned(){const s=state();return !!(s&&G.wb.t<s.stunUntil);}
 function held(m){return !!(m?.wbMob&&!m.dead&&stunned());}
 function target(T,range){const B=current(),m=B?.boss;return T&&m&&!m.dead&&m.spawnT>=.15&&stunned()&&(T.starterCannon?dist2(T.x,T.y,m.x,m.y):mobRange2(T.x,T.y,m))<=range*range?m:null;}
 function focus(){
  for(const T of G.towers){const m=target(T,trange(T));if(!m)continue;T.tgt=m;if(T.pend)T.pend.tgt=m;
   if(T._skillCharging&&T._skillCommit?.anchor!==m){T._skillCommit=null;T._skillCharging=false;G.skillVfxV4=(G.skillVfxV4||[]).filter(s=>!s.prepared||s.source!==T);}}
  for(const m of G.mobs)if(m.wbMob&&!m.dead)m.stunT=Math.max(m.stunT||0,10);
 }
 function tick(dt=0){
  const s=state();if(!s)return dt;const B=G.wb;
  const paused=Math.max(0,Math.min(dt,s.stunUntil-(B.t-dt)));
  B.maryongSpawnDt=Math.max(0,dt-paused);
  B.maryongMobTime=(B.maryongMobTime??B.t-dt)+B.maryongSpawnDt;
  if(s.stunUntil&&B.t>=s.stunUntil){s.stunUntil=0;s.hits=0;window.WDMaryongEntry?.recover();/* 12/08: 깨어날 때 우리 팀 기절(recoveryRoarStun) 뺌 */window.MaryongAttackModel?.recoverBurst();}
  return B.maryongSpawnDt;
 }
 function motionDelta(m,dt){return m?.wbMob&&current()?spawnDelta(dt):dt;}
 function spawnDelta(dt){return current()?Math.max(0,Math.min(dt,G.wb.maryongSpawnDt??dt)):dt;}
 function multiplier(m){return m?.wbBoss&&current()&&m===G.wb.boss&&stunned()?2:1;}
 function reduceStamina(n){
  const s=state();if(!s||G.over||G.wb.boss?.dead||stunned()||G.wb.t<s.readyAt||!(n>0))return false;const now=G.wb.t;
   s.hits=Math.min(s.required,s.hits+Math.floor(n));
   if(s.hits>=s.required){s.round++;s.required=200;s.hits=0;s.stunUntil=now+10;s.readyAt=s.stunUntil+30;s.bannerAt=now;focus();SFX.sample('maryongRoarWeak',.5);G.wb.strikes=[];G.wb.castT=-999;G.wb.punchT=-999;G.shake7=null;G.wb.flash=0;G.wb.maryongWarpAt=now;G.wb.stunWarpAt=now;G.wbSlowAt=performance.now();window.WDMaryongBreakFeedback?.trigger();}/* 12/09: 기절 순간 = 포효 일렁임 + 잠깐 슬로우 */
  return true;
 }
 function damage(m,src,amount,kind){
  if(!current()||!m?.wbBoss||m!==G.wb.boss||!(amount>0)||m.dead||G.over)return amount;
  const s=state(),now=G.wb.t,boost=now<s.stunUntil;
  // Count successful attack contacts, including skills, never secondary DoT/percent/echo bookkeeping.
  if(!boost&&now>=s.readyAt&&src&&src.side==='me'&&!src._isolationHit&&!src._dot&&kind!=='percent'){
   reduceStamina(1);
  }
  if(boost&&src&&src.side==='me'&&!src._isolationHit&&!src._dot&&kind!=='percent')window.WDMaryongBreakFeedback?.hit();
  return amount*(boost?2:1);
 }
 function draw(){const s=state(),B=current(),m=B?.boss;if(!s||!m||m.dead||G.over)return;const t=B.t;
  if(t<s.stunUntil){
   // Same three orbiting stars used for the native unit stun effect.
   const sp=SPR.mobs.wb_boss,top=m.y-(sp?.h||220)-7;
   for(let i=0;i<3;i++){const a=G.t*6+i*2.09;text('★',m.x+Math.cos(a)*23,top+Math.sin(a)*6,19,'#ffd93a',{stroke:COL.ink,lw:3});}
  }
  if(t>=s.readyAt&&t>=s.stunUntil){const w=205,h=12,x=m.x-w/2,y=m.y+17;
   panel(x,y,w,h,{r:5,lw:2,fill:'#2c2118'});const p=1-s.hits/s.required;
   ctx.save();rr(x+2,y+2,w-4,h-4,3);ctx.clip();ctx.fillStyle='#f3cc49';ctx.fillRect(x+2,y+2,(w-4)*Math.max(0,Math.min(1,p)),h-4);ctx.restore();
  }
 }
 // Native acquisition-style centre band, with a fast elastic title entrance.
 function banner(){const s=state();if(!s||!current()||G.over||s.feverShown)return;const age=G.wb.t-s.bannerAt;if(age<0||age>1.65)return;const open=Math.min(1,age/.24),fade=Math.min(1,(1.65-age)/.25),y=H*.43;
  ctx.save();ctx.globalAlpha=Math.max(0,fade);const half=47*(1-Math.pow(1-open,3));ctx.fillStyle='rgba(25,35,44,.36)';ctx.fillRect(0,y-half,W,half*2);ctx.strokeStyle='#e2dfc9';ctx.lineWidth=2;for(const q of [-1,1]){ctx.beginPath();ctx.moveTo(0,y+q*half);ctx.lineTo(W,y+q*half);ctx.stroke();}
  const q=Math.min(1,Math.max(0,(age-.08)/.3)),scale=.68+.32*(1+2.70158*Math.pow(q-1,3)+1.70158*Math.pow(q-1,2));ctx.translate(W/2,y);ctx.scale(scale,scale);text('딜량 2배 찬스!',0,0,45,'#ffe15b',{stroke:'#24180f',lw:7});ctx.restore();
 }
 const oldTop=drawTop;drawTop=function(){const r=oldTop.apply(this,arguments);if(current())banner();return r;};
 window.WDMaryongBreak={state,stunned,held,target,tick,reduceStamina,spawnDelta,motionDelta,damage,draw,banner,multiplier};
})();
