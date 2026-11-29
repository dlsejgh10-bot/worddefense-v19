/* User reference: 장판_시안_v3.html, default style 1. Light and water remain native. */
((ctx)=>{

/* 장판술사 평소 장판 v3 / v3_1b
   파동 링/충격 링/동심원 물결 없음.
   v3_1b: 틱 버스트 없음(미세 밝기만), 물=웅덩이, 빛=흰 광휘.
   r=62, fy=0.62, dur=3.2, tick=0.5 고정. */
'use strict';

const EL_NM = ['물리', '불', '물', '얼음', '번개', '바람', '땅', '독', '빛', '어둠'];
const EC6 = [
  ['#cfc8b8', '#f4f0e6', '#6d675c'],
  ['#ff7a2e', '#ffd27a', '#a8321a'],
  ['#3d8fe0', '#bfe3ff', '#1f5a9c'],
  ['#8fdcff', '#eafaff', '#4f9ec0'],
  ['#ffe03a', '#fff7c2', '#b08a10'],
  ['#9eeacc', '#e8fff6', '#4f9f84'],
  ['#b07c3c', '#e2c08e', '#6b4520'],
  ['#9bd04a', '#d8f5a0', '#4f7a1e'],
  ['#ffd85a', '#fff6cf', '#c29a2a'],
  ['#7a4dc8', '#c7a8ff', '#2e1d52']
];

const ZONE_R = 62, ZONE_DUR = 3.2, ZONE_TICK = 0.5, FY = 0.62;
const W = 720, H = 1280;
const CYCLE = 3.55;
const TITLE = {
  1: '시안 1  ·  카툰 셀셰이딩',
  2: '시안 2  ·  스며든 얼룩',
  3: '시안 3  ·  가장자리 재질',
  4: '시안 4  ·  화려한 판타지',
  '1b': '시안 1b  ·  셀셰이딩 수정',
  '1bw': '물 클로즈업',
  '1bl': '빛 클로즈업'
};

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = {
  out: q => 1 - (1 - q) * (1 - q),
  in: q => q * q,
  io: q => q < 0.5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2
};
function hsh(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; }

const SOFT_C = {};
function softDot(x, y, r, col, a) {
  if (!(a > 0.004) || !(r > 0.3)) return;
  let c = SOFT_C[col];
  if (!c) {
    c = document.createElement('canvas'); c.width = c.height = 64;
    const g2 = c.getContext('2d'), g = g2.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, hexA(col, 1)); g.addColorStop(1, hexA(col, 0));
    g2.fillStyle = g; g2.fillRect(0, 0, 64, 64); SOFT_C[col] = c;
  }
  const ga = ctx.globalAlpha; ctx.globalAlpha = ga * Math.min(1, a);
  ctx.drawImage(c, x - r, y - r, r * 2, r * 2); ctx.globalAlpha = ga;
}
function mote(x, y, s, col, a) {
  softDot(x, y, s * 2.4, col, a * 0.4);
  ctx.globalAlpha = a; ctx.beginPath(); ctx.arc(x, y, s, 0, 6.283); ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
}
function star4(x, y, r, col, a) {
  ctx.globalAlpha = a; ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const ang = i * Math.PI / 4 - Math.PI / 2, rr = i % 2 ? r * 0.28 : r;
    ctx.lineTo(x + Math.cos(ang) * rr, y + Math.sin(ang) * rr);
  }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1;
}
function jag(x0, y0, x1, y1, n, amp, seed) {
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) {
    const t = i / n, nx = -(y1 - y0), ny = x1 - x0, L = Math.hypot(nx, ny) || 1;
    const o = (hsh(seed + i * 3.1) - 0.5) * 2 * amp;
    ctx.lineTo(lerp(x0, x1, t) + nx / L * o, lerp(y0, y1, t) + ny / L * o);
  }
  ctx.lineTo(x1, y1);
}
function celMote(x, y, s, col, ink, a) {
  if (a < 0.05 || s < 0.5) return;
  ctx.globalAlpha = a;
  ctx.beginPath(); ctx.arc(x, y, s, 0, 6.283);
  ctx.fillStyle = col; ctx.fill();
  ctx.lineWidth = 1.15; ctx.strokeStyle = ink; ctx.stroke();
  ctx.globalAlpha = 1;
}

