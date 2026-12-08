/* 12/08 스킬 이펙트 새 버전: 탄도미사일 (그림 파일 없이 코드로 그림) + 폭발 (수수하게).
   - 판정·타이밍은 그대로: 발사 tf → 착탄 tl(적 기절) → 폭발 tb. 바뀌는 건 그림과 소리뿐
   - 그림체: 외곽선·만화 단색 면 없이, 그라데이션·빛·그림자로 사실적으로 (카툰 금지)
   - 화면 흔들림 없음, 화면 전체 번쩍임 없음, 폭발은 1번 */
(()=>{'use strict';
 if(!window.WDSkillVFX||typeof update!=='function')return;
 const TAU=Math.PI*2,INK='#231a15';
 const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,k)=>a+(b-a)*k,ease=k=>1-Math.pow(1-k,3);
 const rng=s=>()=>((s=Math.imul(s^(s>>>15),2246822507)>>>0,s=Math.imul(s^(s>>>13),3266489909)>>>0,(s^=s>>>16)>>>0)/4294967296);

 /* ---------- 소리: 게임 효과음 은행(WDApprovedSFXFactory)에 새 소리 추가 ---------- */
 const baseFactory=window.WDApprovedSFXFactory;
 if(baseFactory&&!baseFactory.__fx1208){
  const F=function(oac,destination){
   const X=baseFactory(oac,destination)||{};
   const out=oac.createDynamicsCompressor();out.threshold.value=-14;out.ratio.value=6;out.connect(destination);
   let nb=null;const NB=()=>{if(!nb){nb=oac.createBuffer(1,oac.sampleRate,oac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;}return nb;};
   const env=(g,t,v,a,d)=>{g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(Math.max(.0002,v),t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);};
   const noise=(t,d,o)=>{const s=oac.createBufferSource(),f=oac.createBiquadFilter(),g=oac.createGain();s.buffer=NB();f.type=o.type||'bandpass';f.frequency.setValueAtTime(o.f,t);if(o.f2)f.frequency.exponentialRampToValueAtTime(o.f2,t+(o.a||.005)+d);f.Q.value=o.q||1;env(g,t,o.v,o.a||.005,d);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.4);s.stop(t+d+.1);s.onended=()=>{s.disconnect();f.disconnect();g.disconnect();};};
   const tone=(t,fr,d,o)=>{const s=oac.createOscillator(),g=oac.createGain();s.type=o.type||'sine';s.frequency.setValueAtTime(fr,t);if(o.to)s.frequency.exponentialRampToValueAtTime(o.to,t+d);env(g,t,o.v,o.a||.004,d);s.connect(g);g.connect(out);s.start(t);s.stop(t+d+.1);s.onended=()=>{s.disconnect();g.disconnect();};};
   /* 발사: 통 소리 + 치솟는 분사 */
   X.fx1208Launch=(t,k=1)=>{noise(t,.07,{type:'lowpass',f:700,q:.8,v:.42*k});tone(t,95,.22,{to:48,v:.3*k});noise(t+.02,.42,{f:500,f2:2600,q:.7,v:.2*k,a:.04});};
   /* 비행: 높았다가 낮아지는 휘파람 (d초) */
   X.fx1208Whistle=(t,k=1,d=.6)=>{tone(t,1500,d,{to:520,v:.07*k,a:.06});noise(t,d,{f:1300,f2:500,q:3,v:.05*k,a:.08});};
   /* 착탄: 쿵 + 흙 튀는 소리 */
   X.fx1208Land=(t,k=1)=>{tone(t,120,.18,{type:'triangle',to:55,v:.42*k});noise(t,.14,{type:'lowpass',f:1100,q:.7,v:.35*k});for(let i=0;i<5;i++)noise(t+.04+i*.03,.03,{f:1800+i*300,q:3,v:.07*k});};
   /* 대기: 짧은 삑 (점점 빨라짐은 부르는 쪽에서) */
   X.fx1208Beep=(t,k=1)=>{tone(t,1650,.06,{type:'square',v:.035*k,a:.002});};
   /* 폭발: 수수하게. 저음 쿵 + 짧은 우르르 */
   X.fx1208Boom=(t,k=1)=>{tone(t,105,.5,{to:40,v:.5*k});noise(t,.55,{type:'lowpass',f:900,f2:150,q:.6,v:.42*k});noise(t,.09,{f:2200,q:.8,v:.16*k});};
   return X;
  };
  F.__fx1208=true;window.WDApprovedSFXFactory=F;
 }
 const play=(name,...a)=>{try{SFX.approved(name,...a);}catch(e){}};

 /* ---------- 그림 도구 (외곽선 없이 빛·그림자·질감으로 그림) ---------- */
 function lg(x0,y0,x1,y1,st){const g=ctx.createLinearGradient(x0,y0,x1,y1);for(const [o,c] of st)g.addColorStop(o,c);return g;}
 function rg(x,y,r,st){const g=ctx.createRadialGradient(x,y,0,x,y,r);for(const [o,c] of st)g.addColorStop(o,c);return g;}
 /* 미사일: 머리가 +x 방향, 길이 L. 금속 몸통(위에서 빛), 꼬리 날개, 붉은 띠 */
 function missile(L=56,blink=0){
  const w=L*.15;ctx.save();
  ctx.shadowColor='rgba(0,0,0,.35)';ctx.shadowBlur=6;ctx.shadowOffsetY=3;
  // 뒤 날개 (어둡게)
  ctx.beginPath();ctx.moveTo(-L*.34,-w*.9);ctx.lineTo(-L*.56,-w*2.5);ctx.lineTo(-L*.62,-w*2.3);ctx.lineTo(-L*.5,-w*.3);ctx.closePath();ctx.fillStyle=lg(0,-w*2.5,0,-w*.3,[[0,'#3a3f49'],[1,'#22262d']]);ctx.fill();
  ctx.shadowColor='transparent';
  // 몸통 (세로 그라데이션 = 원통 느낌)
  const body=()=>{ctx.beginPath();ctx.moveTo(-L*.5,-w);ctx.lineTo(L*.2,-w);ctx.bezierCurveTo(L*.36,-w,L*.5,-w*.45,L*.52,0);ctx.bezierCurveTo(L*.5,w*.45,L*.36,w,L*.2,w);ctx.lineTo(-L*.5,w);ctx.closePath();};
  body();ctx.fillStyle=lg(0,-w,0,w,[[0,'#5b6472'],[.22,'#c3ccd8'],[.4,'#8e99a8'],[.75,'#4a525e'],[1,'#2a2f38']]);ctx.fill();
  ctx.save();body();ctx.clip();
  // 노즈 콘 (더 어두운 금속) + 붉은 띠
  ctx.fillStyle=lg(0,-w,0,w,[[0,'rgba(40,46,56,.55)'],[.25,'rgba(210,220,232,.35)'],[.7,'rgba(20,24,30,.5)'],[1,'rgba(10,12,16,.6)']]);ctx.fillRect(L*.22,-w*1.1,L*.4,w*2.2);
  ctx.fillStyle=lg(0,-w,0,w,[[0,'#8e2a22'],[.3,'#d6483a'],[1,'#5a1814']]);ctx.fillRect(L*.1,-w*1.1,L*.07,w*2.2);
  ctx.fillStyle=lg(0,-w,0,w,[[0,'#2c313a'],[.3,'#6a7380'],[1,'#1c2026']]);ctx.fillRect(-L*.5,-w*1.1,L*.05,w*2.2);
  // 이음매 선
  ctx.fillStyle='rgba(0,0,0,.28)';ctx.fillRect(-L*.2,-w,1.2,w*2);ctx.fillRect(L*.0,-w,1.2,w*2);
  // 길게 번지는 반사광
  ctx.fillStyle=lg(-L*.45,0,L*.3,0,[[0,'rgba(255,255,255,0)'],[.5,'rgba(255,255,255,.5)'],[1,'rgba(255,255,255,0)']]);ctx.fillRect(-L*.45,-w*.7,L*.75,w*.22);
  ctx.restore();
  // 앞 날개 (밝게)
  ctx.beginPath();ctx.moveTo(-L*.34,w*.9);ctx.lineTo(-L*.56,w*2.5);ctx.lineTo(-L*.62,w*2.3);ctx.lineTo(-L*.5,w*.3);ctx.closePath();ctx.fillStyle=lg(0,w*.3,0,w*2.5,[[0,'#4c525d'],[1,'#2e333b']]);ctx.fill();
  // 경고등
  if(blink>0){ctx.globalCompositeOperation='lighter';ctx.fillStyle=rg(-L*.13,0,w*1.5,[[0,`rgba(255,${90+100*(1-blink)|0},60,${.95*blink})`],[1,'rgba(255,40,20,0)']]);ctx.beginPath();ctx.arc(-L*.13,0,w*1.5,0,TAU);ctx.fill();}
  ctx.restore();
 }
 /* 분사 불꽃 (꼬리 쪽, -x): 더해지는 빛 */
 function flame(L,t){const f=.85+.2*Math.sin(t*90)+.12*Math.sin(t*53);ctx.save();ctx.translate(-L*.5,0);ctx.globalCompositeOperation='lighter';
  ctx.save();ctx.scale(1.9*f,.8);ctx.fillStyle=rg(-L*.1,0,L*.3,[[0,'rgba(255,170,70,.55)'],[.5,'rgba(255,100,30,.22)'],[1,'rgba(255,60,10,0)']]);ctx.beginPath();ctx.arc(-L*.1,0,L*.3,0,TAU);ctx.fill();ctx.restore();
  ctx.save();ctx.scale(2.6*f,1);ctx.fillStyle=rg(-L*.05,0,L*.12,[[0,'rgba(255,250,220,.95)'],[.4,'rgba(255,200,100,.7)'],[1,'rgba(255,120,30,0)']]);ctx.beginPath();ctx.arc(-L*.05,0,L*.12,0,TAU);ctx.fill();ctx.restore();
  ctx.restore();}
 /* 연기 한 덩이: 외곽선 없이 가장자리가 풀어지는 회색 */
 function puff(x,y,r,a,tone=0){if(r<=0||a<=0)return;ctx.save();ctx.globalAlpha=Math.min(1,a);const c=tone?'88,80,74':'200,198,196';
  ctx.fillStyle=rg(x-r*.15,y-r*.2,r,[[0,`rgba(${c},.8)`],[.6,`rgba(${c},.45)`],[1,`rgba(${c},0)`]]);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();}
 /* 흙 조각: 외곽선 없이 윗면 밝고 아랫면 어두운 덩어리 */
 function rock(x,y,s,rot,col){ctx.save();ctx.translate(x,y);ctx.rotate(rot);ctx.beginPath();ctx.moveTo(-s,-s*.3);ctx.lineTo(-s*.4,-s*.9);ctx.lineTo(s*.6,-s*.7);ctx.lineTo(s,s*.1);ctx.lineTo(s*.3,s*.7);ctx.lineTo(-s*.7,s*.6);ctx.closePath();
  ctx.fillStyle=lg(0,-s,0,s,[[0,col||'#8a6a46'],[1,'#3a2a1c']]);ctx.fill();ctx.restore();}

 /* ---------- 탄도미사일 장면 ---------- */
 function path(s,q){ // 포물선, q: 0~1
  const {mz,Bp,HA}=s,x=lerp(mz.x,Bp.x,q),y=lerp(mz.y,Bp.y,q)-HA*4*q*(1-q);
  const dx=Bp.x-mz.x,dy=(Bp.y-mz.y)-HA*4*(1-2*q);return {x,y,a:Math.atan2(dy,dx)};
 }
 function landAngle(s){const p=path(s,.985);return p.a;}
 function ring(Bp,rx,ry,col,lw){ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.beginPath();ctx.ellipse(Bp.x,Bp.y,rx,ry,0,0,TAU);ctx.stroke();}
 function ground(s,t){
  const {Bp,tf,tl,tb,R}=s;ctx.save();
  // 날아오는 동안: 바닥 그림자 + 가늘고 옅은 조준 원
  if(t>tf&&t<tl){const q=clamp((t-tf)/(tl-tf),0,1);
   ctx.fillStyle=rg(Bp.x,Bp.y,40,[[0,`rgba(0,0,0,${.32*q})`],[1,'rgba(0,0,0,0)']]);ctx.save();ctx.translate(Bp.x,Bp.y);ctx.scale(1,.4);ctx.translate(-Bp.x,-Bp.y);ctx.beginPath();ctx.arc(Bp.x,Bp.y,10+34*q,0,TAU);ctx.fill();ctx.restore();
   ctx.setLineDash([10,10]);ctx.lineDashOffset=-t*30;const k=.6+.4*ease(q);ring(Bp,R*k,R*.4*k,`rgba(230,70,50,${.25+.3*q})`,2);ctx.setLineDash([]);}
  // 꽂힌 뒤 ~ 폭발 전: 경고 원이 점점 빠르게 깜빡임
  if(t>=tl&&t<tb){const k=(t-tl)/(tb-tl),ph=(t-tl)*(5+16*k),pul=.5+.5*Math.sin(ph*TAU*.5);
   ctx.save();ctx.translate(Bp.x,Bp.y);ctx.scale(1,.4);ctx.fillStyle=rg(0,0,R,[[0,`rgba(220,60,40,${.05+.06*pul})`],[1,`rgba(220,60,40,${.16+.14*pul})`]]);ctx.beginPath();ctx.arc(0,0,R,0,TAU);ctx.fill();ctx.restore();
   ring(Bp,R,R*.4,`rgba(235,70,50,${.4+.35*pul})`,2.2);
   // 박힌 자리 패인 흙 (어두운 타원) + 가는 균열
   ctx.fillStyle=rg(Bp.x,Bp.y,26,[[0,'rgba(25,16,10,.7)'],[1,'rgba(25,16,10,0)']]);ctx.save();ctx.translate(Bp.x,Bp.y);ctx.scale(1,.42);ctx.translate(-Bp.x,-Bp.y);ctx.beginPath();ctx.arc(Bp.x,Bp.y,26,0,TAU);ctx.fill();ctx.restore();
   ctx.strokeStyle='rgba(30,20,12,.55)';ctx.lineWidth=1.6;ctx.lineCap='round';const r=rng(s._seed);ctx.beginPath();for(let i=0;i<7;i++){const a=i/7*TAU+r()*.5,L=22+r()*24;ctx.moveTo(Bp.x+Math.cos(a)*9,Bp.y+Math.sin(a)*4);ctx.lineTo(Bp.x+Math.cos(a)*L,Bp.y+Math.sin(a)*L*.4);}ctx.stroke();}
  // 폭발 뒤: 그을린 자국
  if(t>=tb){const k=clamp((t-tb)/1.4,0,1);ctx.save();ctx.translate(Bp.x,Bp.y);ctx.scale(1,.4);ctx.fillStyle=rg(0,0,R*.6,[[0,`rgba(20,14,10,${.55*(1-k)})`],[1,'rgba(20,14,10,0)']]);ctx.beginPath();ctx.arc(0,0,R*.6,0,TAU);ctx.fill();ctx.restore();}
  ctx.restore();
 }
 function top(s,t){
  const {Bp,tf,tl,tb}=s,L=64;
  // 비행
  if(t>=tf&&t<tl){const q=Math.pow(clamp((t-tf)/(tl-tf),0,1),1.08),p=path(s,q);
   const pf=s._puffs||(s._puffs=[]);if(!pf.length||Math.hypot(p.x-pf[pf.length-1].x,p.y-pf[pf.length-1].y)>9)pf.push({x:p.x-Math.cos(p.a)*L*.7,y:p.y-Math.sin(p.a)*L*.7,t});
   smoke(s,t);
   ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.a);flame(L,t);missile(L);ctx.restore();return;}
  smoke(s,t);
  // 꽂힘 ~ 폭발 전
  if(t>=tl&&t<tb){const k=(t-tl)/(tb-tl),a=landAngle(s);
   const per=1/(3+11*k),blink=((t-tl)%per)<per*.45?1:0;
   if(blink&&!s._beepOn){s._beepOn=1;play('fx1208Beep',.9);}if(!blink)s._beepOn=0;
   const dip=ease(clamp((t-tl)/.08,0,1));
   ctx.save();ctx.translate(Bp.x,Bp.y-4);
   ctx.save();ctx.beginPath();ctx.rect(-90,-150,180,150);ctx.clip(); // 땅 아래는 안 보이게
   ctx.rotate(a);ctx.translate(-L*.18-10*dip,0);missile(L,blink?1:.15);ctx.restore();
   // 박힌 입구의 흙 무더기 (어두운 덩어리)
   const r=rng(s._seed+7);for(let i=0;i<6;i++){const x=(i-2.5)*9+r()*5,y=3+r()*3;rock(x,y,4.5+r()*4,r()*3,i%2?'#7b5c3c':'#9a7850');}
   ctx.restore();
   // 착탄 흙먼지 (갈색, 부드럽게 번지며 사라짐)
   const u=t-tl;if(u<.8){const r2=rng(s._seed+3),e=ease(u/.8);for(let i=0;i<8;i++){const ang=Math.PI+(i/7)*Math.PI,d=16+58*e;puffC(Bp.x+Math.cos(ang)*d,Bp.y-4+Math.sin(ang)*d*.35-16*u,10+12*e,.55*(1-u/.8),'120,92,62');}
    for(let i=0;i<9;i++){const ang=-Math.PI*(.12+.76*r2()),v=170+r2()*170;rock(Bp.x+Math.cos(ang)*v*u,Bp.y+Math.sin(ang)*v*u+520*u*u,2+r2()*2.5,u*9+i,'#8a6a46');}}
   return;}
  // 폭발: 한 번. 화염은 작고 짧게, 대부분은 먼지와 연기
  if(t>=tb){const u=t-tb;if(u>1.6)return;
   const r=rng(s._seed+11),R=Math.min(s.R*.6,76),e=ease(clamp(u/.22,0,1));
   // 땅 위로 퍼지는 충격 먼지 고리
   {const k=ease(clamp(u/.7,0,1));for(let i=0;i<10;i++){const ang=i/10*TAU+r()*.3;puffC(Bp.x+Math.cos(ang)*R*1.05*k,Bp.y-4+Math.sin(ang)*R*.42*k,R*.34*(.6+.5*k),.5*(1-clamp(u/1.1,0,1)),'124,100,74');}}
   // 화염 덩어리: 중심에서 부풀었다가 0.45초 안에 꺼짐 (더하기 합성 아님 = 번쩍임 없음)
   if(u<.5){const fk=clamp(u/.5,0,1),al=(1-fk)*(1-fk);
    const bl=[[0,-.3,.55],[-.38,-.1,.4],[.4,-.12,.42],[-.2,-.55,.36],[.22,-.52,.38],[0,.0,.42]];
    ctx.save();ctx.translate(Bp.x,Bp.y-6);
    for(const [bx,by,br] of bl){const rr=br*R*(.35+.75*e),cx=bx*R*e,cy=by*R*e-R*.25*fk;
     ctx.globalAlpha=al;ctx.fillStyle=rg(cx,cy,rr,[[0,'rgba(255,214,120,.95)'],[.35,'rgba(236,128,36,.85)'],[.75,'rgba(150,50,16,.5)'],[1,'rgba(60,22,10,0)']]);ctx.beginPath();ctx.arc(cx,cy,rr,0,TAU);ctx.fill();}
    ctx.restore();}
   // 솟아오르는 검은 연기
   {const k=clamp((u-.08)/1.4,0,1);if(k>0&&k<1)for(let i=0;i<6;i++){const ox=(i%3-1)*R*.28+Math.sin(i*2.1)*R*.1,d=R*(.2+.75*k)*(.6+.12*i);puffC(Bp.x+ox,Bp.y-10-d,R*(.3+.22*k)*(1-.05*i),.62*(1-k)*(1-k*.4),'58,50,46');}}
   // 파편: 짧게 튀고 떨어짐
   if(u<.7){const r3=rng(s._seed+5);for(let i=0;i<8;i++){const ang=-Math.PI*(.08+.84*r3()),v=190+r3()*170;rock(Bp.x+Math.cos(ang)*v*u,Bp.y-8+Math.sin(ang)*v*u+720*u*u,2+r3()*3,u*10+i,i%2?'#5a4637':'#7a6044');}}
  }
 }
 function puffC(x,y,r,a,c){if(r<=0||a<=0)return;ctx.save();ctx.globalAlpha=Math.min(1,a);ctx.fillStyle=rg(x,y,r,[[0,`rgba(${c},.85)`],[.55,`rgba(${c},.4)`],[1,`rgba(${c},0)`]]);ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();ctx.restore();}
 function smoke(s,t){const pf=s._puffs;if(!pf)return;for(const p of pf){const age=t-p.t;if(age>.9)continue;const k=age/.9;puff(p.x,p.y-10*k,5+13*k,.75*(1-k)*(1-k));}}

 function patchArtillery(s){
  s._fx1208=1;s._seed=(Math.random()*1e9)|0;
  // 원래 이펙트·소리·흔들림 끔 (판정은 스킬 코드에 따로 있어서 그대로)
  for(const id of ['launch','fly','land','tension','explosion'])s.soundFired?.add(id);
  s.quakeAt=null;const tb=s.tb;s._tb=tb;
  Object.defineProperty(s,'tb',{configurable:true,get(){return this._drawing?1e9:this._tb;},set(v){this._tb=v;}});
  s.dur=Math.max(s.dur||0,tb+1.3);
  s.ground=function(t){ground({...this,tb:this._tb},t);};
  s.top=function(t){
   const S={...this,tb:this._tb};S._puffs=this._puffs||(this._puffs=[]);S._seed=this._seed;
   if(t>=this.tf&&!this._sLaunch){this._sLaunch=1;play('fx1208Launch',1);play('fx1208Whistle',.9,Math.max(.1,this.tl-this.tf));}
   if(t>=this.tl&&!this._sLand){this._sLand=1;play('fx1208Land',1);}
   if(t>=this._tb&&!this._sBoom){this._sBoom=1;play('fx1208Boom',1);}
   S._beepOn=this._beepOn;top(S,t);this._beepOn=S._beepOn;
  };
 }
 /* 장면이 만들어진 프레임에 바로 바꿔 끼움 */
 const prevUpdate=update;update=function(dt){prevUpdate(dt);if(!G)return;for(const s of G.skillVfxV4||[])if(s.key==='artillery'&&!s._fx1208)patchArtillery(s);};
 /* 런타임 draw 가 t>=tb 에서 기존 폭발을 그리지 않게: 그리는 동안만 tb 를 멀리 */
 const prevGround=drawGround10;drawGround10=function(){const L=G?.skillVfxV4||[];for(const s of L)if(s._fx1208)s._drawing=1;try{prevGround();}finally{for(const s of L)s._drawing=0;}};
 const prevFx=drawFx;drawFx=function(ui){const L=G?.skillVfxV4||[];for(const s of L)if(s._fx1208)s._drawing=1;try{prevFx(ui);}finally{for(const s of L)s._drawing=0;}};
 window.WDFx1208={patchArtillery};
})();
