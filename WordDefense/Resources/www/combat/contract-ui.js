/* Native contract input dialog. Word validation and item consumption stay in bb3Build. */
(() => {
  'use strict';
  const native = key => (window.__V19A || {})[key] || '';
  let dim, openedWidth = 0, openedHeight = 0;
  const illustration = new URL('summon-selector-assets/contract-illustration.webp', document.currentScript.src).href;
  function paint() {
    const d = BB3.el; if (!d || d.style.display === 'none') return;
    const c = d.querySelector('.mc-frame'); if (!c) return;
    const w = d.clientWidth, h = d.clientHeight, u = w / 480, ratio = Math.min(2, devicePixelRatio || 1);
    c.width = Math.round(w * ratio); c.height = Math.round(h * ratio);
    const g = c.getContext('2d'); g.setTransform(ratio, 0, 0, ratio, 0, 0);
    const header = d.querySelector('.mc-banner');
    if (window.WDSummonFrame?.draw(g, w, h, header.offsetTop + header.offsetHeight + 5 * u)) return;
    __wdNineFrame(g, 0, 0, w, h, 20 * u, true);
    __wdNinePaper(g, 20 * u, 20 * u, w - 40 * u, h - 40 * u, 9 * u);
  }
  const buildBefore = bb3Build;
  bb3Build = function () {
    buildBefore(); const d = BB3.el; d.classList.add('wd-contract');
    dim = document.createElement('div'); dim.className = 'wd-contract-dim'; dim.hidden = true;
    dim.onclick = () => { SFX.play('back'); bb3Close(); }; document.body.appendChild(dim);
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true');
    const title = d.querySelector('.bb3-t'); title.id = 'wd-contract-title'; d.setAttribute('aria-labelledby', title.id);
    const canvas = document.createElement('canvas'); canvas.className = 'mc-frame'; canvas.setAttribute('aria-hidden', 'true'); d.prepend(canvas);
    const banner = document.createElement('div'); banner.className = 'mc-banner';
    const art = new Image(); art.className = 'mc-illustration'; art.alt = '계약서에 도장을 찍는 장면'; art.src = illustration; art.onload = () => bb3Place(); banner.append(art, title); d.insertBefore(banner, d.querySelector('#bb3i'));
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
    if (dim) { dim.style.left = r.left + 'px'; dim.style.top = r.top + 'px'; dim.style.width = r.width + 'px'; dim.style.height = r.height + 'px'; }
    let width = Math.max(1, Math.min(r.width * .78, 380, (vp?.width || innerWidth) - 24));
    const keyboard = document.activeElement === d.querySelector('#bb3i') && (vp?.height || innerHeight) < openedHeight * .82;
    if (keyboard && openedWidth) width = Math.min(openedWidth, (vp?.width || innerWidth) - 24);
    else if (!openedWidth) openedWidth = width;
    d.style.width = width + 'px'; d.style.left = (r.left + r.width / 2) + 'px'; d.style.setProperty('--mc-u', width / 480 + 'px');
    const top = vp?.offsetTop || 0, vh = Math.min(vp?.height || innerHeight, innerHeight);
    const visibleTop = Math.max(top + 12, r.top + 12), visibleBottom = Math.min(top + vh, r.bottom) - 16;
    const room = Math.max(1, visibleBottom - visibleTop);
    if (d.offsetHeight > room) { width *= room / d.offsetHeight; d.style.width = width + 'px'; d.style.setProperty('--mc-u', width / 480 + 'px'); }
    const raisedTop = r.top + Math.min(132, Math.max(72, r.height * .16));
    d.style.top = Math.max(visibleTop, Math.min(raisedTop, visibleBottom - d.offsetHeight)) + 'px'; paint();
  };
  const openBefore = bb3Open;
  bb3Open = function (mode) {
    openedWidth = 0; openedHeight = visualViewport?.height || innerHeight;
    openBefore(mode); const d = BB3.el;
    dim.hidden = false;
    if (BB3.mode.startsWith('merc')) d.querySelector('.bb3-t').textContent = '용병계약서';
    d.querySelector('.mc-hint').textContent = '원하는 ' + BB3.need + '글자 단어를 입력하세요';
    d.querySelector('#bb3i').maxLength = BB3.need;
    d.querySelector('#bb3i').placeholder = BB3.need + '글자 단어';
    bb3Place();
  };
  const closeBefore = bb3Close;
  bb3Close = function () { closeBefore(); if (dim) dim.hidden = true; };
  addEventListener('resize', bb3Place, { passive: true });
  addEventListener('wd-summon-frame-ready', paint);
  visualViewport?.addEventListener('resize', bb3Place, { passive: true });
  visualViewport?.addEventListener('scroll', bb3Place, { passive: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && BB3.el?.style.display !== 'none') bb3Close(); });
  Object.assign(window.__wd, { bb3Open });
})();
