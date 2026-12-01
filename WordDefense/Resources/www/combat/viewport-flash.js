/* One full-viewport lightning tint, including the extended side scenery. */
(() => {
  let overlay,last=-1;
  function sync(alpha){
    if(!overlay){overlay=document.createElement('div');overlay.id='wd-viewport-flash';overlay.setAttribute('aria-hidden','true');overlay.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:12;background:#b77bff;opacity:0';document.body.append(overlay);}
    const value=Math.max(0,Math.min(.22,Number(alpha)||0));if(value!==last){overlay.style.opacity=String(value);last=value;}
  }
  const before=drawHud;drawHud=function(){sync(G?.wb?G.wb.flash:0);return before.apply(this,arguments);};
  window.WDViewportFlash={sync};
  const go=WDLobby.go;WDLobby.go=function(){sync(0);return go.apply(this,arguments);};
})();
