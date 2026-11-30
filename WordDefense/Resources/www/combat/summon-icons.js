/* Owned summon actions, replacing the former inventory slots. No empty boxes. */
(function () {
  'use strict';
  const art = {};
  for (const key of ['merc', 'sum2', 'sum3', 'sum4', 'sum5', 'hero']) {
    const im = new Image(); im.src = 'combat/summon-assets/' + key + '.webp'; art[key] = im;
  }
  let game = null, states = new Map(), pressed = null, visible = 0;
  const now = () => performance.now();
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function rect(side, i) {
    const size = 72;
    if (G && G.wb) return { x: window.WB_ITEM_X == null ? 6 : window.WB_ITEM_X, y: PLOTS[side].y + 6 + i * 80 + (window.WB_ITEM_DY | 0), w: size, h: size };
    return { x: W - size - 6, y: fzY(ROAD.top) + 16 + i * 80, w: size, h: size };
  }
  function state(key, t) {
    if (game !== G) { game = G; states = new Map(); pressed = null; }
    let s = states.get(key);
    if (!s) { s = { born: t, release: -1e6 }; states.set(key, s); }
    return s;
  }
  function motion(s, key, t) {
    if (reduce.matches) return { sx: pressed && pressed.key === key ? .92 : 1, sy: pressed && pressed.key === key ? .92 : 1, y: 0, a: 1 };
    const q = clamp01((t - s.born) / 310);
    let scale = q === 1 ? 1 : 1 - Math.exp(-7 * q) * Math.cos(10 * q);
    const hold = pressed && pressed.key === key;
    const down = hold ? clamp01((t - pressed.t) / 65) : 0;
    const r = (t - s.release) / 210;
    const spring = !hold && r >= 0 && r < 1 ? Math.exp(-5 * r) * Math.cos(10 * r) : 0;
    return { sx: scale * (1 - .10 * down - .10 * spring), sy: scale * (1 - .17 * down - .17 * spring), y: 2.5 * down, a: clamp01(q * 5) };
  }
  function draw() {
    const list = items('me').filter(it => it.n > 0), t = now(), active = new Set();
    visible = list.length;
    list.forEach((it, i) => {
      active.add(it.k); const s = state(it.k, t), r = rect('me', i), m = motion(s, it.k, t), im = art[it.k];
      if (!im || !im.complete || !im.naturalWidth) return;
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + m.y); ctx.scale(m.sx, m.sy); ctx.globalAlpha *= m.a;
      ctx.drawImage(im, -r.w / 2, -r.h / 2, r.w, r.h);
      if (it.n > 1) {
        const label = '×' + it.n; ctx.font = canvasFont(17);
        const width = Math.max(28, ctx.measureText(label).width + 10), x = r.w / 2 - width + 2, y = r.h / 2 - 20;
        panel(x, y, width, 23, { r: 7, lw: 2, fill: '#fff4d9', stroke: '#17110d' });
        text(label, x + width / 2, y + 11.5, 17, '#302017');
      }
      ctx.restore();
    });
    for (const key of states.keys()) if (!active.has(key)) states.delete(key);
  }
  function hit(p) {
    return items('me').findIndex((it, i) => {
      if (!(it.n > 0)) return false;
      const r = rect('me', i), dx = p.x - r.x - r.w / 2, dy = p.y - r.y - r.h / 2;
      return dx * dx + dy * dy <= Math.pow(r.w / 2 + 4, 2);
    });
  }
  function down(e) {
    if (pressed) { e.stopImmediatePropagation(); e.preventDefault(); return; }
    if (G.bPop || G.elOpen || (BB3.el && BB3.el.style.display !== 'none')) return;
    const i = hit(toLocal(e)); if (i < 0) return;
    const it = items('me')[i];
    e.stopImmediatePropagation(); e.preventDefault();
    SFX.unlock(); SFX.play('click');
    state(it.k, now()); pressed = { key: it.k, pointer: e.pointerId, t: now(), game: G };
    try { cv.setPointerCapture(e.pointerId); } catch (_) {}
  }
  function finish(e, cancel) {
    if (!pressed || pressed.pointer !== e.pointerId) return;
    const press = pressed; pressed = null;
    e.stopImmediatePropagation(); e.preventDefault();
    const s = states.get(press.key); if (s) s.release = now();
    try { cv.releasePointerCapture(e.pointerId); } catch (_) {}
    if (cancel || press.game !== G || !G || G.over) return;
    const i = hit(toLocal(e)), it = items('me')[i];
    if (!it || it.k !== press.key) return;
    // Let the release spring read before opening the existing summon dialog.
    setTimeout(() => {
      if (G !== press.game || G.over || !items('me').some(o => o.k === press.key && o.n > 0)) return;
      if (press.key === 'merc') mercOpen(); else if (ITEM_DEF[press.key]) summonReward(press.key);
    }, reduce.matches ? 0 : 70);
  }
  addEventListener('pointerup', e => finish(e, false), true);
  addEventListener('pointercancel', e => finish(e, true), true);
  addEventListener('blur', () => { if (pressed) { const s = states.get(pressed.key); if (s) s.release = now(); pressed = null; } });
  window.WDSummonIcons = { rect, draw, down, debug: () => ({ visible, pressed: pressed && pressed.key, font: canvasFont(17), loaded: Object.keys(art).filter(k => art[k].naturalWidth > 0) }) };
})();
