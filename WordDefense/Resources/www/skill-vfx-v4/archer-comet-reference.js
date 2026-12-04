/* Original A/B skill art. Ordinary archer arrows keep their original native renderer. */
(() => {
  'use strict';
  const P=window.P3,api=window.WDSkillVFX,Ref=window.WDCometReferenceArt;
  const stats={activeContacts:0,rhythmContacts:0,launches:0};
  const scenes=()=>G?(G.originalCometScenes||(G.originalCometScenes=[])):[];
  const shots=new WeakMap(),rhythms=new WeakMap();
  function owner(T){return T._skillOwner||T._skillOwnerT||T;}
  function archerMuzzle(T,target){const q={x:T.x,y:T.y,__spr:{nm:'t5_12',flip:target?target.x<T.x:T.face<0,H:340}};try{return P.sprPt(q,325,210);}catch(_){return{x:T.x+(q.__spr.flip?-14:14),y:T.y-38};}}
  function createA(p){let sc=shots.get(p.T);if(sc)return sc;sc=Ref.make('A',owner(p.T),p.T.el);shots.set(p.T,sc);sc.at=G.t;sc.sparkScale=.8;
    const muzzle=archerMuzzle(owner(p.T),p.tgt),A=[muzzle.x,muzzle.y],B=u=>{const t=p.tgt&&!p.tgt.dead?p.tgt:{x:p.tx,y:p.ty+10};return[A[0]+(t.x-A[0])*u,A[1]+(t.y-10-A[1])*u];};
    Ref.launch(sc,A,B,1,Math.max(.02,Math.hypot(p.tx-A[0],p.ty-A[1])/(p.sp||1300)));scenes().push(sc);stats.launches++;SFX.approved('cometLaunchA',.276);return sc;
  }
  function contact(T,m){if(!G||!m)return;const rhythm=!!T._rhythmShot;let sc=rhythm?rhythms.get(owner(T)):shots.get(T);
    if(!sc){sc=Ref.make(rhythm?'B':'A',owner(T),T.el);sc.at=G.t;if(!rhythm)sc.sparkScale=.8;scenes().push(sc);}
    Ref.hit(sc,m.x,m.y-12,rhythm?2:!!T._cometLast,Math.atan2(m.y-T.y,m.x-T.x));
    if(rhythm)stats.rhythmContacts++;else stats.activeContacts++;
    SFX.approved(rhythm?'cometHitB':'cometHitA',rhythm?.38:.391,!!T._cometLast);
  }
  const nativeJudgmentTop=P.S.archer_skill.top;P.S.archer_skill.top=function(t){if(this.shadow)return nativeJudgmentTop.call(this,t);}; // Preserve the native dark echo and wing layers.
  P.S.archer.top=function(){};
  const rhythmUpdate=P.S.archer.update;P.S.archer.update=function(t){rhythmUpdate.call(this,.2+(t-.2)*1.2);};
  const nativeRhythm=api.rhythm;api.rhythm=function(T,m){const s=nativeRhythm.apply(this,arguments);if(!s||!m)return s;s.sound=null;s.tr=.075;s.th=.2;s.dur=.65;
    const sc=Ref.make('B',T,T.el),A=[T.x+(m.x<T.x?-20:20),T.y-20];sc.bound=s;sc.at=G.t;rhythms.set(T,sc);scenes().push(sc);
    Ref.charge(sc,A[0],A[1],'B',.09);
    sc.later(90,()=>{const B=u=>[A[0]+(m.x-A[0])*u,A[1]+(m.y-12-A[1])*u];Ref.launch(sc,A,B,2.3,.15);SFX.approved('cometLaunchB',.22);});return s;
  };
  const oldDraw=drawProj6;drawProj6=function(p){
    if(p.k==='arrow'&&p.T?._sk&&ROLES[p.T.role]?.key==='archer'){createA(p);return;}
    if(p.T&&!p.T._sk&&!p.T._rhythmShot){
      const angle=p.ang??Math.atan2(p.ty-p.y,p.tx-p.x);ctx.save();ctx.translate(p.x,p.y);ctx.rotate(angle);ctx.scale(1.1,.9);ctx.rotate(-angle);ctx.translate(-p.x,-p.y);
      try{return oldDraw.apply(this,arguments);}finally{ctx.restore();}
    }
    return oldDraw.apply(this,arguments);
  };
  const fx=drawFx;drawFx=function(ui){const r=fx.apply(this,arguments);if(!ui){for(const s of scenes())Ref.draw(s);}return r;};
  const tick=update;update=function(dt){const r=tick.apply(this,arguments);if(G){for(const s of scenes())Ref.step(s,dt);G.originalCometScenes=scenes().filter(s=>!s.bound?.cancelled&&G.towers.includes(s.source)&&s.age<2.5&&(s.q.length||s.fx.length||s.ps.length));}return r;};
  window.WDShootingStar={contact,stats,reference:'Original HTML Judgment A / Rhythm B',rhythmSpeed:1.2,rhythmProjectileSpeed:1.44,rhythmProjectileSpeedMultiplier:1.2,rhythmProjectileThin:.9,basicLength:1.1,basicThickness:.9,rhythmImpactRing:false,basicRestored:true,basicOriginalDelegate:true,basicSoundUnchanged:true,basicCombatSpeedUnchanged:true,judgmentSound:1.15,judgmentMuzzle:archerMuzzle,wingsRestored:true,judgmentSparkScale:.8};
  Object.assign(window.__wd,{fireAttack,drawFx,update});
})();
