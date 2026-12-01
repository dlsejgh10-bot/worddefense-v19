/* Approved wood/paper frame. Only the plain wood and paper bands stretch vertically. */
(() => {
  'use strict';
  const frame = new Image();
  frame.src = new URL('summon-selector-assets/popup-frame.webp', document.currentScript.src).href;
  frame.onload = () => dispatchEvent(new Event('wd-summon-frame-ready'));
  function draw(c, width, height, paperTop) {
    if (!frame.naturalWidth || !(width > 0 && height > 0)) return false;
    const scale = width / 1024, edge = 64 * scale;
    const sx = [0, 64, 960, 1024], dx = [0, edge, width - edge, width];
    const sy = [0, 64, 350, 430, 1472, 1536];
    const dy = [0, edge, paperTop - 30 * scale, paperTop + 50 * scale, height - edge, height];
    if (dy.some((v, i) => i > 0 && v <= dy[i - 1])) return false;
    for (let y = 0; y < 5; y++) for (let x = 0; x < 3; x++) {
      c.drawImage(frame, sx[x], sy[y], sx[x + 1] - sx[x], sy[y + 1] - sy[y], dx[x], dy[y], dx[x + 1] - dx[x], dy[y + 1] - dy[y]);
    }
    return true;
  }
  window.WDSummonFrame = { draw, get ready() { return frame.naturalWidth > 0; } };
})();
