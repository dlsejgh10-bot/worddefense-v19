/* Per-unit, per-run Meteor upgrades. Ordinary attacks and mage passive are unchanged. */
(()=>{'use strict';
 const SK=window.__wd.WD_SKILL,MAX=10;
 const isMage=T=>!!T&&ROLES[T.role]?.key==='mage';
 const levelOf=T=>isMage(T)?Math.max(0,Math.min(MAX,Math.floor(Number(T.meteorLevel)||0))):0;
 const mult=T=>1+.05*levelOf(T);
 const costOf=T=>levelOf(T)>=MAX?null:2;
 const unlocked=T=>isMage(T)&&T.side==='me'&&SK.skLv(T)>0;
 const usable=T=>!!G&&!G.over&&unlocked(T)&&G.towers.includes(T)&&!T.stored&&!T.walk&&!T.fuse&&!(T.wbStun>0);
 function upgrade(T){
  if(!usable(T)||levelOf(T)>=MAX)return false;
  const cost=costOf(T);if(G.stones<cost){toast('클로버가 부족해요');return false;}
  G.stones-=cost;T.meteorLevel=levelOf(T)+1;
  // Reuse the actual 꿀잠 level-up sound and its existing drawing path.
  window.WDMinerSleep.upgradeFx(T);
  return true;
 }
 function button(T,r=infoRect(T)){
  if(!unlocked(T))return null;
  const L=infoLayout(T,infoText(T));
  return{x:r.x+L.pad,y:r.y+r.h-L.pad-2*L.btnH-L.gap,w:r.w-2*L.pad,h:L.btnH};
 }
 function drawButtons(T,r){
  const b=button(T,r);if(!b)return;
  const max=levelOf(T)>=MAX,enabled=usable(T)&&!max&&G.stones>=costOf(T),color=enabled?'green':'gray';
  if(!window.__wdDrawBtnC?.(ctx,color,b.x,b.y,b.w,b.h))panel(b.x,b.y,b.w,b.h,{r:9,lw:2,fill:enabled?'#9dca6d':'#99918a'});
  const fs=Math.min(ifs(18),b.h*.50),label=max?'메테오 MAX':'메테오 +1',style={stroke:'#30251c',lw:3};
  if(max){text(label,b.x+b.w/2,b.y+b.h/2,fs,'#fff8ec',style);return;}
  const cost=String(costOf(T)),gap=ifs(5),icon=fs*1.15;ctx.font=canvasFont(fs);
  const a=ctx.measureText(label).width,c=ctx.measureText(cost).width,total=a+gap+icon+gap+c,x=b.x+(b.w-total)/2,y=b.y+b.h/2;
  text(label,x,y,fs,'#fff8ec',{...style,align:'left'});stoneIcon(x+a+gap+icon/2,y,icon/2.7);text(cost,x+a+2*gap+icon,y,fs,'#fff8ec',{...style,align:'left'});
 }
 function tap(p){const T=G?.selTower,b=T&&button(T);if(!b||!inR(p,b))return false;upgrade(T);return true;}
 const oldMerge=doMerge;doMerge=function(side,A,B,word,...args){
  const level=Math.max(levelOf(A),levelOf(B)),result=oldMerge(side,A,B,word,...args);
  if(result){if(isMage(result))result.meteorLevel=level;else delete result.meteorLevel;}return result;
 };
 const oldDraw=drawTower;drawTower=function(T,x,y,sc,ghost,noTag){
  const age=T?.sleepUpgradeAt==null?-1:G.t-T.sleepUpgradeAt;
  if(ghost||!isMage(T)||age<0||age>=.48)return oldDraw(T,x,y,sc,ghost,noTag);
  const motion=WDMinerSleep.upgradeStretch(age),fy=y+FOOT_DY*sc;
  ctx.save();ctx.translate(x,fy);ctx.scale(motion.x,motion.y);ctx.translate(-x,-fy);try{oldDraw(T,x,y,sc,ghost,true);}finally{ctx.restore();}
  if(!noTag)drawTag(T,x,y);
 };
 const oldField=drawField;drawField=function(){const result=oldField.apply(this,arguments);if(G)for(const T of G.towers)if(isMage(T)&&levelOf(T)>0)text('+'+levelOf(T),T.x,T.y-48,22,'#fff1c6',{stroke:'#211b18',lw:5});return result;};
 window.WDMageMeteor={isMage,levelOf,mult,costOf,unlocked,usable,upgrade,button,drawButtons,tap,maxLevel:MAX};
 Object.assign(window.__wd,{doMerge,drawTower});
})();
