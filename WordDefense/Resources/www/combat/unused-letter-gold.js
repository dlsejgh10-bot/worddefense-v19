/* Automatic next-hand reclaim. Manual rerolls never call collect(). */
(() => {
  'use strict';
  const RATE=.001,MIN=1,GAP=45,POP=300,LABEL=540;
  const valueFor=game=>Number.isFinite(game?.gold)?Math.max(MIN,game.gold*RATE):0;
  const api=window.WDUnusedLetters={rate:RATE,minimum:MIN,get value(){return valueFor(G);},valueFor,revision:'unused-letters-pop-min1-v3',collect,draw};
  function collect(game){
    if(!game||game!==G||game.over)return 0;
    const left=game.tiles.filter(t=>['hand','row','fail'].includes(t.state)&&!t.summonClaimed&&!t.unusedGoldClaimed).sort((a,b)=>a.i-b.i);
    if(!left.length)return 0;
    const effect=game.unusedCardRefund||(game.unusedCardRefund={items:[],pending:0,total:0,count:0,popAt:-Infinity,landings:[]});
    // Every leftover card uses the same pre-reclaim wallet; no within-hand compounding.
    const now=nowMs(),each=valueFor(game),fraction=game.goldFrac||0;
    left.forEach((t,i)=>{
      t.unusedGoldClaimed=true;
      const credited=Math.floor(fraction+each*(i+1))-Math.floor(fraction+each*i);
      effect.items.push({card:{...t,state:'hand',flip:1,rot:t.rot||0,q:0,vx:0,vy:0,a:1},x:t.x,y:t.y,value:each,credited,at:now+i*GAP,landed:false});
      t.state='gone';
    });
    const value=left.length*each,before=game.gold;
    // Secure once now; only the displayed wallet catches up at each landing.
    addGold(value);effect.pending+=game.gold-before;effect.total+=value;effect.count+=left.length;
    return value;
  }
  function draw(){
    if(!G?.unusedCardRefund)return;
    const e=G.unusedCardRefund,now=nowMs();
    for(const f of e.items){
      const elapsed=now-f.at;
      if(elapsed<0)continue;
      const p=Math.min(1,elapsed/POP);
      if(p>=1){
        if(!f.landed){f.landed=true;e.pending=Math.max(0,e.pending-f.credited);e.popAt=now;e.popValue=f.value;e.landings.push({at:now,value:f.value,credited:f.credited});GBNC9=now;if(f.value>0)SFX.play('coin',.55);}
      }else{
        // A brief compression, then a fast upward pop; each slot starts left to right.
        const prep=Math.min(1,p/.14),rise=Math.max(0,(p-.14)/.86),ease=1-(1-rise)**3;
        const sx=1+.07*Math.sin(prep*Math.PI),sy=1-.12*Math.sin(prep*Math.PI);
        const fade=1-Math.max(0,(p-.38)/.62),scale=1-.22*ease;
        drawTile({...f.card,x:f.x,y:f.y+5*Math.sin(prep*Math.PI)-58*ease,w:f.card.w*scale*sx,h:f.card.h*scale*sy,rot:f.card.rot,a:fade});
      }
      if(elapsed>=65&&elapsed<LABEL){
        const q=(elapsed-65)/(LABEL-65),scale=1+.17*Math.sin(Math.min(1,q/.22)*Math.PI);
        ctx.save();ctx.globalAlpha=q<.62?1:Math.max(0,(1-q)/.38);
        text('+'+Number(f.value).toLocaleString('ko-KR',{maximumFractionDigits:3})+'G',f.x,f.y-10-18*(1-(1-q)**3),Math.round(24*scale),'#ffe58a',{stroke:'#2a1d16',lw:4});ctx.restore();
      }
    }
    e.items=e.items.filter(f=>now-f.at<LABEL);
  }
  const previous=drawHud;
  drawHud=function(){const result=previous.apply(this,arguments);draw();return result;};
})();
