// DM42EncoderDecoder — the stand-alone calculator (calc.html): fit to the window, the menu, loading files, installing.
// Copyright (C) 2026 Rudi Bjørn Rasmussen. SPDX-License-Identifier: GPL-2.0-only
(() => {
  const $ = id => document.getElementById(id), C = window.DM42Calc, body = $('calcBody');

  // ---- layout and fitting the calculator to the window ----
  // Portrait (the default) or landscape; Auto picks the one that shows the calculator larger in this window.
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const LAYOUTS = { portrait: 'Portrait', landscape: 'Landscape', auto: 'Auto' };
  let layout = LAYOUTS[store.get('dm42calcLayout')] ? store.get('dm42calcLayout') : 'portrait', fitting = false;
  // Size: Fill screen (default on phones and tablets) uses the whole width, and the extra height goes to taller keys
  // and the gaps between rows; Keep proportions shows the calculator exactly as drawn, scaled to fit.
  const FITS = { fill: 'Fill screen', keep: 'Keep proportions' };
  const touch = matchMedia('(pointer: coarse)').matches;
  let fitMode = FITS[store.get('dm42calcFit')] ? store.get('dm42calcFit') : touch ? 'fill' : 'keep';
  let m = 10;
  const zoomFor = (land, W, H) => { body.classList.toggle('land', land); return Math.min((W - 2 * m) / body.offsetWidth, (H - 2 * m) / body.offsetHeight); };
  // The area for the calculator: the window minus the safe areas (notch, home bar). An app on the iPhone's Home
  // Screen can report a window shorter than the screen by the status bar's height, leaving a strip unused at the
  // bottom; there the real screen size is used instead.
  const probe = document.createElement('div'); probe.className = 'safeprobe'; document.body.appendChild(probe);
  const px = v => Math.round(parseFloat(v) || 0);
  function area() {
    const st = $('stage'); st.style.height = ''; st.style.bottom = '';
    let W = st.clientWidth, H = st.clientHeight;
    if (navigator.standalone === true) {
      const ps = getComputedStyle(probe), top = px(ps.paddingTop), bottom = px(ps.paddingBottom);
      const full = innerWidth > innerHeight ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height);
      if (full > innerHeight + 8 && full - top - bottom > H) { H = full - top - bottom; st.style.bottom = 'auto'; st.style.height = H + 'px'; }
    }
    return [W, H];
  }
  function fit() {
    if (fitting) return; fitting = true;
    body.classList.remove('fill'); body.style.height = '';
    m = fitMode === 'fill' ? 0 : 10;
    const [W, H] = area();
    let land = layout === 'landscape';
    if (layout === 'auto') land = zoomFor(true, W, H) > zoomFor(false, W, H);
    let z = Math.max(0.2, zoomFor(land, W, H));
    // Fill screen in portrait: scale to the full width, then make the case as tall as the screen
    if (fitMode === 'fill' && !land) {
      const zw = W / body.offsetWidth, tall = H / zw;
      if (tall > body.offsetHeight + 4) { z = zw; body.classList.add('fill'); body.style.height = tall + 'px'; }
    }
    document.body.classList.toggle('wide', land);
    $('fit').style.transform = `translate(-50%,-50%) scale(${z})`;
    C.setZoom(z);
    $('layoutNote').textContent = layout === 'auto' ? `Auto: ${land ? 'landscape' : 'portrait'} now, as it shows the calculator larger in this window.` : '';
    $('fitNote').textContent = fitMode === 'fill' ? (land ? 'In landscape the calculator keeps its proportions, as large as the window allows.' : 'The keys and the gaps between them grow to use the whole height; the display keeps the DM42 shape.') : '';
    fitting = false;
  }
  function setFit(name) {
    fitMode = name; store.set('dm42calcFit', name);
    document.querySelectorAll('[data-fit]').forEach(b => b.setAttribute('aria-checked', b.dataset.fit === name));
    $('fitName').textContent = FITS[name];
    fit();
  }
  document.querySelectorAll('[data-fit]').forEach(b => b.addEventListener('click', () => setFit(b.dataset.fit)));
  function setLayout(name) {
    layout = name; store.set('dm42calcLayout', name);
    document.querySelectorAll('[data-layout]').forEach(b => b.setAttribute('aria-checked', b.dataset.layout === name));
    $('layoutName').textContent = LAYOUTS[name];
    fit();
  }
  document.querySelectorAll('[data-layout]').forEach(b => b.addEventListener('click', () => setLayout(b.dataset.layout)));
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
  const SKIN_NAMES = { photo: 'Photo Realistic', led: 'Night LED', classic: 'Classic' };
  const showSkin = name => { $('skinName').textContent = SKIN_NAMES[name] || name; };
  addEventListener('dm42skin', ev => { showSkin(ev.detail); requestAnimationFrame(fit); });
  showSkin(store.get('dm42calcSkin') || 'photo');
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(body);

  // ---- the menu, from the strip above the display ----
  const menu = $('menu');
  let openedAt = 0;
  const openMenu = () => { diag(); openedAt = performance.now(); menu.showModal(); };
  // screen measurements, shown in About: window, screen, the area used, safe areas (notch, home bar), scale
  function diag() {
    const ps = getComputedStyle(probe), vv = window.visualViewport;
    $('diag').textContent = `Screen info: window ${innerWidth}×${innerHeight}` + (vv ? ` (visible ${Math.round(vv.width)}×${Math.round(vv.height)})` : '') +
      ` · screen ${screen.width}×${screen.height} · used ${$('stage').clientWidth}×${$('stage').clientHeight}` +
      ` · safe areas ${px(ps.paddingTop)}/${px(ps.paddingRight)}/${px(ps.paddingBottom)}/${px(ps.paddingLeft)}` +
      ` · ${fitMode}, scale ${(parseFloat(($('fit').style.transform.match(/scale\(([\d.]+)\)/) || [])[1]) || 1).toFixed(2)}` +
      (navigator.standalone || matchMedia('(display-mode: standalone)').matches ? ' · app' : ' · browser');
  }
  $('menuBtn').addEventListener('click', openMenu);
  // a tap anywhere above the display opens the menu too (the strip, the case's edge, the top of the screen),
  // except on keys and other controls
  // (pointer events, as iPhone Safari sends no click for a tap on an area that is not clickable)
  let downAbove = false;
  const aboveDisplay = ev => !menu.open && !ev.target.closest('button, a, input, select, label, dialog, .calcPaused') &&
    ev.clientY < $('lcd').getBoundingClientRect().top;
  addEventListener('pointerdown', ev => { downAbove = aboveDisplay(ev); });
  addEventListener('pointerup', ev => { if (downAbove && aboveDisplay(ev)) { downAbove = false; openMenu(); } });
  $('menuClose').addEventListener('click', () => menu.close());
  // the backdrop closes it (but not the click of the very tap that opened it)
  menu.addEventListener('click', ev => { if (ev.target === menu && performance.now() - openedAt > 450) menu.close(); });
  menu.addEventListener('close', () => body.focus({ preventScroll: true }));
  document.querySelectorAll('[data-skin]').forEach(b => b.addEventListener('click', () => C.setSkin(b.dataset.skin)));

  // ---- programs from files ----
  async function loadFile(input, kind) {
    const f = input.files[0]; input.value = '';
    if (!f) return;
    menu.close();
    try {
      if (kind === 'raw') {
        const bytes = new Uint8Array(await f.arrayBuffer()), d = DM42.decode(bytes);
        await C.loadProgram(bytes, C.progNames(Array.isArray(d) ? d : d.progs || []));
      } else {
        const text = await f.text();
        let e = DM42.encode(text, { plus42: C.plus42() });
        if ((e.errors.length || !e.progs.length) && !C.plus42()) { const e2 = DM42.encode(text, { plus42: true }); if (!e2.errors.length && e2.progs.length) e = e2; }
        if (!e.progs.length) { C.say('<span class="err">No program found in ' + C.esc(f.name) + '.</span>'); return; }
        if (e.errors.length) {
          const l = e.errors[0];
          C.say(`<span class="err">${e.errors.length} line${e.errors.length > 1 ? 's' : ''} in ${C.esc(f.name)} could not be encoded` + (l && l.line ? ` (first: line ${l.line}${l.msg ? ', ' + C.esc(l.msg) : ''})` : '') + '. Open it in the encoder/decoder to fix it.</span>');
          return;
        }
        await C.loadProgram(e.bytes, C.progNames(e.progs));
      }
    } catch (err) { C.say('<span class="err">Could not read ' + C.esc(f.name) + ': ' + C.esc(err.message || err) + '</span>'); }
  }
  $('fileTxt').addEventListener('change', () => loadFile($('fileTxt'), 'txt'));
  $('fileRaw').addEventListener('change', () => loadFile($('fileRaw'), 'raw'));
  // files dropped on the window
  addEventListener('dragover', ev => ev.preventDefault());
  addEventListener('drop', ev => {
    ev.preventDefault();
    const f = ev.dataTransfer.files[0]; if (!f) return;
    const inp = { files: [f], value: '' };
    loadFile(inp, /\.raw$/i.test(f.name) ? 'raw' : 'txt');
  });

  // ---- install as an app ----
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let deferred = null;
  function installText() {
    if (standalone) { $('installHint').textContent = 'Running as an installed app. It works offline.'; return; }
    $('installHint').textContent = deferred ? 'Install it to get its own window and icon; it then works offline too.'
      : ios ? 'In Safari, tap the Share button, then “Add to Home Screen”. The calculator then opens full screen from its own icon and works offline.'
      : 'Use your browser’s “Install app” or “Add to Home Screen” (in Safari on a Mac: File → Add to Dock) to get the calculator as an app with its own window. It then works offline.';
  }
  addEventListener('beforeinstallprompt', ev => { ev.preventDefault(); deferred = ev; $('installBtn').hidden = false; installText(); });
  $('installBtn').addEventListener('click', async () => { if (!deferred) return; deferred.prompt(); await deferred.userChoice; deferred = null; $('installBtn').hidden = true; installText(); });
  addEventListener('appinstalled', () => C.say('Installed. You can now open the calculator from its own icon.'));
  installText();
  if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});

  // ---- start: this window takes the calculator over (another tab using it hands it on) ----
  setFit(fitMode); setLayout(layout);
  C.resume();
})();