function lifeOf(clock) {
  const u = ((clock % CYCLE) + CYCLE) % CYCLE;
  if (u > ZONE_DUR) return null;
  const t = u, popT = 0.50, dieT = 0.45, left = ZONE_DUR - t;
  let scale, fade;
  if (t < popT) {
    if (t < 0.26) scale = 0.18 + 0.96 * (t / 0.26);
    else scale = 1.14 - 0.14 * ease.io((t - 0.26) / 0.24);
    fade = clamp(t / 0.10, 0, 1);
  } else if (left < dieT) {
    const q = left / dieT;
    scale = 0.72 + 0.28 * q;
    fade = q * q;
  } else {
    scale = 1 + 0.012 * Math.sin(t * 2.3);
    fade = 1;
  }
  const tick = (t % ZONE_TICK) / ZONE_TICK;
  const pulse = tick < 0.22 ? Math.sin((tick / 0.22) * Math.PI) : 0;
  return { t, scale, fade, tick, pulse };
}

function edgePts(R, t, sd, amp, n, sharp) {
  const pts = [];
  n = n || 36;
  for (let i = 0; i < n; i++) {
    const an = (i / n) * 6.283;
    let n1 = Math.sin(an * 3 + sd + t * 1.7);
    let n2 = Math.sin(an * 5.2 - sd * 0.8 + t * 2.4);
    let n3 = Math.sin(an * 8 + t * 3.3 + sd * 1.3);
    if (sharp) { n1 = Math.sign(n1) * Math.pow(Math.abs(n1), 0.55); n2 *= 1.15; }
    const w = 1 + amp * (0.5 * n1 + 0.32 * n2 + 0.18 * n3);
    pts.push([Math.cos(an) * R * w, Math.sin(an) * R * w * FY]);
  }
  return pts;
}
function pathPts(pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
}
function scalePts(pts, s) { return pts.map(([x, y]) => [x * s, y * s]); }

function donutFill(pts, R, inner, mid, edgeCol, aIn, aMid, aRim) {
  ctx.save();
  pathPts(pts); ctx.clip();
  ctx.scale(1, FY);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.5, R * 1.02));
  g.addColorStop(0, hexA(inner, aIn));
  g.addColorStop(0.5, hexA(mid, aMid));
  g.addColorStop(0.82, hexA(mid, aRim * 0.8));
  g.addColorStop(1, hexA(edgeCol, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  ctx.restore();
}
function stainFill(pts, R, mid, edgeCol, a) {
  // 중심에 더 스며든 부드러운 얼룩 (링 밴드 없이 완만하게)
  ctx.save();
  pathPts(pts); ctx.clip();
  ctx.scale(1, FY);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.5, R));
  g.addColorStop(0, hexA(mid, a * 0.55));
  g.addColorStop(0.55, hexA(mid, a * 0.4));
  g.addColorStop(0.85, hexA(edgeCol, a * 0.18));
  g.addColorStop(1, hexA(edgeCol, 0));
  ctx.fillStyle = g;
  ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  ctx.restore();
}
function glowRim(pts, col, a, w) {
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  pathPts(pts);
  ctx.strokeStyle = hexA(col, a * 0.55); ctx.lineWidth = (w || 10); ctx.stroke();
  ctx.strokeStyle = hexA('#ffffff', a * 0.16); ctx.lineWidth = (w || 10) * 0.32; ctx.stroke();
  ctx.restore();
}
function inkStroke(pts, col, a, w) {
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  pathPts(pts);
  ctx.strokeStyle = hexA(col, a); ctx.lineWidth = w; ctx.stroke();
  ctx.restore();
}

function birth(t, life, delay) {
  const u = (t - delay) / life;
  if (u < 0) return -1;
  return u - Math.floor(u);
}
function riseAlpha(age) { return Math.sin(age * Math.PI); }

