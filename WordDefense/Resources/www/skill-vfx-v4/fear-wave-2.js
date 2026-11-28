/* User's 2D 게임 이펙트 팩.html, number 2. Only its expanding wave drawing. */
(() => {
 const SPEED=1.3,DURATION=1.3/SPEED;
 const TAU=Math.PI*2,clamp=v=>Math.max(0,Math.min(1,v)),eo=p=>1-(1-p)**3;
 function draw(ctx,x,y,radius,age,palette){
  if(age<0||age>=DURATION)return;
  const t=age*SPEED,p=t/1.3,k=radius/360,col=palette||['#d28bff','#7a2dff'];
  ctx.save();ctx.translate(x,y);ctx.scale(k,k);
  const R=eo(p)*360;
  // Original hollow, fading pressure front; no demo smoke, centre flash or fear icon.
  ctx.globalCompositeOperation='source-over';
  const g=ctx.createRadialGradient(0,0,R*.3,0,0,Math.max(R,10));
  g.addColorStop(0,'rgba(10,0,25,0)');g.addColorStop(1,'rgba(40,0,70,'+.5*(1-p)+')');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,Math.max(R,1),0,TAU);ctx.fill();
  ctx.globalCompositeOperation='lighter';
  for(let j=0;j<3;j++){
   const pr=clamp(p*1.4-j*.14);if(pr<=0||pr>=1)continue;
   const r=eo(pr)*360;ctx.beginPath();
   for(let a=0;a<=TAU+.1;a+=.08){const rr=r+Math.sin(a*14+t*25+j)*7*(1-pr),X=Math.cos(a)*rr,Y=Math.sin(a)*rr;a?ctx.lineTo(X,Y):ctx.moveTo(X,Y);}
   ctx.closePath();ctx.strokeStyle=j?col[1]:col[0];ctx.globalAlpha=(1-pr)*.9;ctx.lineWidth=2+16*(1-pr);ctx.stroke();
   ctx.lineWidth=1.5;ctx.strokeStyle='#fff';ctx.globalAlpha=(1-pr)*.7;ctx.stroke();
  }
  ctx.restore();
 }
 window.WDFearWave2={draw,duration:DURATION,playbackRate:SPEED,soundGain:.30,source:'2D 게임 이펙트 팩.html · 2 공포 파동',waveOnly:true};
})();
