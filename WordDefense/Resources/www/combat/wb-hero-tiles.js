/* 12/09 월보: 글자판 대신 소환 버튼(2~6글자 등급). 1분마다 2개. 누르면 별똥별로 날아가서 그 등급 안 랜덤 직업 소환.
   일반 모드는 그대로. 등급 확률 = WD_WBC.HERO_ODDS */
(() => {
  'use strict';
  if (typeof dealTiles !== 'function' || !window.WDSummonSelector) return;
  const ODDS = () => (window.WD_WBC && window.WD_WBC.HERO_ODDS) || [['sum2', .55], ['sum3', .33], ['sum4', .09], ['sum5', .02], ['sum6', .01]];
  function roll() { let r = Math.random(); for (const [k, p] of ODDS()) { if ((r -= p) < 0) return k; } return 'sum2'; }
  const deal = dealTiles;
  dealTiles = function (n, reclaim) {
    if (!G || !G.wb) return deal.apply(this, arguments);
    /* 12/09: 줄 때마다 칸 하나씩 봉인 (6 → 5 → … → 1칸, 오른쪽부터) */
    const W0 = G.wb, max = (window.WD_WBC && window.WD_WBC.HERO_TILES) || 6, prev = cap();
    W0.heroDeals = (W0.heroDeals || 0) + 1;
    const c = cap(); if (c < prev && W0.heroDeals > 1) { W0.lockAt = G.t; W0.lockIdx = c; }
    const v = deal.call(this, c, false);
    let k = 0; for (const t of G.tiles) if (t.state === 'deal' && !t.summonTicket) { t.summonTicket = roll(); t.supCombat = 0; t.ch = ''; t.wild = false; t.wbHero = true; t.i = k++; }
    return v;
  };
  function cap() { const max = (window.WD_WBC && window.WD_WBC.HERO_TILES) || 6; return G && G.wb ? Math.max(1, max - Math.max(0, (G.wb.heroDeals || 1) - 1)) : max; }
  /* 봉인 칸 = 일반 모드 자물쇠 그림 재사용 */
  const lockImage = new Image(); lockImage.src = 'hero-ui/assets/card-lock-cartoon-v1.png';
  /* 나무 판 그림(다른 파일)이 나중에 덮어서, 다 불러온 뒤에 맨 위로 감쌈 */
  const wrapLocks = () => { const dh = drawHud; drawHud = function () {
    const r0 = dh.apply(this, arguments);
    try { if (G && G.wb && G.wb.heroDeals) { const c = cap();
      for (let i = c; i < CFG.TILE_COUNT; i++) {
        const r = homeRect(i), fresh = G.wb.lockIdx === i, t = fresh ? Math.max(0, G.t - (G.wb.lockAt ?? -10)) : 10;
        const drop = Math.min(1, t / .14) ** 3, bounce = t >= .14 && t < .30 ? -Math.sin((t - .14) / .16 * Math.PI) * 3 : 0;
        if (fresh && t >= .14 && G.wb.lockSnd !== G.wb.lockAt) { G.wb.lockSnd = G.wb.lockAt; SFX.play('wbthud'); }
        ctx.save();
        if (!window.WDWoodHUD?.drawLockedFace?.(r)) { ctx.fillStyle = '#292f39'; ctx.strokeStyle = '#454d58'; ctx.lineWidth = 2; rr(r.x + 1, r.y - 7, r.w - 2, r.h + 10, 14); ctx.fill(); ctx.stroke(); }
        rr(r.x + 2, r.y + 2, r.w - 4, r.h - 4, 13); ctx.clip(); ctx.translate(0, -(1 - drop) * (r.h + 4) + bounce);
        const ce = window.WDWoodHUD?.faceCenter?.(r) || { x: r.x + r.w / 2, y: r.y + r.h / 2 }; ctx.translate(ce.x, ce.y);
        if (lockImage.complete && lockImage.naturalWidth) { const z = Math.min(r.w * .78, r.h * .82); ctx.drawImage(lockImage, -z / 2, -z / 2, z, z); }
        ctx.restore();
      } } } catch (e) {}
    return r0; }; };
  if (document.readyState === 'complete') setTimeout(wrapLocks, 0); else addEventListener('load', () => setTimeout(wrapLocks, 0));
  const rro = typeof reroll === 'function' ? reroll : null;
  if (rro) reroll = function () { const v = rro.apply(this, arguments); if (G && G.wb) for (const t of G.tiles) if (t.state === 'deal') { t.summonTicket = roll(); t.supCombat = 0; t.ch = ''; t.wild = false; t.wbHero = true; } return v; };

  /* 별똥별: 버튼(화면 좌표) → 칸(월드 좌표 → 화면 좌표로 바꿔서) */
  const stars = [], lands = [];
  const TC = n => n >= 6 ? [255, 96, 120] : n >= 5 ? [255, 170, 70] : n >= 4 ? [186, 128, 255] : n >= 3 ? [96, 186, 255] : [150, 220, 110];
  function launch(tile) {
    const k = tile.summonTicket, side = 'me', empty = emptyCells(side);
    if (!empty.length) { toast('내 칸이 가득 찼어요 · 자리를 비운 뒤 다시 시도', '#b5432f'); SFX.play('fail'); return; }
    let { n, element, roles } = summonRewardOptions(k, side);
    let choices = roles;
    const fight = g => !tile.supCombat || (DICT[g[0]][0] | 0) < 8;   /* 12/10 사용자 지시: 영웅서·신화서 소환은 전투 유닛만 (버퍼·유령·상인 X) */
    choices = choices.filter(fight);
    if (n === 6) choices = choices.filter(w => !sixTaken(DICT[w[0]][0]));
    if (!choices.length && n === 6) { ({ n, element, roles: choices } = summonRewardOptions('sum5', side)); choices = choices.filter(fight); }   /* 영웅 자리가 다 찼으면 5글자로 */
    if (!choices.length) { toast('해당 속성의 소환 유닛이 없어요', '#b5432f'); return; }
    const word = pick(pick(choices)), cell = pick(empty);
    tile.summonClaimed = true; vanishTile(tile);
    stars.push({ x0: tile.x, y0: tile.y, cell, t: 0, life: .42, word, n, element, trail: [] });
    SFX.play(n >= 5 ? 'shine' : 'tap');
  }
  function cellUI(cell) { const rc = cellRect('me', cell.r, cell.c), z = FZ.z; return { x: rc.cx * z + FZ.tx, y: rc.cy * z + FZ.ty, z }; }
  function land(s) {
    if (!G || G.over) return;
    let cell = s.cell; const empty = emptyCells('me');
    if (!empty.some(c => c.r === cell.r && c.c === cell.c)) { if (!empty.length) { toast('내 칸이 가득 찼어요', '#b5432f'); return; } cell = pick(empty); }
    const T = placeTower('me', s.word, cell); if (!T) return;
    countWordSummon(); G.made++; SFX.play('success');
    landFx(cellUI(cell), s.n);
    toast(s.n + '글자 소환 · ' + s.word + ' · ' + ELEMS[s.element].name, '#8a4fc0');
  }
  function landFx(p, n) { lands.push({ x: p.x, y: p.y, z: p.z, n, t: 0, sp: Array.from({ length: n >= 5 ? 10 : 6 }, () => ({ a: Math.random() * 6.283, v: 90 + Math.random() * 110 })) }); }
  /* 12/09: 상자깡 소환도 같은 연출 — 상자에서 별똥별이 칸으로 날아가 빛기둥과 함께 등장 */
  function reveal(s) { const T = s.T; if (!G || !G.towers.includes(T)) return; T.hideUntil = 0; T.born = 0.45; SFX.play('success'); landFx(cellUI({ r: T.r, c: T.c }), s.n); }
  function boxFly(T, n) { stars.push({ x0: W / 2, y0: BOXY - 110, cell: { r: T.r, c: T.c }, T, t: 0, life: .42, n, trail: [] }); SFX.play(n >= 5 ? 'shine' : 'tap'); }
  const wrapBox = () => { if (typeof boxAnimEnd !== 'function') return; const be = boxAnimEnd; boxAnimEnd = function () {
    const A = G && G.boxAnim; if (!A || !A.T || !G.towers.includes(A.T) || A.T.side !== 'me') return be.apply(this, arguments);
    G.boxAnim = null; A.T.hideUntil = Infinity; boxFly(A.T, A.len); }; };
  if (document.readyState === 'complete') setTimeout(wrapBox, 0); else addEventListener('load', () => setTimeout(wrapBox, 0));
  const ease = t => t * t * (3 - 2 * t);
  function step(dt) {
    for (let i = stars.length - 1; i >= 0; i--) {
      const s = stars[i]; s.t += dt; const q = Math.min(1, s.t / s.life), e = ease(q), tg = cellUI(s.cell), x1 = tg.x, y1 = tg.y - 4;
      const mx = (s.x0 + x1) / 2 + (x1 > s.x0 ? -40 : 40), my = Math.min(s.y0, y1) - 90;
      s.x = (1 - e) * (1 - e) * s.x0 + 2 * (1 - e) * e * mx + e * e * x1; s.y = (1 - e) * (1 - e) * s.y0 + 2 * (1 - e) * e * my + e * e * y1;
      s.trail.unshift([s.x, s.y]); if (s.trail.length > 11) s.trail.pop();
      if (q >= 1) { stars.splice(i, 1); if (s.T) reveal(s); else land(s); }
    }
    for (let i = lands.length - 1; i >= 0; i--) if ((lands[i].t += dt) > .55) lands.splice(i, 1);
  }
  function draw() {
    if (!stars.length && !lands.length) return;
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    for (const s of stars) {
      const c = TC(s.n), tr = s.trail; if (tr.length < 2) continue;
      /* 가늘고 뾰족한 꼬리: 색 테두리 + 흰 심 */
      for (const [w, col] of [[16, `rgba(${c},.55)`], [5, 'rgba(255,255,255,.95)']]) {
        for (let i = 1; i < tr.length; i++) { const a = 1 - i / tr.length; ctx.strokeStyle = col; ctx.globalAlpha = a; ctx.lineWidth = w * a + .5; ctx.beginPath(); ctx.moveTo(tr[i - 1][0], tr[i - 1][1]); ctx.lineTo(tr[i][0], tr[i][1]); ctx.stroke(); }
      }
      ctx.globalAlpha = 1; const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 22); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.4, `rgba(${c},.7)`); g.addColorStop(1, `rgba(${c},0)`);
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, 22, 0, 6.283); ctx.fill();
    }
    for (const L of lands) {
      const c = TC(L.n), q = L.t / .55, f = 1 - q, z = L.z, big = L.n >= 5 ? 1.25 : 1;
      /* 세로 빛기둥 */
      const bw = 26 * z * big * (1 - q * .6), bh = 150 * z * big;
      const gb = ctx.createLinearGradient(0, L.y - bh, 0, L.y); gb.addColorStop(0, `rgba(${c},0)`); gb.addColorStop(.7, `rgba(${c},${.45 * f})`); gb.addColorStop(1, `rgba(255,255,255,${.7 * f})`);
      /* 12/09: 끝이 직각으로 잘려 보이던 것 → 위는 뾰족하게 가늘어지고 아래는 둥글게 (색·밝기 그대로) */
      const pill = (w, h) => { ctx.beginPath(); ctx.moveTo(L.x - w / 2, L.y); ctx.lineTo(L.x - w / 2, L.y - h * .55); ctx.quadraticCurveTo(L.x - w / 2, L.y - h * .92, L.x, L.y - h); ctx.quadraticCurveTo(L.x + w / 2, L.y - h * .92, L.x + w / 2, L.y - h * .55); ctx.lineTo(L.x + w / 2, L.y); ctx.ellipse(L.x, L.y, w / 2, w * .22, 0, 0, Math.PI); ctx.closePath(); };
      ctx.globalAlpha = 1; ctx.fillStyle = gb; pill(bw, bh); ctx.fill();
      const gc = ctx.createLinearGradient(0, L.y - bh * .8, 0, L.y); gc.addColorStop(0, 'rgba(255,255,255,0)'); gc.addColorStop(.35, `rgba(255,255,255,${.6 * f})`); gc.addColorStop(1, `rgba(255,255,255,${.6 * f})`);
      ctx.fillStyle = gc; pill(bw / 3.5, bh * .8); ctx.fill();
      /* 바닥 납작 고리 */
      const rr = (14 + 46 * Math.sqrt(q)) * z * big; ctx.strokeStyle = `rgba(${c},${.9 * f})`; ctx.lineWidth = 3 * z * f + .5;
      ctx.beginPath(); ctx.ellipse(L.x, L.y + 14 * z, rr, rr * .38, 0, 0, 6.283); ctx.stroke();
      /* 짧은 불티 */
      ctx.strokeStyle = `rgba(255,255,255,${.85 * f})`; ctx.lineWidth = 1.6;
      for (const p of L.sp) { const d0 = p.v * L.t * z, d1 = d0 + 9 * z * f; ctx.beginPath(); ctx.moveTo(L.x + Math.cos(p.a) * d0, L.y + Math.sin(p.a) * d0 * .55 - 10 * z); ctx.lineTo(L.x + Math.cos(p.a) * d1, L.y + Math.sin(p.a) * d1 * .55 - 10 * z); ctx.stroke(); }
    }
    ctx.restore();
  }
  const up = update; update = function (dt) { const r = up.apply(this, arguments); try { if (G && G.wb) { if (!G.wb._heroInit && !G.over) { G.wb._heroInit = true; if (G.tiles.some(t => !t.summonTicket && t.state !== 'vanish')) dealTiles(2); } for (const t of G.tiles) if (!t.summonTicket && (t.state === 'deal' || t.state === 'hand')) { t.summonTicket = roll(); t.supCombat = 0; t.ch = ''; t.wild = false; t.wbHero = true; }   /* 리롤 등으로 글자가 되면 다시 소환 버튼으로 */
      } if (G && (stars.length || lands.length)) step(dt); } catch (e) {}   /* 시작 때 깔린 글자 6장도 소환 버튼으로 */ return r; };
  const rd = render; render = function () { const r = rd.apply(this, arguments); try { if (G && (stars.length || lands.length)) { const k = VIEW.s * VIEW.dpr; ctx.save(); ctx.setTransform(k, 0, 0, k, 0, 0); draw(); ctx.restore(); } } catch (e) {} return r; };

  /* 버튼 누르면 고르는 창 대신 바로 별똥별 */
  const open = WDSummonSelector.open;
  try { WDSummonSelector.open = function (k, tile) { if (G && tile && tile.summonTicket && (tile.wbHero || !G.wb)) {   /* 12/09: 일반 게임 소환 카드도 고르는 창 없이 랜덤 + 별똥별 */ if (!tile.summonClaimed && tile.state === 'hand') launch(tile); return; } return open.apply(this, arguments); }; } catch (e) {}
  window.WDWbHeroTiles = { roll, stars, lands, launch };
})();