function flameTongue(x, y, h, w, lean, ang, fade, cel) {
  if (h < 1.2) return;
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  softDot(0, 0, w * 2.4, '#ff7a2e', 0.35 * fade);
  ctx.beginPath();
  ctx.moveTo(-w, 0);
  ctx.bezierCurveTo(-w * 1.05 + lean, -h * 0.28, -w * 0.15 + lean, -h * 0.58, lean * 0.35, -h);
  ctx.bezierCurveTo(w * 0.2 + lean, -h * 0.55, w * 1.05 + lean, -h * 0.28, w, 0);
  ctx.closePath();
  if (cel) {
    ctx.fillStyle = hexA('#ff7a2e', 0.96 * fade); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.48, -h * 0.06);
    ctx.bezierCurveTo(-w * 0.15 + lean, -h * 0.4, lean * 0.15, -h * 0.62, lean * 0.2, -h * 0.82);
    ctx.bezierCurveTo(w * 0.15 + lean, -h * 0.58, w * 0.4, -h * 0.35, w * 0.48, -h * 0.06);
    ctx.closePath();
    ctx.fillStyle = hexA('#ffd27a', 0.96 * fade); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w, 0);
    ctx.bezierCurveTo(-w * 1.05 + lean, -h * 0.28, -w * 0.15 + lean, -h * 0.58, lean * 0.35, -h);
    ctx.bezierCurveTo(w * 0.2 + lean, -h * 0.55, w * 1.05 + lean, -h * 0.28, w, 0);
    ctx.closePath();
    ctx.lineJoin = 'round'; ctx.lineWidth = 1.6; ctx.strokeStyle = hexA('#6a2614', 0.95 * fade); ctx.stroke();
  } else {
    ctx.fillStyle = hexA('#ff6a1e', 0.86 * fade); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, -1);
    ctx.bezierCurveTo(-w * 0.1 + lean, -h * 0.38, lean * 0.15, -h * 0.6, lean * 0.2, -h * 0.78);
    ctx.bezierCurveTo(w * 0.15 + lean, -h * 0.55, w * 0.4, -h * 0.32, w * 0.5, -1);
    ctx.closePath();
    ctx.fillStyle = hexA('#ffd27a', 0.82 * fade); ctx.fill();
  }
  ctx.restore();
}
function flameAng(a) {
  const out = Math.atan2(Math.sin(a) * FY, Math.cos(a));
  return lerp(out, -Math.PI / 2, 0.22) + Math.PI / 2;
}

function drawFlames(R, t, fade, sd, cel) {
  for (let i = 0; i < (cel ? 14 : 16); i++) {
    const a = i / (cel ? 14 : 16) * 6.283 + 0.15 * Math.sin(t * 5 + i);
    const back = clamp(0.15 + 0.95 * (-Math.sin(a) * 0.5 + 0.5), 0.14, 1);
    const flicker = 0.7 + 0.3 * Math.sin(t * 8 + i * 2);
    const h = (9 + 15 * hsh(sd + i)) * flicker * back;
    const w = (3.5 + 2 * hsh(sd + i * 3)) * (0.7 + 0.3 * back);
    const x = Math.cos(a) * R * 0.93, y = Math.sin(a) * R * 0.93 * FY;
    const ang = lerp(flameAng(a), 0, 0.62);
    flameTongue(x, y, h * fade, w, Math.sin(t * 5 + i) * 2.2, ang, fade, cel);
  }
}

