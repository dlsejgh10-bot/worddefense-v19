/* Native combat HUD. Only the letter-card faces use selected art. */
(() => {
  'use strict';
  const root=new URL('.',document.currentScript.src),images={};
  const api=window.WDWoodHUD={ready:false,errors:[],scale:1,mode:'tiles-only',drawTray:()=>false,drawCounter:()=>false,drawProgressFrame:()=>false};
  api.baseHUD=JSON.parse(JSON.stringify(HUD));
  // Keep the native merge panel clear of the original card tray.
  const mergeBottom=Math.min(1014+EXT,HUD.tray.y-14),mergeShift=mergeBottom-(1014+EXT);
  for(const b of new Set([M_CANCEL,M_OK,M_FUSE]))b.y+=mergeShift;
  const oldMergeLayout=layoutMergePanel;
  layoutMergePanel=function(M){oldMergeLayout(M);MPANEL.y=mergeBottom-MPANEL.h;};
  api.loaded=Promise.all(['tile','wild'].map(async key=>{
    const im=new Image();im.src=new URL(key+'.webp?v=4',root).href;await im.decode();images[key]=im;
  })).then(()=>{
    const im=images.tile,cv=document.createElement('canvas');cv.width=im.naturalWidth;cv.height=im.naturalHeight;
    const g=cv.getContext('2d');g.drawImage(im,0,0);const pixels=g.getImageData(0,0,cv.width,cv.height);
    for(let i=0;i<pixels.data.length;i+=4){const p=pixels.data,l=.299*p[i]+.587*p[i+1]+.114*p[i+2];p[i]=16+l*.12;p[i+1]=20+l*.13;p[i+2]=26+l*.15;}
    g.putImageData(pixels,0,0);images.locked=cv;api.ready=true;
  }).catch(e=>{api.errors.push(String(e));console.warn('Letter card art unavailable',e);});
  api.drawLockedFace=function(r){if(!api.ready)return false;ctx.drawImage(images.locked,r.x-1,r.y-9,r.w+2,r.h+12);return true;};
  const glyphs=new Map();
  api.faceCenter=r=>({x:r.x+r.w/2,y:r.y-9+(r.h+12)*121.5/259});
  const oldTile=drawTile;
  drawTile=function(t){
    // Native cards retain every feedback cue, including red failed words,
    // borrowed merge cards and card backs. Only their normal face is replaced.
    if(!api.ready||t.red>0||t.flip<.5)return oldTile.apply(this,arguments);
    if(t.state==='deal')return;
    let sx=1+t.q,sy=1-t.q;const st=Math.min(.22,Math.hypot(t.vx,t.vy)/5000);
    if(Math.abs(t.vx)>Math.abs(t.vy)){sx+=st;sy-=st*.7;}else{sy+=st;sx-=st*.7;}
    const fx=Math.max(.04,Math.abs(Math.cos(t.flip*Math.PI)));let ox=0,k=1;
    if(t.state==='fail')ox=Math.sin(t.t*75)*7*Math.max(0,1-t.t/CFG.FAIL_SHOW);
    if(t.state==='pop')k=1+t.t*1.4;
    if(t.state==='vanish'||t.state==='fade')k=1-t.t*.8;
    ctx.save();ctx.globalAlpha=clamp(t.a,0,1);ctx.translate(t.x+ox,t.y);ctx.rotate(t.rot);ctx.scale(sx*fx*k,sy*k);
    const home=t.state==='hand'&&G.tiles.includes(t),dx=-t.w/2-1,dy=-t.h/2-(home?9:1),dw=t.w+2,dh=t.h+(home?12:8);
    const wild=t.ch===WILD;ctx.drawImage(images[wild?'wild':'tile'],dx,dy,dw,dh);
    const size=Math.round(Math.min(t.h,t.w*1.05)*.64),key=t.ch+'|'+size;
    let metrics=glyphs.get(key);
    if(!metrics){ctx.font=canvasFont(size);ctx.textAlign='left';ctx.textBaseline='alphabetic';const m=ctx.measureText(t.ch);metrics={left:m.actualBoundingBoxLeft||0,right:m.actualBoundingBoxRight||m.width,ascent:m.actualBoundingBoxAscent||size*.8,descent:m.actualBoundingBoxDescent||0};glyphs.set(key,metrics);}
    const cx=dx+dw/2,cy=dy+dh*121.5/259;
    text(t.ch,cx-(metrics.right-metrics.left)/2,cy+(metrics.ascent-metrics.descent)/2,size,wild?'#7a3fc0':COL.ink,{align:'left',base:'alphabetic'});
    if(t.fromHand){
      // Border follows the face inset in the original 256x259 card art.
      ctx.save();ctx.translate(dx,dy);ctx.scale(dw/256,dh/259);rr(22,22,212,199,36);ctx.lineWidth=5;ctx.strokeStyle='#78afe0';ctx.stroke();ctx.restore();
      ctx.beginPath();ctx.arc(dx+dw*.90,dy+dh*.105,6,0,6.283);ctx.fillStyle='#4f8fe0';ctx.fill();ctx.lineWidth=2;ctx.strokeStyle=COL.ink;ctx.stroke();
    }
    ctx.restore();
  };
})();
