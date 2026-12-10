/* 12/08 검사·메이지·장판술사 스킬 + 물 3타 / 화염 펑: pixelfx 스킬로 다듬은 도트 이펙트 (D:/Codex/pixelfx src/fx/wd/*)
   판정·타이밍·소리·대상은 그대로. 도트는 2배 정수 배율 + 최근접 보간으로 또렷하게 그린다.
   - 발도: wd/baldo (도는 칼날 고리, 반경·기울기를 게임 범위에 맞춤)
   - 가을비: wd/gaulbi (직선 칼날 찌르기, 칼선 방향으로 돌림)
   - 메테오: wd/meteor (고리·불똥 없음, 착탄 0.62초를 게임 착탄에 맞춤)
   - 에너지구: wd/energy-orb (제자리 구슬, 틱마다 바닥으로 번개) + 맞은 적에 lightning/zap-hit
   - 물 3타: wd/water-hit / 화염 펑: wd/fire-pop (element-fx.js 가 이 파일에 그리기를 맡김)
   hero-redraw-1208.js 의 손그림 연출은 끄고(off) 이 파일이 대신 그린다. */
(()=>{'use strict';
 const PF=window.HeroPixelFX,S=window.P3&&P3.S;if(!PF||!S)return;
 const {createFrame,clearFrame,createFx}=PF.core,FX=PF.fx,FPS=30,K=2,KB=1;/* K: 기본 배율(칼날 굵기가 살도록 2배, 매끈하게 다듬어 그림), KB: 에너지구 배율 */
 /* 도트 없애기: 색 버퍼를 Scale2x 로 두 번(4배) 키워 계단을 매끈한 곡선으로 바꾼 뒤, 부드럽게 줄여 그린다 */
 const UP=4;
 /* 남는 도트 모서리를 살짝 풀어 준다 (canvas filter 를 지원하는 곳만; 안 되면 그냥 매끈하게만 그림) */
 const SOFT=(()=>{try{const c=document.createElement('canvas').getContext('2d');c.filter='blur(1px)';return '';/* 블러는 흐려 보여서 끔 */}catch(_){return '';}})();
 /* 12/08 perf: 빈(투명) 영역은 Scale2x 결과도 그대로 투명이라, 그림이 있는 사각형(+1칸)만 계산 (나머지는 0 으로 비움). 결과 픽셀 동일 */
 function s2x(src,w,h,dst,bx0=0,by0=0,bx1=w-1,by1=h-1){const W=w*2;const xa=Math.max(0,bx0-1),xb=Math.min(w-1,bx1+1),ya=Math.max(0,by0-1),yb=Math.min(h-1,by1+1);
  for (let y = ya; y <= yb; y++) {
    const row = y * w, up = y > 0 ? row - w : row, down = y < h - 1 ? row + w : row;
    let o = y * 2 * W + xa * 2;
    for (let x = xa; x <= xb; x++, o += 2) {
      const p = src[row+x], a = src[up+x], d = src[down+x];
      // Equal vertical neighbours force all four output pixels to the center value.
      if (a !== d) {
        const c = src[row+(x > 0 ? x-1 : x)], b = src[row+(x < w-1 ? x+1 : x)];
        if (c !== b) {
          dst[o] = c === a ? a : p; dst[o+1] = a === b ? b : p;
          dst[o+W] = d === c ? c : p; dst[o+W+1] = b === d ? d : p;
          continue;
        }
      }
      if (p) dst[o] = dst[o+1] = dst[o+W] = dst[o+W+1] = p;
    }
  }
  return [xa*2,ya*2,xb*2+1,yb*2+1];}
 /* 지난번에 쓴 사각형만 0 으로 (나머지는 이미 0) */
 function zr(a,W,r){if(!r)return;for(let y=r[1];y<=r[3];y++)a.fill(0,y*W+r[0],y*W+r[2]+1);}
 function make(id,opts={},box){const mod=FX[id];if(!mod)return null;const m=mod.meta,[w,h]=box?box.size:m.size,[ox,oy]=box?box.origin:m.origin;
  const fx=createFx(mod,{...opts,x:ox,y:oy});const cv=document.createElement('canvas');cv.width=w*UP;cv.height=h*UP;const lv=document.createElement('canvas');lv.width=w;lv.height=h;
  return{id,opts,box,fx,frame:createFrame(w,h),w,h,ox,oy,cv,lv,img:new ImageData(w,h),mid:new Uint32Array(w*h*4),big:new ImageData(w*UP,h*UP),t:0,shown:-1,hasC:false,hasL:false};}
 /* 12/08 perf: 메테오(seed 9 고정)는 매번 같은 도트 프레임 → 쉬는 틈에 원본 크기 도트(그림 있는 줄만, 약 10MB)를 한 번 저장해 두고
    시전 때는 효과 계산(update/draw)을 건너뛰고 그 도트를 그대로 채움. 이후 매끈하게 키우기·그리기는 원래와 같음 → 픽셀 동일 */
 const MS={id:'wd/meteor',seed:9,ready:false,frames:[],k:0,b:null};
 function msCrop(A,w,h){let x0=w,x1=-1,y0=h,y1=-1;for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i++)if(A[i]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
  if(x1<0)return null;const cw=x1-x0+1,out=new Uint32Array(cw*(y1-y0+1));for(let y=y0;y<=y1;y++)out.set(A.subarray(y*w+x0,y*w+x1+1),(y-y0)*cw);return{x0,y0,cw,ch:y1-y0+1,a:out};}
 function msPut(A,w,c){if(!c)return;for(let y=0;y<c.ch;y++)A.set(c.a.subarray(y*c.cw,(y+1)*c.cw),(c.y0+y)*w+c.x0);}
 function msFill(f,fr){msPut(f.color,f.w,fr.c);msPut(f.light,f.w,fr.l);}
 function msStep(dl){const mod=FX[MS.id];if(!mod){setTimeout(()=>msSched(),3000);return;}
  if(!MS.b){MS.b={fx:createFx(mod,{seed:MS.seed,x:mod.meta.origin[0],y:mod.meta.origin[1]}),f:createFrame(mod.meta.size[0],mod.meta.size[1])};MS.N=Math.ceil(mod.meta.duration*FPS)+8;}
  const b=MS.b,f=b.f;let cnt=0;
  while(MS.k<=MS.N&&(dl&&!dl.didTimeout?dl.timeRemaining()>4:cnt++<(dl?1:3)))/* 12/09: 전투 중엔 쉬는 틈이 없어 시간초과로만 불림 → 그때도 1장씩은 만듦 (전에는 0장이라 메테오를 매번 통째로 다시 그렸음) */{if(MS.k>0)b.fx.update(1/FPS);clearFrame(f);b.fx.draw(f,'back');b.fx.draw(f,'front');MS.frames[MS.k]={c:msCrop(f.color,f.w,f.h),l:msCrop(f.light,f.w,f.h)};MS.k++;}
  if(MS.k>MS.N){MS.ready=true;MS.b=null;}else msSched(dl?0:120,dl&&dl.didTimeout?250:3000);}
 function msSched(ms=0,to=3000){setTimeout(()=>{window.requestIdleCallback?requestIdleCallback(msStep,{timeout:to}):msStep(null);},ms);}
 setTimeout(()=>msSched(),6000);
 // Uint8ClampedArray uses the same rounding as writes into the light ImageData.
 const lightChannel = new Uint8ClampedArray(256 * 256);
 for (let a = 1; a < 256; a++) {
   for (let v = 0; v <= a; v++) lightChannel[(a << 8) + v] = v * 255 / a;
 }
 function advance(e,t,force){
  if(t<e.t-1e-6){const n=make(e.id,e.opts,e.box);Object.assign(e,{fx:n.fx,t:0,shown:-1});}
  const ms=MS.ready&&e.id===MS.id&&!e.box&&e.opts&&e.opts.seed===MS.seed&&Object.keys(e.opts).length===1;
  if(ms){while(e.t+1/FPS<=t+1e-6)e.t+=1/FPS;}else while(e.t+1/FPS<=t+1e-6){e.fx.update(1/FPS);e.t+=1/FPS;}
  const idx=Math.round(e.t*FPS);if(idx===e.shown&&!force)return;e.shown=idx;
  const f=e.frame;clearFrame(f);
  if(ms){const fr=MS.frames[idx];if(fr)msFill(f,fr);else{const n=make(e.id,e.opts);let tt=0;while(tt+1/FPS<=e.t+1e-6){n.fx.update(1/FPS);tt+=1/FPS;}n.fx.draw(f,'back');n.fx.draw(f,'front');}}
  else{e.fx.draw(f,'back');e.fx.draw(f,'front');}
  const n=e.w*e.h,C=f.color,L=f.light,d=e.img.data;let any=false;
  /* 12/09 perf: 메테오 저장 프레임은 그림 사각형을 이미 알고 있어 전체를 다시 훑지 않음 (같은 사각형) */
  const fr=ms?MS.frames[idx]:null;
  let x0=e.w,x1=-1,y0=e.h,y1=-1;if(fr){if(fr.c){x0=fr.c.x0;y0=fr.c.y0;x1=x0+fr.c.cw-1;y1=y0+fr.c.ch-1;}}else {
    for (let y=0, row=0; y<e.h; y++, row+=e.w) {
      let left=0, right=e.w-1;
      while(left<=right && !C[row+left]) left++;
      if(left>right) continue;
      while(right>left && !C[row+right]) right--;
      if(left<x0)x0=left; if(right>x1)x1=right;
      if(y<y0)y0=y; y1=y;
    }
  }
  any=x1>=0;
  if(any){zr(e.mid,e.w*2,e.mr);const m=s2x(C,e.w,e.h,e.mid,x0,y0,x1,y1);e.mr=m;const B32=e.b32||(e.b32=new Uint32Array(e.big.data.buffer));zr(B32,e.w*4,e.br);const b=s2x(e.mid,e.w*2,e.h*2,B32,m[0],m[1],m[2],m[3]);e.br=b;
   /* 바뀐 부분만 캔버스에 올림: 이번 그림 사각형 ∪ 지난번 사각형 (나머지는 원래도 투명) */
   const p=e.box4,bx0=Math.max(0,b[0]-1),by0=Math.max(0,b[1]-1),bx1=Math.min(e.w*UP-1,b[2]+1),by1=Math.min(e.h*UP-1,b[3]+1);
   const ux0=p?Math.min(p[0],bx0):bx0,uy0=p?Math.min(p[1],by0):by0,ux1=p?Math.max(p[2],bx1):bx1,uy1=p?Math.max(p[3],by1):by1;
   e.cv.getContext('2d').putImageData(e.big,0,0,ux0,uy0,ux1-ux0+1,uy1-uy0+1);e.box4=[bx0,by0,bx1,by1];}
  else if(e.hasC&&e.box4){const p=e.box4;e.cv.getContext('2d').clearRect(p[0],p[1],p[2]-p[0]+1,p[3]-p[1]+1);e.box4=null;}
  e.hasC=any;any=false;
  const lp=(r,c)=>{const w=e.w;for(let y=r[1];y<=r[3];y++)for(let x=r[0],i=y*w+x,j=i*4;x<=r[2];x++,i++,j+=4){const l=c?L[i]:0,R=l&255,g=(l>>>8)&255,b=(l>>>16)&255,a=R>g?(R>b?R:b):(g>b?g:b);if(!a){d[j+3]=0;continue;}any=true;d[j]=R*255/a;d[j+1]=g*255/a;d[j+2]=b*255/a;d[j+3]=a;}};
  if(fr){/* 12/09 perf: 메테오 저장 프레임은 빛이 있는 사각형만 계산하고, 지난번 사각형은 비움. 캔버스에는 두 사각형만 올림 (나머지는 원래도 투명) → 결과 같음 */
   const lc=fr.l?[fr.l.x0,fr.l.y0,fr.l.x0+fr.l.cw-1,fr.l.y0+fr.l.ch-1]:null;if(e.ld)lp(e.ld,false);if(lc)lp(lc,true);e.ld=lc;
   e.hasL=any;if(any){const q=e.lp,u=lc;const ux0=q?Math.min(q[0],u[0]):u[0],uy0=q?Math.min(q[1],u[1]):u[1],ux1=q?Math.max(q[2],u[2]):u[2],uy1=q?Math.max(q[3],u[3]):u[3];
    e.lv.getContext('2d').putImageData(e.img,0,0,ux0,uy0,ux1-ux0+1,uy1-uy0+1);e.lp=lc;}return;}
  for(let i=0,j=0;i<n;i++,j+=4){
    const l=L[i];
    if(!(l & 0xffffff)){d[j+3]=0;continue;}
    const r=l&255,g=(l>>>8)&255,b=(l>>>16)&255,a=Math.max(r,g,b), base=a<<8;
    any=true; d[j]=lightChannel[base+r]; d[j+1]=lightChannel[base+g]; d[j+2]=lightChannel[base+b]; d[j+3]=a;
  }
  e.ld=[0,0,e.w-1,e.h-1];e.hasL=any;if(any){e.lv.getContext('2d').putImageData(e.img,0,0);e.lp=e.ld;}}
 // 색은 4배로 매끈하게 다듬은 그림을 부드럽게 줄여서, 빛은 부드럽게 더하기
  /* 12/10 사용자 지시: 메테오 속성별 색. 필터 없이 'color' 합성으로 색만 바꾼 사본을 프레임이 바뀔 때만 만든다 */
 function tinted(e,src,key,col){if(!col)return src;const c=e[key]||(e[key]=document.createElement('canvas'));if(c.width!==src.width||c.height!==src.height){c.width=src.width;c.height=src.height;}
  if(e[key+'F']===e.shown&&e[key+'C']===col)return c;const q=c.getContext('2d');q.globalCompositeOperation='copy';q.drawImage(src,0,0);q.globalCompositeOperation='color';q.fillStyle=col;q.fillRect(0,0,c.width,c.height);q.globalCompositeOperation='destination-in';q.drawImage(src,0,0);q.globalCompositeOperation='source-over';e[key+'F']=e.shown;e[key+'C']=col;return c;}
 function paint(e,x,y,{k=K,rot=0,flip=1,alpha=1,dx=0,dy=0,sharp=false,glow=true,tint=null}={}){if(!e||(!e.hasC&&!e.hasL)||alpha<=0)return;const g=ctx;g.save();g.globalAlpha=Math.min(1,alpha);
  g.translate(x,y);g.rotate(rot);g.scale(k*flip,k);if(e.hasC){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const sf=sharp?'':SOFT;if(sf)g.filter=sf;g.drawImage(tinted(e,e.cv,'_tc',tint),-e.ox-dx,-e.oy-dy,e.w,e.h);if(sf)g.filter='none';}
  if(e.hasL&&glow){if(glow!==true)g.globalAlpha=Math.min(1,alpha)*glow;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.globalCompositeOperation='lighter';g.drawImage(tinted(e,e.lv,'_tl',tint),-e.ox-dx,-e.oy-dy);}g.restore();}
 // Stored sprites reproduce the original fixed-timestep color and light layers.
 const frameScript = document.currentScript?.src;
 const decoded = new Map(), waiting = new Set(), failed = new Set();
 const spriteBudget = 48 * 1024 * 1024;
 let library = null, sheetBytes = 0, decoding = 0;
 const frameStats = location.search.includes('wdcombat=1') ? {hits:0,misses:0,loaded:0,failed:0} : null;
 if(frameStats)window.__wdFrameStoreStats=frameStats;
 async function loadFrameLibrary() {
   if(!frameScript || typeof createImageBitmap!=='function')return;
   try {
     const response=await fetch(new URL('contact-frames-d6aad1fb023e.bin',frameScript));
     if(!response.ok)return;
     const buffer=await response.arrayBuffer(), length=new DataView(buffer).getUint32(0,true);
     if(length>buffer.byteLength-4)return;
     const index=new Uint8Array(buffer,4,length);
     library={entries:JSON.parse(new TextDecoder().decode(index)), data:new Uint8Array(buffer,4+length)};
   } catch { if(frameStats)frameStats.failed++; }
 }
 function decodeNext() {
   while(decoding<2 && waiting.size){
     const key=waiting.values().next().value, entry=library.entries[key];
     waiting.delete(key);entry.pending=true;decoding++;
     const bytes=library.data.subarray(entry.offset,entry.offset+entry.size);
     createImageBitmap(new Blob([bytes],{type:'image/png'})).then(image=>{
       if(image.width!==entry.w || image.height!==entry.h){image.close();throw Error('Skill sheet size mismatch');}
       const size=image.width*image.height*4;
       while(sheetBytes+size>spriteBudget && decoded.size){
         const oldest=decoded.keys().next().value, previous=decoded.get(oldest);
         decoded.delete(oldest);sheetBytes-=previous.width*previous.height*4;previous.close();
       }
       decoded.set(key,image);sheetBytes+=size;if(frameStats)frameStats.loaded++;
     }).catch(()=>{failed.add(key);if(frameStats)frameStats.failed++;}).finally(()=>{
       entry.pending=false;decoding--;decodeNext();
     });
   }
 }
 function requestSheet(key) {
   const entry=library?.entries[key];
   if(entry&&!entry.pending&&!decoded.has(key)&&!failed.has(key)){waiting.add(key);decodeNext();}
 }
 function paintStored(id,seed,time,x,y,options) {
   if(!library||time<0||options?.tint||options?.dx||options?.dy||SOFT)return false;
   const key=id+'|'+seed,entry=library.entries[key];
   const elemental=id==='wd/water-hit'||id==='wd/fire-pop';
   const n=Math.floor(time*FPS+(elemental?1e-6:FPS*1e-6)), frame=entry?.frames[n];
   if(!frame)return false;
   const {k=K,rot=0,flip=1,alpha=1,glow=true}=options||{};
   if(alpha<=0||(!frame[0]&&!frame[1]))return true;
   // Keep the procedural canvas sampler for deep minification and sheared coordinate systems.
   const m=ctx.getTransform();
   if(m.b!==0||m.c!==0||Math.min(Math.abs(m.a),Math.abs(m.d))*k<1.875)return false;
   const image=decoded.get(key);
   if(!image){requestSheet(key);if(frameStats)frameStats.misses++;return false;}
   decoded.delete(key);decoded.set(key,image);if(frameStats)frameStats.hits++;
   const g=ctx;g.save();g.globalAlpha=Math.min(1,alpha);
   g.translate(x,y);if(rot)g.rotate(rot);g.scale(k*flip,k);
   g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
   const [color,light]=frame;
   if(color){
     const [sx,sy,w,h,l,t]=color;
     g.drawImage(image,sx,sy,w,h,-entry.ox+l/UP,-entry.oy+t/UP,w/UP,h/UP);
   }
   if(light&&glow){
     const [sx,sy,w,h,l,t]=light;
     if(glow!==true)g.globalAlpha=Math.min(1,alpha)*glow;
     g.globalCompositeOperation='lighter';g.drawImage(image,sx,sy,w,h,-entry.ox+l,-entry.oy+t,w,h);
   }
   g.restore();return true;
 }
 loadFrameLibrary();
 const play=(e,t,x,y,o,force)=>{if(!e||t<0)return;advance(e,t,force);paint(e,x,y,o);};
 const mid=m=>({x:m.x,y:m.y-14});

 /* 발도: 게임은 ts~ts+sw 에 한 바퀴, 효과는 0.17초에 한 바퀴. 그 구간만 속도를 맞추고 나머지는 그대로 흘린다 */
 function warriorTop(t){/* 기 모으기(칼집 기운 + 모이는 고리) + 칼 뽑기 직전 번쩍임은 원래 그림 그대로 (칼날 고리·베임선만 빼고) */
  const T=this.T,fl=T.face<0?-1:1;
  /* 기 모으기: 원래 게임 연출(칼자루에 기운이 모이고, 뽑기 직전 가로 번쩍임) 그대로, 모여드는 원 고리만 뺀다 */
  if(t>=this.ts&&ORIG.warrior&&ORIG.warrior.top)ORIG.warrior.top.call(this,t);/* 12/08 롤백: 칼 뽑은 뒤 회전은 원래 게임 그림 */
  else if(ORIG.warrior&&ORIG.warrior.top){const v=Object.create(this);v.VR=0;v.tg=[];const rg=P3.ringGlow;P3.ringGlow=()=>{};try{ORIG.warrior.top.call(v,t);}finally{P3.ringGlow=rg;}}
  /* 타격: 맞은 적마다 칼 방향으로 '챡' 작은 십자 번쩍 + 파란 불티 (impacts/hit-spark) */
  if(this.tg&&this.th){this._pfxH=this._pfxH||[];this.tg.forEach((m,i)=>{const dt=t-this.th[i];if(dt<0||dt>.5)return;if(window.WDCrowdHits?.secondary(m,i)){return;}
   if(paintStored('impacts/hit-spark',i+4,dt,m.x,m.y-14,{flip:fl,alpha:.8}))return;
   const h=this._pfxH[i]||(this._pfxH[i]=make('impacts/hit-spark',{palette:['#16224a','#1f4a86','#2a7fc0','#48b8ec','#9fe2ff','#e2f7ff','#ffffff'],height:0,aim:.1,seed:i+4}));play(h,dt,m.x,m.y-14,{flip:fl,alpha:.8});});}
}

 /* 발도 칼바람: 픽셀 그림 대신 매끈한 곡선을 매 프레임 실제 시간으로 그린다 (뚝뚝 끊김·도트 없음).
    한 바퀴(sw) 동안 머리가 시계방향으로 돌고, 끝나면 꼬리가 머리를 따라잡으며 가늘게 사라진다 */
 function baldoArc(s,t){const u=t-s.ts,sw=Math.max(.04,s.sw||.084),FD=.2;if(u<0||u>sw+FD)return;
  const R=s.VR||200,ky=s.ky||.62,fl=s.T.face<0?-1:1,O=s.O,g=ctx,TAU=Math.PI*2;
  const p=Math.min(1,u/sw),q=1-Math.pow(1-p,2),fd=u<sw?1:1-(u-sw)/FD,ff=fd*fd*(3-2*fd);
  const head=-Math.PI+TAU*q,L=Math.max(.02,Math.min(TAU*q,TAU*.8)*(u<sw?1:ff)),tail=head-L,N=56;
  const band=(W,col,al,mode)=>{g.globalCompositeOperation=mode;g.fillStyle=col;const out=[],inn=[];
   for(let i=0;i<=N;i++){const fr=i/N,a=tail+L*fr,w=W*Math.pow(fr,.75)*Math.min(1,(1-fr)/.06+.35)*(.4+.6*ff);out.push([Math.cos(a)*(R+w*.5),Math.sin(a)*(R+w*.5)]);inn.push([Math.cos(a)*(R-w*.5),Math.sin(a)*(R-w*.5)]);}
   /* 꼬리 쪽은 투명, 머리 쪽은 진하게: 조각마다 알파를 나눠 칠하되 겹치게 해서 이음새가 안 보이게 */
   const S=14;for(let k=0;k<S;k++){const i0=Math.floor(k*N/S),i1=Math.min(N,Math.ceil((k+1)*N/S)+1);g.globalAlpha=al*Math.pow((k+.5)/S,1.6);g.beginPath();g.moveTo(out[i0][0],out[i0][1]);for(let i=i0+1;i<=i1;i++)g.lineTo(out[i][0],out[i][1]);for(let i=i1;i>=i0;i--)g.lineTo(inn[i][0],inn[i][1]);g.closePath();g.fill();}};
  g.save();g.translate(O.x,O.y);g.scale(fl,ky);
  band(36,'#2f7fd0',.28*ff,'lighter');
  band(18,'#7cc8ff',.8*ff,'source-over');
  band(5,'#f2fbff',.95*ff,'source-over');
  if(u<sw){const a=head,hx=Math.cos(a)*R,hy=Math.sin(a)*R,rg=g.createRadialGradient(hx,hy,0,hx,hy,18);rg.addColorStop(0,'rgba(235,248,255,.8)');rg.addColorStop(1,'rgba(120,200,255,0)');g.globalCompositeOperation='lighter';g.globalAlpha=1;g.fillStyle=rg;g.beginPath();g.arc(hx,hy,18,0,TAU);g.fill();}
  g.restore();}

 /* 메테오: 효과의 착탄(0.62초)을 게임 착탄 tb 에 맞춘다 */
 const MCOL=[null,null,'#3d8fe0','#8fdcff','#efcb3c','#7dffd0','#b07c3c','#9b5ad6','#f4dc98','#6a4aa8'];   /* 0 물리·1 불 = 원래 불색 */
 function mageTop(t){const s=this;const e=s._pfx||(s._pfx=make('wd/meteor',{seed:9}));const fl=s.source&&s.C.x>s.source.x?-1:1;/* 12/10 사용자 지시: 적이 메이지 왼쪽이면 오른쪽에서, 오른쪽이면 왼쪽에서 떨어짐 */play(e,t-(s.tb-.62),s.C.x,s.C.y+2,{tint:MCOL[s.source&&s.source.el|0]||null,flip:fl});}

 /* 에너지구: 구슬은 바닥(o) 위 112 에 떠 있고, 틱마다 바닥으로 번개 + 맞은 적에 접촉 번개 */
 function zoneTop(t){const s=this,lf=s.life(t);
  if(lf<=0){
    if(library && t<s.t0 && !s._pfxPrimed){s._pfxPrimed=true;for(let i=0;i<Math.min(6,s.vic?.length||0);i++)requestSheet('wd/energy-hit|'+(i+1));}
    return;
  }const u=t-s.t0,last=s.last(t);
  const b=s._pfx||(s._pfx=make('wd/energy-orb',{height:112/KB,size:8*K/KB,seed:9,zap:-1,tick:0},{size:[Math.ceil(96/KB+40),Math.ceil(112/KB+60)],origin:[Math.ceil(48/KB+20),Math.ceil(112/KB+40)]})/* 구슬이 잘리지 않게 그림 영역을 높이에 맞춤 */);
  b.fx.options.zap=-1;/* 바닥으로 내리치는 번개는 뺀다 (맞은 적의 접촉 번개만 남김) */b.fx.options.tick=last<0?0:Math.round((last-s.t0)/s.TK);
  const tick=b.fx.options.tick;play(b,u,s.o.x,s.o.y,{k:KB,alpha:lf},b.lastDrawTick!==tick);b.lastDrawTick=tick;
  /* 틱마다 맞은 적 몸통에 에너지 타격: 위(구슬 쪽)에서 내리꽂는 번개, 바닥 무늬 없음 (wd/energy-hit) */
  if(last>=0){const key=b.fx.options.tick;s._pfxZ=s._pfxZ||new Map();(s.vic||[]).forEach((m,i)=>{if(window.WDCrowdHits?.secondary(m,i)){return;}const id=key*64+i;if(!s._pfxZ.has(id))s._pfxZ.set(id,{seed:(id%97)+1,e:null,s:last,m});});}
  if(s._pfxZ)for(const [id,z] of s._pfxZ){const dt=t-z.s;if(dt>.9){s._pfxZ.delete(id);continue;}if(dt<0)continue;const c=mid(z.m),ox=s.o.x,oy=s.o.y-112;const options={k:1.5,rot:Math.atan2(c.y-oy,c.x-ox)};if(!paintStored('wd/energy-hit',z.seed,dt,c.x,c.y,options)){if(!z.e)z.e=make('wd/energy-hit',{seed:z.seed});play(z.e,dt,c.x,c.y,options);}}}

 /* 가을비: runtime 이 칼선마다 UserSkillFX.draw(ctx,0,...) 를 칼선 방향으로 돌린 좌표계에서 부른다.
    효과의 손(9,-20)을 칼선 시작점에, 칼끝을 마지막 대상에 맞춘다. 0.27 까지가 차징, 그 뒤 0.07 에 칼끝 도착 */
 const DUSK=new WeakMap();let duskOrig=null;
 let DSPK=null;
 function duskCut(c,t,origin,targets){const end=targets.at(-1)||{x:origin.x+450,y:origin.y},x0=origin.x+10,y0=origin.y-34,x1=end.x+38,y1=end.y-34,L=Math.hypot(x1-x0,y1-y0)||1;
  /* 새로 그린 칼선(wd/gaulbi-cut): 손에서 칼끝까지 곧은 칼날 한 줄. 게임은 칼선을 0.27~0.51초에만 그린다: 그 0.24초에 sword-slash 방식 직선 칼선(주요 0.3초)을 1.25배로 넣음 */
  /* 막타: 게임은 마지막 칼질만 1.3배(나머지 0.85배)로 그린다 → 지금 배율로 구분해 더 굵게 + 칼 방향으로 '챡' 타격 */
  const tr=c.getTransform(),fin=BASE>0&&Math.hypot(tr.a,tr.b)/BASE>1.1,W=fin?11:16;
  const reach=Math.max(20,L);let e=DUSK.get(targets);/* 1배 해상도 + 두께 2배: 블러 없이도 도트가 안 보임 */if(!e||Math.abs(e.opts.reach-reach)>1||e.opts.width!==W){e=make('wd/gaulbi-cut',{reach,width:W,seed:4},{size:[Math.ceil(reach+160),96],origin:[12,48]});DUSK.set(targets,e);}
  const et=(t-.27)*1.25;play(e,et,x0,y0,{k:1,rot:Math.atan2(y1-y0,x1-x0)});
  if(fin&&et>.05){const h=DSPK||(DSPK=make('impacts/hit-spark',{palette:['#212f6b','#2c58aa','#3a8bd8','#62c8f4','#b8c9e8','#e8f1ff','#ffffff'],height:0,aim:0,seed:7}));/* 매 프레임 새로 만들던 것 → 하나만 (옵션 같음) */play(h,et-.05,(x0+x1)/2+10,(y0+y1)/2+4,{k:1.6,rot:Math.atan2(y1-y0,x1-x0)});}}
 function duskOn(){const U=window.UserSkillFX;if(!U||duskOrig)return;duskOrig=U.draw;U.draw=function(c,id,t,origin,targets,options){if(id===0&&!(options&&Object.keys(options).length)&&t>=0&&t<=1.2&&c===ctx&&Array.isArray(targets)){duskCut(c,t,origin,targets);return;}return duskOrig.apply(this,arguments);};}
 function duskOff(){if(duskOrig){UserSkillFX.draw=duskOrig;duskOrig=null;}}

 /* 물 3타 / 화염 펑: element-fx.js 의 water()/fire() 가 먼저 여기에 묻는다 (seed 는 폭발마다 다름) */
 const EL=new Map();
 /* 12/08 perf: 물/불 폭발 프레임 저장 — (효과, 모양, 프레임번호)마다 한 번만 계산해서 그림 있는 부분만 잘라 보관하고, 그리는 건 원래 paint 와 같은 위치·크기·필터 */
 const FC=new Map(),BK=new Map();let FCB=0;const FC_MAX=48e6;
 function cropOf(src,x0,y0,x1,y1){const w=x1-x0,h=y1-y0;if(w<=0||h<=0)return null;const c=document.createElement('canvas');c.width=w;c.height=h;c.getContext('2d').drawImage(src,x0,y0,w,h,0,0,w,h);return c;}
 function bakeOne(b){const f={hasC:b.hasC,hasL:b.hasL,ox:b.ox,oy:b.oy,bytes:0};
  if(b.hasC&&b.box4){const W4=b.w*UP,H4=b.h*UP,p=b.box4;const x0=Math.max(0,Math.floor((p[0]-8)/UP)*UP),y0=Math.max(0,Math.floor((p[1]-8)/UP)*UP),x1=Math.min(W4,Math.ceil((p[2]+9)/UP)*UP),y1=Math.min(H4,Math.ceil((p[3]+9)/UP)*UP);
   f.c=cropOf(b.cv,x0,y0,x1,y1);f.cx=x0/UP;f.cy=y0/UP;f.cw=(x1-x0)/UP;f.ch=(y1-y0)/UP;if(f.c)f.bytes+=f.c.width*f.c.height*4;else f.hasC=false;}
  if(b.hasL){const d=b.img.data,w=b.w,h=b.h;let x0=w,x1=-1,y0=h,y1=-1;for(let y=0,j=3;y<h;y++)for(let x=0;x<w;x++,j+=4)if(d[j]){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
   if(x1>=0){f.l=cropOf(b.lv,x0,y0,x1+1,y1+1);f.lx=x0;f.ly=y0;if(f.l)f.bytes+=f.l.width*f.l.height*4;else f.hasL=false;}else f.hasL=false;}
  return f;}
 function frameOf(id,seed,n){return frameK(id+'|'+seed,id,{seed},undefined,n);}
 function frameK(ck,id,opts,box,n){const key=ck+'|'+n;let f=FC.get(key);if(f){FC.delete(key);FC.set(key,f);return f;}
  let b=BK.get(ck);
  if(!b){b=make(id,opts,box);if(!b)return null;b.n=-1;BK.set(ck,b);if(BK.size>64)BK.delete(BK.keys().next().value);}
  else if(b.n>=n){
    // Restart the deterministic effect in the existing canvases for an earlier cache miss.
    b.fx=createFx(FX[id],{...opts,x:b.ox,y:b.oy});b.t=0;b.shown=-1;
  }
  // advance simulates every fixed update. Only the frame requested by the renderer needs pixels.
  advance(b,n/FPS,true);b.n=n;f=bakeOne(b);FC.set(key,f);FCB+=f.bytes;
  while(FCB>FC_MAX&&FC.size){const k0=FC.keys().next().value;FCB-=FC.get(k0).bytes;FC.delete(k0);}
  return f;}
 function paintC(f,x,y,{k=K,rot=0,flip=1,alpha=1,dx=0,dy=0,sharp=false,glow=true}={}){if(!f||(!f.hasC&&!f.hasL)||alpha<=0)return;const g=ctx;g.save();g.globalAlpha=Math.min(1,alpha);
  g.translate(x,y);g.rotate(rot);g.scale(k*flip,k);if(f.hasC){g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';const sf=sharp?'':SOFT;if(sf)g.filter=sf;g.drawImage(f.c,-f.ox-dx+f.cx,-f.oy-dy+f.cy,f.cw,f.ch);if(sf)g.filter='none';}
  if(f.hasL&&glow){if(glow!==true)g.globalAlpha=Math.min(1,alpha)*glow;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.globalCompositeOperation='lighter';g.drawImage(f.l,-f.ox-dx+f.lx,-f.oy-dy+f.ly);}g.restore();}
 /* 처음 나오는 물/불 폭발 때 계산이 몰리지 않게, 쉬는 틈(requestIdleCallback)에 12가지 모양 프레임을 미리 만들어 둠 (그림 변화 없음) */
 const WARM=[];for(const id of ['wd/water-hit','wd/fire-pop'])for(let i=0;i<12;i++)WARM.push([id,i*8+1]);let warmI=0,warmFrame=0;
 function warmStep(dl){
   if(!enabled||!FX['wd/water-hit']){schedWarm(3000);return;}
   if(decoded.size&&!failed.size)return;
   const busy=window.WDLITE && typeof G!=='undefined' && G && !G.over && !window.WDLobby?.open;
   if(busy && (!dl || dl.didTimeout)){schedWarm(500);return;}
   let made=0;
   while(warmI<WARM.length && (dl && !dl.didTimeout ? dl.timeRemaining()>4 : made<1)){
     const [id,seed]=WARM[warmI], end=Math.ceil(FX[id].meta.duration*FPS);
     if(warmFrame>=end){warmI++;warmFrame=0;continue;}
     const frame=warmFrame++;
     if(FC.has(id+'|'+seed+'|'+frame))continue;
     frameOf(id,seed,frame);made++;
   }
   if(warmI<WARM.length)schedWarm(dl?0:120,dl&&dl.didTimeout?250:2000);
 }
 function schedWarm(ms,to=2000){setTimeout(()=>{window.requestIdleCallback?requestIdleCallback(warmStep,{timeout:to}):warmStep(null);},ms);}
 schedWarm(4000);
 function playC(id,e,t,x,y,o){if(!e||t<0)return;if(paintStored(id,e.opts.seed,t,x,y,o))return;const n=Math.floor(t*FPS+1e-6),f=frameOf(id,e.opts.seed,n);paintC(f,x,y,o);}
 window.WDElemFrameCache={stats:()=>({frames:FC.size,MB:+(FCB/1e6).toFixed(1),meteor:MS.ready?'ready':MS.k+'/'+(MS.N||'?'),warm:warmI+'/'+WARM.length})};
 function el(id,x,y,t,seed){if(t<0)return false;let e=EL.get(seed);if(!e){if(EL.size>40)for(const [k,v] of EL)if(G.t-v.at>2)EL.delete(k);const mod=FX[id];if(!mod)return false;e={opts:{seed:(Math.floor(seed*1000)%12)*8+1},fx:{meta:mod.meta}};/* 12/08 perf: 모양 12가지(원래 97 중 12개) → 프레임 저장해 재사용. 12/09 perf: 그림은 프레임 저장(playC)에서만 그리므로 폭발마다 캔버스·버퍼(약 2.5MB)를 만들지 않음 — 10초에 130개씩 만들어 메모리 정리 멈춤의 원인이었음 */e.at=G.t;EL.set(seed,e);}
  if(t>=e.fx.meta.duration){EL.delete(seed);return true;}playC(id,e,t,x,y+8,id==='wd/water-hit'?{k:1.8,alpha:1,glow:.35}:id==='wd/fire-pop'?{alpha:t<.08?1:.5+.5*Math.cos(Math.PI*Math.min(1,(t-.08)/.32))}:undefined);/* 불은 0.08초부터 0.4초까지 천천히 부드럽게 사라지게 */return true;}/* 물은 낮고 넓게 퍼지는 물보라라 조금 크게 */
 const api={on,off,version:'20261208-pfx44',water:(x,y,R,t,D,seed)=>enabled&&el('wd/water-hit',x,y,t,seed),fire:(x,y,R,t,D,seed)=>enabled&&el('wd/fire-pop',x,y,t,seed)};

 const ORIG={};const keep=(k,f)=>{ORIG[k]=ORIG[k]||{};ORIG[k][f]=S[k][f];};let enabled=false;
 function on(){window.WDHeroRedraw?.off?.();keep('warrior','top');keep('mage_meteor','top');keep('zone_energy_orb','top');
  S.warrior.top=warriorTop;S.mage_meteor.top=mageTop;S.zone_energy_orb.top=zoneTop;/* 12/08 롤백: 가을비 그림은 원래대로 (소리만 새것) */enabled=true;}
 function off(){enabled=false;duskOff();for(const k in ORIG)for(const f in ORIG[k])S[k][f]=ORIG[k][f];}
 /* 포병 미사일: 만화 PNG(mis1/mis2) 대신 진짜 미사일을 그려서 같은 자리(627x627, 같은 축·중심)에 끼운다.
    가늘고 긴 흰 동체, 검은 띠, 짙은 회색 탄두, 뒤로 젖힌 꼬리날개 4장, 작은 앞날개, 노즐. 비행·박힘·빨간 깜빡임 로직은 그대로 */
 function missile(g,Ln,Lt,r){
  const nb=Ln-128,tl=-Lt;
  const fin=(sgn,x0,x1,tx0,tx1,h)=>{g.beginPath();g.moveTo(x0,sgn*r*.9);g.lineTo(x1,sgn*r*.9);g.lineTo(tx1,sgn*(r+h));g.lineTo(tx0,sgn*(r+h));g.closePath();
   const gr=g.createLinearGradient(0,sgn*r,0,sgn*(r+h));gr.addColorStop(0,'#9aa0a6');gr.addColorStop(1,'#5b6168');g.fillStyle=gr;g.fill();g.lineWidth=2.5;g.strokeStyle='#2b2f35';g.stroke();};
  fin(-1,tl+20,tl+118,tl+4,tl+58,66);fin(1,tl+20,tl+118,tl+4,tl+58,66);   // 꼬리날개 위·아래
  fin(-1,40,92,30,58,22);fin(1,40,92,30,58,22);                           // 앞날개
  // 동체 + 탄두 외곽
  const body=()=>{g.beginPath();g.moveTo(tl+10,-r);g.lineTo(nb,-r);g.bezierCurveTo(nb+70,-r,Ln-18,-r*.42,Ln,0);g.bezierCurveTo(Ln-18,r*.42,nb+70,r,nb,r);g.lineTo(tl+10,r);g.closePath();};
  body();const gb=g.createLinearGradient(0,-r,0,r);gb.addColorStop(0,'#ffffff');gb.addColorStop(.28,'#eceee9');gb.addColorStop(.62,'#c3c7c6');gb.addColorStop(1,'#727980');g.fillStyle=gb;g.fill();
  g.save();body();g.clip();
  const gn=g.createLinearGradient(0,-r,0,r);gn.addColorStop(0,'#6b727a');gn.addColorStop(.35,'#474d55');gn.addColorStop(1,'#23272c');g.fillStyle=gn;g.fillRect(nb+6,-r-2,Ln-nb,2*r+4);  // 탄두
  g.fillStyle='#1d2024';g.fillRect(nb-28,-r-2,14,2*r+4);g.fillRect(tl+70,-r-2,10,2*r+4);                                                   // 검은 띠
  g.fillStyle='#d9b23a';g.fillRect(nb-42,-r-2,9,2*r+4);                                                                                    // 노란 띠
  g.globalAlpha=.75;g.fillStyle='#ffffff';g.fillRect(tl+30,-r*.62,nb-tl-80,r*.18);g.globalAlpha=1;                                          // 윗면 반사광
  g.globalAlpha=.35;g.fillStyle='#ffffff';g.beginPath();g.ellipse(nb+40,-r*.45,46,r*.12,0,0,6.283);g.fill();g.globalAlpha=1;                // 탄두 반사
  g.restore();
  body();g.lineWidth=2.5;g.strokeStyle='#30353c';g.stroke();
  // 노즐
  g.beginPath();g.moveTo(tl+12,-r*.82);g.lineTo(tl-4,-r*.66);g.lineTo(tl-4,r*.66);g.lineTo(tl+12,r*.82);g.closePath();g.fillStyle='#2a2d31';g.fill();
  g.fillStyle='#5a3a22';g.fillRect(tl-6,-r*.5,4,r);
  // 가운데(정면) 꼬리날개: 얇게 보이는 판
  g.beginPath();g.moveTo(tl+22,-3);g.lineTo(tl+112,-2);g.lineTo(tl+56,4);g.lineTo(tl+6,5);g.closePath();g.fillStyle='#7d838a';g.fill();g.lineWidth=1.5;g.strokeStyle='#2b2f35';g.stroke();}
 function mkMis1(){const c=document.createElement('canvas');c.width=c.height=627;const g=c.getContext('2d');g.translate(301,314);g.rotate(44.3*Math.PI/180);missile(g,280,222,27);return c;}
 function mkMis2(){const c=document.createElement('canvas');c.width=c.height=627;const g=c.getContext('2d');const an=41.4*Math.PI/180,ux=Math.cos(an),uy=Math.sin(an),bur=96;
  // 탄두 앞부분은 땅속: 입구(437,505)까지만 보이게 잘라 그린다
  g.save();g.translate(437+ux*bur,505+uy*bur);g.rotate(an);g.beginPath();g.rect(-900,-300,900-bur,600);g.clip();missile(g,280-222+bur*0+bur,502-bur,27);g.restore();
  // 흙 더미: 진짜 흙색 덩어리 몇 개
  const clod=(x,y,w,h,c0,c1)=>{const gr=g.createLinearGradient(0,y-h,0,y+h);gr.addColorStop(0,c0);gr.addColorStop(1,c1);g.fillStyle=gr;g.beginPath();g.moveTo(x-w,y+h*.4);g.lineTo(x-w*.6,y-h*.7);g.lineTo(x-w*.1,y-h);g.lineTo(x+w*.6,y-h*.6);g.lineTo(x+w,y+h*.3);g.lineTo(x+w*.2,y+h*.7);g.closePath();g.fill();g.lineWidth=2;g.strokeStyle='rgba(50,32,18,.7)';g.stroke();};
  g.fillStyle='rgba(60,40,22,.55)';g.beginPath();g.ellipse(440,512,120,20,0,0,6.283);g.fill();
  clod(380,500,36,18,'#b88a55','#7a5632');clod(500,498,30,16,'#a87a48','#6e4c2c');clod(440,512,54,16,'#9c6f42','#5e4026');clod(335,516,16,9,'#c29464','#80593a');clod(545,514,14,8,'#b4874f','#74502f');
  return c;}
 /* 12/08 롤백: 포병 미사일은 원래 그림 */false&&(function swapMissile(n){const sp=window.__spr;if(sp&&sp.mis1&&sp.mis2){sp.mis1.im=mkMis1();sp.mis2.im=mkMis2();return;}if(n<200)setTimeout(()=>swapMissile(n+1),100);})(0);
 let BASE=0;try{const prev=drawFx;drawFx=function(){const m=ctx.getTransform();BASE=Math.hypot(m.a,m.b);return prev.apply(this,arguments);};}catch(_){}
 window.WDHeroPfx=api;on();
})();
