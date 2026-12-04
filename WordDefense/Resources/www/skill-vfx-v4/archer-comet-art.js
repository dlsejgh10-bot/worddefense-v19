/* Extracted drawing functions from the user-provided comet reference.
 * Original SHA256 AD1E8A83206ED3C291DEB8989CCB5EA453BDBC4B413F224DFA95396A423E89DC.
 * Changes: local cosmetic RNG, variable charge duration, B impact circle removed.
 * The demo's damage text, knockback, screen shake and hitstop are not imported. */
(() => {
'use strict';
const TAU=Math.PI*2,OL='#2b1c16';let WH=[255,255,255],GOLD=[255,214,110],CYAN=[110,210,255],SZ=1,seed=7291,blendMode='lighter';
function vrand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const rnd=(a,b)=>a+vrand()*(b-a),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),eo=p=>1-Math.pow(1-p,3),bn=s=>eo(s)*(1+Math.sin(s*Math.PI)*.3);
const rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
const SPR={};
function spr(c,soft){const k=c+'|'+soft,s=SPR[k];if(s)return s;const cc=document.createElement('canvas');cc.width=cc.height=128;const g=cc.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);
if(soft){q.addColorStop(0,rg(c,.85));q.addColorStop(.55,rg(c,.4));q.addColorStop(1,rg(c,0))}else{q.addColorStop(0,rg(WH,1));q.addColorStop(.18,rg(c,.85));q.addColorStop(.5,rg(c,.22));q.addColorStop(1,rg(c,0))}
g.fillStyle=q;g.fillRect(0,0,128,128);return SPR[k]=cc}
function gl(c,x,y,r,col,a){if(r<=0||a<=0)return;c.save();c.globalAlpha=clamp(a);c.globalCompositeOperation=blendMode;c.drawImage(spr(col,0),x-r,y-r,r*2,r*2);c.restore()}
function starPts(x,y,R,r,n,rot=0){const p=[];for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,q=i%2?r:R;p.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}return p}
function poly(c,p,f,lw){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.lineJoin='round';if(lw){c.lineWidth=lw*2;c.strokeStyle=OL;c.stroke()}c.fillStyle=f;c.fill()}
function circO(c,x,y,r,f,lw=3){c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.lineWidth=lw*2;c.strokeStyle=OL;c.stroke();c.fillStyle=f;c.fill()}
function ribH(c,B,u0,u1,wm,pw){const L=[],R=[],N=24;for(let i=0;i<=N;i++){const u=u0+(u1-u0)*i/N,[px,py]=B(u),[qx,qy]=B(Math.min(1,u+.01)),d=Math.hypot(qx-px,qy-py)||1,tx=-(qy-py)/d,ty=(qx-px)/d,w=wm*SZ*Math.pow(i/N,pw);L.push([px+tx*w,py+ty*w]);R.push([px-tx*w,py-ty*w])}c.beginPath();L.concat(R.reverse()).forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()}
function sparkle(c,x,y,r,a,col){c.save();c.globalCompositeOperation=blendMode;c.globalAlpha=clamp(a);gl(c,x,y,r*1.3,col,.8);c.strokeStyle=rg(WH,.95);c.lineWidth=1.3;c.lineCap='round';c.beginPath();c.moveTo(x-r,y);c.lineTo(x+r,y);c.moveTo(x,y-r);c.lineTo(x,y+r);c.stroke();c.restore()}
function thinStar(c,x,y,R,a,rot,col){c.save();c.globalCompositeOperation=blendMode;c.globalAlpha=clamp(a);for(let i=0;i<8;i++){const an=rot+i*Math.PI/4,L=R*(i%2?.55:1);c.beginPath();c.moveTo(x+Math.cos(an-.09)*3,y+Math.sin(an-.09)*3);c.lineTo(x+Math.cos(an)*L,y+Math.sin(an)*L);c.lineTo(x+Math.cos(an+.09)*3,y+Math.sin(an+.09)*3);c.closePath();c.fillStyle=rg(col,1);c.fill()}c.restore()}
/* ---------- 별똥별 공통 비행 ---------- */
function comet(sc,B,V,sz=1,T=.2){const c=sc.c,tl=.38;sc.add(T+.28,'n',(p,t)=>{const u=Math.min(1,Math.pow(clamp(t/T),1.5)),u0=t<T?Math.max(0,u-tl):(1-tl)+tl*clamp((t-T)/.28);if(u0>=.995)return;SZ=sz*(sc.projectileThin||1);V.tail(c,B,u0,u,t);SZ=1;if(t<T){const[hx,hy]=B(u),[qx,qy]=B(Math.min(1,u+.01));const an=Math.atan2(qy-hy,qx-hx);c.save();c.translate(hx,hy);c.rotate(an);c.scale(sz*1.4,sz*.88*(sc.projectileThin||1));c.rotate(-an);c.translate(-hx,-hy);V.head(c,hx,hy,an,t);c.restore()}},0,(dt,t)=>{if(t<T&&dt>0){const u=Math.min(1,Math.pow(clamp(t/T),1.5)),h=B(u);V.emit(sc,h[0],h[1])}})}
const VV={A:{
launch(sc,x,y){const c=sc.c;sc.add(.14,'n',p=>{gl(c,x,y,22*(1-p*.4),GOLD,1-p);gl(c,x,y,9,WH,1-p*1.3)});for(let i=0;i<4;i++)sc.pt({k:'sp',x,y,vx:rnd(-60,160),vy:rnd(-80,80),l:rnd(.1,.2),s:1.4,col:GOLD,d:2})},
tail(c,B,u0,u1){c.save();c.globalCompositeOperation=blendMode;ribH(c,B,u0,u1,9,1.3);c.fillStyle=rg(GOLD,.22);c.fill();ribH(c,B,u0,u1,5,1.3);c.fillStyle=rg(GOLD,.75);c.fill();ribH(c,B,u0,u1,1.8,1.3);c.fillStyle='#fff';c.fill();c.restore()},
head(c,x,y,a,t){gl(c,x,y,17,GOLD,1);c.save();c.translate(x,y);c.rotate(t*8);c.globalCompositeOperation=blendMode;c.fillStyle=rg(WH,.95);c.beginPath();starPts(0,0,8,2.6,4,0).forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.fill();c.restore()},
emit(sc,x,y){if(vrand()<.55)sc.pt({k:'sk',x,y,vx:rnd(-20,20),vy:rnd(10,50),l:rnd(.3,.6),s:rnd(2,3.5),col:GOLD,g:80,d:1})},
hit(sc,x,y,big,ang){const c=sc.c,k=big===2?2.4:big?1.7:1;sc.add(.34,'n',p=>{gl(c,x,y,58*k*(1-p*.4),GOLD,1-p);gl(c,x,y,24*k,WH,1-p*1.4);thinStar(c,x,y,38*k*bn(clamp(p/.35)),1-clamp((p-.4)/.6),p*.5,WH);c.save();c.globalCompositeOperation=blendMode;c.strokeStyle=rg(GOLD,.8*(1-p));c.lineWidth=1.4;c.beginPath();c.arc(x,y,8+eo(p)*28*k,0,TAU);c.stroke();c.restore()});
for(let i=0;i<14*k;i++){const an=ang+Math.PI+rnd(-1.3,1.3),s=rnd(120,420)*(big?1.2:1);sc.pt({k:'sp',x,y,vx:Math.cos(an)*s,vy:Math.sin(an)*s,l:rnd(.2,.45),s:1.7,col:GOLD,d:2.4})}
for(let i=0;i<6*k;i++)sc.pt({k:'sk',x:x+rnd(-8,8),y:y+rnd(-8,8),vx:rnd(-90,90),vy:-rnd(30,140),l:rnd(.4,.8),s:rnd(2.5,4.5),col:GOLD,g:260,d:1})}},
B:{
launch(sc,x,y){const c=sc.c;sc.add(.12,'n',p=>{gl(c,x,y,18*(1-p*.4),CYAN,1-p);gl(c,x,y,7,WH,1-p*1.3)});for(let i=0;i<3;i++)sc.pt({k:'sp',x,y,vx:rnd(-40,180),vy:rnd(-60,60),l:rnd(.1,.18),s:1.2,col:CYAN,d:2})},
tail(c,B,u0,u1){c.save();c.globalCompositeOperation=blendMode;ribH(c,B,u0,u1,4.5,1.6);c.fillStyle=rg(CYAN,.3);c.fill();ribH(c,B,u0,u1,2.2,1.6);c.fillStyle=rg(CYAN,.85);c.fill();ribH(c,B,u0,u1,.9,1.6);c.fillStyle='#fff';c.fill();c.restore()},
head(c,x,y,a,t){gl(c,x,y,11,CYAN,1);c.save();c.translate(x,y);c.rotate(a);c.globalCompositeOperation=blendMode;c.fillStyle=rg(WH,.95);c.beginPath();c.moveTo(7,0);c.lineTo(0,-1.8);c.lineTo(-5,0);c.lineTo(0,1.8);c.closePath();c.fill();c.restore()},
emit(sc,x,y){if(vrand()<.4)sc.pt({k:'gl',x,y,l:rnd(.15,.3),s:rnd(2,3.5),col:CYAN,d:0})},
hit(sc,x,y,big,ang){const c=sc.c,k=big===2?2.4:big?1.7:1;sc.add(.3,'n',p=>{gl(c,x,y,46*k*(1-p*.5),CYAN,1-p);gl(c,x,y,17*k,WH,1-p*1.4);c.save();c.globalCompositeOperation=blendMode;c.lineCap='round';for(const an of[ang+.65,ang-.65]){const L=36*k*eo(clamp(p/.3));c.strokeStyle=rg(WH,1-p);c.lineWidth=1.8*(1-p)+.5;c.beginPath();c.moveTo(x-Math.cos(an)*L,y-Math.sin(an)*L);c.lineTo(x+Math.cos(an)*L,y+Math.sin(an)*L);c.stroke();c.strokeStyle=rg(CYAN,.5*(1-p));c.lineWidth=5*(1-p)+1;c.stroke()}c.restore()});
for(let i=0;i<12*k;i++){const an=ang+Math.PI+rnd(-1.2,1.2),s=rnd(160,460);sc.pt({k:'sp',x,y,vx:Math.cos(an)*s,vy:Math.sin(an)*s,l:rnd(.15,.32),s:1.4,col:CYAN,d:2.6})}}},
};
function charge(sc,x,y,key,duration=.26){const c=sc.c;sc.add(duration,'n',p=>{const k=eo(p);
if(key==='A'){gl(c,x,y,10+24*k,GOLD,.5+.5*k);gl(c,x,y,5+9*k,WH,k);sparkle(c,x,y,6+10*k,k,GOLD)}
else if(key==='B'){gl(c,x,y,8+20*k,CYAN,.5+.5*k);c.save();c.globalCompositeOperation=blendMode;c.strokeStyle=rg(WH,k);c.lineWidth=1.4;c.lineCap='round';c.beginPath();c.moveTo(x-6-18*k,y);c.lineTo(x+6+18*k,y);c.stroke();c.restore();gl(c,x,y,5+7*k,WH,k)}
else{const q=p<.9?eo(p/.9):1;poly(c,starPts(x,y,6+16*q,3+6*q,5,p*6),'#ffe14d',3);poly(c,starPts(x,y,3+8*q,1.5+3*q,5,p*6),'#fff7c8',0)}});
for(let i=0;i<12;i++)sc.later(i*18*duration/.26,()=>{const an=rnd(0,TAU),r=rnd(30,50);sc.pt({k:key==='C'?'st':'sk',x:x+Math.cos(an)*r,y:y+Math.sin(an)*r,vx:-Math.cos(an)*r/.14,vy:-Math.sin(an)*r/.14,l:.14,s:key==='C'?4:3,col:key==='B'?CYAN:GOLD,cs:'#ffe14d',d:0,rot:rnd(0,6)})})}
function drawPart(c,p){const r=clamp(p.l/p.m);c.save();c.globalAlpha=r<.3?r/.3:1;
if(p.k==='sp'){c.globalCompositeOperation=blendMode;c.lineCap='round';c.strokeStyle=rg(p.col,.55);c.lineWidth=p.s*1.9+1;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x-p.vx*.05,p.y-p.vy*.05);c.stroke();c.strokeStyle=rg(WH,.95);c.lineWidth=p.s*.6+.5;c.stroke()}
else if(p.k==='gl')gl(c,p.x,p.y,p.s*2,p.col,.9);
else if(p.k==='sk')sparkle(c,p.x,p.y,p.s*(.5+r*.5),r,p.col);
else if(p.k==='pf'){c.globalAlpha=1;circO(c,p.x,p.y,p.s,p.cs,2.5)}
else if(p.k==='st'){c.globalAlpha=1;poly(c,starPts(p.x,p.y,p.s,p.s*.4,4,p.rot),p.cs,2)}
else if(p.k==='tx'){c.font='900 '+p.s+'px '+p.ff;c.textAlign='center';c.lineJoin='round';c.lineWidth=4.5;c.strokeStyle=p.ol;c.strokeText(p.tx,p.x,p.y);c.fillStyle=p.tc;c.fillText(p.tx,p.x,p.y)}
c.restore()}

