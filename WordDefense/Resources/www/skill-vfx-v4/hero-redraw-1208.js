/* 12/08 hero skill redraw, first draft: 검사(warrior) 발도, 메이지 운석, 장판술사 에너지 구슬.
 * Drawing only. update(), timings, targets, damage and sounds stay in approved.js / runtime.js.
 * Everything is drawn at screen resolution with thin tapered light (no big soft blobs, no
 * full-screen flash, no shake). The originals are kept: WDHeroRedraw.off() restores them. */
(()=>{'use strict';
const P=window.P3;if(!P||!P.S)return;
const S=P.S,TAU=Math.PI*2;
const cl=(v,a=0,b=1)=>v<a?a:v>b?b:v,seg=(t,a,b)=>cl((t-a)/(b-a)),eo=q=>1-Math.pow(1-cl(q),3),e2=q=>1-Math.pow(1-cl(q),2),bell=q=>Math.sin(cl(q)*Math.PI);
const hs=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
const rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${cl(a)})`;
const mid=m=>({x:m.x,y:m.y-12});
const SPR=new Map();
function spr(c){const k=c.join(',');let s=SPR.get(k);if(s)return s;s=document.createElement('canvas');s.width=s.height=128;const g=s.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);
 q.addColorStop(0,rg(c,.9));q.addColorStop(.22,rg(c,.42));q.addColorStop(.55,rg(c,.1));q.addColorStop(1,rg(c,0));g.fillStyle=q;g.fillRect(0,0,128,128);SPR.set(k,s);return s;}
function gl(x,y,r,c,a){if(r<=.5||a<=.003)return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(a);ctx.drawImage(spr(c),x-r,y-r,r*2,r*2);ctx.restore();}
/* tapered blade of light from (x,y) toward an; optional dark underlay keeps it readable on the bright map */
function spike(x,y,an,len,w,c,a,deep){if(len<=.5||w<=.05||a<=.003)return;ctx.save();ctx.translate(x,y);ctx.rotate(an);
 if(deep){const g=ctx.createLinearGradient(0,0,len,0);g.addColorStop(0,rg(deep,.5*a));g.addColorStop(1,rg(deep,0));ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,-w*1.8);ctx.quadraticCurveTo(len*.35,-w,len*1.04,0);ctx.quadraticCurveTo(len*.35,w,0,w*1.8);ctx.closePath();ctx.fill();}
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(a);const g=ctx.createLinearGradient(0,0,len,0);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.3,rg(c,.95));g.addColorStop(1,rg(c,0));ctx.fillStyle=g;
 ctx.beginPath();ctx.moveTo(0,-w);ctx.quadraticCurveTo(len*.35,-w*.55,len,0);ctx.quadraticCurveTo(len*.35,w*.55,0,w);ctx.closePath();ctx.fill();ctx.restore();}
function star(x,y,rot,L,w,c,a,deep){for(let i=0;i<4;i++)spike(x,y,rot+i*Math.PI/2,L*(i%2?.45:1),w*(i%2?.7:1),c,a,deep);}
/* line streak with white core (sparks, speed lines) */
function streak(x0,y0,x1,y1,w,c,a){if(a<=.003)return;ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.globalAlpha=cl(a);ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);
 ctx.strokeStyle=rg(c,.55);ctx.lineWidth=w*2.2;ctx.stroke();ctx.strokeStyle='rgba(255,255,255,1)';ctx.lineWidth=w*.7;ctx.stroke();ctx.restore();}
function ringE(x,y,r,sy,w,c,a,deep){if(r<=.5||a<=.003)return;ctx.save();ctx.translate(x,y);ctx.scale(1,sy);ctx.beginPath();ctx.arc(0,0,r,0,TAU);
 if(deep){ctx.globalAlpha=cl(a*.4);ctx.strokeStyle=rg(deep,1);ctx.lineWidth=w*2.6/sy;ctx.stroke();}
 ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(a*.4);ctx.strokeStyle=rg(c,1);ctx.lineWidth=w*3/sy;ctx.stroke();ctx.globalAlpha=cl(a);ctx.strokeStyle='rgba(255,255,255,.95)';ctx.lineWidth=w/sy;ctx.stroke();ctx.restore();}
/* deterministic jagged lightning */
function boltPts(x0,y0,x1,y1,sd,disp){let p=[[x0,y0],[x1,y1]];for(let k=0;k<5;k++){const q=[p[0]];for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,o=(hs(sd*31+k*7+i)-.5)*2*disp/Math.pow(1.8,k);q.push([(a[0]+b[0])/2-dy/L*o,(a[1]+b[1])/2+dx/L*o],b);}p=q;}return p;}
function bolt(x0,y0,x1,y1,sd,disp,c,a,w){if(a<=.01)return;const p=boltPts(x0,y0,x1,y1,sd,disp);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineJoin='round';ctx.lineCap='round';
 for(const [lw,col,al] of [[w*3,rg(c,1),.22],[w*1.2,rg(c,1),.8],[w*.45,'rgba(255,255,255,1)',1]]){ctx.globalAlpha=cl(a*al);ctx.strokeStyle=col;ctx.lineWidth=lw;ctx.beginPath();p.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.stroke();}ctx.restore();}
function sparksAt(x,y,n,sd,p,v,c,w,fy=1,a0=0,spread=TAU){if(p<=0||p>=1)return;const fa=1-p;for(let i=0;i<n;i++){const an=a0+(spread>=TAU?i*TAU/n+hs(sd+i)*.6:(hs(sd+i)-.5)*spread),vv=v*(.55+.7*hs(sd+i*3)),d=vv*eo(p),L=(8+10*hs(sd+i*7))*fa;
 const hx=x+Math.cos(an)*d,hy=y+Math.sin(an)*d*fy;streak(hx-Math.cos(an)*L,hy-Math.sin(an)*L*fy,hx,hy,w*(.4+.6*fa),c,fa);}}

/* turning light rays behind a hit (thin, tapered, alternating length) */
function rays(x,y,rot,n,len,w,c,a){if(a<=.01)return;for(let i=0;i<n;i++){const L=len*(i%2?.6:1)*(1+.08*Math.sin(rot*7+i*1.7));spike(x,y,rot+i*TAU/n,L,w*(i%2?.6:1),c,a*(i%2?.6:1));}}
/* the hit moment: white core, a big thin cross star, a fast thin ring, a dense spray of needle sparks and rays behind */
function impact(x,y,p,sc,c,deep,sd,noRing){if(p<0||p>=1)return;const k=eo(p),f=1-p;
 // restrained hit: short white pop, one thin cross, one thin ring, a few needles
 gl(x,y,20*sc*(1-.4*k),c,.55*f);if(p<.18){const q=1-p/.18;gl(x,y,9*sc*q,[255,255,255],q);}
 star(x,y,Math.PI/4+sd,(22+14*k)*sc*f,1.6*sc*f+.3,c,f,deep);
 if(!noRing)ringE(x,y,(6+30*k)*sc,1,1*sc*f+.3,c,.8*f,deep);
 if(!noRing)sparksAt(x,y,10,sd*97|0,p*1.5,150*sc,c,1*sc,1);}
const ORIG={};const keep=(k,f)=>{ORIG[k]=ORIG[k]||{};ORIG[k][f]=S[k][f];};

/* ========== 검사(warrior) 발도: 한 번에 그어지는 얇은 초승달 칼날 ========== */
const BL=[90,170,255],BD=[10,28,80];
function warriorTop(t){const {O,T,ky,ts,sw,tsp}=this,fs=T.face<0?-1:1;
 const hand=(()=>{const sv=T.__spr;T.__spr={nm:'t5_15',flip:T.face<0,H:262};const p=P.sprPt(T,262,300);T.__spr=sv;return p;})();
 // charge: thin light streaks converge into the hilt
 {const cq=seg(t,.1,ts);if(cq>0&&t<ts+.02){const k=eo(cq);gl(hand.x,hand.y,5+9*k,BL,.35+.45*k);
  for(let i=0;i<9;i++){const ph=((t-.1)*2.4+hs(i+5))%1,an=i*.698+hs(i+11)*.6,r=6+52*(1-eo(ph)),hx=hand.x+Math.cos(an)*r,hy=hand.y+Math.sin(an)*r*.7,L=14*(1-ph)+3;
   streak(hx+Math.cos(an)*L,hy+Math.sin(an)*L*.7,hx,hy,.8,BL,bell(ph)*k*.9);}}}
 // koiguchi glint
 {const g=seg(t,ts-.09,ts+.03);if(g>0&&g<1){const a=bell(g);spike(hand.x,hand.y,0,8+48*a,1.6,BL,a,BD);spike(hand.x,hand.y,Math.PI,8+48*a,1.6,BL,a,BD);spike(hand.x,hand.y,Math.PI/2,4+14*a,1,BL,a);spike(hand.x,hand.y,-Math.PI/2,4+14*a,1,BL,a);}}
 // 발도: one white-hot stroke that cools to deep blue along its trail, flares white while held,
 // then tears away from the tail into a dotted trace that throws hot sparks
 const q=seg(t,ts,ts+sw),rel=seg(t,tsp,tsp+.34),R=this.VR;
 if(R&&q>0&&rel<1){const A0=this.VA0,SPN=this.VSP,head=A0+SPN*e2(q),tl=Math.max(A0,head-SPN*.92),held=q>=1&&rel<=0?bell(seg(t,ts+sw,tsp)*.5+.5):0;
  const P2=(a,r)=>[O.x+fs*Math.cos(a)*r,O.y+Math.sin(a)*r*ky];
  const cut=rel*1.25,N=72;
  // drawn as filled bands in circle space with conic gradients, so there are no segment seams
  {const s0=Math.max(0,cut);if(s0<1){ctx.save();ctx.translate(O.x,O.y);ctx.scale(fs,ky);const lo=Math.min(tl,head),AN=sv=>tl+(head-tl)*sv,
   Wd=sv=>(56*Math.sin(Math.PI*Math.pow(sv,1.6))+3)*(1-rel*.6),ew=sv=>(11*Math.sin(Math.PI*Math.pow(sv,1.6))+1.5)*(1-rel*.5)+held*5,wc=sv=>4.2*Math.sin(Math.PI*Math.pow(sv,1.6))+.8+held*3,
   tear=sv=>cl((sv-cut)/.18),SV=[];for(let i=0;i<=N;i++){const v=s0+(1-s0)*i/N;SV.push(v);}
   const band=(rI,rO)=>{ctx.beginPath();SV.forEach((v,i)=>{const an=AN(v),r=rO(v);i?ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r):ctx.moveTo(Math.cos(an)*r,Math.sin(an)*r);});for(let i=SV.length-1;i>=0;i--){const v=SV[i],an=AN(v),r=rI(v);ctx.lineTo(Math.cos(an)*r,Math.sin(an)*r);}ctx.closePath();};
   const cg=fn=>{const g=ctx.createConicGradient(lo,0,0),st=[];for(let j=0;j<=24;j++){const v=s0+(1-s0)*j/24;st.push([(AN(v)-lo)/TAU,fn(v)]);}st.sort((p,q)=>p[0]-q[0]);for(const [o,c] of st)g.addColorStop(cl(o),c);return g;};
   ctx.globalCompositeOperation='lighter';band(v=>R-1.7*Wd(v),v=>R-.5*Wd(v));ctx.fillStyle=cg(v=>`rgba(80,150,255,${cl(.22*tear(v)*Math.pow(v,1.2))})`);ctx.fill();
   ctx.globalCompositeOperation='source-over';band(v=>R-.95*Wd(v),v=>R+.05*Wd(v));ctx.fillStyle=cg(v=>`rgba(${18+40*v|0},${40+120*v|0},${120+130*v|0},${cl(.75*tear(v)*Math.pow(v,.7))})`);ctx.fill();
   ctx.globalCompositeOperation='lighter';band(v=>R-ew(v)/2,v=>R+ew(v)/2);ctx.fillStyle=cg(v=>{const co=1-v;return `rgba(${90+165*(1-co*.7)|0},${170+85*(1-co*.5)|0},255,${cl(tear(v)*(.4+.6*v))})`;});ctx.fill();
   band(v=>R-wc(v)/2,v=>R+wc(v)/2);ctx.fillStyle=cg(v=>`rgba(255,255,255,${cl(tear(v)*Math.pow(v,1.4))})`);ctx.fill();
   ctx.restore();}}
  if(rel<.6){const fa=(1-rel/.6)*cl(q*3);for(let k=0;k<22;k++){const s=hs(k+340),a=tl+(head-tl)*s;if(s>cut+.1&&s<=1){const r0=R-10-80*hs(k+341),L=30+70*hs(k+342),tan=Math.atan2(Math.cos(a)*ky,-Math.sin(a)*fs),[x,y]=P2(a,r0);streak(x,y,x-Math.cos(tan)*L,y-Math.sin(tan)*L,.9+hs(k+343),BL,fa*(.4+.5*s));}}}
  // dotted trace left where the stroke has torn away
  if(rel>0)for(let k=0;k<44;k++){const s=k/44;if(s>cut)break;const a=tl+(head-tl)*s,[x,y]=P2(a,R+4*Math.sin(k*1.7)),fa=1-cl((cut-s)/.35);if(fa<=0)continue;gl(x,y,5,BL,.6*fa);ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(fa);ctx.fillStyle='#fff';ctx.fillRect(x-.9,y-.9,1.8,1.8);ctx.restore();}
  if(held>0){for(let k=0;k<5;k++){const s=.25+k*.18,[x,y]=P2(tl+(head-tl)*s,R);gl(x,y,24*held,[220,240,255],.75*held);}}
  {const p=seg(t,ts+sw,ts+sw+.45);if(p>0&&p<1){const [hx,hy]=P2(head,R);impact(hx,hy,p,1,BL,BD,.4);}}
  if(q<1){const [hx,hy]=P2(head,R),tan=Math.atan2(Math.cos(head)*ky,-Math.sin(head)*fs);gl(hx,hy,26,BL,.9);gl(hx,hy,12,[230,245,255],1);spike(hx,hy,tan,56,3.4,BL,1,BD);spike(hx,hy,tan+Math.PI,22,2,BL,.8);spike(hx,hy,tan+Math.PI/2,9,1.1,BL,.8);spike(hx,hy,tan-Math.PI/2,9,1.1,BL,.8);}
  // hot sparks thrown off the stroke as it tears
  if(rel>0&&rel<.8)for(let k=0;k<18;k++){const s=hs(k+300),a=tl+(head-tl)*s,born=s/1.25;const u=(rel-born)/.4;if(u<=0||u>=1)continue;const [x,y]=P2(a,R),out=Math.atan2(Math.sin(a)*ky,Math.cos(a)*fs)+(hs(k+301)-.5)*.8,v=30+50*hs(k+302),d=v*eo(u);
   const hx=x+Math.cos(out)*d,hy=y+Math.sin(out)*d+30*u*u;streak(hx-Math.cos(out)*7*(1-u),hy-Math.sin(out)*7*(1-u),hx,hy,.9,k%3?[255,170,60]:[255,230,150],1-u);}}
 // cut lines through each target: drawn as the edge passes, held, then split apart
 this.tg.forEach((m,i)=>{const c=mid(m),a=Math.atan2((c.y-O.y)/ky,(c.x-O.x)*fs),tx=-Math.sin(a)*fs,ty=Math.cos(a)*ky,tn=Math.hypot(tx,ty),ux=tx/tn,uy=ty/tn,nx=-uy,ny=ux,L=32,an=Math.atan2(uy,ux);
  const dq=eo(seg(t,this.th[i],this.th[i]+.04)),sp=seg(t,tsp,tsp+.22);
  if(dq>0&&sp<1){if(sp<=0){spike(c.x-ux*L,c.y-uy*L,an,2*L*dq,2.2,BL,1,BD);}
   else{const off=2+8*eo(sp),sh=10*eo(sp),fa=1-sp*sp;for(const sg of[-1,1]){const ox=nx*off*sg+ux*sh*sg,oy=ny*off*sg+uy*sh*sg;spike(c.x+ox,c.y+oy,sg>0?an:an+Math.PI,L*(1-.4*sp),1.8*(1-.5*sp),BL,fa,BD);}}}
  if(t>=this.th[i]&&t<tsp)gl(c.x,c.y,10,[230,245,255],.8);
  impact(c.x,c.y,seg(t,tsp,tsp+.5),.75,BL,BD,i*1.3);
  sparksAt(c.x,c.y,7,900+i*13,seg(t,tsp,tsp+.26),60,BL,1.2,1);});}

/* ========== 메이지 운석: 날카로운 꼬리, 밀도 높은 착탄, 가는 충격 링 ========== */
const OR=[255,120,40],OD=[90,20,6],YE=[255,214,110];
function mageTop(t){const {C,R,S0,t0,tb,T}=this;
 {const q=seg(t,.05,t0+.1);if(q>0&&q<1){const a=bell(q);gl(T.x-16,T.y-36,12*a,OR,.8*a);star(T.x-16,T.y-36,t*2,18*a,1.4,OR,a);}}
 const q=seg(t,t0,tb);
 if(q>0&&q<1){const k=q*q,x=S0.x+(C.x-S0.x)*k,y=S0.y+(C.y-18-S0.y)*k,dx=C.x-S0.x,dy=C.y-18-S0.y,Ln=Math.hypot(dx,dy),ux=dx/Ln,uy=dy/Ln,nx=-uy,ny=ux,an=Math.atan2(uy,ux),sl=110+130*k;
  const tail=(hw,len,c0,c1,c2,mode)=>{ctx.save();ctx.globalCompositeOperation=mode;ctx.beginPath();ctx.arc(x,y,hw,an+Math.PI/2,an-Math.PI/2,true);
   for(let j=1;j<=20;j++){const s=j/20,w=hw*Math.pow(1-s,1.6);ctx.lineTo(x-ux*len*s-nx*w,y-uy*len*s-ny*w);}for(let j=19;j>=1;j--){const s=j/20,w=hw*Math.pow(1-s,1.6);ctx.lineTo(x-ux*len*s+nx*w,y-uy*len*s+ny*w);}ctx.closePath();
   const g=ctx.createLinearGradient(x+ux*hw,y+uy*hw,x-ux*len,y-uy*len);g.addColorStop(0,c0);g.addColorStop(.18,c1);g.addColorStop(1,c2);ctx.fillStyle=g;ctx.fill();ctx.restore();};
  tail(19,sl*1.05,rg(OD,.6),rg(OD,.35),rg(OD,0),'source-over');
  tail(15,sl,'rgba(255,150,50,1)','rgba(235,70,20,.9)','rgba(150,25,10,0)','source-over');
  tail(9,sl*.8,'rgba(255,230,150,1)','rgba(255,140,40,.9)','rgba(255,90,20,0)','lighter');tail(4,sl*.55,'rgba(255,255,240,1)','rgba(255,220,120,.95)','rgba(255,150,40,0)','lighter');
  // speed lines peeling off the head
  for(let j=0;j<6;j++){const ph=(t*3.2+hs(j+40))%1,side=(hs(j+41)-.5)*2,sx=x-ux*(20+sl*.8*ph)+nx*side*(10+12*ph),sy=y-uy*(20+sl*.8*ph)+ny*side*(10+12*ph);streak(sx,sy,sx-ux*26*(1-ph),sy-uy*26*(1-ph),.8,YE,(1-ph)*.8);}
  gl(x,y,22,OR,.8);
  // rock: dark body, hot leading rim, glowing cracks
  {const rr=9;ctx.save();ctx.translate(x,y);ctx.rotate(t*4);const g=ctx.createRadialGradient(Math.cos(an-t*4)*rr*.5,Math.sin(an-t*4)*rr*.5,0,0,0,rr*1.15);g.addColorStop(0,'#fff2c0');g.addColorStop(.35,'#ff9a30');g.addColorStop(.7,'#6a2412');g.addColorStop(1,'#2a120c');
   ctx.fillStyle=g;ctx.beginPath();for(let i=0;i<9;i++){const a=i*TAU/9,q=rr*(.82+.3*hs(i+90));ctx.lineTo(Math.cos(a)*q,Math.sin(a)*q);}ctx.closePath();ctx.fill();
   ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,190,90,.9)';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(-rr*.5,-rr*.2);ctx.lineTo(0,rr*.1);ctx.lineTo(rr*.4,-rr*.4);ctx.moveTo(0,rr*.1);ctx.lineTo(-rr*.1,rr*.6);ctx.stroke();ctx.restore();}
  spike(x+ux*6,y+uy*6,an,14,5,YE,.9);
  for(let j=0;j<7;j++){const ph=(t*2.6+hs(j+80))%1,s=.15+ph*.8,ex=x-ux*sl*s+nx*(hs(j+81)-.5)*26*ph,ey=y-uy*sl*s+ny*(hs(j+81)-.5)*26*ph;streak(ex,ey,ex-ux*5,ey-uy*5,1.1*(1-ph)+.3,j%2?YE:OR,1-ph);}}
 const b=t-tb;if(b>=0&&b<1.6){const c={x:C.x,y:C.y-12};
  const gy=C.y+2;
  // 1) contact: white pinpoint + a fast flat ring on the floor (2 frames)
  {const f=seg(b,0,.07);if(f<1){gl(c.x,c.y+6,22*(1-f)+6,[255,250,235],1-f);}}
  impact(c.x,c.y+4,seg(b,0,.55),1.7,YE,OD,.2,1);
  // 2) shock ring + dust ring rolling out along the floor
  
  {const k=seg(b,.04,.9);if(k>0&&k<1){const r=14+R*.95*eo(k);for(let i=0;i<14;i++){const a=i*TAU/14+hs(i+430)*.3,x=C.x+Math.cos(a)*r,y=gy+Math.sin(a)*r*.38;P.smoke(x,y-4,7+9*k,.32*(1-k)*(Math.sin(a)>-.2?1:.6),'#b89a80');}}}
  // 3) fireball: billowing lobes, hot white-yellow core cooling to orange, red, then into smoke
  const FS=Math.max(1,Math.min(1.9,R/62));const lobes=[];for(let i=0;i<22;i++){const a=-Math.PI*(.02+.96*hs(i+610)),d=(4+26*hs(i+611))*FS,r0=(13+12*hs(i+612))*FS,del=.015*i*hs(i+613);lobes.push({a,d,r0,del,i});}
  lobes.sort((p,q)=>q.r0-p.r0);
  {const u=b,heat=seg(u,.02,.55);if(heat<1){const gr=eo(u/.14),rx=(26+16*gr)*gr*FS,ry=rx*.8,cy=c.y-2-18*eo(u/.8),a=1-heat*heat;const g=ctx.createRadialGradient(c.x,cy,0,c.x,cy,rx);g.addColorStop(0,`rgba(255,240,170,${a})`);g.addColorStop(.5,`rgba(255,140,40,${a*.9})`);g.addColorStop(.85,`rgba(190,50,15,${a*.55})`);g.addColorStop(1,'rgba(120,25,15,0)');ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.ellipse(c.x,cy,rx,ry,0,0,TAU);ctx.fill();ctx.restore();}}
  for(const L of lobes){const u=b-L.del;if(u<=0)continue;const grow=eo(u/.16),rise=46*FS*eo(u/.9)*(.6+.4*hs(L.i+620)),heat=seg(u,.04,.5),sm=seg(u,.3,1.3);if(sm>=1)continue;
   const x=c.x+Math.cos(L.a)*L.d*grow*1.4,y=c.y+4+Math.sin(L.a)*L.d*grow-rise,r=L.r0*(.45+.55*grow)*(1+.5*sm);
   if(heat<1){const g=ctx.createRadialGradient(x-r*.25,y-r*.3,0,x,y,r);const a=1-heat*heat;
    g.addColorStop(0,`rgba(255,255,${235-150*heat|0},${a})`);g.addColorStop(.3,`rgba(255,${235-95*heat|0},${120-80*heat|0},${a})`);g.addColorStop(.62,`rgba(255,${140-80*heat|0},${40-20*heat|0},${a*.95})`);g.addColorStop(.85,`rgba(${200-70*heat|0},${50-20*heat|0},15,${a*.7})`);g.addColorStop(1,`rgba(${120-40*heat|0},25,15,0)`);
    ctx.save();ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();}
   if(sm>0){const a=.55*bell(Math.min(1,sm*1.6))*(1-sm);ctx.save();const g=ctx.createRadialGradient(x-r*.3,y-r*.35,0,x,y,r);g.addColorStop(0,`rgba(205,196,186,${a})`);g.addColorStop(.6,`rgba(150,138,128,${a*.85})`);g.addColorStop(1,`rgba(110,100,95,0)`);ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();}}
  // additive heat only in the very centre, kept small
  {const k=seg(b,0,.3);if(k<1){gl(c.x,c.y,44*FS*(1-k)+10,[255,170,70],.85*(1-k));gl(c.x,c.y,16*(1-k)+3,[255,250,230],1-k);}}
  // flame tongues licking outward along the floor and up
  {const k=seg(b,0,.45);if(k>0&&k<1){for(let i=0;i<14;i++){const a=-Math.PI*(hs(i+880)*1.2-.1),L=(40+60*hs(i+881))*FS*eo(k)*(1-.3*k),w=(5+5*hs(i+882))*FS*(1-k);const ex=c.x+Math.cos(a)*L,ey=c.y+4+Math.sin(a)*L*.75;
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';const g=ctx.createLinearGradient(c.x,c.y,ex,ey);g.addColorStop(0,rg(YE,.9*(1-k)));g.addColorStop(.5,rg(OR,.75*(1-k)));g.addColorStop(1,rg(OR,0));ctx.strokeStyle=g;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(c.x,c.y+4);ctx.quadraticCurveTo((c.x+ex)/2+Math.sin(a)*8,(c.y+ey)/2-6,ex,ey);ctx.stroke();ctx.restore();}}}
  // floor shockwave: bright thin ring, sweeping out past the radius
  
  // 4) rocks and burning brands thrown in arcs, landing on the floor
  for(let i=0;i<16;i++){const ang=-Math.PI*(.1+.8*hs(i+700)),v=(120+170*hs(i+701))*FS,vx=Math.cos(ang)*v,vy=Math.sin(ang)*v*.9,u=b-.02;if(u<=0)continue;const g=520,tl=(-vy+Math.sqrt(vy*vy+2*g*(gy-c.y)))/g,tt=Math.min(u,tl);
   const x=c.x+vx*tt,y=c.y+vy*tt+.5*g*tt*tt,landed=u>tl,fa=landed?1-seg(u-tl,0,.35):1;if(fa<=0)continue;const brand=false,s=2+2.2*hs(i+702);
   if(brand){const pvx=vx,pvy=vy+g*tt,pl=Math.hypot(pvx,pvy)||1;if(!landed)streak(x-pvx/pl*10,y-pvy/pl*10,x,y,1.4,[255,140,40],fa);gl(x,y,6,[255,150,50],.8*fa);}
   ctx.save();ctx.globalAlpha=cl(fa);ctx.translate(x,y);ctx.rotate(u*12*(hs(i+703)-.5));ctx.fillStyle=brand?'#ffcf70':'#3a2418';ctx.beginPath();ctx.moveTo(-s,-s*.6);ctx.lineTo(s*.2,-s);ctx.lineTo(s,s*.1);ctx.lineTo(-s*.1,s*.8);ctx.closePath();ctx.fill();
   if(!brand){ctx.fillStyle='rgba(255,140,50,.85)';ctx.fillRect(-s*.2,-s*.6,s*.7,s*.5);}ctx.restore();}
  }}

/* ========== 장판술사 에너지 구슬: 작은 고밀도 구슬 + 궤도 링 + 들쭉날쭉한 번개 + 룬 장판 ========== */
const CY=[95,205,255],CD=[8,50,100];
function zoneGround(t){const {o,R}=this,lf=this.life(t);if(lf<=0)return;const s=this.last(t),dt=s<0?9:t-s,pulse=dt<.2?1-dt/.2:0,u=t-this.t0;
 ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,.62);ctx.globalAlpha=lf;const zg=ctx.createRadialGradient(0,0,R*.2,0,0,R);zg.addColorStop(0,`rgba(140,220,255,${.05+.08*pulse})`);zg.addColorStop(.8,`rgba(90,190,255,${.1+.08*pulse})`);zg.addColorStop(1,'rgba(80,180,255,0)');ctx.fillStyle=zg;ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();ctx.restore();
 const grow=eo(u/.3);ringE(o.x,o.y,R*.98*grow,.62,1.1,CY,.85*lf,CD);
 // rune ring: dashed arcs turning slowly, plus tick marks
 ctx.save();ctx.translate(o.x,o.y);ctx.scale(1,.62);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(.75*lf);ctx.strokeStyle=rg(CY,1);ctx.lineWidth=1.4/.62;
 for(let i=0;i<6;i++){const a=t*.6+i*TAU/6;ctx.beginPath();ctx.arc(0,0,R*.8*grow,a,a+.55);ctx.stroke();}
 ctx.lineWidth=1/.62;ctx.globalAlpha=cl(.5*lf);for(let i=0;i<24;i++){const a=-t*.4+i*TAU/24,r0=R*.86*grow,r1=r0+(i%3?3:6);ctx.beginPath();ctx.moveTo(Math.cos(a)*r0,Math.sin(a)*r0);ctx.lineTo(Math.cos(a)*r1,Math.sin(a)*r1);ctx.stroke();}ctx.restore();
 ctx.save();ctx.globalAlpha=.2*lf;ctx.fillStyle='rgb(20,30,45)';ctx.beginPath();ctx.ellipse(o.x,o.y,12,5,0,0,TAU);ctx.fill();ctx.restore();
 if(dt<.24){const k=dt/.24;ringE(o.x,o.y,10+(R*.9-10)*eo(k),.62,1.1*(1-k)+.2,CY,.9*(1-k)*lf);}}
function zoneTop(t){const {o}=this,lf=this.life(t);if(lf<=0)return;const u=t-this.t0,s=this.last(t),dt=s<0?9:t-s,k=Math.round((s-this.t0)/this.TK),oy=o.y-112+Math.sin(t*4.3)*3+Math.sin(t*7.1)*1.2,ox=o.x+Math.sin(t*3.1)*2,form=eo(u/.2),kick=dt<.1?1-dt/.1:0;
 // forming: sparks streak in and the core ignites
 if(u<.24){const q=u/.24;for(let i=0;i<10;i++){const a=i*TAU/10+hs(i+40),r=8+44*(1-eo(q)),x=ox+Math.cos(a)*r,y=oy+Math.sin(a)*r;streak(x+Math.cos(a)*10,y+Math.sin(a)*10,x,y,.8,CY,bell(q)*lf);}}
 // strike: thick forked bolt to the ground, thinner forks to every enemy in the field
 if(dt<.16){const a=1-dt/.16,gx=o.x+(hs(k+1)-.5)*8;
  {const g=ctx.createLinearGradient(ox,oy,gx,o.y);g.addColorStop(0,rg(CY,0));g.addColorStop(.5,rg(CY,.35*a*lf));g.addColorStop(1,rg(CY,.55*a*lf));ctx.save();ctx.globalCompositeOperation='lighter';ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(ox-6,oy);ctx.lineTo(ox+6,oy);ctx.lineTo(gx+18*a,o.y-2);ctx.lineTo(gx-18*a,o.y-2);ctx.closePath();ctx.fill();ctx.restore();}
  bolt(ox,oy+6,gx,o.y-2,k*13+1,18,CY,a*lf,5.5);bolt(ox,oy+6,gx+(hs(k+2)-.5)*40,o.y-2,k*13+5,24,CY,.6*a*lf,2);bolt(ox,oy+6,gx+(hs(k+3)-.5)*40,o.y-2,k*13+9,24,CY,.45*a*lf,1.4);
  // contact knot: tiny crackling zigzags round the strike point
  for(let i=0;i<5;i++){const an=hs(k*5+i)*TAU,L=8+12*hs(k*7+i);bolt(gx,o.y-2,gx+Math.cos(an)*L,o.y-2+Math.sin(an)*L*.45,k*19+i,4,CY,a*lf,1);}
  this.vic.forEach((m,i)=>{if(m===this.tg)return;const c=mid(m);bolt(ox,oy+8,c.x,c.y-4,k*17+i*5,12,CY,.8*a*lf,1.6);star(c.x,c.y,hs(k+i)*3,14*a,1.2,CY,a*lf,CD);});
  }
 {const p=dt/.4;if(p<1&&s>=0)impact(o.x,o.y-4,p,1,CY,CD,k*.37);}
 // plasma ball: white-hot heart, cyan body, arcs spitting off its skin (redrawn every few frames)
 const r=(15+1.6*Math.sin(t*23))*form*(1+.3*kick);
 // dark backing so the ball reads on bright tiles/sprites
 ctx.save();ctx.globalAlpha=.5*lf;{const g=ctx.createRadialGradient(ox,oy,r*.5,ox,oy,r*2.4);g.addColorStop(0,rg(CD,.9));g.addColorStop(1,rg(CD,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(ox,oy,r*2.4,0,TAU);ctx.fill();}ctx.restore();
 rays(ox,oy,t*.9,14,r*4.4*(1+.3*kick),2.6,CY,(.45+.45*kick)*lf);rays(ox,oy,-t*1.4+.2,8,r*2.6,1.4,[230,250,255],(.35+.5*kick)*lf);
 gl(ox,oy,r*3.4,CY,(.55+.3*kick)*lf);gl(ox,oy,r*1.7,[200,240,255],.85*lf);
 // spinning plasma shells
 for(let j=0;j<3;j++){const rot=t*(2.2+j*1.3)*(j%2?-1:1)+j,tilt=.35+.2*j;ctx.save();ctx.translate(ox,oy);ctx.rotate(rot);ctx.scale(1,tilt);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl((.55+.3*kick)*lf);ctx.strokeStyle=rg(CY,1);ctx.lineWidth=1.4/tilt*.7;ctx.beginPath();ctx.arc(0,0,r*(1.55+.15*j),0,TAU*.7);ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=.6;ctx.beginPath();ctx.arc(0,0,r*(1.55+.15*j),TAU*.5,TAU*.68);ctx.stroke();ctx.restore();}
 ctx.save();ctx.globalAlpha=lf;const g=ctx.createRadialGradient(ox,oy,0,ox,oy,r);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.55,'rgba(215,248,255,1)');g.addColorStop(1,'rgba(90,200,255,.0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(ox,oy,r*1.25,0,TAU);ctx.fill();ctx.restore();
 const fr=Math.floor(t*20),n=4+(kick>0?4:0);
 for(let j=0;j<n;j++){const sd=fr*11+j,a0=hs(sd)*TAU,len=r*(1.5+1.2*hs(sd+3))*(j<1?1.4:1),a1=a0+(hs(sd+5)-.5)*1.1;
  bolt(ox+Math.cos(a0)*r*.7,oy+Math.sin(a0)*r*.7,ox+Math.cos(a1)*len,oy+Math.sin(a1)*len,sd,3+len*.12,CY,(.6+.4*hs(sd+7))*lf,1.1);}
 // motes drifting off the ball
 for(let i=0;i<8;i++){const ph=(t*1.3+hs(i+60))%1,an=hs(i+61)*TAU+t*.8,d=r+4+22*ph,x=ox+Math.cos(an)*d,y=oy+Math.sin(an)*d*.8+8*ph;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl((1-ph)*lf);ctx.fillStyle=i%2?'#fff':rg(CY,1);ctx.fillRect(x-.8,y-.8,1.6,1.6);ctx.restore();}}

/* ========== 검사 가을비(패시브): 짧고 빠른 초승달 베기, 끝이 반짝, 불꽃이 튀고 점선 자국이 남는다 ========== */
/* runtime.js draws each 가을비 cut with UserSkillFX.draw(ctx,0,time,...) in a frame whose x axis runs along the
   cut from -L/2 to +L/2. Only style 0 (가을비) is replaced; every other UserSkillFX style is untouched. */
function duskCut(c,t,origin,targets){const end=targets.at(-1)||{x:origin.x+450,y:origin.y};const x0=origin.x+10,y0=origin.y-34,x1=end.x+38,y1=end.y-34,L=Math.hypot(x1-x0,y1-y0)||1;
 c.save();c.translate(x0,y0);c.rotate(Math.atan2(y1-y0,x1-x0));c.lineCap='butt';
 const P0=s=>[L*(s*1.12-.06),0];
 if(t<.27){const a=cl(t/.22);gl(0,0,6+10*a,BL,.8*a);spike(0,0,0,10+18*a,1.4,BL,a,BD);spike(0,0,Math.PI,6+8*a,1.2,BL,a,BD);spike(0,0,Math.PI/2,4+8*a,1,BL,a);spike(0,0,-Math.PI/2,4+8*a,1,BL,a);c.restore();return;}
 // straight razor slash: appears almost instantly as a long pointed needle, then thins to a hairline and is gone
 const u=t-.27,k=eo(u/.06),thin=1-seg(u,.05,.3),fade=1-seg(u,.18,.38),tail=.9*seg(u,.14,.36)*k,N=40;
 if(fade>0&&k>tail){const up=[],dn=[];for(let i=0;i<=N;i++){const q=i/N,sv=tail+(k-tail)*q,W=(1.2+9*thin)*Math.pow(Math.sin(Math.PI*Math.pow(q,1.25)),.75),[px]=P0(sv);up.push([px,-W*.5]);dn.push([px,W*.5]);}
  const [tx]=P0(tail),[hx2]=P0(k);const poly=(A,B,sc)=>{c.beginPath();c.moveTo(A[0][0],A[0][1]*sc);for(const p of A)c.lineTo(p[0],p[1]*sc);for(let i=B.length-1;i>=0;i--)c.lineTo(B[i][0],B[i][1]*sc);c.closePath();};
  const lg=(c0,c1,c2)=>{const g=c.createLinearGradient(tx,0,hx2,0);g.addColorStop(0,c0);g.addColorStop(.75,c1);g.addColorStop(1,c2);return g;};
  c.globalAlpha=1;c.globalCompositeOperation='source-over';poly(up,dn,1.9);c.fillStyle=lg(rg(BD,0),rg(BD,.55*fade),rg(BD,.3*fade));c.fill();
  c.globalCompositeOperation='lighter';poly(up,dn,1.25);c.fillStyle=lg(rg(BL,.15*fade),rg(BL,fade),rg(BL,.8*fade));c.fill();
  poly(up,dn,.45);c.fillStyle=lg(`rgba(255,255,255,${.3*fade})`,`rgba(255,255,255,${fade})`,`rgba(255,255,255,${.9*fade})`);c.fill();
  // hairline that overshoots both ends
  {const [ex0]=P0(Math.max(0,tail-.05)),[ex1]=P0(Math.min(1.04,k+.04));c.strokeStyle=lg('rgba(255,255,255,0)',`rgba(255,255,255,${.9*fade})`,'rgba(255,255,255,0)');c.lineWidth=.8;c.beginPath();c.moveTo(ex0,0);c.lineTo(ex1,0);c.stroke();}
  // parallel speed lines, short and sharp
  for(let j=0;j<8;j++){const sd=hs(j+360),oy=(j%2?1:-1)*(5+12*hs(j+361)),s0=tail+(k-tail)*(.15+.5*sd),s1=Math.min(k,s0+.2+.25*hs(j+362)),[ax]=P0(s0),[bx]=P0(s1);spike(bx,oy,Math.PI,(bx-ax),.9*fade,BL,.75*fade*thin);}
  // flash at the moment it appears
  if(u<.08){const q=1-u/.08,[mx]=P0(.55*k);gl(mx,0,40*q,BL,.6*q);spike(mx,0,Math.PI/2,26*q,2,BL,q,BD);spike(mx,0,-Math.PI/2,26*q,2,BL,q,BD);}}
 // tip glint while it travels, star burst when it lands
 const [hx,hy]=P0(k);if(u<.12){gl(hx,hy,18,BL,.9);spike(hx,hy,0,40,3,BL,1,BD);spike(hx,hy,Math.PI/2,7,1,BL,.8);spike(hx,hy,-Math.PI/2,7,1,BL,.8);}
 impact(hx,hy,seg(u,.08,.5),.75,BL,BD,.7);
 // dotted trace that lingers and fades
 {const f=seg(u,.12,.6);if(f>0&&f<1)for(let i=0;i<14;i++){const s=i/13,[x,y]=P0(s*k);const a=(1-f)*(s>f?1:0);if(a<=0)continue;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=cl(a);c.fillStyle='#fff';c.fillRect(x-.9,y-.9,1.8,1.8);c.restore();}}
 // a flick of hot sparks off the tip
 {const f=seg(u,.07,.4);if(f>0&&f<1)for(let i=0;i<6;i++){const an=-.6+1.2*hs(i+t*0+880),v=40+50*hs(i+881),d=v*eo(f),x=hx+Math.cos(an)*d,y=hy+Math.sin(an)*d+25*f*f;streak(x-Math.cos(an)*6*(1-f),y-Math.sin(an)*6*(1-f),x,y,.8,i%2?[255,200,110]:BL,1-f);}}
 c.restore();}
let duskOrig=null;
function duskOn(){const U=window.UserSkillFX;if(!U||duskOrig)return;duskOrig=U.draw;U.draw=function(c,id,t,origin,targets,options){if(id===0&&!(options&&Object.keys(options).length)&&t>=0&&t<=2.2&&c===ctx){duskCut(c,t,origin,targets);return;}return duskOrig.apply(this,arguments);};}
function duskOff(){if(duskOrig){window.UserSkillFX.draw=duskOrig;duskOrig=null;}}

/* 메이지 바닥: 얇은 경고 원 + 검게 탄 자국 + 식어 가는 빛나는 균열 */
function mageGround(t){const {C,R,t0,tb}=this;
 const wq=seg(t,t0,tb);if(wq>0&&t<tb+.05){ringE(C.x,C.y,R*(.25+.75*eo(wq)),.5,1.2,OR,.5+.4*wq,OD);ctx.save();ctx.translate(C.x,C.y);ctx.scale(1,.5);ctx.globalCompositeOperation='lighter';ctx.globalAlpha=cl(.6*wq);ctx.strokeStyle=rg(OR,1);ctx.lineWidth=2;for(let i=0;i<4;i++){const a=t*1.5+i*TAU/4;ctx.beginPath();ctx.arc(0,0,R*.98,a,a+.9);ctx.stroke();}ctx.restore();}
 if(t>=tb){const b2=t-tb,fa=1-seg(b2,.9,1.7),hot=1-seg(b2,.05,1.1);ctx.save();ctx.translate(C.x,C.y);ctx.scale(1,.46);
  ctx.globalAlpha=cl(.7*fa*seg(b2,0,.08));const g=ctx.createRadialGradient(0,0,0,0,0,62);g.addColorStop(0,'rgba(24,14,10,.95)');g.addColorStop(.6,'rgba(40,22,12,.5)');g.addColorStop(1,'rgba(40,22,12,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,62,0,TAU);ctx.fill();
  if(hot>0){ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.lineJoin='round';for(let i=0;i<11;i++){const a=i*TAU/11+hs(i+640)*.4,r1=34+24*hs(i+642);const pts=[[Math.cos(a)*8,Math.sin(a)*8]];for(let j=1;j<=4;j++){const rr=8+(r1-8)*j/4,aa=a+(hs(i*5+j+650)-.5)*.35;pts.push([Math.cos(aa)*rr,Math.sin(aa)*rr]);}
    for(const [lw,col,al] of [[4,'rgba(255,90,20,1)',.35],[1.6,'rgba(255,190,90,1)',.9],[.6,'rgba(255,250,220,1)',1]]){ctx.globalAlpha=cl(hot*al*(i%2?1:.8));ctx.strokeStyle=col;ctx.lineWidth=lw/.46*.6;ctx.beginPath();pts.forEach((p,n)=>n?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.stroke();}}
   ctx.globalAlpha=cl(hot);const h=ctx.createRadialGradient(0,0,0,0,0,16);h.addColorStop(0,'rgba(255,220,140,.9)');h.addColorStop(1,'rgba(255,90,20,0)');ctx.fillStyle=h;ctx.beginPath();ctx.arc(0,0,16,0,TAU);ctx.fill();}
  ctx.restore();}}

function on(){keep('warrior','top');keep('mage_meteor','top');keep('zone_energy_orb','top');keep('zone_energy_orb','ground');keep('mage_meteor','ground');S.mage_meteor.ground=mageGround;duskOn();
 S.warrior.top=warriorTop;S.mage_meteor.top=mageTop;S.zone_energy_orb.top=zoneTop;S.zone_energy_orb.ground=zoneGround;}
function off(){duskOff();for(const k in ORIG)for(const f in ORIG[k])S[k][f]=ORIG[k][f];}
on();window.WDHeroRedraw={on,off,version:'20261208-draft11'};
})();