/* ===== 틱: 링 없이 흩어진 파티클 버스트만 ===== */
function tickBurst(el, R, t, pulse, fade, sd, cel) {
  if (pulse <= 0.06) return;
  const [c, l, d] = EC6[el];
  const k = Math.floor(t / ZONE_TICK);
  const n = 12;
  for (let i = 0; i < n; i++) {
    const a = hsh(sd + k * 13 + i * 4.1) * 6.283;
    const rad = R * (0.15 + 0.8 * hsh(sd + k + i * 7)); // 반지름을 제각각 — 원형 링으로 안 모이게
    const lift = pulse * (8 + 10 * hsh(sd + i * 3));
    const spread = pulse * (4 + 6 * hsh(sd + i * 5));
    const x = Math.cos(a) * (rad + spread * (hsh(sd + i) - 0.3));
    const y = Math.sin(a) * rad * FY - lift;
    const al = pulse * fade;
    switch (el) {
      case 1: mote(x, y, 1.4 + 1.2 * pulse, i % 2 ? l : c, al); break;
      case 2:
        ctx.globalAlpha = al;
        ctx.beginPath(); ctx.ellipse(x, y, 2.2, 3, 0, 0, 6.283);
        ctx.fillStyle = l; ctx.fill();
        if (cel) { ctx.lineWidth = 1; ctx.strokeStyle = d; ctx.stroke(); }
        ctx.globalAlpha = 1; break;
      case 3: star4(x, y, 1.8 + 2 * pulse, '#ffffff', al); break;
      case 4: star4(x, y, 1.6 + 1.8 * pulse, '#fff7c2', al); break;
      case 5:
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + pulse);
        ctx.globalAlpha = al;
        ctx.beginPath(); ctx.ellipse(0, 0, 3.8, 1.7, 0, 0, 6.283);
        ctx.fillStyle = i % 2 ? '#8fcf7a' : l; ctx.fill();
        if (cel) { ctx.lineWidth = 1; ctx.strokeStyle = d; ctx.stroke(); }
        ctx.restore(); break;
      case 6:
        ctx.save(); ctx.translate(x, y); ctx.rotate(pulse * 4 + i);
        ctx.globalAlpha = al; ctx.fillStyle = c;
        ctx.fillRect(-2, -1.4, 4, 2.8);
        if (cel) { ctx.strokeStyle = d; ctx.lineWidth = 1; ctx.strokeRect(-2, -1.4, 4, 2.8); }
        ctx.restore(); break;
      case 7: (cel ? celMote : mote)(x, y, 2 + 2 * pulse, l, d, al); break;
      case 8: star4(x, y, 2 + 2.2 * pulse, '#fffbe8', al); break;
      case 9: mote(x, y, 1.5 + pulse, l, al); break;
      default:
        ctx.save(); ctx.translate(x, y); ctx.rotate(i + pulse * 3);
        ctx.globalAlpha = al; ctx.fillStyle = d; ctx.fillRect(-1.8, -1.2, 3.6, 2.4); ctx.restore();
    }
  }
}

