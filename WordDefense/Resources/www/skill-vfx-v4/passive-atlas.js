/* Original game poses only. The unapproved replacement passive atlas is disabled. */
(() => {
  const api=window.WDSkillVFX;
  api.passiveAtlasReady=Promise.resolve();
  api.applyPassivePose=T=>{T._passivePose=null;};
  api.passiveAtlasInfo=()=>({tiers:[],roles:[],materialCount:0,disabled:true});
})();
