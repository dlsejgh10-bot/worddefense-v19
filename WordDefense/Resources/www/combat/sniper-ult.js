/* 12/11 사용자 지시: 동네주민 저격수 궁극기 '갤럭시포'. 일반 동네주민 판에서 해골 발록이 나올 때 + 최종 보스(75웨) 때 씀.
   차징 1.1초 → 1타: 날카로운 가는 레이저가 맵 끝까지 (선 위 적 전부) → 1초 뒤 2타: 굵은 레이저 1.35초, 타겟을 따라 돎 (0.15초마다 다단히트).
   타겟 = 저격수 고립 판정과 같은 기준(반경 150 안에 다른 적 2마리 이하): 고립된 적 중 보스 → 체력 많은 적, 없으면 보스 → 체력 많은 적.
   데미지: 1타 1,000만 / 2타 한 번에 330만 × 9번 ≈ 3,000만 (사용자: '몇천만'). 소리 = 게임 저격수 소리. 12/11 사용자 지시 '밸런스 맞춰': 원본 피크(차징 -14 · 1타 -3 · 2타 2겹 -8dB)를 맞춰 차징 -8 · 1타 -15 · 2타 -10dB.
   화면 흔들림·화면 전체 번쩍임 없음. 미리보기 = dev/sniper-ult-preview.html */