/* ===== 지속 파티클 (속성별) — 퍼지는 원 패턴 없음 ===== */
function persistParts(el, R, t, fade, sd, cel, count) {
  const [c, l, d] = EC6[el];
  const n = count || 16;
  for (let i = 0; i < n; i++) {
    const life = 0.7 + 0.5 * hsh(sd + i);
    const age = birth(t, life, hsh(sd + i * 2) * 0.7);
    if (age < 0) continue;
    const a0 = hsh(sd + i * 7) * 6.283;
    const rad = R * (0.2 + 0.72 * hsh(sd + i * 9));
    const al = riseAlpha(age) * fade;
    let x, y;
    switch (el) {
      case 1: // 불씨 상승
        x = Math.cos(a0) * rad + Math.sin(age * 6 + i) * 4;
        y = Math.sin(a0) * rad * FY - age * (20 + 14 * hsh(sd + i));
        if (cel) celMote(x, y, 1.5 + 1.2 * (1 - age), age > 0.5 ? l : c, d, al);
        else mote(x, y, 1.2 + 1.3 * (1 - age), age > 0.5 ? l : c, al);
        break;
      case 2: // 물방울 튐 (동심원 없음)
        x = Math.cos(a0) * rad;
        y = Math.sin(a0) * rad * FY - Math.sin(age * Math.PI) * (9 + 9 * hsh(sd + i));
        ctx.globalAlpha = al;
        ctx.beginPath(); ctx.ellipse(x, y, 2.3, 3.1, 0, 0, 6.283);
        ctx.fillStyle = l; ctx.fill();
        if (cel) { ctx.lineWidth = 1.1; ctx.strokeStyle = d; ctx.stroke(); }
        ctx.globalAlpha = 1; break;
      case 3:
        x = Math.cos(a0) * rad; y = Math.sin(a0) * rad * FY - age * 10;
        if (i % 3 === 0 && !cel) softDot(x, y, 7 + 3 * age, c, 0.18 * al);
        else star4(x, y, 1.6 + 2.1 * Math.sin(age * Math.PI), '#ffffff', al);
        break;
      case 4:
        x = Math.cos(a0) * rad; y = Math.sin(a0) * rad * FY;
        if (age < 0.5) star4(x, y, 1.8 * (1 - age) + 0.6, '#fff7c2', al);
        break;
      case 5: {
        const a = -t * 2.6 + i * 0.4 + hsh(sd + i);
        const rr = R * (0.4 + 0.5 * hsh(sd + i * 3) + 0.05 * Math.sin(t * 3 + i));
        x = Math.cos(a) * rr; y = Math.sin(a) * rr * FY - 3 - 3 * Math.sin(t * 4 + i);
        ctx.save(); ctx.translate(x, y); ctx.rotate(a * 1.6); ctx.globalAlpha = fade * 0.85;
        ctx.beginPath(); ctx.ellipse(0, 0, 4.3, 1.9, 0, 0, 6.283);
        ctx.fillStyle = i % 2 ? '#8fcf7a' : (cel ? '#e8fff6' : l); ctx.fill();
        if (cel) { ctx.lineWidth = 1.1; ctx.strokeStyle = d; ctx.stroke(); }
        ctx.restore(); break;
      }
      case 6:
        x = Math.cos(a0) * rad; y = Math.sin(a0) * rad * FY - Math.sin(age * Math.PI) * (6 + 7 * hsh(sd + i));
        if (i % 2 === 0) {
          const r = 2.4 + 1.6 * hsh(sd + i * 3);
          ctx.save(); ctx.translate(x, y); ctx.rotate(age * 4 + i); ctx.globalAlpha = al;
          ctx.beginPath();
          for (let k = 0; k < 5; k++) {
            const aa = k * 1.256, rr = r * (0.75 + 0.25 * hsh(k + i));
            ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
          }
          ctx.closePath(); ctx.fillStyle = c; ctx.fill();
          if (cel) { ctx.lineWidth = 1.2; ctx.strokeStyle = d; ctx.stroke(); }
          ctx.restore();
        } else softDot(x, y - age * 8, 6 + 4 * age, '#e2d2b4', 0.22 * al);
        break;
      case 7: {
        const seed = Math.floor((t - age * life) / life);
        const a1 = hsh(sd + i * 6 + seed) * 6.283;
        const rad1 = R * (0.18 + 0.68 * hsh(sd + i * 9 + seed));
        x = Math.cos(a1) * rad1; y = Math.sin(a1) * rad1 * FY - age * 6;
        const r0 = 2.2 + 4.0 * age * (age < 0.82 ? 1 : Math.max(0, 1 - (age - 0.82) / 0.18));
        if (r0 > 0.7) {
          ctx.globalAlpha = (age < 0.82 ? riseAlpha(age / 0.82) : (1 - (age - 0.82) / 0.18)) * fade;
          ctx.beginPath(); ctx.arc(x, y, r0, 0, 6.283);
          ctx.fillStyle = l; ctx.fill();
          if (cel) { ctx.lineWidth = 1.2; ctx.strokeStyle = d; ctx.stroke(); }
          else { ctx.lineWidth = 1; ctx.strokeStyle = d; ctx.stroke(); }
          ctx.beginPath(); ctx.arc(x - r0 * 0.28, y - r0 * 0.3, r0 * 0.26, 0, 6.283);
          ctx.fillStyle = 'rgba(255,255,255,0.55)'; ctx.fill();
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 8:
        x = Math.cos(a0) * rad; y = Math.sin(a0) * rad * FY - age * 16;
        star4(x, y, 1.6 + 2.2 * Math.sin(age * Math.PI), '#fffbe8', al);
        break;
      case 9: {
        const a = a0 + age * 1.6;
        const rr = R * (0.85 - age * 0.4);
        x = Math.cos(a) * rr; y = Math.sin(a) * rr * FY - age * 7;
        if (i % 2 === 0 && !cel) softDot(x, y, 6 + 4 * age, d, 0.22 * al);
        else if (cel) celMote(x, y, 1.8 + (1 - age), l, d, al);
        else mote(x, y, 1.3, l, al);
        break;
      }
      default:
        x = Math.cos(a0) * (R * (0.3 + 0.55 * age));
        y = Math.sin(a0) * (R * (0.3 + 0.55 * age)) * FY - Math.sin(age * Math.PI) * 7;
        ctx.save(); ctx.translate(x, y); ctx.rotate(age * 5 + i); ctx.globalAlpha = al;
        ctx.fillStyle = i % 2 ? c : d; ctx.fillRect(-1.7, -1.2, 3.4, 2.4);
        if (cel) { ctx.strokeStyle = '#3a2a18'; ctx.lineWidth = 0.8; ctx.strokeRect(-1.7, -1.2, 3.4, 2.4); }
        ctx.restore();
    }
  }
}

/* ===== 가장자리 재질 오브젝트 (시안 3 주력, 1·4에도 약하게) ===== */
function edgeMatter(el, R, t, fade, sd, cel, heavy) {
  const [c, l, d] = EC6[el];
  const mul = heavy ? 1 : 0.55;
  switch (el) {
    case 1: drawFlames(R, t, fade * (heavy ? 1 : 0.75), sd, cel); break;
    case 2: // 가장자리 포말 (동심원 아님)
      for (let i = 0; i < (heavy ? 12 : 7); i++) {
        const a = i / (heavy ? 12 : 7) * 6.283 + t * 0.35 + hsh(sd + i) * 0.2;
        const x = Math.cos(a) * R * 0.9, y = Math.sin(a) * R * 0.9 * FY;
        ctx.globalAlpha = fade * 0.75 * mul;
        ctx.beginPath(); ctx.ellipse(x, y, 4.2, 1.8, a, 0, 6.283);
        ctx.fillStyle = '#ffffff'; ctx.fill();
        if (cel) { ctx.lineWidth = 1; ctx.strokeStyle = d; ctx.stroke(); }
      }
      ctx.globalAlpha = 1; break;
    case 3:
      for (let i = 0; i < (heavy ? 10 : 6); i++) {
        const a = i / (heavy ? 10 : 6) * 6.283 + hsh(sd + i) * 0.2;
        const h = (5 + 6 * hsh(sd + i * 3)) * (heavy ? 1 : 0.75);
        const x = Math.cos(a) * R * 0.9, y = Math.sin(a) * R * 0.9 * FY;
        const tw = 0.8 + 0.2 * Math.sin(t * 5 + i);
        ctx.globalAlpha = fade * tw;
        ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x, y - h); ctx.lineTo(x + 3, y); ctx.closePath();
        ctx.fillStyle = '#eafaff'; ctx.fill();
        ctx.lineWidth = cel || heavy ? 1.2 : 1; ctx.strokeStyle = d; ctx.stroke();
      }
      if (heavy) {
        ctx.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * 6.283 + hsh(sd + i) * 0.3;
          const Len = R * (0.55 + 0.3 * hsh(sd + i * 2));
          ctx.globalAlpha = fade * 0.7;
          jag(Math.cos(a) * R * 0.2, Math.sin(a) * R * 0.2 * FY, Math.cos(a) * Len, Math.sin(a) * Len * FY, 4, 3, sd + i * 8);
          ctx.lineWidth = 1.8; ctx.strokeStyle = '#ffffff'; ctx.stroke();
        }
        ctx.lineCap = 'butt';
      }
      ctx.globalAlpha = 1; break;
    case 4: {
      const k = Math.floor(t * 10);
      ctx.lineCap = 'round';
      for (let i = 0; i < (heavy ? 5 : 3); i++) {
        const a0 = hsh(sd + k * 4 + i * 3) * 6.283, a1 = a0 + 0.55 + 0.6 * hsh(k + i);
        const r0 = R * (0.7 + 0.22 * hsh(k + i * 2)), r1 = R * (0.72 + 0.22 * hsh(k + i * 5));
        const x0 = Math.cos(a0) * r0, y0 = Math.sin(a0) * r0 * FY;
        const x1 = Math.cos(a1) * r1, y1 = Math.sin(a1) * r1 * FY;
        ctx.globalAlpha = fade;
        jag(x0, y0, x1, y1, 4, 4, sd + k + i);
        ctx.lineWidth = cel ? 3.8 : 3.2; ctx.strokeStyle = '#5a4708'; ctx.stroke();
        ctx.lineWidth = cel ? 2 : 1.6; ctx.strokeStyle = c; ctx.stroke();
        ctx.lineWidth = 0.8; ctx.strokeStyle = '#fff7c2'; ctx.stroke();
      }
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
    }
    case 5:
      // 짧은 바람 획만 (닫힌 원/팽창 원 금지)
      ctx.lineCap = 'round';
      for (let i = 0; i < (heavy ? 6 : 4); i++) {
        const rr = R * (0.55 + 0.08 * i);
        const a0 = -t * (2.2 - i * 0.2) + i * 1.15;
        ctx.globalAlpha = fade * (0.75 - i * 0.08);
        ctx.beginPath(); ctx.ellipse(0, -2, rr, rr * FY, 0, a0, a0 + 1.15);
        ctx.lineWidth = 2.6 - i * 0.2;
        ctx.strokeStyle = i % 2 ? '#ffffff' : (cel ? '#3d7a64' : c);
        ctx.stroke();
      }
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
    case 6:
      ctx.lineCap = 'round';
      if (heavy) {
        for (let i = 0; i < 7; i++) {
          const a = i / 7 * 6.283 + hsh(sd + i) * 0.3;
          const Len = R * (0.5 + 0.4 * hsh(sd + i * 2));
          ctx.globalAlpha = fade;
          jag(0, 0, Math.cos(a) * Len, Math.sin(a) * Len * FY, 4, 3.2, sd + i * 5);
          ctx.lineWidth = cel ? 2.6 : 2.2; ctx.strokeStyle = '#4a2e14'; ctx.stroke();
        }
      }
      for (let i = 0; i < (heavy ? 8 : 5); i++) {
        const a = i / (heavy ? 8 : 5) * 6.283 + hsh(sd + i) * 0.3;
        const r = (2.6 + 1.8 * hsh(sd + i * 3)) * mul;
        const x = Math.cos(a) * R * 0.9, y = Math.sin(a) * R * 0.9 * FY;
        ctx.save(); ctx.translate(x, y); ctx.rotate(a + t * 0.1); ctx.globalAlpha = fade;
        ctx.beginPath();
        for (let k = 0; k < 5; k++) {
          const aa = k * 1.256, rr = r * (0.75 + 0.25 * hsh(k + i));
          ctx.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        ctx.closePath(); ctx.fillStyle = c; ctx.fill();
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#4a2e14'; ctx.stroke();
        ctx.restore();
      }
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
    case 8:
      for (let i = 0; i < (heavy ? 10 : 6); i++) {
        const a = t * 0.4 + i * (6.283 / (heavy ? 10 : 6));
        const tw = 0.7 + 0.3 * Math.sin(t * 4 + i);
        star4(Math.cos(a) * R * 0.9, Math.sin(a) * R * 0.9 * FY, 2.8 * tw * (heavy ? 1.15 : 0.9), '#fffbe8', fade * 0.95);
      }
      break;
    case 9:
      // 가장자리 연기 촉수 — 짧은 획, 닫힌 원 아님
      ctx.lineCap = 'round';
      for (let i = 0; i < (heavy ? 7 : 4); i++) {
        const a0 = i * 0.9 + t * 1.4;
        const rr = R * 0.88;
        ctx.globalAlpha = fade * 0.65;
        ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * FY, 0, a0, a0 + 0.85);
        ctx.lineWidth = 2.8; ctx.strokeStyle = l; ctx.stroke();
        if (cel) { ctx.lineWidth = 1.1; ctx.strokeStyle = d; ctx.stroke(); }
      }
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
    case 0:
      ctx.lineCap = 'round';
      for (let i = 0; i < (heavy ? 8 : 5); i++) {
        const a = i / (heavy ? 8 : 5) * 6.283 + hsh(sd + i) * 0.25;
        ctx.globalAlpha = fade;
        jag(Math.cos(a) * R * 0.55, Math.sin(a) * R * 0.55 * FY, Math.cos(a) * R * 0.94, Math.sin(a) * R * 0.94 * FY, 3, 2.2, sd + i);
        ctx.lineWidth = cel ? 2.4 : 1.8; ctx.strokeStyle = d; ctx.stroke();
      }
      ctx.lineCap = 'butt'; ctx.globalAlpha = 1; break;
    case 7:
      // 가장자리 방울은 persistParts가 담당. heavy일 때 가장자리 고정 방울 조금
      if (heavy) {
        for (let i = 0; i < 6; i++) {
          const a = i / 6 * 6.283 + 0.1 * Math.sin(t * 2 + i);
          const ph = (t * 0.8 + hsh(sd + i)) % 1, r0 = 2 + 2.4 * Math.sin(ph * Math.PI);
          ctx.globalAlpha = fade * 0.8;
          ctx.beginPath(); ctx.arc(Math.cos(a) * R * 0.88, Math.sin(a) * R * 0.88 * FY, r0, 0, 6.283);
          ctx.fillStyle = l; ctx.fill(); ctx.lineWidth = 1.1; ctx.strokeStyle = d; ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
      break;
  }
}

function celBase(pts, R, fade, c, l, d) {
  ctx.save();
  pathPts(pts); ctx.clip();
  ctx.scale(1, FY);
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(0.5, R));
  g.addColorStop(0, hexA(l, 0.03 * fade));
  g.addColorStop(0.5, hexA(c, 0.10 * fade));
  g.addColorStop(0.8, hexA(c, 0.38 * fade));
  g.addColorStop(1, hexA(d, 0));
  ctx.fillStyle = g; ctx.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8);
  ctx.restore();
  ctx.save();
  pathPts(pts);
  ctx.strokeStyle = hexA(c, 0.35 * fade); ctx.lineWidth = 10; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
  inkStroke(pts, d, 0.95 * fade, 3.4);
}

