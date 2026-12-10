(function(global){
'use strict';
const ASSET_BASE=new URL('assets/',document.currentScript.src).href;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-clamp(x),3);
// Same easing as the game's acqBand/acqLn and acqPop animations.
function acqBezier(x1,y1,x2,y2,p){p=clamp(p);const at=(a,b,t)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;let lo=0,hi=1;for(let i=0;i<14;i++){const t=(lo+hi)/2;if(at(x1,x2,t)<p)lo=t;else hi=t;}return at(y1,y2,(lo+hi)/2);}
class SummonUpgradeEffect {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.frame=0;this.generation=0;this.variant=1;this.duration=1900;this.onEnd=null;
  this.ready=(document.fonts&&document.fonts.load?document.fonts.load("42px 'GWTT'").catch(()=>{}):Promise.resolve()).then(()=>{});   /* 12/09: PNG 대신 글자 */
 }
 stop(){this.generation++;cancelAnimationFrame(this.frame);this.frame=0;const g=this.ctx;g.save();g.resetTransform();g.clearRect(0,0,this.canvas.width,this.canvas.height);g.restore();}
 play(variant=1,{speed=1,onCue=null}={}){
  this.stop();this.variant=variant;const generation=this.generation;
  return this.ready.then(()=>{if(generation!==this.generation)return;this.started=performance.now();const fired=new Set();const tick=now=>{if(generation!==this.generation)return;if(document.hidden){this.stop();return;}const ms=(now-this.started)*speed;for(const [at,cue,level] of [[60,'upgrade',.9]])if(ms>=at&&!fired.has(cue)){fired.add(cue);onCue?.(cue,level);}this.render(variant,ms);if(ms<this.duration)this.frame=requestAnimationFrame(tick);else{this.stop();this.onEnd?.();}};this.frame=requestAnimationFrame(tick);});
 }
 /* 12/09: PNG 없앰. 시안1 = 어두운 띠 + '4마리 소환 보너스!' 쾅 + 금색 '+1' (게임 폰트, 코드로 그림) */
 render(variant,ms){
  const c=this.canvas,r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  const g=this.ctx,k=w/720;g.setTransform(k,0,0,k,0,0);g.clearRect(0,0,720,h/k);
  if(ms<0||ms>this.duration)return;
  const t=ms/1000,END=1.6,cy=(h/k)*(368/844),out=x=>1-Math.pow(1-clamp(x),3),back=x=>{x=clamp(x);const q=2.2;return 1+(q+1)*(x-1)**3+q*(x-1)**2;};
  const F="'GWTT','Malgun Gothic',sans-serif",txt=(s,x,y,size,fill)=>{g.font=size+'px '+F;g.lineJoin='round';g.lineWidth=size*.2;g.strokeStyle='#2a1a10';g.strokeText(s,x,y);g.fillStyle=fill;g.fillText(s,x,y);};
  const o=out(t/.18)*(1-clamp((t-END)/.3)),half=44*out(t/.18);
  g.save();g.globalAlpha=o;g.fillStyle='rgba(20,12,8,.62)';g.fillRect(0,cy-half,720,half*2);g.fillStyle='#ffd23f';g.fillRect(0,cy-46,720*out(t/.25),3);g.fillRect(720*(1-out(t/.25)),cy+43,720,3);g.restore();
  const a=1-clamp((t-END)/.3);g.save();g.globalAlpha=a;g.textAlign='center';g.textBaseline='middle';
  const s1=1+.6*(1-out(t/.16));g.save();g.translate(360,cy);g.scale(s1,s1);g.globalAlpha=a*clamp(t/.08);txt('4마리 소환 보너스!',-34,0,42,'#fff6dc');g.restore();
  const t2=t-.22;if(t2>0){const s2=back(t2/.2);g.save();g.translate(532,cy-2);g.scale(s2,s2);txt('+1',0,0,48,'#ffd23f');g.restore();}
  g.restore();
 }
}
global.SummonUpgradeEffect=SummonUpgradeEffect;
})(window);