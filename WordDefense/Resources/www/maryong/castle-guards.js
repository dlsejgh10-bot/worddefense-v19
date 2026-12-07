/* Maryong-only castle defenders. Reuses native warrior motion, slash and audio. */
(()=>{'use strict';
 const Model=window.WDCastleGuardModel,atlas={},pending=new Set(),stats={spawned:0,strikes:0,arrivals:0,deaths:0};
 const active=()=>G?.wb&&window.WDWorldBoss.isMaryong(G.wb)&&!G.over;
 function load(){if(atlas.soldier||pending.has('sheet'))return;pending.add('sheet');const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=384;c.height=256;c.getContext('2d').drawImage(im,0,0,c.width,c.height);atlas.soldier=atlas.knight=c;pending.delete('sheet');};im.onerror=()=>pending.delete('sheet');im.src='maryong/assets/castle-guards-style-v2.png';}
 function pos(g){const p=pathPos(PATHS[g.lane],g.d,{x:0,y:0,dx:0});if(p.dx)g.face=-p.dx;else if(!g.face)g.face=g.lane==='wb'?-1:1;return p;}
 function say(g,line,allowSoldier=false){if(!g.knight&&!allowSoldier)return;g.bubble={text:line,until:state().time+3};}
 function emit(kind,g,m){
  const s=state();if(!s)return;
  if(kind==='spawn'){stats.spawned++;s.armies??={};s.armies[g.batch]??={killed:0,arrived:0,announced:false};s.castleAt=s.time;if(g.knight){s.captainLost??={};s.captainLost[g.batch+':'+g.lane]=false;}say(g,'제'+g.batch+'부대, 돌격!');}
  if(kind==='contact'){const a=window.WDCastleGuardLines.captain||window.WDCastleGuardLines.contact;if(g.knight){if(!s.lineDeck?.length){s.lineDeck=a.map((_,i)=>i);for(let i=s.lineDeck.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s.lineDeck[i],s.lineDeck[j]]=[s.lineDeck[j],s.lineDeck[i]];}}say(g,a[s.lineDeck.pop()]);}else if(Math.random()<.4){const lines=s.captainLost?.[g.batch+':'+g.lane]?window.WDCastleGuardLines.fallen:window.WDCastleGuardLines.soldier;say(g,lines[Math.random()*lines.length|0],true);}}
  if(kind==='strike'){stats.strikes++;const p=pos(g),source={id:'castle-guard-'+g.id,side:'me',role:ROLES.findIndex(r=>r.key==='warrior'),el:0,len:2,x:p.x,y:p.y,face:g.face||1,_castleGuard:true};damage(m,100*armorMult(m),DMG_COL[0],true,false,source,100,'physical');SFX.play(ROLE_SFX.warrior);addFx({k:'slash',x:m.x,y:m.y-8,col:EFX[0],life:.24,dir:source.face,el:0});}
  if(kind==='hurt')g.hurtAt=s.time;
  if(kind==='death'){stats.deaths++;const army=s.armies?.[g.batch];if(army){army.killed++;if(army.killed===10&&!army.announced){army.announced=true;s.castleQueue??=[];const lines=window.WDCastleGuardLines.castle;s.castleQueue.push(lines[Math.random()*lines.length|0].replace('{번호}',g.batch));}}if(g.knight){s.captainLost??={};s.captainLost[g.batch+':'+g.lane]=true;}const p=pos(g);window.WDDeathEffect?.skull(p.x,p.y-(g.knight?54:48)*.5);SFX.play('die');}
  if(kind==='arrive'){stats.arrivals++;const army=s.armies?.[g.batch];if(army)army.arrived++;window.WDMaryongBreak?.reduceStamina(20);window.WDMaryongBreakFeedback?.portalHit();}
 }
 function state(){if(!active())return null;if(!G.wb.castleGuards){load('soldier');load('knight');G.wb.castleGuards=Model.create({wb:PATHS.wb,wbRight:PATHS.wbRight},G.wb.castleGuardSpeed||0,emit);}return G.wb.castleGuards;}
 function wave(id,speed){if(!active())return;G.wb.castleGuardSpeed=speed;const s=state();if(s)Model.batch(s,id);}
 function tick(dt){const s=state();if(!s)return;for(const m of G.mobs)if(m.wbMob)m._guardGameTime=G.t;Model.tick(s,window.WDMaryongBreak?.spawnDelta(dt)??dt,G.mobs);if(s.castleQueue?.length&&(!s.castleBubble||s.castleBubble.until<=s.time))s.castleBubble={text:s.castleQueue.shift(),until:s.time+3};}
 function limit(m,to){const s=active()&&G.wb.castleGuards;return s?Model.limit(s,m,to):to;}
 function castleMotion(){const s=active()&&G.wb.castleGuards;if(!s||s.castleAt==null)return null;const t=s.time-s.castleAt;if(t<0||t>.42)return null;const k=Math.sin(t/.42*Math.PI*3)*Math.exp(-t*8);return{x:1+.075*k,y:1-.09*k};}
 function bubble(g,p,h){const s=state(),b=g.bubble;if(!b||b.until<=s.time)return;ctx.save();ctx.font=canvasFont(18);const w=Math.min(310,ctx.measureText(b.text).width+26),x=clamp(p.x-w/2+(g.lane==='wb'?-40:g.lane==='wbRight'?40:0),8,W-w-8),y=p.y-h-49;ctx.globalAlpha=Math.min(1,(b.until-s.time)/.2);rr(x,y,w,34,10);ctx.fillStyle='#33353c';ctx.fill();const tail=clamp(p.x,x+15,x+w-15);ctx.beginPath();ctx.moveTo(tail-5,y+33);ctx.lineTo(tail,y+41);ctx.lineTo(tail+5,y+33);ctx.fill();text(b.text,x+w/2,y+17,18,'#fff',{stroke:null,lw:0});ctx.restore();}
 function draw(){const s=active()&&G.wb.castleGuards;if(!s)return;for(const g of s.guards){const im=atlas[g.knight?'knight':'soldier'];if(!im)continue;const p=pos(g),h=g.knight?54:48,age=s.time-g.attackAt,attacking=!(g.stunUntil>s.time)&&age>=0&&age<U2T.TOT,m=attacking?u2Motion(age,true):['i',1,1,0,0,0],frame=m[0]==='w'?1:m[0]==='a'?2:0,k=h/(128*.86),face=g.face||1,born=Math.min(1,(s.time-g.born)/.18),hurt=Math.max(0,1-(s.time-(g.hurtAt??-99))/.18);
   const walk=g.walking?Math.abs(Math.sin(s.time*9))*2:0,breath=attacking?0:Math.sin(s.time*6.2832/1.6+g.id)*.022;
   ctx.save();ctx.translate(p.x+(m[4]-hurt*2)*face,p.y-walk);ctx.rotate(m[3]*face*Math.PI/180);ctx.scale(face*k*m[1]*(1-breath)*(.7+.3*born),k*m[2]*(1+breath)*(.7+.3*born));ctx.drawImage(im,frame*128,g.knight?128:0,128,128,-128*.5,-128*.96,128,128);ctx.restore();
   if(g.stunUntil>s.time)for(let i=0;i<3;i++){const a=s.time*6+i*2.09;text('★',p.x+Math.cos(a)*13,p.y-h-15+Math.sin(a)*3,11,'#ffd93a',{stroke:COL.ink,lw:2});}
   if(g.hp<g.maxHp)window.WDCombatBars?.small(p.x,p.y-h-7,g.hp,g.maxHp,true);
  }}
 const oldField=drawField;drawField=function(){const r=oldField.apply(this,arguments);const s=active()&&G.wb.castleGuards;if(s){for(const g of s.guards)bubble(g,pos(g),g.knight?54:48);if(s.castleBubble){const q=window.__wdWBG.gateGeo();bubble({lane:'castle',bubble:s.castleBubble},{x:q.cx,y:q.by},q.h);}}return r;};
 window.WDCastleGuard={stun:seconds=>Model.stun(state(),seconds),wave,tick,limit,castleMotion,draw,state,stats};if(window.__wd)window.__wd.drawField=drawField;
})();