/* ===== 시안별 본체 ===== */
function drawStyle1(el, R, t, fade, sd, pulse) { // 카툰 셀셰이딩
  const [c, l, d] = EC6[el];
  const pts = edgePts(R, t * (el === 4 ? 2 : 0.9), sd, el === 6 ? 0.09 : 0.065, el === 6 || el === 3 ? 28 : 32, el === 3 || el === 6 || el === 4 || el === 0);
  celBase(pts, R, fade, c, l, d);
  edgeMatter(el, R, t, fade, sd, true, el === 1 || el === 3 || el === 6);
  persistParts(el, R, t, fade, sd, true, 14);
  tickBurst(el, R, t, pulse, fade, sd, true);
}



// Bridge only the native passive ground-zone drawing. Damage, ticks and
// duration continue to run in the existing combat update loop.
const nativeDraw=drawZone6;
const api=window.WDZoneV3={style:1,excluded:[2,8],nativeDraw,errors:[]};
drawZone6=function(z){
  const el=z.T?.el||0;
  if(el===2||el===8)return nativeDraw.apply(this,arguments);
  const t=z.freezeT??z.t,duration=z.dur;
  if(!(duration>0)||t<0||t>=duration)return;
  zoneSnd10(z,el);
  const pop=Math.min(.5,duration*.25),die=Math.min(.45,duration*.25),left=duration-t;
  let scale,fade;
  if(t<pop){const a=pop*.52;scale=t<a?.18+.96*(t/a):1.14-.14*ease.io((t-a)/(pop-a));fade=clamp(t/(pop*.2),0,1);}
  else if(left<die){const q=left/die;scale=.72+.28*q;fade=q*q;}
  else{scale=1+.012*Math.sin(t*2.3);fade=1;}
  const R=z.r*scale,interval=ROLES[z.T?.role]?.tick||.5,tick=(t%interval)/interval;
  const pulse=tick<.22?Math.sin(tick/.22*Math.PI):0;
  if(R<2||fade<=.01)return;
  const seed=z.sd??(11+(z.T?.id||0)*17.3+z.x*.013+z.y*.007);
  ctx.save();
  try{ctx.translate(z.x,z.y);softDot(0,3,R*1.12,'#3a2a18',.12*fade);drawStyle1(el,R,t,fade,seed,pulse);}
  catch(e){if(api.errors.length<10)api.errors.push(String(e));throw e;}
  finally{ctx.restore();}
};
Object.assign(window.__wd,{drawZone6});

})(ctx);
