/* 12/10 perf: 가벼운 상태 저장 (메인 전투 캔버스 전용).
   원인(S23 실측, 월보 몹 100): ctx.save() 한 번마다 브라우저가 상태 전체(약 0.5KB)를 새로 만든다.
   프레임당 500~800번 → 브라우저 쪽 쓰레기 초당 ~20MB → 4~5초마다 큰 메모리 정리(27~34ms 멈춤).
   (save 횟수만 2배로 늘리면 쓰레기도 35~41MB/s 로 늘어나는 것까지 확인)
   → 메인 캔버스의 save/restore 를 브라우저에 맡기지 않고, 저장 뒤 "바뀐 것만" 적어 뒀다가 restore 때 되돌린다.
     · 색·굵기·투명도 같은 값: 바뀌기 전 값을 적어 뒀다가 다시 넣음
     · 이동·확대·회전: 값을 다시 넣으면 정밀도가 깎여 이름표가 1px 밀림(실측) → 값 대신 "했던 명령"을 적어 두고
       되돌릴 때 기준 변환(setTransform)부터 같은 명령을 그대로 다시 실행 = 브라우저 안의 값이 원래와 똑같아짐
     · clip·필터·그림자 색·점선처럼 되돌리기 까다로운 것: 그 순간 진짜 save 로 바꿈(원래 동작)
   그리는 명령은 건드리지 않는다.
   이 파일은 다른 스크립트보다 먼저 실행돼야 한다(다른 코드가 원래 함수를 잡아 두기 전에 끼어들어야 가장 안쪽에 놓임).
   끄기: localStorage wd_ctxlite=0 또는 주소에 ?noctxlite. 실행 중: WDCtxLite.set(false)
   시험용: WDCtxLite.audit(true)  = 진짜 save/restore 도 같이 하면서 놓친 상태 변경이 없는지 매번 대조(느림)
           WDCtxLite.verify(true) = 변환을 되돌릴 때마다 저장 당시 값과 완전히 같은지 대조(느림) */
