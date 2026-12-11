/* 12/10 하드 50웨이브 보스 = 제물보스 '심연의 발록' (이름은 combat/altar/config.js) (window.WDAltarBoss.start(boss))
   WARNING 배너 → 화면 어두워짐 → 가운데 길 웅덩이 촉수 → 보스 등장 + 월보 2페이즈 곡 → 땅 찍기(반지름 2.6칸, 유닛 10초 기절, 12/10 사용자 지시로 15→10) → 2열까지 걸어가 고정.
   이후 9초마다 스킬: 메테오(진영마다 2×2 칸 기절) / 땅 찍기 / 에너지파(진영마다 한 줄). 실제 보스 몹은 안 그리고 이 그림 자리에 고정, 죽으면 끝.
   그림은 임시(골렘). 이펙트 = combat/pfx (Sprite Fusion 픽셀 이펙트, MIT) */
(async () => {
  if (window.WDAltarBoss) return;
  const B = new URL('combat/pfx/', document.baseURI).href;
  const core = await import(B + 'core/index.js' + '?v=20261210a'), tent = await import(B + 'fx/shadow/shadow-tendrils.js' + '?v=20261210a'), slamM = await import(B + 'fx/impacts/altar-slam.js' + '?v=20261210a'), meteorM = await import(B + 'fx/fire/altar-meteor-a.js' + '?v=20261210a'), chainM = await import(B + 'fx/lightning/altar-chain.js' + '?v=20261210a');
  const { createFrame, clearFrame, createFx, composite, PAL } = core;
  document.getElementById('alt-ig2')?.remove();
  const gc = document.getElementById('c'), DPR = 2; let R = gc.getBoundingClientRect(), S = R.width / 720;
  const cv = document.createElement('canvas'); cv.id = 'alt-ig2';
  const fit = () => { R = gc.getBoundingClientRect(); S = R.width / 720; cv.width = R.width * DPR; cv.height = R.height * DPR; Object.assign(cv.style, { position: 'fixed', left: R.left + 'px', top: R.top + 'px', width: R.width + 'px', height: R.height + 'px', pointerEvents: 'none', zIndex: '' }); };
  fit(); gc.after(cv); const x = cv.getContext('2d');
  // 보스 그림: 평소 / 스킬 때 어둡게 / 등장 번쩍(흰색)
  const im = new Image(); im.src = (window.WD_ALTAR_BOSS||{}).boss || 'combat/altar/altar-boss.png';   /* 12/10 그림 = combat/altar/config.js (이미 붉게 칠한 임시 PNG) */ await im.decode().catch(() => {});
  const mk = f => { const q = document.createElement('canvas'); q.width = im.width; q.height = im.height; const g = q.getContext('2d'); g.filter = f; g.drawImage(im, 0, 0); return q; };
  const BN = mk('none'), BD = mk('brightness(.35)'), BW = mk('brightness(0) invert(1)');
  const cl = v => Math.max(0, Math.min(1, v)), eo = v => 1 - Math.pow(1 - cl(v), 3), back = v => { v = cl(v); const s = 1.8; return 1 + (s + 1) * Math.pow(v - 1, 3) + s * Math.pow(v - 1, 2); };
  const CELL = PLOTS.me.w / COLS, RR = 2.6 * CELL, PX = 2;
  const C1 = 1.65, C2 = 1.5, C3 = 1.5;   /* 12/10 사용자 지시: 차징 느리게 (땅찍기 1.1→1.65초, 메테오·에너지파 1→1.5초) */
  const WARN = 1.5, TENT = WARN + .1, POP = TENT + 1.1, CH0 = POP + .45, SLAM = POP + 1.55, WALK = SLAM + 1.0;
  // Approved pose art: preload/copy once, no per-frame filtering or decoding.
  const skillArt = [];
  await Promise.all([1,3,4].map(async n => { const a = new Image(); a.src = (window.WD_ALTAR_BOSS||{}).skill || ('combat/altar/balrog-v1/skill-' + n + '.png'); try { await a.decode(); const copy = filter => { const c = document.createElement('canvas'); c.width = a.width; c.height = a.height; const g = c.getContext('2d'); g.filter = filter; g.drawImage(a,0,0); return c; }; skillArt[n] = { normal:copy('none'), dark:copy('brightness(.35)'), white:copy('brightness(0) invert(1)') }; } catch(e) {} }));
  function poseArt(t) {
    if (!run) return null;
    if (t >= run.K1 - (run.c1 || C1) && t < run.K1) return skillArt[3];
    if (t >= run.S2 && t < run.S2 + C2) return skillArt[1];
    if (run.S3 != null && t >= run.S3 && t < run.S3 + C3) return skillArt[4];
    return null;
  }

  const pk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return { c, g: c.getContext('2d'), fr: createFrame(w, h), img: new ImageData(w, h) }; };
  const TF = pk(150, 150), SF = pk(300, 260), CF = { top: pk(272, 232), bot: pk(272, 232) };
  const VIO = ['#111114','#26262c','#3e3e46','#62626c','#8e8e98','#bcbcc4','#e2e2e6','#ffffff'], SPK = ['#ffffff','#e8e8ec','#b8b8c0','#7a7a84'], MS = 2.4, MHIT = .62;
  const GREY = ['#2a2a2e','#3e3e44','#56565e','#74747c','#94949c','#b4b4bc','#d0d0d6','#ececf0','#ffffff'];
  try { SFX.preloadSample('maryongRoarBig'); SFX.preloadSample('maryongRoarWeak'); } catch (e) {}
  const roar = (k, g) => { try { SFX.sample(k, g * .55); } catch (e) {} };   /* 12/10 포효도 줄임 */
  // 평소 숨소리: 낮게 깔린 거친 들숨·날숨 (노이즈 + 낮은 그르릉), 효과음 설정 따라감
  let BAC = null, nextBreath = 0;
  let BBUF = null; const breathBuf = ac => { if (BBUF && BBUF.sampleRate === ac.sampleRate) return BBUF; const len = 3.2, buf = ac.createBuffer(1, ac.sampleRate * len, ac.sampleRate), d = buf.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = (b + .02 * (Math.random() * 2 - 1)) / 1.02; d[i] = b * 3.5; } return (BBUF = buf); };
  function breath() {
    try { if (!SET.sfxOn) return; BAC = BAC || new (window.AudioContext || window.webkitAudioContext)(); if (BAC.state !== 'running') BAC.resume();
      const ac = BAC, t0 = ac.currentTime + .02, V = .05 * (SET.sfxVol ?? .75);
      const buf = breathBuf(ac); /* 최적화: 숨소리 노이즈(15만 샘플)를 매번 새로 만들던 것 → 한 번만 만들어 재사용 (소리 같음) */
      const part = (at, dur, f0, f1, peak) => { const n = ac.createBufferSource(); n.buffer = buf; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(f0, at); bp.frequency.linearRampToValueAtTime(f1, at + dur);
        const g = ac.createGain(); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak * V, at + dur * .45); g.gain.linearRampToValueAtTime(0, at + dur); n.connect(bp); bp.connect(g); g.connect(ac.destination); n.start(at); n.stop(at + dur + .05);
        const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, at); const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 160; const og = ac.createGain(); og.gain.setValueAtTime(0, at); og.gain.linearRampToValueAtTime(peak * V * .35, at + dur * .5); og.gain.linearRampToValueAtTime(0, at + dur);
        const lf = ac.createOscillator(), lg = ac.createGain(); lf.frequency.value = 22; lg.gain.value = 10; lf.connect(lg); lg.connect(o.frequency); o.connect(lp); lp.connect(og); og.connect(ac.destination); o.start(at); lf.start(at); o.stop(at + dur + .05); lf.stop(at + dur + .05); };
      part(t0, 1.1, 380, 620, .9); part(t0 + 1.25, 1.5, 520, 300, 1.1);
    } catch (e) {} }
  const SMP = ['minerGroundImpact', 'maryongBreak', 'minerEruptionImpact', 'adiosBoom', 'maryongLightning', 'sniperCharge'];
  try { for (const k of SMP) SFX.preloadSample(k); } catch (e) {}
  const smp = (k, g) => { try { SFX.sample(k, (g || 1) * .3); } catch (e) {} };   /* 12/10 메테오·땅찍기 터지는 소리 줄임 (.45 → .3) */
  const sfx = (k, v) => { try { SFX.play(k, (v || 1) * 1.0); } catch (e) {} };   /* 12/10 사용자 지시: 너무 커서 ×2.5 → ×1.0 */
  let run = null;
  // 최적화: 스킬 효과를 처음 쓸 때 한 번 멈칫하던 것(첫 생성·첫 그리기 준비) → 불러올 때 쉬는 틈에 미리 한 번씩 돌려 둠. 화면엔 안 그림
  (() => { const jobs = [[slamM, { palette: VIO, x: 150, y: 220, reach: 118 }, 300, 260], [meteorM, { palette: GREY, x: 150, y: 208, seed: 9 }, 272, 232], [chainM, { palette: VIO, x: 8, y: 32, seed: 3 }, 160, 64], [tent, { palette: VIO, x: 75, y: 118, seed: 5 }, 150, 140]];
    const idle = f => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 600 }) : setTimeout(f, 120));
    const step = i => { if (i >= jobs.length) return; try { const [m, o, w, h] = jobs[i], fr = createFrame(w, h), img = new Uint8ClampedArray(w * h * 4), fx = createFx(m, o); for (let k = 0; k < 90 && !fx.done(); k++) { fx.update(1 / 30); if (k % 6 === 0) { clearFrame(fr); fx.draw(fr, 'back'); fx.draw(fr, 'front'); composite(fr, img, null); } } } catch (e) {} idle(() => step(i + 1)); };
    idle(() => { try { BAC = BAC || new (window.AudioContext || window.webkitAudioContext)(); breathBuf(BAC); } catch (e) {} step(0); }); })();
  function pixel(P, fx, ox, oy, layer) { if (!fx || fx.gone || !fx.meta) return; const _p0 = performance.now(); try { pixel0(P, fx, ox, oy, layer); } finally { const d = performance.now() - _p0; if (d > 3) (window.__altPix || (window.__altPix = [])).push([layer, +d.toFixed(1)]); } }
  function pixel0(P, fx, ox, oy, layer) { clearFrame(P.fr); fx.draw(P.fr, layer); composite(P.fr, P.img.data, null); P.g.putImageData(P.img, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(P.c, ox, oy, P.c.width * PX, P.c.height * PX); }
  // 12/10 v3: 게임 보스 웨이브 배너와 같은 방식(가는 선 → 검은 띠 → 빨간 글자 + 이름) + 보스 그림이 띠 위로 튀어 오름(drawBossBannerArt 와 같은 움직임) + 등장 포효
  function banner(t) {
    if (t < 0 || t > 1.6) return; if (run && !run.bnRoar && t > .1) { run.bnRoar = 1; roar('maryongRoarBig', .55); }
    const cy = 480 + (typeof EXT1 !== 'undefined' ? EXT1 : 0), out = v => 1 - (1 - cl(v)) ** 3, end = 1 - out((t - 1.28) / .22), open = out((t - .08) / .1), half = 52 * open * end;
    x.save(); if (t < .2 && half < 2) { x.globalAlpha = 1 - cl((t - .08) / .12); x.fillStyle = '#fff4ee'; x.fillRect(360 - out(t / .08) * 360, cy - 1.5, out(t / .08) * 720, 3); }
    if (half > .5) { x.globalAlpha = 1; x.fillStyle = 'rgba(8,6,12,.86)'; x.fillRect(0, cy - half, 720, half * 2);
      const a = out((t - .11) / .12) * end; x.globalAlpha = a; x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = "400 30px GWTT, sans-serif"; x.lineWidth = 6; x.strokeStyle = '#111'; x.fillStyle = '#f24b40'; x.strokeText('WARNING', 360, cy - 24); x.fillText('WARNING', 360, cy - 24);
      const chars = [...((window.WD_ALTAR_BOSS || {}).name || '심연의 발록')], gap = 44 - 13 * out((t - .11) / .2), sx = 360 - (chars.length - 1) * gap / 2; x.font = "400 36px GWTT, sans-serif"; x.fillStyle = '#fff9f3';
      chars.forEach((ch, i) => { x.lineWidth = 8; x.strokeText(ch, sx + i * gap, cy + 15); x.fillText(ch, sx + i * gap, cy + 15); }); }
    // 보스 그림: 보스 웨이브 배너와 같은 크기·튀어 오름
    if (half > .5 && BN) { const sm = v => { v = cl(v); return v * v * (3 - 2 * v); }, rel = .2, hit = .33; let sy;
      if (t < rel) sy = 1 + .24 * sm((t - .02) / .18); else if (t < hit) sy = 1.24 - .34 * sm((t - rel) / (hit - rel)); else { const u = Math.min(1, (t - hit) / .48), w = Math.PI * 3.6; sy = u >= 1 ? 1 : 1 - .10 * Math.exp(-4.5 * u) * (Math.cos(w * u) + 4.5 / w * Math.sin(w * u)); }
      const h = 132, w = Math.min(192, h * BN.width / BN.height), fy = cy - 52 + h * (sy - 1) / 2;   /* 발 = 검은 띠 윗선 (보스 웨이브 배너 spriteDraw 와 같은 위치) */ x.globalAlpha = end * Math.min(1, t / .08); x.drawImage(BN, 360 - w / 2, fy - h * sy, w, h * sy); }
    x.restore(); }
  function dark(t) { const a = t < WARN + 1.6 ? .55 * eo(t / 1.2) : t < SLAM + 1 ? .55 : .55 * cl(1 - (t - SLAM - 1) / .8); if (a <= 0) return; const g = x.createRadialGradient(run.p.x, run.p.y - 60, 80, run.p.x, run.p.y - 60, 900); g.addColorStop(0, `rgba(8,8,10,${a * .3})`); g.addColorStop(1, `rgba(8,8,10,${a})`); x.fillStyle = g; x.fillRect(0, 0, 720, 1661); }
  function bossDraw(t, bx, by) { if (t < POP) return; const tt = t - POP, s = back(tt / .35), st = t - run.K1, ch = t > (run.K1 - (run.c1 || C1)) && t < run.K1 ? cl((t - (run.K1 - (run.c1 || C1))) / (run.K1 - (run.K1 - (run.c1 || C1)))) : 0;
    let sy = 1, sx = 1, lift = 0, jit = 0; if (ch > 0) { sy = 1 - .12 * ch; sx = 1 + .08 * ch; jit = Math.sin(t * 70) * 3 * ch; }
    if (t > run.K1 - .18 && t < run.K1) { const k = (t - (run.K1 - .18)) / .18; lift = 70 * Math.sin(k * Math.PI / 2); sy = 1.12; sx = .93; }
    if (st >= 0 && st < .12) { sy = .8; sx = 1.16; } else if (st >= .12 && st < .4) { const k = (st - .12) / .28; sy = .8 + .2 * k; sx = 1.16 - .16 * k; }
    { const s2 = Math.max(t - run.S2 > 0 && t - run.S2 < C2 + 2 ? t - run.S2 : -1, run.S3 != null && t - run.S3 > 0 ? t - run.S3 : -1); if (s2 > 0) { if (s2 < C2) { jit = Math.sin(t * 70) * 3 * cl(s2); const q = eo(s2 / (C2 - .1)); sy *= 1 - .16 * q; sx *= 1 + .1 * q; } else if (s2 < C2 + .7) { const u = (s2 - C2) / .7, w = Math.exp(-5 * u) * Math.cos(u * 18); sy *= 1 + .22 * w; sx *= 1 - .12 * w; lift += 14 * Math.max(0, w); } } }
    if (tt > .5) { const id = Math.sin(t * 2.4); sy *= 1 + .025 * id; sx *= 1 - .015 * id; const bb = t - (run.br ?? -99); if (bb >= 0 && bb < 2.8) { const v = bb < 1.1 ? Math.sin(bb / 1.1 * Math.PI / 2) : Math.cos((bb - 1.1) / 1.7 * Math.PI / 2); sy *= 1 + .07 * v; sx *= 1 + .035 * v; lift += 4 * v; } }
    const art = poseArt(t), normal = art ? art.normal : BN, darkArt = art ? art.dark : BD, whiteArt = art ? art.white : BW; const h = 170 * s * sy, w = 170 * s * sx * normal.width / normal.height, X = bx - w / 2 + jit, Y = by - h + 6 - lift;
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.ellipse(bx, by, 60 * s, 16 * s, 0, 0, 7); x.fill(); x.drawImage(normal, X, Y, w, h);
    let dk = t < (run.K1 - (run.c1 || C1)) ? 0 : t < (run.K1 - (run.c1 || C1)) + .2 ? (t - (run.K1 - (run.c1 || C1))) / .2 : st < .6 ? 1 : cl(1 - (st - .6) / .3); const s2 = Math.max(t - run.S2 > 0 && t - run.S2 < C2 + 2 ? t - run.S2 : -1, run.S3 != null && t - run.S3 > 0 ? t - run.S3 : -1); if (s2 > 0) { const v = s2 < .2 ? s2 / .2 : s2 < C2 + .6 ? 1 : cl(1 - (s2 - C2 - .6) / .4); dk = Math.max(dk, v);} if (dk > 0) { x.save(); x.globalAlpha = dk; x.drawImage(darkArt, X, Y, w, h); x.restore(); }
    if (tt < .22) { x.save(); x.globalAlpha = 1 - tt / .22; x.drawImage(whiteArt, X, Y, w, h); x.restore(); }
    if (dk > 0) { x.save(); x.globalCompositeOperation = 'lighter'; for (const sg of [-1, 1]) { const E = (art ? (window.WD_ALTAR_BOSS || {}).skillEye : (window.WD_ALTAR_BOSS || {}).eye), ex = E ? X + w * E[sg < 0 ? 0 : 2] : bx + jit + sg * w * .11, ey = E ? Y + h * E[sg < 0 ? 1 : 3] : Y + h * .34, g = x.createRadialGradient(ex, ey, 0, ex, ey, E ? 14 : 22);   /* 12/11 사용자 지시: 눈 붉게 하는 위치 = 새 그림 눈 위치 */ g.addColorStop(0, `rgba(255,240,220,${dk})`); g.addColorStop(.3, `rgba(255,40,30,${dk})`); g.addColorStop(1, 'rgba(255,0,0,0)'); x.fillStyle = g; x.beginPath(); x.arc(ex, ey, E ? 14 : 22, 0, 7); x.fill(); } x.restore(); } }
  function rangeFlash(t) { const st = t - run.K1; if (st < 0 || st >= .55) return; const sc = .55 + .45 * back(st / .16), al = st < .3 ? 1 : 1 - (st - .3) / .25; pixCircle(run.sp.x, run.sp.y, RR * sc, 1, al, .4 * cl(1 - st / .2)); }
  const PLOT = { top: PLOTS.partner, bot: PLOTS.me }, SIDE = { top: 'partner', bot: 'me' };
  const rowY = (k, r) => PLOT[k].y + (r + .5) * PLOT[k].h / ROWS;
  const blkC = k => { const P = PLOT[k], b = run.blk[k], cw = P.w / COLS, ch = P.h / ROWS; return { x: P.x + (b.c + 1) * cw, y: P.y + (b.r + 1) * ch, cw, ch }; };
  const MR = .97 * CELL;
  // 매끈한 원: 두꺼운 검은 테두리 없이 얇은 밝은 선 + 부드럽게 차오르는 안쪽
  function pixCircle(cx, cy, r, prog, alpha, flash) {
    x.save(); x.globalAlpha = alpha; x.translate(cx, cy);
    x.fillStyle = 'rgba(25,25,32,.22)'; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill();
    const rf = Math.max(.1, r * prog), g = x.createRadialGradient(0, 0, rf * .2, 0, 0, rf); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.8, 'rgba(240,240,246,.22)'); g.addColorStop(1, 'rgba(255,255,255,.5)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, rf, 0, 7); x.fill();
    x.lineWidth = 2; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.arc(0, 0, rf, 0, 7); x.stroke();
    x.lineWidth = 3; x.strokeStyle = 'rgba(245,245,250,.95)'; x.shadowColor = 'rgba(255,255,255,.6)'; x.shadowBlur = 8; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.shadowBlur = 0;
    if (flash > 0) { x.fillStyle = `rgba(255,255,255,${flash})`; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); }
    x.restore(); }
  // 스킬3 에너지파: 진영마다 랜덤 한 줄, 기 모은 뒤 연쇄 번개가 5칸 꿰뚫음
  const CF3 = { top: pk(160, 64), bot: pk(160, 64) }, CS3 = CELL / 26, SPK3 = ['#ffffff','#e8e8ec','#b8b8c0','#7a7a84'];
  function s3warn(t) { const a = t - run.S3; if (!(a >= 0 && a < C3 + .25)) return; for (const k of ['top', 'bot']) { const P = PLOT[k], h = P.h / ROWS, y = P.y + run.r3[k] * h, al = a < C3 ? (.12 + .12 * Math.abs(Math.sin(a * 7))) * cl(a / .3) : cl(1 - (a - C3) / .25) * .24; x.fillStyle = `rgba(235,235,242,${al})`; x.fillRect(P.x, y, P.w, h); x.fillStyle = `rgba(255,255,255,${Math.min(1, al * 3)})`; x.fillRect(P.x, y, P.w * eo(cl(a / 1)), 3); x.fillRect(P.x, y + h - 3, P.w * eo(cl(a / 1)), 3); } }
  function s3draw(k) { const c = run.c3 && run.c3[k]; if (!c || c.gone || !c.meta) return; const P = PLOT[k], F = CF3[k], y = P.y + (run.r3[k] + .5) * P.h / ROWS; clearFrame(F.fr); c.draw(F.fr, 'back'); c.draw(F.fr, 'front'); composite(F.fr, F.img.data, null); F.g.putImageData(F.img, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(F.c, P.x - 8 * CS3, y - 32 * CS3, 160 * CS3, 64 * CS3); }
  function zapFlash(t) { if (run.zap == null) return; const a = t - run.zap; if (a < 0 || a > .22) return; for (const k of ['top', 'bot']) { const P = PLOT[k], h = P.h / ROWS, y = P.y + run.r3[k] * h, al = a < .04 ? 1 : 1 - (a - .04) / .18; x.save(); x.globalAlpha = al * .45; x.fillStyle = '#ffffff'; x.fillRect(P.x, y, P.w, h); x.globalAlpha = al; x.fillRect(P.x, y + h / 2 - 3, P.w, 6); x.restore(); } }
  function warnRow(t) { const s2 = t - run.S2, end = C2 + MHIT; if (s2 < 0 || s2 > end + .25) return; for (const k of ['top', 'bot']) { const o = blkC(k), fo = s2 < end ? cl(s2 / .2) : cl(1 - (s2 - end) / .25), u = cl(s2 / end); /* 12/10 사용자 지시: 차징원 주변 네모 칸 표시 삭제 (원만) */ pixCircle(o.x, o.y, MR * (s2 < .3 ? .5 + .5 * back(s2 / .3) : 1 + (u > .85 ? .04 * Math.sin((u - .85) * 60) : 0)), eo(u), fo, u > .85 ? (u - .85) / .15 * .45 : 0); } }
  function meteorDeco(t) { if (!run.cf || !run.cf.top || !run.cf.top.t && run.cf.top.t !== 0) return; const a = t - run.S2 - 1; if (a < 0 || a > MHIT + .7) return;
    for (const k of ['top', 'bot']) { const o = blkC(k);
      if (a < MHIT) { const u = a / MHIT, rr = MR * (.25 + .6 * u * u); x.save(); x.fillStyle = `rgba(10,10,14,${.15 + .35 * u})`; x.beginPath(); x.ellipse(o.x, o.y + 6, rr, rr * .45, 0, 0, 7); x.fill(); x.restore(); }
      else { const b = (a - MHIT) / .5; if (b < 1) for (const [d, w] of [[0, 1], [.08, .6]]) { const q = cl((b - d) / (1 - d)); if (q <= 0) continue; x.save(); x.globalAlpha = (1 - q) * w; x.strokeStyle = '#f4f4f8'; x.lineWidth = 10 * (1 - q) + 2; x.beginPath(); x.ellipse(o.x, o.y + 6, MR * 1.5 * eo(q), MR * 1.5 * eo(q) * .5, 0, 0, 7); x.stroke(); x.restore(); } } } }
  function chainDraw(k) { const c = run.cf && run.cf[k]; if (!c || c.gone || !c.meta) return; const F = CF[k], o = blkC(k); clearFrame(F.fr); c.draw(F.fr, 'back'); c.draw(F.fr, 'front'); composite(F.fr, F.img.data, null); F.g.putImageData(F.img, 0, 0); x.imageSmoothingEnabled = false; x.drawImage(F.c, o.x - 150 * MS, o.y - 208 * MS, 272 * MS, 232 * MS); }
  function stunBlk(k) { const o = blkC(k); run.hitN = run.hitN || []; for (const T of G.towers) { if (T.walk || T.stored || T.side !== SIDE[k]) continue; const b = run.blk[k]; if (T.r >= b.r && T.r <= b.r + 1 && T.c >= b.c && T.c <= b.c + 1 && !shielded(T)) { T.altStun = 10; T.wbStun = 10; T.squash = 0.5; run.hitN.push(T.side + T.r + T.c); } } run.kick = .25; window.__altHit = run.hitN; }
  function stunStars(now) { for (const T of G.towers) { if (!(T.altStun > 0)) continue; for (let i = 0; i < 3; i++) { const a = now * 5 + i * 2.09; x.fillStyle = '#ffd23f'; x.font = '22px sans-serif'; x.textAlign = 'center'; x.fillText('★', T.x + Math.cos(a) * 22, T.y - 90 + Math.sin(a) * 6); } } }
  let last = performance.now(), acc = 0;
  function frame(ms) { try { const _t0 = performance.now(); frame0(ms); const _d = performance.now() - _t0; const L = window.__altCost || (window.__altCost = []); if (_d > (window.__altTh ?? 4)) L.push([+(run && run.t || 0).toFixed(2), +_d.toFixed(1)]); if (L.length > 200) L.shift(); } catch (e) { window.__altErr = String(e.stack || e); }
    /* 12/10 perf: 제물보스가 없을 땐(run 없음) 매 프레임 돌지 않음. __altarGo 가 바로 깨우고, 0.25초마다 한 번 더 확인. 다시 돌 때 첫 프레임 dt 는 0 (예전의 '쉬는 프레임'과 같음) */
    if (run || cv._dirty) requestAnimationFrame(frame); else { altIdle = 1; altIdleT = setTimeout(altPoll, 250); } }
  function altPoll() { if (!altIdle) return; if (run || cv._dirty) altWake(); else altIdleT = setTimeout(altPoll, 250); }   /* rAF 없이 타이머로만 확인 (rAF 를 걸면 그때마다 브라우저가 프레임을 만듦) */
  let altIdle = 0, altIdleT = 0;
  function altWake() { if (!altIdle) return; altIdle = 0; clearTimeout(altIdleT); requestAnimationFrame(t => { last = t; frame(t); }); }
  function frame0(ms) {
    const dt = Math.max(0, Math.min(.5, (ms - last) / 1000)); last = ms; if (!document.getElementById('alt-ig2')) return;
    if (!run) { if (cv._dirty) { cv._dirty = 0; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); gc.style.transform = ''; } return; } cv._dirty = 1;
    const _m = [performance.now()]; const mk = () => _m.push(performance.now());
    if (Math.abs(gc.getBoundingClientRect().left - R.left) > .5) fit(); mk();
    // 기절 시간 줄이기 (월보 밖이라 게임이 안 줄여 줌)
    if (typeof G !== 'undefined' && G && !G.wb) { const gd = dt * Math.max(0, +G.speed || 1);   /* 12/10 사용자 지시: 발록 기절도 게임 시간 기준 (배속 따라 빨리 풀림) */ for (const T of G.towers) if (T.altStun > 0) { T.altStun = Math.max(0, T.altStun - gd); T.wbStun = T.altStun; } }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); { const z = (typeof FZ === 'object' && FZ) ? FZ : { z: 1, tx: 0, ty: 0 }; x.setTransform(DPR * S * z.z, 0, 0, DPR * S * z.z, DPR * S * z.tx, DPR * S * z.ty); } /* 게임 필드 확대(FZ)와 같은 좌표 */
    if (run) {
      try { const X = window.__bgmX; if (X) { if (!window.__altSyn) window.__altSyn = { L: X.L.gain.value, B: X.B.gain.value, T: X.T.gain.value }; for (const q of ['L', 'B', 'T']) if (X[q] && X[q].gain.value > 0) { const tt = X[q].context.currentTime; X[q].gain.cancelScheduledValues(tt); X[q].gain.setValueAtTime(0, tt); } } } catch (e) {}
      acc += window.__altFreeze ? 0 : dt * ((typeof G !== 'undefined' && G && !G.wb) ? Math.max(0, +G.speed || 1) : 1); let n = 0;   /* 12/10: 제물보스 연출·스킬 시간도 게임 시간 (배속 따라감, 16배속에서 등장 연출이 실제 시간이라 제한시간을 다 먹던 것) */
      while (acc >= 1 / 60 && n < 40) { run.t += 1 / 60; acc -= 1 / 60; n++;
        if (!run.tf && run.t >= TENT) run.tf = createFx(tent, { palette: VIO, x: 75, y: 118, seed: 5 });
        if (run.tf) run.tf.update(1 / 60);
        if (run.t >= run.nextSk && run.nx === 3) { run.S3 = run.t; run.c3 = null; run.h3 = 0; run.r3 = { top: Math.floor(Math.random() * 3), bot: Math.floor(Math.random() * 3) }; roar('maryongRoarWeak', .9); sfx('zone', .6); run.nx = 1; run.nextSk = run.S3 + 9; }
        if (run.t >= run.nextSk) { const bxp = run.to.x; if (run.nx === 1) { run.K1 = run.t + C1; run.c1 = C1; run.sf = null; run.s4 = 0; run.sp = { x: bxp, y: run.to.y }; roar('maryongRoarWeak', .9); run.nx = 2; run.nextSk = run.K1 + 9; } else { run.S2 = run.t; run.cf = null; run.hit2 = 0; run.s5 = 0; run.blk = { top: { r: Math.floor(Math.random() * 2), c: Math.floor(Math.random() * 4) }, bot: { r: Math.floor(Math.random() * 2), c: Math.floor(Math.random() * 4) } }; run.nx = 3; run.nextSk = run.S2 + C2 + MHIT + 8; } }
        if (!run.sf && run.t >= run.K1) { const _c0 = performance.now(); run.sf = createFx(slamM, { palette: VIO, x: 150, y: 220, reach: 118 }); hitUnits(); window.__altC = +(performance.now() - _c0).toFixed(1); }
        if (run.sf) { const _u = performance.now(); run.sf.update(1 / 60); const d = performance.now() - _u; if (d > 2) (window.__altU || (window.__altU = [])).push(['sf', +d.toFixed(1)]); }
        if (run.t >= run.S2 + C2 && !run.cf) { sfx('wave', 1); smp('sniperCharge', .8); run.cf = { top: createFx(meteorM, { palette: GREY, rock: ['#141418','#2c2c32','#4a4a52','#6e6e76'], stone: '#56565e', seed: 9, x: 150, y: 208 }), bot: createFx(meteorM, { palette: GREY, rock: ['#141418','#2c2c32','#4a4a52','#6e6e76'], stone: '#56565e', seed: 12, x: 150, y: 208 }) }; }
        if (run.cf) { const hs = run.t - run.S2 - C2 - MHIT; if (!(hs > 0 && hs < .07)) { run.cf.top.update(1 / 60); run.cf.bot.update(1 / 60); } if (!run.hit2 && run.t >= run.S2 + C2 + MHIT) { run.hit2 = 1; stunBlk('top'); stunBlk('bot'); smp('minerEruptionImpact', 1.2); smp('adiosBoom', 1); sfx('thunder', 1); sfx('wbthud', 1); setTimeout(() => sfx('boom', 1), 60); run.kick = .35; } }
        if (!run.s1) { run.s1 = 1; sfx('horn', .6); }
        if (!run.s2 && run.t >= TENT) { run.s2 = 1; sfx('suck', .7); }
        if (!run.s3 && run.t >= POP) { run.s3 = 1; sfx('boom', .7); roar('maryongRoarBig', 1); }
        if (!run.s4 && run.t >= run.K1) { const _s = performance.now(); setTimeout(() => {}, 0); run.s4 = 1; smp('minerGroundImpact', 1.2); smp('maryongBreak', 1); sfx('wbthud', 1); sfx('thunder', .8); setTimeout(() => sfx('boom', 1), 60); (window.__altU || (window.__altU = [])).push(['s4', +(performance.now() - _s).toFixed(1)]); }
        if (!run.s5 && run.t >= run.S2) { run.s5 = 1; sfx('zone', .6); roar('maryongRoarWeak', .9); }
        
        if (run.t >= POP + 2.2 && run.t >= nextBreath) { const s2 = run.t - run.S2; if (!(s2 > -.2 && s2 < 2.5)) { breath(); run.br = run.t; } nextBreath = run.t + 9 + Math.random() * 4; }
        if (run.S3 != null) { const a = run.t - run.S3; if (a >= C3 && !run.c3) { run.c3 = { top: createFx(chainM, { palette: VIO, sparks: SPK3, x: 8, y: 32, seed: 3 }), bot: createFx(chainM, { palette: VIO, sparks: SPK3, x: 8, y: 32, seed: 8 }) }; smp('maryongLightning', 1.2); sfx('zap', 1.2); sfx('thunder', .9); setTimeout(() => sfx('pazi', 1.2), 40); setTimeout(() => sfx('crackle', 1), 90); run.kick = .3; run.zap = run.t + .075; }
          if (run.c3) { const hz = run.t - (run.zap ?? -9) - .14; if (!(hz > 0 && hz < .06)) { run.c3.top.update(1 / 60); run.c3.bot.update(1 / 60); } for (let col = 0; col < 5; col++) if (a >= C3 + .075 + [0, .06, .09, .105, .115][col] && !(run.h3 & (1 << col))) { run.h3 |= 1 << col; for (const k of ['top', 'bot']) { const T = G.grid[SIDE[k]]?.[run.r3[k]]?.[col]; if (T && !T.walk && !T.stored && !shielded(T)) { T.altStun = 10; T.wbStun = 10; T.squash = .55; run.kick = .1; } } } } }
        const fin = f => f && f.done && f.done();
        if (fin(run.tf)) run.tf = { update() {}, draw() {}, gone: 1 };
        if (fin(run.sf)) run.sf = { update() {}, draw() {}, gone: 1 };
        if (run.cf && fin(run.cf.top) && fin(run.cf.bot)) run.cf = { top: { update() {}, draw() {}, gone: 1 }, bot: { update() {}, draw() {}, gone: 1 } };
        if (run.c3 && fin(run.c3.top) && fin(run.c3.bot)) run.c3 = { top: { update() {}, draw() {}, gone: 1 }, bot: { update() {}, draw() {}, gone: 1 } };
        /* 12/10: 곡 강제 재시작 삭제 (브금 끄기를 무시하고 계속 다시 틀던 문제) */
        if (!run.bgm) { run.bgm = 1; try { if (typeof SET === 'undefined' || SET.bgmOn !== false) { WBBGM.stop(); setTimeout(() => WBBGM.play('rage'), 90); } } catch (e) {} }   /* 브금 설정 꺼져 있으면 안 틈 */
      } if (n === 40) acc = 0; mk();
      const t = run.t, st = t - run.K1; window.__altT = t; window.__altRun = run; let cx = 0, cy = 0, p = t - POP;
      if (p > 0 && p < .3) cx += Math.sin(p * 95) * 6 * (1 - p / .3);
      { const a2 = t - run.S2 - 1 - MHIT; if (a2 > 0 && a2 < .6) { const d = Math.pow(1 - a2 / .6, 2); cx += Math.sin(a2 * 83) * 16 * d; cy += Math.cos(a2 * 97) * 24 * d; } if (run.kick > 0) { cy += run.kick * 60 * (Math.random() - .5); cx += run.kick * 60 * (Math.random() - .5); run.kick = Math.max(0, run.kick - dt); } }
      if (st > 0 && st < .9) { const d = Math.pow(1 - st / .9, 2); cx += Math.sin(st * 83) * 26 * d; cy += Math.cos(st * 97) * 36 * d; }
      gc.style.transform = cx || cy ? `translate(${cx * S}px,${cy * S}px)` : '';   /* 12/10: 게임 화면 안에 그리므로 흔들림은 게임 화면 이동 하나로 */
      // 보스 위치: 땅 찍고 나서 2열까지 걸어가 고정
      const L = run.to.x - run.p.x, wk = cl((t - WALK) / (Math.abs(L) / (CFG.MOB_SPEED * CFG.BOSS_SPEED_MULT))), bx = run.p.x + L * wk, by = run.p.y; window.__altBoss = { x: bx, y: by, on: t >= POP + .35 };
      if (run.m) { const m = run.m; if (m.dead || typeof G === 'undefined' || !G || G !== run.g || G.over || !G.mobs.includes(m)) { stop(); return; } m.altarPos = { x: bx, y: by }; }   /* 실제 보스 몹 = 이 그림 자리 */
      mk(); dark(t); mk();
      pixel(TF, run.tf, run.p.x - 75 * PX, run.p.y - 118 * PX, 'back');
      pixel(SF, run.sf, run.sp.x - 150 * PX, run.sp.y - 220 * PX, 'back');
      mk(); warnRow(t); s3warn(t); mk(); rangeFlash(t); mk(); bossDraw(t, bx, by); mk();
      pixel(TF, run.tf, run.p.x - 75 * PX, run.p.y - 118 * PX, 'front');
      pixel(SF, run.sf, run.sp.x - 150 * PX, run.sp.y - 220 * PX, 'front');
      meteorDeco(t); chainDraw('top'); chainDraw('bot'); s3draw('top'); s3draw('bot'); zapFlash(t);   /* 12/10: 기절 별은 게임의 유닛 기절 연출(drawUnitStun) 사용 */
      x.setTransform(DPR * S, 0, 0, DPR * S, 0, 0); if (!run.rbw) banner(t); mk();   /* 12/11: 발록식 워닝을 쓰면 옛 띠 배너는 안 그림 */
      if (_m[_m.length - 1] - _m[0] > 8) (window.__altSeg || (window.__altSeg = [])).push(_m.slice(1).map((v, i) => +(v - _m[i]).toFixed(1)));
    }
  }
  function hitUnits() { let n = 0; for (const T of G.towers) { if (T.walk || T.stored) continue; if (Math.hypot(T.x - run.sp.x, T.y - run.sp.y) <= RR && !shielded(T)) { T.altStun = 10; T.wbStun = 10; T.squash = 0.5; n++; } } run.hits = n; }
  requestAnimationFrame(frame);
  const altarGo = window.__altarGo = () => { altWake(); const COL2 = PLOTS.me.x + CELL * 1.5; run = { t: 0, p: { x: ROAD.left, y: ROAD.mid }, to: { x: COL2, y: ROAD.mid }, blk: { top: { r: Math.floor(Math.random() * 2), c: Math.floor(Math.random() * 4) }, bot: { r: Math.floor(Math.random() * 2), c: Math.floor(Math.random() * 4) } }, hit2: 0 }; nextBreath = 0; run.K1 = SLAM; run.c1 = SLAM - CH0; run.sp = { x: ROAD.left, y: ROAD.mid }; run.nx = 1; run.S2 = WALK + Math.abs(COL2 - ROAD.left) / (CFG.MOB_SPEED * CFG.BOSS_SPEED_MULT) + .6; run.nextSk = run.S2 + C2 + MHIT + 8; acc = 0; };
  const shielded = T => (T.blessT > 0 && T.blessCut >= 1) || (G.omShieldAll && T.side === 'partner');   /* 매직 쉴드: 기절 면역. 12/10 사용자 지시: 제물보스가 뜨면 동네주민 유닛 상시 매직 쉴드 */
  function killed(m) { try { const g = G; if (!g || !m) return; for (let i = 0; i < 5; i++) window.__wd.dropPickup.spawnRun(g, { k: 'gold', n: 1000 }, m, { special: true }); } catch (e) {} }   /* 12/10 제물보스 드랍: 1000골드 5개 */
  function stop() { const m = run && run.m; run = null; try { if (window.WBBGM && WBBGM.cur === 'rage') WBBGM.stop('rage', 2.5); } catch (e) {}   /* 12/10 사용자 지시: 처치 때 브금 뚝 끊김 → 2.5초 페이드 */ window.__altBoss = null;
    try { const X = window.__bgmX, S0 = window.__altSyn; if (X && S0) for (const q in S0) { const gq = X[q].gain, tq = X[q].context.currentTime; gq.cancelScheduledValues(tq); gq.setValueAtTime(gq.value, tq); gq.linearRampToValueAtTime(S0[q], tq + 2.5); } window.__altSyn = null; } catch (e) {}
    gc.style.transform = ''; if (m) { m.altarHide = 0; m.altarPos = null; } try { if (G) G.omShieldAll = 0; } catch (e) {}
    try { for (const T of G.towers) if (T.altStun > 0) { T.altStun = 0; T.wbStun = 0; } } catch (e) {} }
  cv.style.visibility = 'hidden';   /* 12/10 사용자 지시: 유닛 공격·이펙트가 보스 위로 → 제물보스 그림은 게임 화면의 몹 순서에 끼워 그림 (blit) */
  function blit(c) { try { if (!run || !cv.width) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.drawImage(cv, 0, 0, c.canvas.width, c.canvas.height); c.restore(); } catch (e) {} }
  window.WDAltarBoss = { blit, start(m) { if (!m || run) return false; if (!cv.isConnected) { fit(); gc.after(cv); } window.__altarGo(); run.m = m; try { const W = window.WDRareBalrog; if (W && W.warn) { W.warn((window.WD_ALTAR_BOSS || {}).name || '고대의 군주'); run.rbw = 1; } } catch (e) {}   /* 12/11 사용자 지시: 등장 때 WARNING + 위험 경고음 (노말 발록과 같은 연출) */ run.g = G; m.altarHide = 1; m.altarBoss = 1; m.speed = 0;
    try { const fin = bossHpOf(75) * hardBossMult(75) * 2, hp = Math.round(fin);   /* 12/10 사용자 지시: 75웨 보스와 같은 체력 (2.88억) */ m.hp = m.maxHp = hp; m.armor = 200; } catch (e) {}   /* 12/10 사용자 지시: 발록 방어력 200 */   /* 12/10 사용자 지시: 발록 체력 = 하드 75웨 최종 보스(480만 × 30 × 속성 2 = 2.88억)의 2배 = 5.76억 */
    if (G.omHard) { G.omShieldAll = 1; for (const T of G.towers) if (T.side === 'partner') { T.altStun = 0; T.wbStun = 0; T.shieldAt = G.t; } }
    return true; }, stop, killed, active: () => !!run, breath: () => breath() };   /* 12/10: 발록(rare-balrog.js) 등장 숨소리로도 씀 */
  return 'ok';
})();
/* 12/10 사용자 지시: 위 보스 체력바 초상화 = 제물보스(발록) 그림 (킹골렘 그림 대신) */
(() => { const im = new Image(); im.onload = () => { const s = 120 / Math.max(im.width, im.height), c = document.createElement('canvas'); c.width = Math.round(im.width * s); c.height = Math.round(im.height * s); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); window.__altPort = { c, w: c.width, h: c.height }; }; im.src = (window.WD_ALTAR_BOSS || {}).boss || 'combat/altar/altar-boss.png'; })();
