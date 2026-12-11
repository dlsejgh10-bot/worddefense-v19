/* 12/10 레인저(6글자, 암속성) 궁극기 '안개꽃' — 하드 동네주민 판에서 동네주민 레인저가 50웨이브 보스에게 씀. window.WDRangerUlt.cast(T, boss)
   0~1초: 화면 어두워짐 + 눈 푸른빛(끝까지) + 쇼타임 준비 자세 + 월보 띠 '안개꽃'
   보스 주위를 돌며 4발 난사 ×3곳 → 제자리 복귀 → 0.5초 차징 → 반동 큰 한 발. 암속성 3렙: 그림자가 0.3초 뒤 똑같이 따라 함.
   데미지 합 = 보스 최대 체력 (난사 40% · 막타 40% · 그림자 막타 20%) → 한 번에 처치. 이펙트 = combat/pfx (Sprite Fusion 픽셀 이펙트, MIT) */
(() => {
  if (window.WDRangerUlt) return;
     // 내 그림은 기본 게임 캔버스, 이펙트만 보스 위 덮개 캔버스
  const TAU = Math.PI * 2, cl = v => Math.max(0, Math.min(1, v)), out = v => 1 - (1 - cl(v)) ** 3, io = v => { v = cl(v); return v < .5 ? 4 * v * v * v : 1 - (-2 * v + 2) ** 3 / 2; };
  const glow = (r, rgb) => { const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d'), gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.35, `rgba(${rgb},.55)`); gr.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return c; };
  const BLUE = glow(64, '70,190,255'), WHITE = glow(64, '235,250,255'), DARK = glow(64, '150,70,255');
  const PREP = 2.25, DASH = .12, SHOT = .085, GAP = .1, N = 4, CHARGE = .5, BULLET = .09, ECHO = .3;
  const POSES = ['bar6', 'bar2', 'bar5', 'bar4'];
  let s = null;
  // 보스 위 덮개 캔버스
  const gc = document.getElementById('c'), DPR = 2;
  const ov = document.createElement('canvas'); ov.id = 'rult-ov'; const octx = ov.getContext('2d');
  function fitOv() { const R = gc.getBoundingClientRect(), w = Math.round(R.width * DPR), h = Math.round(R.height * DPR); if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; } Object.assign(ov.style, { position: 'fixed', left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', pointerEvents: 'none' }); if (ov.previousSibling !== gc) gc.after(ov); const S = R.width / 720, z = (typeof FZ === 'object' && FZ) ? FZ : { z: 1, tx: 0, ty: 0 }; octx.setTransform(1, 0, 0, 1, 0, 0); octx.clearRect(0, 0, ov.width, ov.height); octx.setTransform(DPR * S * z.z, 0, 0, DPR * S * z.z, DPR * S * z.tx, DPR * S * z.ty); }
  const boss = () => { const m = s && s.m; if (!m) return null; if (!m.dead && G.mobs.includes(m)) { s.bx = m.x; s.by = m.y - Math.min(90, (MOBS[m.type] ? MOBS[m.type].size : 80) * .5); } return { x: s.bx, y: s.by, boss: 1 }; };
  function pickTarget(T) { let b = null, bd = 1e9; for (const m of G.mobs) { if (m.dead) continue; const d = (m.x - T.x) ** 2 + (m.y - T.y) ** 2; if (d < bd) { bd = d; b = m; } } return b; }
  function inField(p) { const F = PLOTS.me, M = 46; return { x: Math.max(F.x + M, Math.min(F.x + F.w - M, p.x)), y: Math.max(F.y + M + 20, Math.min(F.y + F.h - M, p.y)) }; }
  function plan(T) {
    const B = boss(), m = B ? s.m : pickTarget(T), tx = B ? B.x : m ? m.x : T.x, ty = B ? B.y : m ? m.y : T.y - 160, home = { x: T.x, y: T.y };
    // 이동 자리: 보스 쪽을 보며 필드 안에서 대각선 세 곳 (위-오른쪽 / 아래-왼쪽 / 아래-오른쪽 느낌)
    const B0 = boss(), cx = tx, cy = B0 ? ty + 60 : ty, RX = 150, RY = 105, AN = [-2.36, -.79, .79];   /* 대상 주변 타원을 시계 방향으로: 왼위 → 오른위 → 오른아래 */
    const pts = AN.map(a => ({ x: cx + Math.cos(a) * RX, y: cy + Math.sin(a) * RY, a }));
    const seq = []; let t = PREP, from = home, k = 0;
    for (const p of pts) { seq.push({ k: 'dash', a: t, b: t + DASH, from, to: p, arc: from !== home ? { cx, cy, RX, RY, a0: from.a, a1: p.a } : null }); t += DASH + .03; for (let i = 0; i < N; i++) { seq.push({ k: 'shot', a: t, from: p, pose: POSES[(k++) % 4] }); t += SHOT; } t += GAP; from = p; }
    seq.push({ k: 'dash', a: t, b: t + DASH + .03, from, to: home }); t += DASH + .08;
    const CHG = t, FIRE = t + CHARGE; return { m: B ? null : m, tx, ty, home, seq, CHG, FIRE, HIT: FIRE + BULLET, END: FIRE + BULLET + ECHO + .8 };
  }
  function pos(t) { let p = s.P.home; for (const q of s.P.seq) if (q.k === 'dash') { if (t >= q.b) p = q.to; else if (t >= q.a) { const u = io((t - q.a) / (q.b - q.a)); if (q.arc) { const A = q.arc, an = A.a0 + (A.a1 - A.a0) * u; return { x: A.cx + Math.cos(an) * A.RX, y: A.cy + Math.sin(an) * A.RY, dash: q, u }; } return { x: q.from.x + (q.to.x - q.from.x) * u, y: q.from.y + (q.to.y - q.from.y) * u, dash: q, u }; } } return { x: p.x, y: p.y }; }
  function tgt() { const B = boss(); if (B) return B; const m = s.P.m; if (m && !m.dead && G.mobs.includes(m)) { s.lx = m.x; s.ly = m.y - 20; } return { x: s.lx ?? s.P.tx, y: s.ly ?? s.P.ty - 20 }; }
  function curPose(t) { // 쇼타임 자세
    if (t < PREP) return { nm: 'bar1', pulse: 0 };
    let last = null; for (const q of s.P.seq) if (q.k === 'shot' && t >= q.a && t < q.a + SHOT + .02) last = q;
    if (last) { const u = cl((t - last.a) / .12); return { nm: last.pose, pulse: u < .3 ? .07 * Math.sin(Math.PI * u / .3) : -.035 * Math.sin(Math.PI * (u - .3) / .7) }; }
    if (t >= s.P.CHG && t < s.P.FIRE) return { nm: 'bar1', pulse: 0 };
    if (t >= s.P.FIRE && t < s.P.FIRE + .45) { const u = cl((t - s.P.FIRE) / .2); return { nm: 'bar6', pulse: u < .3 ? .12 * Math.sin(Math.PI * u / .3) : -.05 * Math.sin(Math.PI * (u - .3) / .7) }; }
    return null; }
  const sfx = (k, v) => { try { SFX.sample(k, v * .5); } catch (e) {} }, shot = v => { try { SFX.sample('pistol', v * .45); } catch (e) {} };   /* 12/10 사용자 지시: 안개꽃 소리 너무 큼 → 절반쯤 */
  try { for (const k of ['pistol', 'refMarkSlash', 'sniperCharge', 'refHeadshotShot', 'refHeadshotHit', 'dusk']) SFX.preloadSample(k); } catch (e) {}
  const beforeDraw = drawTower;
  drawTower = function (T, x, y, sc, ghost, noTag) { if (s && T === s.T && !s.inTop) { if (!ghost) { s.sx = x - T.x; s.sy = y - T.y; s.sc = sc; } return; }   /* 12/11 사용자 지시: 궁 쓸 때 레인저 두 마리(그림자 분신) 안 그림 */ return beforeDraw.apply(this, arguments); };
  function visual(t, face, P) { const v = { ...s.T, el: 9, elLv: 3, face, _passivePose: null, __spr: P ? { nm: P.nm, flip: face < 0, H: 422 } : null }; try { if (P) window.WDSkillVFX.applyOwnPose(v, { key: 'rapid', t: 0 }); v._showtimePulse = P ? P.pulse : 0; } catch (e) {} return v; }
  function put(v, gx, gy, alpha, filter) { const T = s.T; ctx.save(); if (alpha != null) ctx.globalAlpha *= alpha; if (filter) ctx.filter = filter; s.inTop = 1; try { beforeDraw(v, gx + (s.sx || 0), gy + (s.sy || 0), (s.sc || 1) * 1.25, false, true); } finally { s.inTop = 0; ctx.restore(); } }
  function drawRanger(t) {
    const p = pos(t), tg = tgt(), face = p.dash ? (p.dash.to.x >= p.dash.from.x ? 1 : -1) : (tg.x >= p.x ? 1 : -1), P = curPose(t), v = visual(t, face, P);
    let rx = 0; if (t >= s.P.FIRE) { const u = t - s.P.FIRE; rx = -face * 26 * (u < .04 ? u / .04 : Math.exp(-(u - .04) * 9)); }   // 반동
    for (const g of s.trail) { const a = g.a * (1 - (t - g.t) / .22); if (a > 0) put(v, g.x, g.y, a, 'brightness(.3) sepia(1) hue-rotate(170deg) saturate(6)'); }
    // 암속성 3렙 그림자(100% 추가 공격): 궁극기 내내 0.08초 늦게 바로 뒤를 따라다님 (같은 자세, 같은 이동)
    { const t2 = t - ECHO; if (t2 > 0) { const p2 = pos(t2), f2 = p2.dash ? (p2.dash.to.x >= p2.dash.from.x ? 1 : -1) : (tg.x >= p2.x ? 1 : -1), P2 = curPose(t2);
      let r2 = 0; if (t2 >= s.P.FIRE) { const u = t2 - s.P.FIRE; r2 = -f2 * 26 * (u < .04 ? u / .04 : Math.exp(-(u - .04) * 9)); }
      const a2 = .45 * cl(t2 / .2) * (1 - cl((t - (s.P.END - .25)) / .25)); if (a2 > 0) put(visual(t2, f2, P2), p2.x + r2, p2.y, a2, 'brightness(0)'); } }
    const X = p.x + rx, Y = p.y; put(v, X, Y);
    const sx = X + (s.sx || 0), sy = Y + (s.sy || 0), sc = (s.sc || 1) * 1.25;
    const ea = out((t - .2) / .3) * (1 - cl((t - s.P.END + .1) / .1)); if (ea > 0) { const hx = sx + face * 5 * sc, hy = sy + (FOOT_DY - UNIT_H * .8) * sc, fl = .85 + .15 * Math.sin(t * 9);   // 푸른 눈 (끝까지)
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ea * fl; ctx.drawImage(BLUE, hx - 16, hy - 10, 32, 20); ctx.drawImage(WHITE, hx - 7, hy - 3, 14, 6);
      if (p.dash) { ctx.globalAlpha = ea * .7; ctx.strokeStyle = 'rgba(120,210,255,.9)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx - (p.dash.to.x - p.dash.from.x) * .25, hy - (p.dash.to.y - p.dash.from.y) * .25); ctx.stroke(); } ctx.restore(); }
    return { X: sx, Y: sy, face, sc };
  }
  const dimA = t => .62 * out(t / .35) * (1 - cl((t - (s.P.END - .3)) / .3));
  const beforeTop = drawTop;
  drawTop = function () {
    const r = beforeTop.apply(this, arguments); if (!s) return r; const t = s.t; s.baseT = ctx.getTransform();
    ctx.save(); if (typeof FZ !== 'undefined' && FZ) { ctx.translate(FZ.tx, FZ.ty); ctx.scale(FZ.z, FZ.z); }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.filter = 'none'; ctx.shadowBlur = 0; const da = dimA(t); if (da > 0) { ctx.fillStyle = `rgba(3,6,18,${da})`; ctx.fillRect(-300, -300, W + 600, H + 600); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';   // 속도선 (샥)
    for (const q of s.P.seq) if (q.k === 'dash') { const a = t - q.a; if (a < 0 || a > (q.b - q.a) + .18) continue; const fade = 1 - cl((a - (q.b - q.a)) / .18), dx = q.to.x - q.from.x, dy = q.to.y - q.from.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, u = io(a / (q.b - q.a)), hy = -UNIT_H * .4;
      for (let k = -3; k <= 3; k++) { const off = k * 8, len = .5 + .25 * Math.abs(Math.sin(k * 3.1)), ex = q.from.x + dx * u, ey = q.from.y + dy * u; ctx.strokeStyle = `rgba(150,220,255,${.7 * fade * (1 - Math.abs(k) * .18)})`; ctx.lineWidth = 3 - Math.abs(k) * .4; ctx.beginPath(); ctx.moveTo(ex - dx * .12 + nx * off, ey - dy * .12 + ny * off + hy); ctx.lineTo(ex - dx * len + nx * off, ey - dy * len + ny * off + hy); ctx.stroke(); } }
    ctx.restore(); try { s.R = drawRanger(t); } catch (e) { window.__rultErr = String(e && e.stack || e); } ctx.restore();
    try { if (dimA(t) > 0) { const k = VIEW.s * VIEW.dpr; ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); fzOn(); drawDamageNumbers(); ctx.restore(); ctx.restore(); } } catch (e) {}   /* 12/10: 어둡게 깔린 위에 피해 숫자 다시 그림 (숫자는 안 어두워짐) */
        return r;
  };
  function tracer(mx, my, tx, ty, u, w, col) { ctx.lineCap = 'round'; ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(mx + (tx - mx) * Math.max(0, u - .45), my + (ty - my) * Math.max(0, u - .45)); ctx.lineTo(mx + (tx - mx) * u, my + (ty - my) * u); ctx.stroke(); }
  function burst(x, y, e, big, dark) { const G1 = dark ? DARK : BLUE, sz = big ? 1.7 : .85, k = 1 - e;
    ctx.globalAlpha = k; ctx.drawImage(G1, x - 70 * sz, y - 70 * sz, 140 * sz, 140 * sz); ctx.drawImage(WHITE, x - 26 * sz * k, y - 26 * sz * k, 52 * sz * k, 52 * sz * k);
    // 별빛 십자 (가늘고 길게 → 빠르게 줄어듦)
    const L = (big ? 230 : 95) * (0.4 + .6 * out(e * 3)) * k, rot = x * .01; ctx.save(); ctx.translate(x, y); ctx.rotate(rot); for (const [a, w] of [[0, 1], [Math.PI / 2, .7], [Math.PI / 4, .45], [-Math.PI / 4, .45]]) { ctx.save(); ctx.rotate(a); const g = ctx.createLinearGradient(-L * w, 0, L * w, 0); const c = dark ? '200,150,255' : '200,240,255'; g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(.5, `rgba(255,255,255,${k})`); g.addColorStop(1, `rgba(${c},0)`); ctx.fillStyle = g; ctx.fillRect(-L * w, -(big ? 4 : 2.2) * k, L * w * 2, (big ? 8 : 4.4) * k); ctx.restore(); } ctx.restore();
    // 튀는 선
    for (let i = 0; i < (big ? 14 : 7); i++) { const an = i * (TAU / (big ? 14 : 7)) + x * .3, r0 = (big ? 30 : 12) + (big ? 150 : 55) * out(e), r1 = r0 * .55; ctx.strokeStyle = dark ? `rgba(190,130,255,${k})` : `rgba(210,245,255,${k})`; ctx.lineWidth = (big ? 4 : 2.6) * k + .5; ctx.beginPath(); ctx.moveTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); ctx.lineTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); ctx.stroke(); }
    if (big) { ctx.globalAlpha = k * .8; for (let i = 0; i < 8; i++) { const an = i * TAU / 8 + .2, Lr = 260 * out(e * 1.5); ctx.save(); ctx.translate(x, y); ctx.rotate(an); const g = ctx.createLinearGradient(0, 0, Lr, 0); g.addColorStop(0, dark ? 'rgba(170,110,255,.8)' : 'rgba(150,220,255,.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(Lr, -2); ctx.lineTo(Lr, 2); ctx.lineTo(0, 10); ctx.fill(); ctx.restore(); } }
    ctx.globalAlpha = 1; }
  // 게임 승인 이펙트(P3: impact/bloom/beam)로 그림. P3 는 게임 캔버스에만 그려지므로: 게임 화면 잠깐 보관 → 비운 캔버스에 이펙트 → 보스 위 덮개로 옮김 → 게임 화면 복구
  const PX = window.P3, BLU = '#4fc3ff', VIO = '#a56bff'; let keep = null;
  // 이펙트 = 픽셀 이펙트 라이브러리(pfx, 제물보스와 같은 방식). 보스 위 덮개 캔버스에 그림
  const PB = new URL('combat/pfx/', document.baseURI).href; let PF = null; const live = [];
  const VIOL = ['#1a0a2e', '#3a1660', '#5e2a9a', '#8a4ad0', '#b07cf0', '#d4b0ff', '#f0e2ff', '#ffffff'], VOIDP = ['#05020a', '#140826', '#2a0f4a', '#45206e', '#6b3aa0', '#9a6ad0', '#cdb0f0', '#ffffff'];
  (async () => { try { const v = '?v=20261210a', [core, muz, spark, crit, chg] = await Promise.all(['core/index.js', 'fx/projectiles/muzzle-pistol.js', 'fx/impacts/hit-spark.js', 'fx/impacts/crit-hit.js', 'fx/arcane/spell-charge.js'].map(u => import(PB + u + v))); PF = { core, muz, spark, crit, chg }; } catch (e) { console.warn('ranger pfx', e); } })();
  window.__rultLive = live; window.__rultPF = () => PF; window.__rultS = () => s;
  function spawn(mod, opts, x, y, S, flip, maxT) { if (!PF) return null; const { createFrame, createFx } = PF.core, [w, h] = mod.meta.size, [ox, oy] = mod.meta.origin; const c = document.createElement('canvas'); c.width = w; c.height = h;
    const e = { fx: createFx(mod, opts), fr: createFrame(w, h, -ox, -oy),   /* 기준점 맞춤 (안 하면 왼쪽 위로 잘려서 거의 안 보였음) */ img: new ImageData(w, h), c, g: c.getContext('2d'), x, y, S, flip, ox, oy, acc: 0, t: 0, maxT: maxT || 9 }; live.push(e); return e; }
  function stepFx(dt) { for (const e of live) { e.t += dt; e.acc += dt; while (e.acc >= 1 / 30) { e.acc -= 1 / 30; e.fx.update(1 / 30); } } for (let i = live.length - 1; i >= 0; i--) if (live[i].fx.done() || live[i].t > live[i].maxT) live.splice(i, 1); }
  function paintFx() { if (!PF) return; const { clearFrame, composite } = PF.core; octx.imageSmoothingEnabled = true; octx.imageSmoothingQuality = 'high';   /* 12/10: 도트 티 안 나게 부드럽게 */
    for (const e of live) { clearFrame(e.fr); e.fx.draw(e.fr, 'back'); e.fx.draw(e.fr, 'front'); e.img.data.fill(0); composite(e.fr, e.img.data, null); e.g.putImageData(e.img, 0, 0);
      octx.save(); octx.translate(e.x, e.y); octx.scale(e.flip ? -e.S * .8 : e.S * .8, e.S * .8); octx.drawImage(e.c, -e.ox, -e.oy); octx.restore(); } }
  function hsShot(q, dark) { if (!PF || !s.R) return; const tg = tgt(), f = tg.x >= q.from.x ? 1 : -1, sc = s.R.sc, mx = q.from.x + (s.sx || 0) + f * 26 * sc, my = q.from.y + (s.sy || 0) - UNIT_H * .5 * sc, pal = dark ? VOIDP : VIOL, hx = tg.x + (Math.random() - .5) * 60, hy = tg.y + (Math.random() - .5) * 50;
    spawn(PF.muz, { palette: pal, height: 26, seed: (Math.random() * 99) | 0 }, mx, my + 26 * 1.8, 1.8, f < 0, .6);
    spawn(PF.spark, { palette: pal, height: 20, aim: .1, seed: (Math.random() * 99) | 0 }, hx, hy + 20 * 2.6, 2.6, f < 0); spawn(PF.crit, { palette: pal, height: 26, aim: .12, seed: (Math.random() * 99) | 0 }, hx, hy + 26 * 1.3, 1.3, f < 0, .35); }
  function hsFinal(o, dark) { if (!PF) return; const tg = tgt(), f = tg.x >= o.x ? 1 : -1, pal = dark ? VOIDP : VIOL;
    spawn(PF.muz, { palette: pal, height: 26, seed: 7 }, o.x, o.y + 26 * 2.4, 2.4, f < 0, .8);
    spawn(PF.crit, { palette: pal, height: 26, aim: .12, seed: dark ? 11 : 3 }, tg.x, tg.y + 26 * 3, 3, f < 0); }
  function chargeFx(x, y) { if (!PF) return null; return spawn(PF.chg, { palette: VIOL, seed: 5 }, x, y + 80 * .8, 1.6, false, CHARGE + .05); }
  // 월보 '딜량 2배찬스!' 띠(maryong/fever.js) 그대로, 글자만 '안개꽃'. 띠 위에 6글자 레인저(암속성) 그림이 왼쪽에서 들어옴
  let FEV = null;
  (async () => { try { let src = await (await fetch('maryong/fever.js?rult')).text();
    src = src.replace("const T='딜량 2배찬스!'", "const T='안개꽃'").replace('window.WDFever=', 'window.__WDFeverRanger=').replace('draw(g,k,t,p);raf=', 'draw(g,k,t,p);if(opt.extra){g.save();opt.extra(g,t);g.restore();}raf=').replace('const t=(n-t0)/1000;', 'const t=(n-t0)/1000*(opt.speed||1);');   /* 12/11 사용자 지시: 안개꽃 띠도 배속 따라감 */
    (0, eval)(src); FEV = window.__WDFeverRanger; } catch (e) { console.warn('ranger band', e); } })();
  function band(T) { if (!FEV) return; let A = null; try { A = unitSrc({ ...T, el: 9, _skillPose: null, _skillFrame: null, __spr: null }); } catch (e) {}
    FEV.play(0, { sound: false, speed: (typeof G !== 'undefined' && G && !G.wb) ? Math.max(1, +G.speed || 1) : 1, color: '#4fc3ff', y: .43, extra: (g, t) => { if (!A || !A.img) return; const open = cl((t - .14) / .18), fade = 1 - cl((t - 1.85) / .2); if (open <= 0) return;
      const h = 120, w = h * A.sw / A.sh, sl = 1 - Math.pow(1 - cl((t - .12) / .3), 3), cx = -w / 2 + (70 + w / 2) * sl, foot = 80 + 39;
      g.globalAlpha = fade; g.beginPath(); g.rect(-20, 0, 400, foot); g.clip(); g.drawImage(A.img, A.sx || 0, A.sy || 0, A.sw, A.sh, cx - w / 2, foot - h, w, h); } }); }
  // 총 데미지 = 보스 최대 체력 → 한 번에 처치 (실제 피해: damage(), 숫자도 게임 숫자)
  function dmgPlan(m) { const HP = Math.max(1, m ? m.maxHp || m.hp || 1 : 1), wts = []; for (let k = 0; k < 24; k++) wts.push(1 + .05 * Math.min(20, k + 1)); const sw = wts.reduce((a, b) => a + b, 0), burst = wts.map(w => HP * .4 * w / sw); return { burst, f1: HP * .4, f2: HP * .2, HP }; }
  const AOE = 260;   /* 12/10 사용자 지시: 안개꽃은 주변 적도 같이 맞음 (보스 중심 반경 260, 같은 피해) */
  function splash(v, big, dark) { const cx = s.bx, cy = s.by; if (cx == null) return; const col = dark ? '#c9a2ff' : big ? '#e8d6ff' : '#ffffff';
    for (const o of G.mobs.slice()) { if (o === s.m || o.dead || o.hp <= 0) continue; const dx = o.x - cx, dy = o.y - cy; if (dx * dx + dy * dy > AOE * AOE) continue; try { damage(o, v, col, big, big, s.T, v, 'physical'); } catch (e) {} } }
  function num(v, big, dark, last) { try { boss(); splash(v, big, dark); } catch (e) {} const m = s.m; if (!m || m.dead || !G.mobs.includes(m)) return; try { damage(m, v, dark ? '#c9a2ff' : big ? '#e8d6ff' : '#ffffff', true, big, s.T, v, 'physical'); } catch (e) {}
    if (last && !m.dead) { m.ultHold = 0; try { m.hp = 0; killMob(m, null, s.T); } catch (e) {} } }
  /* 12/10 사용자 지시: 안개꽃 도중엔 대상이 체력 0으로 남아 있다가 막타 때 죽음 (다른 유닛이 먼저 잡아도 안 죽음) */
  if (typeof killMob === 'function') { const _km = killMob; killMob = function (m, ...r) { if (m && m.ultHold && s && s.m === m) { m.hp = 1e-6; return; } return _km.call(this, m, ...r); }; }
  let raf = 0, last = 0;
  /* 12/10 perf: 궁극기가 없을 땐 루프를 세움 (cast 에서 다시 켬). 예전엔 로비에서도 매 프레임 돌았음 */
  function tick(now) { if (!s) { raf = 0; if (ov.isConnected) ov.remove(); return; } raf = requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000 || 0); last = now;
    const gs = (typeof G !== 'undefined' && G && !G.wb) ? Math.max(1, +G.speed || 1) : 1; s.t += dt * (window.__rultSpeed || 1) * gs; const t = s.t;   /* 12/10: 궁극기(안개꽃) 진행 = 게임 시간 (16배속에서 실제 시간으로 돌아 마지막 한 방 전에 제한시간 끝나던 것) */
    const p = pos(t); if (p.dash && (!s.lastTrail || t - s.lastTrail > .03)) { s.lastTrail = t; s.trail.push({ x: p.x, y: p.y, t, a: .55 }); } s.trail = s.trail.filter(g => t - g.t < .22);
        for (const q of s.P.seq) if (!q.done && t >= q.a) { q.done = 1; if (q.k === 'shot') shot(.9); else sfx('refMarkSlash', .7); }
    for (const q of s.P.seq) if (q.k === 'shot') { if (!q.n1 && t >= q.a) { q.n1 = 1; num(s.D.burst[s.bi++] || 0, 0, 0); } if (!q.n2 && t >= q.a + ECHO) { q.n2 = 1; num(s.D.burst[s.bi++] || 0, 0, 1); } }
    for (const q of s.P.seq) if (!q.dk && t >= q.a + ECHO) { q.dk = 1; if (q.k === 'shot') shot(.7); else sfx('refMarkSlash', .45); }   /* 그림자 0.3초 뒤 같은 소리 (조금 작게) */
    if (!s.eFire && t >= s.P.FIRE + ECHO) { s.eFire = 1; sfx('refHeadshotShot', .7); }
    for (const q of s.P.seq) if (q.k === 'shot') { if (!q.h1 && t >= q.a) { q.h1 = 1; hsShot(q, false); } if (!q.h2 && t >= q.a + ECHO) { q.h2 = 1; hsShot(q, true); } }
    if (s.R && !s.hf1 && t >= s.P.FIRE) { s.hf1 = 1; const R = s.R; s.f = { x: R.X + R.face * 30 * R.sc, y: R.Y - UNIT_H * .5 * R.sc }; hsFinal(s.f, false); }
    if (s.f && !s.hf2 && t >= s.P.FIRE + ECHO) { s.hf2 = 1; hsFinal(s.f, true); }
    if (!s.chgDone && t >= s.P.CHG) { s.chgDone = 1; sfx('sniperCharge', .8); if (s.R) chargeFx(s.P.home.x + (s.sx || 0) + s.R.face * 26 * s.R.sc, s.P.home.y + (s.sy || 0) - UNIT_H * .5 * s.R.sc); }
    if (!s.fireDone && t >= s.P.FIRE) { s.fireDone = 1; sfx('refHeadshotShot', 1); }
    if (!s.hitDone && t >= s.P.FIRE + BULLET * .3) { s.hitDone = 1; sfx('refHeadshotHit', 1); num(s.D.f1, 1, 0); }
    if (!s.echoDone && t >= s.P.FIRE + BULLET * .3 + ECHO) { s.echoDone = 1; sfx('refHeadshotHit', .6); num(s.D.f2, 1, 1, 1); }
    fitOv(); stepFx(dt * (window.__rultSpeed || 1) * gs); paintFx();
    if (t >= s.P.END || !G || G.over) { if (s.m) s.m.ultHold = 0; s = null; } }
  last = performance.now(); raf = requestAnimationFrame(tick);
  window.WDRangerUlt = { busy: T => !!s && s.T === T,   /* 12/10: 안개꽃 중엔 레인저만 멈춤 (예전엔 아래 줄이 위를 덮어써서 모든 유닛이 공격 멈춤) */
    cast(T, m) { if (s || typeof G === 'undefined' || !G || G.over || !T || !G.towers.includes(T) || !m || m.dead) return false;
      try { window.WDSkillVFX?.loadMotion?.(T); } catch (e) {}
      T.pend = null; try { if (G.dk2) G.dk2 = G.dk2.filter(q => q.T !== T); if (G.fx) G.fx = G.fx.filter(f => !(f.k === 'shadow' && f.T === T)); } catch (e) {}   /* 12/10: 안개꽃 시작 때 남은 평타·그림자 복제 취소 */
      m.ultHold = 1; s = { T, m, t: 0, trail: [], bi: 0 }; boss(); s.P = plan(T); s.D = dmgPlan(m); band(T); if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } return true; },
  };
})();
