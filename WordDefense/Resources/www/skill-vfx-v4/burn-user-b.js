/* Selected B single flame, redder and anchored at the enemy's feet. Burn damage is native. */
(()=>{'use strict';const fx=WDElementFX,TAU=Math.PI*2,PAL=[[1,1,[245,65,35],.64],[.78,.8,[255,105,48],.75],[.52,.6,[255,164,90],.88],[.28,.38,[255,228,190],.95]],rg=(c,a)=>`rgba(${c[0]},${c[1]},${c[2]},${a})`;
function flame(c,x,y,h,w,t,sd,a){if(h<2||a<=0)return;const sw=(Math.sin(t*7+sd*3)*.35+Math.sin(t*13+sd)*.15)*w*2,H=h*(1+.16*Math.sin(t*11+sd*5));c.save();c.globalCompositeOperation='source-over';
for(const[ws,hs,col,al]of PAL){const wl=w*ws,hl=H*hs,tx=x+sw*hs,g=c.createLinearGradient(0,y,0,y-hl);g.addColorStop(0,rg(col,al*a));g.addColorStop(.55,rg(col,al*a*.75));g.addColorStop(1,rg(col,0));c.fillStyle=g;c.beginPath();c.moveTo(x-wl,y);c.bezierCurveTo(x-wl*1.15,y-hl*.4,tx-wl*.35,y-hl*.72,tx,y-hl);c.bezierCurveTo(tx+wl*.35,y-hl*.7,x+wl*1.15,y-hl*.4,x+wl,y);c.quadraticCurveTo(x,y+wl*.4,x-wl,y);c.fill();}c.restore();}
fx.drawBurn=function(m,sp,bob=0,appear=1){if(m._burnBFrame==null||G.t-m._burnBFrame>.12)m._burnBBorn=G.t;m._burnBFrame=G.t;const age=G.t-m._burnBBorn,x=m.x,y=m.y+6+bob,pop=1+.5*(1-Math.min(1,age/.25));flame(ctx,x,y,23.4*pop,8.1,G.t,(m.id||0)*.013,appear);};
fx.burnSelection={option:'B',count:1,anchor:'feet',height:23.4,width:8.1,palette:PAL.map(p=>p[2]),source:'화상 시안 3종 (불 한 송이).html'};
})();
