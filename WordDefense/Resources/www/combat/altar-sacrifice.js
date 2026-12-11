/* 12/10 하드 제물: 50웨이브 전까지 내 유닛을 눌러 '바친다' 버튼으로 제단에 바침.
   점수제: 2글자 1점 · 3글자 4점 · 4글자 10점 · 5글자 33점, 100점 채우면 50웨이브 보스가 제물보스로 안 바뀜.
   (동네주민 첫 하드 판에서는 WDOM.sacrifice() 가 막음) 맵 제단 그림은 사용자 PNG 받으면 넣음. */
(() => {
  'use strict';
  /* 12/10 점수제 (사용자 지시): 2글자 1점 · 3글자 4점 · 4글자 10점 · 5글자 33점, 100점 채우면 완료. 아무 글자 수로나 채울 수 있음 */
  const PTS = { 2: 1, 3: 4, 4: 10, 5: 33 }   /* 12/10 사용자 지시: 4글자 12→10, 5글자 36→33 */, GOAL = 100, NEED = PTS;
  const sac = () => G.sac || (G.sac = { pts: 0 });
  const pts = () => { try { return (G && G.sac && G.sac.pts) | 0; } catch (e) { return 0; } };
  const done = () => pts() >= GOAL;
  const recalc = s => { s.pts = Math.min(GOAL, (s.mine | 0) + (s.part | 0) + (s.ai | 0)); };   /* 12/11: 점수 = 내 것 + 짝(실시간) 것 + 로컬 AI 짝 것 */
  const open = () => !!(typeof G !== 'undefined' && G && G.hard && !G.wb && !G.over && (G.wave | 0) < 50 && !G.mobs.some(m => m.boss && (m.wave | 0) >= 50));
  const lenOf = T => T.len || [...(T.word || '')].length;
  function visible(T) { return !!(T && open() && G.selTower === T && T.side === 'me' && !T.starterCannon && NEED[lenOf(T)] && !T.stored && !T.walk && !T._adios && G.towers.includes(T)); }
  function rect(T) {
    const RP = window.WDRoyalPotential; let b;
    if (RP && RP.buttonRect) b = RP.buttonRect(T); else { const w = Math.min(160, Math.max(132, PLOTS[T.side].w / COLS + 16)); b = { x: T.x - w / 2, y: T.y + FOOT_DY + 36, w, h: 52 }; }
    const roy = RP && RP.unlocked && ROLES[T.role]?.key === 'merchant' && RP.unlocked(T);   /* 상인은 배팅 버튼 아래에 */
    return { x: b.x, y: b.y + (roy ? 58 : 0), w: b.w, h: b.h };
  }
  function ok(T) { return !done() && !!PTS[lenOf(T)] && !T.fuse && !(T.wbStun > 0); }
  function drawBtn(T) {
    const b = rect(T), on = ok(T);
    if (!window.__wdDrawBtnC?.(ctx, on ? 'purple' : 'gray', b.x, b.y, b.w, b.h)) panel(b.x, b.y, b.w, b.h, { r: 7, lw: 2, fill: on ? '#8a4dd6' : '#9b9079', stroke: '#3c2260' });
    const fs = 17, st = { stroke: '#2a1640', lw: 2.5 };
    text('제물로 바치기', b.x + b.w / 2, b.y + b.h / 2, fs, '#fbf2ff', st);   /* 12/10 '바친다 0/4' 가 헷갈려서 → 개수는 제단 창에서 */
  }
  function tap(p) {
    if (typeof G === 'undefined' || !G || G.over || G.storageOpen || G.settingsOpen) return false;
    if (altarHit(p)) { altarPop(); return true; }   /* 12/10 제단 누르면 창 */
    const T = G.selTower; if (!visible(T)) return false;
    if (typeof infoRect === 'function' && inR(p, infoRect(T))) return false;
    const q = fzS(p); if (!inR(q, rect(T))) return false;
    if (!ok(T)) { SFX.play('click'); return true; }
    if (window.WDOM && window.WDOM.sacrifice && window.WDOM.sacrifice() === false) { G.selTower = null; return true; }   /* 동네주민: 제물 금지 */
    const L = lenOf(T), s = sac(), x = T.x, y = T.y, add = PTS[L];
    removeTower(T); s.mine = (s.mine | 0) + add; recalc(s); G.selTower = null; try { window.WDCoop && WDCoop.altar && WDCoop.altar(s.mine); } catch (e) {}   /* 12/11 사용자 지시: 친구·온라인 판 = 내 제물 점수를 짝 폰에도 보냄 (양쪽 점수 합이 같아야 50웨 보스가 같음) */
    FLY.push({ T, x0: x, y0: y, t0: performance.now() });   /* 12/10 바치면 제단으로 쫀득하게 빨려 들어감 + '으아아~~' */
    try { SFX.play('sacFly'); } catch (e) {}
    if (done() && !G.sacDone) { G.sacDone = 1; try { const nm = (window.WD_ALTAR_BOSS || {}).name || '심연의 발록', lc = nm.charCodeAt(nm.length - 1); floatText(360, 640, '제물 완료! ' + nm + ((lc >= 0xAC00 && lc <= 0xD7A3 && (lc - 0xAC00) % 28) ? '이' : '가') + ' 잠들었어요', '#e8d2ff'); } catch (e) {} }
    return true;
  }
  /* 12/10 제물 날아가기: 0~0.14초 움찔(납작) → 0.14~0.62초 포물선으로 제단까지 쭉 늘어나며 날아가 작아짐 → 제단이 쫀득하게 출렁 */
  const FLY = []; let altarBoing = -9;
  const ease = v => v < 0 ? 0 : v > 1 ? 1 : v;
  const SAC_LINE = { 1: '하찮은 제물이군..', 2: '하찮은 제물이군..', 3: '조금 낫군..', 4: '제법이다..', 5: '훌륭한 제물이다!', 6: '최고의 제물이다!!' };   /* 12/11 사용자 지시: 제물 받을 때 제단 대사 = 글자수마다 다름 */
  let altSay = null;
  /* 12/11 사용자 지시: 제물 하나 바칠 때마다 골드 500 드랍 (판 평균 약 5천), 대신 하드 골드 수입 전체 10% 감소 */
  const SAC_GOLD = 500, HARD_GOLD_MUL = .9; let sacPay = false;
  if (typeof addGold === 'function') { const _ag = addGold; addGold = function (g, x, y, size) { if (!sacPay && g > 0 && typeof G !== 'undefined' && G && G.hard && !G.wb) g *= HARD_GOLD_MUL; return _ag.call(this, g, x, y, size); }; }
  function drawFly() {
    const now = performance.now();
    for (let i = FLY.length - 1; i >= 0; i--) {
      const f = FLY[i], t = (now - f.t0) / 1000;
      if (t > .62) { FLY.splice(i, 1); altarBoing = now; { const n = Math.max(1, Math.min(6, (f.T && (f.T.len || (f.T.word || '').length)) | 0)); altSay = { msg: SAC_LINE[n] || SAC_LINE[2], t0: now }; } try { sacPay = true; addGold(SAC_GOLD, ALT.x, ALT.y - 20, 26); } catch (e) {} sacPay = false; try { SFX.play('sacGulp'); } catch (e) {} continue; }
      let x = f.x0, y = f.y0, sx = 1, sy = 1, sc = 1;
      if (t < .14) { const k = Math.sin(t / .14 * Math.PI); sx = 1 + .22 * k; sy = 1 - .2 * k; }
      else {
        const u = ease((t - .14) / .48), e = u * u * (3 - 2 * u), tx = ALT.x, ty = ALT.y - 8;
        x = f.x0 + (tx - f.x0) * e; y = f.y0 + (ty - f.y0) * e - Math.sin(u * Math.PI) * 120;
        const st = Math.sin(u * Math.PI); sx = 1 - .28 * st; sy = 1 + .38 * st; sc = 1 - .85 * u * u;
      }
      ctx.save(); ctx.translate(x, y); ctx.scale(sx * sc, sy * sc);
      try { drawTower(f.T, 0, 0, 1, false, true); } catch (e) {}
      ctx.restore();
      if (t < .5) { const a = t < .4 ? 1 : 1 - (t - .4) / .1; ctx.save(); ctx.globalAlpha = a; text('으아아~~', x, y - 86 * Math.max(.5, sc), 20, '#fff', { stroke: '#2a1640', lw: 4 }); ctx.restore(); }
    }
  }
  const oldField = drawField;
  drawField = function () {
    const r = oldField.apply(this, arguments);
    try { const T = G?.selTower; if (visible(T) || FLY.length) { ctx.save(); if (FLY.length) drawFly();   /* 12/10 drawField 는 이미 줌(FZ) 안에서 불림 → 줌 두 번 걸던 것 뺌 (날아가는 위치·버튼 위치 맞춤) */ if (visible(T)) drawBtn(T); ctx.restore(); } } catch (e) {}
    return r;
  };
  /* 12/10 맵 제단 그림 (임시 그림, combat/altar/altar.png 파일만 바꾸면 됨). 하드 50웨 전까지 오른쪽 길 가운데에 바닥 장식으로 */
  try { SFX.preloadSample('maryongRoarWeak'); } catch (e) {}
  const AIMG = new Image(); AIMG.src = (window.WD_ALTAR_BOSS||{}).altar || 'combat/altar/altar.png';
  const ALT = { s: 104, x: 360, get y() { try { return ROAD.top - 12; } catch (e) { return 354; } }   /* 12/11 사용자 지시: 상대 진영 길목(맨 위 길 가운데) */ };   /* 12/11 사용자 지시: 맨 아래 길 가운데 (길 기준이라 화면 비율 바뀌어도 같은 자리). 보스 소환 위치는 따로(altar-boss.js) 그대로 */   /* 12/11 사용자 지시: 오른쪽 가운데 세 갈래 길목 (길 위치 기준이라 화면 비율 바뀌어도 같은 자리) */   /* 12/11: 새벽에 정한 자리(폰 화면 기준 306 = 위 길보다 60 위)를 판 기준으로. 짧은 화면은 판이 위로 올라가 제단이 상대 판을 덮던 문제. 너무 짧으면 웨이브 바에 안 가리는 204에서 멈춤 */   /* 12/11 사용자 지시: 살짝 크게 (88→104) */   /* 12/11 사용자 지시: 살짝 내림 (292→306) */   /* 12/10 사용자 지시: 위쪽 웨이브 바 바로 아래 가운데 */
  const BAR = { v: 0, vel: 0, tg: 0, pop: 0, t: 0 };   /* 12/10 사용자 지시: 가운데 아래 (아래 길 한가운데) */
  if (typeof drawGround10 === 'function') {
    const oldGround = drawGround10;
    drawGround10 = function () {
      const r = oldGround.apply(this, arguments);
      try {
        if (G && G.hard && !G.wb && (G.wave | 0) < 50 && AIMG.complete && AIMG.naturalWidth) {
          const s = ALT.s, d = done();
          if (d && !G.__altFullAt) G.__altFullAt = performance.now(); if (!d) G.__altFullAt = 0;
          const ft = d ? (performance.now() - G.__altFullAt) / 1000 : 0, gk = d ? Math.min(1, ft / 1.2) : 0;   /* 12/11 사용자 지시: 다 줬을 때 연출 = 1.2초 동안 색이 빠지며 마지막 숨 내쉬고 굳음 + '봉인' 도장 */
          if (gk > 0 && !AIMG.__gray) { try { const c = document.createElement('canvas'); c.width = AIMG.naturalWidth; c.height = AIMG.naturalHeight; const g2 = c.getContext('2d'); g2.filter = 'grayscale(1) brightness(.85)'; g2.drawImage(AIMG, 0, 0); AIMG.__gray = c; } catch (e) { AIMG.__gray = AIMG; } }   /* 12/11 렉: 매 프레임 필터 대신 흑백 그림 한 번만 만들어 둠 */
          ctx.save();   /* 12/11 사용자 지시: 제물 다 주면 흑백 + 숨쉬기 멈춤 (예전 보라 빛 대신) */
          const t = performance.now() / 1000, br = d ? (ft < 1.2 ? -Math.sin(Math.min(1, ft / 1.2) * Math.PI) * 1.6 : 0) : Math.sin(t * 2 * Math.PI / 2.4), bt = (performance.now() - altarBoing) / 1000, bo = bt < .5 ? Math.exp(-bt * 7) * Math.sin(bt * 30) : 0, sy = 1 + .035 * br - .16 * bo, sx = 1 - .015 * br + .14 * bo;   /* + 제물 들어오면 쫀득 출렁 */   /* 12/10 숨쉬기: 2.4초 주기, 발(아래) 기준으로 살짝 부풀었다 줄었다 */
          ctx.translate(ALT.x, ALT.y + s / 2); ctx.scale(sx, sy); if (gk < 1) ctx.drawImage(AIMG, -s / 2, -s, s, s); if (gk > 0 && AIMG.__gray) { ctx.globalAlpha = gk; ctx.drawImage(AIMG.__gray, -s / 2, -s, s, s); } ctx.restore();
          if (d && ft > .9 && ft < 4.5 && typeof text === 'function') { const k = ft - .9, sc2 = k < .18 ? 1.7 - .7 * (k / .18) : 1, al = Math.min(1, k / .12, (4.5 - ft) / .5);
            ctx.save(); ctx.globalAlpha = al; ctx.translate(ALT.x, ALT.y - s * .45); ctx.rotate(-.18); ctx.scale(sc2, sc2); ctx.lineWidth = 4; ctx.strokeStyle = '#c0392b'; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(-46, -20, 92, 40, 6); else ctx.rect(-46, -20, 92, 40); ctx.stroke();
            text('봉인', 0, 1, 26, '#c0392b', { stroke: null, lw: 0 }); ctx.restore(); }
          { const tg = pts() / GOAL, nw = performance.now(), dt = Math.min(.05, (nw - (BAR.t || nw)) / 1000); BAR.t = nw;   /* 12/10 쫀득하게 차오름: 스프링으로 살짝 넘쳤다 돌아옴 + 바가 통통 */
            if (tg > BAR.tg + 1e-6) BAR.pop = 1; BAR.tg = tg; BAR.vel += (tg - BAR.v) * 120 * dt; BAR.vel *= Math.pow(.0009, dt); BAR.v += BAR.vel * dt; if (Math.abs(tg - BAR.v) < .0005 && Math.abs(BAR.vel) < .001) { BAR.v = tg; BAR.vel = 0; } BAR.pop = Math.max(0, BAR.pop - dt * 2.5);
            const g = Math.max(0, Math.min(1.08, BAR.v)) * GOAL, pp = Math.sin((1 - BAR.pop) * Math.PI * 3) * BAR.pop, bw = 84 * (1 + .1 * pp), bh = 14 * (1 - .18 * pp), bx = ALT.x - bw / 2, by = ALT.y + s / 2 - 6 + (14 - bh) / 2;   /* 12/11 사용자 지시: 제단과 바 간격 줄임 (+4 → -6) */   /* 12/10 제단 밑 진행도 바 (점수 / 100) */
            ctx.save(); ctx.fillStyle = '#0b111b'; ctx.fillRect(bx - 2, by - 2, bw + 4, bh + 4); ctx.fillStyle = '#25303f'; ctx.fillRect(bx, by, bw, bh);
            ctx.fillStyle = g >= GOAL ? '#ffd23f' : '#9ad64b'; ctx.fillRect(bx, by, bw * Math.min(1, g / GOAL), bh); ctx.restore(); }
          /* 12/11 사용자 지시: 가끔 말풍선 '제물을 바쳐라..' (1분마다 3.2초, 제물 다 모으면 안 뜸) */
          const sayBub = (msg, al) => { ctx.save(); ctx.globalAlpha = Math.max(0, al); ctx.font = typeof canvasFont === 'function' ? canvasFont(18) : '700 18px sans-serif'; const w2 = Math.min(330, ctx.measureText(msg).width + 26), x2 = Math.max(8, Math.min(W - w2 - 8, ALT.x - w2 / 2)), y2 = ALT.y - s / 2 - 44;
            ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x2, y2, w2, 34, 10); else ctx.rect(x2, y2, w2, 34); ctx.fillStyle = '#33353c'; ctx.fill();
            const tl = Math.max(x2 + 15, Math.min(x2 + w2 - 15, ALT.x)); ctx.beginPath(); ctx.moveTo(tl - 5, y2 + 33); ctx.lineTo(tl, y2 + 41); ctx.lineTo(tl + 5, y2 + 33); ctx.fill();
            text(msg, x2 + w2 / 2, y2 + 17, 18, '#fff', { stroke: null, lw: 0 }); ctx.restore(); };
          const fullOn = d;   /* 12/11 사용자 지시: 다 줬으면 말풍선 안 띄움 */
          if (!fullOn && altSay && typeof text === 'function') { const c = (performance.now() - altSay.t0) / 1000; if (c < 2.6) sayBub(altSay.msg, Math.min(1, c / .15, (2.6 - c) / .3)); else altSay = null; }
          if (!d && !altSay) { const c = (performance.now() / 1000) % 60, on = c < 3.2;   /* 12/11 사용자 지시: 1분 간격 */
            if (on && typeof text === 'function') { const al = Math.min(1, c / .2, (3.2 - c) / .2);   /* 12/11 사용자 지시: 흰 말풍선 말고 병사 말풍선 모양 (짙은 회색 + 흰 글씨, maryong/castle-guards.js) */
              ctx.save(); ctx.font = typeof canvasFont === 'function' ? canvasFont(18) : '700 18px sans-serif'; const msg = '제물을 바쳐라..', w2 = Math.min(310, ctx.measureText(msg).width + 26), tx2 = ALT.x, x2 = Math.max(8, Math.min(W - w2 - 8, tx2 - w2 / 2)), y2 = ALT.y - s / 2 - 44;
              ctx.globalAlpha = Math.max(0, al); ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x2, y2, w2, 34, 10); else ctx.rect(x2, y2, w2, 34); ctx.fillStyle = '#33353c'; ctx.fill();
              const tl = Math.max(x2 + 15, Math.min(x2 + w2 - 15, tx2)); ctx.beginPath(); ctx.moveTo(tl - 5, y2 + 33); ctx.lineTo(tl, y2 + 41); ctx.lineTo(tl + 5, y2 + 33); ctx.fill();
              text(msg, x2 + w2 / 2, y2 + 17, 18, '#fff', { stroke: null, lw: 0 }); ctx.restore(); } }
        }
      } catch (e) {}
      return r;
    };
  }
  /* 12/10 제단 누르면 제단 창 (사용자와 만든 시안: 영웅 상세 창 틀 + 보스 그림 + 뱃지 + 스토리 + 글자별 진행 막대) */
  const ALT_CSS = `
 .alt .hr-range{display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 60%,#5a1f2a,#1a0f1c 75%)!important}
 .alt .hr-range{overflow:hidden}
 .alt .hr-range img{height:100%;max-width:100%;width:auto;object-fit:contain;position:static!important;transform:scale(1.1) translateY(4%)!important}   /* 12/11 사용자 지시: 일러 확대하되 옆은 안 잘리게 */
 .alt .hr-range{position:relative}
 .alt .alt-bdg{display:flex;justify-content:center;gap:calc(6*var(--u));margin:calc(6*var(--u)) 0 0}
 .alt .alt-bdg .wbx-traits{display:flex;gap:calc(6*var(--u))}
 .alt .alt-bdg .wbx-traits button{width:calc(40*var(--u));height:calc(40*var(--u))}
 .alt .alt-bdg .alt-el{display:grid;place-items:center;height:calc(26*var(--u));padding:0 calc(10*var(--u));background:#6f7682;border:calc(2*var(--u)) solid #1a1d24;border-radius:calc(4*var(--u));box-shadow:none;font:400 calc(13*var(--u))/1 var(--fd);color:#fff;-webkit-text-stroke:calc(2.6*var(--u)) #1a1d24;paint-order:stroke fill}
 .alt-nm{text-align:center;font:400 calc(20*var(--u))/1.1 var(--fd);color:#2b1e14;margin:calc(4*var(--u)) 0 0}
 .alt-st{text-align:center;font:400 calc(13*var(--u))/1.45 var(--fd);color:#5c4a3a;margin:calc(4*var(--u)) 0 calc(8*var(--u))}
 .alt-pips{display:flex;gap:calc(5*var(--u));margin-left:auto}
 .alt-pips i{width:calc(18*var(--u));height:calc(18*var(--u));border-radius:calc(5*var(--u));background:#0f1a33;border:calc(2*var(--u)) solid #3d5488;box-sizing:border-box}
 .alt-pips i.on{background:#ffd23f;border-color:#fff3b0}
 .alt .hr-row .hr-rl{font-size:calc(15*var(--u))!important}
 .alt-done .hr-rc{color:#ffd23f!important}
 .alt-cards{display:grid;grid-template-columns:1fr 1fr;gap:calc(8*var(--u));margin:0 calc(4*var(--u)) calc(10*var(--u))}
 .alt-card{background:#1d2a4d;border:calc(3*var(--u)) solid #0d1530;border-radius:calc(12*var(--u));box-shadow:inset 0 0 0 calc(2*var(--u)) #3d5488;padding:calc(8*var(--u)) 0;text-align:center;color:#fff}
 .alt-card small{display:block;font:400 calc(13*var(--u))/1 var(--fd);color:#b9c7ee}
 .alt-card b{display:block;font:400 calc(26*var(--u))/1.2 var(--fd);-webkit-text-stroke:calc(3*var(--u)) #000;paint-order:stroke fill}
 .alt-card.done b{color:#ffd23f}
 .alt-bar{position:relative;flex:1;height:calc(20*var(--u));margin-left:calc(10*var(--u));background:#25303f;border:calc(2*var(--u)) solid #0b111b;border-radius:calc(3*var(--u));overflow:hidden}
 .alt-bar i{position:absolute;left:0;top:0;bottom:0;background:#9ad64b}
 .alt-bar span{position:relative;display:block;text-align:center;font:400 calc(13*var(--u))/calc(18*var(--u)) var(--fd);color:#fff;-webkit-text-stroke:calc(2.6*var(--u)) #000;paint-order:stroke fill}
 .alt .alt-done .alt-bar i{background:#ffd23f}
 .alt .hr-row{display:flex!important;align-items:center}
 #alt-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}
 #alt-ov .hr-pan{width:calc(340*var(--u));max-width:94vw}
 #alt-ov .hr-stats-extra .hr-row{margin:calc(3*var(--u)) 0;background:none!important;padding:0 calc(10*var(--u))!important;left:auto!important;right:auto!important}
 #alt-ov .hr-stats-extra .hr-rl{flex:0 0 calc(84*var(--u))!important;width:calc(84*var(--u))!important}
 #alt-ov .hr-stats-extra{border-radius:calc(6*var(--u))!important;box-shadow:none!important;background:#1c2a3f!important}
 #alt-ov .alt-big .alt-bar{height:calc(26*var(--u))}
 #alt-ov .alt-big .alt-bar span{line-height:calc(22*var(--u));font-size:calc(15*var(--u))}
 #alt-ov .hr-stats-extra .alt-row{position:relative!important;top:auto!important;bottom:auto!important;height:calc(30*var(--u))!important}
 .alt-pts{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(4*var(--u));margin:calc(8*var(--u)) calc(4*var(--u)) calc(2*var(--u))}
 .alt-pts span{display:flex;flex-direction:column;align-items:center;gap:calc(3*var(--u));background:#2a3a55;border-radius:calc(4*var(--u));padding:calc(5*var(--u)) 0;font:400 calc(14*var(--u))/1 var(--fd);color:#ffd23f}
 .alt-pts b{font-weight:400;font-size:calc(12*var(--u));color:#c9d4e8}
 .alt-warn{text-align:center;color:#c0392b;font:400 calc(15*var(--u))/1.2 var(--fd);margin:calc(10*var(--u)) 0 calc(6*var(--u))}
 `;
  function altarPop() {
    if (!document.getElementById('alt-css')) { const c = document.createElement('style'); c.id = 'alt-css'; c.textContent = ALT_CSS.replace(/(^|\})\s*#alt-ov/g, '$1#wdl #alt-ov') + '#wdl.alt-only{display:block!important;background:none!important}#wdl.alt-only>:not(#alt-ov){display:none!important}'; document.head.appendChild(c); }
    const host = document.getElementById('wdl'); if (!host) return;   /* 전투 중엔 로비(#wdl)가 숨겨져 있음 → 창이 떠 있는 동안만 #wdl 을 켜고 창 말고 다 숨김 (영웅 창 틀 스타일이 #wdl 아래에 있어서) */
    const lobbyHidden = getComputedStyle(host).display === 'none'; if (lobbyHidden) host.classList.add('alt-only');
    document.getElementById('alt-ov')?.remove();
    const g = pts(), rows = `<div class="hr-row alt-row alt-big ${g >= GOAL ? 'alt-done' : ''}"><span class="hr-rl">제물 점수</span><div class="alt-bar"><i style="width:${g / GOAL * 100}%"></i><span>${g} / ${GOAL}</span></div></div><div class="alt-pts">${Object.keys(PTS).map(l => `<span><b>${l}글자</b>${PTS[l]}점</span>`).join('')}</div>`;
    const ov = document.createElement('div'); ov.id = 'alt-ov';
    ov.innerHTML = `<div class="modal panel ppm hr-pan hr-in alt"><div class="mbody"><div class="hr-top"><b class="hr-title">봉인된 제단</b><button class="wd-x" aria-label="닫기"><svg class="ic"><use href="#i-close"></use></svg></button></div><div class="hr-range"><img src="${(window.WD_ALTAR_BOSS||{}).boss || 'combat/altar/altar-boss.png'}" alt=""${done() ? ' style="filter:grayscale(1)"' : ''}></div>
      <div class="hr-sheet"><div class="alt-nm">${(window.WD_ALTAR_BOSS||{}).name || ''}</div><div class="alt-bdg"><span class="alt-el">무속성</span><span class="alt-el" style="background:#8a5a2e">CC 면역</span><span class="alt-el" style="background:#7a3d5c">체퍼뎀 면역</span></div>
      <div class="alt-st">왕국을 무너뜨리고 봉인된 고대의 군주.<br>제물이 부족하면 봉인을 깨고<br>모든 것을 짓밟는다.</div>
      <div class="hr-stats hr-stats-extra">${rows}</div><div class="alt-warn">${done() ? '제물 완료! ' + ((window.WD_ALTAR_BOSS || {}).name || '군주') + '가 잠들었다…' : (() => { const L = Math.max(0, 50 - ((typeof G !== 'undefined' && G && G.wave) | 0)); return L > 0 ? '⏳ ' + ((window.WD_ALTAR_BOSS || {}).name || '군주') + ' 강림까지 ' + L + '웨이브!' : '⚠ 이번 웨이브에 ' + ((window.WD_ALTAR_BOSS || {}).name || '군주') + '가 온다!'; })()}</div></div></div></div>`;
    host.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.wd-x')) { ov.remove(); host.classList.remove('alt-only'); } });
    try { SFX.sample('maryongRoarWeak', .5); } catch (e) {}   /* 12/10 제단 누르면 발록 포효 (제물보스와 같은 소리, 작게) */
  }
  function altarHit(p) {
    if (!(G && G.hard && !G.wb && (G.wave | 0) < 50)) return false;
    const q = typeof fzS === 'function' ? fzS(p) : p, h = ALT.s / 2;
    return q.x >= ALT.x - h && q.x <= ALT.x + h && q.y >= ALT.y - h && q.y <= ALT.y + h;
  }
  /* 12/10 사용자 지시: 월보 보스 특성 창도 발록 창과 같은 모양. o = { title, img, name, badges:[[글, 색]], story } */
  function bossCard(o) {
    if (!document.getElementById('alt-css')) { const c = document.createElement('style'); c.id = 'alt-css'; c.textContent = ALT_CSS.replace(/(^|\})\s*#alt-ov/g, '$1#wdl #alt-ov') + '#wdl.alt-only{display:block!important;background:none!important}#wdl.alt-only>:not(#alt-ov){display:none!important}'; document.head.appendChild(c); }
    const host = document.getElementById('wdl'); if (!host) return;
    document.getElementById('alt-ov')?.remove();
    const esc = v => String(v == null ? '' : v).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    if (!document.getElementById('wbc-css')) { const c = document.createElement('style'); c.id = 'wbc-css'; c.textContent = '#wdl #alt-ov.wbc .alt-bdg{flex-wrap:wrap;gap:calc(5*var(--u))}#wdl #alt-ov.wbc .alt-bdg .alt-el{white-space:nowrap;padding:0 calc(8*var(--u))}#wdl #alt-ov.wbc .hr-range{overflow:hidden}#wdl #alt-ov.wbc .hr-range img{height:100%;transform:scale(2.4) translateY(16%)!important;transform-origin:50% 50%}'; document.head.appendChild(c); }
    const ov = document.createElement('div'); ov.id = 'alt-ov'; ov.className = 'wbc';
    ov.innerHTML = `<div class="modal panel ppm hr-pan hr-in alt"><div class="mbody"><div class="hr-top"><b class="hr-title">${esc(o.title)}</b><button class="wd-x" aria-label="닫기"><svg class="ic"><use href="#i-close"></use></svg></button></div><div class="hr-range"${o.bg ? ` style="background:${o.bg}!important"` : ''}>${o.img ? `<img src="${esc(o.img)}" alt="">` : ''}</div>
      <div class="hr-sheet"><div class="alt-nm">${esc(o.name)}</div><div class="alt-bdg">${(o.badges || []).map(([t, c]) => `<span class="alt-el"${c ? ` style="background:${c}"` : ''}>${esc(t)}</span>`).join('')}</div>
      ${o.story ? `<div class="alt-st">${o.story}</div>` : ''}</div></div></div>`;
    host.appendChild(ov); ov.addEventListener('click', e => { if (e.target === ov || e.target.closest('.wd-x')) ov.remove(); });
    return ov;
  }
  /* 12/10 사용자 지시: 하드 일반 울팀(로컬 AI 짝, G.aiProf)도 제물을 바침. 판마다 목표 50~60점.
   40~48웨이브 사이에 4초마다 1마리씩, 자기 진형에 꼭 필요한 유닛(WDPartnerAI.keep)·대포·상인은 빼고 작은 글자부터 */
const AI_EVERY = 4;
function aiSacStep() {
  if (!G || !G.hard || G.wb || G.over || !G.aiProf || !open()) return;
  const w = G.wave | 0; if (w < 40 || w > 48) return;   /* 12/10 사용자 지시: 처음부터 바치지 말 것 → 40~48웨이브(보스 직전)에만 */
  const s = sac(); if (s.aiGoal == null) s.aiGoal = 50 + Math.floor(Math.random() * 11);
  const left = s.aiGoal - (s.ai | 0); if (left <= 0 || done()) return;
  if (G.t < (s.aiNext || 0)) return; s.aiNext = G.t + AI_EVERY;
  const keep = window.WDPartnerAI && WDPartnerAI.keep;
  const cand = G.towers.filter(T => T.side === 'partner' && !T.starterCannon && ROLES[T.role].type !== 'gold' && PTS[lenOf(T)] && !T.stored && !T.walk && !T.fuse && !(T.wbStun > 0) && !(keep && keep(T)));
  if (!cand.length) return;
  /* 남은 점수를 넘지 않는 것 중 가장 큰 것, 없으면 가장 작은 것 */
  cand.sort((a, b) => PTS[lenOf(b)] - PTS[lenOf(a)]);
  const T = cand.find(T => PTS[lenOf(T)] <= left) || cand[cand.length - 1];
  const add = Math.min(left, PTS[lenOf(T)]), x = T.x, y = T.y;
  removeTower(T); s.ai = (s.ai | 0) + add; recalc(s);
  FLY.push({ T, x0: x, y0: y, t0: performance.now() });
  try { SFX.play('sacFly'); } catch (e) {}
  if (done() && !G.sacDone) { G.sacDone = 1; try { const nm = (window.WD_ALTAR_BOSS || {}).name || '심연의 발록', lc = nm.charCodeAt(nm.length - 1); floatText(360, 640, '제물 완료! ' + nm + ((lc >= 0xAC00 && lc <= 0xD7A3 && (lc - 0xAC00) % 28) ? '이' : '가') + ' 잠들었어요', '#e8d2ff'); } catch (e) {} }
}
{ const _u = update; update = function () { const r = _u.apply(this, arguments); try { aiSacStep(); } catch (e) {} return r; }; }
function remote(n) {   /* 12/11: 짝이 보낸 '짝이 지금까지 바친 점수' (누적값이라 늦게·두 번 와도 같음) */
  try { if (!G || !G.hard || G.wb || G.over) return; const s = sac(); n = Math.max(0, Math.min(GOAL, n | 0)); if (n <= (s.part | 0)) return; s.part = n; recalc(s);
    if (done() && !G.sacDone) { G.sacDone = 1; const nm = (window.WD_ALTAR_BOSS || {}).name || '심연의 발록', lc = nm.charCodeAt(nm.length - 1); floatText(360, 640, '제물 완료! ' + nm + ((lc >= 0xAC00 && lc <= 0xD7A3 && (lc - 0xAC00) % 28) ? '이' : '가') + ' 잠들었어요', '#e8d2ff'); } } catch (e) {}
}
window.WDAltarSac = { NEED, PTS, GOAL, pop: altarPop, bossCard, tap, done, visible, remote, progress: () => (G && G.sac) || null };
})();
