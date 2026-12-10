/* 12/10 사용자 지시: 버퍼 축복 이펙트 = A안 (보호막 구). 미리보기 승인 후 적용.
   버퍼 시전 모션(supMotion, 게임 것) → 버퍼 몸 번쩍 → 기절한 팀원마다 빛줄기가 곡선으로 날아감 → 닿으면 발밑 빛 고리 + 쫀득 출렁(게임 squash) → 보호막 구 2.6초.
   색 = 버퍼 속성 색. 도트 아님(부드러운 빛, lighter 합성). 효과 수치는 안 건드림 (그림만). WDBlessShield.cast(B, mates) */
(() => {
  'use strict';
  if (typeof drawField !== 'function' || window.WDBlessShield) return;
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, seg = (t, a, b) => cl((t - a) / (b - a)), eo = q => 1 - Math.pow(1 - cl(q), 3);
  const back = q => { q = cl(q); const c = 2.4; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); };
  const rgb = h => { const n = parseInt(String(h).slice(1), 16) || 0xffcf4a; return [n >> 16, (n >> 8) & 255, n & 255]; };
  const rgba = (h, a) => { const [r, g, b] = rgb(h); return `rgba(${r},${g},${b},${cl(a)})`; };
  const mix = (h, k) => '#' + rgb(h).map(v => Math.round(v + (255 - v) * k).toString(16).padStart(2, '0')).join('');
  let x = null, live = [], owner = null;
  const glow = (px, py, r, col, a) => { if (a <= 0 || r <= 0) return; const g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, rgba(col, a)); g.addColorStop(.4, rgba(col, a * .45)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); };
  const star = (px, py, s, col, a) => { if (a <= 0) return; x.globalAlpha = cl(a); x.fillStyle = col; x.beginPath(); for (let i = 0; i < 8; i++) { const r = i % 2 ? s * .22 : s, an = i * Math.PI / 4; x.lineTo(px + Math.cos(an) * r, py + Math.sin(an) * r); } x.closePath(); x.fill(); x.globalAlpha = 1; glow(px, py, s * 1.6, col, a * .5); };
  const body = U => [U.x, U.y + FOOT_DY - UNIT_H * .5];   /* 유닛 몸 가운데 */
  function bolt(B, U, col, d0, dur = .32) {
    live.push({ t: -d0, life: dur + .25, draw(t) {
      const [ex, ey] = body(U), sx = B.x, sy = B.y + FOOT_DY - UNIT_H * .6, mx = (sx + ex) / 2 + (ey - sy) * .25, my = Math.min(sy, ey) - 70;
      const P = k => [(1 - k) * (1 - k) * sx + 2 * (1 - k) * k * mx + k * k * ex, (1 - k) * (1 - k) * sy + 2 * (1 - k) * k * my + k * k * ey];
      const h = eo(t / dur), tl = Math.max(0, h - .35), fo = t < dur ? 1 : 1 - (t - dur) / .25; x.lineCap = 'round';
      for (let k = 0; k < 12; k++) { const a = tl + (h - tl) * k / 11, b = tl + (h - tl) * (k + 1) / 11, [x1, y1] = P(a), [x2, y2] = P(b), w = 1 + 6 * (k / 11); x.beginPath(); x.moveTo(x1, y1); x.lineTo(x2, y2); x.strokeStyle = rgba(col, fo * .15 * (k / 11)); x.lineWidth = w * 2.2; x.stroke(); x.strokeStyle = rgba('#ffffff', fo * .6 * (k / 11)); x.lineWidth = w * .45; x.stroke(); }
      if (t < dur) { const [hx, hy] = P(h); glow(hx, hy, 16, col, .5); glow(hx, hy, 6, '#ffffff', .7); }
    } });
  }
  function impact(U, col, d0) {
    live.push({ t: -d0, life: .55, draw(t) { const q = t / .55, [bx, by] = body(U); x.save(); x.translate(U.x, U.y + FOOT_DY - 2); x.scale(1, .38); x.strokeStyle = rgba(mix(col, .4), (1 - q) * .9); x.lineWidth = 6 * (1 - q) + 1; x.beginPath(); x.arc(0, 0, 12 + 44 * eo(q), 0, 7); x.stroke(); x.restore(); glow(bx, by, 48 * (1 - q * .5), col, (1 - q) * .2); } });
    /* 쫀득: 게임 squash 를 연달아 (눌림 → 튐 → 작게) */
    const hits = [0, .13, .26, .39], vs = [1, .7, .4, .18]; let n = 0;
    live.push({ t: -d0, life: .45, draw(t) { while (n < 4 && t >= hits[n]) { U.squash = Math.max(U.squash || 0, vs[n]); n++; } } });
  }
  function bubble(U, col, d0, life = 2.6) {
    const sp = Array.from({ length: 6 }, () => ({ a: Math.random() * 7, r: .55 + Math.random() * .4, p: Math.random() * 7 }));
    live.push({ t: -d0, life, draw(t) {
      const [cx, cy] = body(U), R0 = 40, inn = back(t / .32), out = seg(t, life - .35, life), r = R0 * inn * (1 + .05 * out), fo = 1 - out;
      if (r <= 1) return;
      glow(cx, cy, r * 1.3, col, .07 * fo);
      const g = x.createRadialGradient(cx - r * .25, cy - r * .3, r * .1, cx, cy, r); g.addColorStop(0, rgba('#ffffff', .06 * fo)); g.addColorStop(.7, rgba(col, .1 * fo)); g.addColorStop(.93, rgba(col, .22 * fo)); g.addColorStop(1, rgba(mix(col, .4), .45 * fo));
      x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill();
      x.lineWidth = 2.2; x.strokeStyle = rgba(mix(col, .5), .6 * fo); x.shadowColor = col; x.shadowBlur = 6; x.stroke(); x.shadowBlur = 0;
      x.lineWidth = 4; x.lineCap = 'round'; x.strokeStyle = rgba('#ffffff', .3 * fo); x.beginPath(); x.arc(cx, cy, r * .8, Math.PI * 1.12, Math.PI * 1.42); x.stroke();
      const sw = ((t * .6) % 1.4) - .2; if (sw > 0 && sw < 1) { x.save(); x.beginPath(); x.arc(cx, cy, r, 0, 7); x.clip(); const bx = cx - r + 2 * r * sw, sg = x.createLinearGradient(bx - 13, 0, bx + 13, 0); sg.addColorStop(0, rgba('#ffffff', 0)); sg.addColorStop(.5, rgba('#ffffff', .12 * fo)); sg.addColorStop(1, rgba('#ffffff', 0)); x.fillStyle = sg; x.translate(bx, cy); x.rotate(.5); x.fillRect(-13, -r * 1.5, 26, r * 3); x.restore(); }
      for (const s of sp) star(cx + Math.cos(s.a + t * .4) * r * s.r, cy + Math.sin(s.a + t * .4) * r * s.r * .9, 3.5, '#ffffff', Math.max(0, Math.sin(t * 5 + s.p)) * fo * inn * .5);
      if (t < .2) glow(cx, cy, r, '#ffffff', (1 - t / .2) * .25);
      if (out > 0) for (let i = 0; i < 10; i++) { const an = i * .628 + 1, d = r * (1 + .6 * eo(out)); star(cx + Math.cos(an) * d, cy + Math.sin(an) * d, 3.5, mix(col, .6), 1 - out); }
    } });
  }
  function cast(B, mates) {
    if (!B || typeof G === 'undefined' || !G) return;
    if (owner !== G) { owner = G; live = []; }
    const el = B.el | 0, col = el === 0 ? '#ffcf4a' : (typeof AURA_COL !== 'undefined' && AURA_COL[el]) || '#ffcf4a';   /* 속성 색 (물리 = 금색) */   /* 12/10 사용자 지시: 속성별 색 */
    const hit = mates.filter(U => U && U !== B && G.towers.includes(U) && (U.wbStun > 0 || U.altStun > 0));
    const al = (hit.length ? hit : mates.filter(U => U && U !== B && G.towers.includes(U))).slice(0, 9);
    live.push({ t: 0, life: .5, draw(t) { const [bx, by] = body(B); glow(bx, by - 6, 64 * eo(t / .2), col, (1 - t / .5) * .25); } });
    try { SFX.sample('buffer', .5); } catch (e) {}
    const now = performance.now();
    al.forEach((U, k) => { if (U._bsUntil > now) return; U._bsUntil = now + 3000; const d = .08 + k * .05, h = d + .32; bolt(B, U, col, d); impact(U, col, h); bubble(U, col, h); });   /* 같은 유닛에 쉴드 겹치지 않게 (버퍼 2명이 동시에 써도 하나만) */
  }
  const df = drawField;
  drawField = function () {
    const r = df.apply(this, arguments);
    try {
      if (live.length && typeof G !== 'undefined' && G === owner && !G.over) {
        x = ctx; const now = performance.now(), dt = Math.min(.05, (now - (cast.last || now)) / 1000); cast.last = now;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let k = live.length - 1; k >= 0; k--) { const L = live[k]; L.t += dt; if (L.t < 0) continue; if (L.t > L.life) { live.splice(k, 1); continue; } ctx.save(); try { L.draw(L.t); } catch (e) {} ctx.restore(); }
        ctx.restore();
      } else { live.length = 0; cast.last = 0; }
    } catch (e) {}
    return r;
  };
  window.WDBlessShield = { cast };
})();
