/* User-provided level-up study3. Original drawing/easing/seed; local actor anchoring only. */
(()=>{'use strict';const S=320,CX=160,GY=236,HY=176,PI=Math.PI;
function clamp(x){return x<0?0:x>1?1:x}
function eo(t){t=clamp(t);return 1-Math.pow(1-t,3)}
function ei(t){t=clamp(t);return t*t}
function rng(s){return function(){s|=0;s=s+0x6D2B79F5|0;var t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function rgba(c,a){return 'rgba('+c[0]+','+c[1]+','+c[2]+','+a+')'}
function glow(c,x,y,r,col,a){if(r<1||a<=0)return;var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,rgba(col,a));g.addColorStop(1,rgba(col,0));c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill()}
function star(c,x,y,r,rot,col,a){if(r<.5)return;c.save();c.translate(x,y);c.rotate(rot);c.fillStyle=rgba(col,a);c.beginPath();c.moveTo(0,-r);c.quadraticCurveTo(0,0,r,0);c.quadraticCurveTo(0,0,0,r);c.quadraticCurveTo(0,0,-r,0);c.quadraticCurveTo(0,0,0,-r);c.fill();c.restore()}
var r=rng(7),P1=[],P2=[],P3=[],P4=[],i;
for(i=0;i<24;i++)P1.push({x:(r()-.5)*90,d:r()*.7,v:.6+r()*.9,r:1.5+r()*2.5});
for(i=0;i<9;i++)P2.push({a:r()*PI*2,R:70+r()*70,d:.1+r()*.55,s:10+r()*12});
for(i=0;i<12;i++)P3.push({x:(i%2?1:-1)*(55+r()*55),d:.1+r()*.6,v:.7+r()*.6,s:6+r()*5});
function chev(c,y){c.beginPath();c.moveTo(CX-40,y+26);c.lineTo(CX,y);c.lineTo(CX+40,y+26)}
function d3(c,t){
  c.globalCompositeOperation='lighter';
  glow(c,CX,GY-8,100*eo(t/.4)*(1-ei((t-.9)/.6)),[60,230,180],.45);
  c.lineCap='round';c.lineJoin='round';
  for(var k=0;k<3;k++){
    var p=(t-k*.15)/.85;if(p<0||p>1)continue;
    var y=232-170*eo(p),a=Math.min(1,p*8)*(1-ei((p-.65)/.35));
    c.save();c.shadowColor='rgba(60,240,180,1)';c.shadowBlur=24;
    c.strokeStyle=rgba([60,220,170],a);c.lineWidth=16;chev(c,y);c.stroke();
    c.shadowBlur=0;c.strokeStyle=rgba([235,255,245],a);c.lineWidth=6;chev(c,y);c.stroke();c.restore();
  }
  P3.forEach(function(q){
    var a=(t-q.d)/.8;if(a<0||a>1)return;
    var x=CX+q.x,y=GY-a*q.v*170,al=1-a;
    c.strokeStyle=rgba([200,255,235],al);c.lineWidth=3.5;c.lineCap='round';
    c.beginPath();c.moveTo(x-q.s,y);c.lineTo(x+q.s,y);c.moveTo(x,y-q.s);c.lineTo(x,y+q.s);c.stroke();
  });
}

window.WDMinerDreamLevel3={duration:1.6,draw(c,T,t){if(t<0||t>1.6)return;c.save();c.translate(T.x,T.y+FOOT_DY);c.scale(.55,.55);c.translate(-CX,-GY);d3(c,t);c.restore();}};})();
