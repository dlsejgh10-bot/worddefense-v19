/* Selected B single flame. Body-relative size and raised foot anchor; native burn damage is unchanged. */
(()=>{'use strict';const fx=WDElementFX,TAU=Math.PI*2,PAL=[[1,1,[245,65,35],.64],[.78,.8,[255,105,48],.75],[.52,.6,[255,164,90],.88],[.28,.38,[255,228,190],.95]],rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
// 12/08 perf: same shapes and colours, but each layer's gradient is built once in unit space (0 → -1)
// and stretched with the canvas transform, so a burning crowd no longer allocates 4 gradients + 12 colour strings per mob per frame.
const GRAD=[];function grad(c,i){let g=GRAD[i];if(!g){const col=PAL[i][2],al=PAL[i][3];g=c.createLinearGradient(0,0,0,-1);g.addColorStop(0,rg(col,al));g.addColorStop(.55,rg(col,al*.75));g.addColorStop(1,rg(col,0));GRAD[i]=g;}return g;}
function flame(c,x,y,h,w,t,sd,a){if(h<2||a<=0)return;const sw=(Math.sin(t*7+sd*3)*.35+Math.sin(t*13+sd)*.15)*w*2,H=h*(1+.16*Math.sin(t*11+sd*5));c.save();c.globalCompositeOperation='source-over';c.globalAlpha*=a;c.translate(x,y);
for(let i=0;i<4;i++){const ws=PAL[i][0],hs=PAL[i][1],wl=w*ws,hl=H*hs,tx=sw*hs;c.save();c.scale(1,hl);c.fillStyle=grad(c,i);c.beginPath();c.moveTo(-wl,0);c.bezierCurveTo(-wl*1.15,-.4,tx-wl*.35,-.72,tx,-1);c.bezierCurveTo(tx+wl*.35,-.7,wl*1.15,-.4,wl,0);c.quadraticCurveTo(0,wl*.4/hl,-wl,0);c.fill();c.restore();}c.restore();}
fx.burnGeometry=function(m,sp,bob=0){const w=Math.max(1,sp.w||44),h=Math.max(1,sp.h||44),scale=Math.max(.9,Math.min(m.wbBoss?4.2:3.2,Math.sqrt(w*h)/44)),lift=Math.max(4,Math.min(30,h*.1));return{x:m.x,y:m.y+6+bob-lift,height:23.4*scale,width:8.1*scale,scale,lift};};
fx.drawBurn=function(m,sp,bob=0,appear=1){if(m._burnBFrame==null||G.t-m._burnBFrame>.12)m._burnBBorn=G.t;m._burnBFrame=G.t;const age=G.t-m._burnBBorn,g=fx.burnGeometry(m,sp,bob),pop=1+.5*(1-Math.min(1,age/.25));flame(ctx,g.x,g.y,g.height*pop,g.width,G.t,(m.id||0)*.013,appear);};
fx.burnSelection={option:'B',count:1,anchor:'raised feet, relative to body size',referenceHeight:23.4,referenceWidth:8.1,referenceBody:44,maxScale:3.2,worldBossMaxScale:4.2,palette:PAL.map(p=>p[2]),source:'화상 시안 3종 (불 한 송이).html'};
})();
