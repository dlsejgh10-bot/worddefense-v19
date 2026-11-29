/* Temporary native-damage adapter for the user's Death Mark drawing. */
(()=>{'use strict';const TAU=Math.PI*2,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),eo=p=>1-Math.pow(1-p,3);
const heard=new WeakMap();for(const n of ['refMark','refMarkSlash','refMarkHit'])SFX.preloadSample(n);
function burstSound(m){const game=G;SFX.sample('refMarkSlash',.28);(G.skq||(G.skq=[])).push({t:.09,fn:()=>{if(G===game)SFX.sample('refMarkHit',.48);}});}
const seal=new Image();seal.src=new URL('assets/ghost-curse-eye-v1.png',document.currentScript.src).href;
const sealReady=seal.decode().catch(e=>console.warn('Curse seal image',e));
function drawMark(m,age){
 if(!seal.complete||!seal.naturalWidth)return;
 const sprite=SPR.mobs[m.vis||m.type],height=sprite?.h||42,size=clamp(height*.64,24,38);
 const open=clamp(1-Math.exp(-age*18)*Math.cos(age*26),0,1.12),pulse=Math.sin(age*5),breath=1+.025*pulse;
 const fade=Math.min(1,(m.nakinT||0)/.18),x=m.x+(m.ox||0),y=m.y+(m.oy||0)-height*.36;
 ctx.save();ctx.translate(x,y);ctx.scale(open*breath*(1+.018*pulse),open*breath*(1-.025*pulse));
 ctx.globalCompositeOperation='screen';ctx.globalAlpha=fade*(.68+.025*pulse);
 ctx.drawImage(seal,-size/2,-size/2,size,size);ctx.restore();
}

function cast(s,t){if(t<0||t>=.6)return;const p=t/.6;ctx.save();ctx.globalCompositeOperation='source-over';ctx.globalAlpha=(1-p)*.8;ctx.strokeStyle='#9b6cb8';ctx.lineWidth=6*(1-p);ctx.beginPath();ctx.arc(s.T.x,s.T.y-12,eo(p)*(s.R||trange(s.source)),0,TAU);ctx.stroke();ctx.restore();}
function finish(b,t){if(t<0||t>=.3)return;const p=t/.3,x=b.x,y=b.y,ang=-.8,len=150,dx=Math.cos(ang),dy=Math.sin(ang),nx=-dy,ny=dx,h=len/2,ax=x-dx*h,ay=y-dy*h,bx=x+dx*h,by=y+dy*h,cx=x+nx*len*.25,cy=y+ny*len*.25,B=u=>[(1-u)**2*ax+2*(1-u)*u*cx+u*u*bx,(1-u)**2*ay+2*(1-u)*u*cy+u*u*by],hd=eo(clamp(p/.55)),tl=p<.3?0:eo((p-.3)/.7)*.98,N=26;ctx.save();ctx.globalCompositeOperation='source-over';ctx.lineCap='round';for(const[m,al,c]of[[3,.25,'#6f3c86'],[1.4,.7,'#b88bd5'],[.5,1,'#f1dfff']])for(let i=0;i<N;i++){const u0=tl+(hd-tl)*i/N,u1=tl+(hd-tl)*(i+1)/N,w=Math.sin(Math.PI*(i+.5)/N)*9*m*(1-p*.4);if(w<.2)continue;const[x0,y0]=B(u0),[x1,y1]=B(u1);ctx.globalAlpha=al*(1-p*p);ctx.strokeStyle=c;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x0,y0);ctx.lineTo(x1,y1);ctx.stroke();}ctx.restore();}
window.WDTempGhostMark={source:'사용자 시안 상단 2번 · 보라색 눈 낙인',temporary:false,ready:sealReady,asset:seal,burstSound,draw(m){const age=G.t-(m._markVisualBorn??G.t);if(age<0)return;if(m._markAudioBorn!==m._markVisualBorn){m._markAudioBorn=m._markVisualBorn;SFX.sample('refMark',.32);}drawMark(m,age);},cast,finish};
})();
