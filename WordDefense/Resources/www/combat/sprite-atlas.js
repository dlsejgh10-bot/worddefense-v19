/* 12/09 perf: 전투 화면 그림 모음판(아틀라스).
   원인(S23 실측, 몹 130 + 유닛 30): 한 프레임에 작은 그림(캔버스) ~520장을 서로 다른 그림에서 그림 → GPU 가 그림마다 바꿔 끼우느라 느림.
   (같은 횟수를 그림 1장으로 그리면 27→46fps, drawImage 를 다 빼면 58fps)
   → 256px 이하 작은 캔버스는 2048 판에 한 번 복사해 두고, 그 판에서 잘라 그림. 그림 픽셀은 그대로(1:1 복사, 가장자리는 가장자리 색을 늘려 채움).

   12/10 다시 만듦 (S23 실측):
   1) 판은 1장만. 브라우저는 한 프레임에 쓰는 그림 용량이 32MB 를 넘으면 그 자리에서 그리기를 끊어 보내는데(2048 판 1장 = 16MB),
      판이 2~3장이 되면 판을 번갈아 쓸 때마다 끊겨서 오히려 느려짐(시험: 3장 번갈아 600번 = 프레임당 218번 끊김, 12fps).
   2) 줄여/키워/뒤집어/돌려 그리는 그림도 판에서 그림(몹 그림 = 2배로 만들어 두고 절반으로 그림 → 예전엔 전부 판 밖이었음).
      가장자리 4px + 칸을 4px 단위로 맞춰서 절반으로 줄여도 옆 칸 색이 안 섞임. 0.45배보다 더 작게 줄이는 그림은 가벼운 모드(WDLITE)에서만.
   3) 판에 넣는 복사는 그리는 도중이 아니라 프레임 사이에 몰아서(한 번에 최대 48장). 도중에 판을 고치면 그리기가 끊김.
      판이 꽉 차서 못 들어간 그림이 많아지면(10초에 한 번까지) 판을 비우고 자주 그리는 그림부터 다시 채움.
   4) 아주 큰 사진(<img>, 예: 1254x1254)을 작게 그리는 경우 미리 줄여 둔 작은 그림으로 그림(그릴 크기의 1~2배, 화질 high).
      원본 그대로면 그릴 때마다 6MB 짜리가 프레임 용량에 잡힘.
   끄기: localStorage wd_atlas=0 또는 주소에 ?noatlas  (2번만: wd_atlas_sc=0, 4번만: wd_atlas_red=0) */
