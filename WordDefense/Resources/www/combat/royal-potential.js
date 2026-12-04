/* King's Potential: one paid coin chain, no gameplay multiplier cap. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.WDRoyalPotentialModel=model;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const rate=level=>level<=0?0:.005+.015*(Math.min(10,Math.max(1,level))-1)/9;
 function roll(random=Math.random){let successes=0;while(random()<.5)successes++;return{successes,multiplier:successes?2**successes:0};}
 const multiplierColor=successes=>['#ffe48a','#ffda61','#ffc54b','#ffb640','#ff9d38','#ff8532','#ff702e','#f53939'][Math.min(7,Math.max(0,successes))];
 return{rate,roll,multiplierColor,clovers:3,confirmMs:1000};
});
if(typeof window==='object')(()=>{
 'use strict';
 const model=window.WDRoyalPotentialModel,SK=window.__wd.WD_SKILL;
 const api=window.WDRoyalPotential={ready:true,errors:[],rateFor:model.rate,roll:model.roll};
 const front=new Image(),back=new Image();front.src='runtime-images/0eb25e808ca2cb8174e03fa0.webp';back.src='combat/corner-assets/royal-coin-x-v1.png';
 const hops=[[42,170],[23,120],[11,85],[5,55],[2,35]],bounds=new WeakMap();
 const level=T=>SK.psLv(T),unlocked=T=>!!T&&T.side==='me'&&ROLES[T.role]?.key==='merchant'&&level(T)>0;
 const stakeFor=T=>G&&unlocked(T)?Math.max(1,Math.floor(Math.max(0,G.gold)*model.rate(level(T)))):0;
 const busy=()=>!!G?.royalPotential&&!G.royalPotential.settled;
 function settle(g,s,quiet=false){
  if(!g||!s||s.settled)return false;s.settled=true;s.finishedAt=nowMs();
  if(s.award>0){if(g===G)addGold(s.award);else{g.goldFrac=(g.goldFrac||0)+s.award;const n=Math.floor(g.goldFrac);g.gold+=n;g.goldFrac-=n;}}
  if(!quiet&&g===G&&!document.hidden)SFX.play(s.award>0?'coinJ':'fail',.5);
  return true;
 }
 function start(T){
  if(!G||G.over||!unlocked(T)||!G.towers.includes(T)||T.walk||T.wbStun>0||busy())return false;
  const stake=stakeFor(T);if(G.stones<model.clovers){toast('클로버가 부족해요','#b5432f');SFX.play('fail');return false;}
  if(G.gold<stake){toast('골드가 부족해요','#b5432f');SFX.play('fail');return false;}
  const outcome=model.roll(),award=stake*outcome.multiplier;
  // Numeric overflow is an invalid transaction, never an artificial jackpot cap.
  if(!Number.isFinite(award)){api.errors.push('non-finite coin award');return false;}
  const t=nowMs();G.stones-=model.clovers;G.gold-=stake;
  G.royalPotential={T,stake,rate:model.rate(level(T)),successes:outcome.successes,multiplier:outcome.multiplier,award,stage:0,last:0,cycle:0,phase:'up',nextAt:t+1250,phaseAt:t,stageAt:t,settled:false,x:T.x,y:T.y,particles:[],rings:[]};
  G.selTower=null;SFX.play('click');return true;
 }
 function phase(s,name,at,duration){s.phase=name;s.phaseAt=at;s.nextAt=at+duration;}
 function impact(s,at,i){
  s.T.royalLandingAt=at;s.T.royalLandingPower=Math.max(.1,.28-i*.045);
  if(!document.hidden&&nowMs()-at<100)SFX.play('coin',Math.max(.12,.35-i*.045));
 }
 function burst(s,at){
  s.stageAt=at;const count=24+Math.min(s.stage,7)*12;
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=65+Math.random()*(90+Math.min(s.stage,7)*12);s.particles.push({at,a,v,life:550+Math.random()*400,coin:i%4===0});}
  s.rings.push({at});if(!document.hidden&&nowMs()-at<100)SFX.play('coinJ',.35);
 }
 function advance(g){
  const s=g?.royalPotential;if(!s||s.settled)return;
  if(g.over){settle(g,s,true);return;}
  const now=nowMs();
  while(!s.settled&&now>=s.nextAt){
   const at=s.nextAt,first=s.cycle===0,win=s.cycle<s.successes;
   if(s.phase==='up'){
    if(win){s.stage++;s.last=2**s.stage;burst(s,at);}
    phase(s,'hang',at,first?600:300);
   }else if(s.phase==='hang')phase(s,'down',at,first?420:200);
   else if(s.phase==='down'){s.hop=0;impact(s,at,0);phase(s,'bounce',at,hops[0][1]);}
   else if(s.phase==='bounce'){
    s.hop++;impact(s,at,s.hop);
    if(s.hop>=(win?hops.length:2))phase(s,win?'rest':'confirm',at,win?70:model.confirmMs);
    else phase(s,'bounce',at,hops[s.hop][1]);
   }else if(s.phase==='rest'){s.cycle++;phase(s,'up',at,340);}
   else if(s.phase==='confirm')settle(g,s);
  }
 }
 function opaque(im){
  if(bounds.has(im))return bounds.get(im);const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);const d=q.getImageData(0,0,c.width,c.height).data;
  let t=c.height,l=c.width,r=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){t=Math.min(t,y);b=Math.max(b,y);l=Math.min(l,x);r=Math.max(r,x);}
  const result={t,b,l,r};bounds.set(im,result);return result;
 }
 function bodyHead(S,x,y,sx,sy){
  if(S.v2){const V=S.v2,B=opaque(S.img),kx=V.k*V.mx*sx,ky=V.k*V.my*sy,flip=S.flip?-1:1;
   return{x:x+V.dx*flip*Math.abs(sx)+((B.l+B.r)/2-S.fb.cx)*kx*flip,y:y+V.dy*Math.abs(sy)+(B.t-S.fb.foot)*ky};}
  return{x,y:y-UNIT_H*sy};
 }
 function anchor(s){const h=s.T.royalHead;return h?{x:fzX(h.x),y:fzY(h.y)}:{x:fzX(s.T.x),y:fzY(s.T.y+FOOT_DY-UNIT_H)};}
 function pose(s){
  const a=anchor(s),r=24,rest=a.y-r-2,rise=126,p=clamp((nowMs()-s.phaseAt)/(s.nextAt-s.phaseAt),0,1),win=s.cycle<s.successes;
  let y=rest,angle=win?0:Math.PI;
  if(s.phase==='up'){y=rest-rise*(1-(1-p)**3);angle=(s.cycle===0?5:3)*Math.PI*2*(1-(1-p)**2.2);}
  else if(s.phase==='hang')y=rest-rise-Math.sin(p*Math.PI)*3;
  else if(s.phase==='down'){y=rest-rise+rise*p**2.4;angle+=Math.PI*2*p;}
  else if(s.phase==='bounce'&&hops[s.hop])y=rest-4*hops[s.hop][0]*p*(1-p);
  return{x:a.x,y,r,angle,apex:rest-rise,rest,win};
 }
 function drawCoin(im,x,y,r,angle=0){
  if(!im.complete||!im.naturalWidth)return;const box=opaque(im),bw=box.r-box.l+1,bh=box.b-box.t+1;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);ctx.drawImage(im,box.l,box.t,bw,bh,-r,-r,r*2,r*2);ctx.restore();
 }
 function draw(){
  if(!G)return;advance(G);const s=G.royalPotential;if(!s||s.settled&&nowMs()-s.finishedAt>950)return;
  const now=nowMs(),o=pose(s),age=(now-s.stageAt)/1000,color=model.multiplierColor(s.stage);
  ctx.save();ctx.globalAlpha=s.settled?Math.min(1,(950-(now-s.finishedAt))/240):1;
  // A: golden bursts and a circular in-plane spinning coin; no coin ground shadow.
  s.particles=s.particles.filter(p=>now-p.at<p.life);for(const p of s.particles){const t=(now-p.at)/1000,q=1-(now-p.at)/p.life,x=o.x+Math.cos(p.a)*p.v*t,y=o.apex+Math.sin(p.a)*p.v*t+170*t*t;
   ctx.save();ctx.globalAlpha*=q;if(p.coin)drawCoin(front,x,y,4.5,t*9);else{ctx.strokeStyle=color;ctx.lineWidth=2.5;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(p.a)*8*q,y-Math.sin(p.a)*8*q);ctx.stroke();}ctx.restore();}
  s.rings=s.rings.filter(r=>now-r.at<420);for(const q of s.rings){const t=(now-q.at)/420;ctx.strokeStyle=color;ctx.globalAlpha*=1-t;ctx.lineWidth=3*(1-t);ctx.beginPath();ctx.arc(o.x,o.apex,12+95*t,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=s.settled?Math.min(1,(950-(now-s.finishedAt))/240):1;}
  const failure=!o.win&&s.phase!=='up';drawCoin(failure?back:front,o.x,o.y,o.r,o.angle);
  const style={stroke:'#2a1d16',lw:4},labelY=Math.max(155,o.apex-45),confirm=s.phase==='confirm'||s.settled;
  const label=s.settled?(s.award?'+'+Math.floor(s.award).toLocaleString('en-US')+'G':'보상 없음'):confirm?(s.last?'×'+String(s.last)+' 확정':'실패'):s.last?'×'+String(s.last):'';
  if(label){const pulse=confirm?1:1+Math.max(0,1-age/.18)*.55; text(label,o.x,labelY,Math.min(48,30+s.stage*1.5)*pulse,s.settled?'#fff0aa':color,style);}
  ctx.restore();
 }
 function drawButton(T,b){
  if(!unlocked(T))return false;const stake=stakeFor(T),ok=!busy()&&G.stones>=model.clovers&&G.gold>=stake;
  panel(b.x,b.y,b.w,b.h,{r:10,lw:2,fill:ok?'#d9aa43':'#b1a78e',stroke:'#694b26'});
  const fs=ifs(14),style={stroke:'#30251c',lw:Math.max(2,fs*.17)};
  text(busy()?'동전 던지는 중':'왕의 자질',b.x+b.w/2,b.y+b.h*.33,fs,'#fff8ec',style);
  text('3클 · '+fmt(stake)+'G',b.x+b.w/2,b.y+b.h*.72,ifs(13),'#fff2b5',style);return true;
 }
 function tap(p){const T=G?.selTower;if(!unlocked(T)||!inR(p,infoUpgBtn(T)))return false;start(T);return true;}
 Object.assign(api,{level,unlocked,stakeFor,busy,start,settle,advance,draw,drawButton,tap,pose,anchor,front,back,multiplierColor:model.multiplierColor});
 const oldUnitFx=drawUnitFx;drawUnitFx=function(T,S,x,y,sx,sy,ghost){
  if(!ghost&&ROLES[T.role]?.key==='merchant'){
   const age=(nowMs()-(T.royalLandingAt??-1e9))/1000;
   if(age>=0&&age<.3){const k=T.royalLandingPower*Math.exp(-11*age)*Math.cos(age*28);sx*=1+k*.45;sy*=1-k;y-=Math.max(0,-k)*8;}
   T.royalHead=bodyHead(S,x,y,sx,sy);
  }
  return oldUnitFx.call(this,T,S,x,y,sx,sy,ghost);
 };
 const oldUpdate=update;update=function(dt){const r=oldUpdate.apply(this,arguments);advance(G);return r;};
 const oldHud=drawHud;drawHud=function(){const r=oldHud.apply(this,arguments);draw();return r;};
 const oldNew=newGame;newGame=function(){if(G?.royalPotential)settle(G,G.royalPotential,true);return oldNew.apply(this,arguments);};
 window.addEventListener('pagehide',()=>{if(G?.royalPotential)settle(G,G.royalPotential,true);});
 Object.assign(window.__wd,{update});
})();
