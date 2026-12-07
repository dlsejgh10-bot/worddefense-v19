/* Isolated test build: selected cannon #1, one movable starter per normal run. */
(() => {
  'use strict';
  const TAU=Math.PI*2,config=Object.freeze({damage:500,damageStep:200,maxLevel:10,upgradeCosts:Object.freeze([50,100,200,350,550,850,1250,1700,2200,2750]),reloadCost:1,rate:.5,interval:2,range:200,splash:120,moveSpeed:.5,capacity:10,sellInitial:200,upgradeRefund:0});
  const api=window.WDStarterCannon={ready:false,errors:[],config,revision:'starter-cannon-v9-contained-actions'};
  const role=ROLES.length;
  ASSETS.units.starterCannon='combat/starter-cannon/cannon-1.png';
  // Separate from summonable artillery and its hero, element and upgrade multipliers.
  ROLES.push({key:'starterCannon',name:'대포',type:'starterCannon',range:config.range,rate:config.interval,dmg:0});ROLE_GROUP.push(-1);
  const isCannon=T=>!!T?.starterCannon;
  const enabled=()=>!!G&&!G.om&&!G.skillSandbox;
  const levelOf=T=>Math.max(0,Math.min(config.maxLevel,Math.floor(Number(T?.cannonLevel)||0)));
  const damageOf=T=>config.damage+config.damageStep*levelOf(T);
  const spentOf=T=>Number.isFinite(T?.cannonSpent)?Math.max(0,T.cannonSpent):config.upgradeCosts.slice(0,levelOf(T)).reduce((s,n)=>s+n,0);
  const sell=T=>config.sellInitial;
  const costOf=T=>config.upgradeCosts[levelOf(T)]??null;
  const reloadCostOf=T=>config.reloadCost+Math.max(0,Math.floor(Number(T?.cannonReloads)||0));
  const usable=T=>!!G&&!G.over&&isCannon(T)&&T.side==='me'&&G.towers.includes(T)&&!T.walk&&!T.stored&&!T.fuse&&!(T.wbStun>0);
  function upgrade(T){
    if(!usable(T)||levelOf(T)>=config.maxLevel)return false;
    const cost=costOf(T);if(G.gold<cost){toast('골드가 부족해요','#b5432f');return false;}
    G.gold-=cost;T.cannonSpent=spentOf(T)+cost;T.cannonLevel=levelOf(T)+1;T.squash=.5;
    window.WDLevelUp?.trigger(T);return true;
  }
  // Free summon milestone: keep paid investment and reload history unchanged.
  function bonusUpgrade(T){
    if(!G||G.over||!isCannon(T)||T.side!=='me'||!G.towers.includes(T)||levelOf(T)>=config.maxLevel)return false;
    T.cannonLevel=levelOf(T)+1;window.WDLevelUp?.trigger(T,false);return true;
  }
  function reload(T){
    if(!usable(T)||T.ammo>=config.capacity)return false;
    const cost=reloadCostOf(T);if(!(G.stones>=cost)){toast('클로버가 부족해요','#b5432f');return false;}
    G.stones-=cost;T.cannonReloads=(T.cannonReloads||0)+1;T.ammo=config.capacity;T.cd=config.interval;T.squash=.3;SFX.play('stone');return true;
  }
  function aiPlan(){
    const waves=Array.from({length:10},(_,i)=>i+1);
    for(let i=waves.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[waves[i],waves[j]]=[waves[j],waves[i]];}
    return{waves:waves.slice(0,5).sort((a,b)=>a-b),shots:[0,1,2,3,4].map(i=>i*4+1+Math.floor(rand()*(i===4?3:4))),next:0,reloads:0};
  }
  const isAI=T=>enabled()&&!G.over&&!G.netGid&&!window.WDCoop?.live()&&isCannon(T)&&T.side==='partner'&&!!T.cannonAI&&G.towers.includes(T)&&!T.stored&&!T.walk&&!T.fuse&&!(T.wbStun>0);
  function aiEvent(T,kind){const events=G.starterCannonAIEvents||(G.starterCannonAIEvents=[]);events.push({id:T.id,kind,level:levelOf(T),wave:G.wave,shots:T.shots,at:G.t});if(events.length>20)events.shift();}
  function advanceAI(T){
    if(!isAI(T))return;
    const a=T.cannonAI;
    // Random wave marks finish by wave 10. Shot marks also finish by shot 19,
    // so a fast-firing AI cannot sell before its five individual upgrades.
    while(levelOf(T)<5&&a.next<5&&(G.wave>=a.waves[a.next]||T.shots>=a.shots[a.next])){
      T.cannonLevel=levelOf(T)+1;a.next++;T.squash=.5;aiEvent(T,'upgrade');
      window.WDLevelUp?.trigger(T);
    }
  }
  const art=new Image();art.onload=()=>{api.ready=true;};art.onerror=()=>api.errors.push('cannon-1.png failed');art.src='combat/starter-cannon/cannon-1.png';
  function spawn(){
    if(!enabled()||G.over)return null;
    const done=G._starterCannonSides||(G._starterCannonSides={});
    if(G._starterCannonSpawned&&!Object.keys(done).length)return null; // Explicit isolated QA fixture opt-out.
    const sides=G.netGid||window.WDCoop?.live()?['me']:['me','partner'];
    const slots=G.wb?[{side:'me',r:4,c:0,key:'wb-left'},{side:'me',r:4,c:4,key:'wb-right'}]:sides.map(side=>({side,r:Math.floor(ROWS/2),c:Math.floor(COLS/2),key:side}));let mine=null;
    for(const {side,r,c,key} of slots){
      if(done[key])continue;done[key]=true;
      const cell=cellRect(side,r,c);
      if(G.grid[side][r][c]){api.errors.push('starter center unexpectedly occupied '+side);continue;}
      const T={id:G.nextId++,starterCannon:true,side,word:'대포',len:2,role,el:0,r,c,x:cell.cx,y:cell.cy,
        ammo:config.capacity,shots:0,cannonLevel:0,cannonSpent:0,cannonReloads:0,cd:config.interval,shotAt:-100,phase:0,face:-1,born:.45,squash:0,
        aspd:1,dmgMult:1,critC:0,critD:1,rangeMult:1,ccMult:1,dotMult:1,pulse:0,animT:-1,pend:null,tgt:null,lostT:0,stepT:0};
      if(side==='partner')T.cannonAI=aiPlan();
      G.grid[side][r][c]=T;G.towers.push(T);if(side==='me')mine=T;
    }
    G._starterCannonSpawned=true;return mine;
  }
  function autoSellAI(){
    if(!enabled()||G.over)return;
    for(const T of G.towers.slice())if(isAI(T)){
      advanceAI(T);
      if(T.ammo!==0)continue;
      if(T.cannonAI.reloads<1){T.cannonAI.reloads++;T.ammo=config.capacity;T.cd=config.interval;T.squash=.3;aiEvent(T,'reload');SFX.play('stone',.5);continue;}
      const value=sell(T);G.partnerGold=(G.partnerGold||0)+value;
      G.starterCannonAISale={id:T.id,value,at:G.t,shots:T.shots};
      aiEvent(T,'sell');
      addFx({k:'puff',x:T.x,y:T.y+10,life:.35,s:1});floatText(T.x,T.y-32,'+'+value+'G','#ffd23f',20,.8);removeTower(T);
    }
  }
  if(window.WDPartnerAI){const keep=WDPartnerAI.keep,fixed=WDPartnerAI.fixed;WDPartnerAI.keep=T=>isCannon(T)||keep(T);WDPartnerAI.fixed=T=>isCannon(T)||fixed(T);}
  function fire(T,target){
    if(!api.ready||!G||G.over||!isCannon(T)||T.ammo<=0||T.stored||T.walk||T.fuse||!G.towers.includes(T)||!target||target.dead||Math.hypot(target.x-T.x,target.y-T.y)>trange(T))return false;
    const x=target.x,y=target.y;
    T.ammo--;T.shots++;T.shotAt=G.t;T.face=x<T.x?-1:1;T.tgt=target;T.cd=config.interval;
    const source=Object.assign(Object.create(T),{_noPassiveProc:1,_starterCannonHit:true,_sharedSkill:false}),hits=[];
    // One immediate physical hit per target through the ordinary hit pipeline.
    // Buffs, physical bonuses, criticals and enemy armor follow the normal unit rules.
    for(const m of G.mobs.slice())if(!m.dead&&(m.x-x)**2+(m.y-y)**2<=config.splash**2+1e-8){
      const before=m.hp;hit(source,m,damageOf(T));hits.push({id:m.id,damage:before-m.hp});
    }
    (G.starterCannonFx||(G.starterCannonFx=[])).push({x,y,at:G.t,id:T.shots});
    G.starterCannonLast={at:G.t,ammo:T.ammo,sell:sell(T),x,y,hits};
    // The opening cannon needs its own audible firing cue; normal combat voice caps must not swallow a shot.
    if(!SFX.skillShot('thump',.85))SFX.play('thump',.85);
    if(hits.length&&!SFX.skillShot('boom',.55))SFX.play('boom',.55);return true;
  }
  const oldSupport=updateSupport;updateSupport=function(dt){
    const r=oldSupport(dt);for(const T of (G?.towers||[]).concat(G?.storage||[],G?.partnerStorage||[]))if(isCannon(T)){
      // Native classification uses the six summonable attack-role indices. The
      // separate starter role needs physical-relic and wind-range coverage here.
      if(T.side==='me'){T.dmgMult*=1+RLG('physDmg');T.rangeMult*=1+RLG('rangeX');}
      // '대포' also exists as a rare summon word. This starter has no word grade.
      const grade=grK(T);T.dmgMult/=grade;T.aspd/=grade;
      // Wind buffer affects active cooldown only; no cannon range bonus.
    }return r;
  };
  const oldAct=towerAct;towerAct=function(T,dt){
    if(!isCannon(T))return oldAct(T,dt);
    if(!api.ready||T.ammo<=0||T.wbStun>0||T.stored||T.fuse||T.walk)return;
    T.cd=Math.max(0,T.cd-dt*Math.max(.01,T.aspd||1));const target=findTarget(T,trange(T));
    if(target){T.tgt=target;T.face=target.x<T.x?-1:1;if(T.cd<=1e-8)fire(T,target);}
  };
  const oldUpdate=update;update=function(dt){spawn();for(const T of G?.towers||[])advanceAI(T);const r=oldUpdate(dt);if(G){for(const T of G.towers)advanceAI(T);autoSellAI();G.starterCannonFx=(G.starterCannonFx||[]).filter(f=>G.t-f.at<.65);}return r;};
  const oldWalk=updateWalk;updateWalk=function(T,dt){return oldWalk(T,isCannon(T)?dt*config.moveSpeed:dt);};
  const oldSell=sellValue;sellValue=T=>isCannon(T)?sell(T):oldSell(T);
  const oldRange=trange;trange=T=>isCannon(T)?config.range*(T.rangeMult||1):oldRange(T);
  const oldMergeTarget=mergeTarget;mergeTarget=function(d){if(isCannon(d.T))return null;const T=oldMergeTarget(d);return isCannon(T)?null:T;};
  const oldStartMerge=startMerge;startMerge=function(A,B,...rest){if(isCannon(A)||isCannon(B))return false;return oldStartMerge(A,B,...rest);};
  const oldMerge=doMerge;doMerge=function(side,A,B,...rest){if(isCannon(A)||isCannon(B))return false;return oldMerge(side,A,B,...rest);};
  function info(T){const w=infoW(),h=T.side==='me'?308:210,x=Math.max(12,Math.min(W-w-12,fzX(T.x)-w/2)),above=fzY(T.y)-h-78,below=fzY(T.y+FOOT_DY+88)+18;return{x,y:above>=150?above:below+h<HUD_Y-12?below:Math.max(12,Math.min(150,HUD_Y-h-12)),w,h};}
  const upgradeRect=T=>{const r=info(T);return{x:r.x+18,y:r.y+r.h-98,w:(r.w-48)/2,h:80};};
  const sellRect=T=>{const b=upgradeRect(T);return{x:b.x+b.w+12,y:b.y,w:b.w,h:b.h};};
  function reloadRect(T,x=T.x,y=T.y){const w=Math.min(160,Math.max(132,PLOTS[T.side].w/COLS+16));return{x:x-w/2,y:y+FOOT_DY+36,w,h:52};}
  const reloadVisible=T=>!!G&&G.selTower===T&&isCannon(T)&&T.side==='me'&&!T.stored&&G.towers.includes(T);
  function drawReload(T,x,y){if(!reloadVisible(T))return;const b=reloadRect(T,x,y),cost=reloadCostOf(T),ok=usable(T)&&T.ammo<config.capacity&&G.stones>=cost;
    if(!window.__wdDrawBtnC?.(ctx,ok?'blue':'gray',b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:7,lw:2,fill:ok?'#8ac2dc':'#9b9079'});
    ctx.save();const fs=17,label='재장전',value=String(cost);ctx.font=canvasFont(fs);const tw=ctx.measureText(label).width,vw=ctx.measureText(value).width,total=tw+vw+26,left=b.x+(b.w-total)/2,yy=b.y+b.h/2,style={align:'left',stroke:'#30251c',lw:2.5};
    text(label,left,yy,fs,'#fff8ec',style);stoneIcon(left+tw+13,yy,5);text(value,left+tw+26,yy,fs,'#fff8ec',style);ctx.restore();
  }
  const oldInfoRect=infoRect;infoRect=function(T,...a){return isCannon(T)?info(T):oldInfoRect(T,...a);};
  const oldSellBtn=sellBtn;sellBtn=function(T,...a){return isCannon(T)?sellRect(T):oldSellBtn(T,...a);};
  const oldUpg=infoUpgBtn;infoUpgBtn=function(T,...a){return isCannon(T)?{x:-1000,y:-1000,w:0,h:0}:oldUpg(T,...a);};
  const oldInfo=drawTowerInfo;drawTowerInfo=function(T){
    if(!isCannon(T))return oldInfo(T);
    const r=info(T),x=r.x+22,w=r.w-44;ctx.save();
    panel(r.x,r.y,r.w,r.h,{r:18,lw:3,fill:'#fff7e6',depth:4,depthCol:'#795a39'});
    text('대포'+(levelOf(T)?' +'+levelOf(T):''),x,r.y+33,ifs(24),'#36251b',{align:'left'});text('기본 유닛',r.x+r.w-22,r.y+34,ifs(14),'#795b41',{align:'right'});
    ctx.fillStyle='#dfcfb0';ctx.fillRect(x,r.y+59,w,2);
    const rows=[['피해',Math.round(damageOf(T)*(T.dmgMult||1)).toLocaleString('en-US')],['공속',+(config.rate*(T.aspd||1)).toFixed(2)+' /초'],['사거리',String(Math.round(trange(T)))],['남은 탄약',T.ammo+' / '+config.capacity]];
    rows.forEach(([label,value],i)=>{text(label,x,r.y+82+i*30,ifs(13),'#6b5340',{align:'left'});text(value,r.x+r.w-22,r.y+82+i*30,ifs(20),i===3&&T.ammo===0?'#b64738':'#36251b',{align:'right'});});
    if(T.side==='me'){
    const drawAction=(b,color,label,value,enabled=true)=>{const col=enabled?color:'gray';if(!window.__wdDrawBtnC?.(ctx,col,b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:10,lw:2,fill:col==='red'?'#ee6555':col==='yellow'?'#edbd4f':'#aaa08e'});
      const fs=Math.min(ifs(16),b.h*.3),style={stroke:'#30251c',lw:Math.max(3,fs*.2)};text(label,b.x+b.w/2,b.y+b.h*.31,fs,'#fff8ec',style);text(value,b.x+b.w/2,b.y+b.h*.69,fs,'#ffd23f',style);};
    const max=levelOf(T)>=config.maxLevel,cost=costOf(T);
    drawAction(upgradeRect(T),'yellow','강화',max?'MAX':cost.toLocaleString('en-US')+'G',usable(T)&&!max&&G.gold>=cost);
    drawAction(sellRect(T),'red','판매','+'+sell(T).toLocaleString('en-US')+'G');}ctx.restore();
  };
  cv.addEventListener('pointerdown',e=>{
    if(!G||WDLobby.open||G.over||G.settingsOpen||G.storageOpen||G.merge||G.upgOpen||G.boxOpen||G.elOpen||G.bPop||G.choice||G.summonOpen||G.swordConvertOpen)return;
    const T=G.selTower;if(!isCannon(T)||T.side!=='me')return;
    const p=toLocal(e),isReload=reloadVisible(T)&&!inR(p,info(T))&&inR(fzS(p),reloadRect(T)),isUpgrade=inR(p,upgradeRect(T));
    if(!isReload&&!isUpgrade)return;
    e.preventDefault();e.stopImmediatePropagation();SFX.unlock();if(isReload)reload(T);else upgrade(T);
  },{capture:true,passive:false});
  function ammoTag(T,x,y){const ty=y+FOOT_DY+4;panel(x-36,ty,72,25,{r:7,lw:2.5,fill:T.ammo?'#fff4df':'#e0d8cf',stroke:'#49382b'});text(T.ammo+'/'+config.capacity,x,ty+13,21,T.ammo?'#36251b':'#897669');if(levelOf(T)>0)text('+'+levelOf(T),x,y-56,22,'#fff1c6',{stroke:'#211b18',lw:5});drawReload(T,x,y);}
  const oldTag=drawTag;drawTag=function(T,x,y){return isCannon(T)?ammoTag(T,x,y):oldTag(T,x,y);};
  const ease=v=>1-(1-Math.max(0,Math.min(1,v)))**3;
  const kick=T=>{const t=G.t-T.shotAt;if(t<0||t>.6)return 0;return t<.045?ease(t/.045):Math.exp(-(t-.045)*9)*Math.cos((t-.045)*24);};
  const lightCache=new Map();
  function light(x,y,r,color,alpha){
    if(r<=0||alpha<=0)return;let im=lightCache.get(color);
    if(!im){im=document.createElement('canvas');im.width=im.height=96;const g=im.getContext('2d'),z=g.createRadialGradient(48,48,0,48,48,48);z.addColorStop(0,'#fff7d5');z.addColorStop(.18,color);z.addColorStop(.48,color+'a0');z.addColorStop(1,color+'00');g.fillStyle=z;g.fillRect(0,0,96,96);lightCache.set(color,im);}
    ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;ctx.drawImage(im,x-r,y-r,r*2,r*2);ctx.restore();
  }
  const hash=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
  const smoke=document.createElement('canvas');smoke.width=smoke.height=128;
  {const g=smoke.getContext('2d');for(let i=0;i<18;i++){const a=hash(i)*TAU,d=hash(i+20)*27,r=17+hash(i+40)*15,x=64+Math.cos(a)*d,y=64+Math.sin(a)*d,z=g.createRadialGradient(x,y,0,x,y,r);z.addColorStop(0,'rgba(65,58,49,.48)');z.addColorStop(.45,'rgba(81,73,62,.25)');z.addColorStop(1,'rgba(58,52,45,0)');g.fillStyle=z;g.fillRect(x-r,y-r,r*2,r*2);}}
  const oldDraw=drawTower;drawTower=function(T,x,y,sc,ghost,noTag){
    if(!isCannon(T))return oldDraw(T,x,y,sc,ghost,noTag);
    if(!api.ready)return;
    const t=G.t-T.shotAt,k=kick(T),aim=T.face<0?1:-1,h=76,w=h*art.naturalWidth/art.naturalHeight;
    const anticipation=!T.walk&&T.ammo>0&&T.tgt&&!T.tgt.dead&&T.cd>0&&T.cd<.16?Math.sin((1-T.cd/.16)*Math.PI)*.055:0;
    const born=T.born>0?.75+.25*ease(1-T.born/.45):1,rolling=T.walk?Math.sin(T.walkPh||0)*1.2:0;
    ctx.save();ctx.translate(x,y+FOOT_DY);ctx.scale(sc*born,sc*born);const levelMotion=ghost?{x:1,y:1}:window.WDLevelUp?.motion(T)||{x:1,y:1};ctx.scale(levelMotion.x,levelMotion.y);
    ctx.fillStyle='rgba(0,0,0,.22)';ctx.beginPath();ctx.ellipse(0,2,32,8,0,0,TAU);ctx.fill();
    ctx.translate(aim*k*7,-Math.max(0,k)*2+rolling);ctx.rotate(-aim*k*.045);ctx.scale(aim*(1-k*.1-anticipation),1+k*.06+anticipation);
    ctx.drawImage(art,-w/2,-h,w,h);ctx.restore();
    if(!ghost&&t>=0&&t<.11){ctx.save();ctx.translate(x-aim*33*sc,y+FOOT_DY-53*sc);ctx.scale(sc,sc);ctx.rotate(Math.atan2(-.55,-aim*.84));const a=1-t/.11;ctx.scale(1,.48);light(8+ease(t/.035)*8,0,25*a+8,'#ff9d36',a);light(3,0,12*a+3,'#ffd79a',a);ctx.restore();}
    // Upgrade light is a foreground overlay: restore the body transform first.
    if(!ghost)window.WDLevelUp?.draw(T,x,y,sc);
    if(!ghost&&!noTag)ammoTag(T,x,y);
  };
  function blast(f){
    const t=G.t-f.at;if(t<0||t>.65)return;
    ctx.save();ctx.translate(f.x,f.y);
    const flash=Math.max(0,1-t/.12),bloom=ease(t/.045);
    light(0,-5,(23+bloom*56)*(.8+flash*.2),'#ff982c',flash*.94);
    light(0,-5,(12+bloom*24),'#ffdb9c',flash);
    // Fast, irregular flame lobes. No outlined star, circular smoke icons or range ring.
    for(let i=0;i<6;i++){const p=(t-hash(i+f.id)*.025)/.2;if(p<=0||p>=1)continue;const a=hash(i+30)*TAU,d=(12+hash(i+50)*26)*ease(p),r=(14+hash(i+70)*19)*(1-p*.5);light(Math.cos(a)*d,-6+Math.sin(a)*d*.8-p*12,r,'#ed721e',(1-p)*.7);}
    for(let i=0;i<16;i++){const life=.18+hash(i+110)*.22;if(t>=life)continue;const a=hash(i+140)*TAU,v=90+hash(i+170)*250,d=(1-Math.exp(-t*5))/5,x=Math.cos(a)*v*d,y=Math.sin(a)*v*d*.82+120*t*t-8,alpha=1-t/life;ctx.save();ctx.globalCompositeOperation='lighter';ctx.globalAlpha=alpha;ctx.strokeStyle=i%3?'#ffb65d':'#fff1c0';ctx.lineWidth=1+alpha;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-Math.cos(a)*7*alpha,y-Math.sin(a)*5*alpha);ctx.stroke();ctx.restore();}
    for(let i=0;i<7;i++){const p=(t-.045-hash(i+210)*.035)/.55;if(p<=0||p>=1)continue;const a=hash(i+240)*TAU,d=12+ease(p)*(15+hash(i+270)*23),r=22+p*22;ctx.save();ctx.globalAlpha=Math.sin(Math.PI*p)*.52;ctx.drawImage(smoke,Math.cos(a)*d-r,Math.sin(a)*d*.58-p*30-r,r*2,r*2);ctx.restore();}
    ctx.restore();
  }
  const oldFx=drawFx;drawFx=function(ui){const r=oldFx(ui);if(G&&!ui){for(const f of G.starterCannonFx||[])blast(f);}return r;};
  Object.assign(api,{isCannon,spawn,autoSellAI,advanceAI,fire,sellValue:sell,infoRect:info,sellRect,reloadRect,reloadVisible,upgradeRect,levelOf,damageOf,costOf,reloadCostOf,upgrade,bonusUpgrade,reload,kick});
  Object.assign(window.__wd,{towerAct,updateSupport,updateWalk,update,drawTower,drawTag,drawTowerInfo,drawFx,sellValue,sellBtn,infoUpgBtn,mergeTarget,startMerge,doMerge,trange});
})();
