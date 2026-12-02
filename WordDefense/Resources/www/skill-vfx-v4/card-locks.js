/* Approved cartoon lock, without chains or a metal door. Native card capacity is unchanged. */
(()=>{
 const lockImage=new Image();lockImage.src='hero-ui/assets/card-lock-cartoon-v1.png';
 const drawBeforeLocks=drawHud;
 drawHud=function(){
  drawBeforeLocks.apply(this,arguments);if(!G||G.wb)return;
  const cap=cardCapacity();if(cap>=CFG.TILE_COUNT)return;
  // The first closed slot is the pocket; the remaining letters start at index one.
  for(let i=cap+1;i<CFG.TILE_COUNT;i++){
   const r=homeRect(i),fresh=G.cardLockIndex===i,t=fresh?Math.max(0,G.t-(G.cardLockAt??-10)):10;
   const drop=Math.min(1,t/.14)**3,bounce=t>=.14&&t<.30?-Math.sin((t-.14)/.16*Math.PI)*3:0;
   if(fresh&&t>=.14&&G.cardLockSoundAt!==G.cardLockAt){G.cardLockSoundAt=G.cardLockAt;SFX.play('wbthud');}
   ctx.save();
   if(!window.WDWoodHUD?.drawLockedFace?.(r)){ctx.fillStyle='#292f39';ctx.strokeStyle='#454d58';ctx.lineWidth=2;rr(r.x+1,r.y-7,r.w-2,r.h+10,14);ctx.fill();ctx.stroke();}
   rr(r.x+2,r.y+2,r.w-4,r.h-4,13);ctx.clip();
   ctx.translate(0,-(1-drop)*(r.h+4)+bounce);
   const centre=window.WDWoodHUD?.faceCenter?.(r)||{x:r.x+r.w/2,y:r.y+r.h/2},cx=centre.x,cy=centre.y;ctx.translate(cx,cy);
   if(lockImage.complete&&lockImage.naturalWidth){const size=Math.min(r.w*.78,r.h*.82);ctx.drawImage(lockImage,-size/2,-size/2,size,size);}
   ctx.restore();
  }
 };
 Object.assign(window.__wd,{cardCapacity,drawHud});
})();
