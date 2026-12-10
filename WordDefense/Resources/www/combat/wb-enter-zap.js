/* 12/10 사용자 지시: 월보 로비 '전투 시작' 버튼 푸른 번개 (시안 wb-zap-blue2 그대로) */
(() => {
const old = window.__zap; if (old) { cancelAnimationFrame(old.raf); old.cv?.remove(); old.bar?.remove(); old.eyeEl?.remove(); old.off?.(); }
const DPR = Math.min(2, devicePixelRatio || 1), PAD = 56;
const cv = document.createElement('canvas'); Object.assign(cv.style, { position: 'fixed', pointerEvents: 'none', zIndex: 99999 });
document.body.appendChild(cv); const g = cv.getContext('2d');
const Z = window.__zap = { cv, raf: 0, items: [], sparks: [], shake: 0, glow: 0, press: false };
const rnd = (a, b) => a + Math.random() * (b - a);
const SFXP = k => { try { SFX.play(k); } catch (e) {} };
let btn = null, lastBtn = null;
const onDown = () => { Z.press = true; };
function bind() { btn = document.querySelector('#wdl .wdl-app[data-route="worldBoss"] [data-act="wbEnter"]'); if (btn !== lastBtn) { lastBtn?.removeEventListener('pointerdown', onDown, true); btn?.addEventListener('pointerdown', onDown, true); if (lastBtn) { lastBtn.style.transform = ''; lastBtn.style.filter = ''; } lastBtn = btn; } }
Z.off = () => { lastBtn?.removeEventListener('pointerdown', onDown, true); if (lastBtn) { lastBtn.style.transform = ''; lastBtn.style.filter = ''; } };
/* 버튼 둘레 위 점 (u: 0~1) */
function perim(b, u) { const P = 2 * (b.w + b.h); let d = ((u % 1) + 1) % 1 * P; if (d < b.w) return [b.x + d, b.y, 0, -1]; d -= b.w; if (d < b.h) return [b.x + b.w, b.y + d, 1, 0]; d -= b.h; if (d < b.w) return [b.x + b.w - d, b.y + b.h, 0, 1]; d -= b.w; return [b.x, b.y + b.h - d, -1, 0]; }
/* 지그재그 선 (중간점 흔들기) */
function bolt(x1, y1, x2, y2, rough, bow = 0) {
  let pts = [[x1, y1], [x2, y2]]; const L = Math.hypot(x2 - x1, y2 - y1), nx = -(y2 - y1) / (L || 1), ny = (x2 - x1) / (L || 1);
  if (bow) { pts = [[x1, y1], [(x1 + x2) / 2 + nx * bow, (y1 + y2) / 2 + ny * bow], [x2, y2]]; }
  let amp = L * rough;
  for (let it = 0; it < 5; it++) { const o = [pts[0]]; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i]; o.push([(a[0] + c[0]) / 2 + nx * rnd(-amp, amp), (a[1] + c[1]) / 2 + ny * rnd(-amp, amp)], c); } pts = o; amp *= .55; }
  return pts;
}
function shape(b, it) {
  if (it.kind === 'edge') { const p1 = perim(b, it.u), p2 = perim(b, it.u + it.len); return [bolt(p1[0], p1[1], p2[0], p2[1], .12, -it.bow)]; }
  const p1 = perim(b, it.u), p2 = perim(b, it.u + .5 + it.j), main = bolt(p1[0], p1[1], p2[0], p2[1], .1);
  const out = [main]; if (Math.random() < .35) { const k = main[Math.floor(rnd(.25, .75) * main.length)], a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]) + rnd(-1.1, 1.1), l = rnd(14, 30); out.push(bolt(k[0], k[1], k[0] + Math.cos(a) * l, k[1] + Math.sin(a) * l, .18)); }
  return out;
}
function add(b, kind, n, life) { for (let i = 0; i < n; i++) { const P = 2 * (b.w + b.h); const it = kind === 'edge' ? { kind, u: Math.random(), len: rnd(40, 80) / P, bow: rnd(8, 16) } : { kind, u: Math.random(), j: rnd(-.12, .12) }; Object.assign(it, { t: 0, life: rnd(.16, .26) * life, g: 0 }); it.paths = shape(b, it); Z.items.push(it); } }
function sparks(b, n) { for (let i = 0; i < n; i++) { const p = perim(b, Math.random()), a = Math.atan2(p[3], p[2]) + rnd(-.7, .7), v = rnd(60, 180); Z.sparks.push({ x: p[0], y: p[1], vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: rnd(.2, .45) }); } }
/* 리듬: 파 파 팍 —(쉼)— 파직 —(쉼)— 반복 */
const SEQ = [[0, 1, 'pajikH'], [.1, 1, 'pajikH'], [.2, 3, 'pajijik', 1], [1.15, 2, 'pajijik'], [2.9, -1]];
function spawn(b, now) {
  if (Z.press) { Z.press = false; add(b, 'edge', 1, 1.2); add(b, 'in', 2, 1.2); sparks(b, 4); Z.shake = .14; Z.glow = 1; }
  if (Z.t0 == null || now - Z.t0 > 5) { Z.t0 = now + .3; Z.i = 0; }
  while (true) { const e = SEQ[Z.i], at = Z.t0 + e[0]; if (now < at) break;
    if (e[1] < 0) { Z.t0 = at; Z.i = 0; continue; }
    const big = e[1] >= 3; if (e[1] === 1) add(b, 'edge', 1, .8); else if (big) { add(b, 'edge', 1, 1.1); add(b, 'in', 1, 1.1); } else add(b, 'in', 1, 1); sparks(b, big ? 3 : 1);   /* 적게: 파=테두리1, 팍=테두리1+안1, 파직=안1 */ SFXP(e[2]); if (e[3]) Z.shake = .1; Z.glow = big ? 1 : .55; Z.i++; }
}
function stroke(paths, k) {
  g.lineJoin = 'round'; g.lineCap = 'round';
  for (const [w, col] of [[16, `rgba(40,130,255,${.22 * k})`], [8, `rgba(70,170,255,${.55 * k})`], [4, `rgba(150,215,255,${.9 * k})`], [2, `rgba(245,252,255,${k})`]]) {
    g.lineWidth = w; g.strokeStyle = col;
    for (const p of paths) { g.beginPath(); g.moveTo(p[0][0], p[0][1]); for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]); g.stroke(); }
  }
}
/* 버튼이 실제로 화면 맨 위에 보일 때만 (메인 화면 뒤에 숨은 월보 화면이면 안 침) */
let topT = 0, topV = false;
function onTop(el) { const n = performance.now(); if (n - topT < 200) return topV; topT = n; const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) return topV = false; const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return topV = !!(hit && (hit === el || el.contains(hit))); }
let last = performance.now() / 1000;
function tick() {
  const now = performance.now() / 1000, dt = Math.min(.05, now - last); last = now;
  try { bind(); } catch (e) {}
  let zapHidden = true; try { zapHidden = !btn || !btn.isConnected || document.hidden || !(window.WDLobby && WDLobby.open) || !!btn.closest('.wd-parked') || !btn.offsetParent || !onTop(btn); } catch (e) {}   /* 싼 검사 먼저: offsetParent 는 스타일·배치를 강제로 계산시킴 */
  /* 12/10 perf: 버튼이 안 보일 땐(다른 탭·전투·창 뒤) 매 프레임 돌지 않고 0.21초에 한 번만 확인 (rAF 를 걸었다 취소해도 브라우저는 프레임을 만듦 → 타이머로만 확인) */
  if (zapHidden) { cv.style.display = 'none'; Z.t0 = null; Z.items = []; Z.sparks = []; Z.raf = 0; setTimeout(tick, 210); return; }
  Z.raf = requestAnimationFrame(tick); cv.style.display = '';   /* 버튼 안 보일 땐 리듬 처음부터 (몰아치기 방지) */
  const r = btn.getBoundingClientRect(), W = Math.round(r.width + PAD * 2), H = Math.round(r.height + PAD * 2);
  if (cv.width !== W * DPR || cv.height !== H * DPR) { cv.width = W * DPR; cv.height = H * DPR; cv.style.width = W + 'px'; cv.style.height = H + 'px'; }
  cv.style.left = (r.left - PAD) + 'px'; cv.style.top = (r.top - PAD) + 'px';
  const b = { x: PAD, y: PAD, w: r.width, h: r.height };
  spawn(b, now);
  g.setTransform(DPR, 0, 0, DPR, 0, 0); g.clearRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
  Z.items = Z.items.filter(it => (it.t += dt) < it.life);
  for (const it of Z.items) { if (it.t - it.g > .045) { it.g = it.t; it.paths = shape(b, it); } const k = (1 - it.t / it.life) * (Math.random() < .2 ? .45 : 1); stroke(it.paths, k); }
  Z.sparks = Z.sparks.filter(s => (s.t += dt) < s.life);
  for (const s of Z.sparks) { s.vx *= 1 - 3 * dt; s.vy *= 1 - 3 * dt; const x0 = s.x, y0 = s.y; s.x += s.vx * dt; s.y += s.vy * dt; const k = 1 - s.t / s.life; g.lineWidth = 3; g.strokeStyle = `rgba(180,230,255,${k})`; g.beginPath(); g.moveTo(x0 - s.vx * .03, y0 - s.vy * .03); g.lineTo(s.x, s.y); g.stroke(); }
  g.globalCompositeOperation = 'source-over';
  if (Z.shake > 0) { Z.shake -= dt; btn.style.transform = `translate(${rnd(-2, 2)}px,${rnd(-1.5, 1.5)}px)`; } else btn.style.transform = '';
  Z.glow = Math.max(0, Z.glow - dt * 2.5); btn.style.filter = Z.glow > 0 ? `brightness(${1 + Z.glow * .25}) drop-shadow(0 0 ${6 + Z.glow * 12}px rgba(70,160,255,${.4 + Z.glow * .45}))` : '';
}
tick();
window.__zapReady = true;
})();
