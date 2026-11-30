/* Native HUD plates; card art, recesses and hit areas share native rectangles. */
(() => {
  'use strict';
  const root=new URL('.',document.currentScript.src),images={},glyphs=new Map();
  const api=window.WDWoodHUD={ready:false,errors:[],scale:1,mode:'tiles-only',drawTray:()=>false,drawCounter:()=>false,drawProgressFrame:()=>false};
  api.baseHUD=JSON.parse(JSON.stringify(HUD));
  TILE.homeW=(HUD.tray.w-8-(CFG.TILE_COUNT-1)*TILE.gap)/CFG.TILE_COUNT;
  // The 256×259 card was being flattened into a 107×100 box. Grow the tray
  // upward by the missing height; counters and action buttons keep their anchors.
  TILE.homeH=TILE.homeW*259/256;
  const extra=Math.max(0,TILE.homeH+8-HUD.tray.h);
  HUD.tray.y-=extra;HUD.tray.h+=extra;HUD.frame.y-=extra;HUD.frame.h+=extra;
  TILE.homeY=HUD.tray.y+4;
  api.cardAspect=256/259;api.trayGrowth=extra;
  // Keep the approved original plate's four corners inside the canvas.
  const frame=new Image();frame.src=new URL('frame-original.webp',root).href;
  let frameCache=null,frameKey='';
  api.drawFrame=function(f){
    if(!frame.complete||!frame.naturalWidth)return false;
    const k=VIEW.s*VIEW.dpr,key=[W,H,f.y,k].join('|'),x=2,y=f.y,w=W-4,h=H-y-2;
    if(key!==frameKey){
      const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
      const g=c.getContext('2d');g.scale(k,k);g.imageSmoothingQuality='high';
      const src=110,corner=21,iw=frame.naturalWidth,ih=frame.naturalHeight;
      const xs=[0,src,iw-src,iw],ys=[0,src,ih-src,ih],dx=[0,corner,w-corner,w],dy=[0,corner,h-corner,h];
      for(let row=0;row<3;row++)for(let col=0;col<3;col++)g.drawImage(frame,xs[col],ys[row],xs[col+1]-xs[col],ys[row+1]-ys[row],dx[col],dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row]);
      frameCache=c;frameKey=key;
    }
    ctx.drawImage(frameCache,x,y,w,h);return true;
  };
  if(typeof G!=='undefined'&&G?.tiles)for(const t of G.tiles){if(t.state!=='hand')continue;const r=homeRect(t.i);t.x=r.x+r.w/2;t.y=r.y+r.h/2;t.w=r.w;t.h=r.h;}
  const mergeBottom=Math.min(1014+EXT,HUD.tray.y-14),mergeShift=mergeBottom-(1014+EXT);
  for(const b of new Set([M_CANCEL,M_OK,M_FUSE]))b.y+=mergeShift;
  const oldMergeLayout=layoutMergePanel;
  layoutMergePanel=function(M){oldMergeLayout(M);MPANEL.y=mergeBottom-MPANEL.h;};
  function shade(im,kind){
    const cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
    const g=cv.getContext('2d');g.drawImage(im,0,0);const pixels=g.getImageData(0,0,cv.width,cv.height),p=pixels.data;
    for(let i=0;i<p.length;i+=4){const l=.299*p[i]+.587*p[i+1]+.114*p[i+2];
      if(kind==='locked'){p[i]=16+l*.12;p[i+1]=20+l*.13;p[i+2]=26+l*.15;}
      else if(kind==='slot'){p[i]=12+l*.10;p[i+1]=7+l*.07;p[i+2]=4+l*.04;}
      else if(l>70){p[i]=70+l*.72;p[i+1]=25+l*.35;p[i+2]=20+l*.27;}
    }
    g.putImageData(pixels,0,0);return cv;
  }
  api.loaded=Promise.all(['tile','wild'].map(async key=>{
    const im=new Image();im.src=new URL(key+'.webp?v=4',root).href;await im.decode();images[key]=im;
  })).then(()=>{for(const key of ['locked','slot','red'])images[key]=shade(images.tile,key);api.ready=true;}).catch(e=>{api.errors.push(String(e));console.warn('Letter card art unavailable',e);});
  function face(key,r){if(!api.ready)return false;ctx.drawImage(images[key],r.x,r.y,r.w,r.h);return true;}
  api.drawSlot=(r,pool=false)=>{if(!api.ready)return false;if(!pool)return face('slot',r);ctx.save();rr(r.x,r.y,r.w,r.h,Math.min(r.w,r.h)*.2);ctx.fillStyle='#e2cfa6';ctx.fill();ctx.restore();return true;};
  api.drawLockedFace=r=>face('locked',r);
  api.faceCenter=r=>({x:r.x+r.w/2,y:r.y+r.h*121.5/259});
  api.drawEmptySlot=function(r,color='#c9a26b',card=false){
    if(!api.ready)return false;ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.w/256,r.h/259);
    ctx.setLineDash([20,16]);ctx.lineDashOffset=-G.t*28;ctx.lineWidth=5;ctx.strokeStyle=color;
    // card=true (center word row): trace the letter card's own silhouette (tile.webp 256x259, corner ~60) so the empty slot has the placed card's exact aspect and corner radius.
    if(card)rr(2.5,2.5,251,254,60);else rr(22,22,212,199,36);ctx.stroke();ctx.restore();return true;
  };
  api.drawTray=function(tr){
    if(!api.ready)return false;
    panel(tr.x,tr.y,tr.w,tr.h,{r:16,lw:4,fill:'#3e2717'});
    ctx.fillStyle='#00000035';rr(tr.x+3,tr.y+3,tr.w-6,10,8);ctx.fill();
    const waiting=G.tileT<=0&&!G.tiles.some(t=>t.state==='hand'||t.state==='deal');
    if(waiting){
      ctx.save();ctx.strokeStyle='#6e4a2c';ctx.lineWidth=2;
      for(let i=1;i<CFG.TILE_COUNT;i++){const r=homeRect(i),x=r.x-TILE.gap/2;ctx.beginPath();ctx.moveTo(x,tr.y+4);ctx.lineTo(x,tr.y+tr.h-4);ctx.stroke();}
      ctx.restore();
    }else for(let i=0;i<CFG.TILE_COUNT;i++)api.drawSlot(homeRect(i));
    return true;
  };
  const oldTile=drawTile;
  drawTile=function(t){
    if(!api.ready||t.flip<.5)return oldTile.apply(this,arguments);
    if(t.state==='deal')return;
    let sx=1+t.q,sy=1-t.q;const st=Math.min(.22,Math.hypot(t.vx,t.vy)/5000);
    if(Math.abs(t.vx)>Math.abs(t.vy)){sx+=st;sy-=st*.7;}else{sy+=st;sx-=st*.7;}
    const fx=Math.max(.04,Math.abs(Math.cos(t.flip*Math.PI)));let ox=0,k=1;
    if(t.state==='fail')ox=Math.sin(t.t*75)*7*Math.max(0,1-t.t/CFG.FAIL_SHOW);
    if(t.state==='pop')k=1+t.t*1.4;
    if(t.state==='vanish'||t.state==='fade')k=1-t.t*.8;
    ctx.save();ctx.globalAlpha=clamp(t.a,0,1);ctx.translate(t.x+ox,t.y);ctx.rotate(t.rot);ctx.scale(sx*fx*k,sy*k);
    const dx=-t.w/2,dy=-t.h/2,dw=t.w,dh=t.h,wild=t.ch===WILD;
    ctx.drawImage(images[t.red>0?'red':wild?'wild':'tile'],dx,dy,dw,dh);
    const matrix=ctx.getTransform(),requested=Math.round(Math.min(t.h,t.w*1.05)*.64);
    const size=!matrix.b&&!matrix.c&&matrix.a>0?Math.max(1,Math.round(requested*matrix.a))/matrix.a:requested;
    const font=canvasFont(size),key=t.ch+'|'+font+'|'+document.fonts.status;
    ctx.font=font;ctx.textAlign='left';ctx.textBaseline='alphabetic';
    let metrics=glyphs.get(key);
    if(!metrics){const m=ctx.measureText(t.ch);metrics={left:m.actualBoundingBoxLeft||0,right:m.actualBoundingBoxRight||m.width,ascent:m.actualBoundingBoxAscent||size*.8,descent:m.actualBoundingBoxDescent||0};if(glyphs.size>=512)glyphs.delete(glyphs.keys().next().value);glyphs.set(key,metrics);}
    const cx=dx+dw/2,cy=dy+dh*121.5/259;
    ctx.fillStyle=t.red>0?'#5a1408':wild?'#7a3fc0':COL.ink;
    ctx.fillText(t.ch,cx-(metrics.right-metrics.left)/2,cy+(metrics.ascent-metrics.descent)/2);
    if(t.fromHand){
      ctx.save();ctx.translate(dx,dy);ctx.scale(dw/256,dh/259);rr(22,22,212,199,36);ctx.lineWidth=5;ctx.strokeStyle='#78afe0';ctx.stroke();ctx.restore();
      ctx.beginPath();ctx.arc(dx+dw*.90,dy+dh*.105,6,0,6.283);ctx.fillStyle='#4f8fe0';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=COL.ink;ctx.stroke();
    }
    ctx.restore();
  };
})();
