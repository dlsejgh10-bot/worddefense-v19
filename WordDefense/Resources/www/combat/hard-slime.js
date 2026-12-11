/* 12/11 사용자 지시: 하드 1~20웨 슬라임 = 투구 쓴 새 그림 (일반 / 정예 / 보스). 이름은 알아서.
   그림 = combat/hard-slime/*.webp (사용자 시안 3마리를 잘라 배경 투명). 크기·판정은 원래 슬라임 그대로 (그림만 바뀜) */
(() => {
  'use strict';
  if (typeof spawnMob !== 'function' || typeof SPR === 'undefined') return;
  /* 12/11 사용자 지시: 하드 41~60웨 골렘 자리 = 오크 (combat/hard-orc) */
  const SETS = [
    { from: 'slime', to: 'hslime', dir: 'hard-slime', file: 'slime', w0: 1, w1: 20, H: [36, 64.8, 99.5], name: ['기사 슬라임', '정예 기사 슬라임', '킹 기사 슬라임'] },
    { from: 'goblin', to: 'htree', dir: 'hard-tree', file: 'tree', w0: 21, w1: 40, H: [45, 81, 99.5], name: ['나무 정령', '정예 나무 정령', '킹 나무 정령'] },   /* 12/11 사용자 지시: 하드 21~40웨 고블린 = 나무 몹 (시안 1줄) */
    { from: 'golem', to: 'horc', dir: 'hard-orc', file: 'orc', w0: 41, w1: 60, H: [46, 82.8, 99.5], name: ['오크', '정예 오크', '킹오크'] },
  ];
  const MAP = {}, NAME = {}, RANGE = {};
  for (const S of SETS) ['', '_e', '_b'].forEach((suf, i) => {
    const k = 'v_' + S.to + suf; MAP['v_' + S.from + suf] = k; NAME[k] = S.name[i]; RANGE[k] = [S.w0, S.w1];
    const im = new Image(); im.src = 'combat/' + S.dir + '/' + S.file + suf + '.webp?v=20261211b';
    im.onload = () => { try { const sp = prepSprite(im, 200, S.H[i]); if (suf === '_b' && typeof prepBossBannerSprite === 'function') sp.banner = prepBossBannerSprite(sp); SPR.mobs[k] = sp; } catch (e) { console.warn('hard-mob', e); } };
  });
  /* 12/11 사용자 지시: 하드 61웨 이후 해골 잡몹 = 속성 기사 (combat/hard-knight/knight-1~9.png), 이번 판 몹 속성에 맞는 기사. 정예·보스는 그림 오면 */
  const KN = {}, KNAME = ['불꽃 기사', '물결 기사', '얼음 기사', '번개 기사', '바람 기사', '대지 기사', '독 기사', '빛 기사', '어둠 기사'];
  for (let i = 1; i <= 9; i++) { const k = 'v_hknight' + i, im = new Image(); im.src = 'combat/hard-knight/knight-' + i + '.png?v=20261211a';
    im.onload = () => { try { SPR.mobs[k] = prepSprite(im, 200, 47); KN[i] = k; } catch (e) { console.warn('hard-knight', e); } }; NAME[k] = KNAME[i - 1]; }
  const knight = (key, n, m) => { const e = (m && m.hardEl) | 0 || (typeof G !== 'undefined' && G && G.hardEl) | 0; return (key === 'v_skeleton' && e >= 1 && e <= 9 && KN[e] && typeof G !== 'undefined' && G && G.hard && !G.wb && (n | 0) >= 61) ? KN[e] : key; };   /* 12/11 사용자 지시: 몹 속성(G.hardEl 1~9 = 불·물·얼음·번개·바람·땅·독·빛·어둠)에 맞는 기사 */
  /* 12/11 사용자 지시: 하드 61웨 이후 정예 해골 = 속성 정예 기사 (combat/hard-eknight/eknight-1~9.webp, 깃털 투구). 몹 속성에 맞춤 */
  const EK = {}, EKIM = {}, EKNAME = KNAME.map(n => '정예 ' + n);
  for (let i = 1; i <= 9; i++) { const k = 'v_hekn' + i, im = new Image(); im.src = 'combat/hard-eknight/eknight-' + i + '.webp?v=20261211a'; EKIM[i] = im;
    im.onload = () => { try { SPR.mobs[k] = prepSprite(im, 200, 84.6); EK[i] = k; } catch (e) { console.warn('hard-eknight', e); } }; NAME[k] = EKNAME[i - 1]; }
  /* 12/11 사용자 지시: 61웨+ 하드 보스 '킹해골' → 그 웨이브 속성 기사 (정예 기사 그림을 보스 크기로), 이름 '킹 ○○ 기사' */
  /* 12/11 사용자 지시: 킹 기사 전용 그림 (combat/hard-kknight/kknight-1~9.webp, 왕관 + 속성 지팡이). 못 읽으면 정예 기사 그림 */
  const KKIM = {}, KKOK = {};
  for (let i = 1; i <= 9; i++) { const im = new Image(); im.onload = () => { KKOK[i] = 1; }; im.src = 'combat/hard-kknight/kknight-' + i + '.webp?v=20261211a'; KKIM[i] = im; }
  const kknight = (key, n, m) => {
    const e = (m && m.hardEl) | 0 || (typeof G !== 'undefined' && G && G.hardEl) | 0;
    if (!(typeof key === 'string' && key.indexOf('v_skeleton_b') === 0 && e >= 1 && e <= 9 && EK[e] && EKIM[e] && typeof G !== 'undefined' && G && G.hard && !G.wb && (n | 0) >= 61)) return key;
    const k = (KKOK[e] ? 'v_hkkk' : 'v_hkkn') + e + key.slice('v_skeleton_b'.length);
    if (!SPR.mobs[k]) { try { const o = SPR.mobs[key], b = SPR.mobs['v_skeleton_e'], h = (o && b && o.h && b.h) ? 84.6 * o.h / b.h : 110; SPR.mobs[k] = prepSprite(KKOK[e] ? KKIM[e] : EKIM[e], 200, KKOK[e] ? h * 1.5 : h);   /* 12/11 사용자 지시: 킹 기사 = 지팡이 포함이라 몸이 작아 보여서 1.5배 */ NAME[k] = '킹 ' + KNAME[e - 1]; } catch (err) { return key; } }
    return k;
  };
  const eknight = (key, n, m) => {
    const e = (m && m.hardEl) | 0 || (typeof G !== 'undefined' && G && G.hardEl) | 0;
    if (!(typeof key === 'string' && key.indexOf('v_skeleton_e') === 0 && e >= 1 && e <= 9 && EK[e] && typeof G !== 'undefined' && G && G.hard && !G.wb && (n | 0) >= 61)) return key;
    if (key === 'v_skeleton_e') return EK[e];
    /* 크기 바뀐 정예(v_skeleton_e_70 등) = 원래 그림 높이에 맞춘 기사 */
    const k = EK[e] + key.slice('v_skeleton_e'.length);
    if (!SPR.mobs[k]) { try { const o = SPR.mobs[key], b = SPR.mobs['v_skeleton_e'], h = (o && b && o.h && b.h) ? 84.6 * o.h / b.h : 84.6; SPR.mobs[k] = prepSprite(EKIM[e], 200, h); NAME[k] = EKNAME[e - 1]; } catch (err) { return EK[e]; } }
    return k;
  };
  const swap = (key, n) => { const k = MAP[key], R = k && RANGE[k]; return (R && typeof G !== 'undefined' && G && G.hard && !G.wb && (n | 0) >= R[0] && (n | 0) <= R[1] && SPR.mobs[k]) ? k : key; };
  window.WDHardSlime = { key: swap };

  const _sp = spawnMob;
  spawnMob = function (q) {
    const n0 = G.mobs.length; const r = _sp.apply(this, arguments);
    try { if (G.mobs.length > n0) { const m = G.mobs[G.mobs.length - 1]; if (m && MAP[m.vis]) m.vis = swap(m.vis, q && q.wave); else if (m && m.vis === 'v_skeleton') m.vis = knight(m.vis, q && q.wave, m); else if (m && typeof m.vis === 'string' && m.vis.indexOf('v_skeleton_e') === 0) m.vis = eknight(m.vis, q && q.wave, m); else if (m && typeof m.vis === 'string' && m.vis.indexOf('v_skeleton_b') === 0) m.vis = kknight(m.vis, q && q.wave, m); } } catch (e) {}
    return r;
  };
  if (typeof mobName === 'function') { const _mn = mobName; mobName = function (m) { if (m && m.altarBoss) return (window.WD_ALTAR_BOSS || {}).name || '고대의 군주'; return m && NAME[m.vis] ? NAME[m.vis] : _mn.apply(this, arguments); };   /* 12/11: 50웨 제물보스가 '킹오크'로 뜨던 것 */ }
})();
