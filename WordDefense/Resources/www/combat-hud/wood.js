/* Selected wood HUD art. Layout, hit areas and action buttons remain native. */
(() => {
  'use strict';
  const root=new URL('.',document.currentScript.src),images={};
  const api=window.WDWoodHUD={ready:false,errors:[],scale:1.03};
  api.baseHUD=JSON.parse(JSON.stringify(HUD));
  // Grow the footer toward the field, anchored to the screen's bottom centre.
  // Native input uses these same rectangles; no separate visual-only scaling.
  const gain=api.scale;
  for(const [name,b] of Object.entries(HUD)){
    if(name==='frame')continue;
    b.x=W/2+(b.x-W/2)*gain;b.y=H+(b.y-H)*gain;b.w*=gain;b.h*=gain;
  }
  HUD.frame.x=W/2+(HUD.frame.x-W/2)*gain;HUD.frame.w*=gain;
  HUD.frame.y=H+(HUD.frame.y-H)*gain;HUD.frame.h=H-HUD.frame.y;
  TILE.homeW*=gain;TILE.homeH*=gain;TILE.gap*=gain;TILE.homeY=H+(TILE.homeY-H)*gain;
  if(typeof G!=='undefined'&&G?.tiles)for(const t of G.tiles){if(t.state!=='hand')continue;const h=homeRect(t.i);t.x=h.x+h.w/2;t.y=h.y+h.h/2;t.w=h.w;t.h=h.h;}
  const mergeBottom=Math.min(1014+EXT,HUD.tray.y-14),mergeShift=mergeBottom-(1014+EXT);
  for(const b of new Set([M_CANCEL,M_OK,M_FUSE]))b.y+=mergeShift;
  const oldMergeLayout=layoutMergePanel;
  layoutMergePanel=function(M){oldMergeLayout(M);MPANEL.y=mergeBottom-MPANEL.h;};
  api.loaded=Promise.all(['frame','tile','wild','plate'].map(async key=>{
    const im=new Image();im.src=new URL((key==='frame'?'frame-slots':key)+'.webp?v=4',root).href;await im.decode();images[key]=im;
  })).then(()=>{api.ready=true;}).catch(e=>{api.errors.push(String(e));console.warn('Wood HUD art unavailable',e);});
  function pill(x,y,w,h){
    // Rounded ends scale uniformly; only the straight centre stretches.
    const im=images.plate,s=56,d=h/2,sw=im.naturalWidth,sh=im.naturalHeight;
    ctx.drawImage(im,0,0,s,sh,x,y,d,h);
    ctx.drawImage(im,s,0,sw-2*s,sh,x+d,y,w-2*d,h);
    ctx.drawImage(im,sw-s,0,s,sh,x+w-d,y,d,h);
  }
  const oldFrame=drawHudFrame,oldTile=drawTile;
  drawHudFrame=function(){
    if(!api.ready)return oldFrame.apply(this,arguments);
    const f=HUD.frame;
    // The frame's rounded lower corners reveal the canvas beneath them.
    // Clear the old grass colour from that narrow footer edge first.
    ctx.save();ctx.fillStyle='#0a0a10';ctx.fillRect(0,H-24,W,24);ctx.restore();
    ctx.drawImage(images.frame,f.x,f.y,f.w,f.h);
    if(mainElement()<0)gem(W/2,f.y+1,11,'#5ec8f0');
  };
  api.drawTray=function(tr){
    if(!api.ready)return false;
    // Six recessed sockets are baked into the frame at native homeRect bounds.
    return true;
  };
  api.drawCounter=function(b){
    if(!api.ready||!(b===HUD.gold||b===HUD.stone))return false;
    pill(b.x,b.y,b.w,b.h);return true;
  };
  api.drawProgressFrame=function(b){
    if(!api.ready)return false;
    pill(b.x-7,b.y-6,b.w+14,b.h+12);return true;
  };
  drawTile=function(t){
    // Native cards retain every feedback cue, including red failed words,
    // borrowed merge cards and card backs. Only their normal face is replaced.
    if(!api.ready||t.red>0||t.fromHand||t.flip<.5)return oldTile.apply(this,arguments);
    if(t.state==='deal')return;
    let sx=1+t.q,sy=1-t.q;const st=Math.min(.22,Math.hypot(t.vx,t.vy)/5000);
    if(Math.abs(t.vx)>Math.abs(t.vy)){sx+=st;sy-=st*.7;}else{sy+=st;sx-=st*.7;}
    const fx=Math.max(.04,Math.abs(Math.cos(t.flip*Math.PI)));let ox=0,k=1;
    if(t.state==='fail')ox=Math.sin(t.t*75)*7*Math.max(0,1-t.t/CFG.FAIL_SHOW);
    if(t.state==='pop')k=1+t.t*1.4;
    if(t.state==='vanish'||t.state==='fade')k=1-t.t*.8;
    ctx.save();ctx.globalAlpha=clamp(t.a,0,1);ctx.translate(t.x+ox,t.y);ctx.rotate(t.rot);ctx.scale(sx*fx*k,sy*k);
    const wild=t.ch===WILD;ctx.drawImage(images[wild?'wild':'tile'],-t.w/2-1,-t.h/2-1,t.w+2,t.h+8);
    text(t.ch,0,3,Math.round(Math.min(t.h,t.w*1.05)*.64),wild?'#7a3fc0':COL.ink);
    if(wild){starPath(-t.w/2+14,-t.h/2+14,7);ctx.fillStyle='#ffe49a';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=COL.ink;ctx.stroke();}
    ctx.restore();
  };
})();
