/* 12/10 사용자 지시: 일반(노말) 모드 보스 웨이브(10~60웨, 70·75 제외)에서 1% 확률로 보스 2마리가 '발록'으로 바뀜.
   - 체력 = 최종 보스(75웨) 체력의 75%. 발록 웨이브 제한시간 60초. 날아다님: 길을 안 따라가고 필드 안을 무작위로 날아다님. 맵 가장자리에서 슥 날아 들어옴.
   - 스킬: 유닛 2x2(4칸) 자리에 차징원 2초(눈이 붉게 차오름) → 코드로 그린 메테오가 떨어짐 → 그 4칸 유닛 5초 기절. 등장 10초 안에 첫 시전, 그 뒤 30초마다. 모두 게임 시간.
   - 살아 있는 동안 브금 교체(제물보스와 같은 rage 곡). 처치 시 특별 드랍 골드 2000 + 보석 20 (마리당). 한 판에 최대 한 번. 처치 수 100 = 프사 해금 (pfAdd 'balrogKill').
   - 화면 흔들림·밝은 번쩍임 없음. */
(() => {
  'use strict';
  if (typeof spawnMob !== 'function' || typeof update !== 'function' || typeof drawMob !== 'function' || typeof drawField !== 'function') return;
  const WARN = 2.6, CHANCE = .01, FIRST = 10, EVERY = 30, CHARGE = 2, FALL = .32, STUN = 5, FADE = 1.1, NAME = '해골 발록';
  const img = new Image(); img.src = 'combat/rare-balrog/balrog.webp';
  img.onload = () => { try { const c = document.createElement('canvas'), w = 120, h = Math.round(w * img.naturalHeight / img.naturalWidth); c.width = w; c.height = h; c.getContext('2d').drawImage(img, 0, 0, w, h); SPR.mobs.rareBalrog = { c, w, h }; } catch (e) {} };   /* 위 보스바 초상화 (슬라임 대신) */
  const EYES = [[.432, .368], [.528, .367]];   /* 12/10 사용자 지시: 붉은 눈 2개 = 가운데 해골 두 눈구멍 중심에 정확히 */   /* 그림 안 가운데 해골 눈 위치 (비율) */
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, eo = v => 1 - Math.pow(1 - cl(v), 3);
  const on = () => typeof G !== 'undefined' && G && !G.over && !G.wb && !G.hard && !G.omHard && !G.skillSandbox;   /* 노말 + 노말 동네주민판 */
  const live = () => (typeof G !== 'undefined' && G ? G.mobs.filter(m => m.rareBalrog && !m.dead && m.hp > 0) : []);
  const nm = () => (typeof G !== 'undefined' && G && G.hard) ? '고대 발록' : NAME;   /* 12/11 사용자 지시: 하드 발록 = 고대 발록 */
  const API = window.WDRareBalrog = { force: false, name: NAME, nm, warn: name => { try { if (typeof G === 'undefined' || !G || G.wb) return; G.__rbWarn = { at: G.t, name }; alarm(); } catch (e) {} } };   /* 12/11 사용자 지시: 고대의 군주 등장도 같은 워닝 + 경고음 */
  let casts = [], lastG = null, bgm = 0, shake = null, nextBreath = 0;
  const roar = (k, g) => { try { SFX.sample(k, g * .55); } catch (e) {} };   /* 군주(제물보스)와 같은 소리 */
  try { SFX.preloadSample('maryongRoarWeak'); SFX.preloadSample('maryongRoarBig'); } catch (e) {}

  function area() { const a = PLOTS.partner, b = PLOTS.me; return { x0: 70, x1: W - 70, y0: a.y + 20, y1: b.y + b.h - 20 }; }
  function pickTarget(rb) { const A = area(); rb.tx = A.x0 + Math.random() * (A.x1 - A.x0); rb.ty = A.y0 + Math.random() * (A.y1 - A.y0); }
  function make(m) {
    let hp = 4800000; try { hp = bossHpOf(75); } catch (e) {} hp = Math.round(hp * .75);   /* 12/10 사용자 지시: 최종 보스 체력에서 25% 줄임 (360만) */
    if (!G.__rbTime && G.waveT > 60) { G.__rbTime = 1; G.waveT = 60; }   /* 12/10 사용자 지시: 발록 웨이브 제한시간 60초 (못 잡으면 패배) */
    m.hp = m.maxHp = hp; m.rareBalrog = 1; m.speed = 0;
    const A = area(), side = Math.floor(Math.random() * 4), rb = { t: 0, next: 1 + Math.random() * (FIRST - 1), enter: 0, a: 0 };
    rb.x = side === 0 ? -140 : side === 1 ? W + 140 : A.x0 + Math.random() * (A.x1 - A.x0);   /* 맵 가장자리 밖에서 시작 */
    rb.y = side === 2 ? A.y0 - 200 : side === 3 ? A.y1 + 200 : A.y0 + Math.random() * (A.y1 - A.y0);
    pickTarget(rb); m.rb = rb; m.vis = 'rareBalrog';   /* 위 보스바 초상화·터치 크기 = 발록 그림 */
    if (!G.__rbWarn) { G.__rbWarn = { at: G.t }; alarm(); }   /* 12/10 사용자 지시: 등장 워닝 연출 (WARN 초 동안 경고, 그 뒤 날아 들어옴) */
    rb.wait = Math.max(0, G.__rbWarn.at + WARN - G.t);
    if (!G.__rbBreath) { G.__rbBreath = 1; try { window.WDAltarBoss?.breath?.(); } catch (e) {} }   /* 12/10 사용자 지시: 나올 때 군주(제물보스) 숨소리 */ m.altarPos = { x: rb.x, y: rb.y };   /* altarPos = 게임이 몹 위치를 길 대신 여기로 고정 (index.html 9989) */
  }
  function welcome() { try { const s = window.WDLobby && WDLobby.state; return s && s.welcomeAI && typeof s.welcomeAI === 'object' ? s.welcomeAI : null; } catch (e) { return null; } }
  function mustSee() { const w = welcome(); return !!(w && w.firstPlayed && w.secondPlayed && w.thirdPlayed && !w.balrogSeen && !G.welcomeAI); }   /* NPC 튜토리얼 3판 끝 + 아직 못 봄 + 이번 판이 튜토리얼 판이 아님 */
  function markSeen() { try { const w = welcome(); if (!w || w.balrogSeen) return; w.balrogSeen = true; if (WDLobby._att && WDLobby._att.save(true) !== true) w.balrogSeen = false; } catch (e) {} }   /* 저장 실패하면 다음 판에 다시 보여 줌 */
  /* 12/11 사용자 지시: 60웨 발록 확정 = 동네주민 첫 만남·업데이트 재회 판만 (G.omBalrog). 그 뒤 자연 만남은 일반 판처럼 랜덤 */
  function decide(w) { return API.force || (!G.__rbDone && (G.om && G.omBalrog ? w === 60 : (w === 20 && mustSee()) || Math.random() < CHANCE)); }
  /* 12/10 사용자 지시: 발록 웨이브 시작 제목에 '킹골렘 ×2' 가 같이 뜨던 것 → 웨이브 시작 때 미리 정하고 제목도 발록으로 */
  try { const _sw = startWave; startWave = function (n) { try { if (typeof G !== 'undefined' && G && on() && n < 70 && isBossWave(n)) { const R = G.__rb || (G.__rb = {}); if (R[n] == null) { R[n] = decide(n); if (R[n] && !API.force) G.__rbReal = 1; API.force = false; if (R[n]) G.__rbDone = 1; } } } catch (e) {} return _sw.apply(this, arguments); }; } catch (e) {}
  try { const _wt = waveEnemyTitle; waveEnemyTitle = function (n, queue) { try { if (typeof G !== 'undefined' && G && G.__rb && G.__rb[n]) { const c = (queue || G.spawnQ || []).filter(q => q.wave === n && q.boss).length || 1; return nm() + ' ×' + c; } } catch (e) {} return _wt.apply(this, arguments); }; } catch (e) {}
  const _sp = spawnMob;
  spawnMob = function (q) {
    const n0 = typeof G !== 'undefined' && G ? G.mobs.length : 0; const r = _sp.apply(this, arguments);
    try {
      if (q && q.boss && on() && q.wave < 70) {
        const R = G.__rb || (G.__rb = {}); if (R[q.wave] == null) { R[q.wave] = decide(q.wave);   /* 12/10 사용자 지시: 동네주민판은 60웨 보스가 항상 발록. 튜토리얼 NPC 3판을 마친 유저는 아직 발록을 못 봤으면 20웨 보스가 항상 발록 (못 만나고 끝나면 다음 판에 또) */
        if (R[q.wave] && !API.force) G.__rbReal = 1;   /* 12/10 사용자 지시: 동네주민판은 60웨 보스가 항상 발록 */ API.force = false; if (R[q.wave]) G.__rbDone = 1; }   /* 한 판에 최대 한 번 */
        const m = G.mobs[G.mobs.length - 1]; if (R[q.wave] && G.mobs.length > n0 && m && m.boss && !m.rareBalrog) { make(m); if (G.__rbReal) markSeen(); G.spawnQ = (G.spawnQ || []).filter(x => !(x.wave === q.wave && !x.boss)); }   /* 12/10 사용자 지시: 발록 웨이브엔 잡몹 없음 */
      }
    } catch (e) {}
    return r;
  };

  function blockFor(side) {   /* 유닛이 가장 많은 2x2 칸 */
    let best = null;
    for (let r = 0; r < ROWS - 1; r++) for (let c = 0; c < COLS - 1; c++) {
      let n = 0; for (const T of G.towers) if (T.side === side && !T.walk && !T.stored && T.r >= r && T.r <= r + 1 && T.c >= c && T.c <= c + 1) n++;
      if (!best || n > best.n || (n === best.n && Math.random() < .3)) best = { r, c, n };
    }
    const p = PLOTS[side], cw = p.w / COLS, ch = p.h / ROWS;
    return { side, r: best.r, c: best.c, cx: p.x + (best.c + 1) * cw, cy: p.y + (best.r + 1) * ch, R: Math.min(cw, ch) * 1.05 };
  }
  function startCast(m, i) {
    /* 창과 같은 규칙: 내 진영 + 로컬 AI 울팀. 실시간 대전 상대는 그쪽 폰이 처리 */
    const aiP = !!(window.WDPartnerAI && WDPartnerAI.enabled && WDPartnerAI.enabled()) || !!G.om;
    const sides = aiP ? ['me', 'partner'] : ['me'];
    roar('maryongRoarWeak', .9);   /* 12/10 사용자 지시: 스킬 쓸 때 으르렁 */
    casts.push(Object.assign(blockFor(sides[i % sides.length]), { m, t: 0, hit: 0, sx: m.x, sy: m.y - 60 }));
  }
  function hitCast(s) {
    s.hit = 1;
    for (const T of G.towers) if (T.side === s.side && !T.walk && !T.stored && T.r >= s.r && T.r <= s.r + 1 && T.c >= s.c && T.c <= s.c + 1) { T.wbStun = Math.max(T.wbStun || 0, STUN); T.squash = .5; }
    try { SFX.play('boom'); } catch (e) {}
    shake = { at: G.t, amp: 9 };   /* 12/10 사용자 지시: 메테오 꽝 = 화면 흔들림 */
  }

  function bgmOn() {
    if (bgm) return; bgm = 1;
    try { const X = window.__bgmX; if (X) { if (!window.__rbSyn) window.__rbSyn = { L: X.L.gain.value, B: X.B.gain.value, T: X.T.gain.value }; for (const q of ['L', 'B', 'T']) if (X[q]) { const tt = X[q].context.currentTime; X[q].gain.cancelScheduledValues(tt); X[q].gain.setValueAtTime(X[q].gain.value, tt); X[q].gain.linearRampToValueAtTime(0, tt + .8); } } } catch (e) {}
    try { if (window.WBBGM && (typeof SET === 'undefined' || SET.bgmOn !== false)) { WBBGM.stop(); setTimeout(() => { if (bgm) WBBGM.play('rage'); }, 90); } } catch (e) {}
  }
  function bgmOff() {
    if (!bgm) return; bgm = 0;
    try { if (window.WBBGM && WBBGM.cur === 'rage') WBBGM.stop('rage', 2.5); } catch (e) {}
    try { const X = window.__bgmX, S0 = window.__rbSyn; if (X && S0) for (const q in S0) { const gq = X[q].gain, tq = X[q].context.currentTime; gq.cancelScheduledValues(tq); gq.setValueAtTime(gq.value, tq); gq.linearRampToValueAtTime(S0[q], tq + 2.5); } window.__rbSyn = null; } catch (e) {}
  }

  const _up = update;
  update = function (dt) {
    const r = _up.apply(this, arguments);
    try {
      if (typeof G === 'undefined' || G !== lastG) { lastG = typeof G !== 'undefined' ? G : null; casts = []; bgmOff(); }
      if (!G) return r;
      const d = typeof dt === 'number' && dt > 0 ? Math.min(dt, .1) : 0, L = live();
      if (L.length && !G.over) bgmOn(); else bgmOff();
      if (L.length && !G.over && G.t >= nextBreath) { if (nextBreath) { try { window.WDAltarBoss?.breath?.(); } catch (e) {} } nextBreath = G.t + 9 + Math.random() * 4; }   /* 12/10 사용자 지시: 평소에도 군주 숨소리 (9~13초마다) */
      if (!L.length) nextBreath = 0;
      L.forEach((m, i) => {
        const rb = m.rb; if (!rb) return; if (rb.wait > 0) { rb.wait -= d; if (rb.wait <= 0 && i === 0) roar('maryongRoarBig', .8); m.altarPos.x = rb.x; m.altarPos.y = rb.y; m.x = rb.x; m.y = rb.y; return; }
        rb.t += d; rb.a = Math.min(1, rb.a + d / .6);
        const busy = casts.some(s => s.m === m && !s.hit), held = m.stunT > 0 || m.freezeT > 0 || m.rootT > 0;
        const sp = !rb.enter ? 230 : busy || held ? 0 : 70;   /* 들어올 땐 빠르게, 차징 중엔 제자리에서 날갯짓 */
        const dx = rb.tx - rb.x, dy = rb.ty - rb.y, dist = Math.hypot(dx, dy);
        if (dist < 6) { rb.enter = 1; pickTarget(rb); } else if (sp > 0) { const k = Math.min(1, sp * d / dist); rb.x += dx * k; rb.y += dy * k; rb.vx = dx; }
        m.altarPos.x = rb.x; m.altarPos.y = rb.y; m.x = rb.x; m.y = rb.y;
        if (rb.enter && rb.t >= rb.next && !busy && !G.over) { rb.next = rb.t + EVERY; startCast(m, i); }
      });
      for (const s of casts) { s.t += d; if (!s.hit && (s.m.dead || !(s.m.hp > 0))) s.dead = 1; if (!s.hit && !s.dead && s.t >= CHARGE + FALL) hitCast(s); }
      casts = casts.filter(s => !s.dead && s.t < CHARGE + FALL + FADE);
    } catch (e) {}
    return r;
  };

  /* 처치: 특별 드랍 골드 2000 + 보석 20 (마리당), 처치 수 (프사 100회) */
  if (typeof killMob === 'function') { const _km = killMob; killMob = function (m) { const was = m && m.rareBalrog && !m.dead; const r = _km.apply(this, arguments);
    try { if (was && m.dead) { const g = G; window.__wd.dropPickup.spawnRun(g, { k: 'gold', n: 2000 }, m, { special: true }); window.__wd.dropPickup.spawnRun(g, { k: 'gem', n: 20 }, m, { special: true }); try { window.WDLobby?._b146?.pfAdd('balrogKill', 1); } catch (e) {} } } catch (e) {}
    return r; }; }
  if (typeof mobName === 'function') { const _mn = mobName; mobName = function (m) { return m && m.rareBalrog ? nm() : _mn.apply(this, arguments); }; }

  /* 그림 */
  function charge(s) { return s.hit ? 0 : cl(s.t / CHARGE); }
  function drawBalrog(m) {
    if (!img.complete || !img.naturalWidth) return;
    const rb = m.rb || {}, w = G.hard ? 215 : 190, h = w * img.naturalHeight / img.naturalWidth, t = G.t + (m.id || 0) * .7;
    const bob = Math.sin(t * 2.4) * 7, flap = 1 + Math.sin(t * 7) * .035, al = rb.a == null ? 1 : rb.a, cx = m.x, cy = m.y - 70 + bob;
    const cs = casts.find(s => s.m === m && !s.hit), u = cs ? charge(cs) : 0;
    /* 12/10 사용자 지시: 그림자 없음 */
    ctx.save(); ctx.globalAlpha = al; ctx.translate(cx, cy); rb.face = cs ? (cs.cx < m.x ? -1 : 1) : (rb.vx || 0) < -1 ? -1 : (rb.vx || 0) > 1 ? 1 : (rb.face || 1);   /* 스킬 쓸 때는 차징원 쪽을 봄 */ rb.tilt = (rb.tilt || 0) + ((cs ? 0 : rb.face * .1) - (rb.tilt || 0)) * .08; ctx.rotate(rb.tilt); ctx.scale(-rb.face, 1);   /* 그림 기본 방향이 반대라서 뒤집음 */   /* 12/10 사용자 지시: 가는 방향으로 좌우 반전 + 살짝 기울임 */ ctx.scale(1 + (flap - 1) * .4, flap);
    if (m.flash > 0) ctx.filter = 'brightness(1.4)';
    ctx.drawImage(img, -w / 2, -h / 2, w, h); ctx.filter = 'none';
    if (u > 0) {   /* 차징: 가운데 해골 눈이 붉게 차오름 */
      for (const [ex, ey] of EYES) { const x = -w / 2 + ex * w, y = -h / 2 + ey * h, rr = 4 + 6 * u, g = ctx.createRadialGradient(x, y, 0, x, y, rr);
        g.addColorStop(0, `rgba(255,70,40,${.95 * u})`); g.addColorStop(.45, `rgba(230,20,20,${.7 * u})`); g.addColorStop(1, 'rgba(200,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill(); }
    }
    ctx.restore();
    try {   /* 12/10 사용자 지시: 체력바 = 일반 보스와 같은 모양 (금테 + 빨강) */
      const bw = 62, bh = 9, bx = cx - bw / 2, by = cy - h / 2 - 8, fr = Math.max(0, Math.min(1, m.hp / m.maxHp));
      ctx.save(); ctx.globalAlpha = al; ctx.fillStyle = COL.ink; rr(bx - 3.5, by - 3.5, bw + 7, bh + 7, (bh + 7) / 2); ctx.fill(); ctx.fillStyle = '#f2b630'; rr(bx - 2, by - 2, bw + 4, bh + 4, (bh + 4) / 2); ctx.fill(); ctx.fillStyle = '#5a3d33'; rr(bx, by, bw, bh, bh / 2); ctx.fill();
      if (fr > 0) { rr(bx, by, bw, bh, bh / 2); ctx.clip(); ctx.fillStyle = '#e5483a'; ctx.fillRect(bx, by, Math.max(bh, bw * fr), bh); ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by + 1, Math.max(bh, bw * fr), 2); }
      ctx.restore(); } catch (e) {}
  }
  const _dm = drawMob;
  drawMob = function (m) { if (m && m.rareBalrog) return; return _dm.apply(this, arguments); };   /* 12/10 사용자 지시: 발록은 캐릭터보다 위 레이어 → drawField 끝에서 그림 */

  function drawCircle(s) {   /* 차징원: 빛나는 원이 차오름 (붉은 색) */
    const u = charge(s), fo = s.hit ? cl(1 - (s.t - CHARGE - FALL) / .25) : cl(s.t / .2); if (fo <= 0) return;
    ctx.save(); ctx.globalAlpha = fo * .9; ctx.translate(s.cx, s.cy);
    ctx.fillStyle = 'rgba(40,8,8,.25)'; ctx.beginPath(); ctx.arc(0, 0, s.R, 0, 7); ctx.fill();
    const rf = Math.max(.1, s.R * eo(s.hit ? 1 : u)), g = ctx.createRadialGradient(0, 0, rf * .2, 0, 0, rf); g.addColorStop(0, 'rgba(255,120,80,.05)'); g.addColorStop(.8, 'rgba(240,70,40,.22)'); g.addColorStop(1, 'rgba(255,110,70,.5)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rf, 0, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,150,120,.85)'; ctx.beginPath(); ctx.arc(0, 0, rf, 0, 7); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = '#e8402a'; ctx.shadowColor = 'rgba(255,60,30,.7)'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, s.R, 0, 7); ctx.stroke();
    ctx.restore();
  }
  function rock(x, y, r, rot) {   /* 코드로 그린 메테오: 검붉은 바위 + 갈라진 불빛 */
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot);
    ctx.fillStyle = '#3a1a12'; ctx.strokeStyle = '#1a0a06'; ctx.lineWidth = 3; ctx.beginPath();
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2, k = r * (.82 + .18 * Math.sin(i * 2.3)); i ? ctx.lineTo(Math.cos(a) * k, Math.sin(a) * k) : ctx.moveTo(Math.cos(a) * k, Math.sin(a) * k); }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#ff7a2a'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-r * .5, -r * .1); ctx.lineTo(-r * .05, r * .15); ctx.lineTo(r * .4, -r * .25); ctx.moveTo(-r * .05, r * .15); ctx.lineTo(r * .05, r * .55); ctx.stroke();
    ctx.restore();
  }
  function drawMeteor(s) {
    const a = s.t - CHARGE; if (a < 0) return;
    if (a < FALL) {   /* 하늘에서 비스듬히 떨어짐 + 불꼬리 */
      const k = eo(a / FALL) * .25 + (a / FALL) * .75, sx = s.cx + 160, sy = s.cy - 520, x = sx + (s.cx - sx) * k, y = sy + (s.cy - sy) * k, ang = Math.atan2(s.cy - sy, s.cx - sx);
      ctx.save(); for (let i = 6; i >= 1; i--) { const q = i * 16; ctx.globalAlpha = .1 * (7 - i); ctx.fillStyle = i > 3 ? '#e8402a' : '#ffb14a'; ctx.beginPath(); ctx.arc(x - Math.cos(ang) * q, y - Math.sin(ang) * q, 22 - i * 2, 0, 7); ctx.fill(); } ctx.restore();
      rock(x, y, 24, a * 6); return;
    }
    const b = a - FALL, fo = cl(1 - b / FADE);   /* 꽝: 한 번 퍼지는 불 고리 + 그을린 자국 */
    ctx.save(); ctx.globalAlpha = fo * .55; ctx.fillStyle = '#2a120a'; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, s.R * .8, s.R * .45, 0, 0, 7); ctx.fill();
    const rr = s.R * (.4 + .9 * eo(b / .35)); ctx.globalAlpha = cl(1 - b / .45) * .8; ctx.strokeStyle = '#ff6a2a'; ctx.lineWidth = 6 * cl(1 - b / .45) + 1; ctx.beginPath(); ctx.ellipse(s.cx, s.cy, rr, rr * .55, 0, 0, 7); ctx.stroke();
    { const fl = cl(1 - b / .3); if (fl > 0) { const gr = ctx.createRadialGradient(s.cx, s.cy, 0, s.cx, s.cy, s.R * 2.2); gr.addColorStop(0, `rgba(255,236,190,${.85 * fl})`); gr.addColorStop(.35, `rgba(255,140,50,${.55 * fl})`); gr.addColorStop(1, 'rgba(255,80,20,0)'); ctx.globalAlpha = 1; ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(s.cx, s.cy, s.R * 2.2, 0, 7); ctx.fill(); } }   /* 12/10 사용자 지시: 메테오 화광 */
    ctx.globalAlpha = fo; rock(s.cx, s.cy - 4, 20 * (1 - .4 * cl(b / FADE)), 0);
    ctx.restore();
  }
  function alarm() {   /* 12/10 사용자 지시: 워닝 효과음 - 새로 만든 사이렌 대신 게임에 있는 경고음(alarm, 위험 경고와 같은 소리)을 맥동에 맞춰 3번 */
    const sp = 1000 / 1.6 / Math.max(1, (typeof G !== 'undefined' && G && +G.speed) || 1), g0 = typeof G !== 'undefined' ? G : null;
    for (let i = 0; i < 3; i++) setTimeout(() => { try { if (typeof G !== 'undefined' && G === g0 && !G.over) SFX.play('alarm'); } catch (e) {} }, 60 + i * sp);
  }
  const RBART = new Image(); RBART.src = 'combat/rb-intro-v1.webp?v=1';
  function drawWarn() {   /* 경고: 화면 가장자리 붉은 맥동 + 가운데 띠 (빗금 흐름) + WARNING 글자. 하얀 번쩍임 없음 */
    if (typeof G === 'undefined' || !G || !G.__rbWarn || G.wb) return; const a = G.t - G.__rbWarn.at; if (a < 0 || a > WARN) return;
    const fo = Math.min(cl(a / .25), cl((WARN - a) / .35)), pu = .5 + .5 * Math.sin(a * Math.PI * 2 * 1.6 - Math.PI / 2);
    ctx.save();
    const g = ctx.createRadialGradient(W / 2, H / 2, H * .28, W / 2, H / 2, H * .62); g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, `rgba(190,10,10,${(.25 + .35 * pu) * fo})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    const art = !!G.__rbWarn.name && RBART.complete && RBART.naturalWidth;   /* 12/11 사용자 지시: 이 그림은 고대의 군주 → 군주 등장 워닝에만, 위아래로 쫀득하게 늘어나며 열림. 해골 발록은 기존 띠 그대로 */
    const el = v => v <= 0 ? 0 : v >= 1.6 ? 1 : 1 - Math.exp(-7 * v) * Math.cos(13 * v);   /* 0 → 1.2 넘쳤다가 → 0.93 → 1 (고무줄) */
    const cy = H * .42, bh = art ? Math.max(14, 330 * el(a * 2.9)) : 132, sl = art ? 1 : eo(cl(a / .3)), bw = W * sl;
    ctx.globalAlpha = fo; ctx.fillStyle = 'rgba(18,2,2,.82)'; ctx.fillRect(W / 2 - bw / 2, cy - bh / 2, bw, bh);
    if (art) { ctx.save(); ctx.beginPath(); ctx.rect(0, cy - bh / 2, W, bh); ctx.clip(); const iw = W * 1.04, ih = iw * RBART.naturalHeight / RBART.naturalWidth, sy = bh / 330, zoom = 1.06 - .06 * cl(a / WARN);
      ctx.translate(W / 2, cy); ctx.scale(zoom, zoom * (.82 + .18 * sy)); ctx.drawImage(RBART, -iw / 2, -ih / 2, iw, ih); ctx.restore();
      ctx.save(); const gg = ctx.createLinearGradient(0, cy - 30, 0, cy + 70); gg.addColorStop(0, 'rgba(18,2,2,0)'); gg.addColorStop(.5, 'rgba(18,2,2,.55)'); gg.addColorStop(1, 'rgba(18,2,2,0)'); ctx.fillStyle = gg; ctx.fillRect(0, cy - 30, W, 100); ctx.restore(); }
    ctx.save(); ctx.beginPath(); ctx.rect(W / 2 - bw / 2, cy - bh / 2, bw, 14); ctx.rect(W / 2 - bw / 2, cy + bh / 2 - 14, bw, 14); ctx.clip();
    ctx.fillStyle = '#c8191a'; ctx.fillRect(0, cy - bh / 2, W, bh); ctx.fillStyle = '#1a0404'; const off = (a * 90) % 36;
    for (let x = -60 + off; x < W + 60; x += 36) { ctx.beginPath(); ctx.moveTo(x, cy - bh / 2); ctx.lineTo(x + 18, cy - bh / 2); ctx.lineTo(x + 4, cy + bh / 2); ctx.lineTo(x - 14, cy + bh / 2); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    if (sl > .6) { const k = cl((sl - .6) / .4), sc = 1 + .25 * (1 - eo(k)); ctx.globalAlpha = fo * k; ctx.save(); ctx.translate(W / 2, cy - 12); ctx.scale(sc, sc);
      if (art) ctx.translate(0, 70 * (bh / 330));
      text('WARNING', 0, 0, 62, pu > .5 ? '#ff3b2f' : '#d81e1e', { stroke: '#1a0404', lw: 8 }); ctx.restore();
      text((G.__rbWarn.name || nm()) + ' 출현!', W / 2, cy + 38 + (art ? 70 * (bh / 330) : 0), 26, '#ffd9cf', { stroke: '#1a0404', lw: 6 }); }
    ctx.restore();
  }
  /* 12/11 사용자 지시: 발록은 나는 애 → 맨 위 레이어 (필드·유닛·이펙트 위, 데미지 숫자만 그 위). 바닥 차징원은 그대로 필드에 */
  try { const _mh = drawMergeHint; drawMergeHint = function () { try { if (typeof G !== 'undefined' && G && !G.wb) { for (const m of live()) drawBalrog(m); for (const s of casts) drawMeteor(s); } } catch (e) {} return _mh.apply(this, arguments); }; } catch (e) {}
  const _df = drawField;
  drawField = function () { let sk = 0; try { if (shake && typeof G !== 'undefined' && G) { const a = G.t - shake.at; if (a >= 0 && a < .4) { const k = shake.amp * (1 - a / .4); ctx.save(); sk = 1; ctx.translate(Math.round((Math.random() * 2 - 1) * k), Math.round((Math.random() * 2 - 1) * k)); } else shake = null; } } catch (e) {}
    let r; try { r = _df.apply(this, arguments); } finally { if (sk) { try { ctx.restore(); } catch (e) {} } } if (sk) { ctx.save(); const a = G.t - shake.at, k = shake.amp * (1 - a / .4); ctx.translate(Math.round((Math.random() * 2 - 1) * k), Math.round((Math.random() * 2 - 1) * k)); } try { if (typeof G !== 'undefined' && G && !G.wb) { for (const s of casts) drawCircle(s); } } catch (e) {} if (sk) ctx.restore(); return r; };
  if (typeof drawBanner === 'function') { const _db = drawBanner; drawBanner = function () { const on2 = typeof G !== 'undefined' && G && G.__rbWarn && !G.wb && G.t - G.__rbWarn.at >= 0 && G.t - G.__rbWarn.at <= WARN; const r = on2 ? undefined : _db.apply(this, arguments); try { drawWarn(); } catch (e) {} return r; }; }   /* 경고는 웨이브 글자·HUD 위에, 경고 중엔 웨이브 배너 안 그림 */

  API.spawnTest = () => { if (!on()) return '노말 전투 중에만'; API.force = true; if (G.__rb) G.__rb[G.wave] = null; G.__rbDone = 0; try { spawnMob({ t: 0, portal: 'top', type: 'boss', boss: true, wave: G.wave }); spawnMob({ t: 0, portal: 'bot', type: 'boss', boss: true, wave: G.wave }); } catch (e) { return e.message; } return live().length + '마리'; };
  API.live = live;
})();
