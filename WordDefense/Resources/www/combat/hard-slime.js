/* 12/11 사용자 지시: 하드 1~20웨 슬라임 = 투구 쓴 새 그림 (일반 / 정예 / 보스). 이름은 알아서.
   그림 = combat/hard-slime/*.webp (사용자 시안 3마리를 잘라 배경 투명). 크기·판정은 원래 슬라임 그대로 (그림만 바뀜) */
(() => {
  'use strict';
  if (typeof spawnMob !== 'function' || typeof SPR === 'undefined') return;
  /* 12/11 사용자 지시: 하드 41~60웨 골렘 자리 = 오크 (combat/hard-orc) */
  const SETS = [
    { from: 'slime', to: 'hslime', dir: 'hard-slime', file: 'slime', w0: 1, w1: 20, H: [36, 64.8, 99.5], name: ['기사 슬라임', '정예 기사 슬라임', '킹 기사 슬라임'] },
    { from: 'golem', to: 'horc', dir: 'hard-orc', file: 'orc', w0: 41, w1: 60, H: [46, 82.8, 99.5], name: ['오크', '정예 오크', '킹오크'] },
  ];
  const MAP = {}, NAME = {}, RANGE = {};
  for (const S of SETS) ['', '_e', '_b'].forEach((suf, i) => {
    const k = 'v_' + S.to + suf; MAP['v_' + S.from + suf] = k; NAME[k] = S.name[i]; RANGE[k] = [S.w0, S.w1];
    const im = new Image(); im.src = 'combat/' + S.dir + '/' + S.file + suf + '.webp?v=20261211a';
    im.onload = () => { try { const sp = prepSprite(im, 200, S.H[i]); if (suf === '_b' && typeof prepBossBannerSprite === 'function') sp.banner = prepBossBannerSprite(sp); SPR.mobs[k] = sp; } catch (e) { console.warn('hard-mob', e); } };
  });
  const swap = (key, n) => { const k = MAP[key], R = k && RANGE[k]; return (R && typeof G !== 'undefined' && G && G.hard && !G.wb && (n | 0) >= R[0] && (n | 0) <= R[1] && SPR.mobs[k]) ? k : key; };
  window.WDHardSlime = { key: swap };

  const _sp = spawnMob;
  spawnMob = function (q) {
    const n0 = G.mobs.length; const r = _sp.apply(this, arguments);
    try { if (G.mobs.length > n0) { const m = G.mobs[G.mobs.length - 1]; if (m && MAP[m.vis]) m.vis = swap(m.vis, q && q.wave); } } catch (e) {}
    return r;
  };
  if (typeof mobName === 'function') { const _mn = mobName; mobName = function (m) { return m && NAME[m.vis] ? NAME[m.vis] : _mn.apply(this, arguments); }; }
})();
