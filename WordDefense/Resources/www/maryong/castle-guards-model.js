/* Path-distance infantry simulation. Independent of tower slots and unit buffs. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.WDCastleGuardModel=api;})(globalThis,()=>{
 'use strict';const LANE_MAX=5,REACH=30,SPACING=16,RELEASE=(.24+.14*.3)/.93*.8;
 function create(paths,speed,emit=()=>{}){return{paths,speed,emit,time:0,nextId:1,guards:[],queue:[],batches:new Set()};}
 function batch(s,id){if(s.batches.has(id))return;s.batches.add(id);for(let i=0;i<5;i++)for(const lane of ['wb','wbRight'])s.queue.push({at:s.time+.2+i*1.5,lane,batch:id,knight:i===0});s.queue.sort((a,b)=>a.at-b.at);}
 function eligible(m,lane){return m.wbMob&&!m.dead&&m.portal===lane;}
 function target(s,g,mobs){let best=null;for(const m of mobs)if(eligible(m,g.lane)&&m.d<=g.d+1&&(!best||m.d>best.d))best=m;return best;}
 function tick(s,dt,mobs){if(!(dt>0))return;let left=dt;while(left>1e-9){const d=Math.min(.05,left);left-=d;step(s,d,mobs);}}
 function step(s,dt,mobs){s.time+=dt;
  while(s.queue.length&&s.queue[0].at<=s.time+1e-9){const q=s.queue.shift();if(s.guards.filter(o=>!o.dead&&o.lane===q.lane).length>=LANE_MAX)continue;/* 12/09: 길마다 살아있는 병사 최대 5명 */const g={id:s.nextId++,lane:q.lane,batch:q.batch,knight:q.knight,d:s.paths[q.lane].total,hp:q.knight?4:2,maxHp:q.knight?4:2,born:s.time,attackAt:-99,nextAttack:0,pending:null,dead:false,contact:false,stunUntil:s.roarUntil||0};s.guards.push(g);s.emit('spawn',g);}
  s.guards.sort((a,b)=>a.d-b.d);
  const fronts={};for(const g of s.guards){if(g.dead)continue;const held=g.stunUntil>s.time,before=g.d,m=target(s,g,mobs);let stop=m?m.d+REACH:0;const ahead=fronts[g.lane];if(ahead&&!ahead.dead)stop=Math.max(stop,ahead.d+SPACING);
   g.d=Math.min(s.paths[g.lane].total,Math.max(stop,g.d-(held?0:s.speed*dt)));g.walking=g.d<before-1e-8;fronts[g.lane]=g;
   const near=m&&g.d-m.d<=REACH+1;
   if(near&&!g.contact){g.contact=true;s.emit('contact',g,m);}
   if(!held&&g.pending&&s.time>=g.pending.at){const p=g.pending;g.pending=null;const hit=!p.mob.dead&&Math.abs(g.d-p.mob.d)<=REACH+2?p.mob:(near?m:null);if(hit)s.emit('strike',g,hit);}
   if(!held&&near&&!m.dead&&s.time>=g.nextAttack){g.attackAt=s.time;g.nextAttack=s.time+1;g.pending={mob:m,at:s.time+RELEASE};}
   if(near&&!m.dead&&!(m.stunT>0||m.rootT>0||m.freezeT>0||m.skillFlinchUntil>m._guardGameTime)&&s.time>=(m._guardNextAttack||0)){m._guardNextAttack=s.time+1;g.hp-=((m.wbMin|0)>=(globalThis.WD_WBC?.GUARD_ONESHOT_MIN??99)?g.hp:1);/* 12/09: 5분 몹부터 성 병사 한 방 */s.emit('hurt',g,m);if(g.hp<=0){g.dead=true;g.pending=null;s.emit('death',g,m);}}
   if(!g.dead&&g.d<=1e-8){g.dead=true;g.pending=null;s.emit('arrive',g);}
  }s.guards=s.guards.filter(g=>!g.dead);
 }
 function limit(s,m,to){if(!m.wbMob||m.dead||to<=m.d)return to;for(const g of s.guards)if(!g.dead&&g.lane===m.portal&&m.d<=g.d+1)to=Math.min(to,Math.max(m.d,g.d-REACH));return to;}
 function stun(s,seconds=1){if(!s)return;s.roarUntil=Math.max(s.roarUntil||0,s.time+seconds);for(const g of s.guards)g.stunUntil=Math.max(g.stunUntil||0,s.roarUntil);}
 return{create,batch,tick,limit,stun,REACH,RELEASE};
});
