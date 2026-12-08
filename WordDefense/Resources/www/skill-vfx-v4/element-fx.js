/* Element impact presentation. Gameplay damage remains in the native combat pipeline. */
(() => {
  'use strict';
  const P=window.P3,fx=window.WDElementFX={},list=()=>G?(G.elementBursts||(G.elementBursts=[])):[];
  function push(k,x,y,R,dur){list().push({k,x,y,R,start:G.t,dur,seed:Math.random()*90});}
  fx.waterHit=(T,m,strong)=>{if(!G||!m)return;push(strong?'water':'waterSoft',m.x,m.y-8,strong?58:15,strong?.52:.22);if(strong)SFX.approved('splash',.5202);};
  fx.fireBurst=m=>{const L=list();if(L.some(b=>b.k==='fire'&&G.t-b.start<.1&&Math.hypot(b.x-m.x,b.y-(m.y-8))<28))return;
    // 화면에 동시에 남는 화상 폭발은 최대 14개: 넘치면 그림만 생략하고 소리·피해는 그대로.
    let n=0;for(const b of L)if(b.k==='fire')n++;if(n<14)push('fire',m.x,m.y-8,70,.62);SFX.approved('fireboom',.3366);};
  fx.freezeStart=m=>{m._iceVisualAt=G.t;SFX.approved('iceCrack',.8);};
  fx.freezeEnd=m=>{push('ice',m.x,m.y-12,46,.48);SFX.approved('iceShatter',1.17);};
  function water(x,y,R,t,D,seed){
    const q=P.cl(t/D),open=P.E.out5(P.cl(t/.085)),fade=(1-q)**1.25;
    const w=R*(.25+.43*open),h=R*.78*open*(1-q*.65);
    ctx.save();ctx.translate(x,y+7);ctx.globalAlpha=fade;ctx.lineJoin='round';ctx.lineCap='round';
    // A filled crown of water and detached droplets; no radial light rays.
    const g=ctx.createLinearGradient(0,-h,0,8);g.addColorStop(0,'#b0f1ff');g.addColorStop(.5,'#54c8ef');g.addColorStop(1,'#248ccf');
    ctx.fillStyle=g;ctx.strokeStyle='#227cab';ctx.lineWidth=1.4;
    ctx.beginPath();ctx.moveTo(-w,3);
    ctx.bezierCurveTo(-w*1.12,-h*.12,-w*1.24,-h*.67,-w*.91,-h*.63);
    ctx.bezierCurveTo(-w*.62,-h*.57,-w*.66,-h*.18,-w*.39,-h*.28);
    ctx.bezierCurveTo(-w*.19,-h*.36,-w*.24,-h*1.08,0,-h);
    ctx.bezierCurveTo(w*.23,-h*.92,w*.08,-h*.28,w*.37,-h*.32);
    ctx.bezierCurveTo(w*.56,-h*.35,w*.74,-h*.85,w*.94,-h*.72);
    ctx.bezierCurveTo(w*1.19,-h*.55,w*.98,-h*.18,w,3);
    ctx.quadraticCurveTo(0,17,-w,3);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='#d5f8ff';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-w*.76,-h*.12);ctx.quadraticCurveTo(-w*.43,-h*.08,-w*.27,-h*.21);ctx.moveTo(w*.12,-h*.17);ctx.quadraticCurveTo(w*.43,-h*.09,w*.72,-h*.2);ctx.stroke();
    for(let i=0;i<7;i++){
      const side=(i-3)/3,vx=side*R*(1.0+.35*P.H(seed+i)),vy=-R*(1.5+.8*P.H(seed+i+17));
      const px=vx*t,py=vy*t+R*2.7*t*t,s=(2.3+2*P.H(seed+i+9))*(1-q*.5);
      ctx.save();ctx.translate(px,py);ctx.rotate(side*.55);ctx.fillStyle='#83ddf7';ctx.strokeStyle='#2c8fbd';ctx.lineWidth=.8;
      ctx.beginPath();ctx.moveTo(0,-s*1.7);ctx.bezierCurveTo(s*1.7,-s*.1,s, s,0,s);ctx.bezierCurveTo(-s,s,-s*1.6,-s*.1,0,-s*1.7);ctx.fill();ctx.stroke();ctx.restore();
    }
    ctx.strokeStyle='#d6f8ff';ctx.lineWidth=1.8*(1-q)+.5;ctx.beginPath();ctx.ellipse(0,5,R*(.27+.5*open),R*(.09+.10*open),0,.1,Math.PI*1.8);ctx.stroke();ctx.restore();
  }
  // 화상 폭발: 미리 구운 불빛 스프라이트로 그림 (그라디언트를 매 프레임 만들지 않음).
  let fireSpr=null;
  function fireSprites(){
    if(fireSpr)return fireSpr;const mk=(stops)=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);for(const [o,col] of stops)r.addColorStop(o,col);g.fillStyle=r;g.fillRect(0,0,128,128);return c;};
    return fireSpr={
      core:mk([[0,'rgba(255,226,150,.95)'],[.3,'rgba(255,160,52,.9)'],[.62,'rgba(236,74,20,.55)'],[1,'rgba(170,24,0,0)']]),
      halo:mk([[0,'rgba(255,140,50,.35)'],[.5,'rgba(220,70,20,.15)'],[1,'rgba(140,20,0,0)']])
    };
  }
  function fire(x,y,R,t,D,seed){
    const S=fireSprites(),q=t/D;if(q>=1)return;
    const out=v=>1-(1-Math.min(1,Math.max(0,v)))**4;
    ctx.save();ctx.globalCompositeOperation='source-over';
    // 바닥 충격 링 (얇은 타원 하나)
    const rq=out(t/.22),rf=(1-Math.min(1,t/.4));
    if(rf>0){ctx.globalAlpha=rf*.55;ctx.strokeStyle='#e8742c';ctx.lineWidth=1.5+3*rf;ctx.beginPath();ctx.ellipse(x,y+10,R*(.2+.5*rq),R*(.08+.2*rq),0,0,Math.PI*2);ctx.stroke();}
    // 본 폭발: 순간 확 커졌다 줄어드는 불덩이
    const open=out(t/.1),fade=(1-q)**1.4,core=R*(.28+.5*open)*(1-.35*q);
    ctx.globalAlpha=fade*.7;ctx.drawImage(S.halo,x-core*1.3,y-core*1.3-6,core*2.6,core*2.6);
    ctx.globalAlpha=fade*.85;ctx.drawImage(S.core,x-core,y-core-6-q*14,core*2,core*2);
    
    // 불씨: 한 번의 stroke 로 묶어서 그림
    const ef=(1-q)**1.2;if(ef>0){ctx.globalAlpha=ef*.8;ctx.strokeStyle='#ffb85a';ctx.lineWidth=1.8;ctx.lineCap='round';ctx.beginPath();
      for(let i=0;i<11;i++){const h=Math.sin((seed+i)*12.9898)*43758.5453,rnd=h-Math.floor(h),a=-Math.PI*(.08+.84*((i+rnd)/11)),sp=R*(1.4+1*rnd),tt=Math.min(t,.55),ex=x+Math.cos(a)*sp*tt,ey=y-6+Math.sin(a)*sp*tt+R*2.2*tt*tt,vx=Math.cos(a)*sp,vy=Math.sin(a)*sp+R*4.4*tt,l=.035;ctx.moveTo(ex,ey);ctx.lineTo(ex-vx*l,ey-vy*l);}
      ctx.stroke();}
    ctx.restore();
  }
  function ice(x,y,R,t,D,seed){
    const q=P.cl(t/D),open=P.E.out5(P.cl(t/.16)),fade=(1-q)**1.3;ctx.save();ctx.globalCompositeOperation='screen';P.bloom(x,y,R*.55,'#92ddff',fade*.65);
    for(let i=0;i<13;i++){
      const a=i/13*Math.PI*2+P.H(seed+i)*.15,r=R*(.4+.6*P.H(seed+i+7))*open,px=x+Math.cos(a)*r,py=y+Math.sin(a)*r*.65-t*22+t*t*50,sz=(4+R*.065*P.H(seed+i+15))*fade;
      ctx.save();ctx.translate(px,py);ctx.rotate(a+q*2);ctx.fillStyle=`rgba(166,230,255,${fade*.85})`;ctx.strokeStyle=`rgba(244,254,255,${fade})`;ctx.lineWidth=.8;ctx.beginPath();ctx.moveTo(-sz*.5,sz);ctx.lineTo(-sz*.7,-sz*.35);ctx.lineTo(sz*.1,-sz*1.5);ctx.lineTo(sz*.6,sz*.25);ctx.closePath();ctx.fill();ctx.stroke();ctx.restore();
    }ctx.restore();
  }
  fx.drawIceImpact=(x,y,R,t,layer)=>{if(t<0||t>1)return;if(layer==='ground'){P.ringGlow(x,y,R*P.E.out5(P.cl(t/.22)),.62,2,'#b8eeff',(1-P.cl(t/.5))*.8);return;}ice(x,y-12,R,t,.85,37);};
  const contactColours=['#d8d2c8','#f39b55','#67bada','#b5e6ee','#ffe382','#a3dbcd','#bb9468','#93bd79','#f0dfa7','#b394cb'];
  const contactSounds=[null,'sizzle','wsplash','frost','pajik','hWind','hEarth','hPoison','hLight','hDark'];
  fx.impact=(T,m)=>{
    if(!G||!T||!m)return;m._elementImpactAt=G.t;m._elementImpactEl=T.el;
    // Native per-attribute hit recipes, independent of class/skill voice suppression.
    const sound=contactSounds[T.el];if(sound)SFX.skillShot(sound,ROLES[T.role]?.key==='mage'&&!T._sk&&!T._mageShot?1.3:1);
    list().push({k:'contact',el:T.el,x:m.x,y:mobCY13(m),start:G.t,dur:.13,seed:(m.id||1)*17+(T.id||0)});
  };
  fx.drawContact=(c,el,x,y,t,seed=1)=>{
    if(el===5||el===8)return; // Original native impact renderer restored for wind/light.
    if(t<0||t>=.13)return;const q=t/.13,e=1-(1-q)**3,f=(1-q)**1.4,col=contactColours[el]||contactColours[0];
    c.save();c.translate(x,y);c.globalAlpha=f*.85;c.strokeStyle=col;c.fillStyle=col;c.lineWidth=1.25;c.lineCap='butt';
    const line=(pts)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.stroke();};
    const chip=(x,y,r)=>{c.beginPath();c.moveTo(x-r,y);c.lineTo(x,y-r*1.5);c.lineTo(x+r*.6,y+r*.4);c.lineTo(x-r*.4,y+r*.6);c.closePath();c.fill();};
    if(el===4){ // Two offset fractures, never evenly spaced petals or a radial icon.
      const r=3+9*e;line([[-r-2,4],[-r+2,-1],[-4,1],[0,-7],[3,-4]]);line([[4,5],[8,1],[7,-3],[r+5,-8]]);
      c.strokeStyle='#fff8da';c.lineWidth=.65;line([[-r,3],[-4,0],[0,-6]]);
    }else if(el===1){for(let i=0;i<3;i++){const x=(i-1)*(4+5*e),y=-e*(5+i*3);chip(x,y,1.7*(1-q));}}
    else if(el===2){c.beginPath();c.ellipse(0,4,4+10*e,1+3*e,0,.25,2.7);c.stroke();for(let i=0;i<2;i++){c.beginPath();c.ellipse((i?1:-1)*(5+7*e),-7*e,1.1,2*(1-q),i?.4:-.5,0,6.283);c.fill();}}
    else if(el===3){for(let i=0;i<3;i++)chip((i-1)*(3+7*e),-3-(i%2?9:3)*e,2*(1-q));}
    else if(el===5){for(let i=0;i<2;i++){c.beginPath();c.moveTo(-9-5*e,3+i*4);c.quadraticCurveTo(1,-8-i*3,10+5*e,-3-i*3);c.stroke();}}
    else if(el===6){for(let i=0;i<3;i++)chip((i-1)*(4+6*e),3-8*e+(i%2)*3,2.2*(1-q));}
    else if(el===7){for(let i=0;i<2;i++){c.beginPath();c.arc((i?1:-1)*(3+4*e),-4*e-i*3,1.4+e,0,6.283);c.stroke();}}
    else if(el===8){line([[-8-5*e,2],[9+4*e,-3]]);c.globalAlpha=f*.55;line([[1,-7-e*3],[-1,6+e*3]]);}
    else if(el===9){for(let i=0;i<2;i++){c.beginPath();c.moveTo(-7+i*8,5);c.quadraticCurveTo(-1+i*8,-4,5+i*5,-7-4*e);c.stroke();}}
    else {line([[-6-4*e,3],[-2,-2]]);line([[3,1],[7+3*e,-5]]);}
    c.restore();
  };
  // Supersede the old large repeated impact flowers; damage numbers remain native.
  const originalHit13=drawHit13;
  drawHit13=function(){HIT13=HIT13.filter(h=>h.el===5||h.el===8);return originalHit13();};
  fx.drawBurn=(m,sp,bob,appear)=>{
    const x=m.x,y=m.y+5+bob,w=Math.min(23,sp.w*.56),h=Math.min(17,sp.h*.38);ctx.save();
    for(let i=0;i<3;i++){
      const ph=(G.t*2.5+i*.31+(m.id||0)*.07)%1,k=Math.sin(ph*Math.PI),cx=x+(i-1)*w*.44,cy=y-1,hf=h*(.55+.45*k),ww=2.2+k*.65;
      ctx.globalAlpha=.52+.16*k;ctx.fillStyle=i===1?'#ffc064':'#f2873e';ctx.beginPath();ctx.moveTo(cx-ww,cy);
      ctx.bezierCurveTo(cx-ww*1.5,cy-hf*.35,cx+ww*.75,cy-hf*.65,cx+Math.sin(ph*5+i)*ww*.45,cy-hf);ctx.bezierCurveTo(cx+ww*.15,cy-hf*.55,cx+ww*1.3,cy-hf*.22,cx+ww,cy);ctx.closePath();ctx.fill();
    }
    const ph=(G.t*1.7+(m.id||0)*.13)%1;ctx.globalAlpha=.45*Math.sin(ph*Math.PI);ctx.fillStyle='#f4cc83';ctx.fillRect(x+Math.sin(m.id||0)*w*.4,y-7-ph*12,1,1.7);ctx.restore();
  };
  const freezeOld=drawFreeze10;drawFreeze10=function(m,sp,bob,appear){
    if(!m.freezeT)return;const x=m.x,y=m.y+6+bob,w=Math.max(17,sp.w*.60),h=Math.max(25,sp.h*1.03),age=Math.max(0,G.t-(m._iceVisualAt??G.t)),enter=P.E.out5(P.cl(age/.13));
    ctx.save();ctx.translate(x,y);ctx.scale(enter||.01,enter||.01);
    const g=ctx.createLinearGradient(-w,-h,w,0);g.addColorStop(0,'rgba(227,251,255,.55)');g.addColorStop(.4,'rgba(89,185,235,.14)');g.addColorStop(1,'rgba(72,146,210,.32)');ctx.fillStyle=g;ctx.strokeStyle='rgba(182,237,255,.95)';ctx.lineWidth=1.6;
    ctx.beginPath();ctx.moveTo(-w*.86,0);ctx.lineTo(-w,-h*.63);ctx.lineTo(-w*.46,-h*.88);ctx.lineTo(-w*.18,-h*1.08);ctx.lineTo(w*.25,-h*.94);ctx.lineTo(w*.8,-h*.66);ctx.lineTo(w*.95,-h*.22);ctx.lineTo(w*.68,2);ctx.closePath();ctx.fill();ctx.stroke();
    ctx.strokeStyle='rgba(236,253,255,.82)';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(-w,-h*.63);ctx.lineTo(-w*.25,-h*.51);ctx.lineTo(-w*.18,-h*1.08);ctx.moveTo(-w*.25,-h*.51);ctx.lineTo(w*.45,-h*.30);ctx.lineTo(w*.8,-h*.66);ctx.moveTo(w*.45,-h*.30);ctx.lineTo(w*.68,2);ctx.stroke();
    ctx.strokeStyle='rgba(57,121,169,.65)';ctx.beginPath();ctx.moveTo(0,-h*.7);ctx.lineTo(-w*.12,-h*.43);ctx.lineTo(w*.17,-h*.25);ctx.lineTo(w*.05,-h*.05);ctx.stroke();ctx.restore();
  };
  const drawOld=drawFx;drawFx=function(ui){drawOld(ui);if(ui||!G)return;G.elementBursts=list().filter(b=>G.t-b.start<b.dur);for(const b of list()){const t=G.t-b.start;if(t<0)continue;if(b.k==='contact')fx.drawContact(ctx,b.el,b.x,b.y,t,b.seed);if(b.k==='water')water(b.x,b.y,b.R,t,b.dur,b.seed);if(b.k==='waterSoft'){const q=P.cl(t/b.dur);P.ringGlow(b.x,b.y+4,4+b.R*P.E.out3(q),.45,.8,'#a6e5f1',(1-q)*.32);}if(b.k==='fire')fire(b.x,b.y,b.R,t,b.dur,b.seed);if(b.k==='ice')ice(b.x,b.y,b.R,t,b.dur,b.seed);}ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';};
  window.WDSkillVFX.waterHit=fx.waterHit;
  // Thin angular electrical arcs. No brown outline, tubular body or rounded rope.
  drawCh13=function(){
    const now=nowMs();CHS13.length=0;
    CH13=CH13.filter(c=>{
      const p=c.fq??(now-c.t0)/Math.max(CHLIFE10,165);if(p>=1)return false;if(p<0)return true;
      if(c.a){c.x0=c.a.x;c.y0=c.a.y-12;}if(c.b){c.x1=c.b.x;c.y1=c.b.y-12;}
      const fade=p<.18?1:((1-p)/.82)**1.4,x1=c.x1,y1=c.y1;
      const dx=x1-c.x0,dy=y1-c.y0,d=Math.hypot(dx,dy)||1,n=Math.max(3,Math.min(7,Math.ceil(d/24))),pts=[[c.x0,c.y0]],fr=Math.floor((now-c.t0)/75);
      for(let i=1;i<n;i++){const q=(i+(hsh(c.sd+i*13)-.5)*.32)/n,j=(i%2?1:-1)*Math.min(d*.17,6+7*hsh(c.sd+i*29+fr*7));pts.push([c.x0+dx*q-dy/d*j,c.y0+dy*q+dx/d*j]);}pts.push([x1,y1]);
      ctx.save();ctx.lineCap='butt';ctx.lineJoin='miter';ctx.miterLimit=3;ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
      ctx.globalAlpha=.12*fade;ctx.strokeStyle='#ffe76b';ctx.lineWidth=5;ctx.stroke();
      ctx.globalAlpha=.9*fade;ctx.strokeStyle='#ffda45';ctx.lineWidth=2;ctx.stroke();
      ctx.globalAlpha=fade;ctx.strokeStyle='#fff9d7';ctx.lineWidth=.8;ctx.stroke();
      if(d>35){const v=pts[Math.max(1,Math.floor(n/2))],side=c.sd%2<1?1:-1;ctx.globalAlpha=.65*fade;ctx.strokeStyle='#ffe978';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(v[0],v[1]);ctx.lineTo(v[0]+dx/d*5-dy/d*side*6,v[1]+dy/d*5+dx/d*side*6);ctx.lineTo(v[0]+dx/d*12-dy/d*side*4,v[1]+dy/d*12+dx/d*side*4);ctx.stroke();}
      ctx.restore();return true;
    });
  };
  Object.assign(window.__wd,{drawFx});
})();
