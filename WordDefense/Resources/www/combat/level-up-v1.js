/* User selection: column #1 without expanding rings; quick anchored elastic motion;
   sound #4 through the game's SFX bus, without opening wind or low-frequency thump. */
(()=>{
 'use strict';
 const duration=.66,motionDuration=.5,clamp=x=>Math.max(0,Math.min(1,x)),out=x=>1-(1-clamp(x))**3;
 const beam=document.createElement('canvas');beam.width=96;beam.height=192;
 const bc=beam.getContext('2d');let g=bc.createLinearGradient(0,0,96,0);
 g.addColorStop(0,'#ffb33200');g.addColorStop(.32,'#ffca7255');g.addColorStop(.5,'#fff4bbdd');g.addColorStop(.68,'#ffca7255');g.addColorStop(1,'#ffb33200');bc.fillStyle=g;bc.fillRect(0,0,96,192);
 bc.globalCompositeOperation='destination-in';g=bc.createLinearGradient(0,0,0,192);g.addColorStop(0,'#0000');g.addColorStop(.6,'#000a');g.addColorStop(1,'#000f');bc.fillStyle=g;bc.fillRect(0,0,96,192);
 const particles=Array.from({length:16},(_,i)=>({x:Math.sin(i*14.27)*35,d:(i%5)*.025,v:85+(i*37%80),size:1.4+(i%3)*.65}));
 const age=T=>G&&T?.levelUpAt!=null?G.t-T.levelUpAt:1e9;
 function motion(T){
  const t=age(T);if(t<0||t>=motionDuration)return{x:1,y:1};
  let y;if(t<.055)y=1-.09*out(t/.055);else if(t<.14)y=.91+.28*out((t-.055)/.085);else y=1+.19*Math.exp(-(t-.14)*14)*Math.cos((t-.14)*30);
  return{x:1-(y-1)*.45,y};
 }
 function sound(){SFX.play('levelUp4',.9);}
 function trigger(T,audible=true){if(!G||!T)return;T.levelUpAt=G.t;T.squash=0;if(audible)sound();}
 function draw(T,x,y,sc=1){
  const t=age(T);if(t<0||t>=duration)return;
  const env=out(t/.055)*(1-out((t-.19)/.47)),w=50*out(t/.1)*(1-.28*out(t/.35));
  ctx.save();ctx.translate(x,y+FOOT_DY);ctx.scale(sc,sc);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=env*.75;ctx.drawImage(beam,-w/2,-142,w,142);
  for(const p of particles){const a=(t-p.d)/.5;if(a<0||a>1)continue;const yy=-6-a*p.v,alpha=Math.sin(Math.PI*a)*(1-a*.45);ctx.globalAlpha=alpha*.9;ctx.fillStyle='#fff0b5';ctx.beginPath();ctx.arc(p.x,yy,p.size*(1-a*.35),0,Math.PI*2);ctx.fill();}
  ctx.restore();
 }
 // Reuse the native upgrade purchase rules, replacing only that upgrade's ring/sound.
 function wrapBuy(original){return function(group,...args){
  const first=G?.fx?.length||0,play=SFX.play;
  SFX.play=function(name,...a){if(name==='merge')return;return play.call(this,name,...a);};
  let ok;try{ok=original.call(this,group,...args);}finally{SFX.play=play;}
  if(ok){G.fx=G.fx.filter((f,i)=>i<first||f.k!=='ring');const units=G.towers.filter(T=>T.side==='me'&&ROLE_GROUP[T.role]===group&&!noUpg(T.role));for(const T of units)trigger(T,false);sound();}
  return ok;
 };}
 buyUpg=wrapBuy(buyUpg);buyAllIn=wrapBuy(buyAllIn);
 const before=drawTower;drawTower=function(T,x,y,sc,ghost,noTag){if(ghost)return before.apply(this,arguments);const m=motion(T);ctx.save();ctx.translate(x,y+FOOT_DY);ctx.scale(m.x,m.y);ctx.translate(-x,-y-FOOT_DY);let result;try{result=before.apply(this,arguments);}finally{ctx.restore();}draw(T,x,y,sc);return result;};
 window.WDLevelUp={duration,motionDuration,motion,draw,trigger,sound,style:'column-1-no-ring',soundStyle:'sound-4-no-wind-no-thump'};
 Object.assign(window.__wd,{buyUpg,buyAllIn,drawTower});
})();

