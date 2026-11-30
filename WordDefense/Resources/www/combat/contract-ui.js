/* Native contract input dialog. Word validation and item consumption stay in bb3Build. */
(() => {
  'use strict';
  const native = key => (window.__V19A || {})[key] || '';
  const illustration = new URL('summon-selector-assets/contract-banner.webp', document.currentScript.src).href;
  function paint() {
    const d = BB3.el; if (!d || d.style.display === 'none') return;
    const c = d.querySelector('.mc-frame'); if (!c) return;
    const w = d.clientWidth, h = d.clientHeight, u = w / 480, ratio = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    const g = c.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0);
    __wdNineFrame(g, 0, 0, w, h, 20 * u, true);
    __wdNinePaper(g, 20 * u, 20 * u, w - 40 * u, h - 40 * u, 9 * u);
  }
  const buildBefore = bb3Build;
  bb3Build = function () {
    buildBefore(); const d = BB3.el; d.classList.add('wd-contract');
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    const title = d.querySelector('.bb3-t'); title.id = 'wd-contract-title'; d.setAttribute('aria-labelledby', title.id);
    const canvas = document.createElement('canvas'); canvas.className = 'mc-frame'; canvas.setAttribute('aria-hidden', 'true'); d.prepend(canvas);
    const close = document.createElement('button'); close.type = 'button'; close.className = 'mc-close'; close.setAttribute('aria-label', '닫기'); close.style.backgroundImage = 'url("' + native('btn_x.webp') + '")';
    close.onclick = () => { SFX.play('back'); bb3Close(); }; d.append(close);
    const banner = document.createElement('div'); banner.className = 'mc-banner';
    const art = new Image(); art.className = 'mc-illustration'; art.alt = '계약서에서 소환되는 용병'; art.src = illustration; art.onload = () => bb3Place(); banner.append(art, title); d.insertBefore(banner, d.querySelector('#bb3i'));
    const hint = document.createElement('label'); hint.className = 'mc-hint'; hint.htmlFor = 'bb3i'; d.insertBefore(hint, d.querySelector('#bb3i'));
    for (const [id, key] of [['bb3ok','btn_w_green.webp'],['bb3x','btn_w_red.webp']]) {
      const b = d.querySelector('#' + id), im = new Image();
      b.style.setProperty('background-image', 'url("' + native(key) + '")', 'important');
      im.onload = () => { b.style.setProperty('aspect-ratio', im.naturalWidth + '/' + im.naturalHeight, 'important'); paint(); }; im.src = native(key);
    }
    new ResizeObserver(paint).observe(d);
  };
  bb3Place = function () {
    const d = BB3.el; if (!d) return; const r = cv.getBoundingClientRect(), vp = visualViewport;
    const width = Math.max(1, Math.min(r.width * .86, 420, (vp?.width || innerWidth) - 24, ((vp?.height || innerHeight) - 70) * 1.05));
    d.style.width = width + 'px'; d.style.left = (r.left + r.width / 2) + 'px'; d.style.setProperty('--mc-u', width / 480 + 'px');
    const top = vp?.offsetTop || 0, vh = vp?.height || innerHeight;
    d.style.top = Math.max(top + 28, Math.min(r.top + (r.height - d.offsetHeight) / 2, top + vh - d.offsetHeight - 20)) + 'px'; paint();
  };
  const openBefore = bb3Open;
  bb3Open = function (mode) {
    openBefore(mode); const d = BB3.el;
    d.querySelector('.mc-hint').textContent = '원하는 ' + BB3.need + '글자 단어를 입력하세요';
    d.querySelector('#bb3i').maxLength = BB3.need;
    d.querySelector('#bb3i').placeholder = BB3.need + '글자 단어';
    bb3Place();
  };
  addEventListener('resize', bb3Place, { passive: true });
  visualViewport?.addEventListener('resize', bb3Place, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && BB3.el?.style.display !== 'none') bb3Close(); });
  Object.assign(window.__wd, { bb3Open });
})();
