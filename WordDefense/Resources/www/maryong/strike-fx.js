/* 12/08 마룡 번개 연출 새 버전 (pixelfx 스킬 효과 사용, 판정·타이밍·소리는 그대로)
   - 경고 원 차징: 매끈한 원 + 테두리를 도는 충전 호 (마법진 없음)
   - 후속타 있는 번개(burst): 바닥 문양이 차오르다 맞는 순간 굵은 보라 번개(lightning/lightning-strike)
   - 후속 폭발(burstOnly): 고해상도 코드로 그린 번개 폭발 (가지 번개 + 충격파 고리 + 불똥)
   - 효과 프레임은 초당 30장만 새로 합성하고, 그 사이 프레임은 캐시를 다시 그린다 */
(()=>{'use strict';
 const M=window.WDMaryong,PF=window.PixelFX;if(!M||!PF)return;
 const {createFrame,clearFrame,createFx}=PF.core,FX=PF.fx;
 const TAU=Math.PI*2,FPS=30,clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v;
 // 마룡 원래 번개 색(회보라: 198,193,229 / 131,117,193 / 103,94,174)에 맞춘 차분한 톤
 const VIOLET=['#0a0614','#1c1530','#2e2a4a','#4e4683','#675eae','#8375c1','#c6c1e5','#ffffff'],SPARK=['#ffffff','#e4e0f5','#c6c1e5','#8375c1'],SMOKY=['#06040b','#141022','#241d3a','#3a3160','#57508f','#7f75bd','#c6c1e5','#f3f1fb'];
 const SPEC={
  sigil:{id:'shadow/hex-sigil',opts:{light:.9}},
  bolt:{id:'lightning/lightning-strike',opts:{palette:VIOLET,sparks:SPARK,light:.85},hitAt:.76},
 };
 const stats=M.strikeFxStats={composites:0,draws:0};
 // 효과 하나 = pixelfx 인스턴스 + 작은 프레임 + 합성 캐시(색 캔버스, 빛 캔버스)
 function make(kind,seed){
  const sp=SPEC[kind],mod=FX[sp.id];if(!mod)return null;const m=mod.meta,[w,h]=m.size;
  const fx=createFx(mod,{x:m.origin[0],y:m.origin[1],seed:(seed%9973)+1,...sp.opts});
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;const lv=document.createElement('canvas');lv.width=w;lv.height=h;
  return{kind,mod,fx,frame:createFrame(w,h),w,h,ox:m.origin[0],oy:m.origin[1],cv,lv,img:new ImageData(w,h),t:0,shown:-1,hasC:false,hasL:false};
 }
 function advance(e,t){
  if(t<e.t-1e-6){const n=make(e.kind,e.fx.options.seed||1);Object.assign(e,{fx:n.fx,t:0,shown:-1});}
  while(e.t+1/FPS<=t+1e-6){e.fx.update(1/FPS);e.t+=1/FPS;}
  const idx=Math.round(e.t*FPS);if(idx===e.shown)return;e.shown=idx;
  const f=e.frame;clearFrame(f);e.fx.draw(f,'back');e.fx.draw(f,'front');
  const n=e.w*e.h,C=f.color,L=f.light,d=e.img.data;let any=false;
  for(let i=0,j=0;i<n;i++,j+=4){const c=C[i];d[j]=c&255;d[j+1]=(c>>>8)&255;d[j+2]=(c>>>16)&255;d[j+3]=c>>>24;if(c)any=true;}
  e.hasC=any;if(any)e.cv.getContext('2d').putImageData(e.img,0,0);
  any=false;
  // 투명 위에 '더하기'로 얹기: 알파=가장 밝은 채널, 색=빛/알파
  for(let i=0,j=0;i<n;i++,j+=4){const l=L[i],r=l&255,g=(l>>>8)&255,b=(l>>>16)&255,a=r>g?(r>b?r:b):(g>b?g:b);if(!a){d[j+3]=0;continue;}any=true;d[j]=r*255/a;d[j+1]=g*255/a;d[j+2]=b*255/a;d[j+3]=a;}
  e.hasL=any;if(any)e.lv.getContext('2d').putImageData(e.img,0,0);
  stats.composites++;
 }
 function paint(e,x,y,k,alpha=1){
  if(!e.hasC&&!e.hasL)return;stats.draws++;
  const g=ctx;g.save();g.globalAlpha=alpha;g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
  const X=x-e.ox*k,Y=y-e.oy*k,W=e.w*k,H=e.h*k;
  if(e.hasC)g.drawImage(e.cv,X,Y,W,H);
  if(e.hasL){g.globalCompositeOperation='lighter';g.drawImage(e.lv,X,Y,W,H);}
  g.restore();
 }
 function fxOf(s,kind){const key='_pfx_'+kind;return s[key]||(s[key]=make(kind,s.seed||1));}

 // ---------- 경고 원 (고해상도 코드 + 문양 효과) ----------
 function ring(s){
  const q=s.circle||(s.circle=MaryongAttackModel.circle(s.r,s.c)),p=clamp(s.t/s.fill),R=q.radius,big=!!s.burstOnly,g=ctx,now=G.t;
  g.save();
  // 바닥: 어두운 원 + 안쪽에서 바깥으로 차오르는 보랏빛
  g.beginPath();g.arc(q.x,q.y,R,0,TAU);g.fillStyle='rgba(28,16,45,.24)';g.fill();
  const r1=Math.max(1,R*p),gr=g.createRadialGradient(q.x,q.y,0,q.x,q.y,r1);
  gr.addColorStop(0,big?'rgba(176,76,218,.14)':'rgba(112,99,178,.14)');gr.addColorStop(.75,big?'rgba(176,76,218,.34)':'rgba(112,99,178,.36)');gr.addColorStop(1,big?'rgba(200,130,230,.5)':'rgba(150,140,210,.5)');
  g.beginPath();g.arc(q.x,q.y,r1,0,TAU);g.fillStyle=gr;g.fill();
  // 테두리: 얇은 기본 선 + 시계방향으로 도는 충전 호(끝에 밝은 머리)
  g.lineCap='round';g.beginPath();g.arc(q.x,q.y,R,0,TAU);g.lineWidth=big?2.5:2;g.strokeStyle=big?'#e2a5f4':'#d7ccef';g.stroke();
  const a0=-Math.PI/2,a1=a0+TAU*p;
  g.globalCompositeOperation='lighter';
  g.beginPath();g.arc(q.x,q.y,R,a0,a1);g.lineWidth=big?7:6;g.strokeStyle=big?'rgba(176,76,218,.3)':'rgba(131,117,193,.32)';g.stroke();
  g.beginPath();g.arc(q.x,q.y,R,a0,a1);g.lineWidth=big?3:2.5;g.strokeStyle='rgba(236,232,250,.95)';g.stroke();
  const hx=q.x+Math.cos(a1)*R,hy=q.y+Math.sin(a1)*R,hr=(big?16:12)*(.85+.15*Math.sin(now*30)),hg=g.createRadialGradient(hx,hy,0,hx,hy,hr);
  hg.addColorStop(0,'rgba(255,255,255,.95)');hg.addColorStop(.35,'rgba(198,193,229,.6)');hg.addColorStop(1,'rgba(131,117,193,0)');g.fillStyle=hg;g.fillRect(hx-hr,hy-hr,hr*2,hr*2);
  // 마지막 15%: 테두리가 숨 쉬듯 조여 옴
  if(p>.85){const k=(p-.85)/.15;g.beginPath();g.arc(q.x,q.y,R*(1.18-.18*k),0,TAU);g.lineWidth=2;g.strokeStyle=`rgba(215,204,239,${.55*k})`;g.stroke();}
  g.restore();
 }
 // 문양: 경고 시간 안에 그려지고 맞는 순간 번쩍(FLARE 2.6s)이 오도록 빨리 감는다
 const SIGIL_FLARE=2.6,SIGIL_RO=28,SIGIL_CY=-50;
 function sigil(s,afterHit){
  const q=s.circle;if(!q)return;const e=fxOf(s,'sigil');if(!e)return;
  const speed=SIGIL_FLARE/s.fill,t=s.t*speed;if(t>4.2)return;
  advance(e,t);const k=q.radius*.78/SIGIL_RO;
  paint(e,q.x,q.y-SIGIL_CY*k,k,afterHit?1:.95);
 }

 // ---------- 번개 / 폭발 ----------
 function boltFx(s){
  const q=s.circle;if(!q)return;const sp=SPEC.bolt,t=s.t-s.fill+sp.hitAt;if(s.t<s.fill||t>3)return;   // 바닥 문양(차징) 구간은 안 그림: 맞는 순간부터
  const e=fxOf(s,'bolt');if(!e)return;advance(e,t);const k=1.15;paint(e,q.x,q.y+6,k);
 }
 // 후속 폭발: 고해상도 코드로 그린 번개 폭발 (위에서 내려다본 원형, 마룡 회보라 톤)
 //  차징(경고 0.65초): 가장자리에서 가운데로 잔번개가 기어 들어옴 → 맞는 순간 중심 번쩍(작게)
 //  → 충격파 고리가 판정 원(146)까지 퍼짐 + 가지 번개 방사 + 불똥 → 그을음과 잔전기가 남았다 사라짐
 function srand(seed){let a=seed>>>0||1;return()=>{a^=a<<13;a>>>=0;a^=a>>>17;a^=a<<5;a>>>=0;return a/4294967296;};}
 function boltPts(x1,y1,x2,y2,r,disp,it=5){let pts=[[x1,y1],[x2,y2]];for(let i=0;i<it;i++){const np=[];for(let j=0;j<pts.length-1;j++){const a=pts[j],b=pts[j+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,o=(r()-.5)*disp;np.push(a,[(a[0]+b[0])/2-dy/L*o,(a[1]+b[1])/2+dx/L*o]);}np.push(pts[pts.length-1]);pts=np;disp*=.55;}return pts;}
 function strokePts(g,pts,w,col){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.lineWidth=w;g.strokeStyle=col;g.stroke();}
 function glow(g,x,y,r,stops){const gr=g.createRadialGradient(x,y,0,x,y,r);for(const [o,c] of stops)gr.addColorStop(o,c);g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);}
 function boomFx(s){
  const q=s.circle;if(!q)return;const R=q.radius,t=s.t-s.fill,seed=(s.seed||7)*7919;if(t>1.6)return;
  const g=ctx;g.save();g.lineCap='round';g.lineJoin='round';
  if(t<0){
   // 차징: 가장자리에서 가운데로 기어드는 잔번개 3~4줄, 끝날수록 더 많이·더 깊이
   const p=clamp(1+t/s.fill),r=srand(seed+Math.floor(s.t*24)),n=2+Math.floor(p*3);
   g.globalCompositeOperation='lighter';
   for(let i=0;i<n;i++){const a=r()*TAU,d0=R*(.95+.05*r()),d1=R*(1-.55*p*(.6+.4*r()));const pts=boltPts(q.x+Math.cos(a)*d0,q.y+Math.sin(a)*d0,q.x+Math.cos(a)*d1,q.y+Math.sin(a)*d1,r,18,4);strokePts(g,pts,4,'rgba(131,117,193,.35)');strokePts(g,pts,1.4,`rgba(236,232,250,${.5+.4*p})`);}
   glow(g,q.x,q.y,20+30*p,[[0,`rgba(236,232,250,${.35*p})`],[.4,`rgba(150,140,210,${.22*p})`],[1,'rgba(103,94,174,0)']]);
   g.restore();return;
  }
  // 그을음 (바닥, 천천히 사라짐)
  const soot=clamp(1-t/1.6);g.globalCompositeOperation='source-over';
  glow(g,q.x,q.y,R*.9,[[0,`rgba(10,6,20,${.42*soot})`],[.6,`rgba(20,14,36,${.25*soot})`],[1,'rgba(20,14,36,0)']]);
  g.globalCompositeOperation='lighter';
  // 중심 번쩍: 작고 짧게 (화면 전체 번쩍임 없음)
  const fl=Math.exp(-t*14);
  if(fl>.02)glow(g,q.x,q.y,60+40*(1-fl),[[0,`rgba(255,255,255,${.9*fl})`],[.25,`rgba(198,193,229,${.6*fl})`],[1,'rgba(103,94,174,0)']]);
  // 충격파 고리: 판정 원까지
  const u=ease(t/.38),rr=20+(R-20)*u,ra=clamp(1-(t-.2)/.5);
  if(ra>0){g.beginPath();g.arc(q.x,q.y,rr,0,TAU);g.lineWidth=16*ra+2;g.strokeStyle=`rgba(131,117,193,${.35*ra})`;g.stroke();
   g.beginPath();g.arc(q.x,q.y,rr,0,TAU);g.lineWidth=3.5*ra+1;g.strokeStyle=`rgba(236,232,250,${.85*ra})`;g.stroke();
   g.beginPath();g.arc(q.x,q.y,rr*.82,0,TAU);g.lineWidth=2;g.strokeStyle=`rgba(198,193,229,${.35*ra})`;g.stroke();}
  // 가지 번개: 중심에서 바깥으로 9줄, 0.05초마다 모양이 바뀌며 깜빡이다 사라짐
  const ba=clamp(1-t/.45);
  if(ba>0){const r=srand(seed+Math.floor(t*20)+1),base=srand(seed)();
   for(let i=0;i<9;i++){const a=base*TAU+i*TAU/9+(r()-.5)*.35,len=R*(.55+.4*u)*(.75+.25*r()),ex=q.x+Math.cos(a)*len,ey=q.y+Math.sin(a)*len;if(r()<.18*(1-ba))continue;
    const pts=boltPts(q.x,q.y,ex,ey,r,len*.32,5);strokePts(g,pts,7*ba+1,`rgba(131,117,193,${.4*ba})`);strokePts(g,pts,2.2*ba+.6,`rgba(245,243,255,${.95*ba})`);
    if(r()<.6){const k=Math.floor(pts.length*(.35+.3*r())),p0=pts[k],b2=a+(r()<.5?-1:1)*(.5+.5*r()),l2=len*.35;strokePts(g,boltPts(p0[0],p0[1],p0[0]+Math.cos(b2)*l2,p0[1]+Math.sin(b2)*l2,r,l2*.4,3),1.2*ba+.4,`rgba(220,214,245,${.8*ba})`);}
    glow(g,ex,ey,14*ba+4,[[0,`rgba(255,255,255,${.8*ba})`],[1,'rgba(131,117,193,0)']]);}
  }
  // 불똥: 바깥으로 튀며 느려짐 (위치는 시간으로 바로 계산)
  const sr=srand(seed+99);
  for(let i=0;i<34;i++){const a=sr()*TAU,v=160+260*sr(),life=.35+.45*sr(),k=t/life;if(k>=1){continue;}const d=v*(1-Math.exp(-3.2*t))/3.2,x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d,al=1-k;
   const tx=Math.cos(a)*v*Math.exp(-3.2*t)*.03,ty=Math.sin(a)*v*Math.exp(-3.2*t)*.03;g.beginPath();g.moveTo(x-tx,y-ty);g.lineTo(x,y);g.lineWidth=2*al+.5;g.strokeStyle=`rgba(236,232,250,${.9*al})`;g.stroke();}
  // 잔전기: 고리 자리에서 0.2~1.0초 동안 짧게 튐
  if(t>.2&&t<1){const r=srand(seed+Math.floor(t*14)+500),al=1-clamp((t-.2)/.8);for(let i=0;i<4;i++){if(r()>.7)continue;const a=r()*TAU,d=R*(.6+.38*r()),x=q.x+Math.cos(a)*d,y=q.y+Math.sin(a)*d,b=a+Math.PI/2,l=16+14*r();strokePts(g,boltPts(x-Math.cos(b)*l/2,y-Math.sin(b)*l/2,x+Math.cos(b)*l/2,y+Math.sin(b)*l/2,r,10,3),1.3,`rgba(220,214,245,${.8*al})`);}}
  g.restore();
 }

 // ---------- 필살기 X: 원 대신 대각선 두 줄을 쓱 긋고, 다 차면 위에서부터 터짐 ----------
 // 판정은 그대로 각 칸의 원(반지름 43). 줄 폭(86)이 그 원 지름과 같아 맞는 범위가 그대로 보인다.
 const X_FILL=2,X_ROW=.1,X_DRAW=[[0,.26],[.1,.36]];
 function xLines(){
  const A=MaryongAttackModel,a=A.circle(0,0),b=A.circle(4,4),c=A.circle(0,4),d=A.circle(4,0);
  const ext=(p,q)=>{const dx=q.x-p.x,dy=q.y-p.y,L=Math.hypot(dx,dy),e=34/L;return[{x:p.x-dx*e,y:p.y-dy*e},{x:q.x+dx*e,y:q.y+dy*e}];};
  return[ext(a,b),ext(c,d)];
 }
 const ease=t=>1-Math.pow(1-clamp(t),3);
 // 한 화면에 한 번만: 그 층을 그리는 X 줄기 중 목록에서 첫 번째 것일 때만 그린다
 function xFirst(s,hit){for(const o of G.wb.strikes)if(o.mode==='x'&&!o.burstOnly&&(hit?o.hit:!o.hit&&o.t>=0))return o===s;return false;}
 function xWarn(s){
  if(!xFirst(s,false))return;const B=G.wb,age=B.t-(B.castT??-99);if(age<0||age>X_FILL+.5)return;
  const g=ctx,lines=xLines(),charge=clamp(age/X_FILL),R=43;
  g.save();g.lineCap='round';
  lines.forEach(([p,q],i)=>{
   const [d0,d1]=X_DRAW[i],u=ease((age-d0)/(d1-d0));if(u<=0)return;
   const ex=p.x+(q.x-p.x)*u,ey=p.y+(q.y-p.y)*u;
   // 위험 띠(원 지름과 같은 폭): 어두운 바닥 + 차오르는 회보라
   g.globalCompositeOperation='source-over';
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=R*2;g.strokeStyle='rgba(28,16,45,.24)';g.stroke();
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=R*2*(.25+.75*charge);g.strokeStyle=`rgba(112,99,178,${.12+.26*charge})`;g.stroke();
   // 가운데 선: 긋는 순간 밝게, 차징 끝으로 갈수록 굵고 밝게
   g.globalCompositeOperation='lighter';
   const hot=Math.max(1-clamp((age-d1)/.35),Math.pow(charge,3));
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=10+8*hot;g.strokeStyle=`rgba(131,117,193,${.22+.3*hot})`;g.stroke();
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=2.2+2.2*hot;g.strokeStyle=`rgba(236,232,250,${.65+.35*hot})`;g.stroke();
   // 긋는 펜 끝 불똥
   if(u<1||age<d1+.12){const hr=26,hg=g.createRadialGradient(ex,ey,0,ex,ey,hr);hg.addColorStop(0,'rgba(255,255,255,.95)');hg.addColorStop(.3,'rgba(198,193,229,.6)');hg.addColorStop(1,'rgba(131,117,193,0)');g.fillStyle=hg;g.fillRect(ex-hr,ey-hr,hr*2,hr*2);}
  });
  g.restore();
 }
 function xBlast(s){
  if(!xFirst(s,true))return;const B=G.wb,age=B.t-(B.castT??-99),t=age-X_FILL;if(t<0||t>1.1)return;
  const g=ctx,lines=xLines(),R=43;g.save();g.lineCap='round';g.globalCompositeOperation='lighter';
  for(const [p,q] of lines){
   // 위 줄(0행)부터 0.1초 간격으로 아래로 터져 내려감 = 판정 순서와 같음
   const reach=clamp(t/(4*X_ROW+.001)),ex=p.x+(q.x-p.x)*reach,ey=p.y+(q.y-p.y)*reach,fade=1-clamp((t-.4*X_ROW*4)/.7);
   if(fade<=0)continue;
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=R*1.6;g.strokeStyle=`rgba(131,117,193,${.28*fade})`;g.stroke();
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=14*fade+2;g.strokeStyle=`rgba(198,193,229,${.6*fade})`;g.stroke();
   g.beginPath();g.moveTo(p.x,p.y);g.lineTo(ex,ey);g.lineWidth=4*fade+1;g.strokeStyle=`rgba(255,255,255,${.95*fade})`;g.stroke();
  }
  g.restore();
 }

 const baseWarning=M.warning,baseImpact=M.impact,baseDrawStrike=M.drawStrike;
 M.warning=function(s){
  if(s.hit||s.t<0)return;
  try{if(s.mode==='x'&&!s.burstOnly){xWarn(s);return;}ring(s);if(s.burstOnly)boomFx(s);}catch(e){M.errors?.push(String(e));return baseWarning.call(this,s);}
 };
 M.impact=function(s){
  if(s.mode==='burst'&&!s.burstOnly){s.pfxBolt=true;return M.sound();}   // 그림은 boltFx 가 맡음, 소리는 그대로
  return baseImpact.call(this,s);
 };
 M.drawStrike=function(s){
  if(!s.hit)return;
  try{
   if(s.burstOnly){boomFx(s);return;}
   if(s.pfxBolt){boltFx(s);return;}
   if(s.mode==='x')xBlast(s);
  }catch(e){M.errors?.push(String(e));}
  return baseDrawStrike.call(this,s);
 };
})();
