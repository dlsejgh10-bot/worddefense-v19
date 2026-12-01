/* Owned summon actions, replacing the former inventory slots. No empty boxes. */
(function () {
  'use strict';
  const art = {};
  for (const key of ['merc', 'sum2', 'sum3', 'sum4', 'sum5', 'hero']) {
    const im = new Image(); im.src = 'combat/summon-assets/' + key + '.webp'; art[key] = im;
  }
  art.sum6 = art.hero;
  for (const key of ['merc3', 'merc4', 'merc5']) art[key] = art.merc;
  let game = null, states = new Map(), pressed = null, visible = 0;
  const now = () => performance.now();
  const clamp01 = x => Math.max(0, Math.min(1, x));
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const labels = { merc: '용병계약', sum2: '2글자소환!', sum3: '3글자소환!', sum4: '4글자소환!', sum5: '5글자소환!', hero: '영웅소환!', sum6: '6글자소환!' };
  // Small cached gold rays, using the acquisition effect's cream/gold palette.
  const rays = document.createElement('canvas'); rays.width = rays.height = 160;
  const rg = rays.getContext('2d'); rg.translate(80, 80);
  for (let i = 0; i < 8; i++) {
    rg.save(); rg.rotate(i * Math.PI / 4); rg.beginPath(); rg.moveTo(18, -3); rg.lineTo(73, -8); rg.lineTo(78, 3); rg.lineTo(18, 3); rg.closePath();
    rg.fillStyle = i % 2 ? '#fff4bb' : '#ffd34d'; rg.fill(); rg.restore();
  }
  function fanfare(r, s, t) {
    const q = (t - s.born) / 590; if (reduce.matches || q < 0 || q >= 1) return;
    const e = 1 - Math.pow(1 - q, 3), a = Math.min(1, q * 9) * Math.pow(1 - q, 1.2);
    ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.rotate(-.5 + e * 1.7);
    ctx.globalAlpha *= a * .7;
    const size = r.w * 1.3 * (.5 + .5 * e); ctx.drawImage(rays, -size / 2, -size / 2, size, size);
    ctx.restore();
  }
  const shown = side => items(side).map((it, index) => ({ it, index })).filter(row => row.it.n > 0).slice(0, 3);
  function rect(side, i) {
    const top = fzY(ROAD.top) - 8, count = shown(side).length, fit = G && !G.wb && count > 1;
    const room = fit ? (window.WDCornerButtons?.swordRect().y ?? EMO_BTN.y) - top - 36 : Infinity;
    const size = fit ? Math.min(72 * 1.2, (room - 24 * (count - 1)) / count) : 72 * 1.2;
    const step = fit ? Math.min(116, (room - size) / (count - 1)) : 116;
    const lift = items(side)[i]?.k.startsWith('merc') ? 10 : 0;
    if (G && G.wb) return { x: window.WB_ITEM_X == null ? 6 : window.WB_ITEM_X, y: PLOTS[side].y + 6 + i * step + (window.WB_ITEM_DY | 0) - lift, w: size, h: size };
    return { x: W - size - 24, y: top + i * step - lift, w: size, h: size };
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
    // One shared clock: every ready icon breathes in the same phase.
    if (q === 1 && !hold && r >= 1) scale *= 1 + .028 * (1 - Math.cos(t * Math.PI * 2 / 1900)) / 2;
    return { sx: scale * (1 - .10 * down - .10 * spring), sy: scale * (1 - .17 * down - .17 * spring), y: 2.5 * down, a: clamp01(q * 5) };
  }
  function draw() {
    const list = shown('me'), t = now(), active = new Set();
    visible = list.length;
    list.forEach(({ it }, i) => {
      active.add(it.k); const s = state(it.k, t), r = rect('me', i), m = motion(s, it.k, t), im = art[it.k];
      if (!im || !im.complete || !im.naturalWidth) return;
      fanfare(r, s, t);
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2 + m.y); ctx.scale(m.sx, m.sy); ctx.globalAlpha *= m.a;
      ctx.drawImage(im, -r.w / 2, -r.h / 2, r.w, r.h);
      const arrival = (t - s.born) / 590;
      if (!reduce.matches && arrival >= 0 && arrival < 1) {
        ctx.save(); ctx.globalAlpha *= Math.sin(arrival * Math.PI) * .85; ctx.rotate(-1.8 + (1 - Math.pow(1 - arrival, 3)) * 5.1);
        ctx.beginPath(); ctx.arc(0, 0, r.w * .47, -.95, .45); ctx.lineCap = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = '#fff5be'; ctx.stroke(); ctx.restore();
      }
      ctx.restore();
      // Labels and counters stay anchored while only the artwork springs/pulses.
      ctx.save(); ctx.translate(r.x + r.w / 2, r.y + r.h / 2); ctx.globalAlpha *= m.a;
      if (it.n > 1) {
        const label = '×' + it.n; ctx.font = canvasFont(17);
        const width = Math.max(28, ctx.measureText(label).width + 10), x = r.w / 2 - width + 2, y = r.h / 2 - 20;
        panel(x, y, width, 23, { r: 7, lw: 2, fill: '#fff4d9', stroke: '#17110d' });
        text(label, x + width / 2, y + 11.5, 17, '#302017');
      }
      const label = labels[it.k] || (/^merc[3-5]$/.test(it.k) ? it.k.slice(4) + '글자계약' : ''), font = 18 * 1.15;
      ctx.font = canvasFont(font);
      const fit = Math.min(font, font * ((r.w + 2) * 1.15) / Math.max(1, ctx.measureText(label).width));
      {
        // Use the same uncapped outline for every contract/summon label.
        const m = ctx.getTransform(), x = (Math.round(m.e) - m.e) / m.a;
        const y = (Math.round((r.h / 2 + 10) * m.d + m.f) - m.f) / m.d;
        ctx.font = canvasFont(Math.max(1, Math.round(fit * m.a)) / m.a);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowBlur = 0; ctx.shadowOffsetX = ctx.shadowOffsetY = 0; ctx.shadowColor = 'transparent'; ctx.filter = 'none';
        ctx.lineJoin = 'round'; ctx.lineWidth = 4.5; ctx.strokeStyle = '#21150e';
        ctx.strokeText(label, x, y);
        ctx.fillStyle = '#fff9e7'; ctx.fillText(label, x, y);
      }
      ctx.restore();
    });
    for (const key of states.keys()) if (!active.has(key)) states.delete(key);
  }
  function hit(p) {
    const row = shown('me').find(({ it }, i) => {
      const r = rect('me', i), dx = p.x - r.x - r.w / 2, dy = p.y - r.y - r.h / 2;
      return dx * dx + dy * dy <= Math.pow(r.w / 2 + 4, 2) || (Math.abs(dx) <= r.w / 2 + 2 && dy >= r.h / 2 && dy <= r.h / 2 + 25);
    });
    return row ? row.index : -1;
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
      if (press.key.startsWith('merc')) mercOpen(press.key);
      else if (/^sum[2-6]$/.test(press.key) && window.WDSummonSelector) WDSummonSelector.open(press.key);
      else if (ITEM_DEF[press.key]) summonReward(press.key);
    }, reduce.matches ? 0 : 70);
  }
  addEventListener('pointerup', e => finish(e, false), true);
  addEventListener('pointercancel', e => finish(e, true), true);
  addEventListener('blur', () => { if (pressed) { const s = states.get(pressed.key); if (s) s.release = now(); pressed = null; } });
  window.WDSummonIcons = { rect, draw, down, debug: () => ({ visible, shown: shown('me').map(row => row.it.k), waiting: items('me').filter(it => it.n > 0).slice(3).map(it => it.k), pressed: pressed && pressed.key, font: canvasFont(17), loaded: Object.keys(art).filter(k => art[k].naturalWidth > 0) }) };
})();