(() => {
  try {
    if (typeof ctx === 'undefined' || typeof cv === 'undefined' || !ctx || !cv) return;
    if (/[?&]noatlas\b/.test(location.search)) return;
    try { if (localStorage.getItem('wd_atlas') === '0') return; } catch (e) {}
    /* 아이폰(WKWebView)은 아직 실기 측정 전 → 안드로이드에서만 켬 */
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    if (ios) return;

    const P = CanvasRenderingContext2D.prototype, C = ctx, main = cv;
    const raw = P.drawImage;   /* 감싸기 전 원래 함수 (판 복사·메인 그리기용) */
    /* 화면 밖 캔버스의 내용이 바뀌면 버전 +1 (메인 화면 ctx 는 원래 함수 그대로 → 추가 비용 없음) */
    for (const k of ['drawImage', 'fillRect', 'fill', 'stroke', 'fillText', 'strokeText', 'clearRect', 'putImageData', 'strokeRect', 'reset']) {
      const f = P[k]; if (typeof f !== 'function') continue;
      P[k] = function () { const c = this.canvas; if (c && c !== main) c.__wdV = (c.__wdV | 0) + 1; return f.apply(this, arguments); };
      if (!Object.prototype.hasOwnProperty.call(C, k)) C[k] = f;
    }
    const HP = HTMLCanvasElement.prototype;
    for (const k of ['width', 'height']) {   /* 크기를 다시 넣으면(같은 값이어도) 내용이 지워짐 */
      const d = Object.getOwnPropertyDescriptor(HP, k); if (!d || !d.set) continue;
      Object.defineProperty(HP, k, { configurable: true, enumerable: d.enumerable, get: d.get, set(v) { this.__wdV = (this.__wdV | 0) + 1; d.set.call(this, v); } });
    }

    const orig = C.drawImage;
    const PS = 2048, PAD = 4, MAXS = 256;
    const SC_MIN = 0.45;      /* 이 배율 이상이면 화질 그대로 판에서 그림 */
    const PUT_MAX = 48;       /* 프레임 사이에 한 번에 복사하는 최대 장수 */
    const RED_MIN = 128 * 128;/* 이보다 작은 사진은 미리 줄여 두지 않음 */
    const ls = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
    let enabled = true, scaledOn = ls('wd_atlas_sc') !== '0', redOn = ls('wd_atlas_red') !== '0';

    const pages = [], PG = new WeakSet();
    let page = null, pageY = 0, gen = 0; const shelves = new Map();
    let frameNo = 0, win = 0, winStart = 0, winHit = 0, winFull = 0, lastReset = -600, isFull = false;
    const map = new WeakMap(); let pend = [];
    const st = { hit: 0, miss: 0, copy: 0, skip: 0, reset: 0, sc: 0, wait: 0, dyn: 0, red: 0 };

    function alloc(w, h) {
      if (!page) { const c = document.createElement('canvas'); c.width = PS; c.height = PS; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; page = { c, g }; pages.push(page); PG.add(c); }
      /* 칸 크기·자리를 4px(세로는 16px) 단위로: 절반·1/4 축소판에서도 칸 경계가 픽셀 경계와 맞음 */
      const W = (w + PAD * 2 + 3) & ~3, HB = (h + PAD * 2 + 15) & ~15;
      let s = shelves.get(HB);
      if (!s || s.x + W > PS) { if (pageY + HB > PS) return null; s = { x: 0, y: pageY }; pageY += HB; shelves.set(HB, s); }
      const r = { x: s.x + PAD, y: s.y + PAD }; s.x += W; return r;
    }
    function put(e, im) {
      const g = page.g, x = e.x, y = e.y, w = e.w, h = e.h;
      g.clearRect(x - PAD, y - PAD, w + PAD * 2, h + PAD * 2);
      raw.call(g, im, x, y);
      /* 가장자리: 가장자리 줄을 늘려 채움 (원래 그림을 그릴 때 바깥은 가장자리 색으로 처리되는 것과 같게) */
      raw.call(g, im, 0, 0, 1, h, x - PAD, y, PAD, h);
      raw.call(g, im, w - 1, 0, 1, h, x + w, y, PAD, h);
      raw.call(g, im, 0, 0, w, 1, x, y - PAD, w, PAD);
      raw.call(g, im, 0, h - 1, w, 1, x, y + h, w, PAD);
      raw.call(g, im, 0, 0, 1, 1, x - PAD, y - PAD, PAD, PAD);
      raw.call(g, im, w - 1, 0, 1, 1, x + w, y - PAD, PAD, PAD);
      raw.call(g, im, 0, h - 1, 1, 1, x - PAD, y + h, PAD, PAD);
      raw.call(g, im, w - 1, h - 1, 1, 1, x + w, y + h, PAD, PAD);
    }
    function resetPage() {
      if (page) page.g.clearRect(0, 0, PS, PS);
      shelves.clear(); pageY = 0; gen++; isFull = false; lastReset = frameNo; st.reset++;
    }
    /* 판에 있으면 그 칸, 없으면 null(이번엔 원래대로 그리고 프레임 사이에 넣음) */
    function slot(im, w, h) {
      let e = map.get(im);
      if (!e) { e = { x: 0, y: 0, w: 0, h: 0, v: 0, gen: -1, n: 0, win: -1, q: false, bad: 0, wait: 0, dyn: 0, full: false }; map.set(im, e); }
      if (e.win !== win) { e.win = win; e.n = 0; }
      e.n++;
      if (e.gen === gen && e.w === w && e.h === h) {
        if (e.v === (im.__wdV | 0)) { e.bad = 0; st.hit++; winHit++; return e; }
        if (frameNo < e.dyn) return null;
        if (!e.q) {
          if (++e.bad >= 3) { e.bad = 0; e.dyn = frameNo + 600; st.dyn++; return null; }   /* 계속 다시 그려지는 그림은 한동안 판에서 뺌 */
          e.q = true; pend.push(im);
        }
        return null;
      }
      if (frameNo < e.dyn) return null;
      if (frameNo < e.wait) { if (e.full) winFull++; return null; }
      if (!e.q) { e.q = true; pend.push(im); }
      return null;
    }
    /* 12/10 perf: 로비(전투 아님)에서는 판에 올릴 그림이 없음 → 매 프레임 돌지 않고 0.25초에 한 번만 확인.
       어떤 루프든 매 프레임 돌면, 화면이 가만히 있어도 브라우저가 프레임마다 움직이는 요소 스타일을 다시 계산함 (S23 유물 탭 프레임당 약 3ms) */
    const inLobby = () => { try { const w = document.getElementById('wdl'); return !!w && !w.hidden; } catch (e) { return false; } };
    function tick() {
      if (!pend.length && inLobby()) { setTimeout(tick, 250); return; }
      requestAnimationFrame(tick); frameNo++;
      try {
        if (pend.length) {
          const list = pend; pend = [];
          if (list.length > PUT_MAX) list.sort((a, b) => map.get(b).n - map.get(a).n);   /* 자주 그리는 그림부터 */
          let puts = 0;
          for (const im of list) {
            const e = map.get(im); e.q = false; e.full = false;
            if (!enabled || puts >= PUT_MAX) continue;   /* 남은 것은 다음에 그릴 때 다시 줄 섬 */
            const w = im.width, h = im.height; if (!w || !h || w > MAXS || h > MAXS) continue;
            if (e.gen === gen && e.w === w && e.h === h) { put(e, im); e.v = im.__wdV | 0; st.copy++; puts++; continue; }
            const s = alloc(w, h);
            if (!s) { e.wait = frameNo + 30; e.full = true; isFull = true; continue; }
            e.x = s.x; e.y = s.y; e.w = w; e.h = h; e.gen = gen; put(e, im); e.v = im.__wdV | 0; st.miss++; puts++;
          }
        }
        if (frameNo - winStart >= 120) {
          /* 판이 꽉 차서 판 밖으로 그린 횟수가 20% 를 넘으면 비우고 다시 채움 (10초에 한 번까지) */
          if (isFull && winFull > 0.25 * winHit && frameNo - lastReset >= 600) resetPage();
          winStart = frameNo; win++; winHit = 0; winFull = 0;
        }
      } catch (e) {}
    }
    requestAnimationFrame(tick);

    /* 큰 사진을 작게 그릴 때 쓰는 미리 줄인 그림: 단계 k = 원본의 1/2^k */
    const RED = new WeakMap(), LIS = new WeakSet();
    function reduced(im, nw, nh, k) {
      let r = RED.get(im);
      if (!r) { r = []; RED.set(im, r); if (!LIS.has(im)) { LIS.add(im); try { im.addEventListener('load', () => { RED.delete(im); }); } catch (e) {} } }
      let c = r[k];
      if (c === undefined) {
        try {
          const cw = Math.max(1, Math.ceil(nw / (1 << k))), ch = Math.max(1, Math.ceil(nh / (1 << k)));
          c = document.createElement('canvas'); c.width = cw; c.height = ch;
          const g = c.getContext('2d'); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
          raw.call(g, im, 0, 0, nw, nh, 0, 0, cw, ch);
        } catch (e) { c = null; }
        r[k] = c;
      }
      return c;
    }

    function draw(im, a, b, c, d, e, f, g, h) {
      const n = arguments.length;
      if (!enabled || (n !== 3 && n !== 5 && n !== 9)) return orig.apply(this, arguments);
      if (im instanceof HTMLCanvasElement) {
        if (im === main || PG.has(im)) { st.skip++; return orig.apply(this, arguments); }
        const w = im.width, hh = im.height;
        if (!w || !hh || w > MAXS || hh > MAXS) { st.skip++; return orig.apply(this, arguments); }
        /* 원본 밖을 잘라 그리는 경우(브라우저가 잘라 맞춤)는 원래대로 */
        if (n === 9 && !(a >= 0 && b >= 0 && c > 0 && d > 0 && a + c <= w + 1e-6 && b + d <= hh + 1e-6)) { st.skip++; return orig.apply(this, arguments); }
        const m = this.getTransform(), sw = n === 9 ? c : w, sh = n === 9 ? d : hh, dw = n === 3 ? w : n === 5 ? c : g, dh = n === 3 ? hh : n === 5 ? d : h;
        const rot = m.b !== 0 || m.c !== 0;
        let lowQ = false, sc = false;
        if (rot || Math.abs(m.a * dw - sw) > 1e-3 || Math.abs(m.d * dh - sh) > 1e-3) {
          /* 화면에서 1:1 이 아닌 그림: 화질 high 는 축소판(밉맵)을 쓰므로 가장자리 여유가 닿는 배율까지만 */
          if (!scaledOn || !(dw > 0 && dh > 0)) { st.skip++; return orig.apply(this, arguments); }
          const rx = (rot ? Math.hypot(m.a, m.b) : Math.abs(m.a)) * dw / sw, ry = (rot ? Math.hypot(m.c, m.d) : Math.abs(m.d)) * dh / sh;
          if (!(rx >= SC_MIN && ry >= SC_MIN)) {
            if (!window.WDLITE || !(rx > 0 && ry > 0)) { st.skip++; return orig.apply(this, arguments); }
            lowQ = this.imageSmoothingEnabled && this.imageSmoothingQuality !== 'low';   /* 아주 작게 줄이는 그림(빛 번짐 등)은 가벼운 모드에서만: 축소판을 안 쓰는 화질로 그려 옆 칸 색 섞임 없음 */
          }
          sc = true;
        }
        const s = slot(im, w, hh);
        if (!s) { st.wait++; return orig.apply(this, arguments); }
        if (sc) st.sc++;
        const pc = page.c;
        if (lowQ) {
          const q = this.imageSmoothingQuality; this.imageSmoothingQuality = 'low';
          try { if (n === 3) raw.call(this, pc, s.x, s.y, w, hh, a, b, w, hh); else if (n === 5) raw.call(this, pc, s.x, s.y, w, hh, a, b, c, d); else raw.call(this, pc, s.x + a, s.y + b, c, d, e, f, g, h); }
          finally { this.imageSmoothingQuality = q; }
          return;
        }
        if (n === 3) return raw.call(this, pc, s.x, s.y, w, hh, a, b, w, hh);
        if (n === 5) return raw.call(this, pc, s.x, s.y, w, hh, a, b, c, d);
        return raw.call(this, pc, s.x + a, s.y + b, c, d, e, f, g, h);
      }
      if (redOn && im instanceof HTMLImageElement && im.complete) {
        const nw = im.naturalWidth, nh = im.naturalHeight;
        if (nw * nh >= RED_MIN) {
          const sx = n === 9 ? a : 0, sy = n === 9 ? b : 0, sw = n === 9 ? c : nw, sh = n === 9 ? d : nh;
          const dx = n === 9 ? e : a, dy = n === 9 ? f : b, dw = n === 3 ? nw : n === 5 ? c : g, dh = n === 3 ? nh : n === 5 ? d : h;
          if (sw > 0 && sh > 0 && dw > 0 && dh > 0 && sx >= 0 && sy >= 0 && sx + sw <= nw && sy + sh <= nh) {
            const m = this.getTransform();
            const r = Math.max(Math.hypot(m.a, m.b) * dw / sw, Math.hypot(m.c, m.d) * dh / sh);
            if (r > 0 && r <= 0.5) {
              const rc = reduced(im, nw, nh, Math.min(6, Math.floor(-Math.log2(r))));
              if (rc) { st.red++; const fx = rc.width / nw, fy = rc.height / nh; return draw.call(this, rc, sx * fx, sy * fy, sw * fx, sh * fy, dx, dy, dw, dh); }
            }
          }
        }
      }
      st.skip++; return orig.apply(this, arguments);
    }
    C.drawImage = draw;
    window.WDSpriteAtlas = {
      stats: st, pages,
      info() { return { enabled, scaledOn, redOn, gen, frameNo, usedPx: pageY * PS, full: isFull, pend: pend.length, winHit, winFull, st: Object.assign({}, st) }; },
      enable(v) { if (v !== undefined) enabled = !!v; return enabled; },
      off() { enabled = false; },
      scaled(v) { if (v !== undefined) scaledOn = !!v; return scaledOn; },
      reduce(v) { if (v !== undefined) redOn = !!v; return redOn; },
      reset() { resetPage(); },
    };
  } catch (e) {}
})();
