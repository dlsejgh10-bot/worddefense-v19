/* Approved v4 drawing adapted to native combat. This module never applies damage or moves units. */
(() => {
  'use strict';
  const P=window.P3, SK=window.__wd.WD_SKILL, V=SK.V;
  for(const name of ['gaulbiAir','sniperCharge','sniperFourth','headshot','laser','fire','ice','dusk','punch','artillery','pistol','baldo','buffer','minerPassive','water','ghostCrow','fearRoseIntro'])SFX.preloadSample(name);
  const map={rapid:'ranger_skill',archer:'archer_skill',warrior:'warrior',miner:'miner_skill',artillery:'artillery_skill',mage:'mage_meteor',zone:'zone_energy_orb',buffer:'buffer'};
  const lead={rapid:.2,archer:0,sniper:.3,warrior:0,miner:.5,artillery:.1,mage:.25,zone:.35,buffer:.5,debuffer:0};
  const sprites=window.__spr=Object.create(null), errors=[], missingPoses=new Map();
  // Tint procedural light only. User PNG pixels and unit art are never recoloured.
  let inkElement=0,inkShadow=false;const tintCache=new Map();
  const hues=[0,10,216,184,52,153,29,94,43,267];
  const lightCaps=[1,.55,.54,.76,.57,.53,.43,.53,.87,.45];
  function tint(value,el){
    if(!el||typeof value!=='string')return value;
    const cacheKey=el+'|'+(inkShadow?1:0)+'|'+value;if(tintCache.has(cacheKey))return tintCache.get(cacheKey);
    let rgb,alpha=1;const hex=/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value),rgba=/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)$/i.exec(value);
    if(hex){const h=hex[1].length===3?[...hex[1]].map(c=>c+c).join(''):hex[1];rgb=[0,2,4].map(i=>parseInt(h.slice(i,i+2),16));}else if(rgba){rgb=rgba.slice(1,4).map(Number);alpha=rgba[4]==null?1:+rgba[4];}else return value;
    const r=rgb[0]/255,g=rgb[1]/255,b=rgb[2]/255,hi=Math.max(r,g,b),lo=Math.min(r,g,b),light=(hi+lo)/2,sat=hi===lo?0:(hi-lo)/(1-Math.abs(2*light-1));
    if(light<.055)return value;
    // Include white cores: leaving them neutral made every attribute look white/yellow.
    const L=light>.96?light:Math.min(.91,light),S=light>.96?.10:el===6?.64:.90;
    const result=inkShadow?`hsla(267,44%,${Math.max(5,Math.min(24,light*19+5))}%,${alpha})`:`hsla(${hues[el]??0},${S*100}%,${L*100}%,${alpha})`;if(tintCache.size<5000)tintCache.set(cacheKey,result);return result;
  }
  for(const property of ['fillStyle','strokeStyle','shadowColor']){
    const descriptor=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,property);
    Object.defineProperty(ctx,property,{configurable:true,get(){return descriptor.get.call(this);},set(value){descriptor.set.call(this,tint(value,inkElement));}});
  }
  for(const method of ['createLinearGradient','createRadialGradient']){
    const original=ctx[method].bind(ctx);ctx[method]=function(...args){const gradient=original(...args),element=inkElement,add=gradient.addColorStop.bind(gradient);gradient.addColorStop=(offset,color)=>add(offset,tint(color,element));return gradient;};
  }
  function palette(element,draw,shadow=false){const saved=inkElement,prev=inkShadow;inkElement=element||0;inkShadow=shadow;try{return draw();}finally{inkElement=saved;inkShadow=prev;}}
  const composite=Object.getOwnPropertyDescriptor(CanvasRenderingContext2D.prototype,'globalCompositeOperation');
  Object.defineProperty(ctx,'globalCompositeOperation',{configurable:true,get(){return composite.get.call(this);},set(value){composite.set.call(this,inkShadow&&['lighter','screen'].includes(value)?'source-over':value);}});
  const sourceDrawImage=ctx.drawImage;
  // 12/07 perf: shadow scenes drew every sprite through ctx.filter. Bake one black copy per source rectangle (same look: black at 84%).
  const inkCache=new WeakMap();let inkCount=0;
  function inkOf(img,sx,sy,sw,sh){if(!(typeof HTMLImageElement!=='undefined'&&img instanceof HTMLImageElement||typeof ImageBitmap!=='undefined'&&img instanceof ImageBitmap))return null; /* canvases may change every frame: keep the original filter path */ if(!img||!(img.naturalWidth||img.width)||!(sw>0&&sh>0))return null;let per=inkCache.get(img);if(!per){per=new Map();inkCache.set(img,per);}const key=sx+','+sy+','+sw+','+sh;let c=per.get(key);
    if(c===undefined){if(inkCount>600){per.clear();inkCount=0;}try{c=document.createElement('canvas');c.width=Math.ceil(sw);c.height=Math.ceil(sh);const g=c.getContext('2d');g.drawImage(img,sx,sy,sw,sh,0,0,c.width,c.height);g.globalCompositeOperation='source-in';g.fillStyle='#000';g.fillRect(0,0,c.width,c.height);}catch(e){c=null;}per.set(key,c);inkCount++;}return c;}
  ctx.drawImage=function(...args){if(!inkShadow)return sourceDrawImage.apply(this,args);const img=args[0],iw=img&&(img.naturalWidth||img.width),ih=img&&(img.naturalHeight||img.height);
    let s=null,d=null;if(args.length===9){s=args.slice(1,5);d=args.slice(5,9);}else if(args.length===5){s=[0,0,iw,ih];d=args.slice(1,5);}else if(args.length===3){s=[0,0,iw,ih];d=[args[1],args[2],iw,ih];}
    const c=s&&inkOf(img,s[0],s[1],s[2],s[3]);if(c){this.save();try{this.globalAlpha*=.84;return sourceDrawImage.call(this,c,0,0,c.width,c.height,d[0],d[1],d[2],d[3]);}finally{this.restore();}}
    /* 12/10 perf: 캔버스 그림(스킬 효과 등)도 필터 대신 그때그때 검게 만든 사본으로 (필터는 그림 한 장마다 매우 느림). 결과 같음: 색 0, 알파 × .84 */const c2=s&&window.__wdInkOf?window.__wdInkOf(img,s[0],s[1],s[2],s[3]):null;if(c2){this.save();try{this.filter='none';this.globalAlpha*=.84;return sourceDrawImage.call(this,c2,0,0,c2.width,c2.height,d[0],d[1],d[2],d[3]);}finally{this.restore();}}
    this.save();try{this.filter='brightness(0) opacity(.84)';return sourceDrawImage.apply(this,args);}finally{this.restore();}};
  const root=new URL('.',document.currentScript.src);
  const api=window.WDSkillVFX={ready:false,errors,missingPoses,chargeLead:key=>lead[key]||0,prepare,castEcho,renderElement:palette,ghostAttack,dusk,markBurst,shadowHit,rhythm,snapshot:()=>({ready:api.ready,scenes:list().map(s=>({key:s.key,t:G.t-s.start,dur:s.dur,prepared:s.prepared,shadow:!!s.shadow})),bursts:bursts().length,errors:errors.slice()})};
  api.loaded=fetch(new URL('sheets/meta.json',root)).then(r=>{if(!r.ok)throw Error('VFX meta '+r.status);return r.json();}).then(async meta=>{
    await Promise.all(Object.entries(meta).map(async([name,box])=>{const im=new Image();im.src=new URL('sheets/'+name+'.png',root);await im.decode();sprites[name]={...box,im};}));api.ready=true;
  }).catch(e=>{errors.push(String(e));console.error(e);});
  const list=()=>G?(G.skillVfxV4||(G.skillVfxV4=[])):[];
  const bursts=()=>G?(G.skillBurstsV4||(G.skillBurstsV4=[])):[];
  const copy=m=>({...m,_source:m});
  const nearby=(x,y,r)=>G.mobs.filter(m=>!m.dead&&Math.hypot(m.x-x,m.y-y)<=r);
  function target(T,key){if(key==='debuffer')return ghostAuraTargets(T)[0]||null;if(key==='buffer')return T;const focus=window.WDMaryongBreak?.target(T,trange(T));if(focus)return focus;const ms=nearby(T.x,T.y,trange(T));if(key==='archer'||key==='sniper')return ms.reduce((a,b)=>!a||b.hp>a.hp?b:a,null);return findTarget(T,trange(T));}
  function create(key,T,L,start,reference=null){
    const tg=(key!=='buffer'&&window.WDMaryongBreak?.target(T,trange(T)))||reference?.anchor||target(T,key);if(!tg&&key!=='rapid'&&key!=='warrior')return null;
    if(key==='debuffer')return {key,source:T,T:copy(T),start,dur:.65,R:ghostAuraRange(T),tg:ghostAuraTargets(T).map(copy)};
    const name=key==='sniper'?'sniper_ult_'+(['phys','fire','water','ice','lightning'][T.el]||'phys'):map[key];
    const model=P.S[name];if(!model)return null;
    const s=Object.assign(Object.create(model),{key,source:T,T:copy(T),start,L,anchor:tg,copies:new Map()});
    const cp=m=>{if(!s.copies.has(m))s.copies.set(m,copy(m));return s.copies.get(m);};
    const CT=s.T,vs=G.mobs.filter(m=>!m.dead);s.dur=model.dur;
    if(key==='rapid')Object.assign(s,{R:SK.rapidRadius(T),ms:SK.rapidTargets(T).map(cp),f0:T.face||1,t0:.2,gap:V.rapid.gap,H:422,face:[],pose:[],shots:[]});
    if(key==='rapid'){for(let i=0;i<V.rapid.n(L);i++){s.face.push([1,-1,-1,1,-1][i%5]);s.pose.push(['bar6','bar2','bar5','bar4','bar6'][i%5]);s.shots.push(s.t0+i*s.gap);}s.dur=s.shots.at(-1)+.8;
      // bar1 is the user's dedicated crossed-pistol preparation, for the whole 0.2s.
      s.cur=function(t){let k=-1;this.shots.forEach((at,i)=>{if(t>=at)k=i;});return k;};
      s.update=function(t){this.R=SK.rapidRadius(this.source);this.ms=SK.rapidTargets(this.source).map(cp);model.update.call(this,t);if(t<this.t0){this.T.__spr={nm:'bar1',flip:false,H:this.H};this.T.face=1;}};
      s.top=function(t){model.top.call(this,t<this.t0?this.t0-.3+t*.3/this.t0:t);};
    }
    if(key==='archer')Object.assign(s,{B:{x:T.x-22,y:T.y-10},tgs:[cp(tg)],ts:Array.from({length:V.archer.n(L)},(_,i)=>i*V.archer.gap),tw:0,fl:tg.x<T.x});
    if(key==='sniper'){
      const M=api.sniperMuzzle(T,tg),dx=tg.x-M.x,dy=tg.y-10-M.y,d=Math.hypot(dx,dy)||1,u={x:dx/d,y:dy/d};
      Object.assign(s,{aimTarget:tg,M,u,L:V.sniper.len,tc:.15,tf:V.sniper.aim+.3,tg:vs.filter(m=>{const x=m.x-T.x,y=m.y-T.y,al=x*u.x+y*u.y;return al>=0&&al<=V.sniper.len&&Math.abs(x*u.y-y*u.x)<=V.sniper.w/2+(m.r||12);}).map(cp)});
    }
    if(key==='sniper'&&reference&&T._skillRay&&T._skillRay.time>=reference.start){const ray=T._skillRay;Object.assign(s,{u:{x:ray.ux,y:ray.uy},M:{x:ray.x,y:ray.y},aimLocked:true});}
    if(key==='warrior'){
      const a=SK.baldoAim(T,L);if(!a)return null;CT.face=a.face;
      Object.assign(s,{O:{...a.O},R:a.R,ky:a.ky,ts:1.08,sw:.084,HS:0,tsp:1.204,A0:(a.face<0?Math.PI:0)-Math.PI,SP:Math.PI*2,tg:a.ms.map(cp),VR:a.R,VA0:-Math.PI,VSP:Math.PI*2});
      s.th=s.tg.map(m=>{const angle=Math.atan2((m.y-s.O.y)/s.ky,(m.x-s.O.x)*(a.face<0?-1:1)),fr=P.cl((angle-s.VA0)/s.VSP);return s.ts+s.sw*(1-Math.sqrt(1-fr));});s.thw=s.th.slice();
    }
    if(key==='miner'){
      Object.assign(s,{m:cp(tg),R:V.miner.R*V.rangeMul(L),vs:nearby(tg.x,tg.y,V.miner.R*V.rangeMul(L)).map(cp),ti:.5,HG:175,F:{x:tg.x,y:tg.y+3},cr:[]});
      // Only the effect grows with the native skill radius; character size stays native.
      s.effectScale=V.rangeMul(L);
      const originalGround=model.ground,originalTop=model.top;
      const grow=(fn,t)=>{ctx.save();ctx.translate(s.F.x,s.F.y);ctx.scale(s.effectScale,s.effectScale);ctx.translate(-s.F.x,-s.F.y);try{fn.call(s,t);}finally{ctx.restore();}};
      s.ground=function(t){if(t<this.ti)return originalGround.call(this,t);return grow(originalGround,t);};
      s.top=function(t){return grow(originalTop,t);};
      for(let i=0;i<8;i++){const a=i*.785+(P.H(i)-.5)*.5,length=(38+20*P.H(i+3))*(.8/.45),pts=[[0,0]];let x=0,y=0;for(let k=1;k<=4;k++){const aa=a+(P.H(i*9+k)-.5)*.7;x+=Math.cos(aa)*length/4;y+=Math.sin(aa)*length/4*.42;pts.push([x,y]);}s.cr.push({pts,w:(2.2+P.H(i+7))*(.8/.45)});}
    }
    if(key==='artillery')Object.assign(s,{Bp:{x:tg.x,y:tg.y},mz:{x:T.x+30,y:T.y-10},tf:.1,tl:.1+V.artillery.fly,tb:.1+V.artillery.fly+V.artillery.delay,tfire:.08,tret:.48,HA:300,R:V.artillery.R*V.rangeMul(L),vic:nearby(tg.x,tg.y,V.artillery.R*V.rangeMul(L)).map(cp)});
    if(key==='mage')Object.assign(s,{C:{x:tg.x,y:tg.y},R:V.mage.R*V.mage.rangeMul(L),t0:.25,fall:V.mage.fall,tb:.25+V.mage.fall,S0:{x:tg.x+(tg.x>T.x?-150:150),y:tg.y-420},vic:nearby(tg.x,tg.y,V.mage.R*V.mage.rangeMul(L)).map(cp)});
    if(key==='zone'){const D=V.zone.dur(L);Object.assign(s,{tg:cp(tg),o:{x:tg.x,y:tg.y},R:V.zone.R,t0:.35,D,TK:V.zone.tick,ticks:Array.from({length:V.zone.n(L)},(_,i)=>.35+i*V.zone.tick),vic:nearby(tg.x,tg.y,V.zone.R).map(cp),dur:.35+D+.4});}
    if(key==='buffer'){
      const al=SK.blessTargets(T).map(cp),dur=V.buffer.blessDur(L)*(1+V.buffer.psDur(SK.psLv(T)));
      Object.assign(s,{al,C:{x:T.x,y:T.y+8},tb:.5,Rm:190,dur:.5+dur});s.ti=al.map(a=>.5+.05+.45*Math.pow(Math.hypot(a.x-T.x,(a.y-T.y)/.62)/190,1.6));
    }
    return s;
  }
  function prepare(T,L){
    if(!api.ready||!G||T._dk2)return;const key=ROLES[T.role].key,pre=lead[key];if(key==='buffer'&&window.WDBlessShield)return;if(key==='buffer'&&!SK.skCanCast(T,L)){G.skillVfxV4=list().filter(s=>!(s.prepared&&s.source===T));T._skillCommit=null;T._skillCharging=false;return;}if(!(pre>0)||T.skCd>pre)return;
    if(T.skCd<=0){/* 12/08: 적을 기다리다 쏠 때도 차징부터 */if(key==='buffer')return;const old=list().find(s=>s.prepared&&s.source===T);if(old&&G.t-old.start<=pre+.05)return;if(!SK.skCanCast(T,L))return;if(old)G.skillVfxV4=list().filter(s=>s!==old);T.skCd=pre;}
    if(list().some(s=>s.prepared&&s.source===T))return;
    if(!SK.skCanCast(T,L))return;const s=create(key,T,L,G.t-(pre-T.skCd));if(s){s.prepared=true;T._skillCommit={anchor:s.anchor};T._skillCharging=true;T.pend=null;list().push(s);}
  }
  for(const key of Object.keys(lead)){
    const original=SK.CAST[key];if(!original)continue;
    SK.CAST[key]=function(T,L){
      if(!api.ready)return original(T,L);
      const previous=list().find(s=>s.prepared&&s.source===T),start=previous?previous.start:G.t-(lead[key]||0),s=key==='buffer'&&window.WDBlessShield?null:create(key,T,L,start,previous);/* 12/10 사용자 지시: 축복은 새 이펙트(combat/bless-shield.js)만, 예전 파란 쉴드 연출 끔 */
      if(s){if(previous?.soundFired)s.soundFired=new Set(previous.soundFired);G.skillVfxV4=list().filter(q=>q!==previous);list().push(s);}
      let result;try{result=original(T,L);}finally{T._skillCommit=null;T._skillCharging=false;}if(result&&s){s.actorDur=Math.max(0,G.t-s.start)+(T.skPause||.3);soundStart(s);if(['miner','artillery','mage'].includes(key))s.quakeAt=key==='miner'?s.ti:s.tb;}else if(s)G.skillVfxV4=list().filter(q=>q!==s&&q.original!==s);return result;
    };
  }
  P.sprPt=(T,px,py)=>{const o=T.__spr,s=sprites[o.nm],height=o.H||(s.b-s.t),cx=o.cx??s.w/2,k=UNIT_H/height*(o.sc||1),f=o.flip?-1:1;return{x:T.x+f*(px-cx)*k,y:T.y+FOOT_DY+(py-s.b)*k,f,k};};
  const motionFiles=['01-physical','02-fire','03-water','06-ice','04-lightning','08-wind','09-earth','05-poison','07-light','10-dark'];
  const motionImages=new Map();let motionMeta={};
  api.motionLoaded=fetch(new URL('motions/meta.json?v=20261129r81',root)).then(r=>{if(!r.ok)throw Error('Motion metadata '+r.status);return r.json();}).then(m=>motionMeta=m).catch(e=>errors.push(String(e)));
  function motionPath(T,barrage=false){if(T.len!==5&&T.len!==6)return null;const el=motionFiles[T.el];return barrage?(T.len===5?'barrage-tier-5/'+el+'.png':'barrage/barrage-'+el+(T.el===8?'-v2':'')+'.png'):'tiers/tier-'+T.len+'/tier-'+T.len+'-'+el+'.png';}
  async function loadMotion(T){await api.motionLoaded;const paths=[motionPath(T),...([5,6].includes(T.len)&&ROLES[T.role]?.key==='rapid'?[motionPath(T,true)]:[])].filter(Boolean);await Promise.all(paths.map(path=>{if(motionImages.has(path))return motionImages.get(path).loading;const im=new Image(),entry={im,ready:false};entry.loading=new Promise((resolve,reject)=>{im.onload=()=>{entry.ready=true;resolve();};im.onerror=()=>{errors.push('Missing motion '+path);reject(Error(path));};});motionImages.set(path,entry);im.src=new URL('motions/'+path,root);return entry.loading;}));}
  api.loadMotion=loadMotion;
  function motionSource(T){
    const pose=T._skillPose;if(!pose)return null;
    const bar=/^bar([1-6])$/.exec(pose.nm),tier=/^t5_(\d+)$/.exec(pose.nm),path=motionPath(T,!!bar);
    const entry=path&&motionImages.get(path),metadata=path&&motionMeta[path];if(!entry?.ready||!metadata)return null;
    if(bar&&![5,6].includes(T.len))return null;
    const number=bar?+bar[1]:tier?+tier[1]:0;if(!number)return null;
    const f=metadata.frames[number-1];if(!f)return null;
    const crop=f.crop||{x:f.x,y:f.y,w:f.w,h:f.h},bounds=f.crop?[0,0,crop.w,crop.h]:f.bounds;
    const [l,t,r,b]=bounds,reference=sprites[pose.nm],refH=reference?(reference.b-reference.t):b-t;
    const height=ROLES[T.role]?.key==='miner'?UNIT_H*(T._minerChargeScale||1):UNIT_H*refH/(pose.H||refH)*(pose.sc||1),scale=height/Math.max(1,b-t);
    let im=entry.im,sx=crop.x,sy=crop.y;
    // Atlas bytes stay intact. Four overlapping source rectangles need a display mask.
    if(f.excludeSpans?.length){
      const cache=entry.frameCanvases||(entry.frameCanvases=new Map());
      if(!cache.has(number)){
        const c=document.createElement('canvas');c.width=crop.w;c.height=crop.h;const g=c.getContext('2d');
        g.drawImage(entry.im,crop.x,crop.y,crop.w,crop.h,0,0,crop.w,crop.h);
        for(const span of f.excludeSpans)g.clearRect(...span);
        cache.set(number,c);
      }
      im=cache.get(number);sx=sy=0;
    }
    return {img:im,sx,sy,sw:crop.w,sh:crop.h,dw:crop.w,dh:crop.h,box:null,flip:!!pose.flip,fb:{cx:(l+r)/2,foot:b},v2:{k:scale,mx:1+(T._showtimePulse||0),my:1-1.25*(T._showtimePulse||0),rot:0,dx:0,dy:0},ownFrame:pose.nm,ownKey:path+'#'+number};
  }
  const originalSrc=unitSrc;
  // Reference cuts define timing/geometry only. Draw the unit's own i/a/w bytes and anchors.
  unitSrc=function(T){
    const dedicated=motionSource(T);if(dedicated)return dedicated;
    const frame=T?._skillFrame,A=frame&&anim3(T),M=A?.v2&&A.M;
    if(!M)return originalSrc(T);
    const key=M.p[frame]&&A.im[frame]?frame:(M.p.a&&A.im.a?'a':'i'),p=M.p[key],im=A.im[key];
    return {img:im,sx:0,sw:im.width,sh:im.height,dw:p[2],dh:p[3],box:null,flip:T.face<0,fb:{cx:M.ax-p[0],foot:p[3]},v2:{k:UNIT_H/M.p.i[3]*(T._minerChargeScale||1),mx:1+(T._showtimePulse||0),my:1-1.25*(T._showtimePulse||0),rot:0,dx:0,dy:0},ownFrame:key,ownKey:u2Id(T)+'_'+key};
  };
  api.applyOwnPose=function(T,motion){
    const pose=T.__spr,name=pose?.nm;T._skillPose=pose?{...pose}:null;
    T._minerChargeScale=motion?.key==='miner'&&motion.impact!=null&&motion.t<motion.impact?1+.08*P.E.out3(P.cl(motion.t/.16)):1;
    if(motion?.key==='miner')T.squash=0;
    T._skillFrame=name?(['r6i','bar1','t5_15'].includes(name)?'i':name==='t5_6'?'w':'a'):null;
    if(motion?.key==='miner'&&name==='t5_14'&&motion.t<motion.impact){T._skillFrame='w';if(T._skillPose)T._skillPose.nm='t5_6';}
    T.__spr=null;
  };
  function pose(s){const t=G.t-s.start;Object.assign(s.T,s.source);for(const [original,c]of s.copies||[])Object.assign(c,original);if(s.key==='sniper'&&!s.aimLocked){s.M=api.sniperMuzzle(s.source,s.aimTarget);const dx=s.aimTarget.x-s.M.x,dy=s.aimTarget.y-10-s.M.y,d=Math.hypot(dx,dy)||1;s.u={x:dx/d,y:dy/d};const ray=s.source._skillRay;if(ray&&ray.time>=s.start){s.u={x:ray.ux,y:ray.uy};s.M={x:ray.x,y:ray.y};s.aimLocked=true;}else if(t>=s.tf)s.aimLocked=true;}P.t=t;s.update?.(t);
    if(s.key==='sniper')s.T.face=s.u.x<0?-1:1;
    api.applyOwnPose(s.T,{key:s.key,t,impact:s.ti});
    if(s.key==='rapid'){
      const key=(s.T._skillPose?.nm||s.T._skillFrame||'')+':'+(s.T._skillPose?.flip?1:0);
      if(s.poseKey!==key){s.poseKey=key;s.poseChangedAt=t;}
      const q=Math.max(0,Math.min(1,(t-s.poseChangedAt)/.12));
      s.T._showtimePulse=q<.3?.07*Math.sin(Math.PI*q/.3):-.035*Math.sin(Math.PI*(q-.3)/.7);
    }else s.T._showtimePulse=0;
    if(s.key==='debuffer'){s.T._skillPose=null;s.T._skillFrame=t<.10?'w':t<.50?'a':'i';s.T.y-=Math.sin(Math.PI*Math.min(1,t/.65))*5;}

    soundFrame(s,t);if(s.quakeAt!=null&&!s.quaked&&t>=s.quakeAt){s.quaked=true;G.shake7={t0:nowMs(),a:1.6};}return s.T;}
  const muzzlePoints=new WeakMap();
  // [width, height, x, y] from the same alpha scan below, keyed by the artwork's
  // content hash. New or replaced artwork automatically uses the normal scan.
  const sniperTips = new Map([
    ["02a13236184f6989b5cb059c.webp",[268,212,260,76.0]],
    ["0b4813a69bb8df0dd397b069.webp",[232,214,225,89.5]],
    ["0c3983fea090fb4323bcbcf0.webp",[224,214,217,96.0]],
    ["12be4da844303a6eb5b2f75a.webp",[216,216,209,99.5]],
    ["145198718e75927ff339e018.webp",[262,212,255,67.0]],
    ["1cb86c4d5e2e361e2a23287b.webp",[269,224,262,94.5]],
    ["219cc0818c4b4ed156cb5061.webp",[259,212,251,85.0]],
    ["2b9d41c11eea90746344f936.webp",[244,214,237,80.5]],
    ["2be2ac0bb05e6e2d79e2e990.webp",[266,229,259,86.5]],
    ["2d49c32bf6d1f28dcdd76c40.webp",[246,216,239,96.0]],
    ["2f02644d50f16f7ec96038e6.webp",[248,214,241,88.0]],
    ["30e58ad64cfca54e3030d83a.webp",[212,216,205,98.0]],
    ["3c11bf2cc3e0b1901501ffe0.webp",[224,214,217,89.5]],
    ["4238f02251c709a881dff0b4.webp",[234,216,227,95.0]],
    ["45ab204523aeb65d737ad673.webp",[265,215,258,89.5]],
    ["4cca0053c5d354335aba639e.webp",[268,215,262,83.0]],
    ["4e08f29a02a00cf96b9aed84.webp",[212,215,205,96.0]],
    ["4ec18cc0520112df5081678f.webp",[244,215,237,92.5]],
    ["5080ff0d687504deb990d2c4.webp",[261,215,254,85.5]],
    ["549ee39b0dc38ad5c84ddf65.webp",[219,215,212,87.0]],
    ["580dc471b092f1abae620d08.webp",[234,215,227,84.0]],
    ["625ae04c6ebcf69473b45867.webp",[228,215,221,103.0]],
    ["63191f1aae501815ac75fe00.webp",[227,215,220,90.0]],
    ["635418e868b594a59c71e895.webp",[255,206,248,91.5]],
    ["638c7d960c58864e983bb0e1.webp",[234,215,227,92.0]],
    ["65f17df74d6bc08c1f204ee3.webp",[264,226,257,92.5]],
    ["683f56864f7691f4155d4bf0.webp",[207,216,200,100.0]],
    ["7289b737388843107ec6f42f.webp",[269,234,262,102.5]],
    ["7b28587f8081e763c8f66d8c.webp",[263,209,256,83.0]],
    ["7f3bce0e0fd4ba5a2ad02b51.webp",[215,216,208,93.5]],
    ["7fb0f1bf2267f4bad828410a.webp",[210,216,203,90.5]],
    ["8050e4ea201820b4ce85c718.webp",[245,214,238,89.0]],
    ["87b3415eb0aeb706665cdfe4.webp",[234,216,226,101.0]],
    ["8f496a704f85094b4f076fbb.webp",[216,216,209,93.0]],
    ["9135338295f7fce8a83dbe7b.webp",[238,216,231,95.0]],
    ["954ccfbbda0448f5bbd4b78c.webp",[237,215,230,93.0]],
    ["9849f9a2c45d363d5ed0b5cb.webp",[211,215,204,83.5]],
    ["a8cc3f3a468e76f690972239.webp",[213,215,206,93.0]],
    ["acfdc9fcc757ed45b7ec3ca4.webp",[225,216,217,95.0]],
    ["ad1a4db0f7c9cbf17c167a0c.webp",[258,215,251,88.0]],
    ["ad4b88eea70ae65f57c8cba8.webp",[247,215,241,87.5]],
    ["b55bda54920e19e159ca0c9f.webp",[263,215,257,78.5]],
    ["c0779f0fa5e655040d4ab070.webp",[233,214,226,93.0]],
    ["c26c9aeeeaf81b12a992701d.webp",[248,215,241,80.5]],
    ["c706608de3f64720efc65d2d.webp",[229,216,222,96.5]],
    ["c78f14bcaf88e6f6474b52ed.webp",[253,214,246,74.0]],
    ["d5a739c9e5c3e7504dcb312f.webp",[225,216,218,106.0]],
    ["d9f0a0cbdd58716c1692c629.webp",[231,215,224,90.0]],
    ["ec08cd8343c1cc848b74a697.webp",[271,217,263,85.5]],
    ["fa6fc3f63a225cd854f56fcc.webp",[238,215,231,92.5]],
  ]);
  api.sniperMuzzle=function(T,target){
    const source=unitSrc({...T,_skillPose:null,_skillFrame:'a'}),im=source?.img;
    const face=target&&target.x<T.x?-1:1;
    if(!im?.width||!source?.v2)return{x:T.x+face*30,y:T.y-40};
    if(source.v2.k===0)return{x:T.x,y:T.y+FOOT_DY};
    let point=muzzlePoints.get(im);
    if(!point && im instanceof HTMLImageElement){
      const url=im.currentSrc||im.src, pos=url.lastIndexOf('/runtime-images/');
      const tip=pos<0?null:sniperTips.get(url.slice(pos+'/runtime-images/'.length));
      if(tip && tip[0]===im.width && tip[1]===im.height){
        point={x:tip[2],y:tip[3]};muzzlePoints.set(im,point);
      }
    }
    if(!point){
      try{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;const g=c.getContext('2d');g.drawImage(im,0,0);const a=g.getImageData(0,0,c.width,c.height).data;let right=0,ys=[];
        for(let x=c.width-1;x>c.width*.55;x--){const rows=[];for(let y=Math.floor(c.height*.18);y<c.height*.66;y++)if(a[(y*c.width+x)*4+3]>180)rows.push(y);if(rows.length>=2){right=x;ys=rows;break;}}
        point={x:right||c.width*.97,y:ys.length?ys.reduce((a,b)=>a+b,0)/ys.length:c.height*.42};muzzlePoints.set(im,point);
      }catch(_){point={x:im.width*.97,y:im.height*.42};}
    }
    return{x:T.x+face*(point.x-source.fb.cx)*source.v2.k,y:T.y+FOOT_DY+(point.y-source.fb.foot)*source.v2.k};
  };
  const originalTower=drawTower;
  drawTower=function(T,x,y,sc,ghost,noTag){
    if((T.len===5||T.len===6)&&!motionImages.has(motionPath(T)))loadMotion(T).catch(()=>{});
    if(!api.ready)return originalTower(T,x,y,sc,ghost,noTag);
    if(ghost){if(list().some(s=>s.shadow&&s.source===T&&G.t<(s.actorUntil??s.start+.5)))return;return originalTower(T,x,y,sc,ghost,noTag);}
    for(const s of list())if(s.source===T&&!s.prepared&&T.pend)s.actorDone=true;
    const active=list().filter(s=>!s.shadow&&!s.actorDone&&s.source===T&&G.t-s.start<(s.actorDur??s.dur)).at(-1);
    const shadow=list().filter(s=>s.shadow&&s.source===T&&G.t>=s.start&&G.t<(s.actorUntil??s.start+.5)&&G.t-s.start<s.dur).at(-1);
    if(shadow){wdSilOn(.45);try{const visual=pose(shadow);originalTower(visual,x+visual.x-T.x+18,y+visual.y-T.y-7,sc,true,true);}finally{wdSilOff();}}

    if(active){const visual=pose(active);return originalTower(visual,x+visual.x-T.x,y+visual.y-T.y,sc,ghost,noTag);}
    const slash=bursts().filter(b=>['dusk','duskSingle','rhythm'].includes(b.key)&&b.T===T&&G.t-b.start>=0&&G.t-b.start<(b.key==='duskSingle'?(b.actorDur??b.dur):.3)).at(-1);
    if(slash){const age=G.t-slash.start,phase=slash.key==='duskSingle'?(age*duskSpeed)%.1:age,face=slash.target?(slash.target.x<T.x?-1:1):T.face;const visual={...T,face,_passivePose:null,__spr:{nm:'t5_16',flip:face<0,H:262}};api.applyOwnPose(visual,{key:'warrior',t:phase});const recoil=slash.key==='duskSingle'?Math.sin(Math.PI*Math.min(1,phase/.1))*.07:0;ctx.save();ctx.translate(x,y);ctx.scale(1+recoil,1-recoil*.45);ctx.translate(-x,-y);try{return originalTower(visual,x,y,sc,ghost,noTag);}finally{ctx.restore();}}
    return originalTower(T,x,y,sc,ghost,noTag);
  };
  function draw(layer){
    if(!api.ready||!G)return;
    for(const s of list()){
      const t=G.t-s.start;if(t<0||t>=s.dur||!G.towers.includes(s.source))continue;
      ctx.save();try{if(s.shadow&&s.key==='miner')ctx.translate(s.R*.42,-s.R*.16);/* 12/08: 마이너 어둠 = 스킬 이펙트 그대로 복사, 옆으로 비켜 시간차 */else if(s.shadow){ctx.translate(18,-7);ctx.globalAlpha=.45;}const el=['buffer','debuffer','merchant'].includes(s.key)?0:s.source.el;palette(el,()=>{if(s.key==='debuffer'){if(layer==='top')markCast(s,t);}else{pose(s);if(s.key==='buffer')magicShield(s,t,layer);else if(s.key==='mage'&&s.source.el===3&&t>=s.tb&&window.WDElementFX)WDElementFX.drawIceImpact(s.C.x,s.C.y,s.R,t-s.tb,layer);else if(s.key==='artillery'&&t>=s.tb)energyExplosion(s,t,layer);else { if(s.key==='zone')s.vic=nearby(s.o.x,s.o.y,s.R).map(m=>({...m,_source:m})); s[layer]?.(t); }}},!!s.shadow);}catch(e){if(errors.length<20)errors.push(s.key+': '+e.message);console.error(e);}finally{ctx.restore();}
    }
    if(layer==='ground')for(const b of bursts())if(b.key==='ghost'){ctx.save();try{burst(b);}finally{ctx.restore();}}
    if(layer==='top'){for(const b of bursts()){if(b.key==='ghost'){spectralWave(b,G.t-b.start,'top');continue;}ctx.save();try{palette(['dusk','duskSingle'].includes(b.key)?b.el:0,()=>burst(b));}finally{ctx.restore();}}for(const m of G.mobs){/* Fear body-aura options are under review; no orbiting head markers. */if((m.nakinT>0||m._markCutVisual)&&!m.dead)brand(m);}}
    ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
  }
  const originalGround=drawGround10;drawGround10=function(){originalGround();draw('ground');};
  const originalFx=drawFx;drawFx=function(ui){originalFx(ui);if(!ui)draw('top');};
  const originalProj=drawProj6;drawProj6=function(p){if(api.ready&&p.T?._sk&&ROLES[p.T.role].key==='archer')return;return originalProj(p);};
  const originalAddFx=addFx;addFx=function(f){if(f?.k==='shadow'&&f.T&&G)G.fx=G.fx.filter(q=>q.k!=='shadow'||q.T!==f.T);return originalAddFx(f);};
  const originalUpdate=update;update=function(dt){originalUpdate(dt);if(!G)return;G.skillVfxV4=list().filter(s=>!G.over&&G.t-s.start<s.dur&&G.towers.includes(s.source));G.skillBurstsV4=bursts().filter(b=>!G.over&&G.t-b.start<b.dur);};
  function ghostAttack(D,el,R){if(!api.ready)return false;const warp=bursts().filter(b=>b.key==='ghost'&&b.warp&&G.t-b.start<b.dur).length<4;bursts().push({key:'ghost',el,x:D.x,y:D.y,R,start:G.t,dur:WDFearWave2.duration,warp,warpGain:.5,col:el===4?'#8ad9ff':'#a93143'});for(const m of nearby(D.x,D.y,R))m._ghostVisualAt=G.t;return true;}
  // The native basic attack pulse exists even when the hero's Fear passive is locked.
  const originalGhost=dbBurst10;dbBurst10=function(D,el,R){if(api.ready){D._ghostPulse={el,R,at:G.t};return api.ghostAttack(D,el,R);}return originalGhost(D,el,R);};
  const originalDbHit=dbHitFx;dbHitFx=function(m,el){if(api.ready&&m._ghostVisualAt===G.t)return;return originalDbHit(m,el);};
  const originalHit=hit;hit=function(T,m,base){const stored=m?.nakinPool||0,result=originalHit(T,m,base);if(api.ready&&m?.nakinT>0&&(m.nakinPool||0)>stored&&!(window.WDCrowdHits?.on&&!WDCrowdHits.important(m)))bursts().push({key:'markhit',el:m._markElement||0,x:m.x,y:m.y-12,start:G.t,dur:.18});return result;};
  function castEcho(T,event){
    if(event.copy&&event.key!=='rapid'&&list().some(s=>!s.shadow&&s.source===T&&s.key===event.key)){event.visual=true;shadowHit(T,event);}
  }
  function shadowHit(T,event){
    if(!api.ready)return;
    const key=event.key==='rapid-shot'?'rapid':event.key,original=list().filter(s=>!s.shadow&&s.source===T&&s.key===key).at(-1);
    if(original){const delay=event.delay??window.WDSkillElements.delay(T);
      if(event.key==='rapid-shot'){const existing=list().find(s=>s.shadow&&s.original===original&&s.key==='rapid');if(existing){existing.shots.push(G.t+delay-existing.start);existing.face.push(original.face[event.L%original.face.length]);existing.pose.push(original.pose[event.L%original.pose.length]);existing.dur=existing.shots.at(-1)+.8;existing.actorUntil=G.t+delay+.3;return;}}
      const s=create(key,T,event.L||original.L,original.start+delay,original);if(s){s.shadow=true;s.original=original;s.actorUntil=G.t+delay+(key==='warrior'?.42:.3);if(event.key==='rapid-shot'){s.start=G.t-.2+delay;s.shots=[.2];s.face=[original.face[event.L%original.face.length]];s.pose=[original.pose[event.L%original.pose.length]];s.dur=1.15;}list().push(s);}return;}
    const last=bursts().filter(b=>b.key==='dusk'&&G.t-b.start<.08).at(-1);
    if(last)bursts().push({...last,start:G.t+.08,col:'#29183e',el:9});
    addFx({k:'shadow',T,ox:18,oy:-7,aD:.3,life:.46});
  }
  // Reuse the selected fractured-rock drawing: a grounded second hit, not a black disc.
  api.drawMinerEcho=function(f,p,layer){
    const style=window.WDMinerPassiveStyle;if(!style||p<0||p>=1)return;
    const age=p*2,scale=f.r*style.scale/165;
    ctx.save();try{ctx.translate(f.x,f.y);ctx.scale(scale,scale);
      if(layer!=='top')style.draw(ctx,style.index,age,0,0,false,9);
      if(layer!=='ground')style.draw(ctx,style.index,age,0,0,true,9);
    }finally{ctx.restore();}
  };
  // Slow the whole combo to 80% while keeping impact, pose, sound and slash aligned.
  const duskSpeed=V.warrior.duskSpeed,duskFxRate=.7*duskSpeed,duskCutSpeed=.9*duskFxRate;
  function dusk(a,b,col,el=0,T=null){if(!api.ready)return false;SFX.approved('duskSlash',.55);bursts().push({key:'dusk',a,b,col,el,T,start:G.t,dur:.55/duskFxRate});return true;}
  api.duskSingle=(T,target,count=V.warrior.duskN(SK.psLv(T)))=>{if(!api.ready||!target||!count)return false;SFX.approved('duskSlash',.55);bursts().push({key:'duskSingle',T,target,count,x:target.x,y:target.y,el:T.el,start:G.t,dur:((count-1)*.1+.025)/duskSpeed+.12/duskCutSpeed,actorDur:((count-1)*.1+.025+.12/.9)/duskSpeed,cutAnchors:[],cutSounds:[]});return true;};
  api.previewDuskSingle=(T,target)=>window.WDWarriorFive?.(T,target,SK.psLv(T));
  function rhythm(T){if(api.ready)bursts().push({key:'rhythm',T,start:G.t,dur:.35});}
  api.buffAura=(B,targets)=>{
    for(const a of targets)bursts().push({key:'buffAura',x:a.x,y:a.y,start:G.t,dur:.42});
    if(B.side==='me')SFX.approved('bufferAura',.18);
  };
  function magicShield(s,t,layer){
    for(let i=0;i<s.al.length;i++){
      const a=s.al[i],age=t-s.tb-.025*i;if(age<0)continue;
      const enter=P.E.out3(P.cl(age/.16)),leave=P.cl((s.dur-t)/.3),hold=(.84+.05*Math.sin(age*2.2))*leave,x=a.x,y=a.y-25,rx=40*enter,ry=40*enter;
      if(rx<1)continue;
      ctx.save();
      if(layer==='ground'){P.bloom(x,a.y+9,9,'#53bfff',.13*hold);ctx.restore();continue;}
      const fill=ctx.createLinearGradient(x-rx,y-ry,x+rx,y+ry);fill.addColorStop(0,`rgba(166,237,255,${.1*hold})`);fill.addColorStop(.45,`rgba(40,148,223,${.025*hold})`);fill.addColorStop(1,`rgba(24,111,213,${.13*hold})`);
      ctx.fillStyle=fill;ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fill();
      const edge=ctx.createLinearGradient(x,y-ry,x,y+ry);edge.addColorStop(0,`rgba(220,252,255,${.9*hold})`);edge.addColorStop(.45,`rgba(103,215,255,${.64*hold})`);edge.addColorStop(1,`rgba(49,143,228,${.23*hold})`);
      ctx.strokeStyle=edge;ctx.lineWidth=2.4;ctx.stroke();ctx.lineWidth=.6;ctx.strokeStyle=`rgba(187,242,255,${.24*hold})`;ctx.beginPath();ctx.ellipse(x,y,Math.max(.1,rx-3),Math.max(.1,ry-3),0,-2.8,-.15);ctx.stroke();
      // One upward glass-light sweep as the shield lands; the shell then stays still.
      if(age<.32){const q=P.cl(age/.32),yy=y+ry-ry*2*q,flash=(1-q)*leave;ctx.save();ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.clip();const g=ctx.createLinearGradient(0,yy-14,0,yy+14);g.addColorStop(0,'rgba(181,242,255,0)');g.addColorStop(.5,`rgba(216,251,255,${.65*flash})`);g.addColorStop(1,'rgba(181,242,255,0)');ctx.fillStyle=g;ctx.fillRect(x-rx,yy-14,rx*2,28);ctx.restore();}
      ctx.restore();
    }
  }
  function markBurst(m,mark=null){window.WDTempGhostMark?.burstSound(m);if(api.ready)bursts().push({key:'mark',el:mark?.el??m._markElement??0,x:m.x,y:m.y-(SPR.mobs[m.vis||m.type]?.h||42)*.45,R:80,start:G.t,dur:.5,col:'#e32c49'});}
  function wave(x,y,t,R,col){
    const q=P.cl(t/.38),fade=(1-q)**1.7,r=8+R*P.E.out5(q);if(fade<=0)return;
    ctx.save();ctx.globalCompositeOperation='lighter';
    P.bloom(x,y-10,45*(1-q),col,fade*.9);
    for(let j=0;j<3;j++){const u=P.cl((t-j*.025)/(.28+j*.03));if(u<=0||u>=1)continue;const rr=8+R*P.E.out5(u);ctx.globalAlpha=(1-u)**2;ctx.strokeStyle=j===0?'#f3faff':col;ctx.lineWidth=(j===0?5:10)*(1-u)+.6;ctx.beginPath();ctx.ellipse(x,y,rr,rr*.5,0,0,Math.PI*2);ctx.stroke();}
    for(let i=0;i<22;i++){const a=i*Math.PI*2/22+(P.H(i+8)-.5)*.12,off=R*(.6+.4*P.H(i+9))*P.E.out3(q),len=(10+25*P.H(i+10))*(1-q);P.streak(x+Math.cos(a)*off,y+Math.sin(a)*off*.5,x+Math.cos(a)*(off-len),y+Math.sin(a)*(off-len)*.5,1.5, i%3?col:'#ffffff',fade,'#ffffff');}
    ctx.restore();
  }
  function brand(m){
    if(window.WDTempGhostMark)return WDTempGhostMark.draw(m);
    const x=m.x,y=m.y-14,pulse=.65+.2*Math.sin(G.t*5),r=10;
    ctx.save();ctx.globalCompositeOperation='lighter';P.bloom(x,y,22,'#c72543',.45*pulse);ctx.strokeStyle='#ee8193';ctx.lineWidth=1.5;ctx.globalAlpha=pulse;
    ctx.beginPath();ctx.moveTo(x,y-r);ctx.lineTo(x+r*.7,y);ctx.lineTo(x,y+r);ctx.lineTo(x-r*.7,y);ctx.closePath();ctx.moveTo(x-r*.9,y-r*.6);ctx.lineTo(x+r*.9,y+r*.6);ctx.moveTo(x,y-r*1.4);ctx.lineTo(x,y+r*1.4);ctx.stroke();ctx.restore();
  }
  function ghostImpact(b,t){
    if(t<0||t>=b.dur)return;const q=P.cl(t/b.dur),spread=P.E.out5(P.cl(t/.2)),fade=(1-q)**1.6;
    ctx.save();ctx.translate(b.x,b.y-9);ctx.scale(1,.63);ctx.globalCompositeOperation='lighter';
    P.bloom(0,0,72*(1-q),'#bf213b',fade*.9);P.bloom(0,0,28*(1-P.cl(t/.12)),'#fff2e9',1-P.cl(t/.12));
    // An irregular outward pressure front; no circular rings or rotating glyphs.
    for(let i=0;i<24;i++){
      const a=i*Math.PI*2/24+(P.H(i+71)-.5)*.16,r=b.R*(.48+.52*P.H(i+22))*spread,tail=(20+46*P.H(i+8))*(1-q),width=(3+8*P.H(i+33))*(1-q);
      ctx.save();ctx.rotate(a);const g=ctx.createLinearGradient(Math.max(0,r-tail),0,r+12,0);g.addColorStop(0,'rgba(62,7,18,0)');g.addColorStop(.55,`rgba(159,23,47,${fade*.75})`);g.addColorStop(.9,`rgba(255,188,180,${fade})`);g.addColorStop(1,'rgba(255,238,227,0)');ctx.fillStyle=g;ctx.beginPath();ctx.moveTo(r+12,0);ctx.quadraticCurveTo(r-tail*.4,-width,r-tail,0);ctx.quadraticCurveTo(r-tail*.5,width*.5,r+12,0);ctx.fill();ctx.restore();
    }
    for(let i=0;i<8;i++){const a=i*Math.PI/4+.13,r=b.R*.9*spread,len=34*(1-q);P.streak(Math.cos(a)*(r-len),Math.sin(a)*(r-len),Math.cos(a)*r,Math.sin(a)*r,1.2,'#ffd3c9',fade,'#fff7ed');}
    ctx.restore();
  }
  function burst(b){
    const t=G.t-b.start;if(t<0)return;
    if(b.key==='buffAura'){
      const q=P.cl(t/.42),fade=(1-q)**1.5;
      for(let i=0;i<3;i++){const x=b.x+(i-1)*9,y=b.y-5-q*27-i*3;P.streak(x,y+9,x,y,1.4,'#72d9ff',fade,'#eefcff');}
      P.bloom(b.x,b.y-12-q*13,9,'#9de5ff',fade*.26);return;
    }
    if(b.key==='markhit'){const q=P.cl(t/b.dur);P.bloom(b.x,b.y,15*(1-q),'#e84460',.6*(1-q));for(let i=0;i<4;i++){const a=i*Math.PI/2+.4,r=6+16*(1-P.E.out3(q));P.streak(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r,b.x+Math.cos(a)*(r+7),b.y+Math.sin(a)*(r+7),1.2,'#f48599',1-q,'#ffffff');}return;}
    if(b.key==='ghost'){spectralWave(b,t);return;}
    if(b.key==='mark'){markFinish(b,t);return;}
    if(b.key==='dusk'){
      const dx=b.b.x-b.a.x,dy=b.b.y-b.a.y,L=Math.hypot(dx,dy)||1,angle=Math.atan2(dy,dx)+(Math.abs(dy)>Math.abs(dx)?.12:0);
      ctx.save();ctx.translate((b.a.x+b.b.x)/2,(b.a.y+b.b.y)/2-12);ctx.rotate(angle);
      UserSkillFX.draw(ctx,0,t*duskFxRate+.27,{x:-L/2-10,y:34},[{x:L/2-38,y:34}]);ctx.restore();
    }
    if(b.key==='duskSingle'){
      for(let i=0;i<b.count;i++){const u=(t-(i*.1+.025)/duskSpeed)*duskCutSpeed;if(u<0||u>.12)continue;const anchor=b.cutAnchors[i]||window.WDWarriorDuskCut(b.target,i,b.count);if(i&&!b.cutSounds[i]){b.cutSounds[i]=true;SFX.approved('duskSlash',.35);}ctx.save();ctx.translate(anchor.x,anchor.y-(i===b.count-1?12:16));ctx.rotate(anchor.angle);const scale=anchor.scale;ctx.scale(scale,scale*1.15);ctx.globalAlpha=1-P.cl(u/.12);const L=V.warrior.len;UserSkillFX.draw(ctx,0,.27+u*2,{x:-L/2-10,y:34},[{x:L/2-38,y:34}]);ctx.restore();}
    }
  }

  // User ZIP number 3, 까마귀 장막 (id 6); requested crow silhouettes removed.
  const ghostPalettes=[['#c8c1b6','#fff8ec'],['#f48b4b','#fff0d2'],['#54b4e7','#d9f7ff'],['#94ddf0','#f0fdff'],['#f1ce55','#fff6ba'],['#7bcba5','#e1ffef'],['#c69a62','#fff0cd'],['#83b567','#e7f6d5'],['#efd691','#fff9df'],['#8f6ac0','#e5d3ff']];
  function zipShape(points,color){ctx.beginPath();ctx.moveTo(...points[0]);for(const p of points.slice(1))ctx.lineTo(...p);ctx.closePath();ctx.fillStyle=color;ctx.fill();}
  // User ZIP slash-01/백섬 silhouette, scaled to native geometry.
  function zipBlade(x0,y0,x1,y1,width,accent,tip){const angle=Math.atan2(y1-y0,x1-x0),len=Math.hypot(x1-x0,y1-y0);if(len<.01)return;ctx.save();ctx.translate(x0,y0);ctx.rotate(angle);zipShape([[0,0],[len*.24,-width*.53],[len*.77,-width*.25],[len,0],[len*.38,width*.68]],accent);zipShape([[len*.06,0],[len*.42,-width*.21],[len*.98,0],[len*.34,width*.23]],tip);ctx.restore();}
  api.markPressure=(b,t)=>spectralWave(b,t,'top');
  function spectralWave(b,t,layer='ground'){
    if(layer==='ground'){WDFearWave2.draw(ctx,b.x,b.y-8,b.R,t,ghostPalettes[b.el||0]);return;}
    // Selected study 2: refract the live scene through a circular travelling pressure wave.
    // Recapture each frame: actors keep animating; no pixel reads, filters or frozen frames.
    const age=t*WDFearWave2.playbackRate,q=P.cl((t-.015)/.185);
    if(b.warp&&t>.015&&t<.20){
      const r=b.R*(1-(1-q)**3),half=b.R+18,side=half*2,mat=ctx.getTransform();
      if(r>4&&mat.a>0&&mat.d>0&&Math.abs(mat.b)+Math.abs(mat.c)<.0001){
        const patch=b.warpPatch||(b.warpPatch=document.createElement('canvas'));
        const size=Math.min(208,Math.max(32,Math.ceil(side*Math.max(mat.a,mat.d))));
        if(patch.width!==size)patch.width=patch.height=size;
        const g=patch.getContext('2d'),x=b.x-half,y=b.y-8-4*b.R/225-half,cy=y+half;
        g.clearRect(0,0,size,size);g.drawImage(ctx.canvas,x*mat.a+mat.e,y*mat.d+mat.f,side*mat.a,side*mat.d,0,0,size,size);
        const pulse=Math.sin(q*Math.PI)**.65,rows=48,step=size/rows;
        ctx.save();ctx.beginPath();ctx.arc(b.x,cy,r,0,Math.PI*2);
        // Keep unit labels readable while the surrounding scene bends.
        for(const T of G.towers){const ty=T.y+FOOT_DY+3;if(Math.abs(T.x-b.x)<r+60&&Math.abs(ty-cy)<r+26){const tw=Math.min(PLOTS.me.w/COLS-2,Math.max(42,T.word.length*TAG_FS+14));ctx.rect(T.x-tw/2,ty,tw,26);}}
        ctx.clip('evenodd');ctx.globalAlpha=.95*pulse;
        for(let j=0;j<rows;j++){
          const v=(j+.5)/rows*2-1,envelope=Math.max(0,1-v*v),sy=j*step,sh=Math.min(step,size-sy);
          const shift=Math.min(4.5,b.R*.035)*Math.sin(age*22-v*7)*envelope*pulse*(b.warpGain??1);
          ctx.drawImage(patch,0,sy,size,sh,x+shift,y+sy/size*side,side,sh/size*side+.35);
        }
        ctx.restore();
      }
    }
  }

  // Native Fear status: the user's fear glyphs orbit above the live enemy's head.
  function fearMark(m){
    const p=ghostPalettes[m.fearEl||0],sp=SPR.mobs[m.vis||m.type],age=G.t-(m.fearBorn||0);
    const x=m.x,y=m.y+6-(sp?.h||42)-12,fade=Math.min(1,m.fearT/.18);
    for(let i=0;i<3;i++){const a=age*3.8+i*Math.PI*2/3;ctx.save();ctx.globalAlpha=fade*(.75+.25*Math.sin(a));ctx.translate(x+Math.cos(a)*14,y+Math.sin(a)*4);ctx.scale(.48,.48);
      const o={x:0,y:74};UserSkillFX.draw(ctx,6,.18,o,[o],{removeCrows:true,markOnly:true,markAge:.3,palette:p});ctx.restore();}
  }
  // Mark uses narrow red seals and a local finishing slash, never the ghost wave.
  function markCast(s,t){
    if(window.WDTempGhostMark)return WDTempGhostMark.cast(s,t);
    const q=P.cl(t/.22);if(t<0||t>.36)return;
    for(const m of s.tg||[]){const target=m._source||m;if(target.dead)continue;
      const tx=target.x,ty=target.y-14,x=s.T.x+(tx-s.T.x)*q,y=s.T.y-12+(ty-s.T.y+12)*q;
      const fade=t<=.22?1:1-(t-.22)/.14;
      ctx.save();ctx.translate(x,y);ctx.globalAlpha=fade;ctx.strokeStyle='#2c1027';ctx.lineWidth=5;
      ctx.beginPath();ctx.moveTo(-7,-8);ctx.lineTo(2,0);ctx.lineTo(-6,8);ctx.moveTo(7,-8);ctx.lineTo(-2,0);ctx.lineTo(6,8);ctx.stroke();ctx.strokeStyle='#d95778';ctx.lineWidth=1.7;ctx.stroke();ctx.restore();
      if(q<1)P.streak(x-(tx-s.T.x)*.09,y-(ty-s.T.y)*.09,x,y,1.4,'#9e3359',.65,'#f3b7c8');
    }
  }
  function markFinish(b,t){
    if(window.WDTempGhostMark)return WDTempGhostMark.finish(b,t);
    const q=P.cl(t/.36);if(t<0||q>=1)return;const fade=(1-q)**1.3,reach=P.E.out5(P.cl(t/.065));
    ctx.save();ctx.translate(b.x,b.y);ctx.rotate(-.7);ctx.scale(reach,1);
    ctx.strokeStyle='#251225';ctx.lineWidth=9*fade+1;ctx.beginPath();ctx.moveTo(-44,10);ctx.quadraticCurveTo(-2,-12,48,-8);ctx.stroke();
    ctx.strokeStyle='#d35179';ctx.lineWidth=4*fade+.4;ctx.stroke();ctx.strokeStyle='#ffe5eb';ctx.lineWidth=1.4*fade;ctx.stroke();ctx.restore();
    for(let i=0;i<4;i++){const a=-.7+(i-1.5)*.45,r=8+24*q;P.streak(b.x+Math.cos(a)*r,b.y+Math.sin(a)*r,b.x+Math.cos(a)*(r+9),b.y+Math.sin(a)*(r+9),1.2,'#e98ca7',fade,'#ffe3ed');}
  }

  // New review effects requested after the archived v4 specification. Native damage/radius is untouched.
  function darkBurst(x,y,t,R,kind){
    const duration=kind==='finish'?.56:.48,q=P.cl(t/duration);if(t<0||q>=1)return;
    const travel=P.E.out5(P.cl(t/.24)),fade=(1-q)**1.65;
    ctx.save();ctx.translate(x,y-7);ctx.scale(1,.62);
    // Dark translucent volume first; a narrow wine-red front reads as pressure, not a painted disc.
    const radius=R*travel,g=ctx.createRadialGradient(0,0,Math.max(.1,radius*.48),0,0,Math.max(1,radius));
    g.addColorStop(0,'rgba(8,3,15,0)');g.addColorStop(.72,`rgba(15,5,24,${.40*fade})`);g.addColorStop(.90,`rgba(38,8,29,${.62*fade})`);g.addColorStop(.98,`rgba(124,22,48,${.5*fade})`);g.addColorStop(1,'rgba(24,3,18,0)');ctx.fillStyle=g;ctx.beginPath();
    for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,rr=radius*(.965+.035*Math.sin(i*1.73));const px=Math.cos(a)*rr,py=Math.sin(a)*rr;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fill();
    for(let i=0;i<28;i++){const a=i/28*Math.PI*2+P.H(i+41)*.17,r=R*(.7+.3*P.H(i+9))*travel,len=(12+R*.16*P.H(i+2))*(1-q);ctx.save();ctx.rotate(a);const f=ctx.createLinearGradient(r-len,0,r+4,0);f.addColorStop(0,'rgba(8,2,14,0)');f.addColorStop(.65,`rgba(59,8,37,${fade*.6})`);f.addColorStop(.96,`rgba(171,44,69,${fade*.5})`);f.addColorStop(1,'rgba(245,166,170,0)');ctx.fillStyle=f;ctx.beginPath();ctx.moveTo(r+4,0);ctx.quadraticCurveTo(r-len*.5,-2.2,r-len,0);ctx.quadraticCurveTo(r-len*.4,3,r+4,0);ctx.fill();ctx.restore();}
    if(kind==='finish'&&t<.12){const f=1-t/.12;P.bloom(0,0,28*f,'#dc5e70',f*.65);P.streak(-R*.3,0,R*.3,0,1.5,'#ffe5df',f,'#ffe5df');}
    ctx.restore();
  }
  function energyPops(s){
    // 펑-펑-펑: 본폭발 뒤 0.1초 간격으로 반경 안쪽 세 곳이 연달아 터짐 (연출 전용, 피해 없음).
    if(s._pops)return s._pops;const R=s.R,x=s.Bp.x,y=s.Bp.y,base=P.H((x|0)*.37+(y|0)*.11)*Math.PI*2;
    return s._pops=[0,1,2].map(i=>{const a=base+i*2.2+P.H(i+301)*.5,d=R*(.38+.2*P.H(i+311));return{x:x+Math.cos(a)*d,y:y-14+Math.sin(a)*d*.6,r:R*(.27+.06*P.H(i+321)),d:.1+i*.1,seed:i*13+7};});
  }
  function energyPop(px,py,r,a,seed){
    // 연쇄 2차 폭발: 본폭발과 같은 푸른 에너지 재질, 더 작고 빠르게.
    const D=.42;if(a<0||a>=D)return;const q=a/D,open=P.E.out5(P.cl(a/.09)),f=(1-q)**1.6;
    P.bloom(px,py,r*1.45,'#139ff0',.6*f);
    const rr=r*(.3+.7*open),g=ctx.createRadialGradient(px,py,0,px,py,rr);
    g.addColorStop(0,`rgba(255,255,255,${f})`);g.addColorStop(.28,`rgba(214,252,255,${f})`);g.addColorStop(.58,`rgba(70,215,255,${.9*f})`);g.addColorStop(1,'rgba(0,100,230,0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(px,py,rr,0,Math.PI*2);ctx.fill();
    if(a<.07)P.bloom(px,py,r*.8,'#ffffff',1-a/.07);
    for(let i=0;i<8;i++){const an=i/8*Math.PI*2+P.H(seed+i)*.5,d=r*(.5+1.1*P.E.out5(P.cl(a/.2)))*(.75+.4*P.H(seed+i+9)),len=r*.45*(1-q);
      P.streak(px+Math.cos(an)*(d-len),py+Math.sin(an)*(d-len)*.66,px+Math.cos(an)*d,py+Math.sin(an)*d*.66,1+2.2*f,'#38dcff',f,'#effdff');}
  }
  function energyExplosion(s,t,layer){
    const u=t-s.tb,D=1.08,q=P.cl(u/D),R=s.R,x=s.Bp.x,y=s.Bp.y;if(u<0||q>=1)return;
    const open=P.E.out5(P.cl(u/.16)),hot=1-P.cl((u-.09)/.46);
    if(layer==='ground'){
      const radius=R*P.E.out5(P.cl(u/.25)),fade=1-P.cl(u/.52);
      P.bloom(x,y,R*.94,'#129eea',.5*hot);
      P.ringGlow(x,y,radius,.62,7*fade+.7,'#51dfff',fade);
      if(u>.055){const f=1-P.cl((u-.055)/.42);P.ringGlow(x,y,R*.84*P.E.out5(P.cl((u-.055)/.28)),.62,3.2*f+.4,'#d8fcff',f*.9);}
      for(const p of energyPops(s)){const a=u-p.d;if(a<0||a>.4)continue;const f=1-a/.4;P.ringGlow(p.x,p.y+p.r*.35,p.r*1.6*P.E.out5(P.cl(a/.18)),.62,2.6*f+.4,'#6fe6ff',f*.85);}
      return;
    }
    ctx.save();ctx.globalCompositeOperation='screen';
    // A visible expanding energy mass, followed by an upward detonation plume.
    const cy=y-12-R*.22*P.E.out3(P.cl(u/.35)),radius=R*(.16+.48*open),volume=hot*(.78+.22*Math.sin(P.cl(u/.18)*Math.PI));
    if(volume>0){
      const g=ctx.createRadialGradient(x,cy,0,x,cy,radius);
      g.addColorStop(0,`rgba(255,255,255,${volume})`);g.addColorStop(.22,`rgba(223,253,255,${volume})`);g.addColorStop(.48,`rgba(92,229,255,${.95*volume})`);g.addColorStop(.72,`rgba(11,155,248,${.65*volume})`);g.addColorStop(1,'rgba(0,104,232,0)');
      ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,cy,radius,0,Math.PI*2);ctx.fill();
      for(let i=0;i<7;i++){
        const a=i/7*Math.PI*2+P.H(i+43)*.3,reach=R*(.24+.16*P.H(i+74))*open,bx=x+Math.cos(a)*reach,by=cy+Math.sin(a)*reach*.68-u*R*.18,br=R*(.15+.09*P.H(i+92))*hot;
        if(br<.1)continue;const l=ctx.createRadialGradient(bx,by,0,bx,by,br);l.addColorStop(0,`rgba(234,254,255,${volume*.8})`);l.addColorStop(.4,`rgba(65,214,255,${volume*.72})`);l.addColorStop(1,'rgba(0,99,226,0)');ctx.fillStyle=l;ctx.beginPath();ctx.arc(bx,by,br,0,Math.PI*2);ctx.fill();
      }
    }
    const flash=1-P.cl(u/.14);if(flash>0){P.bloom(x,cy,R*.44,'#ffffff',flash);P.streak(x-R*.7,cy,x+R*.7,cy,3*flash,'#e8fdff',flash,'#ffffff');}
    for(let i=0;i<24;i++){
      const a=i/24*Math.PI*2+P.H(i+22)*.12,rr=R*(.62+.38*P.H(i+7))*P.E.out5(P.cl(u/.27)),len=(R*.13+R*.23*P.H(i+14))*(1-q),fade=(1-q)**2;
      P.streak(x+Math.cos(a)*(rr-len),y-10+Math.sin(a)*(rr-len)*.62,x+Math.cos(a)*rr,y-10+Math.sin(a)*rr*.62,1.2+3.2*hot,'#32d9ff',fade,'#edfdff');
    }
    for(let i=0;i<10;i++){
      const age=u-.025*i;if(age<0||age>.65)continue;const f=1-age/.65,a=P.H(i+111)*Math.PI*2,r=R*(.15+.65*P.H(i+112))*P.E.out3(P.cl(age/.3)),px=x+Math.cos(a)*r,py=y-12+Math.sin(a)*r*.62-age*36;
      P.bloom(px,py,3+5*f,'#8cedff',f*.7);P.streak(px,py+5,px-2,py-7,1,'#d5fcff',f,'#ffffff');
    }
    for(const p of energyPops(s))energyPop(p.x,p.y,p.r,u-p.d,p.seed);
    ctx.restore();
    for(let i=0;i<6;i++){const age=u-.12-i*.025;if(age<0)continue;const f=P.cl(age/.8),a=i/6*Math.PI*2,rr=R*.3*P.E.out3(f);P.smoke(x+Math.cos(a)*rr,y-16-Math.sin(a)*rr*.3-age*49,10+f*23,.20*(1-f),'#315267');}
  }
  function cue(s,id,at,name,gain=1,...args){if(at==null||at<0)return;const t=G.t-s.start;if(t<at)return;const fired=s.soundFired||(s.soundFired=new Set());if(fired.has(id))return;fired.add(id);SFX.approved(name,gain*(s.key==='artillery'?1.15:s.key==='mage'?1.2:1),...args);}
  function soundStart(s){soundFrame(s,G.t-s.start);}
  function soundFrame(s,t){
    if(s.key==='debuffer'&&!s.shadow){if(!window.WDTempGhostMark)cue(s,'wave',0,'ghostCrow',.64);return;}if(s.key==='buffer'){cue(s,'shield',s.tb,'bufferShield',.65);return;}
    if(s.shadow){
      if(s.key==='rapid'){const fired=s.soundFired||(s.soundFired=new Set());for(let i=0;i<s.shots.length;i++)if(t>=s.shots[i]&&!fired.has('gun'+i)){fired.add('gun'+i);SFX.skillShot('gunR',1.2);}}
      if(s.key==='archer'&&!window.WDShootingStar)for(let i=0;i<s.ts.length;i++)cue(s,'hit'+i,s.ts[i],'holyHit',.65);
      if(s.key==='sniper')cue(s,'beam',s.tf,'rail',1,s.source.el);
      if(s.key==='warrior'){cue(s,'slash',s.ts,'shaang');for(let i=0;i<s.th.length;i++)cue(s,'cut'+i,s.th[i],'cutHit2',.7);}
      if(s.key==='miner')cue(s,'slam',s.ti,'eboom');
      if(s.key==='artillery')cue(s,'explosion',s.tb,'artilleryBurst');
      if(s.key==='mage')cue(s,'impact',s.tb,'fireboom');
    }
    if(s.key==='sniper')cue(s,'charge',s.tc,'sniperCharge');
    if(s.key==='warrior')cue(s,'click',0,'guardClick');
    if(s.key==='rapid')cue(s,'rack',0,'rackClick');
    if(s.key==='artillery'){cue(s,'launch',s.tf,'launch2',.7);cue(s,'fly',s.tf,'whistle2',.7);if(s.shadow)cue(s,'land',s.tl,'embed2');cue(s,'tension',s.tl,'tension',.65,s.tb-s.tl);}
    if(s.key==='mage')cue(s,'fall',s.t0,'roar',.9);
    if(s.key==='zone'){cue(s,'open',s.t0,'orbOpen',.63);for(let i=0;i<s.ticks.length;i++)cue(s,'tick'+i,s.ticks[i],'orbTick',.5);}
  }

  Object.assign(window.__wd,{unitSrc,drawFx,update,hit});
})();
