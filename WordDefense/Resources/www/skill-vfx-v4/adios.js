/* Adios: local skill test build only. Manual cast; gold is reserved exactly once. */
(() => {
  'use strict';
  const SK=window.__wd.WD_SKILL,V=SK.V.merchant;
  const clamp=v=>Math.max(0,Math.min(1,v)),out=v=>1-Math.pow(1-clamp(v),3),TAU=Math.PI*2;
  const VOICE=1.56,SNAP=VOICE+1.2277551020408164+.10,BOOM=SNAP+.28,TURN=1.30,CASH_END=.88,FOCUS=1,MAX_GOLD=30000000;
  const errors=[],tierSprites={};
  const api=window.WDAdios={ready:false,errors,maxDiameter:1500,maxGold:MAX_GOLD,timings:{voice:VOICE,turn:TURN,snap:SNAP,boom:BOOM,cashEnd:CASH_END,rest:TURN-CASH_END},revision:'adios-selected-a-r7'};
  // Zero gold is the only 100px exception. Positive gold retains the approved 400px floor.
  const diameter=gold=>gold<=0?100:400+(api.maxDiameter-400)*clamp((gold-10000)/(MAX_GOLD-10000));
  const scenes=()=>G?(G.adiosScenes||(G.adiosScenes=[])):[];
  const remaining=s=>s.gold*(1-out((s.t-.10)/.78));
  const alphaBounds={"elements/5-0.png":[315,287,4,0,298,287],"elements/5-1.png":[305,287,5,0,297,286],"elements/5-2.png":[310,287,4,0,299,285],"elements/5-3.png":[355,287,5,1,350,285],"elements/5-4.png":[305,287,0,0,301,287],"elements/5-5.png":[341,287,40,0,298,285],"elements/5-6.png":[329,287,6,0,298,287],"elements/5-7.png":[353,287,14,1,301,286],"elements/5-8.png":[355,287,6,1,349,286],"elements/5-9.png":[321,287,0,0,302,287],"elements/6-0.png":[316,306,3,1,279,305],"elements/6-1.png":[354,306,35,0,277,306],"elements/6-2.png":[309,306,12,0,279,306],"elements/6-3.png":[328,306,4,0,278,306],"elements/6-4.png":[316,306,3,0,279,306],"elements/6-5.png":[294,308,6,1,278,307],"elements/6-6.png":[318,308,4,1,277,307],"elements/6-7.png":[325,308,11,0,280,308],"elements/6-8.png":[339,308,6,0,281,308],"elements/6-9.png":[316,308,14,1,283,307]};
  function loadTier(len,el,file){const art=new Image();art.onload=()=>{
    const cached=alphaBounds[file];if(cached&&cached[0]===art.width&&cached[1]===art.height){tierSprites[len+'/'+el]={im:art,l:cached[2],t:cached[3],w:cached[4],h:cached[5]};api.ready=[5,6].every(n=>Array.from({length:10},(_,e)=>tierSprites[n+'/'+e]).every(Boolean));return;}
    const c=document.createElement('canvas');c.width=art.width;c.height=art.height;const g=c.getContext('2d');g.drawImage(art,0,0);
    const d=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;
    for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(d[(y*c.width+x)*4+3]>16){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);}
    tierSprites[len+'/'+el]={im:art,l,t,w:r-l+1,h:b-t+1};api.ready=[5,6].every(n=>Array.from({length:10},(_,e)=>tierSprites[n+'/'+e]).every(Boolean));
  };art.onerror=()=>errors.push('merchant snap image failed '+len);art.src='skill-vfx-v4/adios/'+file;}
  for(const len of [5,6])for(let el=0;el<10;el++)loadTier(len,el,'elements/'+len+'-'+el+'.png');
  for(const name of ['adiosVoice','adiosSnap','adiosBoom'])SFX.preloadSample(name);
  V.goldDamage=L=>2+8*(Math.max(1,Math.min(15,L|0))-1)/14;V.cd=0;V.stun=3;
  SK.SKN.merchant[0]='아디오스';
  const merchant=T=>!!T&&ROLES[T.role]?.key==='merchant';
  const unlocked=T=>merchant(T)&&T.side==='me'&&T.len>=5&&SK.skLv(T)>0&&(G?.skillSandbox||window.WDHero?.actOn());
  const cooldown=()=>0;
  const busy=T=>!!T?._adios;
  function canCast(T){return !!G&&!G.over&&api.ready&&unlocked(T)&&!window.WDRoyalPotential?.locked(T)&&G.towers.includes(T)&&!T.stored&&!T.walk&&!T.fuse&&!(T.wbStun>0)&&!T._skillCharging&&!busy(T)&&Number.isFinite(G.gold)&&G.gold>0;}
  function captureIdle(T){
    const c=document.createElement('canvas');c.width=c.height=256;
    const g=c.getContext('2d'),copy=Object.assign(Object.create(T),{face:1,animT:-1,walk:null,born:0}),S=unitSrc(copy);
    if(!S.img||!S.sw||!S.sh)throw Error('Merchant idle is not loaded');
    g.translate(128,230);g.scale(2,2);
    if(S.v2){const v=S.v2;g.translate(v.dx||0,v.dy||0);g.rotate((v.rot||0)*Math.PI/180);g.scale(v.k*v.mx,v.k*v.my);g.drawImage(S.img,S.sx||0,S.sy||0,S.sw,S.sh,-S.fb.cx,-S.fb.foot,S.dw,S.dh);}
    else{const kx=S.dw/S.sw,ky=S.dh/S.sh,k=S.box?UNIT_H/((S.box.b-S.box.t)*ky):1,cx=S.box?(S.box.l+S.box.r)/2*kx:S.fb.cx,foot=S.box?S.box.b*ky:S.fb.foot;g.scale(k,k);g.drawImage(S.img,S.sx||0,0,S.sw,S.sh,-cx,-foot,S.dw,S.dh);}
    return c;
  }
  function cast(T,L){
    if(!canCast(T))return false;
    let idle;try{idle=captureIdle(T);}catch(e){errors.push(String(e));return false;}
    const gold=G.gold,level=SK.skLv(T); // External callers cannot supply a stronger level.
    const size=diameter(gold),s={T,game:G,t:0,gold,level,damage:gold*V.goldDamage(level),x:T.x,y:T.y,cy:T.y+FOOT_DY-32,diameter:size,radius:size/2,el:T.el,idle,cues:new Set(),hit:false,records:[],id:G.nextId++};
    G.gold=0;scenes().push(s);G.adiosScene=s;T._adios=s;T.pend=null;T.tgt=null;T.animT=-1;T.walk=null;
    T.skN=(T.skN|0)+1;G.selTower=null;G.drag=null;G.insp=null;
    for(const name of ['adiosVoice','adiosSnap','adiosBoom'])SFX.preloadSample(name);
    SFX.play('suck',.9);return true;
  }
  SK.CAST.merchant=cast;
  function detonate(s){
    if(s.hit||G!==s.game||G.over)return;
    s.hit=true;s.hitWallAt=nowMs();
    const T=s.T,source=Object.assign(Object.create(T),{_sk:1,_noPassiveProc:1,_adiosDamage:true,_skillOwner:T});
    // Gold damage is fixed: never multiply again by ordinary attack, critical, or skill damage.
    for(const m of G.mobs.slice())if(inRange(s,m)){
      const before=m.hp;damageFixed(m,s.damage,DMG_COL[T.el]||'#fff0c0',true,false,source);
      if(!m.dead&&!m.wbBoss){m.stunT=Math.max(m.stunT||0,3);ccJolt(m);}
      s.records.push({id:m.id,damage:before-m.hp,worldBoss:!!m.wbBoss,stun:m.stunT||0});
    }
    delete T._adios;
    if(G.grid[T.side]?.[T.r]?.[T.c]===T)G.grid[T.side][T.r][T.c]=null;
    const i=G.towers.indexOf(T);if(i>=0)G.towers.splice(i,1);
    if(G.selTower===T)G.selTower=null;
    G.adiosLast={gold:s.gold,level:s.level,damage:s.damage,targets:s.records,at:G.t,diameter:s.diameter,radius:s.radius,center:{x:s.x,y:s.cy}};
    (G.adiosHistory||(G.adiosHistory=[])).push(G.adiosLast);if(G.adiosHistory.length>40)G.adiosHistory.shift();
    G.shake7={t0:nowMs(),a:3.2};
  }
  const beforeUpdate=update;
  update=function(dt){
    beforeUpdate(dt);if(!G)return;
    for(const s of scenes()){
      if(G.over){if(!s.hit){delete s.T._adios;s.cancelled=true;}continue;}
      s.t+=dt/Math.max(1,G.speed||1);
      for(const [key,at,name]of[['voice',VOICE,'adiosVoice'],['snap',SNAP,'adiosSnap'],['boom',BOOM,'adiosBoom']])if(s.t>=at&&!s.cues.has(key)){s.cues.add(key);SFX.sample(name,key==='voice'?.5:.72);}
      if(s.t>=BOOM)detonate(s);
    }
    G.adiosScenes=scenes().filter(s=>!s.cancelled&&s.t<=BOOM+3.6);G.adiosScene=G.adiosScenes.at(-1)||null;
  };
  const beforeTowerAct=towerAct;towerAct=function(T,dt){if(busy(T))return;return beforeTowerAct(T,dt);};
  const beforeDrawTower=drawTower;
  function breathing(t,phase=0){const b=Math.sin(t*TAU/1.6+phase);return{x:1-.012*b,y:1+.028*b};}
  function inRange(s,m){return !!m&&!m.dead&&(m.x-s.x)**2+(m.y-s.cy)**2<=s.radius*s.radius+1e-8;}
  function poseCanvas(s,back){
    if(!back)return s.idle;
    return tierSprites[Math.max(5,Math.min(6,s.T.len))+'/'+s.el].im;
  }
  drawTower=function(T,x,y,sc,ghost,noTag){
    const s=T?._adios;if(!s||ghost)return beforeDrawTower(T,x,y,sc,ghost,noTag);
    const t=s.t,turn=clamp((t-TURN)/.24),back=turn>=.5,heat=out((t-.08)/.22)*(1-clamp((t-.80)/.08));
    const jitter=heat*(1.5+3.5*clamp(t/.7)),dx=Math.sin(t*207)*jitter,dy=Math.sin(t*281)*jitter*.65;
    const foot=y+FOOT_DY;
    // Reuse the small actor buffer, avoiding a new canvas on every frame.
    if(!s.actor){s.actor=document.createElement('canvas');s.actor.width=s.actor.height=256;}
    const buf=s.actor,g=buf.getContext('2d');g.clearRect(0,0,256,256);
    if(back){const a=tierSprites[Math.max(5,Math.min(6,T.len))+'/'+s.el],k=UNIT_H*2/a.h;g.drawImage(poseCanvas(s,true),a.l,a.t,a.w,a.h,128-a.w*k/2,230-a.h*k,a.w*k,a.h*k);}
    else g.drawImage(s.idle,0,0);
    if(heat>0){g.globalCompositeOperation='source-atop';g.fillStyle='rgba(255,25,25,'+(heat*(.55+.10*Math.sin(t*44)))+')';g.fillRect(0,0,256,256);g.globalCompositeOperation='source-over';}
    const focus=1+(FOCUS-1)*out(t/.20);s.actorScale=focus;
    ctx.save();ctx.translate(x+dx,foot+dy);ctx.scale(sc*focus*Math.max(.12,Math.abs(Math.cos(turn*Math.PI))),sc*focus);
    ctx.fillStyle='rgba(0,0,0,.23)';ctx.beginPath();ctx.ellipse(0,1,27,8,0,0,TAU);ctx.fill();
    const breath=breathing(t,T.phase||0);s.breath=breath;ctx.scale(breath.x,breath.y);
    const recoil=t>=SNAP?Math.exp(-(t-SNAP)*30)*.035:0;ctx.rotate(-recoil);ctx.drawImage(buf,-64,-115,128,128);ctx.restore();
    if(!noTag)drawTag(T,x,y);
  };
  const beforeMove=moveTower;moveTower=function(T,r,c){if(busy(T)||busy(G?.grid?.[T.side]?.[r]?.[c]))return false;return beforeMove(T,r,c);};
  const beforeSell=sellTower;sellTower=function(T){if(busy(T))return false;return beforeSell(T);};
  const beforeMerge=doMerge;doMerge=function(side,A,B,...args){if(busy(A)||busy(B))return false;return beforeMerge(side,A,B,...args);};
  if(window.WDStorage){const store=WDStorage.store;WDStorage.store=function(T){if(busy(T))return false;return store(T);};}
  function button(T){if(!unlocked(T))return null;return infoUpgBtn(T,infoRect(T));}
  function drawButton(T){
    const b=button(T);if(!b)return;
    const enabled=canCast(T);ctx.save();if(!enabled)ctx.globalAlpha=.6;
    if(!window.__wdDrawBtnC?.(ctx,'red',b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:9,lw:2,fill:'#bd3d36'});
    const label='아디오스';let fs=Math.min(ifs(19),b.h*.5);ctx.font=canvasFont(fs);while(fs>10&&ctx.measureText(label).width>b.w-12){fs-=.5;ctx.font=canvasFont(fs);}text(label,b.x+b.w/2,b.y+b.h/2,fs,'#fff5df',{stroke:'#30251c',lw:3});ctx.restore();
  }
  const beforeInfo=drawTowerInfo;drawTowerInfo=function(T){const r=beforeInfo(T);drawButton(T);return r;};
  cv.addEventListener('pointerdown',e=>{
    if(!G||WDLobby.open||G.settingsOpen||G.storageOpen||G.over)return;
    const p=toLocal(e),T=G.selTower,b=T&&button(T);
    if(b&&inR(p,b)){e.preventDefault();e.stopImmediatePropagation();SFX.unlock();if(!cast(T)&&!(G.gold>0))toast('골드가 필요해요');return;}
    const q=fzS(p);if(scenes().some(s=>!s.hit&&Math.hypot(q.x-s.x,q.y-s.y)<60)){e.preventDefault();e.stopImmediatePropagation();}
  },{capture:true,passive:false});
  const rgb=(c,a)=>'rgba('+c[0]+','+c[1]+','+c[2]+','+clamp(a)+')';
  const glows=new Map();
  function glow(x,y,r,col,a,soft=false){if(!(r>0&&a>0))return;const key=col.join(',')+soft;let im=glows.get(key);if(!im){im=document.createElement('canvas');im.width=im.height=128;const g=im.getContext('2d'),z=g.createRadialGradient(64,64,0,64,64,64);z.addColorStop(0,soft?rgb(col,.85):'#fff');z.addColorStop(soft?.55:.18,rgb(col,soft?.4:.85));if(!soft)z.addColorStop(.5,rgb(col,.22));z.addColorStop(1,rgb(col,0));g.fillStyle=z;g.fillRect(0,0,128,128);glows.set(key,im);}ctx.save();ctx.globalAlpha=clamp(a);ctx.globalCompositeOperation=soft?'source-over':'lighter';ctx.drawImage(im,x-r,y-r,r*2,r*2);ctx.restore();}
  function ring(x,y,R,w,col,a,core){if(R<1||a<=0)return;ctx.save();ctx.translate(x,y);ctx.scale(1,.88);ctx.globalCompositeOperation='lighter';const g=ctx.createRadialGradient(0,0,Math.max(0,R-w),0,0,R+8);g.addColorStop(0,rgb(col,0));g.addColorStop(.8,rgb(col,.75*a));g.addColorStop(.93,rgb(core,a));g.addColorStop(1,rgb(col,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,R+8,0,TAU);ctx.fill();ctx.restore();}
  function drawCoins(s){
    const t=s.t;if(t<.12||t>1.0)return;
    const b=HUD.gold,A={x:b.x+25,y:b.y+b.h/2},focus=1+(FOCUS-1)*out(t/.20),B={x:fzX(s.x-17*focus),y:fzY(s.y+FOOT_DY-23*focus)},dx=B.x-A.x,dy=B.y-A.y;
    function pos(u){const p=out(u),bow=Math.sin(p*Math.PI)*Math.min(20,Math.abs(dx)*.08);return{x:A.x+dx*p+bow,y:A.y+dy*p};}
    // Separate gold pieces, no connecting line or continuous rope.
    let previous=null;for(let i=0;i<11;i++){const u=(t-(.10+i*.005+i*i*.0013))/(.48+i*.012);if(u<=0||u>=1)continue;const P=pos(u);if(previous&&Math.hypot(P.x-previous.x,P.y-previous.y)<26)continue;previous=P;const a=Math.min(1,u*15,(1-u)*5),size=1-.5*out((u-.5)/.5);ctx.save();ctx.globalAlpha=a;ctx.translate(P.x,P.y);ctx.scale((1+.2*u)*size,(1-.1*u)*size);coinIcon(0,0,8);ctx.restore();}
    const a=out((t-.45)/.35)*(1-clamp((t-.85)/.12));glow(B.x,B.y,15,[255,220,110],a*.5);
  }
  function random(i,s){const q=Math.sin(i*127.1+s.id*19.19)*43758.5453;return q-Math.floor(q);}
  function drawBlast(s){
    const dt=s.t-BOOM;if(dt<0)return;
    const x=s.x,y=s.cy,gy=y,k=s.diameter/620;
    const p=dt/.75;if(p<1){const r=out(p/.28)*128*(1-.4*clamp((p-.28)/.72))*k,a=1-clamp((p-.22)/.78);glow(x,y,r*1.25,[255,150,50],a);glow(x,y,r*.8,[255,226,150],a);glow(x,y,r*.42,[255,255,255],a);}
    for(let i=0;i<9;i++){const delay=random(i+30,s)*.08,q=(dt-delay)/.6;if(q<0||q>1)continue;const an=random(i,s)*TAU,d=(20+random(i+10,s)*65)*k,rr=(26+random(i+20,s)*18)*(.7+out(q)*.9)*k;glow(x+Math.cos(an)*d*out(q),y+Math.sin(an)*d*out(q)*.75,rr,i%2?[255,170,60]:[255,120,40],(1-q)*.8);}
    if(dt<.6)ring(x,gy,out(dt/.6)*310*k,46*k,[255,150,60],1-dt/.6,[255,245,215]);
    if(dt>.08&&dt<.78)ring(x,gy,out((dt-.08)/.7)*250*k,34*k,[255,200,120],(1-(dt-.08)/.7)*.55,[255,230,180]);
    for(let i=0;i<70;i++){const life=.5+random(i+111,s)*.6;if(dt>life)continue;const an=random(i+220,s)*TAU,v=200+random(i+330,s)*520,damp=(1-Math.exp(-1.6*dt))/1.6,px=x+Math.cos(an)*v*damp*k,py=y+(Math.sin(an)*v*.7-(60+random(i+440,s)*200))*damp*k+350*dt*dt*k,a=1-dt/life;ctx.save();ctx.globalAlpha=a;ctx.globalCompositeOperation='lighter';ctx.strokeStyle=i%2?'#ffd89b':'#ffad4e';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(px-Math.cos(an)*v*.025*a,py-Math.sin(an)*v*.018*a);ctx.stroke();ctx.restore();}
    for(let i=0;i<14;i++){const life=1+random(i+600,s)*.8;if(dt>life||dt<.60)continue;const an=random(i+700,s)*TAU,dist=20+random(i+800,s)*70,r=(22+random(i+900,s)*24+dt*14)*k;glow(x+Math.cos(an)*dist*dt,y+10-Math.abs(Math.sin(an))*80*dt,r,[62,54,50],clamp((dt-.60)/.2)*(1-dt/life)*.24,true);}
    if(dt>.7&&dt<3.6)glow(x,gy,95*k,[12,8,6],clamp((dt-.7)/.2)*(1-dt/3.6)*.22,true);
  }
  function drawEffects(){
    for(const s of scenes()){
    if(G.over&&s.hit)s.t=Math.max(s.t,BOOM+(nowMs()-s.hitWallAt)/1000);
    if(s.t>BOOM+3.6)continue;
    drawCoins(s);
    ctx.save();ctx.translate(FZ.tx,FZ.ty);ctx.scale(FZ.z,FZ.z);
    if(s.t>=SNAP&&s.t<BOOM){const p=(s.t-SNAP)/.28,focus=FOCUS,hx=s.x+25*focus,hy=s.y+FOOT_DY-37*focus;glow(hx,hy,28*(1-p*.4),[255,240,200],1-p);ctx.save();ctx.globalCompositeOperation='lighter';ctx.strokeStyle='rgba(255,255,255,'+(1-p)+')';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(hx-30-p*40,hy);ctx.lineTo(hx+30+p*40,hy);ctx.moveTo(hx,hy-18);ctx.lineTo(hx,hy+18);ctx.stroke();ctx.restore();}
    ctx.save();ctx.translate(s.x,s.cy);ctx.scale(1.10,1.10);ctx.translate(-s.x,-s.cy);drawBlast(s);ctx.restore();ctx.restore();
    const dt=s.t-BOOM;
    if(dt>=0&&dt<.4){ctx.save();ctx.fillStyle='rgba(255,252,240,'+(.92*Math.pow(1-dt/.4,1.7))+')';ctx.fillRect(0,0,W,H);ctx.restore();}
    }
    G.adiosScenes=scenes().filter(s=>!s.cancelled&&s.t<=BOOM+3.6);G.adiosScene=G.adiosScenes.at(-1)||null;
    const current=rangeSource();if(current)drawRange(current,rangeAlpha(current),false);
    // No floating Adios text; the supplied voice carries the line.
  }
  function rangeSource(){const T=G?.selTower;if(unlocked(T)&&G.towers.includes(T))return{x:T.x,cy:T.y+FOOT_DY-32,radius:diameter(G.gold)/2,diameter:diameter(G.gold)};return scenes().filter(s=>s.t<BOOM+.5).at(-1);}
  const rangeAlpha=s=>s.t==null||s.t<BOOM?1:1-clamp((s.t-BOOM)/.5);
  function drawRange(s,alpha,world){
    if(world){ctx.save();ctx.globalAlpha=alpha;
    ctx.beginPath();ctx.arc(s.x,s.cy,s.radius,0,TAU);ctx.fillStyle='rgba(255,62,62,.035)';ctx.fill();ctx.setLineDash([10,8]);ctx.lineDashOffset=0;ctx.lineWidth=2.5;ctx.strokeStyle='#ff6058';ctx.stroke();ctx.setLineDash([]);
    for(const m of G.mobs)if(inRange(s,m)){ctx.beginPath();ctx.ellipse(m.x,m.y+3,17,9,0,0,TAU);ctx.strokeStyle='#ff6058';ctx.lineWidth=2;ctx.stroke();}
    ctx.restore();return;}
    ctx.save();ctx.globalAlpha=alpha;panel(158,210,404,56,{r:9,lw:2,fill:'#3e2527',stroke:'#ff7168'});text('실제 타격 지름 '+Math.round(s.diameter)+'px',360,228,24,'#fff3df',{stroke:'#251719',lw:3});text('빨간 점선 안의 적만 피해',360,250,18,'#ffb3a4');ctx.restore();
  }
  const beforeFx=drawFx;drawFx=function(ui){const r=beforeFx(ui);if(G){if(ui)drawEffects();else{for(const s of scenes())if(s.t<BOOM+.5)drawRange(s,rangeAlpha(s),true);const T=G.selTower;if(unlocked(T)&&!busy(T)){const s=rangeSource();if(s)drawRange(s,1,true);}}}return r;};
  const reservedDisplay=()=>scenes().reduce((sum,s)=>sum+remaining(s),0);
  const beforePlaque=plaque;plaque=function(b,icon,value){if(b===HUD.gold&&scenes().some(s=>s.t<CASH_END))return _plaque10(b,icon,fmt(Math.round(Math.max(0,G.gold-(typeof GPEND9==='number'?GPEND9:0))+reservedDisplay())));return beforePlaque(b,icon,value);};
  Object.assign(api,{canCast,cast,unlocked,cooldown,button,drawEffects,diameter,remaining,breathing,inRange,displayedGold:()=>G?G.gold+reservedDisplay():0});
  // Keep scene as a live getter (Object.assign would evaluate the accessor).
  Object.defineProperty(api,'scene',{get:()=>G?.adiosScene});
  Object.defineProperty(api,'scenes',{get:scenes});
  Object.assign(window.__wd,{update,towerAct,drawTower,drawTowerInfo,drawFx,moveTower,sellTower,doMerge});
})();
