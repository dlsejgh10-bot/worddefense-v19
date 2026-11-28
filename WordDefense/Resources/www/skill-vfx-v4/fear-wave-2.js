/* Latest selection: verified v2 까마귀 장막, aura underlay only. */
(() => {
 const SPEED=1.3*1.3,DURATION=(.17+.34+.64)/SPEED;
 function draw(ctx,x,y,radius,age){
   if(age<0||age>=DURATION)return;
   const k=radius/225;ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   UserCrowAuraFX.palettes[6]=['#160d24','#45235f','#8852b2','#c18ce0'];
   UserCrowAuraFX.drawUnder(ctx,6,age*SPEED,{x:0,y:0},[]);
   ctx.restore();
 }
 window.WDFearWave2={draw,duration:DURATION,playbackRate:SPEED,soundGain:.20,source:'word-defense-skill-fx-v2-verified.zip · 까마귀 장막 · 오라만',waveOnly:true,auraOnly:true};
})();
