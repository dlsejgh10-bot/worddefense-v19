/* Approved button paintings, normalized only for transparent padding and size. */
(() => {
  'use strict';
  const images = {}, faces = new Map(), size = 64 * .85, gap = 6, right = 14;
  for (const key of ['sword', 'emote', 'speed-off', 'speed-on', 'forfeit']) {
    const im = images[key] = new Image();
    im.onload = () => {
      for (const pressed of [false, true]) {
        const c = document.createElement('canvas'); c.width = c.height = 128;
        const g = c.getContext('2d'); if (pressed) g.filter = 'brightness(.8)';
        g.drawImage(im, 0, 0, 128, 128); faces.set(key + (pressed ? '-pressed' : ''), c);
      }
    };
    im.src = 'combat/corner-assets/' + key + '.webp';
  }
  const speedRect = () => ({x: W - right - size, y: IQ_QB.y + IQ_QB.h - size, w: size, h: size});
  const above = r => ({x:r.x,y:r.y-size-gap,w:size,h:size});
  const emoteRect = () => above(speedRect()), swordRect = () => G?.wb ? emoteRect() : above(emoteRect());
  Object.assign(SPD_BTN, speedRect());
  Object.assign(EMO_BTN, emoteRect());
  if (window.__wdWBP?.btn) Object.assign(window.__wdWBP.btn, {...speedRect(),x:right});
  // Two opposite highlights run on the rounded-square rim only while x2 is on.
  const rim=[];
  for(let i=0;i<128;i++){
    const a=i/128*Math.PI*2,co=Math.cos(a),si=Math.sin(a);
    rim.push({x:Math.sign(co)*Math.pow(Math.abs(co),.42)*.445,y:Math.sign(si)*Math.pow(Math.abs(si),.42)*.445});
  }
  function activeRim(w){
    const head=Math.floor(nowMs()/1600*rim.length)%rim.length;
    for(let side=0;side<2;side++){
      ctx.strokeStyle=side?'#7cf5ff':'#ffe781';ctx.lineWidth=w*.035;ctx.lineCap='round';
      for(let j=10;j>0;j--){const a=rim[(head+side*64-j+128)%128],b=rim[(head+side*64-j+129)%128];ctx.globalAlpha=(1-j/11)*.9;ctx.beginPath();ctx.moveTo(a.x*w,a.y*w);ctx.lineTo(b.x*w,b.y*w);ctx.stroke();}
      const p=rim[(head+side*64)%128];ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.shadowColor=side?'#43ecff':'#ffd657';ctx.shadowBlur=7;ctx.beginPath();ctx.arc(p.x*w,p.y*w,w*.035,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;
    }
  }
  function face(r, pressKey, asset, disabled, draw) {
    const pressed = (G.press[pressKey] || 0) > 0, scale = pressed ? .94 : 1;
    ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + (pressed ? 2 : 0)); ctx.scale(scale, scale);ctx.globalAlpha*=.9;
    if (disabled) ctx.globalAlpha *= typeof disabled==='number'?disabled:.5;
    const im = faces.get(asset + (pressed ? '-pressed' : '')) || images[asset];
    if (im && im.width && (im instanceof HTMLCanvasElement || im.complete && im.naturalWidth)) ctx.drawImage(im, -r.w / 2, -r.h / 2, r.w, r.h);
    if (draw) draw(r.w); ctx.restore();
  }
  drawCornerBtns = function () {
    const active = G.speed > 1;
    face(speedRect(), 'spd', active ? 'speed-on' : 'speed-off', window.WD_VIP?false:.5, w => {text('x2',0,1,w*.43,active?'#ffe781':'#fff9e8',{stroke:'#0b1822',lw:4});if(active)activeRim(w);});
  };
  drawEmoteBtn = function () {
    if (!G.wb) face(EMO_BTN, 'emo', 'emote', nowMs() < EMO.cd || emoBlocked());
  };
  const drawHudBefore = drawHud;
  drawHud = function () {
    drawHudBefore.apply(this, arguments);
    if (G) face(swordRect(), 'element', 'sword', emoBlocked() && !G.elOpen);
  };
  window.addEventListener('pointerdown', e => {
    if (!G || G.over || G.wbPause || e.target !== cv || (typeof LOBBY !== 'undefined' && LOBBY.open)) return;
    const p = toLocal(e);
    if (inR(p, speedRect()) && window.WD_VIP && !emoBlocked()) {
      e.stopImmediatePropagation(); e.preventDefault(); if(spdToggle())G.press.spd = .14; return;
    }
    if (inR(p, swordRect()) && !emoBlocked()) {
      e.stopImmediatePropagation(); e.preventDefault(); SFX.unlock(); SFX.play('click');
      G.press.element = .14; window.WDSwordConvert?.open();
    }
  }, true);
  window.WDCornerButtons = {speedRect,swordRect,emoteRect,assets:images,gap,drawForfeit: () => face(window.__wdWBP.btn, 'wbp', 'forfeit', false)};
})();
