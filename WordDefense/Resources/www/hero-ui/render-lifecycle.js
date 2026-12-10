/* Suspend only artwork covered by an opaque modal; resume it on dismiss. */
(() => {
  let queued = false;
  const suspended = new Set();
  // 12/10 perf: the view being scrolled right now (its looping effects rest until the scroll stops).
  let scrollView = null, scrollTimer = 0;
  let backdrop = null, backdropSource = '', backdropOutput = '', backdropKey = '', backdropGeneration = 0;
  const loadImage = src => new Promise((resolve, reject) => {
    const image = new Image(); image.onload = () => resolve(image); image.onerror = reject; image.src = src;
  });
  async function cacheBackdrop() {
    const host = document.getElementById('wdl-bgfill');
    if (!host) return;
    const current = host.style.backgroundImage;
    if (current && current !== backdropOutput) backdropSource = current;
    const source = backdropSource.match(/url\(["']?(.*?)["']?\)/)?.[1];
    const w = Math.ceil(host.clientWidth), h = Math.ceil(host.clientHeight);
    if (!source || !w || !h) return;
    const key = source + '|' + w + '|' + h;
    if (key === backdropKey) return;
    backdropKey = key;
    const generation = ++backdropGeneration;
    try {
      const image = await loadImage(source), canvas = document.createElement('canvas');
      canvas.width = w; canvas.height = h;
      const ctx = canvas.getContext('2d'), scale = Math.max(w / image.naturalWidth, h / image.naturalHeight);
      const iw = image.naturalWidth * scale, ih = image.naturalHeight * scale;
      ctx.drawImage(image, (w-iw)/2, (h-ih)/2, iw, ih);
      const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!png) throw new Error('Could not encode lobby backdrop');
      const embedded = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(png);
      });
      if (generation !== backdropGeneration) return;
      // Rasterize the existing CSS filter once. SVG provides the same filter
      // primitives on Safari versions without CanvasRenderingContext2D.filter.
      const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+
        '<defs><filter id="f" x="-10%" y="-10%" width="120%" height="120%" color-interpolation-filters="sRGB">'+
        '<feGaussianBlur stdDeviation="14"/><feComponentTransfer><feFuncR type="linear" slope=".55"/>'+
        '<feFuncG type="linear" slope=".55"/><feFuncB type="linear" slope=".55"/></feComponentTransfer>'+
        '<feColorMatrix type="saturate" values=".9"/></filter></defs><image width="100%" height="100%" filter="url(#f)" href="'+embedded+'"/></svg>';
      const svgURL = URL.createObjectURL(new Blob([svg], {type:'image/svg+xml'}));
      try {
        const filtered = await loadImage(svgURL); ctx.clearRect(0,0,w,h); ctx.drawImage(filtered,0,0);
      } finally { URL.revokeObjectURL(svgURL); }
      const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
      if (!blob || generation !== backdropGeneration) return;
      const url = URL.createObjectURL(blob); await loadImage(url);
      if (generation !== backdropGeneration) { URL.revokeObjectURL(url); return; }
      const previous = backdropOutput.match(/url\("(.*?)"\)/)?.[1];
      backdropOutput = 'url("'+url+'")'; host.style.backgroundImage = backdropOutput;
      host.style.setProperty('filter','none'); host.style.backgroundSize = '100% 100%';
      host.dataset.rasterBackdrop = '1';
      if (previous) URL.revokeObjectURL(previous);
    } catch (_) { if (generation === backdropGeneration) backdropKey = ''; } // Keep the original CSS background on failure.
  }
  function sync() {
    queued = false;
    const app = document.getElementById('wdl-app');
    if (!app) return;
    const covered = app.classList.contains('wd-modal-covered');
    // Pause the Animation objects too: inherited pseudo-element animations can
    // retain a running timeline even when the host's computed CSS says paused.
    const toPause = [], toPlay = [], mark = new Set();
    for (const animation of document.getAnimations()) {
      const target = animation.effect?.target;
      const state = animation.playState;
      if (!target?.isConnected || state === 'idle') { suspended.delete(animation); continue; }
      if (!target?.closest) continue;
      // 12/10 perf: the modal-covered CSS rule now pauses only marked elements, so mark every
      // CSS-animated element in the lobby (not just the ones inside a view).
      const parked = target.closest('.wd-parked'), inApp = target.closest('#wdl-app'), cssAnim = animation.animationName !== undefined;
      if (!target.hasAttribute('data-view-motion') && (target.closest('.view') || (inApp && cssAnim))) mark.add(target);
      // While a view scrolls, rest its looping CSS effects (one-shot animations and transitions keep going).
      // 21 relic cards x 2 looping effects made every scroll frame a heavy main frame:
      // S23 relic list 56-59fps with 3-7 gaps of 33-51ms per round trip -> 61fps, 0-1 gaps.
      const scrolling = !!scrollView && !parked && cssAnim && scrollView.contains(target) &&
        animation.effect.getComputedTiming().iterations === Infinity;
      const inactive = parked || scrolling ||
        (covered && inApp && !target.closest('.hr-ov, .swu-forge-stage:not(.finished)'));
      if (inactive) {
        // An element marked in this pass gets paused by the CSS rule on the next style pass.
        // Do not pause() it from script: Chrome then ignores animation-play-state for that
        // animation for good (checked on Chrome 158), which would break .wd-io-off / .wd-parked.
        if (state === 'running' && (parked || scrolling || !cssAnim || !mark.has(target))) toPause.push(animation);
      } else if (suspended.has(animation)) toPlay.push(animation);
    }
    // Reading CSSAnimation.playState can resolve pending styles. Finish every
    // state read before pause()/play() writes, avoiding one flush per effect.
    for (const target of mark) target.setAttribute('data-view-motion', '');
    for (const animation of toPause) { animation.pause(); suspended.add(animation); }
    for (const animation of toPlay) { animation.play(); suspended.delete(animation); }
    for (const animation of suspended) if (!animation.effect?.target?.isConnected) suspended.delete(animation);
  }
  function schedule() {
    const app = document.getElementById('wdl-app');
    if (app) {
      const covered = !!document.querySelector('#wdl-ov > .mback, #wdl-ov > .rv, #wdl-app > .hr-ov')   /* 12/08: 유물 뽑기 결과(.rv)도 화면을 덮음 → 아래 유물 탭 연출 멈춤 */ || !!window.WDConnection?.blocked || document.documentElement.classList.contains('wd-lotto-visible');
      if (app.classList.contains('wd-modal-covered') !== covered)
        app.classList.toggle('wd-modal-covered', covered);
    }
    if (queued) return;
    queued = true;
    // Let the browser paint before reading CSSAnimation state. Reading it in
    // the pre-paint rAF callback forces the whole new tab to resolve styles.
    requestAnimationFrame(() => setTimeout(sync, 0));
  }
  function boot() {
    window.addEventListener('wd-connectivity-change',schedule);
    // 12/10 perf: an animation that starts under a modal (e.g. the gold chip pop after a claim)
    // is marked right away, so the CSS rule holds it until the modal closes, as before.
    // Only finger/wheel scrolling counts: a scrollTop reset on tab entry must not add work to the tab switch.
    // Off switch for testing: localStorage wd_scroll_rest = '0'.
    let scrollRest = true, lastScrollInput = 0;
    try { scrollRest = localStorage.getItem('wd_scroll_rest') !== '0'; } catch (_) {}
    for (const type of ['touchmove', 'wheel'])
      document.addEventListener(type, () => { lastScrollInput = performance.now(); }, {capture: true, passive: true});
    document.addEventListener('scroll', event => {
      if (!scrollRest || (!scrollView && performance.now() - lastScrollInput > 400)) return;
      const target = event.target;
      const view = target && target.nodeType === 1 && target.closest ? target.closest('#wdl-app .view') : null;
      if (!view) return;
      if (scrollView !== view) { scrollView = view; schedule(); }
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(() => { scrollView = null; schedule(); }, 160);
    }, {capture: true, passive: true});
    document.addEventListener('animationstart', event => {
      const target = event.target, app = document.getElementById('wdl-app');
      if (!app || !app.classList.contains('wd-modal-covered') || !target || target.nodeType !== 1) return;
      if (!target.hasAttribute('data-view-motion') && app.contains(target)) target.setAttribute('data-view-motion', '');
    }, true);
    new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
    new MutationObserver(records => {
      if (records.some(r => (r.type === 'attributes' &&
          ((r.target.id === 'wdl-app' && r.attributeName === 'data-route') || r.target.classList?.contains('view'))) ||
          r.target.id === 'wdl-ov' ||
          (r.target.id === 'wdl-app' && [...r.addedNodes, ...r.removedNodes]
            .some(n => n.nodeType === 1 && n.classList.contains('hr-ov'))))) schedule();
    }).observe(document.body, {childList: true, subtree: true, attributes:true, attributeFilter:['class','data-route']});
    backdrop = document.getElementById('wdl-bgfill');
    if (backdrop) {
      new MutationObserver(cacheBackdrop).observe(backdrop,{attributes:true,attributeFilter:['style']});
      new ResizeObserver(cacheBackdrop).observe(backdrop);
      cacheBackdrop();
    }
    schedule();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, {once:true});
  else boot();
})();
