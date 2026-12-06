/* The user's supplied pistol muzzle/tracer/impact functions are preserved below. Native targeting stays in passive-runtime.js. */
(()=>{'use strict';const api=WDSkillVFX,TAU=Math.PI*2,rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),eo=p=>1-Math.pow(1-p,3);let element=0,shake=0;
const state=()=>G?((!G.headshotReferenceFX||G.t<G.headshotReferenceFX.last)?(G.headshotReferenceFX={fx:[],ps:[],last:G.t}):G.headshotReferenceFX):null;
const fx={push(o){state()?.fx.push(Object.assign(o,{start:G.t,el:element}));}},ps={push(o){state()?.ps.push(Object.assign(o,{el:element}));}};
const C={w:[255,255,255],blue:[100,160,255],ora:[255,140,40],red:[255,60,60],yel:[255,220,120]};
const rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
let rasterScale=1;const SPR={},smallSPR=new Map();
const perf={rasterHits:0,rasterMisses:0,drawnParticles:0,particleGroups:0};
function sprite(c,soft,diameter){const source=spr(c,soft);if(api.headshotReference.rasterCache===false)return source;const size=Math.max(16,Math.min(128,Math.ceil(diameter*rasterScale/8)*8));if(size>=112)return source;const key=c+"|"+soft+"|"+size;let im=smallSPR.get(key);if(im){perf.rasterHits++;return im;}im=document.createElement("canvas");im.width=im.height=size;const g=im.getContext("2d");g.imageSmoothingEnabled=true;g.imageSmoothingQuality="high";g.drawImage(source,0,0,size,size);smallSPR.set(key,im);perf.rasterMisses++;return im;}
function spr(c,soft){const k=c+'|'+soft;if(SPR[k])return SPR[k];const cc=document.createElement('canvas');cc.width=cc.height=128;const g=cc.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);
if(soft){q.addColorStop(0,rg(c,.85));q.addColorStop(.55,rg(c,.4));q.addColorStop(1,rg(c,0))}else{q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.18,rg(c,.85));q.addColorStop(.5,rg(c,.22));q.addColorStop(1,rg(c,0))}
g.fillStyle=q;g.fillRect(0,0,128,128);return SPR[k]=cc}
function gl(x,y,r,c,a=1,soft=0){if(r<=0||a<=0)return;ctx.save();ctx.globalAlpha=clamp(a);ctx.globalCompositeOperation=soft?'source-over':'lighter';ctx.drawImage(sprite(c,soft,r*2),x-r,y-r,r*2,r*2);ctx.restore()}
function pt(o){o=Object.assign({vx:0,vy:0,l:.5,s:3,c:'#fff',g:0,d:0,k:'dot',gr:0,a:1,rot:0,vr:0},o);o.m=o.l;ps.push(o)}
function burst(x,y,n,c,spd=300,life=.5,size=3,k='streak',g=0,ang=null,spread=TAU){for(let i=0;i<n;i++){const a=(ang===null?0:ang)+rnd(-spread/2,spread/2),s=spd*rnd(.3,1);pt({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,l:life*rnd(.5,1),s:size*rnd(.5,1.2),c,k,g,d:2.2})}}
function hitFx(x,y,ang,crit){const sd=rnd(0,TAU);fx.push({t:0,life:.32,draw(p){const k=1-p;ctx.globalCompositeOperation='lighter';gl(x,y,46*(.6+k*.4),crit?C.yel:C.ora,k);gl(x,y,20,C.w,k);ctx.lineCap='round';
for(let i=0;i<8;i++){const a=sd+i*TAU/8,L=(10+((i*13)%16))*(.3+eo(p)*1.4);ctx.strokeStyle=`rgba(255,${crit?235:200},150,${k})`;ctx.lineWidth=2.6*k+.4;ctx.beginPath();ctx.moveTo(x+Math.cos(a)*5,y+Math.sin(a)*5);ctx.lineTo(x+Math.cos(a)*(5+L),y+Math.sin(a)*(5+L));ctx.stroke()}
ctx.strokeStyle=`rgba(255,255,255,${k*.8})`;ctx.lineWidth=1.6*k+.3;ctx.beginPath();ctx.arc(x,y,6+eo(p)*26,0,TAU);ctx.stroke()}});
burst(x,y,16,crit?'#ffe080':'#ffb040',460,.4,2.5,'streak',500,ang+Math.PI,1.1);burst(x,y,5,'#fff',360,.25,2,'streak',0,ang+Math.PI,1.1);
for(let i=0;i<3;i++)pt({k:'soft',x,y,vx:Math.cos(ang)*30+rnd(-25,25),vy:rnd(-30,10),l:rnd(.4,.7),s:rnd(9,14),c:[90,85,80],a:.5,gr:-8,d:2});shake=Math.max(shake,crit?5:2.5)}
function muzzle(mx,my,a){fx.push({t:0,life:.09,draw(p){const k=1-p;ctx.save();ctx.translate(mx,my);ctx.rotate(a);ctx.globalCompositeOperation='lighter';gl(0,0,30*k+10,C.ora,k);
for(let i=0;i<7;i++){const an=(i-3)*.3,len=(i===3?52:22+((i*7)%14))*(.5+k*.5);ctx.save();ctx.rotate(an);const g=ctx.createLinearGradient(0,0,len,0);g.addColorStop(0,'rgba(255,255,235,'+k+')');g.addColorStop(1,'rgba(255,150,40,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(0,-2.6);ctx.lineTo(len,0);ctx.lineTo(0,2.6);ctx.closePath();ctx.fill();ctx.restore()}ctx.restore()}});
pt({k:'soft',x:mx,y:my,vx:Math.cos(a)*40,vy:Math.sin(a)*40-14,l:.6,s:9,gr:10,c:[200,200,200],a:.45,d:1.5});burst(mx,my,6,'#ffd070',420,.25,2,'streak',0,a,.7)}
function tracer(x1,y1,x2,y2){fx.push({t:0,life:.16,draw(p,t){const h=eo(clamp(t/.07)),tl=clamp((t-.035)/.08);if(tl>=1)return;const ax=x1+(x2-x1)*tl,ay=y1+(y2-y1)*tl,bx=x1+(x2-x1)*h,by=y1+(y2-y1)*h,g=ctx.createLinearGradient(ax,ay,bx,by);g.addColorStop(0,'rgba(255,170,60,0)');g.addColorStop(1,'rgba(255,245,200,1)');ctx.globalCompositeOperation='lighter';ctx.lineCap='round';ctx.strokeStyle=g;ctx.lineWidth=5;ctx.globalAlpha=.3;ctx.beginPath();ctx.moveTo(ax,ay);ctx.lineTo(bx,by);ctx.stroke();ctx.globalAlpha=1;ctx.lineWidth=2;ctx.stroke();ctx.strokeStyle='#fff';ctx.lineWidth=.9;ctx.stroke();gl(bx,by,10,C.yel,.8)}})}

const physical={ora:C.ora.slice(),yel:C.yel.slice()};
function setPalette(el){element=el||0;const colour=EC6[el]?.[0];if(!el||!colour){C.ora=physical.ora;C.yel=physical.yel;return;}const h=colour.replace('#','');C.ora=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));C.yel=C.ora.map(v=>Math.round(v+(255-v)*.58));}
const shotSound=()=>SFX.sample('refHeadshotShot',.315);
api.headshotReference={
 shotSound,
 batchParticles:true,rasterCache:true,perf,
 impact(T,m){setPalette(T.el);hitFx(m.x,m.y-12,Math.atan2(m.y-T.y,m.x-T.x),false);},
 source:'2D 게임 이펙트 팩 (1).html · 권총',
 lock(){SFX.sample('refHeadshotLock',.1875);},
 shoot(round,T){setPalette(T.el);const r=round.ray,a=Math.atan2(r.y2-r.y1,r.x2-r.x1);muzzle(r.x1,r.y1,a);tracer(r.x1,r.y1,r.x2,r.y2);const sd=Math.cos(a)>=0?-1:1;pt({k:'rock',x:T.x+Math.cos(a)*12,y:T.y-20,vx:sd*rnd(60,110),vy:-rnd(120,200),g:900,l:.7,s:3,c:'#e6b44a',rot:rnd(0,6),vr:rnd(-20,20),d:.3});shotSound();},
 hit(round,T){setPalette(T.el);hitFx(round.impactPoint.x,round.impactPoint.y,round.impactAngle,false);SFX.sample('refHeadshotHit',.45*.85);}
};
for(const name of ['refHeadshotLock','refHeadshotShot','refHeadshotHit'])SFX.preloadSample(name);
function advance(p,dt){p.l-=dt;if(p.l<=0)return false;const f=Math.max(0,1-p.d*dt);p.vx*=f;p.vy=p.vy*f+p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.rot+=p.vr*dt;p.s+=p.gr*dt;return true;}
function paint(p,baseComposite){const r=clamp(p.l/p.m);ctx.globalAlpha=r*p.a;if(p.k==='streak'){ctx.globalCompositeOperation='lighter';ctx.strokeStyle=p.c;ctx.lineWidth=p.s;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x,p.y);ctx.lineTo(p.x-p.vx*.04,p.y-p.vy*.04);ctx.stroke();}else if(p.k==='rock'){ctx.save();ctx.globalCompositeOperation=baseComposite;ctx.translate(p.x,p.y);ctx.rotate(p.rot);ctx.fillStyle=p.c;ctx.fillRect(-p.s/2,-p.s/2,p.s,p.s*.8);ctx.restore();}else if(p.k==='soft'){ctx.globalCompositeOperation='source-over';ctx.drawImage(sprite(p.c,1,p.s*2),p.x-p.s,p.y-p.s,p.s*2,p.s*2);}}
function draw(){if(!G)return;const s=state(),dt=Math.max(0,Math.min(.05,G.t-s.last));s.last=G.t;const matrix=ctx.getTransform();rasterScale=Math.max(Math.hypot(matrix.a,matrix.b),Math.hypot(matrix.c,matrix.d));s.fx=s.fx.filter(f=>G.t-f.start<f.life);for(const f of s.fx){const age=G.t-f.start;setPalette(f.el);ctx.save();api.renderElement(f.el,()=>f.draw(age/f.life,age));ctx.restore();}
const baseComposite=ctx.globalCompositeOperation;perf.drawnParticles=0;perf.particleGroups=0;
if(api.headshotReference.batchParticles===false){for(const p of s.ps){if(!advance(p,dt))continue;ctx.save();api.renderElement(p.el,()=>paint(p,baseComposite));ctx.restore();perf.drawnParticles++;}}
else{let i=0;while(i<s.ps.length){const start=i,el=s.ps[i].el;while(i<s.ps.length&&s.ps[i].el===el)i++;const end=i;ctx.save();api.renderElement(el,()=>{for(let j=start;j<end;j++){const p=s.ps[j];if(advance(p,dt)){paint(p,baseComposite);perf.drawnParticles++;}}});ctx.restore();perf.particleGroups++;}}
s.ps=s.ps.filter(p=>p.l>0);}

const oldFx=drawFx;drawFx=function(ui){oldFx(ui);if(!ui)draw();};const oldProj=drawProj6;drawProj6=function(p){if(p.headshot)return;return oldProj(p);};Object.assign(__wd,{drawFx});
})();