(() => {
  'use strict';
  if (window.WDCtxLite) return;
  const st = { save: 0, nat: 0, unkNat: 0, ovf: 0, rep: 0, repOps: 0, repMax: 0, resets: 0, vN: 0, vBad: 0, audN: 0, audBad: 0, audLeak: 0, audWhat: {} };
  const api = window.WDCtxLite = { ready: false, on: false, why: '', stats: st, attach() { return false; }, set() {}, audit() { return false; }, verify() { return false; }, info() { return { ready: false, why: api.why }; } };
  try {
    if (/[?&]noctxlite\b/.test(location.search)) { api.why = 'url'; return; }
    try { if (localStorage.getItem('wd_ctxlite') === '0') { api.why = 'localStorage'; return; } } catch (e) {}
    /* 아이폰(WKWebView)은 아직 실기 측정 전 → 안드로이드·PC 에서만 켬 (sprite-atlas 와 같은 기준) */
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) { api.why = 'ios'; return; }
    if (typeof CanvasRenderingContext2D === 'undefined') { api.why = 'no-2d'; return; }
    const P = CanvasRenderingContext2D.prototype, D = k => Object.getOwnPropertyDescriptor(P, k);
    const nSave = P.save, nRestore = P.restore, nTranslate = P.translate, nScale = P.scale, nRotate = P.rotate, nTransform = P.transform,
      nSetT = P.setTransform, nResetT = P.resetTransform, nGetT = P.getTransform, nClip = P.clip, nSetLineDash = P.setLineDash, nReset = P.reset;
    for (const f of [nSave, nRestore, nTranslate, nScale, nRotate, nTransform, nSetT, nResetT, nGetT, nClip, nSetLineDash]) if (typeof f !== 'function') { api.why = 'missing-api'; return; }
    const dFill = D('fillStyle'), dStroke = D('strokeStyle'), dFont = D('font');
    for (const d of [dFill, dStroke, dFont]) if (!d || !d.get || !d.set) { api.why = 'missing-prop'; return; }
    const gFill = dFill.get, sFill = dFill.set, gStroke = dStroke.get, sStroke = dStroke.set, gFont = dFont.get, sFont = dFont.set;
    const scv = document.createElement('canvas'); scv.width = scv.height = 1; const scx = scv.getContext('2d');   /* 색·글꼴 문자열이 유효한지 확인하는 용도 */
    if (!scx) { api.why = 'no-scratch'; return; }

    /* ---- 상태 ---- */
    let MAIN = null, MAINCV = null, on = false, want = false, aud = false, vfy = false, offDepth = 0;
    let depth = 0, mask = 0, mark = 0, nat = 0, logN = 0, cap = 64, chk = 0;
    let lvMask = new Int32Array(cap), lvMark = new Int32Array(cap), lvNat = new Uint8Array(cap);
    let LB = new Int32Array(cap), LN = new Int32Array(cap), LF = new Uint8Array(cap);   /* 단계별: 저장 당시 변환 기록의 위치(기준, 끝)와 표시 */
    const logI = [], logV = [], audStack = [], VS = [];
    let curFill = '#000000', curStroke = '#000000', curFont = '10px sans-serif';   /* 마지막으로 넣은 값 그대로 (되돌릴 때 같은 값을 다시 넣음) */
    const KF = 1, KS = 2, KFONT = 3, BT = 1, BF = 2, BS = 4, BFONT = 8;
    const GETU = [], SETU = [], NAMEU = [];   /* 읽은 값을 그대로 다시 넣으면 정확히 같은 상태가 되는 속성들 */
    const grow = () => {
      const n = cap * 2, cp = (A, o) => { const t = new A(n); t.set(o); return t; };
      lvMask = cp(Int32Array, lvMask); lvMark = cp(Int32Array, lvMark); lvNat = cp(Uint8Array, lvNat); LB = cp(Int32Array, LB); LN = cp(Int32Array, LN); LF = cp(Uint8Array, LF); cap = n;
    };

    /* ---- 변환 기록: 마지막 기준(setTransform/resetTransform) + 그 뒤에 한 명령들. 되돌릴 때 이대로 다시 실행 ---- */
    const MAXCH = 12, OPMAX = 8192;   /* 기준 뒤 명령이 이보다 길어지면 기록을 포기(unk) → 그 구간은 진짜 save 사용 */
    let opCap = 256, opT = new Uint8Array(opCap), opA = new Float64Array(opCap * 6), opN = 0, baseI = 0, unk = true;
    const growOps = () => { const t = new Uint8Array(opCap * 2), a2 = new Float64Array(opCap * 12); t.set(opT); a2.set(opA); opT = t; opA = a2; opCap *= 2; };
    const pushBase = (A, B, C, Dd, E, F) => {
      if (depth === 0) opN = 0;   /* 저장된 단계가 없으면 예전 기록은 필요 없음 */
      else if (opN >= OPMAX) { unk = true; st.ovf++; return; }   /* restore 없이 save 만 쌓이는 경우 기록이 끝없이 늘지 않게: 이후 구간은 진짜 save 사용 */
      if (opN === opCap) growOps();
      const o = opN * 6; opT[opN] = 0; opA[o] = A; opA[o + 1] = B; opA[o + 2] = C; opA[o + 3] = Dd; opA[o + 4] = E; opA[o + 5] = F; baseI = opN++; unk = false;
    };
    const push2 = (t, x, y) => {
      if (unk) return; if (opN - baseI >= MAXCH || opN >= OPMAX) { unk = true; return; }
      if (opN === opCap) growOps();
      const o = opN * 6; opT[opN++] = t; opA[o] = x; opA[o + 1] = y;
    };
    const push6 = (t, A, B, C, Dd, E, F) => {
      if (unk) return; if (opN - baseI >= MAXCH || opN >= OPMAX) { unk = true; return; }
      if (opN === opCap) growOps();
      const o = opN * 6; opT[opN++] = t; opA[o] = A; opA[o + 1] = B; opA[o + 2] = C; opA[o + 3] = Dd; opA[o + 4] = E; opA[o + 5] = F;
    };
    const replay = self => {
      for (let i = baseI; i < opN; i++) {
        const o = i * 6;
        switch (opT[i]) {
          case 0: nSetT.call(self, opA[o], opA[o + 1], opA[o + 2], opA[o + 3], opA[o + 4], opA[o + 5]); break;
          case 1: nTranslate.call(self, opA[o], opA[o + 1]); break;
          case 2: nScale.call(self, opA[o], opA[o + 1]); break;
          case 3: nRotate.call(self, opA[o]); break;
          default: nTransform.call(self, opA[o], opA[o + 1], opA[o + 2], opA[o + 3], opA[o + 4], opA[o + 5]);
        }
      }
      const n = opN - baseI; st.rep++; st.repOps += n; if (n > st.repMax) st.repMax = n;
    };
    const realize = self => { if (nat === 0) { nat = 1; st.nat++; if (!aud) nSave.call(self); } };
    /* 이 단계에서 변환을 처음 바꾸기 직전에 호출: 되돌아갈 위치를 적어 둠 */
    const recT = self => {
      mask |= BT; let fl = unk ? 1 : 0;
      if (aud || nat !== 0) fl |= 2;                                   /* 이미 진짜 save 가 걸려 있음 → 진짜 restore 가 변환도 되돌림 */
      else if (unk) { realize(self); st.unkNat++; fl |= 2; }           /* 기록이 없는 구간 → 진짜 save */
      else if (vfy || (++chk & 511) === 0) { VS[depth] = nGetT.call(self); fl |= 4; }   /* 가끔(시험 땐 매번) 되돌린 값이 정확한지 확인 */
      LF[depth] = fl; LB[depth] = baseI; LN[depth] = opN;
    };
    const verifyT = self => {
      const m = nGetT.call(self), s = VS[depth]; VS[depth] = null; st.vN++;
      if (!s || m.a !== s.a || m.b !== s.b || m.c !== s.c || m.d !== s.d || m.e !== s.e || m.f !== s.f) { st.vBad++; if (!vfy && st.vBad >= 3) want = false; }   /* 어긋남이 반복되면 이 기능을 끔(원래 방식으로) */
    };
    const resetAll = known => {   /* known: 브라우저가 상태를 처음으로 돌린 경우(캔버스 크기 변경·reset()) = 변환이 확실히 기본값 */
      depth = 0; mask = 0; mark = 0; nat = 0; logN = 0; logI.length = 0; logV.length = 0; audStack.length = 0; VS.length = 0; offDepth = 0; st.resets++;
      opN = 0; baseI = 0; unk = true;
      if (!MAIN) return;
      try {
        curFill = gFill.call(MAIN); curStroke = gStroke.call(MAIN); curFont = gFont.call(MAIN);
        const m = nGetT.call(MAIN); if (known || (m.a === 1 && m.b === 0 && m.c === 0 && m.d === 1 && m.e === 0 && m.f === 0)) pushBase(1, 0, 0, 1, 0, 0);
      } catch (err) {}
    };
    const hardReset = () => resetAll(true);

    /* 넣은 값이 실제로 받아들여지는 값인지(색·글꼴 문자열) 한 번만 확인해 둠. 틀린 값은 브라우저가 무시하므로 그땐 읽은 값으로 되돌림 */
    const vcol = new Map(), vfont = new Map();
    const okColor = v => {
      if (typeof v !== 'string') return (typeof CanvasGradient !== 'undefined' && v instanceof CanvasGradient) || (typeof CanvasPattern !== 'undefined' && v instanceof CanvasPattern);
      let r = vcol.get(v); if (r !== undefined) return r;
      sFill.call(scx, '#010203'); sFill.call(scx, v); r = gFill.call(scx) !== '#010203';
      if (!r) { sFill.call(scx, '#040506'); sFill.call(scx, v); r = gFill.call(scx) !== '#040506'; }
      if (vcol.size >= 4096) vcol.clear(); vcol.set(v, r); return r;
    };
    const okFont = v => {
      if (typeof v !== 'string') return false;
      let r = vfont.get(v); if (r !== undefined) return r;
      sFont.call(scx, '11px serif'); const s1 = gFont.call(scx); sFont.call(scx, v); r = gFont.call(scx) !== s1;
      if (!r) { sFont.call(scx, '12px serif'); const s2 = gFont.call(scx); sFont.call(scx, v); r = gFont.call(scx) !== s2; }
      if (vfont.size >= 1024) vfont.clear(); vfont.set(v, r); return r;
    };

    /* ---- 검사 모드: 진짜 save/restore 를 그대로 하면서, 가벼운 방식이 놓친 변경이 없는지 대조 ---- */
    const ALLG = [], ALLN = [];
    const note = (k, n) => { st.audWhat[k + ':' + n] = (st.audWhat[k + ':' + n] || 0) + 1; };
    const ser = (kind, v) => { if (typeof v !== 'string') return v; if (kind === KFONT) { sFont.call(scx, '11px serif'); sFont.call(scx, v); return gFont.call(scx); } sFill.call(scx, '#010203'); sFill.call(scx, v); return gFill.call(scx); };
    const audSnap = () => { const s = new Array(ALLG.length + 1); for (let i = 0; i < ALLG.length; i++) s[i] = ALLG[i].call(MAIN); s[ALLG.length] = nGetT.call(MAIN); return s; };
    const audCheck = () => {
      const s = audStack.pop(); if (!s) return; st.audN++;
      const logged = new Map(); for (let i = logN - 1; i >= mark; i--) { const k = logI[i]; logged.set(k === KF ? 'fillStyle' : k === KS ? 'strokeStyle' : k === KFONT ? 'font' : NAMEU[k], [k, logV[i]]); }
      for (let i = 0; i < ALLG.length; i++) {
        const name = ALLN[i], cur = ALLG[i].call(MAIN), L = logged.get(name);
        if (L) { const pv = L[0] === KF || L[0] === KS ? ser(KF, L[1]) : L[0] === KFONT ? ser(KFONT, L[1]) : L[1]; if (pv !== s[i]) { st.audBad++; note('bad', name); } }
        else if (cur !== s[i] && !nat) {
          if ((name === 'letterSpacing' || name === 'wordSpacing') && s[i] === '0px' && cur === '') continue;   /* 크롬 특성: 진짜 save 뒤엔 이 값이 '' 로 읽힘(검사 모드에서만 생김) */
          st.audLeak++; note('leak', Object.keys(st.audWhat).length < 40 ? name + ' ' + String(s[i]).slice(0, 24) + ' > ' + String(cur).slice(0, 24) : name);   /* 적어 두지 않았는데 값이 달라짐 = 끼어들지 못한 변경 */
        }
      }
      if (!(mask & BT)) { const m = nGetT.call(MAIN), t = s[ALLG.length]; if (m.a !== t.a || m.b !== t.b || m.c !== t.c || m.d !== t.d || m.e !== t.e || m.f !== t.f) { st.audLeak++; note('leak', 'transform'); } }
    };

    /* ---- save / restore ---- */
    P.save = function () {
      if (this !== MAIN) return nSave.call(this);
      if (on !== want && (on ? depth === 0 : offDepth === 0)) { on = want; api.on = on; if (on) resetAll(false); }
      if (!on) { offDepth++; return nSave.call(this); }
      if (depth + 2 >= cap) grow();
      lvMask[depth] = mask; lvMark[depth] = mark; lvNat[depth] = nat; depth++; mask = 0; mark = logN; nat = 0; st.save++;
      if (aud) { audStack.push(audSnap()); nSave.call(this); }
    };
    P.restore = function () {
      if (this !== MAIN) return nRestore.call(this);
      if (!on) { if (offDepth > 0) offDepth--; return nRestore.call(this); }
      if (depth === 0) return nRestore.call(this);
      if (aud) { audCheck(); nRestore.call(this); } else if (nat !== 0) nRestore.call(this);
      for (let i = logN - 1; i >= mark; i--) {
        const k = logI[i], v = logV[i]; logV[i] = undefined;
        if (k === KF) { curFill = v; if (!aud) sFill.call(this, v); } else if (k === KS) { curStroke = v; if (!aud) sStroke.call(this, v); } else if (k === KFONT) { curFont = v; if (!aud) sFont.call(this, v); } else if (!aud) SETU[k].call(this, v);
      }
      logN = mark;
      if (mask & BT) {
        const fl = LF[depth]; baseI = LB[depth]; opN = LN[depth]; unk = (fl & 1) !== 0;
        if ((fl & 2) === 0) { replay(this); if (fl & 4) verifyT(this); }
      }
      depth--; mask = lvMask[depth]; mark = lvMark[depth]; nat = lvNat[depth];
    };

    /* ---- 변환: 원래 함수를 그대로 부르고, 한 명령을 적어 둠 (숫자가 아닌 값은 브라우저가 무시하므로 적지 않음) ---- */
    P.translate = function (x, y) {
      if (this !== MAIN || !on || arguments.length < 2) return nTranslate.apply(this, arguments);
      x = +x; y = +y;
      if (depth !== 0 && (mask & BT) === 0) recT(this);
      nTranslate.call(this, x, y);
      if (x - x === 0 && y - y === 0 && (x !== 0 || y !== 0)) push2(1, x, y);
    };
    P.scale = function (x, y) {
      if (this !== MAIN || !on || arguments.length < 2) return nScale.apply(this, arguments);
      x = +x; y = +y;
      if (depth !== 0 && (mask & BT) === 0) recT(this);
      nScale.call(this, x, y);
      if (x - x === 0 && y - y === 0 && (x !== 1 || y !== 1)) push2(2, x, y);
    };
    P.rotate = function (ang) {
      if (this !== MAIN || !on || arguments.length < 1) return nRotate.apply(this, arguments);
      ang = +ang;
      if (depth !== 0 && (mask & BT) === 0) recT(this);
      nRotate.call(this, ang);
      if (ang - ang === 0 && ang !== 0) push2(3, ang, 0);
    };
    P.transform = function (A, B, C, Dd, E, F) {
      if (this !== MAIN || !on || arguments.length < 6) return nTransform.apply(this, arguments);
      A = +A; B = +B; C = +C; Dd = +Dd; E = +E; F = +F;
      if (depth !== 0 && (mask & BT) === 0) recT(this);
      nTransform.call(this, A, B, C, Dd, E, F);
      if (A - A === 0 && B - B === 0 && C - C === 0 && Dd - Dd === 0 && E - E === 0 && F - F === 0) push6(4, A, B, C, Dd, E, F);
    };
    P.setTransform = function (A, B, C, Dd, E, F) {
      if (this !== MAIN || !on) return nSetT.apply(this, arguments);
      if (arguments.length >= 6) {
        A = +A; B = +B; C = +C; Dd = +Dd; E = +E; F = +F;
        if (depth !== 0 && (mask & BT) === 0) recT(this);
        nSetT.call(this, A, B, C, Dd, E, F);
        if (A - A === 0 && B - B === 0 && C - C === 0 && Dd - Dd === 0 && E - E === 0 && F - F === 0) pushBase(A, B, C, Dd, E, F);
      } else {
        if (depth !== 0 && (mask & BT) === 0) recT(this);
        nSetT.apply(this, arguments);
        if (arguments.length === 0) pushBase(1, 0, 0, 1, 0, 0); else unk = true;   /* 행렬 객체를 넘긴 경우: 실제로 적용됐는지 알 수 없으니 이 구간은 기록 포기 */
      }
    };
    P.resetTransform = function () {
      if (this !== MAIN || !on) return nResetT.call(this);
      if (depth !== 0 && (mask & BT) === 0) recT(this);
      nResetT.call(this); pushBase(1, 0, 0, 1, 0, 0);
    };

    /* ---- 색·글꼴: 넣은 값을 기억해 두고 되돌릴 때 같은 값을 다시 넣음 ---- */
    Object.defineProperty(P, 'fillStyle', { configurable: true, enumerable: dFill.enumerable, get: gFill, set(v) {
      if (this === MAIN && on) { if (depth !== 0 && (mask & BF) === 0) { mask |= BF; logI[logN] = KF; logV[logN++] = okColor(curFill) ? curFill : gFill.call(this); } curFill = v; }
      sFill.call(this, v);
    } });
    Object.defineProperty(P, 'strokeStyle', { configurable: true, enumerable: dStroke.enumerable, get: gStroke, set(v) {
      if (this === MAIN && on) { if (depth !== 0 && (mask & BS) === 0) { mask |= BS; logI[logN] = KS; logV[logN++] = okColor(curStroke) ? curStroke : gStroke.call(this); } curStroke = v; }
      sStroke.call(this, v);
    } });
    Object.defineProperty(P, 'font', { configurable: true, enumerable: dFont.enumerable, get: gFont, set(v) {
      if (this === MAIN && on) { if (depth !== 0 && (mask & BFONT) === 0) { mask |= BFONT; logI[logN] = KFONT; logV[logN++] = okFont(curFont) ? curFont : gFont.call(this); } curFont = v; }
      sFont.call(this, v);
    } });

    /* ---- 읽은 값을 그대로 다시 넣으면 되는 속성 ---- */
    const known = new Set(['fillStyle', 'strokeStyle', 'font']);
    let idx = 4, bit = 16;
    for (const name of ['globalAlpha', 'globalCompositeOperation', 'lineWidth', 'lineCap', 'lineJoin', 'miterLimit', 'lineDashOffset', 'shadowBlur', 'shadowOffsetX', 'shadowOffsetY', 'textAlign', 'textBaseline', 'imageSmoothingEnabled', 'imageSmoothingQuality']) {
      const dd = D(name); known.add(name); if (!dd || !dd.get || !dd.set) continue;
      const g = dd.get, s = dd.set, k = idx++, bb = bit; bit <<= 1; GETU[k] = g; SETU[k] = s; NAMEU[k] = name;
      Object.defineProperty(P, name, { configurable: true, enumerable: dd.enumerable, get: g, set(v) {
        if (this === MAIN && on && depth !== 0 && (mask & bb) === 0) {
          const previous = g.call(this);
          if (Object.is(previous, v)) return;
          mask |= bb; logI[logN] = k; logV[logN++] = previous;
        }
        s.call(this, v);
      } });
    }
    /* ---- 나머지 상태 속성 전부(그림자 색, 필터, 글자 간격 등 + 앞으로 생길 것): 바꾸는 순간 진짜 save 로 전환 ---- */
    for (const name of Object.getOwnPropertyNames(P)) {
      const dd = D(name); if (!dd || !dd.set || !dd.get || known.has(name)) continue;
      const s = dd.set;
      Object.defineProperty(P, name, { configurable: true, enumerable: dd.enumerable, get: dd.get, set(v) {
        if (this === MAIN && on && depth !== 0) {
          // A literal 'none' is independent of font size and CSS resolution.
          if (name === 'filter' && nat === 0 && v === 'none' && dd.get.call(this) === 'none') return;
          realize(this);
        }
        s.call(this, v);
      } });
    }
    for (const name of Object.getOwnPropertyNames(P)) { const dd = D(name); if (dd && dd.get && dd.set) { ALLG.push(dd.get); ALLN.push(name); } }
    P.clip = function () { if (this === MAIN && on && depth !== 0) realize(this); return nClip.apply(this, arguments); };
    P.setLineDash = function () { if (this === MAIN && on && depth !== 0) realize(this); return nSetLineDash.apply(this, arguments); };
    for (const name of ['beginLayer', 'endLayer']) { const fn = P[name]; if (typeof fn === 'function') P[name] = function () { if (this === MAIN && on && depth !== 0) realize(this); return fn.apply(this, arguments); }; }
    if (typeof nReset === 'function') P.reset = function () { const r = nReset.apply(this, arguments); if (this === MAIN) hardReset(); return r; };
    const HP = HTMLCanvasElement.prototype;
    for (const k of ['width', 'height']) {   /* 크기를 다시 넣으면(같은 값이어도) 상태가 처음으로 돌아감 */
      const dd = Object.getOwnPropertyDescriptor(HP, k); if (!dd || !dd.set) continue;
      Object.defineProperty(HP, k, { configurable: true, enumerable: dd.enumerable, get: dd.get, set(v) { dd.set.call(this, v); if (this === MAINCV) hardReset(); } });
    }

    api.ready = true;
    api.attach = function (cx, canvas) {
      if (MAIN || !cx || !canvas || cx.canvas !== canvas) return false;
      MAIN = cx; MAINCV = canvas; resetAll(false); on = want = true; api.on = true;
      try { canvas.addEventListener('contextlost', hardReset); canvas.addEventListener('contextrestored', hardReset); } catch (err) {}
      return true;
    };
    api.set = v => { want = !!v; };
    api.audit = v => { if (depth === 0) { aud = !!v; audStack.length = 0; } return aud; };
    api.verify = v => { vfy = !!v; return vfy; };
    api.info = () => ({ ready: true, on, want, aud, vfy, depth, logN, offDepth, chain: opN - baseI, unk, stats: st });
  } catch (err) { api.why = 'error:' + (err && err.message); }
})();
