/* Selected Fear status study3: a compact dark-purple body aura using the exact native silhouette. */
(()=>{'use strict';const masks=new WeakMap();let current=null,painted=false;
function mask(im){let c=masks.get(im);if(c)return c;const pad=Math.ceil(Math.max(im.width,im.height)*.09),r=Math.max(2.4,pad*.48);c=document.createElement('canvas');c.width=im.width+pad*2;c.height=im.height+pad*2;const g=c.getContext('2d');for(const[dx,dy]of [[-r,0],[r,0],[0,-r],[0,r],[-r*.7,-r*.7],[r*.7,-r*.7],[-r*.7,r*.7],[r*.7,r*.7]])g.drawImage(im,pad+dx,pad+dy);g.globalCompositeOperation='source-in';g.fillStyle='#88449f';g.fillRect(0,0,c.width,c.height);g.globalCompositeOperation='destination-out';g.drawImage(im,pad,pad);c._pad=pad;masks.set(im,c);return c;}
const oldMob=drawMob;drawMob=function(m){const prior=current,done=painted;current=m;painted=false;try{return oldMob.apply(this,arguments);}finally{current=prior;painted=done;}};
const oldSprite=spriteDraw;spriteDraw=function(im,x,y,w,h,flip,sx=1,sy=1){const m=current,source=m&&SPR.mobs[m.vis||m.type]?.c;if(!m||m.dead||m.fearT<=0||painted||im!==source)return oldSprite.apply(this,arguments);painted=true;
 const ink=mask(im),pad=ink._pad,scale=Math.max(w,h)/74,t=G.t-(m.fearBorn||0),fade=Math.min(1,m.fearT/.18),pulse=.5+.5*Math.sin(t*4),radius=4*scale;
 ctx.save();ctx.translate(x,y);ctx.scale((flip?-1:1)*(sx||1),sy||1);ctx.globalAlpha=(.52+pulse*.06)*fade;ctx.shadowBlur=3*scale*(VIEW.s*VIEW.dpr);ctx.shadowColor='#65317e';ctx.drawImage(ink,-w/2-pad*w/im.width,-h-pad*h/im.height,ink.width*w/im.width,ink.height*h/im.height);ctx.restore();
 return oldSprite.apply(this,arguments);
};
const introSpeed=1.8;
function burst(T){if(!G||!T)return;const list=G.fearGhostIntros||(G.fearGhostIntros=[]);list.push({x:T.x,y:T.y-18,R:trange(T)*.7,el:9,seed:Math.random()*6.2832,start:G.t});}
const oldFx=drawFx;drawFx=function(ui){const result=oldFx.apply(this,arguments);if(ui||!G)return result;G.fearGhostIntros=(G.fearGhostIntros||[]).filter(b=>{const age=(G.t-b.start)*introSpeed;if(age<0||age>=1)return false;ctx.save();ghostFaces10(b,age,1);ctx.restore();return true;});return result;};
window.WDFearStatus3={selection:3,bodyFollowing:true,overheadMarks:false,borderGain:1.5,smokeWisps:false,introSpeed,burst};Object.assign(__wd,{drawMob});
})();
