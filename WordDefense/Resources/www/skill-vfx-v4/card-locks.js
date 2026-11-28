/* A short shutter slam; card capacity remains in the native wave pipeline. */
(()=>{
 const drawBeforeLocks=drawHud;
 drawHud=function(){
  drawBeforeLocks.apply(this,arguments);if(!G||G.wb)return;
  const cap=cardCapacity();if(cap>=CFG.TILE_COUNT)return;
  for(let i=cap;i<CFG.TILE_COUNT;i++){
   const r=homeRect(i),fresh=G.cardLockIndex===i,t=fresh?Math.max(0,G.t-(G.cardLockAt??-10)):10;
   const drop=Math.min(1,t/.14)**3,bounce=t>=.14&&t<.30?-Math.sin((t-.14)/.16*Math.PI)*3:0;
   if(fresh&&t>=.14&&G.cardLockSoundAt!==G.cardLockAt){G.cardLockSoundAt=G.cardLockAt;SFX.play('wbthud');}
   ctx.save();rr(r.x+2,r.y+2,r.w-4,r.h-4,7);ctx.clip();ctx.translate(0,-(1-drop)*(r.h+4)+bounce);
   const g=ctx.createLinearGradient(r.x,r.y,r.x,r.y+r.h);g.addColorStop(0,'#71828e');g.addColorStop(.18,'#475969');g.addColorStop(1,'#263747');ctx.fillStyle=g;ctx.strokeStyle='#16212a';ctx.lineWidth=3;rr(r.x+3,r.y+2,r.w-6,r.h-4,6);ctx.fill();ctx.stroke();
   for(let j=1;j<=3;j++){const y=r.y+r.h*j/4;ctx.beginPath();ctx.moveTo(r.x+5,y);ctx.lineTo(r.x+r.w-5,y);ctx.lineWidth=2;ctx.strokeStyle='#1e2c38';ctx.stroke();ctx.beginPath();ctx.moveTo(r.x+5,y+1.5);ctx.lineTo(r.x+r.w-5,y+1.5);ctx.lineWidth=.8;ctx.strokeStyle='#a1afb455';ctx.stroke();}
   const cx=r.x+r.w/2,cy=r.y+r.h/2;ctx.translate(cx,cy);
   ctx.beginPath();ctx.arc(0,-5,7,Math.PI,0);ctx.lineTo(7,3);ctx.strokeStyle='#172534';ctx.lineWidth=5;ctx.stroke();ctx.strokeStyle='#b8c6cd';ctx.lineWidth=2;ctx.stroke();
   ctx.fillStyle='#a5b7c3';ctx.strokeStyle='#1c2936';ctx.lineWidth=2;rr(-11,0,22,17,3);ctx.fill();ctx.stroke();ctx.fillStyle='#283a49';ctx.beginPath();ctx.arc(0,7,2.4,0,Math.PI*2);ctx.fill();ctx.fillRect(-1,7,2,5);ctx.restore();
  }
 };
 Object.assign(window.__wd,{cardCapacity,drawHud});
})();
