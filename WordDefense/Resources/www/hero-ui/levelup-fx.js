/* 영웅 레벨업 / 스킬 강화 팝업 연출 (2026-12-08 시안 확정본)
 * - 영웅 레벨업: "C. 승급 불꽃" — 아래에서 불꽃 두 줄기가 영웅 주위를 휘감으며 올라와 만나면 띠가 열리고, 불씨가 위로 날림. (펑 소리 없음)
 * - 스킬 강화: "C. 마법진 각성" — 아이콘 밑 보라 마법진이 그려지고 빛기둥이 솟으며 띠가 열림, 마나 파편, 마법진 유지.
 * 기존 heroAcqShow(#wd-acq.hr-acq)가 만든 팝업 위에 캔버스 두 장(띠 뒤/앞)만 얹는다. 게임 수치·진행은 건드리지 않는다. */
(() => {
  'use strict';
  const TAU = Math.PI * 2, R = (a, b) => a + Math.random() * (b - a), clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ease = k => 1 - Math.pow(1 - clamp(k), 3), easeIn = k => Math.pow(clamp(k), 3), seg = (t, a, b) => clamp((t - a) / (b - a));
  const pick = a => a[(Math.random() * a.length) | 0];
  const reduce = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };

  /* ---------- 공통: 빛 스프라이트 ---------- */
  const sprites = new Map();
  function spr(col) { let c = sprites.get(col); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), z = g.createRadialGradient(32, 32, 0, 32, 32, 32); z.addColorStop(0, 'rgba(255,255,255,1)'); z.addColorStop(.22, col); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(0, 0, 64, 64); sprites.set(col, c); return c; }
  const glows = new Map();
  function glowSpr(col) { let c = glows.get(col); if (c) return c; c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), z = g.createRadialGradient(64, 64, 0, 64, 64, 64); z.addColorStop(0, col); z.addColorStop(.25, col.replace(/[\d.]+\)$/, '0.45)')); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.fillRect(0, 0, 128, 128); glows.set(col, c); return c; }
  function glow(g, x, y, r, col, a = 1) { if (r <= 0 || a <= 0) return; g.globalAlpha = a; g.drawImage(glowSpr(col), x - r, y - r, r * 2, r * 2); g.globalAlpha = 1; }

  /* 가늘고 끝이 사라지는 빛살 (영웅용, 스프라이트) */
  const rayCache = new Map();
  function raySprite(col) { let c = rayCache.get(col); if (c) return c; c = document.createElement('canvas'); c.width = 256; c.height = 32; const g = c.getContext('2d'), z = g.createLinearGradient(0, 0, 256, 0); z.addColorStop(0, 'rgba(255,255,255,0)'); z.addColorStop(.12, col); z.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = z; g.beginPath(); g.moveTo(0, 16); g.lineTo(256, 2); g.lineTo(256, 30); g.closePath(); g.fill();
    const m = g.createLinearGradient(0, 0, 0, 32); m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(.5, 'rgba(0,0,0,0)'); m.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .55; g.fillStyle = m; g.fillRect(0, 0, 256, 32); rayCache.set(col, c); return c; }

  /* ---------- 영웅: 입자 엔진 (시안 hC 그대로) ---------- */
  class HeroFX {
    constructor(cv, c) { this.cv = cv; this.g = cv.getContext('2d'); this.c = c; this.P = []; this.L = []; this.E = []; this.dur = 3200; }
    at(ms, fn) { this.E.push({ ms, fn }); }
    every(a, b, step, fn) { for (let t = a; t < b; t += step) this.at(t, () => fn(t)); }
    layer(a, b, fn) { this.L.push({ a, b, fn }); }
    add(p) { this.P.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, ax: 0, ay: 0, drag: 1, life: 1, age: 0, s: 4, s1: null, col: '#ffd24a', k: 'g', a: 1, w: 3, tail: .04 }, p)); }
    frame(t, dt) {
      const g = this.g; for (const e of this.E) if (!e.done && t >= e.ms) { e.done = 1; e.fn(); }
      g.globalCompositeOperation = 'lighter';
      for (const l of this.L) if (t >= l.a && t < l.b) { g.save(); g.globalCompositeOperation = 'lighter'; l.fn(g, t, (t - l.a) / (l.b - l.a)); g.restore(); }
      const keep = []; for (const p of this.P) { p.age += dt; if (p.age >= p.life) continue;
        p.vx += p.ax * dt; p.vy += p.ay * dt; const dr = Math.pow(p.drag, dt * 60); p.vx *= dr; p.vy *= dr; p.x += p.vx * dt; p.y += p.vy * dt; keep.push(p);
        const k = p.age / p.life, al = p.a * (1 - k), s = p.s1 == null ? p.s : p.s + (p.s1 - p.s) * ease(k); g.globalAlpha = Math.max(0, al);
        if (p.k === 'g') g.drawImage(spr(p.col), p.x - s, p.y - s, s * 2, s * 2);
        else if (p.k === 's') { const tx = p.x - p.vx * p.tail, ty = p.y - p.vy * p.tail; g.lineCap = 'round'; g.strokeStyle = p.col; g.lineWidth = p.w; g.beginPath(); g.moveTo(tx, ty); g.lineTo(p.x, p.y); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = p.w * .35; g.stroke(); }
        else if (p.k === 'r') { const r = p.r0 + (p.r1 - p.r0) * ease(k); g.strokeStyle = p.col; g.lineWidth = p.w * (1 - k) + .5; g.beginPath(); g.arc(p.x, p.y, r, 0, TAU); g.stroke(); }
      } this.P = keep; g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
  }
  const FIRE = ['#ffb52e', '#ff7a2e', '#ffe08a'];
  function heroScene(fx, c) {
    const W = c.W;
    fx.layer(0, 640, (g, t, k) => { const e = k * k * (3 - 2 * k); for (const sd of [0, Math.PI]) { const ang = k * TAU * 1.6 + sd, rr = W * .3 * (1 - e), x = c.cx + Math.cos(ang) * rr, y = c.H + 20 - (c.H + 20 - c.cy) * e, s = W * .06; g.drawImage(spr('#ff9a2e'), x - s, y - s, s * 2, s * 2);
      fx.add({ k: 'g', x, y, vx: R(-20, 20), vy: R(20, 60), s: R(2.5, 5), s1: .5, col: pick(FIRE), life: R(.35, .6) }); } });
    fx.at(630, () => { fx.add({ k: 'r', x: c.cx, y: c.cy, r0: W * .05, r1: W * .55, w: 7, col: '#ffb52e', life: .45 }); fx.add({ k: 'g', x: c.cx, y: c.cy, s: W * .36, s1: W * .12, col: '#ff9a2e', life: .4, a: .5 });
      for (let i = 0; i < 22; i++) { const a = R(0, TAU), v = R(200, 480); fx.add({ k: 's', x: c.cx, y: c.cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, drag: .9, w: R(1.5, 2.6), col: pick(['#ffb52e', '#ffe08a']), life: R(.35, .55) }); } });
    fx.layer(640, 1100, (g, t, k) => { g.globalAlpha = (1 - k) * .5; const w = W * .22 * (1 - k * .5), gr = g.createLinearGradient(0, c.bt, 0, c.cy); gr.addColorStop(0, 'rgba(255,200,80,0)'); gr.addColorStop(1, 'rgba(255,220,120,.9)'); g.fillStyle = gr; g.fillRect(c.cx - w / 2, c.bt, w, c.cy - c.bt); });
    const sp = raySprite('#ffb52e');
    fx.layer(700, 1e9, (g, t) => { const fade = Math.min(1, (t - 700) / 350); g.translate(c.cx, c.cy); g.rotate(t / 3200); for (let i = 0; i < 16; i++) { const L = W * (i % 2 ? .2 : .3) * (1 + .06 * Math.sin(t / 300 + i)), w = W * (i % 2 ? .028 : .04); g.save(); g.rotate(i * TAU / 16); g.globalAlpha = (i % 2 ? .45 : .7) * fade; g.drawImage(sp, c.fr * .35, -w / 2, L, w); g.restore(); } });
    fx.every(700, 3000, 45, () => fx.add({ k: 'g', x: R(W * .05, W * .95), y: c.bb - R(0, 10), vx: R(-10, 10), vy: R(-60, -130), s: R(1.5, 3.2), s1: .4, col: pick(FIRE), life: R(.9, 1.5) }));
  }

  /* ---------- 스킬: 고해상도 마법진 각성 (시안 kC 그대로) ---------- */
  function spike(g, x, y, ang, len, w, col, a) { g.save(); g.translate(x, y); g.rotate(ang); g.globalAlpha = a; const gr = g.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.35, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.rotate(Math.PI); g.beginPath(); g.moveTo(0, -w); g.lineTo(len, 0); g.lineTo(0, w); g.closePath(); g.fill(); g.restore(); g.globalAlpha = 1; }
  function star(g, x, y, s, col, a, rot = 0) { spike(g, x, y, rot, s, s * .09, col, a); spike(g, x, y, rot + Math.PI / 2, s * .8, s * .08, col, a); glow(g, x, y, s * .5, col, a * .6); }
  function rays(g, x, y, t, n, len, w, col, a, spin = 1 / 2600) { g.save(); g.translate(x, y); g.rotate(t * spin);
    for (let i = 0; i < n; i++) { const L = len * (i % 2 ? .62 : 1) * (1 + .06 * Math.sin(t / 260 + i * 1.7)); g.save(); g.rotate((i * TAU) / n); g.globalAlpha = a * (i % 2 ? .55 : 1);
      const gr = g.createLinearGradient(0, 0, L, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.18, col); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.beginPath(); g.moveTo(len * .12, -w * .25); g.lineTo(L, -w); g.lineTo(L, w); g.lineTo(len * .12, w * .25); g.closePath(); g.fill(); g.restore(); }
    g.restore(); g.globalAlpha = 1; }
  function ring(g, x, y, r, sy, w, col, a) { g.save(); g.translate(x, y); g.scale(1, sy); g.globalAlpha = a * .35; g.strokeStyle = col; g.lineWidth = w * 3; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.globalAlpha = a; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); g.restore(); g.globalAlpha = 1; }
  class Parts {
    constructor() { this.p = []; }
    add(o) { this.p.push(Object.assign({ vx: 0, vy: 0, ay: 0, drag: .92, life: .6, age: 0, w: 2, len: .03, col: '#fff', kind: 'line' }, o)); }
    burst(x, y, n, sp, o) { for (let i = 0; i < n; i++) { const a = R(0, TAU), v = R(sp * .4, sp); this.add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: R(.3, .7), ...o }); } }
    step(g, dt) { const keep = []; for (const p of this.p) { p.age += dt; if (p.age >= p.life) continue; keep.push(p); const dr = Math.pow(p.drag, dt * 60); p.vx *= dr; p.vy = p.vy * dr + p.ay * dt; p.x += p.vx * dt; p.y += p.vy * dt; const k = 1 - p.age / p.life;
      if (p.kind === 'line') { const tx = p.x - p.vx * p.len, ty = p.y - p.vy * p.len; g.globalAlpha = k; g.lineCap = 'round'; g.strokeStyle = p.col; g.lineWidth = p.w * k + .4; g.beginPath(); g.moveTo(tx, ty); g.lineTo(p.x, p.y); g.stroke(); g.strokeStyle = '#ffffff'; g.lineWidth = (p.w * k + .4) * .4; g.stroke(); }
      else { glow(g, p.x, p.y, p.w * 3, p.col, k); g.globalAlpha = k; g.fillStyle = '#fff'; g.fillRect(p.x - p.w * .35, p.y - p.w * .35, p.w * .7, p.w * .7); } }
      this.p = keep; g.globalAlpha = 1; }
  }
  const VIO = { main: 'rgba(150,182,255,1)', hi: '#eef2ff', hex: '#9db8ff' };   /* 12/08: 스킬 강화 = 스킬석 색 (하늘빛 + 연보라 영롱) */
  const GATHER = ['#a9c6ff', '#cdb9ff', '#ffffff', '#c4dcff'];   /* 모으기 입자 색: 스킬 보라 톤 (황금 폭주 시안은 금색) */
  function skillScene(f, b, t, dt, c, s) {
    const C = VIO, u = c.u, gy = c.cy + c.fr * .95, rr = u * 30, sy = .34, draw = seg(t, 0, .5), live = t > .5;
    const circ = (g, al) => { g.save(); g.translate(c.cx, gy); g.scale(1, sy); g.rotate(t * .9); g.strokeStyle = C.hex; g.lineCap = 'round';
      const arc = (r, w, k, a0 = 0) => { g.lineWidth = w; g.globalAlpha = al; g.beginPath(); g.arc(0, 0, r, a0, a0 + TAU * k); g.stroke(); };
      g.shadowColor = C.hex; g.shadowBlur = u * 2;
      arc(rr, u * .55, ease(draw)); arc(rr * .86, u * .3, ease(seg(t, .06, .45)), Math.PI); arc(rr * .5, u * .35, ease(seg(t, .15, .5)));
      const k = seg(t, .2, .5); for (const off of [0, Math.PI / 3]) { g.globalAlpha = al * k; g.lineWidth = u * .32; g.beginPath(); for (let i = 0; i <= 3; i++) { const a = off + (i * TAU) / 3 - Math.PI / 2, p = [Math.cos(a) * rr * .86, Math.sin(a) * rr * .86]; i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); } g.stroke(); }
      for (let i = 0; i < 12; i++) { const a = (i * TAU) / 12; if (i / 12 > draw) break; g.globalAlpha = al; g.fillStyle = i % 3 ? C.hex : '#ffffff'; g.beginPath(); g.arc(Math.cos(a) * rr * .93, Math.sin(a) * rr * .93, u * (i % 3 ? .45 : .75), 0, TAU); g.fill(); }
      g.restore(); g.shadowBlur = 0; g.globalAlpha = 1; };
    /* 12/08: 처음 모이는 부분은 시안 '황금 폭주'의 모으기 — 사방에서 빛 입자가 가운데로 가속하며 빨려 들고, 가운데 빛이 커지며 떨림 */
    if (t < .5) { s.G = s.G || []; s.gAcc = (s.gAcc || 0) + dt; while (s.gAcc >= .016 && t < .4) { s.gAcc -= .016; for (let i = 0; i < 3; i++) s.G.push({ a: R(0, TAU), r0: R(c.W * .38, c.W * .6), at: t, dur: Math.min(.35, Math.max(.14, .52 - t)), w: R(1.6, 3) * u / 3.6, col: GATHER[(Math.random() * GATHER.length) | 0] }); } }
    if (s.G && t < .6) { f.save(); f.globalCompositeOperation = 'lighter'; f.lineCap = 'round';
      s.G = s.G.filter(p => t - p.at < p.dur);
      for (const p of s.G) { const k = (t - p.at) / p.dur, e = k * k * k, r = p.r0 * (1 - e), rt = p.r0 * (1 - Math.max(0, k - .12) ** 3) , cx = Math.cos(p.a), sn = Math.sin(p.a);
        f.globalAlpha = Math.min(1, k * 4); f.strokeStyle = p.col; f.lineWidth = p.w; f.beginPath(); f.moveTo(c.cx + cx * Math.max(r, rt), c.cy + sn * Math.max(r, rt)); f.lineTo(c.cx + cx * r, c.cy + sn * r); f.stroke(); }
      f.restore(); f.globalAlpha = 1; }
    if (t < .56) { const k = Math.min(1, t / .52), sz = c.W * (.03 + .12 * k * k) * (1 + .12 * Math.sin(t * 40)); glow(f, c.cx, c.cy, sz, C.main, 1); }
    /* 12/08: 위로 솟는 빛기둥 삭제 (사용자 요청) */
    if (!s.hit && t >= .55) { s.hit = 1; s.P.burst(c.cx, c.cy, 40, u * 220, { col: C.hex, w: u * .8, len: .035, drag: .9 }); s.P.burst(c.cx, c.cy, 16, u * 80, { kind: 'dot', col: C.main, w: u * .9, life: 1, drag: .94 }); }
    if (t > .55 && t < 1) { const k = seg(t, .55, 1); ring(f, c.cx, c.cy, u * (8 + 44 * ease(k)), 1, u * .8 * (1 - k) + .2, C.hex, 1 - k); }
    if (t > .6) { rays(b, c.cx, c.cy, t * 1000, 14, u * 46, u * 3.2, C.main, .72 * seg(t, .6, .9)); glow(b, c.cx, c.cy, u * 26, C.main, .32 * seg(t, .6, .8)); }
    if (false && live) for (let i = 0; i < 5; i++) { const a = t * 1.2 + (i * TAU) / 5, x = c.cx + Math.cos(a) * u * 30, y = c.cy + Math.sin(a) * u * 10; star(Math.sin(a) > 0 ? f : b, x, y, u * 2.6, C.main, .8 * seg(t, .7, 1)); }
  }


  /* ---------- 유물: 보석 조각 결정화 (12/08) — 등급 색 조각이 날아와 육각으로 맞물렸다가 깨지며 터지고, 넓은 빛살 + 반짝이 별 ---------- */
  function hexA(col, a) { const m = /^#?([\da-f]{2})([\da-f]{2})([\da-f]{2})/i.exec(col) || [0, 'ff', 'cc', '66']; return `rgba(${parseInt(m[1], 16)},${parseInt(m[2], 16)},${parseInt(m[3], 16)},${a})`; }
  function shard(g, x, y, s, rot, col, a) { g.save(); g.translate(x, y); g.rotate(rot); g.globalAlpha = a; const gr = g.createLinearGradient(-s, -s, s, s); gr.addColorStop(0, '#ffffff'); gr.addColorStop(.45, col); gr.addColorStop(1, hexA(col, .2)); g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, -s); g.lineTo(s * .55, 0); g.lineTo(0, s); g.lineTo(-s * .55, 0); g.closePath(); g.fill(); g.globalAlpha = a * .9; g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(.6, s * .08); g.stroke(); g.restore(); g.globalAlpha = 1; }
  function twinkle(g, x, y, s, col, a) { spike(g, x, y, 0, s, s * .12, col, a); spike(g, x, y, Math.PI / 2, s, s * .12, col, a); glow(g, x, y, s * .45, hexA(col, 1), a * .7); }
  function relicScene(f, b, t, dt, c, s, col) {
    const u = c.u, R0 = c.fr * 1.25, N = 6, main = hexA(col, 1);
    if (!s.sh) { s.sh = []; for (let i = 0; i < 18; i++) { const slot = i % N, ring = (i / N) | 0, a0 = R(0, TAU), d0 = R(c.W * .5, c.W * .75); s.sh.push({ slot, ring, sx: c.cx + Math.cos(a0) * d0, sy: c.cy + Math.sin(a0) * d0, rot0: R(-3, 3), delay: i * .012, sz: u * (ring === 1 ? 3.4 : 2.6) }); } }
    const lock = .46, hit = .5;
    /* 1) 조각이 날아와 육각 둘레에 맞물림 */
    if (t < hit) for (const p of s.sh) { const k = ease(seg(t, p.delay, lock)), ang = p.slot * TAU / N - Math.PI / 2 + (p.ring ? Math.PI / N : 0), rr = R0 * (p.ring === 1 ? 1.12 : p.ring === 2 ? .78 : 1), tx = c.cx + Math.cos(ang) * rr, ty = c.cy + Math.sin(ang) * rr;
      shard(f, p.sx + (tx - p.sx) * k, p.sy + (ty - p.sy) * k, p.sz * (1 + .4 * (1 - k)), p.rot0 * (1 - k) + ang + Math.PI / 2, col, Math.min(1, seg(t, p.delay, p.delay + .12))); }
    if (t > .3 && t < hit) { const k = seg(t, .3, hit); f.save(); f.translate(c.cx, c.cy); f.globalAlpha = k; f.strokeStyle = main; f.lineWidth = u * .6; f.shadowColor = main; f.shadowBlur = u * 3; f.beginPath(); for (let i = 0; i <= N; i++) { const a = i * TAU / N - Math.PI / 2; i ? f.lineTo(Math.cos(a) * R0, Math.sin(a) * R0) : f.moveTo(Math.cos(a) * R0, Math.sin(a) * R0); } f.stroke(); f.restore(); f.shadowBlur = 0; f.globalAlpha = 1;
      glow(f, c.cx, c.cy, c.W * (.05 + .18 * k * k) * (1 + .1 * Math.sin(t * 50)), main, .9); }
    /* 2) 깨짐: 조각이 회전하며 튀어나가고 흰 섬광 + 등급색 고리 두 겹 */
    if (!s.hit && t >= hit) { s.hit = 1; s.fly = s.sh.map(p => { const a = p.slot * TAU / N - Math.PI / 2 + R(-.3, .3), v = u * R(90, 220); return { x: c.cx + Math.cos(a) * R0, y: c.cy + Math.sin(a) * R0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: a, vr: R(-9, 9), sz: p.sz, age: 0 }; });
      s.P.burst(c.cx, c.cy, 34, u * 200, { col: main, w: u * .7, len: .03, drag: .9 }); s.P.burst(c.cx, c.cy, 14, u * 70, { kind: 'dot', col: main, w: u * .8, life: 1.1, drag: .95 }); }
    if (s.fly) { for (const p of s.fly) { p.age += dt; const dr = Math.pow(.9, dt * 60); p.vx *= dr; p.vy = p.vy * dr + u * 40 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; const k = 1 - p.age / .5; if (k > 0) shard(f, p.x, p.y, p.sz * (.5 + .5 * k), p.rot, col, k * k); } }
    if (t >= hit && t < hit + .22) { const k = seg(t, hit, hit + .22); glow(f, c.cx, c.cy, c.W * (.28 + .2 * k), 'rgba(255,255,255,1)', (1 - k) * .85); }
    for (const [d, w] of [[0, 1], [.08, .6]]) if (t > hit + d && t < hit + d + .5) { const k = seg(t, hit + d, hit + d + .5); ring(f, c.cx, c.cy, u * (10 + 48 * ease(k)), 1, u * w * (1 - k) + .2, main, 1 - k); }
    /* 3) 남는 것: 넓은 빛살 8줄(천천히 반대로 돎) + 반짝이 별 */
    if (t > hit) { const a = seg(t, hit, hit + .4); rays(b, c.cx, c.cy, -t * 1000, 12, u * 56, u * 4.2, main, .75 * a, 1 / 4200); rays(b, c.cx, c.cy, t * 1000, 6, u * 40, u * 2.2, 'rgba(255,255,255,1)', .22 * a, 1 / 2600); glow(b, c.cx, c.cy, u * 34, main, .55 * a); glow(b, c.cx, c.cy, u * 14, 'rgba(255,255,255,1)', .25 * a);
      s.tw = s.tw || []; s.twA = (s.twA || 0) + dt; while (s.twA > .11) { s.twA -= .11; const a2 = R(0, TAU), d2 = R(c.fr * .9, c.fr * 2.1); s.tw.push({ x: c.cx + Math.cos(a2) * d2, y: c.cy + Math.sin(a2) * d2 * .8, at: t, sz: u * R(1.2, 2.6) }); }
      s.tw = s.tw.filter(q => t - q.at < .8); for (const q of s.tw) { const k = (t - q.at) / .8; twinkle(f, q.x, q.y, q.sz * Math.sin(k * Math.PI), col, Math.sin(k * Math.PI)); } }
  }
  /* ---------- 효과음 (시안 그대로, 게임 효과음 볼륨/끄기 따름) ---------- */
  function synth(kind, { context: ac, output }) {
    const o = ac.createGain(); o.gain.value = .5; o.connect(output); const t = ac.currentTime + .02;
    const tone = (t0, d, f0, f1, v, type = 'sine') => { const s = ac.createOscillator(), g = ac.createGain(); s.type = type; s.frequency.setValueAtTime(f0, t0); s.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + d); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + .01); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); s.connect(g); g.connect(o); s.start(t0); s.stop(t0 + d + .05); };
    const noise = (t0, d, type, f0, f1, v, q = 1, att = .005) => { const bf = ac.createBuffer(1, Math.ceil(ac.sampleRate * d), ac.sampleRate), x = bf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bf; fl.type = type; fl.Q.value = q;
      fl.frequency.setValueAtTime(f0, t0); fl.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t0 + d); g.gain.setValueAtTime(.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + att); g.gain.exponentialRampToValueAtTime(.0001, t0 + d); s.connect(fl); fl.connect(g); g.connect(o); s.start(t0); s.stop(t0 + d + .05); };
    const chime = (t0, notes, v = .11, gap = .06) => notes.forEach((fq, i) => { tone(t0 + i * gap, .5, fq, fq, v, 'triangle'); tone(t0 + i * gap, .3, fq * 2, fq * 2, v * .3, 'sine'); });
    if (kind === 'rl') { noise(t, .4, 'highpass', 3000, 9000, .06, .7, .3); [0, .05, .1, .15, .2, .25].forEach((d, i) => tone(t + d, .18, 2600 + i * 260, 2400 + i * 200, .03, 'triangle')); noise(t + .48, .18, 'bandpass', 5000, 1200, .16, 1.5); tone(t + .48, .25, 1400, 300, .08, 'triangle'); chime(t + .58, [1318, 1661, 1976, 2637, 3322], .085, .055); tone(t + .58, 1.4, 659, 659, .05, 'sine'); }
    else if (kind === 'sk') { for (let i = 0; i < 8; i++) noise(t + i * .03, .025, 'bandpass', R(1500, 4000), R(800, 2000), .12, 2); noise(t + .3, .35, 'bandpass', 400, 3500, .2, 1, .25); tone(t + .3, .35, 60, 160, .25, 'sawtooth'); chime(t + .5, [1175, 1568, 2349, 3136], .07, .07); noise(t + 1.05, .3, 'highpass', 6000, 9000, .05, 1, .15); }
    else { noise(t, .62, 'bandpass', 250, 4500, .2, 1.2, .45); tone(t, .62, 220, 880, .06, 'sine'); chime(t + .72, [784, 1046, 1318, 1568, 2093], .1, .05); }
    setTimeout(() => { try { o.disconnect(); } catch (e) {} }, 4000);
    return true;
  }

  /* ---------- 팝업에 붙이기 ---------- */
  const HOLD = { lv: 620, sk: 520, rl: 520 };
  function attach(el) {
    if (el._lvfx) return; el._lvfx = 1;
    const kind = el.classList.contains('rl-acq') ? 'rl' : el.querySelector('.hr-acq-fig.sk') ? 'sk' : 'lv', rcol = (el.style.getPropertyValue('--rc') || '#ffc84a').trim();
    el.classList.add(kind === 'rl' ? 'lvfx-r' : kind === 'sk' ? 'lvfx-s' : 'lvfx-h');
    if (reduce()) return;
    el.classList.add('lvfx-hold'); setTimeout(() => el.classList.remove('lvfx-hold'), HOLD[kind]);
    const back = document.createElement('canvas'), front = document.createElement('canvas'); back.className = 'lvfx-cv lvfx-b'; front.className = 'lvfx-cv lvfx-f';
    const body = el.querySelector('.acq-body'); el.insertBefore(back, body); el.appendChild(front);
    let w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; const d = Math.min(2, devicePixelRatio || 1);
    for (const cv of [back, front]) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    const geo = () => { const er = el.getBoundingClientRect(), fg = el.querySelector('.hr-acq-fig'), fr = fg.getBoundingClientRect(), br = el.querySelector('.acq-band').getBoundingClientRect(), W = Math.min(w, h * .6);
      return { W, H: h, u: W / 100, cx: fr.left - er.left + fr.width / 2, cy: fr.top - er.top + fr.height / 2, fr: Math.min(fr.width, fr.height) / 2, bt: br.top - er.top, bb: br.bottom - er.top }; };
    let c = null; const fg = front.getContext('2d'), bg = back.getContext('2d'), st = { P: new Parts() };
    let hero = null; const t0 = performance.now(); let last = t0;
    const tick = now => {
      if (!el.isConnected) return;
      const t = (now - t0) / 1000, dt = Math.min(.05, (now - last) / 1000); last = now;
      if (!c) { const r = el.getBoundingClientRect(); if (r.width && r.height) { w = r.width; h = r.height; for (const cv of [back, front]) { cv.width = Math.round(w * d); cv.height = Math.round(h * d); } }   /* 12/09: 붙는 순간엔 레이아웃 전이라 폭이 틀림 → 첫 프레임에 다시 재서 빛이 왼쪽으로 쏠리던 것 고침 */
        c = geo(); if (kind === 'lv') { hero = new HeroFX(front, c); heroScene(hero, c); } }
      for (const g of [fg, bg]) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, front.width, front.height); g.setTransform(d, 0, 0, d, 0, 0); g.globalCompositeOperation = 'lighter'; }
      if (kind === 'lv') hero.frame(t * 1000, dt); else { if (kind === 'rl') relicScene(fg, bg, t, dt, c, st, rcol); else skillScene(fg, bg, t, dt, c, st); st.P.step(fg, dt); }
      if (t < 12) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }
  const watch = () => new MutationObserver(ms => { for (const m of ms) for (const n of m.addedNodes) if (n.id === 'wd-acq' && n.classList && n.classList.contains('hr-acq')) attach(n); })
    .observe(document.body, { childList: true });
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch, { once: true });

  window.WDLvFx = { sound: (kind, out) => { try { return synth(kind === 'sk' || kind === 'rl' ? kind : 'lv', out); } catch (e) { return false; } } };
})();
