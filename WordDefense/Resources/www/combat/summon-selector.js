/* Live summon dialog: existing native panel/button/element art and hero-tab emblems. */
(function () {
  'use strict';
  let root, panel, title, grid, status, confirm, badge, frame, model = null, timer = 0;
  const native = key => (window.__V19A || {})[key] || '';
  const socket = new URL('summon-selector-assets/job-circle.webp', document.currentScript.src).href;
  const illustration = new URL('summon-selector-assets/summon-illustration.webp', document.currentScript.src).href;
  const order = ['archer','rapid','sniper','artillery','warrior','miner','zone','mage','buffer','debuffer','merchant'];
  function buttonArt(button, key) {
    const source = native(key), image = new Image();
    button.style.backgroundImage = 'url("' + source + '")';
    image.onload = () => { button.style.aspectRatio = image.naturalWidth + '/' + image.naturalHeight; paintFrame(); };
    image.src = source;
  }
  function build() {
    if (root) return;
    root = document.createElement('div'); root.id = 'wd-summon-selector'; root.hidden = true;
    root.innerHTML = '<div class="ss-dim"></div><div class="ss-wrap"><section class="ss-panel" role="dialog" aria-modal="true" aria-labelledby="wd-ss-title"><canvas class="ss-background" aria-hidden="true"></canvas><div class="ss-title"><img alt=""><h2 id="wd-ss-title"></h2></div><div class="ss-element"><img alt=""><span></span></div><div class="ss-grid" role="radiogroup" aria-label="소환 직업"></div><p class="ss-status" role="status"></p><div class="ss-footer"><button class="ss-button ss-cancel" type="button">취소</button><button class="ss-button ss-confirm" type="button" disabled>소환!</button></div></section></div>';
    document.body.appendChild(root);
    panel = root.querySelector('.ss-panel'); title = root.querySelector('h2'); grid = root.querySelector('.ss-grid');
    status = root.querySelector('.ss-status'); confirm = root.querySelector('.ss-confirm'); badge = root.querySelector('.ss-element'); frame = root.querySelector('canvas');
    root.querySelector('.ss-title img').onload = paintFrame;
    root.querySelector('.ss-title img').src = illustration;
    buttonArt(root.querySelector('.ss-cancel'), 'btn_w_red.webp');
    buttonArt(confirm, 'btn_w_green.webp');
    for (const key of order) {
      const index = ROLES.findIndex(R => R.key === key); if (index < 0) continue;
      const button = document.createElement('button'); button.type = 'button'; button.className = 'ss-job'; button.dataset.role = index;
      button.setAttribute('role', 'radio'); button.setAttribute('aria-checked', 'false'); button.setAttribute('aria-label', ROLES[index].name);
      const disc = document.createElement('span'); disc.className = 'ss-disc';
      const bg = new Image(); bg.src = socket; bg.className = 'ss-socket'; bg.alt = '';
      const emblem = new Image(); emblem.src = (window.WDSummonJobIcons || {})[key] || ''; emblem.className = 'ss-emblem'; emblem.alt = '';
      const check = document.createElement('i'); check.className = 'ss-check'; check.setAttribute('aria-hidden', 'true');
      const label = document.createElement('span'); label.className = 'ss-job-label'; label.textContent = ROLES[index].name;
      disc.append(bg, emblem, check); button.append(disc, label); grid.appendChild(button);
      button.onclick = () => {
        if (!model || button.disabled) return;
        model.role = index; SFX.play('click'); refreshSelection();
      };
    }
    root.querySelector('.ss-dim').onclick = cancel;
    root.querySelector('.ss-cancel').onclick = cancel;
    confirm.onclick = submit;
    root.addEventListener('pointerdown', e => e.stopPropagation());
    root.addEventListener('click', e => e.stopPropagation());
    addEventListener('keydown', keyboard, true);
    addEventListener('resize', position, { passive: true });
    addEventListener('wd-summon-frame-ready', paintFrame);
    if (window.visualViewport) visualViewport.addEventListener('resize', position, { passive: true });
    if (window.ResizeObserver) new ResizeObserver(() => paintFrame()).observe(panel);
  }
  function paintFrame() {
    if (!model || root.hidden) return;
    const w = panel.clientWidth, h = panel.clientHeight; if (!(w > 0 && h > 0)) return;
    const dpr = Math.min(2, devicePixelRatio || 1), u = parseFloat(root.style.getPropertyValue('--ss-u'));
    frame.width = Math.round(w * dpr); frame.height = Math.round(h * dpr);
    const c = frame.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    const header = root.querySelector('.ss-title');
    if (window.WDSummonFrame?.draw(c, w, h, header.offsetTop + header.offsetHeight)) return;
    __wdNineFrame(c, 0, 0, w, h, 28 * u, true);
    __wdNinePaper(c, 28 * u, 28 * u, w - 56 * u, h - 56 * u, 12 * u);
  }
  function position() {
    if (!model || !root) return;
    const r = cv.getBoundingClientRect();
    const width = Math.min(r.width * .92, (r.height - 60) / 1.25, 620);
    root.style.left = r.left + 'px'; root.style.top = r.top + 'px'; root.style.width = r.width + 'px'; root.style.height = r.height + 'px';
    root.style.setProperty('--ss-u', Math.max(1, width) / 640 + 'px');
    if (panel.offsetHeight > r.height - 32) root.style.setProperty('--ss-u', Math.max(1, width) / 640 * (r.height - 32) / panel.offsetHeight + 'px');
    paintFrame();
  }
  function refreshSpec() {
    const spec = summonRewardOptions(model.k, 'me'); model.spec = spec;
    title.textContent = model.k === 'sum6' ? '6글자 영웅소환!' : model.k === 'merc' ? '용병계약 · ' + spec.n + '글자' : spec.n + '글자 소환!';
    const element = ELEMS[spec.element];
    badge.querySelector('img').src = ASSETS.emb[spec.element]; badge.querySelector('span').textContent = '주속성: ' + element.name;
    badge.style.setProperty('--ss-el', element.color); badge.style.setProperty('--ss-tint', element.color + 'a6'); badge.dataset.element = spec.element;
    const available = new Set(spec.roles.map(words => DICT[words[0]][0]));
    for (const b of grid.children) b.disabled = !available.has(Number(b.dataset.role));
    if (!available.has(model.role)) model.role = null;
    refreshSelection();
  }
  function refreshSelection() {
    for (const b of grid.children) b.setAttribute('aria-checked', String(Number(b.dataset.role) === model.role));
    confirm.disabled = model.busy || model.role == null;
    status.textContent = '';
  }
  function open(k, sourceTile = null) {
    if (!/^sum[2-6]$/.test(k)) return false;
    if (!G || G.over || !ITEM_DEF[k]) return false;
    if (sourceTile) {
      if (!G.tiles.includes(sourceTile) || sourceTile.summonTicket !== k || sourceTile.summonClaimed || sourceTile.state !== 'hand') return false;
    } else if (!items('me').some(it => it.k === k && it.n > 0)) return false;
    build(); close();
    model = { k, sourceTile, game: G, role: null, busy: false, previousFocus: document.activeElement };
    G.summonOpen = true; root.hidden = false; refreshSpec(); position();
    panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
    requestAnimationFrame(() => { if (model) { position(); root.querySelector('.ss-cancel').focus({ preventScroll: true }); } });
    watch(); return true;
  }
  function watch() {
    clearTimeout(timer);
    if (!model) return;
    if (G !== model.game || G.over || window.WDLobby?.open === true || (model.sourceTile && (!G.tiles.includes(model.sourceTile) || model.sourceTile.summonClaimed || model.sourceTile.state !== 'hand'))) { close(); return; }
    timer = setTimeout(watch, 250);
  }
  function close() {
    if (!model) return;
    const old = model; model = null; clearTimeout(timer); old.game.summonOpen = false; root.hidden = true;
    try { if (old.previousFocus?.isConnected) old.previousFocus.focus({ preventScroll: true }); } catch (_) {}
  }
  function cancel() { if (model) { SFX.play('back'); close(); } }
  function submit() {
    if (!model || model.busy || model.role == null || G !== model.game || G.over) return;
    const role = model.role; refreshSpec();
    if (model.role == null) { status.textContent = '현재 주속성에 맞는 직업을 선택해 주세요'; return; }
    model.busy = true; confirm.disabled = true;
    const T = summonReward(model.k, 'me', role, model.sourceTile);
    if (T) close();
    else if (!model.sourceTile && !items('me').some(it => it.k === model.k && it.n > 0)) close();
    else { model.busy = false; confirm.disabled = false; status.textContent = emptyCells('me').length ? '다시 소환해 주세요' : '내 칸이 가득 찼어요'; }
  }
  function keyboard(e) {
    if (!model) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); cancel(); }
    else if (e.key === 'Tab') {
      const buttons = Array.from(root.querySelectorAll('button:not(:disabled)'));
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  window.WDSummonSelector = { open, close, get opened() { return !!model; }, debug: () => model ? { k: model.k, n: model.spec.n, element: model.spec.element, role: model.role, available: model.spec.roles.map(words => DICT[words[0]][0]) } : null };
})();
