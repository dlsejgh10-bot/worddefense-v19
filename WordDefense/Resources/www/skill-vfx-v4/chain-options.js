/* Four authored animation studies. Selection does not change combat damage. */
(() => {
  const fx=window.WDElementFX;
  fx.drawChainOption=(c,option,A,B,age,seed=1)=>{
    if(age<0||age>.20)return;const q=age/.20,fade=(1-q)**1.6,dx=B.x-A.x,dy=B.y-A.y,d=Math.hypot(dx,dy)||1,nx=-dy/d,ny=dx/d;
    const point=(t,j)=>[A.x+dx*t+nx*j,A.y+dy*t+ny*j];
    const path=(pts,w,col,alpha=1)=>{c.globalAlpha=Math.min(1,fade*alpha*1.4);c.lineWidth=w*1.85;c.strokeStyle=col;c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));const colour=c.strokeStyle,width=c.lineWidth,opacity=c.globalAlpha;if(alpha>.5){c.strokeStyle='#705123';c.lineWidth=width+1.6;c.globalAlpha=opacity*.8;c.stroke();}c.strokeStyle=colour;c.lineWidth=width;c.globalAlpha=opacity;c.stroke();};
    c.save();c.lineCap='butt';c.lineJoin='miter';c.miterLimit=2.5;
    if(option===0){const p=[point(0,0),point(.24,-5),point(.38,7),point(.55,-6),point(.70,4),point(1,0)];path(p,4,'#f5d366',.12);path(p,1.6,'#f7d05b');path(p,.65,'#fff7d4');}
    if(option===1){const p=[point(0,0),point(.22,3),point(.43,-4),point(.64,3),point(1,0)];path(p,2.1,'#ffe38b');path(p,.8,'#fff9dd');path([point(.40,-3),point(.51,-12),point(.68,-14)],1,'#f5d36d',.8);path([point(.62,3),point(.74,11),point(.86,7)],.8,'#fff1be',.65);}
    if(option===2){const head=Math.min(1,age/.07);for(let i=0;i<5;i++){const a=i*.2,b=Math.min(head,a+.15);if(b<=a)continue;const j=(i%2?1:-1)*4;path([point(a,j),point((a+b)/2,-j),point(b,j*.2)],1.7,'#f4d477');path([point(a,j),point((a+b)/2,-j),point(b,j*.2)],.6,'#fff9e7');}}
    if(option===3){const head=Math.min(1,age/.045),p=[point(0,0),point(.35*head,-2),point(.63*head,2),point(head,0)];path(p,4.8,'#ffe181',.10);path(p,1,'#fff6d4');if(q<.6){path([point(.55,-2),point(.57,-7),point(.63,-4)],.8,'#f1ca5b',.8);}}
    c.restore();
  };
})();
