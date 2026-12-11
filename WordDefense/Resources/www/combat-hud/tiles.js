/* Native HUD plates; card art, recesses and hit areas share native rectangles. */
(() => {
  'use strict';
  const root=new URL('.',document.currentScript.src),images={},glyphs=new Map();
  const api=window.WDWoodHUD={ready:false,errors:[],scale:1,mode:'tiles-only',drawTray:()=>false,drawCounter:()=>false,drawProgressFrame:()=>false};
  api.baseHUD=JSON.parse(JSON.stringify(HUD));
  // A tiny native expansion, with every input rectangle moved with its art.
  HUD.tray.x=9;HUD.tray.w=702;
  for(const key of ['tray','gold','stone','bar','reroll','upg','box'])HUD[key].y+=3;
  HUD.frame.y+=3;HUD.frame.h-=3;
  // iPhone home indicator: lift controls together while the wooden plate still
  // reaches the screen edge. Android keeps the newly aligned bottom anchors.
  const iphoneLift=window.__wdIOS&&SAFE.b>0?14/VIEW.s:0;
  if(iphoneLift){for(const key of ['tray','gold','stone','bar','reroll','upg','box'])HUD[key].y-=iphoneLift;HUD.frame.y-=iphoneLift;HUD.frame.h+=iphoneLift;}
  api.iphoneLift=iphoneLift;
  TILE.homeW=(HUD.tray.w-8-(CFG.TILE_COUNT-1)*TILE.gap)/CFG.TILE_COUNT;
  // The 256×259 card was being flattened into a 107×100 box. Grow the tray
  // upward by the missing height; counters and action buttons keep their anchors.
  TILE.homeH=TILE.homeW*259/256;
  CENTER.w=TILE.homeW;CENTER.h=TILE.homeH;
  const extra=Math.max(0,TILE.homeH+8-HUD.tray.h);
  HUD.tray.y-=extra;HUD.tray.h+=extra;HUD.frame.y-=extra;HUD.frame.h+=extra;
  TILE.homeY=HUD.tray.y+4;
  api.cardAspect=256/259;api.trayGrowth=extra;
  // Anchor the entire icon row above the finished frame, including hit areas.
  // The iPhone-only frame lift must not leave its old flag/speed anchors behind.
  const rowShift=Math.min(0,HUD.frame.y-8/VIEW.s-(IQ_QB.y+IQ_QB.h));
  IQ_QB.y+=rowShift;SPD_BTN.y+=rowShift;EMO_BTN.y+=rowShift;
  if(window.__wdWBP?.btn)window.__wdWBP.btn.y+=rowShift;
  api.cornerShift=rowShift;api.chipBottomLimit=CHIP_Y+12+rowShift;
  // Keep the approved original plate's four corners inside the canvas.
  const frame=new Image();frame.src=new URL('frame-original.webp',root).href;
  let frameCache=null,frameKey='';
  api.drawFrame=function(f){
    if(!frame.complete||!frame.naturalWidth)return false;
    const k=VIEW.s*VIEW.dpr,x=-3,y=f.y-1,w=W+6,h=H-y+3,key=[W,H,y,k,w,h].join('|');
    if(key!==frameKey){
      const c=document.createElement('canvas');c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);
      const g=c.getContext('2d');g.scale(k,k);g.imageSmoothingQuality='high';
      const src=110,corner=21,iw=frame.naturalWidth,ih=frame.naturalHeight;
      const xs=[0,src,iw-src,iw],ys=[0,src,ih-src,ih],dx=[0,corner,w-corner,w],dy=[0,corner,h-corner,h];
      for(let row=0;row<3;row++)for(let col=0;col<3;col++)g.drawImage(frame,xs[col],ys[row],xs[col+1]-xs[col],ys[row+1]-ys[row],dx[col],dy[row],dx[col+1]-dx[col],dy[row+1]-dy[row]);
      frameCache=c;frameKey=api.frameKey=key;api.frameHeight=h;
    }
    ctx.drawImage(frameCache,x,y,w,h);return true;
  };
  api.drawBackdropFrame=function(g){
    if(!frameCache||G?.wb)return;const r=cv.getBoundingClientRect(),q=r.width/W;
    g.drawImage(frameCache,r.left-3*q,r.top+(HUD.frame.y-1)*q,(W+6)*q,api.frameHeight*q);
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
  api.loaded=Promise.all(['tile','wild','tile-merge','wild-merge'].map(async key=>{
    const im=new Image();im.src=new URL(key+'-v6.png?v=1',root).href;await im.decode();images[key]=im;
  })).then(()=>{for(const key of ['locked','slot','red'])images[key]=shade(images.tile,key);api.ready=true;}).catch(e=>{api.errors.push(String(e));console.warn('Letter card art unavailable',e);});
  // Normalize transparent margins, so ordinary/wild/blue plates share visible edges.
  // Alpha above 32/255: faint generation residue is not the visible frame.
  const bounds={tile:[7,25,461,468],wild:[10,6,491,499],'tile-merge':[10,6,466,470],'wild-merge':[42,9,464,468],locked:[7,25,461,468],slot:[7,25,461,468],red:[7,25,461,468]};
  const faces=new Map();let facePixels=0;
  function face(key,r,stableW=r.w,stableH=r.h,scale){
    if(!api.ready)return false;
    if(!scale){const m=ctx.getTransform();scale=Math.hypot(m.a,m.b)||1;}
    const w=Math.max(1,Math.round(stableW*scale)),h=Math.max(1,Math.round(stableH*scale)),id=key+':'+w+':'+h;
    let c=faces.get(id);
    if(!c){
      const area=w*h;
      while(faces.size&&(faces.size>=64||facePixels+area>4*1024*1024)){const k=faces.keys().next().value,v=faces.get(k);facePixels-=v.width*v.height;faces.delete(k);}
      c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(images[key],...bounds[key],0,0,w,h);faces.set(id,c);facePixels+=area;
    }
    ctx.drawImage(c,r.x,r.y,r.w,r.h);return true;
  }
  api.artBounds=bounds;
  api.drawSlot=(r,pool=false)=>{if(!api.ready)return false;if(!pool)return face('slot',r);ctx.save();rr(r.x,r.y,r.w,r.h,Math.min(r.w,r.h)*.065);ctx.fillStyle='#e2cfa6';ctx.fill();ctx.restore();return true;};
  api.drawLockedFace=r=>face('locked',r);
  api.faceCenter=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
  api.drawEmptySlot=function(r,color='#c9a26b',card=false){
    if(!api.ready)return false;ctx.save();ctx.translate(r.x,r.y);ctx.scale(r.w/256,r.h/259);
    /* 12/11 사용자 지시 "가운데 점선을 애니 끄고 이어": 가운데 단어 줄(card=true)은 움직이는 점선 대신 이어진 실선. 다른 빈칸은 그대로 */
    if(card)ctx.setLineDash([]);else{ctx.setLineDash([20,16]);/* 12/11 사용자 지시 "애니 좀더 줄여": 점선 흐르는 움직임 끔(멈춘 점선) */}ctx.lineWidth=5;ctx.strokeStyle=color;
    // card=true (center word row): trace the letter card's own silhouette (tile.webp 256x259, corner ~60) so the empty slot has the placed card's exact aspect and corner radius.
    if(card)rr(2.5,2.5,251,254,28);else rr(2.5,2.5,251,254,28);ctx.stroke();ctx.restore();return true;
  };
  api.drawTray=function(tr){
    if(!api.ready)return false;
    panel(tr.x,tr.y,tr.w,tr.h,{r:16,lw:4,fill:'#3e2717'});
    ctx.fillStyle='#00000035';rr(tr.x+3,tr.y+3,tr.w-6,10,8);ctx.fill();
    const waiting=G.tileT<=0&&!G.tiles.some(t=>t.state==='hand'||t.state==='deal');
    if(!waiting)for(let i=0;i<CFG.TILE_COUNT;i++)api.drawSlot(homeRect(i));
    return true;
  };
  const glyphArt=new Map();
  api.glyphStyle={sizeScale:.9,strokeScale:.9,edgeInsetEm:.008,renderMode:'device-pixel-cached'};
  function slimGlyph(ch,font,size,color,m){
    const key=ch+'|'+font+'|'+color+'|'+document.fonts.status;
    if(glyphArt.has(key))return glyphArt.get(key);
    const pad=3,k=4,w=Math.ceil(m.left+m.right+pad*2),h=Math.ceil(m.ascent+m.descent+pad*2);
    const c=document.createElement('canvas');c.width=w*k;c.height=h*k;
    const g=c.getContext('2d');g.scale(k,k);g.font=font;g.textAlign='left';g.textBaseline='alphabetic';g.fillStyle=color;
    g.fillText(ch,pad+m.left,pad+m.ascent);
    // GWTT is a static face; CSS weight changes do not make its strokes thinner.
    // Trim the glyph's own edge on an isolated alpha mask, leaving the card art intact.
    g.globalCompositeOperation='destination-out';g.lineJoin='round';g.lineWidth=size*.016;g.strokeStyle='#000';g.strokeText(ch,pad+m.left,pad+m.ascent);
    const art={c,w,h,left:m.left+pad,top:m.ascent+pad};
    if(glyphArt.size>=512)glyphArt.delete(glyphArt.keys().next().value);glyphArt.set(key,art);return art;
  }
  const mergeRasters=new Map(),mergeArtIds=new WeakMap();let mergeArtId=0,mergePixels=0;
  const mergeStats=api.mergeGlyphStats={sourceMisses:0,rasterMisses:0,rasterHits:0,rasterPixels:0,rasterEntries:0};
  function mergeRaster(art,w,h){
    if(!mergeArtIds.has(art))mergeArtIds.set(art,++mergeArtId);const key=mergeArtIds.get(art)+':'+w+':'+h;let raster=mergeRasters.get(key);
    if(raster){mergeStats.rasterHits++;mergeRasters.delete(key);mergeRasters.set(key,raster);return raster;}
    const area=w*h;while(mergeRasters.size&&(mergeRasters.size>=128||mergePixels+area>1024*1024)){const key=mergeRasters.keys().next().value,c=mergeRasters.get(key);mergePixels-=c.width*c.height;mergeRasters.delete(key);}
    raster=document.createElement('canvas');raster.width=w;raster.height=h;const g=raster.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.drawImage(art.c,0,0,w,h);mergeRasters.set(key,raster);mergePixels+=area;mergeStats.rasterMisses++;mergeStats.rasterPixels=mergePixels;mergeStats.rasterEntries=mergeRasters.size;return raster;
  }
  function drawGlyphAtDevicePixels(art,x,y,mergeCard=false,stableScale=1){
    const m=ctx.getTransform(),w=Math.max(1,Math.round(art.w*stableScale)),h=Math.max(1,Math.round(art.h*stableScale));
    // Rasterize at the settled card's device resolution. Flip/spring frames
    // reuse this sprite instead of allocating a different canvas each frame.
    const raster=mergeRaster(art,w,h);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    const axis=Math.abs(m.b)<.00001&&Math.abs(m.c)<.00001&&m.a>0&&m.d>0;
    if(axis&&Math.abs(art.w*m.a-w)<.51&&Math.abs(art.h*m.d-h)<.51){
      const px=Math.round((x-art.left)*m.a+m.e),py=Math.round((y-art.top)*m.d+m.f);
      ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(raster,px,py);ctx.restore();
    }else ctx.drawImage(raster,x-art.left,y-art.top,art.w,art.h);
  }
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
    const mergeCard=!!G.merge&&G.merge.cards[t.k]===t,parentMatrix=ctx.getTransform();
    ctx.save();ctx.globalAlpha=clamp(t.a,0,1);ctx.translate(t.x+ox,t.y);ctx.rotate(t.rot);ctx.scale(sx*fx*k,sy*k);
    const dx=-t.w/2,dy=-t.h/2,dw=t.w,dh=t.h,wild=t.ch===WILD;
    const target=mergeCard?poolRect(t.k):Number.isFinite(t.i)?homeRect(t.i):{w:t.w,h:t.h};
    face(t.red>0?'red':t.fromHand?(wild?'wild-merge':'tile-merge'):wild?'wild':'tile',{x:dx,y:dy,w:dw,h:dh},target.w,target.h,Math.hypot(parentMatrix.a,parentMatrix.b)||1);
    const requested=Math.max(1,Math.round(Math.min(t.h,t.w*1.05)*.73*.9));
    const settled=Math.max(1,Math.round(Math.min(target.h,target.w*1.05)*.73*.9));
    const stableScale=Math.hypot(parentMatrix.a,parentMatrix.b)||1;
    const size=Math.max(1,Math.round(settled*stableScale))/stableScale,glyphScale=requested/settled;
    const font=canvasFont(size),key=t.ch+'|'+font+'|'+document.fonts.status;
    ctx.font=font;ctx.textAlign='left';ctx.textBaseline='alphabetic';
    let metrics=glyphs.get(key);
    if(!metrics){const m=ctx.measureText(t.ch);metrics={left:m.actualBoundingBoxLeft||0,right:m.actualBoundingBoxRight||m.width,ascent:m.actualBoundingBoxAscent||size*.8,descent:m.actualBoundingBoxDescent||0};if(glyphs.size>=512)glyphs.delete(glyphs.keys().next().value);glyphs.set(key,metrics);}
    const cx=dx+dw/2,cy=dy+dh/2;
    ctx.fillStyle=t.red>0?'#5a1408':wild?'#7a3fc0':COL.ink;
    if(!wild){const before=glyphArt.size,art=slimGlyph(t.ch,font,size,ctx.fillStyle,metrics),x=cx-(metrics.right-metrics.left)*glyphScale/2,y=cy+(metrics.ascent-metrics.descent)*glyphScale/2;if(mergeCard&&glyphArt.size>before)mergeStats.sourceMisses++;ctx.save();ctx.translate(x,y);ctx.scale(glyphScale,glyphScale);drawGlyphAtDevicePixels(art,0,0,mergeCard,stableScale);ctx.restore();}
    ctx.restore();
  };
})();

// Draw the original bottom panel once in the game canvas; native input coordinates stay aligned.
