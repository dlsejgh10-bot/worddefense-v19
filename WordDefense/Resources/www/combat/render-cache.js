/* Cache static ornate plates; keep native text, sheen, sparkles and battle timing. */
(()=>{'use strict';
const original=drawTagBox,cache=new Map();let pixels=0,hits=0,misses=0;
const api=window.WDCombatPlateCache={enabled:true,clear(){cache.clear();pixels=0;},stats:()=>({entries:cache.size,pixels,hits,misses})};
function round(g,x,y,w,h,r){g.beginPath();g.roundRect(x,y,w,h,r);}
function curl(g,x,y,sx,sy){g.save();g.translate(x,y);g.scale(sx,sy);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(-7,-1,-7,-6);g.quadraticCurveTo(-7,-9,-4,-9);g.quadraticCurveTo(-2,-9,-2,-7);g.lineCap='round';g.lineWidth=3.6;g.strokeStyle=COL.ink;g.stroke();g.lineWidth=1.8;g.strokeStyle='#f3cf6a';g.stroke();g.restore();}
function wing(g,x,y,s){g.save();g.translate(x,y);g.scale(s,1);g.beginPath();g.moveTo(0,-6);g.quadraticCurveTo(-8,-10,-13,-6);g.quadraticCurveTo(-9,-4,-11,-1);g.quadraticCurveTo(-7,-1,-9,3);g.quadraticCurveTo(-4,3,0,4);g.closePath();const grad=g.createLinearGradient(0,-8,0,4);grad.addColorStop(0,'#fff0b8');grad.addColorStop(1,'#d9a23e');g.fillStyle=grad;g.fill();g.lineWidth=1.8;g.lineJoin='round';g.strokeStyle='#4a2a10';g.stroke();g.restore();}
const styles={4:[[[0,'#efe4fd'],[.55,'#cdb6f0'],[1,'#a98bdc']],'#3d2766','#f7f0ff'],5:[[[0,'#fff5d4'],[.5,'#f2d27c'],[1,'#d7a443']],'#5c3d0e','#fff7dc'],6:[[[0,'#c4504a'],[.45,'#9a2b2e'],[1,'#5c1619']],'#2a0c0c','#e8c25e']};
function paint(g,L,tw){const x=-tw/2,h=23,r=7,[stops,outer,inner]=styles[L];
if(L===5)for(const[sx,sy]of[[-1,-1],[1,-1],[-1,1],[1,1]])curl(g,sx<0?x+3:-x-3,sy<0?4:h-4,sx<0?1:-1,sy<0?1:-1);
if(L===6){wing(g,x+1,h/2,1);wing(g,-x-1,h/2,-1);}
const grad=g.createLinearGradient(0,0,0,h);for(const[a,c]of stops)grad.addColorStop(a,c);round(g,x,0,tw,h,r);g.fillStyle=grad;g.fill();g.save();round(g,x,0,tw,h,r);g.clip();g.fillStyle='rgba(255,255,255,0.30)';round(g,x+3,2,tw-6,h*.36,r-3);g.fill();g.fillStyle='rgba(0,0,0,0.13)';g.fillRect(x,h-4,tw,4);g.restore();border(g,x,tw,h,r,outer,inner);
if(L===5)for(const s of[-1,1]){const xx=s*tw/2;g.beginPath();g.moveTo(xx,h/2-4);g.lineTo(xx+s*4,h/2);g.lineTo(xx,h/2+4);g.lineTo(xx-s*4,h/2);g.closePath();g.fillStyle='#fff1b8';g.fill();g.lineWidth=1.5;g.strokeStyle='#5c3d0e';g.stroke();}
if(L===6){g.beginPath();g.moveTo(-7,1);g.lineTo(-4,-6);g.lineTo(0,-2);g.lineTo(4,-6);g.lineTo(7,1);g.closePath();const cg=g.createLinearGradient(0,-7,0,1);cg.addColorStop(0,'#fff0b8');cg.addColorStop(1,'#d9a23e');g.fillStyle=cg;g.fill();g.lineWidth=1.6;g.lineJoin='round';g.strokeStyle='#4a2a10';g.stroke();g.beginPath();g.arc(0,-2.5,1.4,0,6.283);g.fillStyle='#ff7a6a';g.fill();}}
function border(g,x,w,h,r,outer,inner){round(g,x,0,w,h,r);g.lineWidth=2.5;g.strokeStyle=outer;g.stroke();round(g,x+2.4,2.4,w-4.8,h-4.8,r-2.2);g.lineWidth=1.3;g.strokeStyle=inner;g.stroke();}
// A unit name is constant across frames. Cache device-pixel glyphs while
// retaining the animated plate, sheen and sparkles on every frame.
const labels=new Map(),labelLast=new Map();let labelPixels=0,labelHits=0,labelMisses=0;
api.labels={enabled:true,stats:()=>({entries:labels.size,pixels:labelPixels,hits:labelHits,misses:labelMisses})};
// 12/09 perf: 화면 배율이 매 프레임 바뀌는 동안(마룡 포효 줌 등)은 저장 키가 매번 달라 전부 새 캔버스를 만들게 된다.
// 지난 프레임에도 쓰인 배율일 때만 저장본을 쓰고, 처음 보는 배율이면 원래 그리기 그대로 그린다(해상도 그대로).
let scNow=null,scSet=new Set(),scPrev=new Set();api.steadyOnly=true;
function steady(m){if(!api.steadyOnly)return true;const f=document.timeline.currentTime;if(f!==scNow){scNow=f;scPrev=scSet;scSet=new Set();}const k=m.a+','+m.d;scSet.add(k);return scPrev.has(k);}
function label(word,y,fs,col){
  const m=ctx.getTransform();
  if(!steady(m))return text(word,0,y,fs,col);
  if(!api.labels.enabled||m.b||m.c||m.a<=0||m.d<=0||ctx.shadowBlur||ctx.filter!=='none')return text(word,0,y,fs,col);
  const size=Math.max(1,Math.round(fs*m.a))/m.a,fst=document.fonts.status;let e=null,key,font;
  // 12/08 perf: remember the last entry per word and reuse it while size/colour/scale match (no per-frame font/key strings).
  const last=labelLast.get(word);if(last&&last.size===size&&last.col===col&&last.a===m.a&&last.d===m.d&&last.fst===fst&&labels.get(last.key)===last.e)e=last.e;
  if(!e){font=canvasFont(size);if(labelLast.size>512)labelLast.clear();key=[word,font,col,m.a,m.d,fst].join('|');e=labels.get(key);if(e)labelLast.set(word,{size,col,a:m.a,d:m.d,fst,key,e});}
  if(!e){
    const c=document.createElement('canvas'),g=c.getContext('2d');g.font=font;g.textAlign='center';g.textBaseline='middle';const t=g.measureText(word),pad=2;
    const x=Math.floor(-t.actualBoundingBoxLeft*m.a)-pad,top=Math.floor(-t.actualBoundingBoxAscent*m.d)-pad;
    c.width=Math.max(1,Math.ceil(t.actualBoundingBoxRight*m.a)+pad-x);c.height=Math.max(1,Math.ceil(t.actualBoundingBoxDescent*m.d)+pad-top);
    g.setTransform(m.a,0,0,m.d,-x,-top);g.font=font;g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(word,0,0);
    const area=c.width*c.height;
    while(labels.size&&(labels.size>=256||labelPixels+area>1024*1024)){const first=labels.keys().next().value;labelPixels-=labels.get(first).area;labels.delete(first);}
    e={c,x,top,area};labels.set(key,e);labelPixels+=area;labelMisses++;labelLast.set(word,{size,col,a:m.a,d:m.d,fst,key,e});
  }else labelHits++;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(e.c,Math.round(m.e)+e.x,Math.round(y*m.d+m.f)+e.top);ctx.restore();
}
// 12/08 perf: 2–3 letter plates (the most common units) are static, so draw the same rounded plate
// once per size/scale into a bitmap and reuse it; the glyphs reuse the label cache above.
api.small=true;
function smallTag(word,L,cx,ty,tw,fs,m){
  const ax=m.a,ay=m.d;cx=(Math.round(cx*ax+m.e)-m.e)/ax;ty=(Math.round(ty*ay+m.f)-m.f)/ay;tw=Math.max(2,Math.round(tw*ax)/ax);
  const pad=3,left=(cx-tw/2-pad)*ax+m.e,top=(ty-pad)*ay+m.f,lx=Math.floor(left),ly=Math.floor(top),fx=Math.round((left-lx)*32)/32,fy=Math.round((top-ly)*32)/32;
  const key=['s',L,tw,ax,ay,fx,fy].join('|');let e=cache.get(key);
  if(!e){const c=document.createElement('canvas');c.width=Math.ceil((tw+pad*2)*ax+1);c.height=Math.ceil((28+pad*2)*ay+1);const g=c.getContext('2d');g.setTransform(ax,0,0,ay,fx+pad*ax,fy+pad*ay);
    round(g,0,0,tw,28,7);g.fillStyle=L===2?'#ffffff':'#e2f2fb';g.fill();g.lineWidth=2.5;g.strokeStyle=L===2?COL.ink:'#3f6f8c';g.stroke();
    e={c,area:c.width*c.height};while(cache.size&&(cache.size>=128||pixels+e.area>2*1024*1024)){const first=cache.keys().next().value;pixels-=cache.get(first).area;cache.delete(first);}cache.set(key,e);pixels+=e.area;misses++;}else hits++;
  ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(e.c,lx,ly);ctx.restore();
  ctx.save();ctx.translate(cx,ty);label(word,14,Math.round(fs||TAG_FS),'#261c16');ctx.restore();
}
drawTagBox=function(word,len,cx,ty,tw,ph,sc,fs){const L=clamp(len,2,6),m=ctx.getTransform();sc=sc||1;ph=ph||0;fs=fs||TAG_FS;
const st=steady(m);
if(st&&L<4&&api.small&&api.labels.enabled&&api.enabled&&sc===1&&!m.b&&!m.c&&m.a>0&&m.d>0&&!ctx.shadowBlur&&ctx.filter==='none')return smallTag(word,L,cx,ty,tw,fs,m);
if(!st||!api.enabled||L<4||m.b||m.c||m.a<=0||m.d<=0)return original.apply(this,arguments);
const k=Math.max(m.a,m.d)*sc,key=[L,tw,k].join('|');let entry=cache.get(key);
if(!entry){const c=document.createElement('canvas'),pad=20,w=tw+pad*2,h=23+pad*2;c.width=Math.ceil(w*k);c.height=Math.ceil(h*k);const g=c.getContext('2d');g.scale(k,k);g.translate(w/2,pad);paint(g,L,tw);entry={c,w,h,pad,area:c.width*c.height};while(cache.size&&(cache.size>=128||pixels+entry.area>2*1024*1024)){const first=cache.keys().next().value;pixels-=cache.get(first).area;cache.delete(first);}cache.set(key,entry);pixels+=entry.area;misses++;}else hits++;
ctx.save();ctx.translate(cx,ty);ctx.scale(sc,sc);ctx.drawImage(entry.c,-entry.w/2,-entry.pad,entry.w,entry.h);
const sheen=L===4?[5.5,1.6,.42]:L===5?[6.5,1.4,.38]:[6,1.5,.22];
if(((G.t+ph*1.3)%sheen[0])/sheen[1]<1){ctx.save();rr(-tw/2,0,tw,23,7);ctx.clip();sheen12(-tw/2,tw,23,ph,...sheen);ctx.restore();const[,outer,inner]=styles[L];border(ctx,-tw/2,tw,23,7,outer,inner);}
label(word,12,fs,L===4?'#2f1d52':L===5?'#3d2708':'#fff3e2');
if(L===5){const per=3.4,q=((G.t+ph*1.7)%per)/.55;if(q<1){const n=Math.floor((G.t+ph*1.7)/per)%4;star4(n%2?tw/2-4:-tw/2+4,n<2?2:21,2+4*Math.sin(q*Math.PI),'#fffbe8',.9*Math.sin(q*Math.PI));}}
if(L===6)for(let n=0;n<3;n++){const q=(G.t*.45+n/3+ph*.21)%1,ex=(hsh(n*3.7+Math.floor(G.t*.45+n/3+ph*.21)+ph)-.5)*tw*.9,ey=-2-q*16;mote(ex+Math.sin(q*6+n)*2,ey,1.4*(1-q)+.4,n%2?'#ffb45a':'#ff8a4a',.55*Math.sin(q*Math.PI));}
ctx.restore();};window.__wd.drawTagBox=drawTagBox;
// A hit's value/font stays constant while it rises and fades. Rasterize its
// outline and fill separately so the original alpha blending remains intact.
// 12/08 perf: damage values change on almost every hit, so a whole-string cache missed and built two new
// canvases per hit. Cache each glyph (digits, ., K, M, !) instead and lay them out with the font's own advances:
// outlines first, then fills, exactly like the original two-layer draw.
api.glyphs=false;   /* 12/08 S23 4x 실측: 글자 조각 캐시 59~64ms·합치기 110ms > 숫자 통째 캐시 51ms/프레임 → 통째 캐시(원래 방식)로. 모양 같음 */const GLYPH_OK=/^[0-9.,KMBT!+\-]+$/,glyphs=new Map();let glyphPixels=0;
function glyph(ch,fs,lw,n,m){const key=[ch,fs,lw,n.col,!!n.skill,m.a,m.d,document.fonts.status].join('|');let e=glyphs.get(key);if(e)return e;
  const fill=document.createElement('canvas'),g=fill.getContext('2d');g.font=canvasFont(fs);g.textAlign='left';g.textBaseline='middle';const t=g.measureText(ch),pad=lw/2+2;
  const x=Math.floor((-t.actualBoundingBoxLeft-pad)*m.a),y=Math.floor((-t.actualBoundingBoxAscent-pad)*m.d),w=Math.ceil((t.actualBoundingBoxRight+pad)*m.a)-x,h=Math.ceil((t.actualBoundingBoxDescent+pad)*m.d)-y;
  fill.width=Math.max(1,w);fill.height=Math.max(1,h);const stroke=document.createElement('canvas');stroke.width=fill.width;stroke.height=fill.height;
  for(const[c,isStroke]of[[fill,false],[stroke,true]]){const a=c.getContext('2d');a.setTransform(m.a,0,0,m.d,-x,-y);a.font=canvasFont(fs);a.textAlign='left';a.textBaseline='middle';a.lineJoin='round';
    if(isStroke){a.lineWidth=lw;a.strokeStyle='#2a1d16';a.strokeText(ch,0,0);}
    else{if(n.skill){const grad=a.createLinearGradient(0,-fs*.5,0,fs*.5);grad.addColorStop(0,'#fff8e8');grad.addColorStop(.45,n.col);grad.addColorStop(1,n.col);a.fillStyle=grad;}else a.fillStyle=n.col;a.fillText(ch,0,0);}}
  const area=fill.width*fill.height*2;while(glyphs.size&&(glyphs.size>=1024||glyphPixels+area>4*1024*1024)){const first=glyphs.keys().next().value;glyphPixels-=glyphs.get(first).area;glyphs.delete(first);}
  e={fill,stroke,x,y,adv:t.width,area};glyphs.set(key,e);glyphPixels+=area;return e;}
const GLYPH_TMP=[];
// 12/08 perf (S23 실측: 불 유닛 30 + 몹 80 = 프레임당 drawImage 791번 중 ~350번이 숫자 글자). 숫자 하나는 떠 있는 동안
// 글자·크기·색이 그대로라, 처음 그릴 때 글자들을 외곽선 판 1장 + 채우기 판 1장으로 모아 두고 매 프레임 2번만 찍는다.
// 레이어 순서(외곽선 → 채우기)와 투명도 적용은 그대로. 다 쓴 판은 다시 씀(메모리 고정).
const numPool=[],numLive=new Set();let numFrame=0;
function numComposite(str,fs,lw,n,m){
  let c=n._wdGC;const fst=document.fonts.status;
  // 12/08 perf: compare the fields directly (no per-frame key string → less GC); same inputs as the key below.
  if(c&&c.s===str&&c.fs===fs&&c.lw===lw&&c.col===n.col&&c.sk===!!n.skill&&c.ma===m.a&&c.md===m.d&&c.fst===fst){c.seen=numFrame;api.numHit=(api.numHit|0)+1;return c;}api.numMiss=(api.numMiss|0)+1;
  const key=[str,fs,lw,n.col,!!n.skill,m.a,m.d,fst].join('|');
  let W=0;GLYPH_TMP.length=0;for(const ch of str){const e=glyph(ch,fs,lw,n,m);GLYPH_TMP.push(e);W+=e.adv;}
  let pen=-W/2,x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;const place=[];
  for(const e of GLYPH_TMP){const gx=Math.round(pen*m.a)+e.x;place.push(gx);x0=Math.min(x0,gx);x1=Math.max(x1,gx+e.fill.width);y0=Math.min(y0,e.y);y1=Math.max(y1,e.y+e.fill.height);pen+=e.adv;}
  const w=Math.max(1,x1-x0),h=Math.max(1,y1-y0);
  if(!c){c=numPool.pop()||{stroke:document.createElement('canvas'),fill:document.createElement('canvas')};n._wdGC=c;numLive.add(n);}
  for(const cv of[c.stroke,c.fill]){if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}else cv.getContext('2d').clearRect(0,0,w,h);}
  const sg=c.stroke.getContext('2d'),fg=c.fill.getContext('2d');
  GLYPH_TMP.forEach((e,i)=>{sg.drawImage(e.stroke,place[i]-x0,e.y-y0);fg.drawImage(e.fill,place[i]-x0,e.y-y0);});
  c.key=key;c.s=str;c.fs=fs;c.lw=lw;c.col=n.col;c.sk=!!n.skill;c.ma=m.a;c.md=m.d;c.fst=fst;c.x0=x0;c.y0=y0;c.seen=numFrame;return c;}
function numRecycle(){for(const n of numLive)if(n._wdGC&&n._wdGC.seen!==numFrame){const c=n._wdGC;n._wdGC=null;numLive.delete(n);if(numPool.length<96)numPool.push(c);}}
function glyphNumber(str,fs,lw,n,m,x,y){
  if(api.numComposite===true){const c=numComposite(str,fs,lw,n,m),dx=(Math.round(x*m.a)+c.x0)/m.a,dy=y+c.y0/m.d;
    ctx.drawImage(c.stroke,dx,dy,c.stroke.width/m.a,c.stroke.height/m.d);ctx.drawImage(c.fill,dx,dy,c.fill.width/m.a,c.fill.height/m.d);return;}
  let W=0;GLYPH_TMP.length=0;for(const ch of str){const e=glyph(ch,fs,lw,n,m);GLYPH_TMP.push(e);W+=e.adv;}
  for(let pass=0;pass<2;pass++){let pen=-W/2;for(const e of GLYPH_TMP){const c=pass?e.fill:e.stroke,ox=Math.round((x+pen)*m.a)/m.a;ctx.drawImage(c,ox+e.x/m.a,y+e.y/m.d,c.width/m.a,c.height/m.d);pen+=e.adv;}}}
const originalDamage=drawDamageNumbers,damage=new Map();let damagePixels=0;
drawDamageNumbers=function(){
  const m=ctx.getTransform();if(!api.enabled||m.b||m.c||m.a<=0||m.d<=0||!steady(m))return originalDamage();
  ctx.save();ctx.shadowBlur=0;ctx.shadowColor='transparent';numFrame++;
  for(const n of damageNumberLayers()){
    const fs=damageFontSize(n.crit,n.skill,n.w3)*(n.breakScale||1),str=n.label||(fmt(n.v)+(n.crit===true?'!':'')),lw=Math.max(4,Math.round(fs*.24));
    if(api.glyphs&&GLYPH_OK.test(str)){const x=Math.round(n.x),y=Math.round(n.mob?Math.min(n.y,mobDamageCeiling(n.mob,n.crit,n.skill,n.w3)):n.y);ctx.globalAlpha=1-Math.max(0,n.t-.4)/.25;glyphNumber(str,fs,lw,n,m,x,y);continue;}
    const key=[str,fs,n.col,!!n.skill,m.a,m.d,document.fonts.status].join('|');let e=damage.get(key);
    if(!e){
      const fill=document.createElement('canvas'),g=fill.getContext('2d');g.font=canvasFont(fs);g.textAlign='center';g.textBaseline='middle';const t=g.measureText(str),pad=lw/2+2;
      const x=Math.floor((-t.actualBoundingBoxLeft-pad)*m.a),y=Math.floor((-t.actualBoundingBoxAscent-pad)*m.d),w=Math.ceil((t.actualBoundingBoxRight+pad)*m.a)-x,h=Math.ceil((t.actualBoundingBoxDescent+pad)*m.d)-y;
      fill.width=Math.max(1,w);fill.height=Math.max(1,h);const stroke=document.createElement('canvas');stroke.width=fill.width;stroke.height=fill.height;
      for(const[c,isStroke]of[[fill,false],[stroke,true]]){const a=c.getContext('2d');a.setTransform(m.a,0,0,m.d,-x,-y);a.font=canvasFont(fs);a.textAlign='center';a.textBaseline='middle';a.lineJoin='round';
        if(isStroke){a.lineWidth=lw;a.strokeStyle='#2a1d16';a.strokeText(str,0,0);}
        else{if(n.skill){const grad=a.createLinearGradient(0,-fs*.5,0,fs*.5);grad.addColorStop(0,'#fff8e8');grad.addColorStop(.45,n.col);grad.addColorStop(1,n.col);a.fillStyle=grad;}else a.fillStyle=n.col;a.fillText(str,0,0);}}
      const area=fill.width*fill.height*2;
      while(damage.size&&(damage.size>=768||damagePixels+area>4*1024*1024)){const first=damage.keys().next().value;damagePixels-=damage.get(first).area;damage.delete(first);}
      e={fill,stroke,x,y,area};damage.set(key,e);damagePixels+=area;
    }
    const x=Math.round(n.x),y=Math.round(n.mob?Math.min(n.y,mobDamageCeiling(n.mob,n.crit,n.skill,n.w3)):n.y);
    ctx.globalAlpha=1-Math.max(0,n.t-.4)/.25;
    for(const c of[e.stroke,e.fill])ctx.drawImage(c,x+e.x/m.a,y+e.y/m.d,c.width/m.a,c.height/m.d);
  }
  ctx.restore();ctx.globalAlpha=1;numRecycle();
};
})();
