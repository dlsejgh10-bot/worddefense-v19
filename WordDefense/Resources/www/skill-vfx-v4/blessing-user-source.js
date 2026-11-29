/* Standalone adapter for the original v4 buffer VFX. */
globalThis.OriginalBlessing = (() => {
  function factory(ctx) {
    const P = {atk(){},shake(){}}, S={}, H=n=>hsh(n);
    const PM={T:null,al:[]}, W=()=>({G:{mobs:[]}}), base=()=>[];
const cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const seg = (t, a, b) => cl((t - a) / (b - a));
const E = { out: q => 1 - (1 - q) * (1 - q), out3: q => 1 - Math.pow(1 - q, 3), out5: q => 1 - Math.pow(1 - q, 5), in: q => q * q, in3: q => q * q * q, io: q => q < .5 ? 2 * q * q : 1 - Math.pow(-2 * q + 2, 2) / 2,
  back: q => { const c = 2.2; return 1 + (c + 1) * Math.pow(q - 1, 3) + c * Math.pow(q - 1, 2); }, bell: q => Math.sin(cl(q) * Math.PI) };

const clamp = cl;
function hexA(h, a) { const n = parseInt(h.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${clamp(a, 0, 1).toFixed(3)})`; }
function hsh(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
function star4(x, y, r, col, a) { ctx.globalAlpha = a; ctx.beginPath(); for (let i = 0; i < 8; i++) { const ang = i * Math.PI / 4 - Math.PI / 2, rr2 = i % 2 ? r * 0.28 : r; ctx.lineTo(x + Math.cos(ang) * rr2, y + Math.sin(ang) * rr2); } ctx.closePath(); ctx.fillStyle = col; ctx.fill(); ctx.globalAlpha = 1; }
P.bloom = (x, y, r, col, a) => { if (a <= 0.004 || r <= 0.5) return; a = cl(a); ctx.save(); ctx.globalCompositeOperation = 'lighter'; const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, hexA(col, a)); g.addColorStop(0.2, hexA(col, a * 0.6)); g.addColorStop(0.45, hexA(col, a * 0.22)); g.addColorStop(0.72, hexA(col, a * 0.06)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.restore(); };

P.rays = (x, y, n, L0, L1, w, col, a, rot = 0, sd = 1) => { if (a <= 0.004 || L1 <= 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) { const an = rot + i * 6.283 / n + (H(sd + i) - 0.5) * 0.35, L = L0 + (L1 - L0) * H(sd + i * 2.3), ww = w * (0.6 + 0.6 * H(sd + i * 4.1)); const ex = x + Math.cos(an) * L, ey = y + Math.sin(an) * L;
    const g = ctx.createLinearGradient(x, y, ex, ey); g.addColorStop(0, hexA(col, a)); g.addColorStop(0.6, hexA(col, a * 0.5)); g.addColorStop(1, hexA(col, 0)); ctx.fillStyle = g;
    ctx.beginPath(); ctx.moveTo(x + Math.cos(an + 1.57) * ww, y + Math.sin(an + 1.57) * ww); ctx.lineTo(ex, ey); ctx.lineTo(x + Math.cos(an - 1.57) * ww, y + Math.sin(an - 1.57) * ww); ctx.closePath(); ctx.fill(); }
  ctx.restore(); };

P.ringGlow = (x, y, r, fy, w, col, a) => { if (a <= 0.004 || r <= 1) return; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.scale(1, fy);
  const r0 = Math.max(0, r - w * 2), r1 = r + w * 2, g = ctx.createRadialGradient(0, 0, r0, 0, 0, r1), m = (r - r0) / (r1 - r0);
  g.addColorStop(0, hexA(col, 0)); g.addColorStop(Math.max(0, m - 0.25), hexA(col, a * 0.25)); g.addColorStop(m, hexA(col, a)); g.addColorStop(Math.min(1, m + 0.25), hexA(col, a * 0.25)); g.addColorStop(1, hexA(col, 0));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r1, 0, 6.283); ctx.fill(); ctx.globalAlpha = cl(a); ctx.lineWidth = Math.max(1, w * 0.35); ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke(); ctx.restore(); };

P.twinkle = (x, y, r, a, rot = 0, col = '#fff6c8') => { if (a <= 0.01 || r < 0.5) return; P.bloom(x, y, r * 2.2, col, a * 0.6); ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.translate(x, y); ctx.rotate(rot); star4(0, 0, r, '#ffffff', cl(a)); ctx.rotate(0.785); star4(0, 0, r * 0.5, col, cl(a * 0.8)); ctx.restore(); ctx.globalAlpha = 1; };
// Install inside the original sc4c.js scope, or use with the comparison player.
const blessingVariants = [
  {name:'은은한 두 겹', size:44, core:.56, gather:.19, ground:.10, rings:[[0,4.5,.77],[.12,2.4,.24]]},
  {name:'얇은 한 겹', size:32, core:.48, gather:0, ground:0, rings:[[0,2.1,.67]]},
  {name:'부드러운 한 겹', size:47, core:.39, gather:.12, ground:.095, rings:[[0,5.6,.48]]}
];

function quietBlessingCharge(hd,t,tb,variant) {
  const q=seg(t,.12,tb);
  if(q<=0||t>=tb+.03)return;
  const k=E.in(q);
  P.bloom(hd.x,hd.y,variant.size*(.72+.28*q),'#ffcf3a',(.24+.76*k)*variant.core);
  if(variant.gather>0){
    const rq=(q*1.1)%1;
    P.ringGlow(hd.x,hd.y,7+29*(1-rq),.9,1.6,'#ffe27a',E.bell(rq)*k*variant.gather);
  }
  P.twinkle(hd.x,hd.y,4+4*k,.35+.32*k,t*4);
}

function quietBlessingGround(C,t,tb,Rm,variant) {
  const q=seg(t,tb,tb+.7);
  if(q<=0||q>=1||variant.ground<=0)return;
  const r=Rm*E.out(q);
  ctx.save();
  ctx.globalCompositeOperation='lighter';
  ctx.translate(C.x,C.y+10);ctx.scale(1,.62);
  const glow=ctx.createRadialGradient(0,0,0,0,0,r);
  glow.addColorStop(0,hexA('#ffd84a',0));
  glow.addColorStop(.8,hexA('#ffd84a',variant.ground*(1-q)));
  glow.addColorStop(1,hexA('#ffd84a',0));
  ctx.fillStyle=glow;ctx.beginPath();ctx.arc(0,0,r,0,Math.PI*2);ctx.fill();
  ctx.restore();
}

function quietBlessingWave(C,t,tb,Rm,variant) {
  for(const [delay,width,alpha] of variant.rings){
    const q=seg(t,tb+delay,tb+.8+delay);
    if(q<=0||q>=1)continue;
    const radius=20+(Rm-(delay>0?25:0))*E.out(q);
    P.ringGlow(C.x,C.y+10,radius,.62,1+width*(1-q),'#ffdf70',alpha*(1-E.in(q)));
  }
}

    return { names: blessingVariants.map(v=>v.name), create(index,caster,allies) {
      const variant=blessingVariants[index];
      PM.T=caster; PM.al=allies;
S.buffer = { dur: 3.0,
  init() { const T = this.T = PM.T; this.al = PM.al.filter(Boolean); this.base = base(W().G.mobs, [T, ...this.al]); this.C = { x: T.x, y: T.y + 8 }; this.tb = 0.5; this.Rm = 190;
    this.ti = this.al.map(a => this.tb + 0.05 + 0.45 * Math.pow(Math.hypot(a.x - T.x, (a.y - T.y) / 0.62) / this.Rm, 1.6)); },
  update(t) { const { T } = this; P.atk(T, t, this.tb, 0.5); if (t >= this.tb) P.shake(this.tb, 3.5, 0.25);
    this.al.forEach((a, i) => { const th = this.ti[i]; if (t >= th && t < th + 0.14) { a.flash = 0.5; a.flashCol = '#fff3b0'; } else a.flash = 0; }); T.flash = (t >= this.tb && t < this.tb + 0.12) ? 0.4 : 0; T.flashCol = '#fff3b0'; },
  ground(t) { const { C, tb, Rm } = this;
    quietBlessingGround(C,t,tb,Rm,variant);
  },
  top(t) { const { C, tb, Rm, T } = this, hd = { x: T.x, y: T.y - 46 };
    quietBlessingCharge(hd,t,tb,variant);
    { const q = seg(t, tb, tb + 0.55); if (q > 0 && q < 1) { P.bloom(hd.x, hd.y, 140 * (1 - q * 0.5), '#ffcf3a', 1 - q); P.bloom(hd.x, hd.y, 50 * (1 - q), '#ffffff', 1 - seg(q, 0, 0.4)); P.rays(hd.x, hd.y, 14, 40 * E.out5(q), 120 * E.out5(seg(q, 0, 0.4)), 8 * (1 - q), '#ffe27a', 1 - q, q * 0.5, 13); } }
    quietBlessingWave(C,t,tb,Rm,variant);
    this.al.forEach((a, i) => { const th = this.ti[i], q = seg(t, th, th + 0.7);
      if (q > 0 && q < 1) { const fa = 1 - E.in(q), w = 44 * (1 - 0.6 * E.out(q)), hq = E.out5(seg(q, 0, 0.25)); ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const yT = a.y + 19 - 140 * hq; const g = ctx.createLinearGradient(0, a.y + 19, 0, yT); g.addColorStop(0, hexA('#ffd84a', 0.85 * fa)); g.addColorStop(0.6, hexA('#ffd84a', 0.35 * fa)); g.addColorStop(1, hexA('#ffd84a', 0));
        const gx = ctx.createLinearGradient(a.x - w / 2, 0, a.x + w / 2, 0); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(a.x, a.y + 19, w / 2, w * 0.18, 0, 0, Math.PI); ctx.lineTo(a.x - w / 2, yT); ctx.lineTo(a.x + w / 2, yT); ctx.closePath(); ctx.fill();
        const g2 = ctx.createLinearGradient(0, a.y + 19, 0, yT); g2.addColorStop(0, hexA('#ffffff', 0.95 * fa)); g2.addColorStop(1, hexA('#ffffff', 0)); ctx.fillStyle = g2; ctx.fillRect(a.x - w * 0.12, yT, w * 0.24, a.y + 19 - yT); ctx.restore();
        P.bloom(a.x, a.y - 10, 60 * fa, '#ffe27a', 0.7 * fa); const pulse=1-seg(t,th,th+.23); P.ringGlow(a.x, a.y + 19, 10 + 36 * E.out(1-pulse), 0.36, 4 * pulse + 1, '#fff3b0', pulse); }
    });
  } };
      S.buffer.init(); return S.buffer;
    }};
  }
  return { names:factory(null).names, create(ctx,index,caster,allies){
    return factory(ctx).create(index,caster,allies);
  }};
})();
