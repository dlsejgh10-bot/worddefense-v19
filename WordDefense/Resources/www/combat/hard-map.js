/* 12/11 사용자 지시: 하드 판 맵 = 보라 황무지 그림 (map/hard/hard-map.webp).
   그림 속 길(가운데 선: 왼 180 · 오른 853 · 위 247 · 가운데 741 · 아래 1233)을 게임 길(ROAD)에 맞춰 위아래 4칸으로 나눠 붙임.
   눈 덮인 나무 층은 하드에선 안 그림. 일반 판은 그대로 */
(() => {
  'use strict';
  if (typeof drawBGFast !== 'function' || typeof paintNormalBackdrop !== 'function') return;
  const img = new Image(); img.src = 'map/hard/hard-map.webp?v=20261211a';
  const RX0 = 180, RX1 = 853, RY = [0, 247, 741, 1233, 1536], FILL = '#8a6170';
  let HBG = null, NBG = null, mode = false;
  const hard = () => typeof G !== 'undefined' && G && G.hard && !G.wb && img.complete && img.naturalWidth > 0;

  function paintHard(g, b) {
    g.fillStyle = FILL; g.fillRect(b.minX, b.minY, b.maxX - b.minX, b.maxY - b.minY);
    const sc = (ROAD.right - ROAD.left) / (RX1 - RX0), x = ROAD.left - RX0 * sc, w = img.naturalWidth * sc;
    const s1 = (ROAD.mid - ROAD.top) / (RY[2] - RY[1]), s3 = (ROAD.bot - ROAD.mid) / (RY[3] - RY[2]);
    const Y = [ROAD.top - (RY[1] - RY[0]) * s1, ROAD.top, ROAD.mid, ROAD.bot, ROAD.bot + (RY[4] - RY[3]) * s3];
    for (let i = 0; i < 4; i++) g.drawImage(img, 0, RY[i], img.naturalWidth, RY[i + 1] - RY[i], x, Y[i], w, Y[i + 1] - Y[i]);
  }
  const _pb = paintNormalBackdrop;
  paintNormalBackdrop = function (g, b) { if (mode) return paintHard(g, b); return _pb.apply(this, arguments); };
  if (typeof drawTrees21 === 'function') { const _tr = drawTrees21; drawTrees21 = function () { if (mode) return; return _tr.apply(this, arguments); }; }

  function bakeHard() {
    const c = mkCanvas(BG.width, BG.height), b = c.getContext('2d'), ss = BG.width / W; b.scale(ss, ss);
    paintHard(b, { minX: 0, minY: 0, maxX: W, maxY: H });
    try { for (const p of [PORTAL_TOP, PORTAL_BOT]) b.drawImage(IMG.caveBot, p.x - 49.5, p.y - 42, 112, 94); } catch (e) {}
    return c;
  }
  const _bg = drawBGFast;
  drawBGFast = function () {
    try {
      const h = hard();
      if (h !== mode && BG) {
        if (h) { NBG = NBG || BG; HBG = HBG || bakeHard(); BG = HBG; } else if (NBG) BG = NBG;
        mode = h; BGD = null;
      }
    } catch (e) { console.warn('hard-map', e); }
    return _bg.apply(this, arguments);
  };
})();