(() => {
  'use strict';
  if (window.WDSniperUlt) return;
  if (typeof update !== 'function' || typeof drawTop !== 'function') return;
  const CH = 1.1, S1 = CH, S2 = S1 + 1.0, S2D = 1.35, END = S2 + S2D + .45, HIT1 = 1e5,   /* 12/11 사용자 지시: 1타 10만 */ HIT2 = 3.3e6, ISO_R = 150, ISO_N = 2;
  const DB = { charge: -4, shot1: -9, shot2: -4.4 }   /* 12/11: 작다(-8/-15/-10) → 크다(0/-3/+4) → 그 중간. 후타 15% 줄임(-1.4dB). QA 패널 슬라이더로 바로 조절 */, g = k => Math.pow(10, DB[k] / 20);
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, eo = v => 1 - Math.pow(1 - cl(v), 3), ei = v => cl(v) * cl(v);
  const casts = [];
  const snd = (k, v, rate) => { try { SFX.sample(k, v, rate); } catch (e) { try { SFX.sample(k, v); } catch (_) {} } };
  try { SFX.preloadSample('sniperCharge'); SFX.preloadSample('sniperFourth'); SFX.preloadSample('laser'); } catch (e) {}
  const live = () => G.mobs.filter(m => !m.dead && m.hp > 0);
  function isolated(t, L) { let n = 0; for (const m of L) if (m !== t && (m.x - t.x) ** 2 + (m.y - t.y) ** 2 <= ISO_R * ISO_R && ++n > ISO_N) return false; return true; }
  function pickTarget(pref) { const L = live(); if (!L.length) return null; if (pref && L.includes(pref)) return pref;   /* 발록·최종보스로 쏠 땐 무조건 그 놈 (고립 아니어도) */
    const iso = L.filter(m => isolated(m, L)), pick = A => A.find(m => m.boss || m.rareBalrog) || A.slice().sort((a, b) => b.hp - a.hp)[0];
    return (iso.length ? pick(iso) : null) || (pref && L.includes(pref) ? pref : null) || pick(L); }
  function farOf(c) { let t = 0; const d = c.dir; while (t < 3000) { t += 6; const x = c.gx + d.x * t, y = c.gy + d.y * t; if (x < -20 || x > W + 20 || y < -20 || y > H + 20) break; } return t; }
  function setAng(c, a) { c.ang = a; c.dir = { x: Math.cos(a), y: Math.sin(a) }; c.far = farOf(c); }
  function mz(c) { return { x: c.gx + c.dir.x * 4, y: c.gy + c.dir.y * 4 }; }
  /* 12/11 사용자 지시 '쏘는 위치 안 맞잖아': 시작점 = 저격수 총구 (필살 조준과 같은 WDSkillVFX.sniperMuzzle), 매 프레임 유닛 따라 갱신 */
  function muzzleOf(T, tg) { try { const M = window.WDSkillVFX?.sniperMuzzle?.(T, tg && !tg.dead ? tg : { x: T.x + (T.face || 1) * 100, y: T.y }); if (M && isFinite(M.x)) return M; } catch (e) {} return { x: T.x + 30 * (T.face || 1), y: T.y - 40 }; }
  /* 12/11 사용자 지시 '뒤돌아보고 쏘면': 쏘는 내내 저격수가 레이저 방향을 봄 */
  /* 12/11 사용자 지시 '모션감, 반동 파앙': 유닛만 움직임 (화면 흔들림 없음). 차징 = 살짝 뒤로 당기며 떨림, 1타 = 뒤로 튕김, 2타 = 크게 밀려나 레이저 쏘는 동안 버티며 떨림 → 원위치 */
  function recoil(c) { const t = G.t - c.t0; if (t < 0) return { k: 0, j: 0 };
    let k = 0, j = 0;
    if (t < S1) { const q = cl(t / CH); k = 4 * eo(q); j = 1.4 * q * q; }
    else if (t < S2 - .25) { const a = t - S1; k = 4 + 18 * Math.exp(-a * 14) * (a < .03 ? a / .03 : 1) - 4 * cl(a / .3); }
    else if (t < S2) { const q = cl((t - (S2 - .25)) / .25); k = 3 * q; j = 1.6 * q; }
    else if (t < S2 + S2D) { const a = t - S2; k = 16 + 20 * Math.exp(-a * 10) * (a < .03 ? a / .03 : 1); j = 2.4; }
    else { const a = t - (S2 + S2D); k = 16 * (1 - eo(a / .35)); j = 0; }
    return { k, j }; }
  function recoilOff(c) { const r = recoil(c); if (!r.k && !r.j) return { x: 0, y: 0, rot: 0 }; const jx = r.j ? Math.sin(G.t * 97) * r.j : 0, jy = r.j ? Math.cos(G.t * 83) * r.j * .6 : 0;
    return { x: -c.dir.x * r.k + jx, y: -c.dir.y * r.k * .5 + jy, rot: -(c.T.face || 1) * Math.min(.22, r.k * .008) }; }
  function syncGun(c) { const ex = c.tgt ? c.tgt.x : c.gx + c.dir.x * 100; if (Math.abs(ex - c.T.x) > 2) c.T.face = ex < c.T.x ? -1 : 1; const M = muzzleOf(c.T, c.tgt), o = recoilOff(c); c.gx = M.x + o.x; c.gy = M.y + o.y; setAng(c, c.ang); }
  function src(c) { const T = c.T || {}; return Object.assign(Object.create(T), { _sk: 1, _skillOwner: T }); }
  function hitLine(c, w, amt, col) { const s = src(c); for (const m of live()) { const rx = m.x - c.gx, ry = m.y - c.gy, along = rx * c.dir.x + ry * c.dir.y, perp = Math.abs(-rx * c.dir.y + ry * c.dir.x); if (along < 0 || perp > w) continue; try { damageFixed(m, amt, col, true, 'big', s); } catch (e) {} } }
  function cast(T, target) {
    if (!G || G.over || !T) return false;
    if (target && Math.abs(target.x - T.x) > 2) T.face = target.x < T.x ? -1 : 1; const M0 = muzzleOf(T, target); const c = { T, b0: G.t, t0: G.t + BAND,   /* 띠·궁 전부 게임 시간 = 배속 따라 빨라짐 */   /* 12/11 사용자 지시: 띠 끝나고 시전 */ gx: M0.x, gy: M0.y, pref: target || null, tgt: null, parts: [], s1: 0, tick: -1, snd: {} };
    c.tgt = pickTarget(c.pref); const tx = c.tgt ? c.tgt.x : W / 2, ty = c.tgt ? c.tgt.y : 200; setAng(c, Math.atan2(ty - c.gy, tx - c.gx));
    T.skPause = Math.max(T.skPause || 0, (c.t0 - c.b0) + END); T.pend = null; try { if (G.dk2) G.dk2 = G.dk2.filter(q => q.T !== T); if (G.fx) G.fx = G.fx.filter(f => !(f.k === 'shadow' && f.T === T)); } catch (e) {} try { band(T); } catch (e) {}   /* 쏘는 동안 평타 멈춤 */
    casts.push(c); return true;
  }
  function capsule(c, w) { const m = mz(c), ex = c.gx + c.dir.x * c.far, ey = c.gy + c.dir.y * c.far; ctx.beginPath(); ctx.arc(m.x, m.y, w, c.ang + Math.PI / 2, c.ang + Math.PI * 1.5); ctx.lineTo(ex + c.dir.y * w, ey - c.dir.x * w); ctx.lineTo(ex - c.dir.y * w, ey + c.dir.x * w); ctx.closePath(); }
  function step(c) {
    const t = G.t - c.t0; if (t < 0) { const tg = c.tgt && !c.tgt.dead ? c.tgt : null; if (tg && Math.abs(tg.x - c.T.x) > 2) c.T.face = tg.x < c.T.x ? -1 : 1; return true; }
    if (!c.snd.c) { c.snd.c = 1; snd('sniperCharge', .9 * g('charge')); }
    if (t >= S1 && !c.snd.a) { c.snd.a = 1; snd('sniperFourth', g('shot1')); }
    if (t >= S2 - .25 && !c.snd.b0) { c.snd.b0 = 1; snd('sniperCharge', .5 * g('charge'), 1.6); }
    if (t >= S2 && !c.snd.b) { c.snd.b = 1; c.T.squash = 1; snd('sniperFourth', g('shot1') * .8);   /* 2타 시작 '파앙' */ snd('laser', g('shot2'), .8); snd('laser', .6 * g('shot2'), .55); }
    // 1타 전까지는 처음 고른 타겟 쪽을 겨눔, 2타 동안은 타겟을 따라 돎
    const alive = m => m && !m.dead && m.hp > 0 && G.mobs.includes(m);   /* 12/11 사용자 지시: 타겟 고정 - 쏠 때 한 번 고르고 그 적만 끝까지 따라감 (죽으면 레이저는 그 자리에 가만히) */
    if (!c.picked) { c.picked = 1; c.tgt = pickTarget(c.pref); }
    if (c.tgt && !alive(c.tgt)) c.tgt = null;
    if (t < S1) { if (c.tgt) setAng(c, Math.atan2(c.tgt.y - c.gy, c.tgt.x - c.gx)); }
    else if (t >= S2 && t < S2 + S2D) { if (c.tgt) { const ta = Math.atan2(c.tgt.y - c.gy, c.tgt.x - c.gx); let d = ta - c.ang; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI; setAng(c, c.ang + d * Math.min(1, (G.t - (c.lt || G.t)) * 7)); } }
    if (!c.T.walk && G.towers.includes(c.T)) syncGun(c); else setAng(c, c.ang);   /* 쏘는 중 유닛이 옮겨지면 총구는 그 자리 고정 */
    c.lt = G.t;
    if (t >= S1 && !c.s1) { c.s1 = 1; c.T.squash = 1; hitLine(c, 26, HIT1, '#bff3ff'); }
    if (t >= S2 && t < S2 + S2D) { const k = Math.floor((t - S2) / .15); if (k !== c.tick) { c.tick = k; hitLine(c, 46 * 1.1 + 20, HIT2, '#d9c2ff'); } }
    return t < END;
  }
  function draw(c) {
    if (G.t < c.t0) return;
    const t = G.t - c.t0, m = mz(c), ex = c.gx + c.dir.x * c.far, ey = c.gy + c.dir.y * c.far;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (t < S1 + .05) { const k = cl(t / CH);
      ctx.strokeStyle = `rgba(255,60,80,${.15 + .45 * k * (.6 + .4 * Math.sin(t * 40))})`; ctx.lineWidth = 1.2; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -t * 200; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.setLineDash([]);
      if (c.parts.length < 60) for (let i = 0; i < 2; i++) { const a = Math.random() * 7, r = 60 + Math.random() * 50; c.parts.push({ in: 1, x: m.x + Math.cos(a) * r, y: m.y + Math.sin(a) * r, t: G.t, life: .35 + Math.random() * .2 }); }
      for (let i = 0; i < 2; i++) { const ph = (t * 2.2 + i * .5) % 1; ctx.strokeStyle = `rgba(120,230,255,${.7 * (1 - ph)})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(m.x, m.y, 44 * (1 - ph) + 4, 0, 7); ctx.stroke(); }
      const gr = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 10 + 18 * k); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(.35, `rgba(120,230,255,${.8 * k})`); gr.addColorStop(1, 'rgba(60,120,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(m.x, m.y, 10 + 18 * k, 0, 7); ctx.fill(); }
    { const a = t - S1; if (a >= 0 && a <= .45) { const f = 1 - cl(a / .45);
      for (const [lw, col] of [[10 * f + 2, `rgba(80,200,255,${.35 * f})`], [3.2 * f + .6, `rgba(200,245,255,${.9 * f})`], [1.2, `rgba(255,255,255,${f})`]]) { ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(ex, ey); ctx.stroke(); }
      const s = 26 * (1 - cl(a / .18)); if (s > 0) { ctx.save(); ctx.translate(m.x, m.y); ctx.rotate(c.ang); ctx.fillStyle = 'rgba(220,250,255,.95)'; ctx.beginPath(); ctx.moveTo(-s * .3, 0); ctx.lineTo(0, -3); ctx.lineTo(s * 1.8, 0); ctx.lineTo(0, 3); ctx.closePath(); ctx.fill(); ctx.restore(); } } }
    { const a = t - S2;
      if (a >= -.25 && a < 0) { const k = 1 + a / .25, gr = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, 14 + 30 * k); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(.4, `rgba(170,120,255,${.7 * k})`); gr.addColorStop(1, 'rgba(90,60,255,0)'); ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(m.x, m.y, 14 + 30 * k, 0, 7); ctx.fill(); }
      else if (a >= 0 && a <= S2D + .35) {
        const open = eo(a / .12), close = a > S2D ? 1 - eo((a - S2D) / .35) : 1, w = 46 * open * close * (1 + .06 * Math.sin(a * 55)), al = close;
        if (w > .5) {
          for (const [mul, col] of [[2.3, '110,60,255'], [1.6, '80,150,255'], [1.15, '120,220,255']]) { capsule(c, w * mul); ctx.fillStyle = `rgba(${col},${.18 * al})`; ctx.fill(); }
          const nx = -c.dir.y, ny = c.dir.x, gr = ctx.createLinearGradient(c.gx + nx * w, c.gy + ny * w, c.gx - nx * w, c.gy - ny * w);
          gr.addColorStop(0, 'rgba(120,80,255,0)'); gr.addColorStop(.25, `rgba(110,190,255,${.75 * al})`); gr.addColorStop(.5, `rgba(255,255,255,${al})`); gr.addColorStop(.75, `rgba(110,190,255,${.75 * al})`); gr.addColorStop(1, 'rgba(120,80,255,0)');
          capsule(c, w); ctx.fillStyle = gr; ctx.fill();
          ctx.save(); capsule(c, w * 1.2); ctx.clip(); ctx.translate(c.gx, c.gy); ctx.rotate(c.ang);
          for (let s = -((a * 1400) % 90); s < c.far; s += 90) { ctx.fillStyle = `rgba(255,255,255,${.22 * al})`; ctx.beginPath(); ctx.moveTo(s, -w * .55); ctx.lineTo(s + 40, -w * .55); ctx.lineTo(s + 60, w * .55); ctx.lineTo(s + 20, w * .55); ctx.closePath(); ctx.fill(); }
          ctx.lineWidth = 3; ctx.strokeStyle = `rgba(210,170,255,${.8 * al})`;
          for (const ph of [0, Math.PI]) { ctx.beginPath(); for (let s = 0; s < c.far; s += 10) { const yy = Math.sin(s * .035 - a * 28 + ph) * w * .85; s ? ctx.lineTo(s, yy) : ctx.moveTo(s, yy); } ctx.stroke(); }
          ctx.restore();
          for (let i = 0; i < 3; i++) { const ph = ((a * 3) + i / 3) % 1; ctx.save(); ctx.strokeStyle = `rgba(170,150,255,${.6 * (1 - ph) * al})`; ctx.lineWidth = 3; ctx.translate(m.x + c.dir.x * ph * 120, m.y + c.dir.y * ph * 120); ctx.rotate(c.ang); ctx.beginPath(); ctx.ellipse(0, 0, 10 + 8 * ph, w * (.9 + .5 * ph), 0, 0, 7); ctx.stroke(); ctx.restore(); }
          if (a < S2D && c.parts.length < 90) for (let i = 0; i < 3; i++) { const d = Math.random() * c.far * .9, o = (Math.random() - .5) * w * 1.6; c.parts.push({ x: c.gx + c.dir.x * d - c.dir.y * o, y: c.gy + c.dir.y * d + c.dir.x * o, vx: c.dir.x * 900, vy: c.dir.y * 900, t: G.t, life: .25, c: Math.random() < .5 ? '200,170,255' : '170,230,255' }); }
        } } }
    /* 12/11 사용자 지시: 타겟 표시 = 저격수 고립 조준 표시와 같은 그림 (skill-vfx-v4/passive-runtime.js drawIsolationTarget: 4갈래 원호 + 눈금, 잠금 0.15초, 끝날 때 0.32초 조여들며 사라짐) */
    { const tg = c.tgt && !c.tgt.dead ? (c.lastPt = { x: c.tgt.x, y: c.tgt.y }) : c.lastPt; const endA = t - (S1 + .45);   /* 12/11 사용자 지시: 타겟 표시는 1타(가는 레이저) 때만 */
      if (tg && endA < .32) { const P = window.P3, E = P && P.E, INK = (P && P.INK) || '#15110d', col = '#ffe27a', out = v => 1 - Math.pow(1 - cl(v), 2), out3 = v => 1 - Math.pow(1 - cl(v), 3);
        ctx.globalCompositeOperation = 'source-over'; ctx.save(); ctx.translate(tg.x, tg.y - 22); ctx.scale(.8, .8); ctx.lineCap = 'round';
        if (endA < 0) { const aq = cl(t / .15), k = out(aq), R = 40 - 18 * out3(aq); ctx.rotate((1 - k) * 1.6); ctx.globalAlpha = k;
          for (const [lw, cc] of [[7, INK], [3.4, col]]) { ctx.lineWidth = lw; ctx.strokeStyle = cc; for (let q = 0; q < 4; q++) { ctx.beginPath(); ctx.arc(0, 0, R, q * 1.571 + .3, q * 1.571 + 1.27); ctx.stroke(); ctx.save(); ctx.rotate(q * 1.571); ctx.beginPath(); ctx.moveTo(R * .55, 0); ctx.lineTo(R * 1.25, 0); ctx.stroke(); ctx.restore(); } } }
        else { const cc0 = cl(endA / .08), back = E && E.back ? E.back(cc0) : cc0, fade = 1 - cl((endA - .2) / .12), R = 16 * (1.6 - .6 * back); ctx.globalAlpha = fade;
          for (const [lw, cc] of [[7, INK], [3.4, col]]) { ctx.lineWidth = lw; ctx.strokeStyle = cc; ctx.beginPath(); ctx.arc(0, 0, R, 0, 6.283); ctx.stroke(); for (let q = 0; q < 4; q++) { ctx.save(); ctx.rotate(q * Math.PI / 2); ctx.beginPath(); ctx.moveTo(R * .45, 0); ctx.lineTo(R * 1.5, 0); ctx.stroke(); ctx.restore(); } } }
        ctx.restore(); ctx.globalCompositeOperation = 'lighter'; } }
    c.parts = c.parts.filter(p => G.t - p.t < p.life);
    for (const p of c.parts) { const k = (G.t - p.t) / p.life; if (p.in) { const px = p.x + (m.x - p.x) * ei(k), py = p.y + (m.y - p.y) * ei(k); ctx.fillStyle = `rgba(140,230,255,${1 - k * .5})`; ctx.fillRect(px - 1.5, py - 1.5, 3, 3); } else { const px = p.x + p.vx * (G.t - p.t), py = p.y + p.vy * (G.t - p.t); ctx.strokeStyle = `rgba(${p.c},${1 - k})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px - p.vx * .02, py - p.vy * .02); ctx.stroke(); } }
    ctx.restore();
  }
  // 일반 동네주민 판: 해골 발록 등장 / 75웨 보스 등장 → 워닝(2.6초) 뒤 동네주민 저격수가 갤럭시포
  /* 12/11 사용자 지시: 6글자 이상 동네주민 저격수만 씀 (없으면 안 씀) */
  function shooter() { const P = G.towers.filter(T => T.side === 'partner' && !T.starterCannon && ROLES[T.role]?.key === 'sniper' && ((T.len | 0) >= 6 || String(T.word || '').length >= 6)); return P.find(T => T.word === '롱기누스의창' || T.omSpear) || P.find(T => T.el === 8) ||   /* 동네주민 = 롱기누스의창(6글자 빛 저격수)이 쏨 */ P.sort((a, b) => (b.len | 0) - (a.len | 0))[0] || null; }
  const RB_LINES = ['호오… 날개 달린 해골이라', '촤하하! 저 놈은 내가 맡지', '이 늙은이 눈은 아직 쓸만하다네', '잠깐 숨 좀 고르고… 간다!', '갤럭시포 한 방 보여줄까', '비켜보게, 하늘 끝까지 쏴주지'];
  /* 12/11 사용자 지시 '안개꽃 연출처럼': 화면 어두워짐 + 월보 '딜량 2배찬스!' 띠(maryong/fever.js) 그대로 글자만 '갤럭시포', 띠 위에 저격수 그림이 왼쪽에서 들어옴 */
  let FEV = null;
  (async () => { try { let src = await (await fetch('maryong/fever.js?gsult')).text();
    src = src.replace("const T='딜량 2배찬스!'", "const T='갤럭시포'").replace('window.WDFever=', 'window.__WDFeverSniper=').replace('draw(g,k,t,p);raf=', 'draw(g,k,t,p);if(opt.extra){g.save();opt.extra(g,t);g.restore();}raf=').replace('const t=(n-t0)/1000;', 'const t=(n-t0)/1000*(opt.speed||1);');
    (0, eval)(src); FEV = window.__WDFeverSniper;   /* 12/11 사용자 지시 '연출도 2배 빨라야지': 띠도 게임 배속대로 */ } catch (e) { console.warn('sniper band', e); } })();
  function band(T) { if (!FEV) return; let A = null; try { A = unitSrc({ ...T, _skillPose: null, _skillFrame: null, __spr: null }); } catch (e) {}
    FEV.play(0, { sound: false, speed: Math.max(1, +G.speed || 1), color: '#9a7bff', y: .43, extra: (g, t) => { if (!A || !A.img) return; const open = cl((t - .14) / .18), fade = 1 - cl((t - 1.85) / .2); if (open <= 0) return;
      const h = 120, w = h * A.sw / A.sh, sl = 1 - Math.pow(1 - cl((t - .12) / .3), 3), cx = -w / 2 + (70 + w / 2) * sl, foot = 80 + 39;
      g.globalAlpha = fade; g.beginPath(); g.rect(-20, 0, 400, foot); g.clip(); g.drawImage(A.img, A.sx || 0, A.sy || 0, A.sw, A.sh, cx - w / 2, foot - h, w, h); } }); }
  const BAND = 2.1, dimA = c => { const t = G.t - c.b0, L = (c.t0 - c.b0) + END; return .62 * eo(t / .35) * (1 - cl((t - (L - .4)) / .4)); };
  let lg = null;
  const _u = update; update = function () { const r = _u.apply(this, arguments); try {
    if (G !== lg) { lg = G; casts.length = 0; G.__gsDone = {}; }
    if (G && !G.over && G.om && !G.omHard && !G.wb) {
      const done = G.__gsDone || (G.__gsDone = {});
      const sh0 = shooter(), rb = G.mobs.filter(m => !m.dead && m.rareBalrog).sort((a, b) => sh0 ? ((a.x - sh0.x) ** 2 + (a.y - sh0.y) ** 2) - ((b.x - sh0.x) ** 2 + (b.y - sh0.y) ** 2) : 0)[0],   /* 발록이 위·아래 필드에 하나씩 → 동네주민과 가까운 쪽 */ b75 = G.mobs.find(m => !m.dead && m.boss && (m.wave | 0) === 75);
      /* 12/11 사용자 지시: 발록이 뜨면 동네주민 유닛 3초 공격 멈춤 + 말풍선 대사 → 갤럭시포 */
      if (rb && !done.rb && shooter()) { done.rb = { at: G.t + 3, m: rb }; G.omHoldUntil = Math.max(G.omHoldUntil || 0, (G.t + 3) * 1000);
        try { const spd = Math.max(1, +G.speed || 1); window.WDOM?.bubble?.('이번판은 운이 안좋군', 1400 / spd); setTimeout(() => { try { window.WDOM?.bubble?.('아 나는 상관없다네 촤하하!', 1500 / spd); } catch (e) {} }, 1400 / spd); } catch (e) {} }   /* 12/11 사용자 지시: 발록 뜰 때 대사 2줄 */
      if (b75 && !done['75'] && shooter()) done['75'] = { at: G.t + 1.5, m: b75 };
      /* 12/11 사용자 지시: 제한시간 10초 남았는데 발록/75보스가 살아 있으면 갤럭시포 한 번 더 */
      const wt = +G.waveT; if (wt > 0 && wt <= 10 && !casts.length) {
        if (rb && done.rb && !done.rb.at && !done.rb10) done.rb10 = { at: G.t, m: rb };
        if (b75 && done['75'] && !done['75'].at && !done.b7510) done.b7510 = { at: G.t, m: b75 }; }
      for (const k in done) { const d = done[k]; if (d.at && G.t >= d.at) { const T = shooter(); if (!T) { d.at = 0; continue; } if (T.walk) continue;   /* 12/11 사용자 지시: 이동 중엔 안 쏨 → 자리 잡으면 쏨 */
        d.at = 0; cast(T, d.m && !d.m.dead ? d.m : null); } }
    }
    for (let i = casts.length - 1; i >= 0; i--) if (!step(casts[i])) casts.splice(i, 1);
  } catch (e) { window.__gsErr = String(e && e.stack || e); } return r; };
  /* 지금 render 는 drawMergeHint 를 안 부름 → 위 HUD(drawTop) 바로 전에 그림: 필드·유닛·몹 위, 위쪽 HUD 아래 */
  /* 12/11 사용자 지시 '위치 안 맞네': 필드 줌(FZ) 변환 안에서 그림 (유닛·몹과 같은 좌표) */
  const _dt = drawTop; drawTop = function () { try { if (G && casts.length) { ctx.save(); if (typeof FZ !== 'undefined' && FZ) { ctx.translate(FZ.tx, FZ.ty); ctx.scale(FZ.z, FZ.z); }
      let da = 0; for (const c of casts) da = Math.max(da, dimA(c));
      if (da > 0) { ctx.save(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.fillStyle = `rgba(3,6,18,${da})`; ctx.fillRect(-300, -300, W + 600, H + 600); ctx.restore();
        for (const c of casts) { try { if (c.tgt && !c.tgt.dead && G.mobs.includes(c.tgt)) drawMob(c.tgt); } catch (e) {} } }
      inTop = true; try { for (const c of casts) if (G.towers.includes(c.T)) drawTower(c.T, c.T.x, c.T.y, 1, false, true); } catch (e) {} inTop = false;
      for (const c of casts) draw(c); ctx.restore();
      if (da > 0) { try { const k = VIEW.s * VIEW.dpr; ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); fzOn(); drawDamageNumbers(); ctx.restore(); ctx.restore(); } catch (e) {} } } } catch (e) {} return _dt.apply(this, arguments); };
  /* 12/11 사용자 지시 '분신술이냐': 궁 쓰는 동안 저격수는 위 덮개 단계에서 한 번만 그림 (필드 단계 원래 그림은 건너뜀) */
  let inTop = false;
  const _dTw = drawTower; drawTower = function (T, x, y, sc, ghost, noTag) { if (ghost && casts.some(q => q.T === T)) return;   /* 12/11 '이건 뭐야': 궁 중엔 저격수 그림자 분신(회색) 안 그림 */
    const c0 = !ghost && casts.find(q => q.T === T); if (c0 && !inTop) return; if (!c0) return _dTw.apply(this, arguments);
    const c = G.t >= c0.t0 ? c0 : null, o = c ? recoilOff(c) : { x: 0, y: 0, rot: 0 }; ctx.save(); ctx.translate(x + o.x, y + o.y); ctx.rotate(o.rot); ctx.translate(-x, -y);
    /* 12/11 '쏘는 위치 안 맞는다': 궁 내내 조준 자세('a' 프레임)로 그림 → 총구 = sniperMuzzle 이 계산하는 그 자세의 총구 */
    const sp = T._skillPose, sf = T._skillFrame; T._skillPose = null; T._skillFrame = 'a';
    try { _dTw.call(this, T, x, y, sc, ghost, noTag); eyes(c0, T, x, y, sc || 1); } finally { T._skillPose = sp; T._skillFrame = sf; ctx.restore(); } };
  /* 12/11 사용자 지시 '눈도 푸르게': 안개꽃처럼 띠 시작부터 끝까지 눈에 푸른빛 */
  const glowTex = (r, rgb) => { const cv = document.createElement('canvas'); cv.width = cv.height = r * 2; const g2 = cv.getContext('2d'), gr = g2.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, `rgba(${rgb},1)`); gr.addColorStop(.35, `rgba(${rgb},.55)`); gr.addColorStop(1, `rgba(${rgb},0)`); g2.fillStyle = gr; g2.fillRect(0, 0, r * 2, r * 2); return cv; };
  const EB = glowTex(64, '70,190,255'), EW = glowTex(64, '235,250,255');
  function eyes(c, T, x, y, sc) { const t = G.t - c.b0, L = (c.t0 - c.b0) + END, ea = eo((t - .2) / .3) * (1 - cl((t - (L - .15)) / .15)); if (ea <= 0) return;
    const face = T.face || 1, hx = x + face * 5 * sc, hy = y + (FOOT_DY - UNIT_H * .8) * sc, fl = .85 + .15 * Math.sin(G.t * 9);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = ea * fl; ctx.drawImage(EB, hx - 16, hy - 10, 32, 20); ctx.drawImage(EW, hx - 7, hy - 3, 14, 6); ctx.restore(); }
  window.WDSniperUlt = { DB, cast, name: '갤럭시포', active: () => casts.length > 0 };
})();
