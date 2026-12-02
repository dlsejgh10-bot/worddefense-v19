/* Original A/B skill art; the previously made narrow comet is now the basic archer shot. */
(() => {
  'use strict';
  const P=window.P3,api=window.WDSkillVFX,Ref=window.WDCometReferenceArt,glows=new Map();
  const colors=['#9beaff','#ff8b4c','#5da8ff','#9cecff','#ffdc52','#80e4ba','#d5ad78','#b0e15a','#ffe589','#bc8cff'];
  const stats={activeContacts:0,rhythmContacts:0,launches:0};
  const golden='#ffdb70',white='#fffdf2',tau=Math.PI*2;
  const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x);};
  function glow(x,y,r,color,a){if(a<=0||r<=0)return;let im=glows.get(color);if(!im){im=document.createElement('canvas');im.width=im.height=128;const g=im.getContext('2d'),gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,color);gr.addColorStop(.2,color+'c0');gr.addColorStop(1,color+'00');g.fillStyle=gr;g.fillRect(0,0,128,128);glows.set(color,im);}ctx.save();ctx.globalAlpha*=Math.max(0,a);ctx.drawImage(im,x-r,y-r,r*2,r*2);ctx.restore();}
  function star(x,y,r,t,a=1){ctx.save();ctx.translate(x,y);ctx.rotate(t*8);ctx.globalAlpha*=a;ctx.fillStyle=white;ctx.beginPath();for(let i=0;i<8;i++){const an=i*tau/8,rr=i%2?r*.325:r;ctx.lineTo(Math.cos(an)*rr,Math.sin(an)*rr);}ctx.closePath();ctx.fill();ctx.restore();}
  function comet(points,kind,color,t){if(points.length<2)return;const h=points.at(-1),before=points.at(-2),an=Math.atan2(h.y-before.y,h.x-before.x);ctx.save();ctx.globalCompositeOperation='lighter';ctx.lineCap='round';
    for(const[w,a]of(kind==='A'?[[9,.22],[5,.75],[1.8,1]]:[[4.5,.3],[2.2,.85],[.9,1]])){
      for(let i=1;i<points.length;i++){const q=i/(points.length-1);ctx.strokeStyle=a===1?white:color;ctx.globalAlpha=a*q;ctx.lineWidth=w*Math.pow(q,kind==='A'?1.3:1.6);ctx.beginPath();ctx.moveTo(points[i-1].x,points[i-1].y);ctx.lineTo(points[i].x,points[i].y);ctx.stroke();}}
    ctx.globalAlpha=1;glow(h.x,h.y,kind==='A'?17:11,color,.9);
    if(kind==='A')star(h.x,h.y,8,t);else{ctx.translate(h.x,h.y);ctx.rotate(an);ctx.fillStyle=white;ctx.beginPath();ctx.moveTo(7,0);ctx.lineTo(0,-1.8);ctx.lineTo(-5,0);ctx.lineTo(0,1.8);ctx.closePath();ctx.fill();}ctx.restore();
  }
  const scenes=()=>G?(G.originalCometScenes||(G.originalCometScenes=[])):[];
  const shots=new WeakMap(),rhythms=new WeakMap();
  function owner(T){return T._skillOwner||T._skillOwnerT||T;}
  function createA(p){let sc=shots.get(p.T);if(sc)return sc;sc=Ref.make('A',owner(p.T));shots.set(p.T,sc);sc.at=G.t;
    const A=[p.x,p.y],B=u=>{const t=p.tgt&&!p.tgt.dead?p.tgt:{x:p.tx,y:p.ty+10};return[A[0]+(t.x-A[0])*u,A[1]+(t.y-10-A[1])*u];};
    Ref.launch(sc,A,B,1,Math.max(.02,Math.hypot(p.tx-A[0],p.ty-A[1])/(p.sp||1300)));scenes().push(sc);stats.launches++;SFX.approved('cometLaunchA',.24);return sc;
  }
  function contact(T,m){if(!G||!m)return;const rhythm=!!T._rhythmShot;let sc=rhythm?rhythms.get(owner(T)):shots.get(T);
    if(!sc){sc=Ref.make(rhythm?'B':'A',owner(T),T.el);sc.at=G.t;scenes().push(sc);}
    Ref.hit(sc,m.x,m.y-12,rhythm?2:!!T._cometLast,Math.atan2(m.y-T.y,m.x-T.x));
    if(rhythm)stats.rhythmContacts++;else stats.activeContacts++;
    SFX.approved(rhythm?'cometHitB':'cometHitA',rhythm?.38:.34,!!T._cometLast);
  }
  P.S.archer_skill.ground=function(){};P.S.archer_skill.top=function(){};
  P.S.archer.top=function(){};
  const rhythmUpdate=P.S.archer.update;P.S.archer.update=function(t){rhythmUpdate.call(this,.2+(t-.2)*1.2);};
  const nativeRhythm=api.rhythm;api.rhythm=function(T,m){const s=nativeRhythm.apply(this,arguments);if(!s||!m)return s;s.sound=null;s.tr=.075;s.th=.2;s.dur=.65;
    const sc=Ref.make('B',T,T.el),A=[T.x+(m.x<T.x?-20:20),T.y-20];sc.bound=s;sc.at=G.t;rhythms.set(T,sc);scenes().push(sc);
    Ref.charge(sc,A[0],A[1],'B',.09);
    sc.later(90,()=>{const B=u=>[A[0]+(m.x-A[0])*u,A[1]+(m.y-12-A[1])*u];Ref.launch(sc,A,B,2.3,.15);SFX.approved('cometLaunchB',.22);});return s;
  };
  const basics=()=>G?(G.basicCometVisuals||(G.basicCometVisuals=[])):[];
  const nativeFire=fireAttack;fireAttack=function(T,m){const first=G?.projs.length||0,r=nativeFire.apply(this,arguments);
    if(T&&!T._sk&&ROLES[T.role]?.key==='archer')for(let i=first;i<G.projs.length;i++){const p=G.projs[i];if(p.k==='arrow'&&!p.T?._sk&&!p._basicComet){p._basicComet=true;const start={x:p.x,y:p.y},target={x:p.tx,y:p.ty};basics().push({source:owner(T),element:T.el,start,target,at:G.t,dur:Math.max(.02,Math.hypot(target.x-start.x,target.y-start.y)/(p.sp||1)/.8)});}}return r;
  };
  function drawBasic(s){const t=G.t-s.at,q=Math.min(1,t/s.dur),u0=t<s.dur?Math.max(0,q-.42):.58+.42*Math.min(1,(t-s.dur)/.12),points=[];if(u0>=1)return;
    for(let i=0;i<=12;i++){const u=lerp(u0,q,i/12);points.push({x:lerp(s.start.x,s.target.x,u),y:lerp(s.start.y,s.target.y,u)});}ctx.save();ctx.globalAlpha=Math.min(1,Math.max(0,1-(t-s.dur)/.12));comet(points,'B',colors[s.element|0],t);ctx.restore();
  }
  const oldDraw=drawProj6;drawProj6=function(p){
    if(p.k!=='arrow'||ROLES[p.T?.role]?.key!=='archer')return oldDraw.apply(this,arguments);
    if(p.T._sk){createA(p);return;}
    // The separate cosmetic scene runs at80% speed. Native hit timing and sound stay unchanged.
    return;
  };
  const fx=drawFx;drawFx=function(ui){const r=fx.apply(this,arguments);if(!ui){for(const s of scenes())Ref.draw(s);for(const s of basics())drawBasic(s);}return r;};
  const tick=update;update=function(dt){const r=tick.apply(this,arguments);if(G){G.basicCometVisuals=basics().filter(s=>G.t-s.at<s.dur+.12&&G.towers.includes(s.source));for(const s of scenes())Ref.step(s,dt);G.originalCometScenes=scenes().filter(s=>!s.bound?.cancelled&&G.towers.includes(s.source)&&s.age<2.5&&(s.q.length||s.fx.length||s.ps.length));}return r;};
  window.WDShootingStar={contact,stats,reference:'Original HTML Judgment A / Rhythm B',rhythmSpeed:1.2,rhythmImpactRing:false,basicSpeed:.8,basicSoundUnchanged:true,basicCombatSpeedUnchanged:true};
  Object.assign(window.__wd,{fireAttack,drawFx,update});
})();
