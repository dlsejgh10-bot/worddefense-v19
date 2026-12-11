/* 12/10 사용자 지시: 어려움 창 공격. 30초마다 내 유닛 있는 칸 하나에 차징원(빛나는 원이 차오름) → 속성 색 창이 날아와 꽂힘 → 그 칸 유닛 5초 기절.
   화면 흔들림 없음. 게임 시간(update) 기준이라 배속·일시정지와 맞음. 기절은 wbStun 을 같이 써서 공격이 멈추고, 축복으로 줄어든 값은 다시 늘리지 않음. */
(() => {
  'use strict';
  if (typeof update !== 'function' || typeof drawField !== 'function') return;
  const EVERY = 30, FIRST = 20, CHARGE = 2,   /* 12/10 사용자 지시: 전부 게임 시간 - 차징원 2초, 기절 5초 */ FLY = .14, STUN = 5;   /* 12/10 사용자 지시: 기절 게임 시간 10초 (2배속이면 실제 5초) */
  const cl = v => v < 0 ? 0 : v > 1 ? 1 : v, eo = v => 1 - Math.pow(1 - cl(v), 3);
  const smp = (k, g) => { try { SFX.sample(k, g * .3); } catch (e) {} };
  try { SFX.preloadSample('sniperFourth'); } catch (e) {}
    /* 12/10 사용자 지시: 사용자가 준 창 그림 사용 (1불 2물 3얼음 4번개 5바람 6땅 7독 8빛 9어둠 = ELEMS 순서). 그림은 창끝이 오른쪽 위 */
  const IMG = {}, ORDER = ['불', '물', '얼음', '번개', '바람', '땅', '독', '빛', '어둠'];
  ORDER.forEach((n, i) => { const im = new Image(); im.src = 'combat/hard-spear/spear-' + (i + 1) + '.webp'; IMG[n] = im; });
  const TIP_X = 228, TIP_Y = 12, BUTT_X = 14, BUTT_Y = 170, IMG_ANG = Math.atan2(TIP_Y - BUTT_Y, TIP_X - BUTT_X), K = .42;   /* 12/10: 크기 줄임 */
  const on = () => typeof G !== 'undefined' && G && G.hard && !G.wb && !G.over && !G.skillSandbox;
  let shots = [];
  function fire() {
    /* 12/10 사용자 지시: 창은 내 진영·울팀 둘 다 노림. 실시간 대전(온라인·친구) 상대 유닛은 그쪽 폰이 자기 창을 맞으니 여기선 로컬 AI 울팀만 */ const aiP = !!(window.WDPartnerAI && WDPartnerAI.enabled && WDPartnerAI.enabled()) || !!G.om; const cand = G.towers.filter(T => (T.side === 'me' || (aiP && T.side === 'partner')) && !T.starterCannon && !T.walk && !T.stored && !(T.wbStun > 0)); if (!cand.length) return;
    const T = cand[Math.floor(Math.random() * cand.length)], ELS = ELEMS.filter(e => e.name !== '물리'), el = (G.hardEl > 0 && ELEMS[G.hardEl]) || ELS[Math.floor(Math.random() * ELS.length)];   /* 12/10 사용자 지시: 창 속성 = 적 속성 (하드 60웨~ G.hardEl), 없으면 랜덤 */
    add(T, el); if (T.side === 'me') try { window.WDCoop && WDCoop.spear && WDCoop.spear(T.id, ELEMS.indexOf(el)); } catch (e) {}   /* 12/11 사용자 지시: 실시간 협동이면 짝 화면에도 내 유닛 창 보이게 */
  }
  function add(T, el) {
    shots.push({ T, x: T.x, y: T.y + FOOT_DY - 4,   /* 12/10 사용자 지시: 유닛 발밑 땅에 처박힘 */ cx: T.x, cy: T.y + FOOT_DY - 6, el, t: 0, ang: Math.PI / 4 });   /* 항상 왼쪽 위 → 오른쪽 아래, 45도 */
  }
  window.WDHardSpear = { remote(nid, ei) {   /* 짝이 자기 유닛에 맞은 창 → 내 화면의 짝 유닛에 같은 창 (차징부터, 기절도 같이: 짝 폰에서 그 유닛이 멈춘 것과 맞춤) */
    try { if (!on()) return; const T = G.towers.find(U => U.side === 'partner' && U.nid === nid && !U.stored); const el = ELEMS[ei | 0]; if (!T || !el || shots.some(s => s.T === T && !s.hit)) return; add(T, el); } catch (e) {} } };
  const up = update;
  update = function (dt) {
    const r = up.apply(this, arguments);
    try {   /* 12/10 버그: wbStun 은 월보 update 에서만 줄어들어서 하드에선 무한 기절이었음 → 월보가 아닐 때는 여기서 게임 시간만큼 줄임 */
      if (G && !G.wb && typeof dt === 'number' && dt > 0) for (const T of G.towers) if (T.wbStun > 0) T.wbStun = Math.max(0, T.wbStun - dt);
    } catch (e) {}
    try {
      if (on()) {
        const S = G.__spear || (G.__spear = { t: 0, next: FIRST }); const d = typeof dt === 'number' && dt > 0 ? Math.min(dt, .1) : 1 / 60;
        S.t += d; if (S.t >= S.next) { S.next += EVERY; fire(); }
        for (const s of shots) {
          s.t += d;   /* 12/10 사용자 지시: 차징·날아오기·기절 모두 게임 시간 기준 */
          if (s.hit && !(s.T.wbStun > 0) && s.end == null) s.end = s.t;
          if (!s.hit && s.t >= CHARGE + FLY) { s.hit = 1; const T = s.T; if (G.towers.includes(T)) { T.wbStun = Math.max(T.wbStun || 0, STUN);   /* 게임 기절 그대로 (표시·줄어듦·축복 감소 모두 게임이 처리) */ T.squash = .5; } smp('sniperFourth', .8); }   /* 12/10 사용자 지시: 꽂힐 때 '챡!' */
        }
        shots = shots.filter(s => (s.end == null || s.t < s.end + .4) && s.t < CHARGE + FLY + 30);   /* 기절 동안 땅에 박혀 있음 */
      } else if (shots.length) shots = [];
    } catch (e) {}
    return r;
  };
  function circle(cx, cy, r, prog, alpha, flash, col) {   /* col = 속성 색 */   /* 발록 차징원과 같은 모양 */
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(cx, cy);
    ctx.fillStyle = 'rgba(25,25,32,.22)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
    const rf = Math.max(.1, r * prog), g = ctx.createRadialGradient(0, 0, rf * .2, 0, 0, rf); g.addColorStop(0, 'rgba(255,255,255,.04)'); g.addColorStop(.8, 'rgba(240,240,246,.22)'); g.addColorStop(1, 'rgba(255,255,255,.5)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rf, 0, 7); ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.beginPath(); ctx.arc(0, 0, rf, 0, 7); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = col || 'rgba(245,245,250,.95)'; ctx.shadowColor = col || 'rgba(255,255,255,.6)'; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.stroke(); ctx.shadowBlur = 0;
    if (flash > 0) { ctx.fillStyle = `rgba(255,255,255,${flash})`; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); }
    ctx.restore();
  }
  function draw(s) {
    const t = s.t, R = (PLOTS.me.w / COLS) * .46;
    if (t < CHARGE + FLY + .25) { const fo = t < CHARGE + FLY ? cl(t / .2) : cl(1 - (t - CHARGE - FLY) / .25), u = cl(t / CHARGE); circle(s.cx, s.cy, R * (t < .3 ? .5 + .5 * eo(t / .3) : 1), eo(u), fo * .9, u > .85 && t < CHARGE + FLY ? (u - .85) / .15 * .45 : 0, s.el.color); }
    const A = IMG[s.el.name] || IMG['불'], ang = s.ang, dist = 330; if (!A.complete || !A.naturalWidth) return;
    const place = (d, rot, al) => { ctx.save(); ctx.globalAlpha = al; ctx.translate(s.x - Math.cos(ang) * d, s.y - Math.sin(ang) * d); ctx.rotate(ang - IMG_ANG + rot); ctx.drawImage(A, -TIP_X * K, -TIP_Y * K, A.naturalWidth * K, A.naturalHeight * K); ctx.restore(); };
    if (t >= CHARGE && t < CHARGE + FLY) { const k = (t - CHARGE) / FLY, d = (dist + 26) * (1 - k * k); for (let i = 3; i >= 1; i--) place(d + i * 46, 0, .14 * (4 - i)); place(d, 0, 1); }
    else if (t >= CHARGE + FLY) {   /* 땅에 처박힘: 창끝은 땅 아래로 가려짐. 기절 표시는 게임 것 그대로 */
      /* 12/10 사용자 지시: 땅에 그어짐 — 앞쪽 땅에 먼저 꽂혀 유닛 발밑까지 0.12초 동안 땅을 가르며 미끄러짐 */
      const a = t - CHARGE - FLY, fo = s.end == null ? 1 : cl(1 - (t - s.end) / .4), sl = eo(a / .12), SK = 70, c = Math.cos(ang), sn = Math.sin(ang);
      const ox = -c * SK * (1 - sl), oy = -sn * SK * (1 - sl) * .4, hx = s.x - c * SK, hy = s.y - sn * SK * .4, wob = a > .12 ? Math.sin((a - .12) * 48) * Math.exp(-7 * (a - .12)) * .1 : 0;
      { const ex = s.x + ox, ey = s.y + oy, dx = ex - hx, dy = ey - hy, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;   /* 땅이 갈라진 자국: 시작은 가늘고 창 쪽으로 갈수록 넓은 쐐기 모양, 속성 색 */
        const wedge = (w, col, al) => { ctx.globalAlpha = fo * al; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex + nx * w, ey + ny * w); ctx.lineTo(ex - nx * w, ey - ny * w); ctx.closePath(); ctx.fill(); };
        ctx.save(); wedge(5, s.el.color, .55); wedge(2.2, '#2a1c10', .7); ctx.restore(); }
      ctx.save(); ctx.translate(ox, oy); ctx.beginPath(); ctx.rect(s.x - 400, s.y - 600, 800, 600); ctx.clip(); place(-14, wob, fo); ctx.restore();
    }
  }
  const df = drawField;
  drawField = function () {
    const r = df.apply(this, arguments);
    try {
      if (on()) {
        for (const s of shots) draw(s);
      }
    } catch (e) {}
    return r;
  };
  window.WDHardSpear.fire = () => { if (on()) fire(); }; Object.defineProperty(window.WDHardSpear, 'shots', { get: () => shots.length });
})();
