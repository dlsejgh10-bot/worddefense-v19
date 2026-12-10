/* King's Potential: one paid coin chain, no gameplay multiplier cap. */
(function(root,factory){const model=factory();if(typeof module==='object'&&module.exports)module.exports=model;else root.WDRoyalPotentialModel=model;})(typeof window==='object'?window:globalThis,function(){
 'use strict';
 const rate=level=>level<=0?0:.005+.015*(Math.min(10,Math.max(1,level))-1)/9;
 function roll(random=Math.random){let successes=0;while(random()<.5)successes++;return{successes,multiplier:successes?2**successes:0};}
 const multiplierColor=successes=>['#ffe48a','#ffda61','#ffc54b','#ffb640','#ff9d38','#ff8532','#ff702e','#f53939'][Math.min(7,Math.max(0,successes))];
 return{rate,roll,multiplierColor,clovers:1,maxWagers:3,confirmMs:2000};
});
if(typeof window==='object')(()=>{
 'use strict';
 const model=window.WDRoyalPotentialModel,SK=window.__wd.WD_SKILL;
 const api=window.WDRoyalPotential={ready:true,errors:[],rateFor:model.rate,roll:model.roll};
 const front=new Image(),back=new Image();front.src='combat/corner-assets/royal-coin-front-v2.png';back.src='combat/corner-assets/royal-coin-x-v1.png';
 const hops=[[42,170],[23,120],[11,85],[5,55],[2,35]],bounds=new WeakMap(),glows=new Map();
 const sound=(kind,n=0)=>SFX.royalCoin?.(kind,n);
 const level=T=>SK.psLv(T),unlocked=T=>!!T&&T.side==='me'&&ROLES[T.role]?.key==='merchant'&&level(T)>0;
 const stakeFor=T=>G&&unlocked(T)?Math.max(1,Math.floor(Math.max(0,G.gold)*model.rate(level(T)))):0;
 const busy=()=>!!G?.royalPotential&&!G.royalPotential.settled;
 const wagers=()=>G?.royalWagers||0;
 const locked=T=>!!T&&!!G?.royalPotential&&G.royalPotential.T===T&&!G.royalPotential.settled;
 function settle(g,s,quiet=false){
  if(!g||!s||s.settled)return false;s.settled=true;s.finishedAt=nowMs();
  if(s.om){if(s.award>0&&g.omAI)g.omAI.gold+=s.award;return true;}   /* 12/10 하드 동네주민 배팅: 동네주민 골드로 */
  if(s.award>0){if(g===G){addGold(s.award);if(!quiet){SFX.play('coinJ',.75);if(typeof COIN9!=='undefined'){GPEND9+=s.award;s.flight=Array.from({length:8},(_,i)=>({g:i===7?s.award-7*Math.floor(s.award/8):Math.floor(s.award/8),at:nowMs()+i*45}));}}}else{g.goldFrac=(g.goldFrac||0)+s.award;const n=Math.floor(g.goldFrac);g.gold+=n;g.goldFrac-=n;}}
  return true;
 }
 function start(T){
  if(!G||G.over||!unlocked(T)||!G.towers.includes(T)||T.stored||T.walk||T.fuse||T._adios||T._skillCharging||G.merge||G.choice||T.wbStun>0||busy())return false;
  if(wagers()>=model.maxWagers){toast('이번 판 배팅 3회를 모두 사용했어요','#b5432f');return false;}
  const stake=stakeFor(T);if(G.stones<model.clovers){toast('클로버가 부족해요','#b5432f');SFX.play('fail');return false;}
  if(G.gold<stake){toast('골드가 부족해요','#b5432f');SFX.play('fail');return false;}
  const outcome=model.roll(),award=stake*outcome.multiplier;
  // Numeric overflow is an invalid transaction, never an artificial jackpot cap.
  if(!Number.isFinite(award)){api.errors.push('non-finite coin award');return false;}
  if(G.royalPotential?.flight?.length)launchFlight(G,G.royalPotential,true);
  const t=nowMs();G.stones-=model.clovers;G.gold-=stake;G.royalWagers=wagers()+1;G.drag=null;
  const h=T.royalHead||{x:T.x,y:T.y+(typeof FOOT_DY==='number'?FOOT_DY:26)-(typeof UNIT_H==='number'?UNIT_H:68)};
  G.royalPotential={T,stake,rate:model.rate(level(T)),successes:outcome.successes,multiplier:outcome.multiplier,award,stage:0,last:0,cycle:0,phase:'up',nextAt:t+1250,phaseAt:t,stageAt:t,settled:false,x:T.x,y:T.y,headDx:h.x-T.x,headDy:h.y-T.y,particles:[],rings:[],flashAt:-1e9};
  G.royalPotential.spentAt=t;G.selTower=null;sound('toss');return true;
 }
 /* 12/10 사용자 지시: 하드 동네주민 판 = 동네주민 상인이 왕의 자질 배팅 3번을 50웨이브 안에 다 씀 (동네주민 골드, 클로버 없음) */
 function startPartner(T){
  if(!G||G.over||!G.omHard||!G.omAI||!T||T.side!=='partner'||ROLES[T.role]?.key!=='merchant'||!G.towers.includes(T)||T.walk||T.fuse||G.merge||G.choice||busy())return false;
  if((G.omRoyal|0)>=model.maxWagers)return false;const lv=level(T);if(!(lv>0))return false;
  const a=G.omAI,stake=Math.max(1,Math.floor(Math.max(0,a.gold)*model.rate(lv)));if(a.gold<stake)return false;
  const outcome=model.roll(),award=stake*outcome.multiplier;if(!Number.isFinite(award))return false;
  if(G.royalPotential?.flight?.length)launchFlight(G,G.royalPotential,true);
  const t=nowMs();a.gold-=stake;G.omRoyal=(G.omRoyal|0)+1;
  const h=T.royalHead||{x:T.x,y:T.y+(typeof FOOT_DY==='number'?FOOT_DY:26)-(typeof UNIT_H==='number'?UNIT_H:68)};
  G.royalPotential={T,om:1,stake,rate:model.rate(lv),successes:outcome.successes,multiplier:outcome.multiplier,award,stage:0,last:0,cycle:0,phase:'up',nextAt:t+1250,phaseAt:t,stageAt:t,settled:false,x:T.x,y:T.y,headDx:h.x-T.x,headDy:h.y-T.y,particles:[],rings:[],flashAt:-1e9};
  G.royalPotential.spentAt=t;sound('toss');return true;
 }
 api.startPartner=startPartner;
 function phase(s,name,at,duration){s.phase=name;s.phaseAt=at;s.nextAt=at+duration;}
 function impact(s,at,i){
  s.T.royalLandingAt=at;s.T.royalLandingPower=Math.max(.1,.28-i*.045);
  if(!document.hidden&&nowMs()-at<100)sound('impact',i);
  if(s.cycle<s.successes)for(let n=0;n<Math.max(0,18-i*3);n++){const d=n%2?1:-1;s.particles.push({at,x:d*(30+Math.random()*60)*.5,y:0,vx:d*(100+Math.random()*(420-i*60))*.5,vy:-(40+Math.random()*(340-i*50))*.5,life:200+Math.random()*350,r:(5+Math.random()*4)*.5,rot:0,hue:38+Math.random()*14,coin:false,landing:true});}
 }
 function burst(s,at){
  s.stageAt=at;s.glintAt=at;s.flashAt=at;const k=Math.min(s.stage,7),count=30+k*28;
  for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,v=200+Math.random()*(300+k*130);s.particles.push({at,x:0,y:0,vx:Math.cos(a)*v*.5,vy:(Math.sin(a)*v-250)*.5,life:700+Math.random()*900,r:(5+Math.random()*(5+k*2))*.5,rot:Math.random()*6,hue:36+Math.random()*16,coin:i%3===0});}
  for(let i=0;i<1+Math.floor(k/2);i++)s.rings.push({at:at+i*90});
  if(!document.hidden&&nowMs()-at<100){sound('burst',s.stage);if(s.stage>=5&&typeof G==='object')G.shake7={t0:nowMs(),a:6+k*5};}
 }
 function launchFlight(g,s,all=false){if(g!==G||!s.flight?.length)return;const t=nowMs(),a=labelAnchor(s);while(s.flight.length&&(all||t>=s.flight[0].at)){const f=s.flight.shift();if(f.g>0)COIN9.push({g:f.g,dbl:false,x0:a.x,y0:a.y,t0:t,sp:Math.random()*Math.PI*2,royalGame:g});}}
 function clearFlight(g){const s=g?.royalPotential;if(!s||g!==G||typeof COIN9==='undefined')return;GPEND9=Math.max(0,GPEND9-(s.flight||[]).reduce((n,f)=>n+f.g,0));s.flight=[];COIN9=COIN9.filter(c=>{if(c.royalGame!==g)return true;GPEND9=Math.max(0,GPEND9-c.g);return false;});}
 function advance(g){
  const s=g?.royalPotential;if(!s)return;launchFlight(g,s);if(s.settled)return;
  if(g.over){settle(g,s,true);return;}
  const now=nowMs();
  while(!s.settled&&now>=s.nextAt){
   const at=s.nextAt,first=s.cycle===0,win=s.cycle<s.successes;
   if(s.phase==='up'){
    if(win){s.stage++;s.last=2**s.stage;burst(s,at);}else{s.failedAt=at;if(now-at<100)sound('fail');if(!s.award){settle(g,s,true);break;}}   /* 12/09 사용자 지시: 꽝(보상 0)이면 연출 끝까지 안 기다리고 바로 배팅 버튼 다시 활성화 */
    phase(s,'hang',at,first?600:300);
   }else if(s.phase==='hang'){if(now-at<100)sound('down');phase(s,'down',at,first?420:200);}
   else if(s.phase==='down'){if(win){s.hop=0;impact(s,at,0);phase(s,'bounce',at,hops[0][1]);}else{s.coinGoneAt=at;phase(s,'confirm',at,model.confirmMs);}}
   else if(s.phase==='bounce'){
    s.hop++;impact(s,at,s.hop);
    if(s.hop>=(win?hops.length:2))phase(s,win?'rest':'confirm',at,win?70:model.confirmMs);
    else phase(s,'bounce',at,hops[s.hop][1]);
   }else if(s.phase==='rest'){s.cycle++;if(now-at<100)sound('toss',s.cycle);phase(s,'up',at,340);}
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
 function anchor(s){return{x:fzX(s.T.x+s.headDx),y:fzY(s.T.y+s.headDy)};}
 function labelAnchor(s){const a=anchor(s);return{x:a.x,y:a.y-43};}
 function pose(s){
  const a=anchor(s),r=17,rest=a.y-r-2,rise=126,p=clamp((nowMs()-s.phaseAt)/(s.nextAt-s.phaseAt),0,1),win=s.cycle<s.successes,turn=(s.cycle===0?5:3)*Math.PI*2+(win?0:Math.PI);
  let y=rest,angle=turn;
  if(s.phase==='up'){y=rest-rise*(1-(1-p)**3);angle=turn*(1-(1-p)**2.2);}
  else if(s.phase==='hang')y=rest-rise-Math.sin(p*Math.PI)*3;
  else if(s.phase==='down'){y=rest-rise+rise*p**2.4;angle=turn+Math.PI*2*p;}
  else if(s.phase==='bounce'&&hops[s.hop])y=rest-4*hops[s.hop][0]*p*(1-p);
  return{x:a.x,y,r,angle,apex:rest-rise,rest,win};
 }
 function glowSprite(color){let c=glows.get(color);if(c)return c;c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);q.addColorStop(0,color);q.addColorStop(.4,color);q.addColorStop(1,'rgba(255,190,46,0)');g.fillStyle=q;g.fillRect(0,0,128,128);glows.set(color,c);return c;}
 function drawCoin(im,x,y,r,angle=0,glow=true){
  im=Math.cos(angle)<0?back:front;if(!im.complete||!im.naturalWidth)return;const box=opaque(im),bw=box.r-box.l+1,bh=box.b-box.t+1,face=Math.max(.08,Math.abs(Math.cos(angle)));
  ctx.save();ctx.translate(x,y);if(glow){ctx.save();ctx.globalCompositeOperation='lighter';const g=r+8;ctx.drawImage(glowSprite('rgba(255,190,46,.34)'),-g,-g,g*2,g*2);ctx.restore();}
  // Same somersault axis as demo A: every half turn exposes the other face.
  const sc=r*2/Math.max(bw,bh);ctx.scale(1,face);ctx.drawImage(im,-(box.l+box.r+1)*sc/2,-(box.t+box.b+1)*sc/2,im.naturalWidth*sc,im.naturalHeight*sc);ctx.restore();
 }
 function sparkPoint(x,y){const d=Math.hypot(x,y),k=d?78*Math.tanh(d/78)/d:1;return{x:x*k,y:y*k};}
 function goldenA(s,o,now){
  s.rings=s.rings.filter(q=>now-q.at<700);for(const q of s.rings){const t=(now-q.at)/1000;if(t<0)continue;const life=.7-t;ctx.save();ctx.strokeStyle=`hsla(45,100%,65%,${Math.max(life,0)})`;ctx.lineWidth=16*Math.max(life,0)*.5;ctx.beginPath();ctx.arc(o.x,o.apex,10+68*(1-(1-t/.7)**3),0,Math.PI*2);ctx.stroke();ctx.restore();}
  s.particles=s.particles.filter(p=>now-p.at<p.life);for(const p of s.particles){const t=(now-p.at)/1000,life=p.life/1000-t,a=sparkPoint(p.x+p.vx*t,p.y+p.vy*t+162.5*t*t),x=o.x+a.x,y=(p.landing?o.rest+o.r:o.apex)+a.y;ctx.save();ctx.globalAlpha*=Math.max(0,Math.min(life,1));if(p.coin)drawCoin(front,x,y,p.r*1.4,p.rot+t*9,false);else{const b=sparkPoint(p.x+p.vx*(t-.035),p.y+p.vy*t+162.5*t*t-(p.vy+325*t)*.035);ctx.strokeStyle=`hsl(${p.hue} 100% 65%)`;ctx.lineWidth=p.r*.7;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(o.x+b.x,(p.landing?o.rest+o.r:o.apex)+b.y);ctx.stroke();}ctx.restore();}
  if(s.glintAt!=null){const t=(now-s.glintAt)/1000,v=t<.09?t/.09:Math.max(0,1-(t-.09)/.4);if(v>0){ctx.save();ctx.translate(o.x+15,o.y-15);ctx.rotate(t*.8);ctx.drawImage(glowSprite('rgba(255,255,255,.8)'),-32*v,-32*v,64*v,64*v);ctx.fillStyle='#fff';for(let i=0;i<4;i++){ctx.rotate(Math.PI/2);ctx.beginPath();ctx.moveTo(-5*v,0);ctx.lineTo(0,-42*v);ctx.lineTo(5*v,0);ctx.fill();}ctx.beginPath();ctx.arc(0,0,7*v,0,Math.PI*2);ctx.fill();ctx.restore();}}
 }
 function draw(){
  if(!G)return;advance(G);const s=G.royalPotential;if(!s)return;
  const spendAge=(nowMs()-s.spentAt)/1000;if(spendAge>=0&&spendAge<.85){ctx.save();ctx.globalAlpha=Math.min(1,(.85-spendAge)/.23);text('-'+s.stake.toLocaleString('en-US'),HUD.gold.x+HUD.gold.w*.5,HUD.gold.y-10-spendAge*32,29,'#ff554e',{stroke:'#391b19',lw:4});ctx.restore();}
  if(s.settled&&nowMs()-s.finishedAt>950)return;
  const now=nowMs(),o=pose(s),color=model.multiplierColor(s.stage),labelPoint=labelAnchor(s);
  ctx.save();ctx.globalAlpha=s.settled?Math.min(1,(950-(now-s.finishedAt))/240):1;
  goldenA(s,o,now);if(s.coinGoneAt==null)drawCoin(front,o.x,o.y,o.r,o.angle);
  const style={stroke:'#2a1d16',lw:4},confirm=s.phase==='confirm'||s.settled;
  const label=s.settled?(s.award?'+'+Math.floor(s.award).toLocaleString('en-US')+'G':'보상 없음'):confirm?(s.last?'×'+String(s.last)+' 확정':'실패'):s.last?'×'+String(s.last):'';
  if(label){ctx.save();ctx.translate(labelPoint.x,labelPoint.y);const changedAt=s.settled?s.finishedAt:s.phase==='confirm'?s.phaseAt:s.stageAt,q=Math.min(1,Math.max(0,(now-changedAt)/260)),scale=q<.38?.72+.4*(1-(1-q/.38)**3):1+.12*Math.exp(-5*(q-.38)/.62)*Math.cos((q-.38)/.62*Math.PI*2);ctx.scale(scale,scale);ctx.shadowColor=s.settled?'#ffb400':'#ff7a00';ctx.shadowBlur=8;text(label,0,0,32,s.settled?'#ffd23f':color,style);ctx.restore();}
  if(s.failedAt!=null&&now-s.failedAt<800)text('실패!',labelPoint.x,labelPoint.y-35,25,'#ff5544',style);
  ctx.restore();
 }
 function buttonRect(T,x=T.x,y=T.y){const w=Math.min(160,Math.max(132,PLOTS[T.side].w/COLS+16));return{x:x-w/2,y:y+FOOT_DY+36,w,h:52};}
 function buttonVisible(T){return !!G&&G.selTower===T&&unlocked(T)&&!T.stored&&!T._adios&&!(T.hideUntil&&nowMs()<T.hideUntil);}
 function drawButton(T,b=buttonRect(T)){
  if(!buttonVisible(T))return false;const stake=stakeFor(T),ok=wagers()<model.maxWagers&&!busy()&&!T.walk&&!T.fuse&&!(T.wbStun>0)&&G.stones>=model.clovers&&G.gold>=stake;
  if(!window.__wdDrawBtnC?.(ctx,ok?'yellow':'gray',b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:7,lw:2,fill:ok?'#d9aa43':'#9b9079',stroke:'#694b26'});
  const fs=17,style={stroke:'#30251c',lw:2.5},label='배팅 '+wagers()+'/3';ctx.save();ctx.font=canvasFont(fs);const tw=ctx.measureText(label).width,total=tw+28,left=b.x+(b.w-total)/2,yy=b.y+b.h/2;
  text(label,left,yy,fs,'#fff8ec',Object.assign({align:'left'},style));stoneIcon(left+tw+12,yy,5);text('1',left+total,yy,fs,'#fff8ec',Object.assign({align:'right'},style));ctx.restore();return true;
 }
 function tap(p){if(!G||G.over||G.storageOpen||G.settingsOpen)return false;if(G.selTower&&inR(p,infoRect(G.selTower)))return false;const q=fzS(p),T=G.selTower;if(!buttonVisible(T)||!G.towers.includes(T)||!inR(q,buttonRect(T)))return false;if(start(T))SFX.play('click');return true;}
 Object.assign(api,{level,unlocked,stakeFor,busy,wagers,locked,start,settle,advance,draw,buttonRect,drawButton,tap,pose,anchor,labelAnchor,clearFlight,sparkPoint,front,back,multiplierColor:model.multiplierColor});
 // 12/07: the 배팅 button is drawn after the whole field (units, mobs, effects) so mobs never cover it.
 const oldField=drawField;drawField=function(){const r=oldField.apply(this,arguments);const T=G?.selTower;if(T&&buttonVisible(T)){ctx.save();if(typeof FZ!=='undefined'&&FZ){ctx.translate(FZ.tx,FZ.ty);ctx.scale(FZ.z,FZ.z);}drawButton(T,buttonRect(T));ctx.restore();}return r;};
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
 const oldNew=newGame;newGame=function(){if(G?.royalPotential){settle(G,G.royalPotential,true);clearFlight(G);}return oldNew.apply(this,arguments);};
 window.addEventListener('pagehide',()=>{if(G?.royalPotential){settle(G,G.royalPotential,true);clearFlight(G);}});
 Object.assign(window.__wd,{update});
})();
