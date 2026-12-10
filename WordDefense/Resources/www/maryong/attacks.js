/* A warning and its collision always share the same frozen circle. */
window.MaryongAttackModel=(()=>{'use strict';
 const current=()=>window.WDWorldBoss.isMaryong(G?.wb)?G.wb:null;
 /* 12/09: 5분(광폭화)부터 마룡 강화 = 차징 30% 빠르게, CC 2배, 쿨 20% 감소 */
 const rage=B=>!!B?.rage;   // 페이즈 전환(5분, 그로기 끝난 뒤) 때 index.html wbTick 이 켬
 const CHARGE_X=1.3,CC_X=2,COOL_X=.8;
 const cool=B=>rnd(20/3,40/3)*(rage(B)?COOL_X:1);
 const cc=B=>rage(B)?CC_X:1;
 const circle=(r,c,radius=43)=>{const q=cellRect('me',r,c);return {x:q.cx,y:q.cy,radius};};
 function position(T){if(G.drag?.active&&G.drag.T===T)return{x:G.drag.x,y:G.drag.y-4};return{x:T.x,y:T.y};}
 function contains(s,T){const p=position(T),q=s.circle;return (p.x-q.x)**2+(p.y-q.y)**2<=q.radius*q.radius;}
 function enqueue(r,c,delay=0,options={}){const B=current();if(!B)return null;const q=cellRect('me',r,c),shape=circle(r,c,options.radius||43),s={r,c,x:q.cx,y:q.cy,cell:{...q},circle:shape,t:-delay,fill:options.fill||1,hit:false,hits:[],seed:Math.floor(Math.random()*1e6),...options};if(rage(B))s.fill/=CHARGE_X;B.strikes.push(s);return s;}
 function cast(mode){const B=current();if(!B||window.WDMaryongBreak?.stunned())return false;B.maryongCycle??={first:false,weak:0,variant:0};const cycle=B.maryongCycle;
  mode??=cycle.weak>=3?'x':cycle.variant++%2?'burst':'scatter';cycle.first=true;
  if(mode==='double')mode='burst';B.maryongMode=mode;window.WDMaryong?.roar(mode);B.castT=B.t;B.castFill=(mode==='x'?2:1.5)/(rage(B)?CHARGE_X:1);window.WDMaryong?.eyeFlash?.(mode);
  if(mode==='x'){for(let r=0;r<5;r++)for(const c of new Set([r,4-r]))enqueue(r,c,r*.1,{mode,fill:2});cycle.first=true;cycle.weak=0;B.maryongWarpAt=B.t+.7;}
  else if(mode==='scatter'){const cells=Array.from({length:25},(_,i)=>({r:Math.floor(i/5),c:i%5}));for(let i=24;i>0;i--){const j=Math.floor(rand()*(i+1));[cells[i],cells[j]]=[cells[j],cells[i]];}for(const [i,q]of cells.slice(0,5).entries())enqueue(q.r,q.c,i*.1,{mode,fill:1.5});cycle.weak++;}
  else if(mode==='burst'){const live=G.towers.filter(T=>T.side==='me'&&!T.stored&&!T.fuse);if(!live.length)return false;const T=live[Math.floor(rand()*live.length)],p=position(T),q=cellAt('me',p.x,p.y)||{r:T.r,c:T.c};enqueue(q.r,q.c,0,{mode,targetId:T.id,fill:1.5});cycle.weak++;}
  B.lastBoltN=B.strikes.filter(s=>!s.hit).length;(B.maryongCastLog??=[]).push({t:B.t,mode,weak:cycle.weak});return true;
 }
 function recoveryRoarStun(){const B=current();if(!B||G.over)return 0;const d=cc(B);window.WDCastleGuard?.stun(d);let n=0;for(const T of G.towers){if(T.stored||T.fuse)continue;T.wbStun=Math.max(T.wbStun||0,d);T.wbStunUntil=Math.max(T.wbStunUntil||0,B.t+d);T.tgt=null;T.pend=null;n++;}return n;}
 function recoverBurst(){const B=current();if(!B||window.WDMaryongBreak?.stunned())return false;const live=G.towers.filter(T=>T.side==='me'&&!T.stored&&!T.fuse);if(!live.length)return false;for(let i=live.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[live[i],live[j]]=[live[j],live[i]];}B.maryongMode='burst';B.castT=B.t;B.castFill=1.5/(rage(B)?CHARGE_X:1);window.WDMaryong?.eyeFlash?.('burst');const cycle=B.maryongCycle??={first:false,weak:0,variant:0};cycle.first=true;cycle.weak++;for(let i=0;i<3;i++){const T=live[i%live.length],p=position(T),q=cellAt('me',p.x,p.y)||{r:T.r,c:T.c};enqueue(q.r,q.c,i*.1,{mode:'burst',targetId:T.id,fill:1.5});}B.lastBoltN=B.strikes.filter(s=>!s.hit).length;B.boltT=cool(B);(B.maryongCastLog??=[]).push({t:B.t,mode:'recovery-burst',weak:cycle.weak});return true;}
 function schedule(dt){const B=current();if(!B)return;if(window.WDMaryongBreak?.stunned())return;const C=B.maryongCycle??={first:false,weak:0,variant:0};if(!C.first){if(B.radio?.k==='start'||B.radioQ?.some(q=>q.k==='start'))return;if(C.introDoneAt==null)C.introDoneAt=B.t;if(B.t>=8){if(cast())B.boltT=cool(B);}return;}B.boltT-=dt;if(B.boltT<=0)B.boltT=cast()?cool(B):1;}
 function strike(s){if(!current()||s.hit)return;s.hit=true;s.ht=s.t;const B=G.wb;const hits=G.towers.filter(T=>T.side==='me'&&!T.stored&&contains(s,T));s.hits=hits;
  // 필살기(X) 번개는 맞은 우리 유닛을 즉사시킨다.
  if(s.mode==='x'){for(const T of hits){if(G.drag?.T===T)G.drag=null;try{addFx({k:'ring',x:T.x,y:T.y,r0:10,r1:58,col:'#7a3cc8',life:.4,w:6});addFx({k:'puff',x:T.x,y:T.y+10,life:.5,s:1.4});}catch(e){}if(G.towers.includes(T))removeTower(T);}B.maryongKills=(B.maryongKills||0)+hits.length;}
  else{const d=cc(B);for(const T of hits){T.wbStun=Math.max(T.wbStun||0,5*d);T.wbStunUntil=B.t+5*d;T.wbBlindUntil=B.t+10*d;T.tgt=null;T.pend=null;T.squash=1;window.WDMaryong?.kick(T,s.burstOnly?1.5:1);if(G.drag?.T===T)G.drag=null;}}
  if(s.mode==='burst'&&!s.burstOnly){enqueue(s.r,s.c,0,{mode:'burst',burstOnly:true,radius:146,fill:.65});}
  window.WDMaryong?.screenShake(s.burstOnly?14:s.mode==='x'?11:9);B.flash=0;if(!s.burstOnly)window.WDMaryong?.impact(s);else window.WDMaryong?.sound();B.punchT=B.t;
 }
 return{rage,circle,position,contains,enqueue,cast,recoverBurst,recoveryRoarStun,schedule,strike};
})();