const palettes=[[110,210,255],[255,130,70],[85,165,255],[150,235,255],[255,218,75],[125,225,185],[210,165,110],[170,220,85],[255,228,140],[185,130,245]];
function make(kind,source,element=0){const sc={kind,source,element,c:ctx,fx:[],ps:[],q:[],age:0,speed:kind==='B'?1.44:1,projectileThin:kind==='B'?.9:1};
 sc.pt=o=>{o=Object.assign({vx:0,vy:0,l:.5,s:3,col:WH,k:'sp',g:0,d:0,gr:0,rot:0,vr:0,a:1,cs:'#fff'},o);o.m=o.l;if(sc.ps.length<160)sc.ps.push(o);};
 sc.add=(life,layer,draw,delay=0,upd=null)=>{const f={t:-delay,life,layer,draw,upd};sc.fx.push(f);return f;};
 sc.later=(ms,fn)=>sc.q.push({t:ms/1000,fn});return sc;}
const cores=[[255,255,255],[255,155,65],[130,195,255],[180,240,255],[255,240,115],[160,239,208],[223,186,142],[183,238,104],[255,240,183],[207,156,255]];
function palette(sc){blendMode=sc.element>0?'source-over':'lighter';CYAN=palettes[sc.element|0]||palettes[0];GOLD=sc.element>0?CYAN:[255,214,110];WH=cores[sc.element|0]||cores[0];}
function launch(sc,A,B,size,flight){palette(sc);sc.origin=A.slice();sc.flightDuration=flight;const V=VV[sc.kind];V.launch(sc,A[0],A[1]);comet(sc,B,V,size,flight);const f=sc.fx.at(-1);f.flight=flight;sc.flight=f;}
function hit(sc,x,y,big,angle){palette(sc);if(sc.flight&&sc.flight.t<sc.flight.flight)sc.flight.t=sc.flight.flight;const begin=sc.ps.length;VV[sc.kind].hit(sc,x,y,big,angle);const z=sc.sparkScale??1;if(z!==1)for(const p of sc.ps.slice(begin)){p.x=x+(p.x-x)*z;p.y=y+(p.y-y)*z;p.vx*=z;p.vy*=z;p.g*=z;p.s*=z;}}
function step(sc,dt){palette(sc);dt*=sc.speed;sc.age+=dt;
 for(let i=sc.q.length-1;i>=0;i--){const q=sc.q[i];q.t-=dt;if(q.t<=0){sc.q.splice(i,1);q.fn();}}
 for(let i=sc.fx.length-1;i>=0;i--){const f=sc.fx[i];f.t+=dt;if(f.t>=0&&f.upd)f.upd(dt,f.t);if(f.t>=f.life)sc.fx.splice(i,1);}
 for(let i=sc.ps.length-1;i>=0;i--){const p=sc.ps[i];p.l-=dt;if(p.l<=0){sc.ps.splice(i,1);continue;}const f=Math.max(0,1-p.d*dt);p.vx*=f;p.vy=p.vy*f+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;p.s+=p.gr*dt;}}
function draw(sc){palette(sc);for(const f of sc.fx)if(f.t>=0){ctx.save();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';f.draw(f.t/f.life,f.t);ctx.restore();}for(const p of sc.ps)drawPart(ctx,p);}
window.WDCometReferenceArt={make,launch,hit,step,draw,charge,originalShapes:true};
})();
