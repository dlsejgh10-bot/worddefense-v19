(function(global){
'use strict';
const ASSET_BASE=new URL('assets/',document.currentScript.src).href;
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>1-Math.pow(1-clamp(x),3);
// Same easing as the game's acqBand/acqLn and acqPop animations.
function acqBezier(x1,y1,x2,y2,p){p=clamp(p);const at=(a,b,t)=>3*(1-t)*(1-t)*t*a+3*(1-t)*t*t*b+t*t*t;let lo=0,hi=1;for(let i=0;i<14;i++){const t=(lo+hi)/2;if(at(x1,x2,t)<p)lo=t;else hi=t;}return at(y1,y2,(lo+hi)/2);}
class SummonUpgradeEffect {
 constructor(canvas){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.frame=0;this.generation=0;this.variant=1;this.duration=1650;this.onEnd=null;
  this.art=new Image();this.slash=new Image();this.art.src=ASSET_BASE+'summon-bonus-reward-four-v2.png';this.slash.src=ASSET_BASE+'summon-bonus-swish-v1.png';
  this.ready=Promise.all([this.art.decode(),this.slash.decode()]);
 }
 stop(){this.generation++;cancelAnimationFrame(this.frame);this.frame=0;const g=this.ctx;g.save();g.resetTransform();g.clearRect(0,0,this.canvas.width,this.canvas.height);g.restore();}
 play(variant=1,{speed=1,onCue=null}={}){
  this.stop();this.variant=variant;const generation=this.generation;
  return this.ready.then(()=>{if(generation!==this.generation)return;this.started=performance.now();const fired=new Set();const tick=now=>{if(generation!==this.generation)return;if(document.hidden){this.stop();return;}const ms=(now-this.started)*speed;for(const [at,cue,level] of [[60,'upgrade',.9]])if(ms>=at&&!fired.has(cue)){fired.add(cue);onCue?.(cue,level);}this.render(variant,ms);if(ms<this.duration)this.frame=requestAnimationFrame(tick);else{this.stop();this.onEnd?.();}};this.frame=requestAnimationFrame(tick);});
 }
 render(variant,ms){
  const c=this.canvas,r=c.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,2),w=Math.max(1,Math.round(r.width*dpr)),h=Math.max(1,Math.round(r.height*dpr));
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}
  const g=this.ctx,sceneScale=w/390;g.setTransform(sceneScale,0,0,sceneScale,0,0);g.clearRect(0,0,390,h/sceneScale);
  if(ms<0||ms>this.duration||!this.art.complete||!this.art.naturalWidth||!this.slash.complete||!this.slash.naturalWidth)return;
  const s=ms/1000,cx=195,cy=(h/sceneScale)*(368/844),fade=clamp((1.65-s)/.24);
  const swish=(x,y,width,angle=0,alpha=1)=>{g.save();g.globalAlpha*=clamp(alpha);g.translate(x,y);g.rotate(angle);const sh=width*this.slash.naturalHeight/this.slash.naturalWidth;g.drawImage(this.slash,-width/2,-sh/2,width,sh);g.restore();};
  const glint=(x,y,r,alpha)=>{g.save();g.globalAlpha*=clamp(alpha);const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'#fff8cacc');gr.addColorStop(.25,'#ffdf6a99');gr.addColorStop(1,'#ffcf3400');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2);g.restore();};
  g.save();g.globalAlpha=fade;
  const assetHeight=278*this.art.naturalHeight/this.art.naturalWidth;
  const acqOpen=acqBezier(.22,1.25,.4,1,(s-.06)/.36),acqPop=acqBezier(.3,1.8,.5,1,(s-.17)/.38);
  if(variant===1){
   const middle=cy-18,half=(assetHeight/2+8)*acqOpen;
   // The existing acquisition band opens from its centre, with two independent borders.
   g.save();const shade=g.createLinearGradient(0,middle-half,0,middle+half);shade.addColorStop(0,'rgba(25,40,50,.42)');shade.addColorStop(.5,'rgba(25,35,44,.28)');shade.addColorStop(1,'rgba(25,40,50,.42)');g.fillStyle=shade;g.fillRect(0,middle-half,390,half*2);
   g.globalAlpha*=.6;g.strokeStyle='#e2dfc9';g.lineWidth=1.4;for(const sign of [-1,1]){g.beginPath();g.moveTo(0,middle+sign*half);g.lineTo(390,middle+sign*half);g.stroke();}g.restore();
   if(s<.55){const sweep=clamp((s-.025)/.18);g.save();g.beginPath();g.rect(0,middle-40,390*sweep,80);g.clip();swish(cx,middle,390,0,clamp((.55-s)/.4)*.38);g.restore();}
  }else if(variant===2){
   const p=clamp((s-.035)/.38);
   if(p<1)for(let i=0;i<5;i++){const sx=65+i*65,sy=cy-75-(i%2)*25,x=sx+(cx-sx)*ease(p),y=sy+(cy-sy)*p*p,angle=Math.atan2(cy-y,cx-x);swish(x,y,45+20*(1-p),angle,.85*(1-p*.3));}
   if(s>.3)glint(cx,cy-5,40+40*clamp((s-.3)/.3),clamp((.75-s)/.4));
  }else if(variant===3){
   for(let k=0;k<2;k++){const p=clamp((s-.025-k*.09)/.16),alpha=clamp((.7-s)/.36);if(p>0&&alpha>0){const angle=(k?1:-1)*.28;g.save();g.translate(cx,cy);g.rotate(angle);g.beginPath();g.rect(-190,-35,380*p,70);g.clip();swish(0,0,380,0,alpha);g.restore();}}
  }else{
   const p=clamp((s-.1)/.6);
   if(p>0&&p<1){const radius=20+175*ease(p);for(let i=0;i<12;i++){const a=i*Math.PI/6,x=cx+Math.cos(a)*radius,y=cy+Math.sin(a)*radius*.29;swish(x,y,38+8*p,a+Math.PI/2,(1-p)*.5);}g.save();g.globalAlpha*=1-p;g.lineWidth=1.2;g.strokeStyle='#ffe4a0';g.beginPath();g.ellipse(cx,cy,radius,radius*.29,0,0,Math.PI*2);g.stroke();g.restore();}
  }
  if(s>.17&&s<.85)for(let i=0;i<9;i++){const p=clamp((s-.17)/.68),a=i*2.3999,rr=30+75*p;glint(cx+Math.cos(a)*rr,cy+Math.sin(a)*rr*.4,3+i%3,clamp(.7-p)*.55);}
  const enter=variant===1?clamp((s-.14)/.16):ease((s-.19)/.22);let scale=variant===1?.72+.28*acqPop:1;
  if(variant===2)scale=.9+.1*ease((s-.3)/.22);
  if(variant===4)scale=1+Math.sin(clamp((s-.16)/.29)*Math.PI)*.035;
  g.save();g.translate(cx,cy-18+(1-enter)*6);g.scale(scale,scale);g.globalAlpha*=enter;
  const artWidth=278,artHeight=artWidth*this.art.naturalHeight/this.art.naturalWidth;
  if(variant===1){const aperture=(artHeight/2+9)*acqOpen/scale;g.beginPath();g.rect(-190,-aperture,380,aperture*2);g.clip();}
  if(variant===3){g.beginPath();g.rect(-190,-artHeight,380*ease((s-.18)/.22),artHeight*2);g.clip();}
  g.drawImage(this.art,-artWidth/2,-artHeight/2,artWidth,artHeight);
  g.restore();g.restore();
 }
}
global.SummonUpgradeEffect=SummonUpgradeEffect;
})(window);