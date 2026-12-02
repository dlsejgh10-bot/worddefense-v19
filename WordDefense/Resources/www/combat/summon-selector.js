/* Live summon dialog: existing native panel/button/element art and hero-tab emblems. */
(function () {
  'use strict';
  let root, panel, title, grid, status, confirm, badge, frame, portrait, model = null, timer = 0, animation = 0, exitTimer = 0;
  const native = key => (window.__V19A || {})[key] || '';
  const socket = new URL('summon-selector-assets/job-circle.webp', document.currentScript.src).href;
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
    root.innerHTML = '<div class="ss-dim"></div><div class="ss-wrap"><section class="ss-panel" role="dialog" aria-modal="true" aria-labelledby="wd-ss-title"><div class="ss-wheel"></div><div class="ss-title"><img alt=""><h2 id="wd-ss-title"></h2></div><div class="ss-preview"><canvas aria-hidden="true"></canvas><img class="ss-character" alt="선택한 소환 캐릭터"></div><div class="ss-element"><img alt=""><span></span></div><div class="ss-grid" role="radiogroup" aria-label="소환 직업"></div><p class="ss-status" role="status"></p><div class="ss-footer"><button class="ss-button ss-confirm" type="button" disabled>소환!</button></div></section></div>';
    document.body.appendChild(root);
    panel = root.querySelector('.ss-panel'); title = root.querySelector('h2'); grid = root.querySelector('.ss-grid');
    status = root.querySelector('.ss-status'); confirm = root.querySelector('.ss-confirm'); badge = root.querySelector('.ss-element'); frame = root.querySelector('canvas'); portrait = root.querySelector('.ss-character');
    buttonArt(confirm, 'btn_w_green.webp');
    for (const key of order) {
      const index = ROLES.findIndex(R => R.key === key); if (index < 0) continue;
      const button = document.createElement('button'); button.type = 'button'; button.className = 'ss-job'; button.dataset.role = index;
      button.setAttribute('role', 'radio'); button.setAttribute('aria-checked', 'false'); button.setAttribute('aria-label', ROLES[index].name);
      const i = order.indexOf(key), a = (-90 + i * 360 / order.length) * Math.PI / 180;
      button.style.setProperty('--ss-x', (50 + Math.cos(a) * 33.5) + '%'); button.style.setProperty('--ss-y', (50 + Math.sin(a) * 33.5) + '%');
      button.style.setProperty('--ss-delay', (i * 28) + 'ms'); button.style.setProperty('--ss-turn', (-45 + i * 360 / order.length) + 'deg');
      button.style.setProperty('--ss-dx', ((Math.cos(a-.8)-Math.cos(a))*620*.335).toFixed(2));
      button.style.setProperty('--ss-dy', ((Math.sin(a-.8)-Math.sin(a))*620*.335).toFixed(2));
      button.style.setProperty('--ss-exit-x', (-Math.cos(a)*620*.335).toFixed(2));
      button.style.setProperty('--ss-exit-y', (-Math.sin(a)*620*.335).toFixed(2));
      button.style.setProperty('--ss-mid-x', ((Math.cos(a+.6)*.7-Math.cos(a))*620*.335).toFixed(2));
      button.style.setProperty('--ss-mid-y', ((Math.sin(a+.6)*.7-Math.sin(a))*620*.335).toFixed(2));
      const disc = document.createElement('span'); disc.className = 'ss-disc';
      const bg = new Image(); bg.src = socket; bg.className = 'ss-socket'; bg.alt = '';
      const emblem = new Image(); emblem.src = (window.WDSummonJobIcons || {})[key] || ''; emblem.className = 'ss-emblem'; emblem.alt = '';
      const label = document.createElement('span'); label.className = 'ss-job-label'; label.textContent = ROLES[index].name;
      disc.append(bg, emblem); button.append(disc, label); grid.appendChild(button);
      button.onclick = () => {
        if (!model || model.busy || button.disabled) return;
        model.role = index; SFX.play('click'); refreshSelection();
      };
    }
    root.querySelector('.ss-dim').onclick = cancel;
    root.querySelector('.ss-wrap').onclick = e => { if(e.target === e.currentTarget) cancel(); };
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
    const dpr = Math.min(2, devicePixelRatio || 1), size = root.querySelector('.ss-preview').clientWidth;
    frame.width = Math.round(size * dpr); frame.height = Math.round(size * dpr);
    frame.getContext('2d').setTransform(frame.width / 240, 0, 0, frame.height / 240, 0, 0);
  }
  function animate(time) {
    animation = 0; if (!model || root.hidden || document.hidden) return;
    const c = frame.getContext('2d'), t = time / 1000, el = ELEMS[model.spec.element].color;
    c.clearRect(0, 0, 240, 240);
    const halo = c.createRadialGradient(120,130,10,120,130,100); halo.addColorStop(0,el+'65'); halo.addColorStop(1,el+'00'); c.fillStyle=halo;c.fillRect(0,0,240,240);
    c.save();c.translate(120,186);c.scale(1,.28);c.rotate(t*.32);
    for(const [r,color,lw] of [[100,'#ffe978',3],[76,el,4]]){c.strokeStyle=color;c.lineWidth=lw;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.stroke();}
    c.strokeStyle='#ffef98';c.lineWidth=2;for(let i=0;i<12;i++){const a=i*Math.PI/6;c.save();c.rotate(a);c.beginPath();c.moveTo(84,-5);c.lineTo(92,0);c.lineTo(84,5);c.closePath();c.stroke();c.restore();}c.restore();
    animation = requestAnimationFrame(animate);
  }
  function position() {
    if (!model || !root) return;
    const r = cv.getBoundingClientRect();
    const width = Math.min(r.width * .82, r.height * .66 * 620 / 770, 460);
    root.style.left = r.left + 'px'; root.style.top = r.top + 'px'; root.style.width = r.width + 'px'; root.style.height = r.height + 'px';
    root.style.setProperty('--ss-u', Math.max(1, width) / 620 + 'px');
    paintFrame();
  }
  function refreshSpec() {
    const spec = summonRewardOptions(model.k, 'me'); model.spec = spec;
    title.textContent = model.k === 'sum6' ? '6글자 영웅소환!' : model.k === 'merc' ? '용병계약 · ' + spec.n + '글자' : spec.n + '글자 소환!';
    root.querySelector('.ss-title img').src = 'combat/summon-tile-assets/' + (model.k === 'sum6' ? 'hero' : model.k) + '.png';
    const element = ELEMS[spec.element];
    badge.querySelector('img').src = ASSETS.emb[spec.element]; badge.querySelector('span').textContent = '주속성: ' + element.name;
    badge.style.setProperty('--ss-el', element.color); badge.style.setProperty('--ss-tint', element.color + 'a6'); badge.dataset.element = spec.element;
    const available = new Set(spec.roles.map(words => DICT[words[0]][0]));
    for (const b of grid.children) b.disabled = !available.has(Number(b.dataset.role));
    if (!available.has(model.role)) {
      const warrior = ROLES.findIndex(r => r.key === 'warrior');
      model.role = available.has(warrior) ? warrior : (available.values().next().value ?? null);
    }
    refreshSelection();
  }
  function refreshSelection() {
    for (const b of grid.children) b.setAttribute('aria-checked', String(Number(b.dataset.role) === model.role));
    confirm.disabled = model.busy || model.role == null;
    status.textContent = '';
    const role = model.role == null ? ROLES.findIndex(r => r.key === 'warrior') : model.role, key = model.spec.n + '_' + model.spec.element + '_' + ROLES[role].key + '_i';
    const source = ASSETS.u2?.img[key]; portrait.hidden = !source;
    if (source && portrait.dataset.key !== key) { portrait.dataset.key = key; portrait.src = 'data:image/webp;base64,' + source; }
  }
  function open(k, sourceTile = null) {
    if (!/^sum[2-6]$/.test(k)) return false;
    if (!G || G.over || !ITEM_DEF[k]) return false;
    if (sourceTile) {
      if (!G.tiles.includes(sourceTile) || sourceTile.summonTicket !== k || sourceTile.summonClaimed || sourceTile.state !== 'hand') return false;
    } else if (!items('me').some(it => it.k === k && it.n > 0)) return false;
    build(); close(); root.classList.remove('ss-dismissing');
    model = { k, sourceTile, game: G, role: null, busy: false, previousFocus: document.activeElement };
    G.summonOpen = true; root.hidden = false; refreshSpec(); position();
    panel.style.animation = 'none'; void panel.offsetWidth; panel.style.animation = '';
    requestAnimationFrame(() => { if (model) { position(); root.querySelector('.ss-job[aria-checked="true"]')?.focus({ preventScroll: true }); } });
    root.classList.remove('ss-opening'); void root.offsetWidth; root.classList.add('ss-opening');
    animation = requestAnimationFrame(animate); watch(); return true;
  }
  function watch() {
    clearTimeout(timer);
    if (!model) return;
    if (model.exiting) return;
    if (G !== model.game || G.over || window.WDLobby?.open === true || (model.sourceTile && (!G.tiles.includes(model.sourceTile) || model.sourceTile.summonClaimed || model.sourceTile.state !== 'hand'))) { close(); return; }
    timer = setTimeout(watch, 250);
  }
  function close() {
    if (!model) return;
    const old = model; model = null; clearTimeout(timer); clearTimeout(exitTimer); cancelAnimationFrame(animation); animation = 0; old.game.summonOpen = false; root.hidden = true;
    try { if (old.previousFocus?.isConnected) old.previousFocus.focus({ preventScroll: true }); } catch (_) {}
  }
  function cancel() { if (model && !model.exiting) { SFX.play('back'); close(); } }
  function dismissSummoned() {
    const current = model; current.exiting = true; clearTimeout(timer);
    root.classList.add('ss-dismissing');
    exitTimer = setTimeout(() => { if(model === current) close(); }, 260);
  }
  function submit() {
    if (!model || model.busy || model.role == null || G !== model.game || G.over) return;
    refreshSpec();
    if (model.role == null) { status.textContent = '현재 주속성에 맞는 직업을 선택해 주세요'; return; }
    model.busy = true; confirm.disabled = true;
    const T = summonReward(model.k, 'me', model.role, model.sourceTile);
    if (T) dismissSummoned();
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
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelAnimationFrame(animation); animation = 0; } else if(model && !animation) animation = requestAnimationFrame(animate); });
})();
