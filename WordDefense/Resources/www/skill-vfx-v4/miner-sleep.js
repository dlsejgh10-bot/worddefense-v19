/* 꿀잠: tower-local growth. Game time drives rolls; no wall-clock/offline rolls. */
(() => {
  'use strict';
  const SK=window.__wd.WD_SKILL,V=SK.V.miner;
  const sheets={};for(const len of [4,5,6]){const im=new Image();im.src='skill-vfx-v4/motions/miner-sleep-'+len+'-elements.png';sheets[len]=im;}
  const elementFrames={"4":[[29,72,371,260],[405,72,376,260],[791,72,374,260],[1174,72,373,261],[1555,72,378,262],[29,459,371,262],[408,459,375,260],[791,459,375,261],[1175,458,375,261],[1559,459,380,263]],"5":[[31,61,359,266],[419,61,360,266],[805,60,362,267],[1193,60,361,267],[1580,60,364,267],[31,437,359,266],[419,437,360,266],[804,436,363,267],[1193,437,362,266],[1580,437,365,266]],"6":[[28,28,367,308],[415,29,368,307],[803,28,366,308],[1191,28,367,308],[1578,28,369,308],[28,422,368,308],[416,424,368,306],[804,422,367,308],[1191,422,367,308],[1578,422,369,308]]};
  const isMiner=T=>!!T&&ROLES[T.role]?.key==='miner';
  const unlocked=T=>isMiner(T)&&(T.side==='me'||window.WDWelcomeAI?.smith(T))&&SK.psLv(T)>0;
  const levelOf=T=>Math.max(0,Math.floor(Number(T?.sleepLevel)||0));
  const bonus=T=>isMiner(T)?Math.pow(1+V.sleepAtk(SK.psLv(T)),levelOf(T))-1:0;
  function sleep(T){
    if(!G||G.over||!G.towers.includes(T)||!unlocked(T)||T.walk||T.wbStun>0||T.sleeping)return false;
    // Do not interrupt an already committed active skill or its delayed damage.
    if(T._skillCharging||T.skPause>0||G.stones<5)return false;
    G.stones-=5;
    T.sleeping=true;T.sleepClock=0;T.sleepSnore=0;T.sleepZAt=G.t;T.pend=null;T.animT=-1;T.tgt=null;
    T._minerEruption=null;T._qaPassive=false;return true;
  }
  function wake(T){
    if(!G||G.over||!G.towers.includes(T)||!unlocked(T)||!T.sleeping)return false;
    T.sleeping=false;T.sleepClock=0;T.sleepSnore=0;T.pend=null;T.animT=-1;T.cd=0;
    return true;
  }
  function upgrade(T){T.sleepLevel=levelOf(T)+1;upgradeFx(T);}
  function upgradeFx(T){
    T.sleepUpgradeAt=G.t;
    // The permanent counter below shows the current level; no transient duplicate number.
    SFX.play('minerDreamLevel3',.6);
  }
  function tick(T,dt){
    if(!T.sleeping)return false;
    T.pend=null;T.animT=-1;T.tgt=null;
    if(!unlocked(T)){T.sleeping=false;return false;}
    if(!G||G.over||T.walk||T.wbStun>0||!(dt>0))return true;
    T.sleepClock=(T.sleepClock||0)+dt;
    while(T.sleepClock+1e-9>=1){
      T.sleepClock=Math.max(0,T.sleepClock-1);
      if(rand()<V.sleepP)upgrade(T);
    }
    T.sleepSnore=(T.sleepSnore||0)-dt;
    if(T.sleepSnore<=0){T.sleepSnore+=3;SFX.play('minerSnore',.51);}
    return true;
  }
  // 12/07: one toggle button under the selected miner on the field, same place and size as the merchant's 배팅 button.
  function fieldRect(T,x=T.x,y=T.y){const w=Math.min(160,Math.max(132,PLOTS[T.side].w/COLS+16));return{x:x-w/2,y:y+FOOT_DY+36,w,h:52};}
  function visible(T){return !!G&&G.selTower===T&&T.side==='me'&&unlocked(T)&&!T.stored&&!(T.hideUntil&&nowMs()<T.hideUntil);}
  function buttons(T){return visible(T)?[fieldRect(T)]:null;}
  function canSleep(T){return !T.sleeping&&!T.walk&&!(T.wbStun>0)&&!(T.skPause>0)&&!T._skillCharging&&G.stones>=5;}
  function drawFieldButton(T,b){
    const awake=!T.sleeping,ok=!G.over&&(awake?canSleep(T):true),color=ok?(awake?'blue':'green'):'gray';
    if(!window.__wdDrawBtnC?.(ctx,color,b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:7,lw:2,fill:ok?(awake?'#345976':'#3f7a3a'):'#9b9079',stroke:'#2a3a4a'});
    const fs=17,style={stroke:'#30251c',lw:2.5},yy=b.y+b.h/2;ctx.save();
    if(!awake)text('깨우기',b.x+b.w/2,yy,fs,'#fff8ec',style);
    else{ctx.font=canvasFont(fs);const label='재우기',tw=ctx.measureText(label).width,total=tw+28,left=b.x+(b.w-total)/2;
      text(label,left,yy,fs,'#fff8ec',Object.assign({align:'left'},style));stoneIcon(left+tw+12,yy,5);text('5',left+total,yy,fs,'#fff8ec',Object.assign({align:'right'},style));}
    ctx.restore();
  }
  function drawButtons(){}   // info panel no longer has sleep buttons
  function tap(p){
    if(!G||G.over||G.storageOpen||G.settingsOpen)return false;const T=G.selTower;
    if(T&&inR(p,infoRect(T)))return false;
    if(!T||!visible(T)||!G.towers.includes(T))return false;
    const q=typeof fzS==='function'?fzS(p):p;if(!inR(q,fieldRect(T)))return false;
    if(T.sleeping){if(wake(T))SFX.play('minerWakeBtn');}
    else if(G.stones<5)toast('클로버 5개가 필요해요');
    else if(sleep(T))SFX.play('minerSleepBtn');
    return true;
  }
  function upgradeStretch(age){
    if(!(age>=0&&age<.48))return {x:1,y:1};
    const keys=[[0,1],[.075,1.12],[.19,.97],[.34,1.015],[.48,1]];
    let i=1;while(i<keys.length-1&&age>keys[i][0])i++;
    const [ta,va]=keys[i-1],[tb,vb]=keys[i],q=(age-ta)/(tb-ta),e=q*q*(3-2*q),y=va+(vb-va)*e;
    return {x:1-(y-1)*.38,y};
  }
  function draw(T,x,y,sc,ghost,noTag){
    if(ghost||!isMiner(T)||!T.sleeping)return false;
    const idle=Object.assign(Object.create(T),{animT:-1,animDur:0,walk:null}),S=unitSrc(idle);
    const b=Math.sin(G.t*2.1+(T.phase||0)),fy=y+FOOT_DY,motion=upgradeStretch(T.sleepUpgradeAt==null?-1:G.t-T.sleepUpgradeAt);
    ctx.save();ctx.fillStyle='rgba(0,0,0,.25)';ctx.beginPath();ctx.ellipse(x,fy+1,27*sc,8*sc,0,0,Math.PI*2);ctx.fill();
    drawAura(T,x,fy,sc);drawMainAura(T,x,fy,sc);
    const len=Math.max(4,Math.min(6,T.len)),sheet=sheets[len],frames=elementFrames[len];
    if(sheet.complete&&sheet.naturalWidth&&frames){
      const f=frames[Math.max(0,Math.min(9,T.el))],k=98*sc/Math.max(...frames.map(v=>v[2]));
      // The selected first pose stays fixed; only a small foot-anchored breathing stretch loops.
      const w=f[2]*k*(1-.009*b)*motion.x,h=f[3]*k*(1+.018*b)*motion.y;
      ctx.drawImage(sheet,f[0],f[1],f[2],f[3],x-w/2,fy-h,w,h);
    }else{
      ctx.translate(x,fy);ctx.rotate(-.14+.015*b);
      drawUnitFx(idle,S,0,0,sc*(1.06-.025*b)*motion.x,sc*(.64+.025*b)*motion.y,false);
    }
    ctx.restore();
    const cycle=((G.t-(T.sleepZAt??0))%8+8)%8;
    for(let i=0;i<3;i++){
      const age=cycle-i*.4;if(age<0||age>=1.4)continue;
      const q=age/1.4;ctx.save();ctx.globalAlpha=.85*Math.sin(Math.PI*q);
      text('z',x+(22+i*10+q*12)*sc,fy-(37+i*10+q*24)*sc,(14+i*4+q*4)*sc,'#fff4da',{stroke:'#3c302b',lw:3});ctx.restore();
    }
    return true;
  }
  const act=towerAct;towerAct=function(T,dt){if(tick(T,dt))return;return act(T,dt);};
  const attack=fireAttack;fireAttack=function(T,tgt){if(T?.sleeping&&isMiner(T))return;return attack(T,tgt);};
  const support=updateSupport;updateSupport=function(dt){support(dt);if(G)for(const T of G.towers)if(isMiner(T)){T._sleepAppliedMul=1+bonus(T);T.dmgMult*=T._sleepAppliedMul;}};
  const cast=SK.CAST.miner;SK.CAST.miner=function(T,L){if(T.sleeping)return false;return cast(T,L);};
  const move=moveTower;moveTower=function(T,r,c){
    const other=G?.grid?.[T.side]?.[r]?.[c];
    if(T.sleeping||other?.sleeping){toast('잠든 마이너는 깨워야 옮길 수 있어요');return false;}
    return move(T,r,c);
  };
  const mergeBeforeSleep=doMerge;
  doMerge=function(side,A,B,word,...presentation){
    const level=Math.max(levelOf(A),levelOf(B)),sleeping=!!B.sleeping,clock=B.sleepClock||0,snore=B.sleepSnore||0,zAt=B.sleepZAt;
    const result=mergeBeforeSleep(side,A,B,word,...presentation);
    if(result&&isMiner(result)){result.sleepLevel=level;result.sleeping=sleeping;result.sleepClock=clock;result.sleepSnore=snore;result.sleepZAt=zAt;}
    else if(result){delete result.sleepLevel;delete result.sleeping;}
    return result;
  };
  window.__wd.doMerge=doMerge;
  const drawFxBeforeDream=drawFx;drawFx=function(ui){const result=drawFxBeforeDream.apply(this,arguments);if(!ui&&G)for(const T of G.towers)if(T.sleepUpgradeAt!=null)window.WDMinerDreamLevel3?.draw(ctx,T,G.t-T.sleepUpgradeAt);return result;};
  /* 12/11 사용자 지시: 꿀잠 강화 숫자 색 = 우리 등급(검 강화 등급표 SW_GR 와 같은 구간·색). +1~4 일반 · +5~8 희귀 · +9~12 레어 · +13~16 카오스 · +17~19 전설 · +20부터 신화 */
  const LV_TIER=[[20,'#ff4f6d','#fff0b0'],[17,'#f6b82e',null],[13,'#a460e6',null],[9,'#4a93ea',null],[5,'#4fbf78',null],[1,'#d6dbe2',null]];
  function drawLevel(T){
    const lv=levelOf(T),tier=LV_TIER.find(v=>lv>=v[0]),x=T.x,y=T.y-(T.sleeping?50:48);
    if(lv<13){text('+'+lv,x,y,22,tier[1],{stroke:'#211b18',lw:5});return;}
    const top=lv>=20;
    ctx.save();
    softDot(x,y,top?30:22,tier[1],top?.5+.15*Math.sin(G.t*5):.35);   /* 뒤 은은한 빛 (카오스부터) */
    ctx.translate(x,y);
    text('+'+lv,0,0,top?25:23,tier[1],{stroke:'#211b18',lw:5});
    if(top){const s=(G.t*.7%1.6)-.3;if(s>=0&&s<=1){ctx.globalAlpha=Math.sin(s*Math.PI)*.9;star4(-14+28*s,-9,5,tier[2],1);}}   /* 신화: 반짝 별이 숫자 위를 지나감 */
    ctx.restore();ctx.globalAlpha=1;
  }
  const drawFieldBeforeSleep=drawField;drawField=function(){const result=drawFieldBeforeSleep.apply(this,arguments);if(G)for(const T of G.towers)if(isMiner(T)&&levelOf(T)>0)drawLevel(T);
    // 12/07: button drawn after the whole field (units, mobs, effects) so nothing covers it; same field zoom as taps (fzS).
    const T=G?.selTower;if(T&&visible(T)){ctx.save();if(typeof FZ!=='undefined'&&FZ){ctx.translate(FZ.tx,FZ.ty);ctx.scale(FZ.z,FZ.z);}drawFieldButton(T,fieldRect(T));ctx.restore();}
    return result;};
  window.WDMinerSleep={unlocked,bonus,sleep,wake,tick,upgrade,upgradeFx,upgradeStretch,buttons,fieldRect,drawButtons,tap,draw};
  Object.assign(window.__wd,{towerAct,fireAttack,updateSupport});
})();
