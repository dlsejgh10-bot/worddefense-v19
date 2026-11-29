/* Latest selection: verified v2 까마귀 장막, aura underlay only. */
(() => {
 const SPEED=1.3*1.3,DURATION=(.17+.34+.64)/SPEED;
 function draw(ctx,x,y,radius,age,palette){
   if(age<0||age>=DURATION)return;
   const k=radius/225;ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   // Undo only the source underlay's .55 vertical projection, around its own centre.
   ctx.translate(0,-4);ctx.scale(1,1/.55);ctx.translate(0,4);
   const p=palette||['#8f6ac0','#e5d3ff'];
   UserCrowAuraFX.palettes[6]=[p[0],p[0],p[1],p[1]];
   UserCrowAuraFX.drawUnder(ctx,6,age*SPEED,{x:0,y:0},[]);
   ctx.restore();
 }
 window.WDFearWave2={draw,duration:DURATION,playbackRate:SPEED,soundGain:.16,source:'word-defense-skill-fx-v2-verified.zip · 까마귀 장막 · 원형 오라만',waveOnly:true,auraOnly:true,circular:true};
})();
