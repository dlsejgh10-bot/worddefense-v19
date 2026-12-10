/* 12/09 월보 5분 몹: CC 지속 -70%, 둔화 저항 70%, CC 카운팅(6초 안 3번째부터 4초 면역) + 매직 쉴드 연출.
   몹 종류와 상관없이 m.wbMin(나온 분) 기준. 수치는 window.WD_WBC. */
(()=>{'use strict';
 const KEYS=['stunT','rootT','freezeT','fearT'];
 function cfg(){return window.WD_WBC||{};}
 window.WDWbCcResist=function(m,dt){
  const C=cfg();if((m.wbMin|0)<(C.CC_RES_MIN??99))return;
  const R=m._ccRes??=( {slowRes:C.SLOW_RES??.7,last:{},n:0,winAt:-99,immuneUntil:-99,hitAt:-99} );
  const now=G.t;let fresh=false;
  for(const k of KEYS){const cur=m[k]||0,prev=R.last[k]??0,base=Math.max(0,prev-dt);
   if(cur>prev+1e-4){ // 새 CC가 걸림
    if(!fresh){fresh=true;if(now-R.winAt>(C.CC_DR_WIN??6)){R.n=0;R.winAt=now;}R.n++;}
    const steps=C.CC_DR||[1,.6,.3],immune=now<R.immuneUntil,mul=immune?0:(steps[R.n-1]??0)*(C.CC_DUR_X??.3);
    m[k]=base+(cur-base)*mul;
   }
   R.last[k]=m[k]||0;}
  if(fresh){R.hitAt=now;const steps=C.CC_DR||[1,.6,.3];if(R.n>=steps.length&&now>=R.immuneUntil){R.immuneUntil=now+(C.CC_IMMUNE??4);R.n=0;R.winAt=-99;}}
 };
 // ---- 매직 쉴드: 미리 구운 그림 1장 (매 프레임 그라디언트 생성 없음)
 const SH=(()=>{const S=128,c=document.createElement('canvas');c.width=c.height=S;const g=c.getContext('2d'),r=S/2;
  const gr=g.createRadialGradient(r,r,r*.55,r,r,r*.98);gr.addColorStop(0,'rgba(120,200,255,0)');gr.addColorStop(.7,'rgba(120,200,255,.18)');gr.addColorStop(.92,'rgba(170,230,255,.75)');gr.addColorStop(1,'rgba(170,230,255,0)');
  g.fillStyle=gr;g.beginPath();g.arc(r,r,r,0,6.283);g.fill();
  // 육각 무늬
  g.save();g.beginPath();g.arc(r,r,r*.93,0,6.283);g.clip();g.strokeStyle='rgba(190,235,255,.22)';g.lineWidth=1.4;const hs=12;
  for(let row=-6;row<=6;row++)for(let col=-6;col<=6;col++){const x=r+col*hs*1.5,y=r+row*hs*1.732+(col&1?hs*.866:0);g.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3;g.lineTo(x+Math.cos(a)*hs*.92,y+Math.sin(a)*hs*.92);}g.closePath();g.stroke();}
  g.restore();
  // 위쪽 하이라이트
  const hl=g.createRadialGradient(r*.7,r*.55,0,r*.7,r*.55,r*.45);hl.addColorStop(0,'rgba(255,255,255,.35)');hl.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=hl;g.beginPath();g.arc(r,r,r*.9,0,6.283);g.fill();
  return c;})();
 window.WDMagicShieldImg=SH;
 // 12/10 동네주민 축복(매직 쉴드) 받은 유닛: 월보 몹과 같은 쉴드 그림
 // 12/10 매직 쉴드 받은 유닛(동네주민 축복 / 제물보스 중 동네주민 유닛): 월보 몹과 같은 쉴드, 실제 그림(발~머리) 가운데에 맞춤
 const BB=new Map();
 function opaque(im){let r=BB.get(im);if(r)return r;try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);const d=q.getImageData(0,0,c.width,c.height).data;let t=c.height,l=c.width,rr=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>40){if(y<t)t=y;if(y>b)b=y;if(x<l)l=x;if(x>rr)rr=x;}r={t,b,l,r:rr};}catch(e){r=null;}BB.set(im,r);return r;}
 function body(T,S,x,y,sx,sy){try{if(S&&S.v2&&S.img&&S.fb){const V=S.v2,B=opaque(S.img);if(B){const kx=V.k*V.mx*sx,ky=V.k*V.my*sy,flip=S.flip?-1:1,cx=x+V.dx*flip*Math.abs(sx)+((B.l+B.r)/2-S.fb.cx)*kx*flip,top=y+V.dy*Math.abs(sy)+(B.t-S.fb.foot)*ky,bot=y+V.dy*Math.abs(sy)+(B.b-S.fb.foot)*ky;return{cx,cy:(top+bot)/2,h:bot-top,w:(B.r-B.l)*Math.abs(kx)};}}}catch(e){}return{cx:x,cy:y-UNIT_H*.5*sy,h:UNIT_H*sy,w:UNIT_H*.8*sx};}
 const on=T=>T&&!T.stored&&((T.blessT>0&&T.blessCut>=1)||(G.omShieldAll&&T.side==='partner'));
 if(typeof drawUnitFx==='function'){const bu=drawUnitFx;drawUnitFx=function(T,S,x,y,sx,sy,ghost){const r=bu.apply(this,arguments);try{if(!ghost&&on(T)&&!window.WDRangerUlt?.busy?.(T)){const b=body(T,S,x,y,sx,sy),now=G.t,age=now-(T.shieldAt??-9),pop=age>=0&&age<.35?1-age/.35:0,a=.6+.15*Math.sin(now*9)+.3*pop,rad=(T._shR=Math.min(T._shR||1e9,Math.max(30,Math.max(b.h,b.w)*.5+8)))*(1+.12*pop);const ga=ctx.globalAlpha,op=ctx.globalCompositeOperation;ctx.globalAlpha=ga*Math.min(1,a);ctx.globalCompositeOperation='lighter';ctx.drawImage(SH,b.cx-rad,b.cy-rad,rad*2,rad*2);ctx.globalAlpha=ga;ctx.globalCompositeOperation=op;}}catch(e){}return r;};}
 if(typeof drawMob!=='function')return;
 const base=drawMob;
 drawMob=function(m){const r=base.apply(this,arguments);try{
  const R=m._ccRes;if(!R||m.dead)return r;const now=G.t,imm=now<R.immuneUntil,hitAge=now-R.hitAt,flash=hitAge>=0&&hitAge<.35?1-hitAge/.35:0;
  const a=imm?.75+.15*Math.sin(now*9):.22+.6*flash;if(a<=.01)return r;
  const sz=(MOBS[m.type]?.size||40)*(m.wbElite?1.25:1),rad=sz*.78*(1+.08*flash),cx=m.x,cy=m.y-sz*.5;
  const ga=ctx.globalAlpha,op=ctx.globalCompositeOperation;ctx.globalAlpha=ga*Math.min(1,a);ctx.globalCompositeOperation='lighter';ctx.drawImage(SH,cx-rad,cy-rad,rad*2,rad*2);ctx.globalAlpha=ga;ctx.globalCompositeOperation=op;   // 12/09 최적화: save/restore 없이 값만 되돌림
 }catch(e){}return r;};
})();
