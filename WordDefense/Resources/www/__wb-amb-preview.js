/* 월보 배경 움직임 시안 (미리보기 전용). A=불+연기, B=안개, C=불+연기+안개+불씨 */
(() => {
  if (window.__wbAmbOrig) drawBGFast = window.__wbAmbOrig;
  const orig = drawBGFast; window.__wbAmbOrig = orig;
  const IW = 941, S = 900 / IW, X0 = -90;            // 배경 그림 좌표 → 판 좌표
  const P = (x, y) => [X0 + x * S, y * S];
  const FIRES = [[138, 321, 1], [822, 319, 1], [663, 358, .6], [312, 373, .5]].map(([x, y, k]) => ({ p: P(x, y), k }));
  const blob = (rgb, soft) => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(soft, `rgba(${rgb},.45)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); return c; };
  const SMOKE = blob('52,44,66', .35), FOG = blob('236,232,252', .4), GLOW = blob('255,140,50', .25), FLAME = blob('255,196,90', .3), EMB = blob('255,170,70', .2);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const st = { smoke: [], emb: [], fog: [], last: 0 };
  for (let i = 0; i < 12; i++) st.fog.push({ x: rnd(-150, 870), y: rnd(330, 1250), r: rnd(140, 260), v: rnd(22, 40) * (Math.random() < .5 ? 1 : -1), ph: rnd(0, 6) });
  const amb = () => {
    const mode = window.__wbAmb || 'C'; if (mode === 'off') return;
    const now = performance.now() / 1000, dt = Math.min(.05, now - (st.last || now)); st.last = now;
    const fire = mode === 'A' || mode === 'C', fog = mode === 'B' || mode === 'C', emb = mode === 'C';
    ctx.save();
    if (fire) {
      for (const F of FIRES) {
        if (Math.random() < dt * 3.2 * F.k) st.smoke.push({ x: F.p[0] + rnd(-4, 4), y: F.p[1] - 8, r: rnd(10, 14) * (.6 + .4 * F.k), t: 0, life: rnd(4.5, 6), vx: rnd(3, 8), vy: rnd(-24, -17) });
        if (emb && Math.random() < dt * 2.2 * F.k) st.emb.push({ x: F.p[0] + rnd(-6, 6), y: F.p[1] - 4, t: 0, life: rnd(1.4, 2.4), vx: rnd(-6, 10), vy: rnd(-34, -22), s: rnd(2.6, 4.2), ph: rnd(0, 6) });
      }
      for (let i = st.smoke.length - 1; i >= 0; i--) { const s = st.smoke[i]; s.t += dt; if (s.t > s.life) { st.smoke.splice(i, 1); continue; }
        s.x += s.vx * dt; s.y += s.vy * dt; s.vx += 2 * dt; const f = s.t / s.life, r = s.r * (1 + f * 2.6);
        ctx.globalAlpha = .75 * Math.min(1, f * 5) * (1 - f) ** 1.3; ctx.drawImage(SMOKE, s.x - r, s.y - r, r * 2, r * 2); }
      ctx.globalCompositeOperation = 'lighter';
      for (const F of FIRES) { const [x, y] = F.p, fl = .75 + .25 * Math.sin(now * 9 + x) * Math.sin(now * 13.7 + y), r = 34 * F.k * (.9 + .15 * fl);
        ctx.globalAlpha = .4 * fl; ctx.drawImage(GLOW, x - r * 1.6, y - r * 1.3, r * 3.2, r * 2.6);
        for (let j = 0; j < 3; j++) { const ph = now * (7 + j * 2.3) + j * 2 + x, h = (14 + 7 * Math.sin(ph)) * F.k * 1.1, w = (8 - j * 1.5) * F.k * 1.2, ox = (j - 1) * 3.2 * F.k + Math.sin(ph * 1.3) * 1.2;
          ctx.globalAlpha = .55 + .25 * Math.sin(ph * 1.7); ctx.drawImage(FLAME, x + ox - w, y - h * 1.5, w * 2, h * 2); } }
      ctx.globalCompositeOperation = 'source-over';
    }
    if (fog) {
      for (const f of st.fog) { f.x += f.v * dt; if (f.x > 1000) f.x = -280; if (f.x < -280) f.x = 1000;
        const a = .3 + .1 * Math.sin(now * .6 + f.ph), sc = 1 + .18 * Math.sin(now * .45 + f.ph * 2), fy = f.y + Math.sin(now * .5 + f.ph) * 22; ctx.globalAlpha = a; ctx.drawImage(FOG, f.x - f.r * 1.4 * sc, fy - f.r * .55 * sc, f.r * 2.8 * sc, f.r * 1.1 * sc); }
      ctx.globalAlpha = .38 + .06 * Math.sin(now * .5); ctx.drawImage(FOG, -200 + Math.sin(now * .3) * 60, 270, 1120, 190);   // 지평선 안개 띠
    }
    if (emb) { ctx.globalCompositeOperation = 'lighter';
      for (let i = st.emb.length - 1; i >= 0; i--) { const e = st.emb[i]; e.t += dt; if (e.t > e.life) { st.emb.splice(i, 1); continue; }
        e.x += (e.vx + Math.sin(e.t * 4 + e.ph) * 8) * dt; e.y += e.vy * dt; const f = e.t / e.life;
        ctx.globalAlpha = (1 - f) * .9; ctx.drawImage(EMB, e.x - e.s * 2, e.y - e.s * 2, e.s * 4, e.s * 4); }
    }
    ctx.restore();
  };
  drawBGFast = function () { const r = orig.apply(this, arguments); try { if (G && G.wb) amb(); } catch (e) {} return r; };
  let ui = document.getElementById('wbamb-ui'); if (ui) ui.remove();
  ui = document.createElement('div'); ui.id = 'wbamb-ui'; ui.style.cssText = 'position:fixed;left:8px;top:120px;z-index:99999;display:flex;flex-direction:column;gap:6px;font:700 14px GWTT,sans-serif';
  for (const [k, n] of [['A', 'A 불+연기'], ['B', 'B 안개'], ['C', 'C 전부'], ['off', '끄기']]) { const b = document.createElement('button'); b.textContent = n;
    b.style.cssText = 'padding:8px 10px;border:0;border-radius:8px;background:#3b3352;color:#fff'; b.onclick = () => { window.__wbAmb = k; [...ui.children].forEach(x => x.style.background = '#3b3352'); b.style.background = '#e3a332'; }; ui.appendChild(b); }
  document.body.appendChild(ui); window.__wbAmb = 'C'; ui.children[2].style.background = '#e3a332';
})();
