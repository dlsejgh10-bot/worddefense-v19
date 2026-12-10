/* 12/09 마룡 광폭화(5분~) 연출: 스킬 쓸 때마다 몸이 검은 그림자로 가라앉고 눈에 붉은 빛이 강하게 번쩍. 그림 위에 덧그리기만 한다. */
(()=>{'use strict';
 const M=window.WDMaryong;if(!M||typeof spriteDraw!=='function')return;
 // 포즈 캔버스 안 눈 위치(비율): 각 포즈 그림의 청록 눈 중심을 잰 값
 const EYE={idle:{u:.7235,v:.2993,r:3},roar:{u:.6322,v:.1685,r:7},big:{u:.5753,v:.1541,r:7},stun:{u:.6958,v:.4366,r:6}};   // r = 청록 눈동자를 덮을 붉은 점 크기
 const IN=.1,HOLD=.75,END=1.15,DARK_A=.62,X_HOLD=2.1,X_END=2.5,PH_HOLD=3.9,PH_END=4.4;
 let shown=null;const darkCache=new WeakMap();
 const pose=M.poseSprite;M.poseSprite=function(){const sp=pose.apply(this,arguments);shown=sp;return sp;};
 function dark(c){let d=darkCache.get(c);if(d)return d;d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-atop';const gr=g.createLinearGradient(0,0,0,d.height);gr.addColorStop(0,'#0c0408');gr.addColorStop(1,'#040103');g.fillStyle=gr;g.fillRect(0,0,d.width,d.height);darkCache.set(c,d);return d;}
 function glowSprite(size,stops){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=size/2,gr=g.createRadialGradient(r,r,0,r,r,r);for(const [o,col] of stops)gr.addColorStop(o,col);g.fillStyle=gr;g.fillRect(0,0,size,size);return c;}
 const GLOW=glowSprite(128,[[0,'rgba(255,240,230,1)'],[.12,'rgba(255,120,100,.95)'],[.35,'rgba(235,30,40,.5)'],[.7,'rgba(160,0,20,.14)'],[1,'rgba(100,0,10,0)']]);
 const HAZE=glowSprite(128,[[0,'rgba(150,10,25,.55)'],[.5,'rgba(90,0,15,.22)'],[1,'rgba(40,0,8,0)']]);
 function streak(g,len,th,a){const gr=g.createLinearGradient(-len,0,len,0);gr.addColorStop(0,'rgba(255,40,40,0)');gr.addColorStop(.42,`rgba(255,90,80,${.6*a})`);gr.addColorStop(.5,`rgba(255,235,225,${a})`);gr.addColorStop(.58,`rgba(255,90,80,${.6*a})`);gr.addColorStop(1,'rgba(255,40,40,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-len,0);g.quadraticCurveTo(0,-th,len,0);g.quadraticCurveTo(0,th,-len,0);g.fill();}
 const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
 function level(age,hold,end){if(age<0||age>end)return 0;if(age<IN)return ease(age/IN);if(age<hold)return 1;return 1-ease((age-hold)/(end-hold));}
 function eyes(g,x,y,age,k,hold){
  const t=age-.04,flash=t<0?0:t<.06?t/.06:Math.exp(-(t-.06)*5),pulse=.85+.15*Math.sin(age*14);
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha=hold;g.drawImage(HAZE,x-100*k,y-100*k,200*k,200*k);
  const core=(26+44*flash)*k*pulse;g.globalAlpha=Math.min(1,hold*.9+flash);g.drawImage(GLOW,x-core,y-core,core*2,core*2);
  if(flash>.01){g.translate(x,y);g.rotate(-.18);streak(g,(80+320*ease(Math.min(1,t/.16)))*k,(6+6*flash)*k,flash);g.rotate(Math.PI/2);streak(g,65*k*flash,3.5*k,flash*.8);}
  g.restore();
  if(hold>.05){g.save();g.globalCompositeOperation='lighter';g.translate(x,y);g.rotate(2.75);const L=(40+10*Math.sin(age*7))*k;const gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,`rgba(255,80,70,${.75*hold*pulse})`);gr.addColorStop(1,'rgba(200,0,20,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-2.4*k);g.lineTo(L,0);g.lineTo(0,2.4*k);g.fill();g.restore();}
 }
 const on=B=>!!(B&&window.MaryongAttackModel?.rage?.(B));
 // 12/09 최적화: 포즈가 처음 나올 때 큰 캔버스를 만드느라 끊기지 않게, 4:30부터 프레임당 1장씩 미리 만들어 둔다
 let warmB=null,warmDone=false;
 function warm(B){if(!B){return;}if(warmB!==B){warmB=B;warmDone=false;}if(warmDone||!(B.t>=(window.WD_WBC?.RAGE_AT??300)-30))return;const S=M.sprites||{};let left=0;for(const k in EYE){const c=S[k]?.c;if(!c){left++;continue;}if(!darkCache.has(c)){dark(c);return;}}if(!left)warmDone=true;}
 M.rageEyes={on,EYE};M.eyeFlash=()=>{};
 // 12/09 페이즈2 진입 띠: '딜량 2배 찬스!'와 같은 모양, 붉은 색
 function phaseBanner(){const B=G?.wb;if(!B||G.over||B.phaseRoarT==null)return;const age=B.t-B.phaseRoarT,D=2.4;if(age<0||age>D)return;const open=Math.min(1,age/.24),fade=Math.min(1,(D-age)/.3),y=H*.43;
  ctx.save();ctx.globalAlpha=Math.max(0,fade);const half=47*(1-Math.pow(1-open,3));ctx.fillStyle='rgba(70,6,10,.55)';ctx.fillRect(0,y-half,W,half*2);ctx.strokeStyle='#ff6656';ctx.lineWidth=2;for(const q of [-1,1]){ctx.beginPath();ctx.moveTo(0,y+q*half);ctx.lineTo(W,y+q*half);ctx.stroke();}
  const q=Math.min(1,Math.max(0,(age-.08)/.3)),scale=.68+.32*(1+2.70158*Math.pow(q-1,3)+1.70158*Math.pow(q-1,2));ctx.translate(W/2,y);ctx.scale(scale,scale);text('위험! 마룡 광폭화',0,0,45,'#ff4a3d',{stroke:'#1c0606',lw:7});ctx.restore();}
 if(typeof drawTop==='function'){const oldTop=drawTop;drawTop=function(){const r=oldTop.apply(this,arguments);try{phaseBanner();}catch(e){}return r;};}
 const base=spriteDraw;
 spriteDraw=function(c,x,y,w,h,flip,sx,sy){
  const r=base.apply(this,arguments);
  try{
   const B=G?.wb;warm(B);if(!on(B)||!shown||c!==shown.c)return r;
   const name=M.lastPose,e=EYE[name];if(!e)return r;
   let age=B.t-(B.castT??-999),X=B.maryongMode==='x',a=level(age,X?X_HOLD:HOLD,X?X_END:END);
   const pr=B.t-(B.phaseRoarT??-999);if(pr>=0&&pr<PH_END){const pa=level(pr,PH_HOLD,PH_END);if(pa>a){a=pa;age=pr;X=false;}}   // 페이즈 전환 포효도 어둡게+붉은 눈
   const P=M.poseMotion?.()||null,PX=x+(P?.dx||0),PY=y+(P?.dy||0),SX=P?.keepAspect?P.sx:(sx||1)*(P?.sx||1),SY=P?.keepAspect?P.sy:(sy||1)*(P?.sy||1);
   ctx.save();ctx.translate(PX,PY);ctx.scale((flip?-1:1)*SX,SY);
   const k=w/630,ex=-w/2+e.u*w,ey=-h+e.v*h;
   // 12/09: 5분 이후엔 평소에도 눈이 붉게 (청록 눈동자를 붉게 덮고 은은한 빛)
   ctx.fillStyle='#ff3030';ctx.beginPath();ctx.ellipse(ex,ey,e.r*k,e.r*k*.6,0,0,Math.PI*2);ctx.fill();
   ctx.save();ctx.globalCompositeOperation='lighter';const gl=(14+3*Math.sin(G.t*3))*k;ctx.globalAlpha=.75;ctx.drawImage(GLOW,ex-gl,ey-gl,gl*2,gl*2);ctx.globalAlpha=.5;ctx.drawImage(HAZE,ex-40*k,ey-40*k,80*k,80*k);ctx.restore();
   if(a<=0){ctx.restore();return r;}
   if(!X||name!=='big'){ctx.globalAlpha=a*DARK_A;ctx.drawImage(dark(c),-w/2,-h,w,h);ctx.globalAlpha=1;}   // X+big 포즈는 ult-fx가 이미 어둡게 함
   eyes(ctx,ex,ey,age,k,a);
   ctx.restore();M.rageEyeFrames=(M.rageEyeFrames||0)+1;
  }catch(e){}
  return r;
 };
})();
