/* 마룡 필살기(X 패턴) 연출: 몸이 검게 가라앉고 눈만 번쩍. 그림 위에 덧그리기만 한다. */
(()=>{'use strict';
 const M=window.WDMaryong;if(!M||typeof spriteDraw!=='function')return;
 // big 포즈 캔버스 안에서 눈 위치(비율). 원본 big-clean-source.png 의 청록 눈 중심.
 const EYE={u:.5772,v:.1515};
 const DARK_IN=.22,HOLD_END=2.1,END=2.5,DARK_A=.74;
 let shown=null;const darkCache=new WeakMap();
 const pose=M.poseSprite;M.poseSprite=function(){const sp=pose.apply(this,arguments);shown=sp;return sp;};
 function dark(c){let d=darkCache.get(c);if(d)return d;d=document.createElement('canvas');d.width=c.width;d.height=c.height;const g=d.getContext('2d');g.drawImage(c,0,0);g.globalCompositeOperation='source-atop';const gr=g.createLinearGradient(0,0,0,d.height);gr.addColorStop(0,'#0a0614');gr.addColorStop(1,'#040208');g.fillStyle=gr;g.fillRect(0,0,d.width,d.height);darkCache.set(c,d);return d;}
 // 미리 구운 빛 스프라이트 (매 프레임 그라디언트 생성 없음)
 function glowSprite(size,stops){const c=document.createElement('canvas');c.width=c.height=size;const g=c.getContext('2d'),r=size/2,gr=g.createRadialGradient(r,r,0,r,r,r);for(const [o,col] of stops)gr.addColorStop(o,col);g.fillStyle=gr;g.fillRect(0,0,size,size);return c;}
 const GLOW=glowSprite(128,[[0,'rgba(255,255,255,1)'],[.12,'rgba(200,255,255,.95)'],[.35,'rgba(70,230,240,.45)'],[.7,'rgba(30,150,200,.12)'],[1,'rgba(20,90,160,0)']]);
 const HAZE=glowSprite(128,[[0,'rgba(90,40,170,.55)'],[.5,'rgba(60,20,130,.22)'],[1,'rgba(30,10,80,0)']]);
 function streak(g,len,th,a){const gr=g.createLinearGradient(-len,0,len,0);gr.addColorStop(0,'rgba(80,220,255,0)');gr.addColorStop(.42,`rgba(150,245,255,${.55*a})`);gr.addColorStop(.5,`rgba(255,255,255,${a})`);gr.addColorStop(.58,`rgba(150,245,255,${.55*a})`);gr.addColorStop(1,'rgba(80,220,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(-len,0);g.quadraticCurveTo(0,-th,len,0);g.quadraticCurveTo(0,th,-len,0);g.fill();}
 const ease=t=>1-Math.pow(1-Math.min(1,Math.max(0,t)),3);
 function level(age){if(age<0||age>END)return 0;if(age<DARK_IN)return ease(age/DARK_IN);if(age<HOLD_END)return 1;return 1-ease((age-HOLD_END)/(END-HOLD_END));}
 function eyes(g,x,y,age,k){
  // k: 화면 크기 보정. 첫 번쩍(0.12~0.5s) + 꺼지지 않는 안광 + 잔광 맥동
  const t=age-.12,flash=t<0?0:t<.06?t/.06:Math.exp(-(t-.06)*5.2),hold=level(age),pulse=.82+.18*Math.sin(age*13);
  g.save();g.globalCompositeOperation='lighter';
  g.globalAlpha=hold*.9;g.drawImage(HAZE,x-70*k,y-70*k,140*k,140*k);
  const core=(16+30*flash)*k*pulse;g.globalAlpha=Math.min(1,hold*.85+flash);g.drawImage(GLOW,x-core,y-core,core*2,core*2);
  if(flash>.01){g.translate(x,y);g.rotate(-.18);streak(g,(60+260*ease(Math.min(1,t/.18)))*k,(5+5*flash)*k,flash);g.rotate(Math.PI/2);streak(g,70*k*flash,3.5*k,flash*.8);}
  g.restore();
  // 잔광 꼬리: 눈에서 아래-뒤로 흐르는 얇은 빛
  if(hold>.05){g.save();g.globalCompositeOperation='lighter';g.translate(x,y);g.rotate(2.75);const L=(38+10*Math.sin(age*7))*k;const gr=g.createLinearGradient(0,0,L,0);gr.addColorStop(0,`rgba(170,250,255,${.7*hold*pulse})`);gr.addColorStop(1,'rgba(60,200,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(0,-2.2*k);g.lineTo(L,0);g.lineTo(0,2.2*k);g.fill();g.restore();}
 }
 const base=spriteDraw;
 spriteDraw=function(c,x,y,w,h,flip,sx,sy){
  const r=base.apply(this,arguments);
  try{
   const B=G?.wb;if(!B||!shown||c!==shown.c||M.lastPose!=='big'||B.maryongMode!=='x')return r;
   const age=B.t-(B.castT??-999),a=level(age);if(a<=0)return r;
   const P=M.poseMotion?.()||null,X=x+(P?.dx||0),Y=y+(P?.dy||0),SX=P?.keepAspect?P.sx:(sx||1)*(P?.sx||1),SY=P?.keepAspect?P.sy:(sy||1)*(P?.sy||1);
   ctx.save();ctx.translate(X,Y);ctx.scale((flip?-1:1)*SX,SY);
   ctx.globalAlpha=a*DARK_A;ctx.drawImage(dark(c),-w/2,-h,w,h);ctx.globalAlpha=1;
   if(!M.rageEyes?.on(B))eyes(ctx,-w/2+EYE.u*w,-h+EYE.v*h,age,w/630);   /* 12/09: 광폭화면 rage-eyes.js 가 붉은 눈 */
   ctx.restore();M.ultFxFrames=(M.ultFxFrames||0)+1;
  }catch(e){}
  return r;
 };
})();
