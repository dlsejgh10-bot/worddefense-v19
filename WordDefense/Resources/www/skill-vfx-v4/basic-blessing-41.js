/* Basic buffer effect 4-1. Original blessing renderer variant 1, replacing the prior basic aura. */
(()=>{'use strict';const api=WDSkillVFX,scenes=()=>G?(G.basicBlessing41||(G.basicBlessing41=[])):[],lastSound=new WeakMap();
SFX.preloadSample('basicBlessing41');
function cast(B,allies){if(!G||B.el===8||!allies?.length)return;const targets=allies.filter(T=>T&&T!==B);if(!targets.length)return;
 const old=scenes().find(s=>s.B===B&&G.t-s.start<.2);if(old)return;
 const caster={x:B.x,y:B.y-19},al=targets.map(a=>({x:a.x,y:a.y-19})),scene=OriginalBlessing.create(ctx,0,caster,al);
 // Preserve the chosen renderer and adapt only live origins and the native support footprint.
 scene.Rm=Math.max(80,...targets.map(a=>Math.hypot(a.x-B.x,(a.y-B.y)/.62)));scene.ti=targets.map(a=>scene.tb+.05+.45*Math.pow(Math.min(1,Math.hypot(a.x-B.x,(a.y-B.y)/.62)/scene.Rm),1.6));
 scenes().push({B,targets,caster,al,scene,start:G.t,sounded:false});
 for(const a of targets)a._basicBlessingAt=G.t;supMotion(B);
}
supBuffFx=function(B,adj){if(B.el===8)return;const col=AURA_COL[B.el]||'#fff';for(const a of adj){a.buffCol=col;a.buffEl=B.el;a.buffG=G.t;}B.bset=new Set(adj);B.bT=3;B.motCd=.5;cast(B,adj);};
api.buffAura=cast;
// Retire previous body orbit, cast swirls and buffer beams. Stat calculation is untouched.
if(typeof bufSfx10==='function')bufSfx10=function(){};
drawShk11=function(){SHK11.length=0;};drawCast13=function(){CAST13.length=0;}; // Keep the original continuous light-buffer beam.
const oldFly=drawBfly;drawBfly=function(f,p){if(f.B&&ROLES[f.B.role]?.key==='buffer'||f.pulse)return;return oldFly(f,p);};
function stars(T,e,stacked){const age=G.t-(e.g??T._basicBlessingAt??G.t),fade=Math.min(1,e.t/.25),spots=[[-16,.45],[16,.32],[3,.6]],offset=stacked?e.el*.137:0;if(age<.55)return;
 ctx.save();ctx.fillStyle='#fff4bf';ctx.shadowColor='#ffe274';ctx.shadowBlur=5;
 for(let j=0;j<spots.length;j++){const[dx,level]=spots[j],phase=((age-.55)*.83+(T.id||0)*.154+j/3+offset)%1,pulse=Math.sin(phase*Math.PI)**2.8,r=4.37+4.37*pulse,x=T.x+dx*1.08+(stacked?Math.sin(e.el*2.4+j)*4.5:0),y=T.y-68*level-3*phase;ctx.globalAlpha=pulse*.84*fade;ctx.beginPath();ctx.moveTo(x,y-r);ctx.quadraticCurveTo(x+.68,y-.68,x+r*.73,y);ctx.quadraticCurveTo(x+.68,y+.68,x,y+r);ctx.quadraticCurveTo(x-.68,y+.68,x-r*.73,y);ctx.quadraticCurveTo(x-.68,y-.68,x,y-r);ctx.closePath();ctx.fill();}ctx.restore();
}
// Keep every active element; repeated sources of the same element share one glint layer.
function starBuffs(T){const byElement=[];for(const id in T.bufs||{}){const e=T.bufs[id];if(!(e.t>0))continue;const prior=byElement[e.el];if(!prior||e.k>prior.k)byElement[e.el]=e;}return byElement.filter(Boolean);}
// Small ground halo follows the buff recipient; one halo per unit avoids stacked glare.
function auraBuff(T){let best=null;for(const e of Object.values(T.bufs||{})){if(!(e.t>0))continue;if(!best||(e.el===T.buffEl&&best.el!==T.buffEl)||(e.el===best.el&&e.k>best.k))best=e;}return best;}
function footAura(T,e){
 const age=G.t-(T._basicBlessingArrival??T._basicBlessingAt??(G.t-1)),fade=Math.min(1,e.t/.25)*Math.min(1,Math.max(0,age)/.12);if(fade<=0)return;
 const pulse=.92+.08*Math.sin(G.t*3.2+(T.id||0)*.37),col=AURA_COL[e.el]||'#fff',r=44*pulse;
 ctx.save();ctx.translate(T.x,T.y+FOOT_DY+1);ctx.scale(1,.34);ctx.globalAlpha=fade;
 const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,hexA(col,.18));g.addColorStop(.62,hexA(col,.32));g.addColorStop(.84,hexA(col,.13));g.addColorStop(1,hexA(col,0));ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
 ctx.strokeStyle=hexA(col,.48);ctx.lineWidth=1.6;ctx.beginPath();ctx.arc(0,0,r*.90,0,Math.PI*2);ctx.stroke();
 if(age<.42){const q=age/.42;ctx.strokeStyle=hexA(col,.42*(1-q));ctx.lineWidth=2*(1-q)+.7;ctx.beginPath();ctx.arc(0,0,r*(.5+.65*q),0,Math.PI*2);ctx.stroke();}ctx.restore();
}
function draw(layer){if(!G)return;G.basicBlessing41=scenes().filter(s=>G.t-s.start<3&&G.towers.includes(s.B));G.skillBurstsV4=(G.skillBurstsV4||[]).filter(s=>s.key!=='buffAura');
 for(const s of scenes()){const t=G.t-s.start;s.caster.x=s.B.x;s.caster.y=s.B.y-19;s.scene.C={x:s.B.x,y:s.B.y-11};s.targets.forEach((a,i)=>{s.al[i].x=a.x;s.al[i].y=a.y-19;if(!s.arrived)s.arrived=new Set();if(G.t>=s.start+s.scene.ti[i]&&!s.arrived.has(i)){s.arrived.add(i);a._basicBlessingArrival=s.start+s.scene.ti[i];}});
 if(t>=.36&&!s.sounded){s.sounded=true;const at=lastSound.get(G)??-1e9;if(G.t-at>.1){lastSound.set(G,G.t);SFX.sample('basicBlessing41',.187);}}
 ctx.save();api.renderElement(s.B.el,()=>s.scene[layer](t));ctx.restore();}
 for(const T of G.towers){if(T.hideUntil&&performance.now()<T.hideUntil)continue;if(layer==='ground'){const e=auraBuff(T);if(e)footAura(T,e);}else if(layer==='top'){const buffs=starBuffs(T);for(const e of buffs)api.renderElement(e.el,()=>stars(T,e,buffs.length>1));}}
}
function spring(T){const age=G.t-(T?._basicBlessingArrival??-99);if(age<0||age>=.22)return{x:1,y:1};const q=age/.22,y=1+.11*Math.sin(q*Math.PI*2)*Math.exp(-q*2.8);return{x:1-(y-1)*.36,y};}
let currentTower=null;const towerBefore=drawTower;drawTower=function(T){const saved=currentTower;currentTower=T;try{return towerBefore.apply(this,arguments);}finally{currentTower=saved;}};
const drawBefore=drawUnitSrc;drawUnitSrc=function(S,x,y){const f=spring(currentTower);if(f.x===1&&f.y===1)return drawBefore.apply(this,arguments);ctx.save();ctx.translate(x,y);ctx.scale(f.x,f.y);ctx.translate(-x,-y);try{return drawBefore.apply(this,arguments);}finally{ctx.restore();}};
const spriteBefore=spriteDraw;spriteDraw=function(im,x,y,w,h,flip,sx,sy){if(currentTower&&im===SPR.units[currentTower.role]?.c){const f=spring(currentTower);return spriteBefore(im,x,y,w,h,flip,(sx||1)*f.x,(sy||1)*f.y);}return spriteBefore.apply(this,arguments);};
const oldGround=drawGround10;drawGround10=function(){oldGround();draw('ground');};const oldFx=drawFx;drawFx=function(ui){oldFx(ui);if(!ui)draw('top');};
api.basicBlessing41={cast,spring,selection:'4-1',source:'blessing-casual/START.html · 은은한 두 겹 + 맑은 딩',replacesLegacy:true,persistentStarScale:1.15,footAuraRadius:44};Object.assign(__wd,{supBuffFx,drawFx});
})();
