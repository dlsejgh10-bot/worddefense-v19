/* Approved passive renderers, attached to native procs. No rolls, damage or crowd control here. */
(() => {
  'use strict';
  const P=window.P3,api=window.WDSkillVFX,SK=window.__wd.WD_SKILL;
  const mageScenes=new WeakMap(),isolationLockHold=.4,isolationCueLife=isolationLockHold+.32;
  SFX.preloadSample('minerEruptionImpact');SFX.preloadSample('minerGroundImpact');
  const list=()=>G?(G.passiveVfxV4||(G.passiveVfxV4=[])):[];
  const cp=m=>({...m}),near=(x,y,r)=>G.mobs.filter(m=>!m.dead&&Math.hypot(m.x-x,m.y-y)<=r);
  const models={warrior:'native_passive_pose',zone:'native_passive_pose',buffer:'native_passive_pose',debuffer:'native_passive_pose',rapid:'ranger',archer:'archer',sniper:'sniper',miner:'miner_passive_death',artillery:'artillery',mage:'mage',merchant:'merchant'};
  P.S.native_passive_pose={dur:.30,update(){},ground(){},top(){}};
  function passive(T,key,m,options={}) {
    if(!api.ready||!G||!T||!models[key]||(!m&&!['miner','merchant'].includes(key)))return false;
    const model=P.S[models[key]],s=Object.assign(Object.create(model),{key,source:T,T:cp(T),start:G.t,dur:model.dur,targets:[]});
    const CT=s.T,point=m?cp(m):cp(T),live=near(T.x,T.y,trange(T));
    if(key==='rapid'){
      const targetRefs=options.targets||[m];
      Object.assign(s,{M:{x:T.x+(point.x<T.x?-27:27),y:T.y-3},targetRefs,tg:targetRefs.map(cp)});
      s.followTargets=function(){this.targetRefs.forEach((m,i)=>{this.tg[i].x=m.x;this.tg[i].y=m.y;});};
    }
    if(key==='archer')Object.assign(s,{B:{x:T.x-22,y:T.y-10},N:point,V:cp(T._rhythmVictim||m),t1:-.2,t2:0,tc:0,tr:.10,th:.20,soundAt:.20,sound:'holyHit'});
    if(key==='sniper'){
      const M={x:T.x+(point.x<T.x?-40:40),y:T.y-6},dx=point.x-M.x,dy=point.y-M.y,d=Math.hypot(dx,dy)||1,u={x:dx/d,y:dy/d};
      const pm=live.map(m=>({m:cp(m),al:(m.x-M.x)*u.x+(m.y-M.y)*u.y})).filter(p=>p.al>=0&&p.al<=SK.V.sniper.len&&Math.abs((p.m.x-M.x)*u.y-(p.m.y-M.y)*u.x)<=11+(p.m.r||12));
      Object.assign(s,{M,N:point,u,Lr:SK.V.sniper.len,pm,shots:[-10,-9,-8,0],tc:-.3,dur:.65,soundAt:0,sound:'bang'});
    }
    if(key==='miner')Object.assign(s,{R:ROLES[T.role].range*(T.areaMult||1),vs:near(T.x,T.y,ROLES[T.role].range*(T.areaMult||1)).map(cp),ti:.14,actorDur:.46,HG:175,fl:point.x<T.x,soundAt:.14,sound:'minerCrush'});
    if(key==='artillery'){
      const flight=options.flight??T._dudTiming?.flight??Math.max(.35,Math.hypot(point.x-T.x,point.y-T.y)/(ROLES[T.role].speed||430));
      const fuse=options.fuse??T._dudTiming?.fuse??1;
      Object.assign(s,{Bp:{x:point.x,y:point.y},mz:{x:T.x+(point.x<T.x?-26:26),y:T.y-10},tf:0,tl:flight,tb:flight+fuse,vic:near(point.x,point.y,SK.V.artillery.dudR).map(cp),dur:flight+fuse+1,soundAt:flight+fuse,sound:'burst2'});
    }
    if(key==='mage')Object.assign(s,{tg:[point],st:[],C:{x:point.x,y:point.y-10},S0:{x:T.x-16,y:T.y-36},tc:0,tl:0,tb:options.flight??Math.max(.12,Math.hypot(point.x-T.x,point.y-T.y)/(ROLES[T.role].speed||430)),dur:1.2});
    if(key==='artillery'){
      const approvedTop=model.top,approvedGround=model.ground;
      s.top=function(t){
        if(t>=this.tb){approvedTop.call(this,t);return;}
        const f=this.T.face||1;
        if(t>=this.tf&&t<this.tf+.07){const q=(t-this.tf)/.07;P.streak(this.mz.x,this.mz.y,this.mz.x+f*16*(1-q),this.mz.y-2,3*(1-q),'#ffcd74',1-q,'#fff4d6');}
        if(t<this.tf)return;
        let x,y,spin=0;
        if(t<this.tl){const q=P.cl((t-this.tf)/(this.tl-this.tf));x=this.mz.x+(this.Bp.x-this.mz.x)*q;y=this.mz.y+(this.Bp.y-5-this.mz.y)*q-46*Math.sin(q*Math.PI);spin=q*4;}
        else {const age=t-this.tl,q=P.cl(age/(this.tb-this.tl));x=this.Bp.x+f*(-5+5*P.E.out3(q));const h=age<.22?9*Math.sin(age/.22*Math.PI):age<.40?4*Math.sin((age-.22)/.18*Math.PI):0;y=this.Bp.y-5-h;spin=age*11*Math.max(0,1-q);}
        // Preserve the approved pointed metal shell; the small bounce is motion only.
        P.S.artillery0.shell(x,y,spin,.85,t>=this.tl&&Math.sin(t*43)>.5?1:0);
        if(t>=this.tl){const pulse=.65+.35*Math.sin(t*43);P.bloom(x-6,y-4,3.5,'#ffd17c',pulse*.65);}

      };
      s.ground=function(t){if(t>=this.tb)approvedGround.call(this,t);};
    }
    if(key==='mage'){
      const originalTop=model.top;s.ground=()=>{};
      s.top=function(t){
        if(this.impacted){originalTop.call(this,t);return;}
        const p=this.projectile;if(!p||p.done)return;
        // Draw the archived original orb, bolt and trail at the real native projectile.
        // Only the trajectory/time adapter changes; the approved drawing method stays intact.
        const history=(p.trail||[]).map(v=>Array.isArray(v)?{x:v[0],y:v[1]}:v).concat({x:p.x,y:p.y});
        const q=Math.max(.001,Math.min(.999,p.d0?1-Math.hypot(p.tx-p.x,p.ty-p.y)/p.d0:.5));
        const view=Object.assign(Object.create(this),{tl:0,tb:1,tg:[],st:[]});
        view.op=u=>{const n=history.length-1,k=Math.max(0,Math.min(1,1-(q-u)/.36))*n,i=Math.min(n,Math.floor(k)),a=history[i],b=history[Math.min(n,i+1)],f=k-i;return{x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f};};
        originalTop.call(view,q);
      };
    }
    if(key==='sniper'){s.top=()=>{};s.ground=()=>{};}
    if(key==='rapid'){
      const volley=options.volley;s.volley=volley;s.sound=null;s.update=()=>{};
      s.dur=volley?volley.firstShot+s.targetRefs.length*volley.shotGap+1:1;
      if(volley)volley.scene=s;
      // The native volley still owns muzzle, tracer, hit effects and audio.
      s.top=()=>{};
    }
    if(key==='merchant')Object.assign(s,{O:{x:T.x,y:T.y-30},gy:T.y+16,tn:-10,tp:.12,soundAt:.12,sound:'coinChime'});
    if(key==='miner'){
      const event=T._minerEruption;
      if(!event)return false;
      s.eruption=event;s.sound=null;s.update=()=>{};s.start=event.start;
      s.ti=event.landAt-event.start;s.dur=s.ti+2/(window.WDMinerPassiveStyle?.speed||1.5);s.actorDur=s.ti+.88/1.5;
      const paint=front=>()=>{
        if(!event.landed)return;
        const style=window.WDMinerPassiveStyle,age=(G.t-event.landedAt)*style.speed,scale=event.radius*style.scale/165;
        ctx.save();ctx.translate(event.origin.x,event.origin.y+4);ctx.scale(scale,scale);
        style.draw(ctx,style.index,age,0,0,front,s.shadow?9:s.source.el);ctx.restore();
      };
      s.ground=paint(false);s.top=paint(true);
    }
    if(['sniper','artillery','mage'].includes(key))s.actorDur=.30;
    if(['warrior','zone','buffer','debuffer'].includes(key))s.actorDur=.30;
    CT.face=point.x<T.x?-1:1;
    list().push(s);return true;
  }
  api.passive=passive;
  api.passiveSnapshot=()=>list().map(s=>({key:s.key,t:G.t-s.start,dur:s.dur}));
  const oldRhythm=api.rhythm;
  api.rhythm=(T,m)=>{if(!m)return oldRhythm(T);if(!passive(T,'archer',m))return null;const s=list().at(-1);s.followTargets=function(){this.N.x=m.x;this.N.y=m.y;if(this.cancelled){this.dur=0;this.sound=null;}};return s;};
  const oldFire=fireAttack;
  fireAttack=function(T,m){
    if(!T||T._sk||(T._dk2&&!T._mageShot)||(T._noPassiveProc&&!T._mageShot)||!G)return oldFire(T,m);
    const key=ROLES[T.role]?.key,n=G.projs.length,nf=G.fx.length,nz=G.zones.length,ready=key==='rapid'&&T.hsReady,counts=[T.shotN||0,T.crN||0,T.dudN||0,T.mstN||0];
    const muzzleStart=MUZ11.length,impactStart=SNP13.length;
    const isolated=key==='sniper'&&SK.psLv(T)>0&&window.WDSniperIsolation?.qualifies(m);
    const result=oldFire(T,m);
    if(isolated){
      let fired=false;
      for(const f of G.fx.slice(nf))if(f.k==='line'){f.col='#671f35';f.el=0;f.sniperFourth=true;f.sniperIsolation=true;fired=true;}
      if(fired){
        const cues=G.sniperIsolationTargets||(G.sniperIsolationTargets=[]);
        G.sniperIsolationTargets=cues.filter(s=>s.target!==m&&G.t-s.start<isolationCueLife);
        G.sniperIsolationTargets.push({target:m,point:{x:m.x,y:m.y},start:G.t,el:T.el});
        api.headshotReference?.lock();
      }
    }
    if(key==='rapid'&&!ready&&T.hsReady){T._headshotAim=m;T._headshotReadyAt=G.t;}
    if(key==='sniper'&&T.shotN!==counts[0]){T._sniperLoaded=T.shotN%4===3;if(T._sniperLoaded){T._sniperLoadedAt=G.t;T.skPause=Math.max(T.skPause||0,.14);}}
    let shown=ready?passive(T,'rapid',m,{targets:T._headshotVolley?.targets,volley:T._headshotVolley}):false;
    if(key==='sniper'&&(T.shotN||0)>counts[0]&&T.shotN%4===0)shown=passive(T,key,m);
    if(key==='miner'&&(T.crN||0)>counts[1])shown=passive(T,key,m);
    if(key==='artillery'&&(T.dudN||0)>counts[2])shown=passive(T,key,m);
    if(key==='mage'&&((T.mstN||0)>counts[3]||T._dk2&&T._mageShot))shown=passive(T,key,m);
    if(key==='zone'&&SK.psLv(T)>0&&G.zones.length>nz)passive(T,key,m);
    if(key==='archer'&&list().some(s=>s.source===T&&s.key==='archer'&&G.t-s.start<.01))shown=true;
    if(shown){for(const p of G.projs.slice(n))if(p.T===T||p.T?._skillOwner===T){
        if(key==='mage'){
          const s=list().filter(s=>s.source===T&&s.key==='mage'&&!s.projectile&&!s.impacted).at(-1);
          if(s){s.projectile=p;p._passiveVfx4=1;p._magePassiveOrb=true;p.sp=Math.min(360,Math.max(40,Math.hypot(p.tx-p.x,p.ty-p.y)/.55));s.dur=Infinity;mageScenes.set(p.T,s);}
        }else if(key!=='rapid')p._passiveVfx4=1;
      }
      if(key==='sniper'){for(const f of G.fx.slice(nf))if(f.k==='line'){f.col='#671f35';f.el=0;f.sniperFourth=true;}for(const f of MUZ11.slice(muzzleStart)){f.el=0;f.sniperFourth=true;}for(const f of SNP13.slice(impactStart)){f.el=0;f.sniperFourth=true;}}else if(key==='miner')G.fx=G.fx.filter((f,i)=>i<nf||f.k!=='slam');
    }
    return result;
  };
  const oldHit=hit;
  hit=function(T,m,base){
    const count=T?.hsN||0,wasReady=!!T?.hsReady,was=m&&!m.dead,result=oldHit(T,m,base);
    if(!T||T._sk||(T._dk2&&!T._mageShot)||(T._noPassiveProc&&!T._mageShot)||!m||!G)return result;
    const key=ROLES[T.role]?.key;

    if(key==='sniper'&&!SK.V.sniper.isolationX&&T.shotN%4===0&&was&&T._sniperFourthCueAt!==G.t){T._sniperFourthCueAt=G.t;SFX.approved('sniperFourthHit',.35);}
    if(key==='rapid'&&!wasReady&&T.hsReady){const owner=T._skillOwner||T;owner._headshotAim=m;owner._headshotReadyAt=G.t;}
    if(key==='rapid'&&T._headshotShot){const round=T._headshotVolley?.shots[T._headshotIndex];if(round&&round.impactAt==null){round.impactAt=G.t;round.impactPoint={x:m.x,y:m.y-10};round.impactAngle=Math.atan2(m.y-10-round.ray.y1,m.x-round.ray.x1);api.headshotReference?.hit(round,T);}}
    if(key==='archer'&&was&&m.dead)T._rhythmVictim=cp(m);
    if(key==='mage'&&T._mageShot){const owner=T._skillOwner||T,s=mageScenes.get(T)||list().filter(s=>s.source===owner&&s.key==='mage'&&!s.impacted).at(-1);if(s){if(!s.impacted){s.impacted=true;s.tb=G.t-s.start;s.C={x:s.projectile?.tx??m.x,y:s.projectile?.ty??(m.y-10)};s.tg=[];s.st=[];s.dur=s.tb+.65;}if(!s.tg.some(v=>v.id===m.id))s.tg.push(cp(m));if(m.stunT>0&&s.st.length<2&&!s.st.some(v=>v.id===m.id))s.st.push(cp(m));if(!s.sounded){s.sounded=true;SFX.approved('mageCrack',.83065) /* 12/07 메이지 패시브 타격음 +10% (.755136 → .83065) */;}}}
    return result;
  };
  const oldDusk=api.dusk;api.dusk=function(a,b,col,el,T){const result=oldDusk.apply(this,arguments);if(result&&T&&SK.psLv(T)>0)passive(T,'warrior',findTarget(T,trange(T))||T);return result;};
  const oldGhostAttack=api.ghostAttack;api.ghostAttack=function(T,el,R){const result=oldGhostAttack.apply(this,arguments);if(result)SFX.approved('fearWave2',WDFearWave2.soundGain);return result;};
  const oldFear=window.WDShock;if(oldFear)window.WDShock=function(T,targets){const result=oldFear.apply(this,arguments);if(result)passive(T,'debuffer',targets?.[0]||T);return result;};
  const oldBuff=supBuffFx;supBuffFx=function(T,allies){const result=oldBuff.apply(this,arguments);if(allies.length&&SK.psLv(T)>0)passive(T,'buffer',T);return result;};
  const oldPay=payInterest;
  payInterest=function(){const before=new Map((G?.towers||[]).map(T=>[T,T.dblN||0]));const r=oldPay();for(const [T,n]of before)if((T.dblN||0)>n)passive(T,'merchant');return r;};
  const oldTower=drawTower;
  drawTower=function(T,x,y,sc,ghost,noTag){
    if(ghost||(G.skillVfxV4||[]).some(s=>!s.shadow&&s.source===T&&G.t-s.start<s.dur))return oldTower(T,x,y,sc,ghost,noTag);
    if((G.skillBurstsV4||[]).some(b=>b.key==='duskSingle'&&b.T===T&&G.t-b.start<b.dur))return oldTower(T,x,y,sc,ghost,noTag);
    for(const s of list())if(s.source===T&&T.pend)s.actorDone=true;
    const s=list().filter(s=>s.source===T&&!s.actorDone&&G.t>=s.start&&G.t-s.start<(s.actorDur??s.dur)).at(-1);
    if(!s)return oldTower(T,x,y,sc,ghost,noTag);
    const t=G.t-s.start;Object.assign(s.T,T);P.t=t;s.followTargets?.(t);s.update?.(t);
    if(['rapid','sniper','merchant','mage'].includes(s.key))return oldTower(T,x,y,sc,ghost,noTag);
    if(s.key==='warrior'){s.T._passivePose=null;s.T.__spr={nm:'t5_16',flip:T.face<0,H:262};}
    if(s.key==='archer'&&t>=0&&t<s.th+.2)s.T.__spr={nm:'t5_12',flip:s.N.x<T.x,H:340};
    if(s.key==='miner')s.T.__spr={nm:s.eruption.landed?'t5_14':'t5_6',flip:T.face<0,H:175};
    api.applyOwnPose(s.T,{key:s.key,t,impact:s.key==='miner'&&!s.eruption.landed?Infinity:s.ti});
    if(s.key!=='warrior'&&s.key!=='miner')api.applyPassivePose?.(s.T,s.key,t,s.ti||0);
    if(s.key==='miner'&&s.eruption.landed){
      const age=G.t-s.eruption.landedAt;
      if(age>=0&&age<.1){
        const fade=1-age/.1,dx=Math.sin(age*Math.PI*110)*1.2*fade,dy=Math.sin(age*Math.PI*150)*.55*fade;
        return oldTower(s.T,x+s.T.x-T.x+dx,y+s.T.y-T.y+dy,sc,ghost,noTag);
      }
    }
    return oldTower(s.T,x+s.T.x-T.x,y+s.T.y-T.y,sc,ghost,noTag);
  };
  // Original ranger reticle, now triggered only by a sniper's isolated shot.
  function drawIsolationTarget(m,age,impactAge,el=0){
    const x=m.x,y=m.y-22,E=P.E,targetColour=AURA_COL[el]||EL_RECOLOR[el]||'#fff';
    api.renderElement(0,()=>{ctx.save();ctx.translate(x,y);ctx.scale(.8,.8);ctx.lineCap='round';
      if(impactAge==null){
        const aq=P.cl(age/.15),k=E.out(aq),R=40-18*E.out3(aq);ctx.rotate((1-k)*1.6);ctx.globalAlpha=k;
        for(const [lw,c]of [[7,P.INK],[3.4,targetColour]]){ctx.lineWidth=lw;ctx.strokeStyle=c;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,R,i*1.571+.3,i*1.571+1.27);ctx.stroke();ctx.save();ctx.rotate(i*1.571);ctx.beginPath();ctx.moveTo(R*.55,0);ctx.lineTo(R*1.25,0);ctx.stroke();ctx.restore();}}
      }else if(impactAge<.32){
        const c=P.cl(impactAge/.08),fade=1-P.cl((impactAge-.2)/.12),sc=1.6-.6*E.back(c),R=16*sc;ctx.globalAlpha=fade;
        for(const [lw,col]of [[7,P.INK],[3.4,targetColour]]){ctx.lineWidth=lw;ctx.strokeStyle=col;ctx.beginPath();ctx.arc(0,0,R,0,6.283);ctx.stroke();for(let i=0;i<4;i++){ctx.save();ctx.rotate(i*Math.PI/2);ctx.beginPath();ctx.moveTo(R*.45,0);ctx.lineTo(R*1.5,0);ctx.stroke();ctx.restore();}}
      }ctx.restore();});
  }
  // Short, directional impact streaks; no lingering fire or smoke.
  function drawHeadshotImpact(s,age){
    if(age<0||age>=.17)return;const q=P.cl(age/.17),p=s.impactPoint,a=s.impactAngle||0;
    P.bloom(p.x,p.y,17*(1-q),'#ffb844',.46*(1-q));
    for(let i=0;i<7;i++){
      const angle=a+(i-3)*.39+(i%2?.16:-.12),d=5+(18+(i%3)*6)*P.E.out3(q),len=(7+(i%3)*3)*(1-q);
      const x=p.x+Math.cos(angle)*d,y=p.y+Math.sin(angle)*d;
      P.streak(x,y,x-Math.cos(angle)*len,y-Math.sin(angle)*len,1.8*(1-q)+.5,i%2?'#ff9b38':'#ffd675',1-q,'#fff1c6');
    }
  }
  function sniperLoaded(T){
    if(SK.V.sniper.isolationX)return;
    const age=G.t-T._sniperLoadedAt;if(age<0)return;
    const x=T.x,y=T.y-25;P.bloom(x,y,31,'#671b32',.24+.035*Math.sin(age*4));
    if(age<.14){const q=P.E.out3(P.cl(age/.14)),fade=1-q;P.ell(x,y,5+31*(1-q),4+25*(1-q),2,'#9b2a49',fade*.7,0);for(let i=0;i<5;i++){const a=i*Math.PI*2/5-.5,r=5+31*(1-q);P.streak(x+Math.cos(a)*r,y+Math.sin(a)*r*.7,x+Math.cos(a)*(r+12*fade),y+Math.sin(a)*(r+12*fade)*.7,2.2,'#a5314d',fade*.85,'#d36d85');}}
  }
  const originalUnitFx=drawUnitFx;
  drawUnitFx=function(T,S,x,y,sx,sy,ghost){
    originalUnitFx.apply(this,arguments);
    if(ghost||!T._sniperLoaded||ROLES[T.role]?.key!=='sniper')return;
    const age=Math.max(0,G.t-T._sniperLoadedAt),charge=1-P.cl(age/.14);
    // Tint the exact native sprite and pose; never replace the character drawing.
    // 12/07 perf: same tint (filter result #5d1e22) and red halo, baked once per sprite frame instead of ctx.filter+shadowBlur every frame.
    const a=.21+charge*.12;if(typeof drawUnitGlow==='function'&&drawUnitGlow(S,x,y,sx,sy,a,'#5d1e22','#a52a4a',6+6*Math.round(charge*3)/3))return;
    ctx.save();ctx.globalAlpha=.21+charge*.12;ctx.filter='brightness(0) invert(.14) sepia(1) saturate(5) hue-rotate(310deg)';ctx.shadowColor='#a52a4a';ctx.shadowBlur=(6+charge*6)*VIEW.s*VIEW.dpr;drawUnitSrc(S,x,y,sx,sy);ctx.restore();
  };
  function render(layer){
    if(!G||!api.ready)return;
    if(layer==='top'&&G.sniperIsolationTargets?.length){
      G.sniperIsolationTargets=G.sniperIsolationTargets.filter(s=>G.t>=s.start&&G.t-s.start<isolationCueLife);
      for(const s of G.sniperIsolationTargets){
        const age=G.t-s.start,point=!s.target.dead?s.target:s.point;
        drawIsolationTarget(point,age,age<isolationLockHold?null:age-isolationLockHold,s.el);
      }
    }
    if(layer==='top')for(const T of G.towers)if(T._sniperLoaded)sniperLoaded(T);
    for(const s of list()){
      const t=G.t-s.start;if(t<0||t>=s.dur)continue;
      Object.assign(s.T,s.source);P.t=t;s.followTargets?.(t);
      ctx.save();try{s.update?.(t);if(s.sound&&!s.sounded&&t>=s.soundAt){s.sounded=true;SFX.approved(s.sound,s.key==='artillery'?.315:.35);}if(['rapid','archer','mage','artillery'].includes(s.key))api.renderElement(s.source.el,()=>s[layer]?.(t),!!s.shadow);else s[layer]?.(t);}catch(e){if(api.errors.length<20)api.errors.push('passive '+s.key+': '+e.message);}finally{ctx.restore();}
    }
  }
  const oldGround=drawGround10;drawGround10=function(){oldGround();render('ground');};
  const oldFx=drawFx;drawFx=function(ui){oldFx(ui);if(!ui)render('top');};
  function drawHeadshotLaser(x,y,ray,fade=1){
    const dx=ray.x2-ray.x1,dy=ray.y2-ray.y1,a=Math.atan2(dy,dx),L=Math.min(220,Math.hypot(x-ray.x1,y-ray.y1));if(L<1)return;
    api.renderElement(ray.el,()=>{const col=ray.el?EC6[ray.el][0]:'#ffd16e';ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.lineCap='butt';
      for(const [width,color,alpha]of [[4.4,'#152a39',.78],[2.4,col,.95],[.85,'#fff8e5',.98]]){ctx.lineWidth=width;ctx.strokeStyle=color;ctx.globalAlpha=fade*alpha;ctx.beginPath();ctx.moveTo(-L,0);ctx.lineTo(0,0);ctx.stroke();}ctx.restore();});
  }
  const oldProj=drawProj6;drawProj6=function(p){if(p.headshot)return drawHeadshotLaser(p.x,p.y,{x1:p.sxHead,y1:p.syHead,x2:p.tx,y2:p.ty,el:p.T.el});if(p._passiveVfx4)return;return oldProj(p);};
  const oldUpdate=update;update=function(dt){oldUpdate(dt);if(G)G.passiveVfxV4=list().filter(s=>G.t-s.start<s.dur&&G.towers.includes(s.source)&&!(s.key==='mage'&&!s.impacted&&s.projectile&&!G.projs.includes(s.projectile)));};
  Object.assign(window.__wd,{fireAttack,hit,payInterest,drawFx,update});
})();
