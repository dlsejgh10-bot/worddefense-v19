const Lightning1=(()=>{
const TAU=Math.PI*2,DPR=2,OL='#1c1030';
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),eo=p=>1-Math.pow(1-p,3),bn=s=>eo(s)*(1+Math.sin(s*Math.PI)*.3);
const rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`,WH=[255,255,255];
let AC,mute=false,loop=true;
function ac(){if(!AC)AC=new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume()}
function tone(f1,f2,d,type='sine',v=.2,dl=0){if(mute||!AC)return;v*=.12;const a=AC,t=a.currentTime+dl,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f1,t);o.frequency.exponentialRampToValueAtTime(Math.max(1,f2),t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d)}
function noise(d,f1,f2,v=.2,type='bandpass',dl=0,q=1){if(mute||!AC)return;v*=.12;const a=AC,t=a.currentTime+dl,n=a.sampleRate*d|0,b=a.createBuffer(1,n,a.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=Math.random()*2-1;const s=a.createBufferSource();s.buffer=b;const f=a.createBiquadFilter();f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f1,t);f.frequency.exponentialRampToValueAtTime(Math.max(1,f2),t+d);const g=a.createGain();g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(f).connect(g).connect(a.destination);s.start(t)}
const PRE=()=>{noise(.55,100,300,.15,'lowpass');tone(60,50,.55,'sawtooth',.06)};
const SS={
1:{pre:PRE,strike(){noise(.1,8000,1000,.5,'highpass');noise(.6,2000,100,.55,'lowpass');tone(110,24,1,'sine',.9);tone(55,40,1.2,'sawtooth',.1)}},
2:{pre:PRE,strike(){noise(.1,8000,1000,.5,'highpass');noise(.7,1800,80,.55,'lowpass');tone(100,22,1.1,'sine',.9);for(let i=0;i<8;i++)noise(.03,4500,2000,.12,'highpass',.1+i*.06+Math.random()*.04)}},
3:{pre:()=>{PRE();tone(200,80,.55,'sine',.05)},strike(){noise(.12,9000,1000,.5,'highpass');tone(80,20,1.4,'sine',1);noise(.9,1200,60,.5,'lowpass',.05);noise(.4,300,3000,.2,'bandpass',.3)}},
4:{pre:()=>{tone(300,700,.5,'triangle',.05)},strike(){noise(.08,7000,1500,.5,'highpass');tone(260,60,.25,'square',.3);tone(120,40,.5,'sine',.6);noise(.3,2500,300,.4,'bandpass')}}};
/* ---------- 도구 ---------- */
const SPR={};
function spr(c,soft){const k=c+'|'+soft,s=SPR[k];if(s)return s;const cc=document.createElement('canvas');cc.width=cc.height=128;const g=cc.getContext('2d'),q=g.createRadialGradient(64,64,0,64,64,64);
if(soft){q.addColorStop(0,rg(c,.85));q.addColorStop(.55,rg(c,.4));q.addColorStop(1,rg(c,0))}else{q.addColorStop(0,'rgba(255,255,255,1)');q.addColorStop(.18,rg(c,.85));q.addColorStop(.5,rg(c,.22));q.addColorStop(1,rg(c,0))}
g.fillStyle=q;g.fillRect(0,0,128,128);return SPR[k]=cc}
function gl(c,x,y,r,col,a,soft){if(r<=0||a<=0)return;c.save();c.globalAlpha=clamp(a);c.globalCompositeOperation=soft?'source-over':'lighter';c.drawImage(spr(col,soft?1:0),x-r,y-r,r*2,r*2);c.restore()}
function starPts(x,y,R,r,n,rot=0){const p=[];for(let i=0;i<n*2;i++){const a=rot+i*Math.PI/n,q=i%2?r:R;p.push([x+Math.cos(a)*q,y+Math.sin(a)*q])}return p}
function poly(c,p,f,lw){c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath();c.lineJoin='round';if(lw){c.lineWidth=lw*2;c.strokeStyle=OL;c.stroke()}c.fillStyle=f;c.fill()}
function circO(c,x,y,r,f,lw=3){c.beginPath();c.arc(x,y,Math.max(0,r),0,TAU);c.lineWidth=lw*2;c.strokeStyle=OL;c.stroke();c.fillStyle=f;c.fill()}
function lbolt(x1,y1,x2,y2,d,it=5){let pts=[[x1,y1],[x2,y2]];for(let i=0;i<it;i++){const np=[];for(let j=0;j<pts.length-1;j++){const a=pts[j],b=pts[j+1],dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,o=(Math.random()-.5)*d;np.push(a,[(a[0]+b[0])/2-dy/L*o,(a[1]+b[1])/2+dx/L*o])}np.push(pts[pts.length-1]);pts=np;d*=.55}return pts}
function ringGrad(c,x,y,R,w,col,a,core){c.save();c.translate(x,y);c.scale(1,.5);c.globalCompositeOperation='lighter';const g=c.createRadialGradient(0,0,Math.max(0,R-w),0,0,R+8);g.addColorStop(0,rg(col,0));g.addColorStop(.8,rg(col,.75*a));g.addColorStop(.93,rg(core,a));g.addColorStop(1,rg(col,0));c.fillStyle=g;c.beginPath();c.arc(0,0,R+8,0,TAU);c.fill();c.restore()}
function ringDark(c,x,y,R,w,a){c.save();c.translate(x,y);c.scale(1,.5);const g=c.createRadialGradient(0,0,Math.max(0,R-w),0,0,R+6);g.addColorStop(0,'rgba(4,0,10,0)');g.addColorStop(.8,'rgba(4,0,10,'+.65*a+')');g.addColorStop(1,'rgba(4,0,10,0)');c.fillStyle=g;c.beginPath();c.arc(0,0,R+6,0,TAU);c.fill();c.restore()}
function cracks(n,l0,l1){const segs=[];function arm(px,py,a,len,dep,d){const k=Math.ceil(len/16);for(let i=0;i<k;i++){a+=rnd(-.4,.4);const nx=px+Math.cos(a)*16,ny=py+Math.sin(a)*16;d+=16;segs.push([px,py,nx,ny,d,dep]);px=nx;py=ny;if(dep<2&&Math.random()<.16)arm(px,py,a+rnd(.5,1)*(Math.random()<.5?-1:1),(len-i*16)*.5,dep+1,d)}}for(let i=0;i<n;i++)arm(0,0,i*TAU/n+rnd(-.2,.2),rnd(l0,l1),0,0);return segs}
function crackDraw(c,x,y,segs,t,p,col,cartoon){if(t<0)return;c.save();c.translate(x,y);c.scale(1,.5);c.lineCap='round';const fd=1-clamp((p-.7)/.3),reach=t*900;c.globalAlpha=fd;
for(const s of segs){if(s[4]>reach)continue;const w0=(cartoon?12:10)-s[5]*3,heat=clamp(1-(t-s[4]/900)/1.5);c.globalCompositeOperation='source-over';c.beginPath();c.moveTo(s[0],s[1]);c.lineTo(s[2],s[3]);c.strokeStyle=cartoon?OL:'rgba(6,2,10,.92)';c.lineWidth=w0;c.stroke();
if(cartoon){c.strokeStyle=heat>.2?'#b08cff':'#4a2a7a';c.lineWidth=w0*.45;c.stroke()}else if(heat>0){c.globalCompositeOperation='lighter';c.strokeStyle=rg(col,.9*heat);c.lineWidth=w0*.5;c.stroke();c.strokeStyle='rgba(240,225,255,'+heat+')';c.lineWidth=w0*.18;c.stroke()}}c.restore()}
function embers(sc,x,y,n,cols,s0,s1,g){for(let i=0;i<n;i++){const an=rnd(0,TAU),s=rnd(s0,s1);sc.pt({k:'sp',x,y,vx:Math.cos(an)*s,vy:Math.sin(an)*s*.7-rnd(60,260),g,l:rnd(.5,1.1),s:rnd(1.4,2.4),col:cols[i%cols.length],d:1.6})}}
function smoke(sc,x,y,n,col,s0,s1,a){for(let i=0;i<n;i++){const an=rnd(0,TAU);sc.pt({k:'sm',x:x+Math.cos(an)*rnd(0,30),y:y+Math.sin(an)*rnd(0,12),vx:Math.cos(an)*rnd(20,90),vy:-rnd(20,80),l:rnd(1,1.8),s:rnd(s0,s1),col,a,d:1.3,gr:14})}}
function rocks(sc,x,y,n,cols){for(let i=0;i<n;i++)sc.pt({k:'rk',x,y,vx:rnd(-240,240),vy:-rnd(260,600),g:1500,l:rnd(.9,1.3),s:rnd(3,8),cs:cols[i%cols.length],vr:rnd(-12,12),rot:rnd(0,6)})}
function ribPts(c,pts,n,w0,w1){const m=Math.max(2,Math.ceil(pts.length*n)),L=[],R=[];for(let i=0;i<m;i++){const p=pts[i],q=pts[Math.min(m-1,i+1)],r=pts[Math.max(0,i-1)],dx=q[0]-r[0],dy=q[1]-r[1],d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d,w=w0+(w1-w0)*i/(pts.length-1);L.push([p[0]+nx*w,p[1]+ny*w]);R.push([p[0]-nx*w,p[1]-ny*w])}c.beginPath();L.concat(R.reverse()).forEach((q,i)=>i?c.lineTo(q[0],q[1]):c.moveTo(q[0],q[1]));c.closePath()}
/* ---------- 어둠번개 줄기 ---------- */
function boltGen(x,y,st){const x1=x+rnd(-40,40),y1=-8,L=Math.hypot(x-x1,y-y1),ba=Math.atan2(y-y1,x-x1);return()=>{const m=lbolt(x1,y1,x,y,L*st.d,6),br=[];for(let k=0;k<st.forks;k++){const j=4+Math.floor(Math.random()*(m.length-10)),q=m[j],a=ba+rnd(-.95,.95),l=rnd(40,115),b=lbolt(q[0],q[1],q[0]+Math.cos(a)*l,q[1]+Math.sin(a)*l,l*.32,4);br.push(b);if(st.sub&&Math.random()<.7){const q2=b[Math.floor(b.length*.55)],a2=a+rnd(-.9,.9),l2=l*.5;br.push(lbolt(q2[0],q2[1],q2[0]+Math.cos(a2)*l2,q2[1]+Math.sin(a2)*l2,l2*.3,3))}}return{m,br}}}
function boltFx(sc,x,y,st){st.hair=st.hair||[1.2,[198,193,229],.8];const c=sc.c,mk=boltGen(x,y,st);let g=mk(),last=0;
sc.add(.46,'n',(p,t)=>{const bk=Math.floor(t/.05);if(bk!==last){last=bk;g=mk()}const a=1-clamp((p-.5)/.5),n=clamp(t/.07),k=1-.35*p;if(a<=0)return;
const path=pts=>{const m=Math.max(2,Math.ceil(pts.length*n));c.beginPath();for(let i=0;i<m;i++)i?c.lineTo(pts[i][0],pts[i][1]):c.moveTo(pts[i][0],pts[i][1])};
c.save();c.lineJoin='round';c.lineCap='round';
if(st.cartoon){for(const[pts,w0,w1]of[[g.m,st.w*1.1*k,st.w*.6*k]].concat(g.br.map(b=>[b,st.w*.5*k,st.w*.2*k]))){ribPts(c,pts,n,w0,w1);c.lineWidth=7;c.lineJoin='round';c.strokeStyle=OL;c.globalAlpha=a;c.stroke();c.fillStyle=st.fill;c.fill();ribPts(c,pts,n,w0*.4,w1*.4);c.fillStyle=st.hi;c.fill()}}
else{c.globalCompositeOperation='lighter';for(const[w,col,al]of st.rim){c.strokeStyle=rg(col,al*a);c.lineWidth=w*k;path(g.m);c.stroke();c.lineWidth=w*.5*k;for(const b of g.br){path(b);c.stroke()}}
c.globalCompositeOperation='source-over';c.strokeStyle=rg(st.core[1],a);c.lineWidth=st.core[0]*k;path(g.m);c.stroke();c.lineWidth=st.core[0]*.5*k;for(const b of g.br){path(b);c.stroke()}
c.globalCompositeOperation='lighter';c.strokeStyle=rg(st.hair[1],st.hair[2]*a);c.lineWidth=st.hair[0];path(g.m);c.stroke()}
c.restore();const tp=g.m[Math.max(0,Math.min(g.m.length-1,Math.ceil(g.m.length*n)-1))];if(!st.cartoon)gl(c,tp[0],tp[1],24*k,st.rim[1][1],a*.8)})}
function groundArcs(sc,x,y,n,rim,cartoon){const c=sc.c;for(let i=0;i<n;i++){const a=rnd(0,TAU),L=rnd(60,155),mkA=()=>lbolt(x,y,x+Math.cos(a)*L,y+Math.sin(a)*L*.45,14,4);let g=mkA(),last=0;
sc.add(.5,'n',(p,t)=>{const bk=Math.floor(t/.06);if(bk!==last){last=bk;g=mkA()}const nn=clamp(t/.1),al=1-clamp((p-.4)/.6),m=Math.max(2,Math.ceil(g.length*nn));c.save();c.lineJoin='round';c.lineCap='round';const path=()=>{c.beginPath();for(let k=0;k<m;k++)k?c.lineTo(g[k][0],g[k][1]):c.moveTo(g[k][0],g[k][1])};
if(cartoon){c.globalAlpha=al;path();c.lineWidth=7;c.strokeStyle=OL;c.stroke();c.lineWidth=3;c.strokeStyle='#b08cff';c.stroke()}else{c.globalCompositeOperation='lighter';path();c.strokeStyle=rg(rim,.5*al);c.lineWidth=5;c.stroke();c.globalCompositeOperation='source-over';c.strokeStyle='rgba(6,2,10,'+al+')';c.lineWidth=2.2;path();c.stroke()}c.restore()},rnd(0,.05))}}
function pre(sc,V,x,y){const c=sc.c;
sc.add(.55,'g',(p,t)=>{const r=90-50*eo(p),a=.4+.5*p;c.save();c.translate(x,y);c.scale(1,.45);c.globalCompositeOperation=V.cartoon?'source-over':'lighter';c.strokeStyle=rg(V.rim,a);c.lineWidth=V.cartoon?4:2;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();c.lineWidth=V.cartoon?2.5:1;c.beginPath();c.arc(0,0,r*.6,0,TAU);c.stroke();c.restore()});
sc.add(.55,'s',p=>{c.fillStyle='rgba('+V.dim+','+.32*p+')';c.fillRect(0,0,W,H)});
for(let i=0;i<12;i++)sc.later(i*35,()=>sc.pt({k:'sm',x:x+rnd(-150,150),y:rnd(0,50),vx:rnd(-10,10),vy:rnd(0,8),l:1.4,s:rnd(40,70),col:V.cloud,a:.75,d:0}))}
/* ---------- 시안 정의 ---------- */

const V={name:'시안 1 · 칠흑 낙뢰',desc:'검은 줄기에 보랏빛 테두리가 번지는 어둠번개. 번쩍임 대신 화면이 검게 가라앉는 묵직한 안',rim:[103,94,174],dim:'8,4,18',cloud:[34,22,52],en:['#cfc8e0','#6a6282'],hc:[131,117,193],
bg(g){const q=g.createLinearGradient(0,0,0,H);q.addColorStop(0,'#3a3350');q.addColorStop(1,'#2a2438');g.fillStyle=q;g.fillRect(0,0,W,H);g.strokeStyle='rgba(200,180,255,.05)';g.lineWidth=1;for(let x=0;x<=W;x+=30){g.beginPath();g.moveTo(x,0);g.lineTo(x,H);g.stroke()}for(let y=0;y<=H;y+=30){g.beginPath();g.moveTo(0,y);g.lineTo(W,y);g.stroke()}const v=g.createRadialGradient(W/2,H/2,H*.3,W/2,H/2,W*.65);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.45)');g.fillStyle=v;g.fillRect(0,0,W,H)},
strike(sc,x,y){const c=sc.c,P=[103,94,174];
boltFx(sc,x,y,{d:.16,forks:7,rim:[[16,P,.22],[8,[131,117,193],.55]],core:[5,[6,2,14]],hair:[1.2,[198,193,229],.8]});
sc.add(.9,'s',p=>{if(p<.08){c.fillStyle='rgba(235,225,255,'+.6*(1-p/.08)+')';c.fillRect(0,0,W,H)}else{c.fillStyle='rgba(8,4,16,'+.42*(1-(p-.08)/.92)+')';c.fillRect(0,0,W,H)}});
sc.add(.45,'n',p=>{const r=eo(clamp(p/.35))*80,a=1-clamp((p-.3)/.7),g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(2,0,8,'+.95*a+')');g.addColorStop(.7,'rgba(19,16,40,'+.7*a+')');g.addColorStop(1,'rgba(103,94,174,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,TAU);c.fill();gl(c,x,y,r*.9,P,a*.6)});
sc.add(.6,'n',p=>{ringDark(c,x,y+12,eo(p)*115,20,1-p);ringGrad(c,x,y+12,eo(p)*115,13,P,(1-p)*.9,[198,193,229])});
groundArcs(sc,x,y+12,9,P,false);embers(sc,x,y,40,[[131,117,193],[198,193,229],[78,64,134]],160,560,620);rocks(sc,x,y+8,10,['#4a4458','#2e2a3a','#625a78']);smoke(sc,x,y+6,14,[10,6,20],24,48,.85);
sc.add(3,'g',p=>{c.save();c.translate(x,y+12);c.scale(1,.5);const g=c.createRadialGradient(0,0,0,0,0,80);g.addColorStop(0,'rgba(4,0,10,.7)');g.addColorStop(1,'rgba(4,0,10,0)');c.globalAlpha=1-p*.9;c.fillStyle=g;c.beginPath();c.arc(0,0,80,0,TAU);c.fill();c.restore()})}};
return{strike:(s,x,y)=>V.strike(s,x,y),boltOnly:(s,x,y)=>{boltFx(s,x,y,{d:.16,forks:7,rim:[[16,[103,94,174],.22],[8,[131,117,193],.55]],core:[5,[6,2,14]],hair:[1.2,[198,193,229],.8]});embers(s,x,y,12,[[131,117,193],[198,193,229]],100,220,620);}};})();