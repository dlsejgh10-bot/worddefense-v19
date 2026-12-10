/* 끊김 기록기 (숨김): 화면이 순간 멈춘 때만 기록한다. 평소 비용 0 (long-animation-frame 관측기만 사용, 미지원 기기는 가벼운 rAF 간격 검사).
   보기: 로비에서 로고 자리(상단 중앙)를 4초 안에 8번 탭 → 기록 창(복사 버튼). 기록은 이 기기 localStorage 에만 남고 서버로 보내지 않는다. */
(function () {
  if (window.WDStutter) return;
  const KEY = 'wd_stutter_log', MAX = 60, MIN_MS = 70;
  let buf = [];
  try { buf = JSON.parse(localStorage.getItem(KEY) || '[]'); if (!Array.isArray(buf)) buf = []; } catch (e) { buf = []; }
  let act = '', actT = 0, saveT = 0, lastRec = 0;
  function mark(n) { act = n; actT = performance.now(); }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(buf.slice(-MAX))); } catch (e) {} }
  function ctx() {
    const o = {};
    try { if (typeof G !== 'undefined' && G) { o.w = G.wave; o.tw = G.towers ? G.towers.length : 0; o.mb = G.mobs ? G.mobs.length : 0; } } catch (e) {}
    try { const g = window.__wdLastGo; if (g && performance.now() - (g.at || 0) < 2000) o.go = g.r + ' js' + g.ms + 'ms' + (g.rebuilt ? ' rebuilt' : ''); } catch (e) {}
    try { if (performance.memory) o.mem = Math.round(performance.memory.usedJSHeapSize / 1048576); } catch (e) {}
    return o;
  }
  function rec(d, extra) {
    const now = performance.now(), e = Object.assign({ at: new Date().toISOString().slice(5, 19), ms: Math.round(d) }, ctx(), extra || {});
    if (act && now - actT < 1500) e.act = act + ' ' + Math.round(now - actT) + 'ms전';
    lastRec = now; buf.push(e); if (buf.length > MAX) buf.shift();
    if (now - saveT > 1500) { saveT = now; save(); } else { clearTimeout(rec._t); rec._t = setTimeout(save, 1600); }
  }
  /* 사용자 동작 표시: 리롤·합성·소환·글자 다시 깔기 등 */
  function wrapActions() {
    ['reroll', 'confirmMerge', 'startMerge', 'fuseDecide', 'dealTiles', 'summon3', 'startWave', 'placeTower'].forEach(n => {
      try {
        const f = window[n]; if (typeof f !== 'function' || f.__wdsl) return;
        const w = function () { mark(n); return f.apply(this, arguments); }; w.__wdsl = 1; window[n] = w;
      } catch (e) {}
    });
  }
  setTimeout(wrapActions, 3000); setTimeout(wrapActions, 12000);
  let loaf = false;
  try {
    const po = new PerformanceObserver(list => {
      for (const en of list.getEntries()) {
        if (en.duration < MIN_MS) continue;
        const s = (en.scripts || []).slice().sort((a, b) => b.duration - a.duration)[0];
        rec(en.duration, s ? { src: ((s.sourceURL || '').split('/').pop().split('?')[0] || 'inline') + ':' + (s.sourceFunctionName || s.invokerType || '') + ':' + (s.sourceCharPosition || 0) + ' ' + Math.round(s.duration) + 'ms' + (s.forcedStyleAndLayoutDuration > 8 ? ' layout' + Math.round(s.forcedStyleAndLayoutDuration) : '') } : { src: 'render/gc?' });
      }
    });
    po.observe({ type: 'long-animation-frame', buffered: false }); loaf = true;
  } catch (e) {}
  /* 프레임 간격 검사는 항상 병행 (관측기가 못 잡는 기기 대비). 같은 순간 중복 기록은 건너뜀 */
  let last = 0;
  document.addEventListener('visibilitychange', () => { last = 0; lastRec = performance.now(); });   /* 백그라운드 복귀 시 쉬던 시간은 끊김이 아님 */
  /* 12/10 perf: long-animation-frame 관측기가 있는 기기는 로비에서 이 검사를 매 프레임 돌리지 않음 (전투에 들어가면 다시 매 프레임) */
  const lobbyIdle = () => { try { const w = document.getElementById('wdl'); return loaf && !!w && !w.hidden; } catch (e) { return false; } };
  (function tick(t) {
    if (lobbyIdle()) { last = 0; setTimeout(function chk() { if (lobbyIdle()) setTimeout(chk, 300); else requestAnimationFrame(tick); }, 300); return; }
    if (last && !document.hidden && t - last > MIN_MS + 16 && t - last < 5000 && performance.now() - lastRec > 400) rec(t - last, { src: 'frame' });
    last = document.hidden ? 0 : t; requestAnimationFrame(tick);
  })(0);
  /* 12/08: 전투 중 2초마다 FPS 와 그리기 JS 시간을 잼 → 45fps 아래로 떨어지면 기록.
     js 가 작은데 fps 가 낮으면 = 그래픽(GPU) 쪽, js 가 크면 = 코드 쪽. 원인 구분용 (평소 비용: 함수 한 번 감싸기) */
  let bN = 0, bJs = 0, bMax = 0, bT0 = 0;
  function wrapRender() {
    try { const r = window.render; if (typeof r !== 'function' || r.__wdsl) return; const w = function () { const a = performance.now(); try { return r.apply(this, arguments); } finally { const d = performance.now() - a; bN++; bJs += d; if (d > bMax) bMax = d; } }; w.__wdsl = 1; window.render = w; } catch (e) {}
  }
  setTimeout(wrapRender, 3000); setTimeout(wrapRender, 12000);
  setInterval(() => {
    const now = performance.now();
    let live = false; try { live = typeof G !== 'undefined' && G && !G.over && !document.hidden && (document.getElementById('wdl') || {}).hidden; } catch (e) {}
    if (!live) { bN = 0; bJs = 0; bMax = 0; bT0 = now; return; }
    const sec = (now - bT0) / 1000; if (sec < 1.5) return;
    const fps = bN / sec;
    if (bN && fps < 45) {
      const o = { src: 'battle', fps: Math.round(fps), js: (bJs / bN).toFixed(1) + '/' + bMax.toFixed(0) + 'ms' };
      try { o.fx = (G.fx || []).length; o.zn = (G.zones || []).length; o.nm = (G.nums || []).length; o.pj = (G.projs || []).length; o.fire = (G.towers || []).filter(t => t.el === 1).length; } catch (e) {}
      if (now - lastRec > 1500) rec(1000 / Math.max(1, fps), o);
    }
    bN = 0; bJs = 0; bMax = 0; bT0 = now;
  }, 2000);
  function text() {
    if (!buf.length) return '기록 없음 (끊김 ' + MIN_MS + 'ms 이상 없음)';
    return buf.slice(-MAX).map(e => Object.keys(e).map(k => k + '=' + e[k]).join(' ')).join('\n');
  }
  function show() {
    if (document.getElementById('wd-stutter-box')) return;
    const d = document.createElement('div'); d.id = 'wd-stutter-box';
    d.style.cssText = 'position:fixed;inset:6% 4% 6% 4%;z-index:2147483000;background:#150f0bee;color:#f3e6cf;font:12px/1.4 monospace;padding:10px;border:2px solid #c9a26b;border-radius:10px;display:flex;flex-direction:column;gap:8px';
    const pre = document.createElement('pre'); pre.style.cssText = 'flex:1;overflow:auto;margin:0;white-space:pre-wrap;word-break:break-all'; pre.textContent = text();
    const bar = document.createElement('div'); bar.style.cssText = 'display:flex;gap:8px;justify-content:flex-end';
    const mk = (t, fn) => { const b = document.createElement('button'); b.textContent = t; b.style.cssText = 'font:14px sans-serif;padding:8px 14px;border-radius:8px;border:0;background:#c9a26b;color:#2a1a0e'; b.onclick = fn; bar.appendChild(b); };
    mk('복사', () => { try { navigator.clipboard.writeText(text()); } catch (e) { const r = document.createRange(); r.selectNodeContents(pre); const s = getSelection(); s.removeAllRanges(); s.addRange(r); } });
    mk('지우기', () => { buf = []; save(); pre.textContent = text(); });
    mk('닫기', () => d.remove());
    d.append(pre, bar); document.body.appendChild(d);
  }
  /* 어떤 버튼(data-act)을 눌렀는지 같이 적음 → 'onClick 85ms' 가 어떤 동작인지 알 수 있게 */
  document.addEventListener('click', ev => { try { const t = ev.target && ev.target.closest && ev.target.closest('[data-act],[data-r]'); if (t) mark('tap:' + (t.dataset.act || ('tab-' + t.dataset.r))); } catch (e) {} }, true);
  let taps = [];
  document.addEventListener('pointerdown', ev => {
    try {
      if (typeof G !== 'undefined' && G) return;   /* 판 중에는 동작 안 함 */
      const w = innerWidth, h = innerHeight;
      if (ev.clientX < w * .25 || ev.clientX > w * .75 || ev.clientY < h * .06 || ev.clientY > h * .2) return;
      const n = performance.now(); taps = taps.filter(t => n - t < 4000); taps.push(n);
      if (taps.length >= 8) { taps = []; show(); }
    } catch (e) {}
  }, true);
  window.WDStutter = { log: () => buf.slice(), text, show, mark, clear: () => { buf = []; save(); } };
})();
