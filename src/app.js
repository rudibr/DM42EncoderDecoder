// DM42EncoderDecoder — the stand-alone calculator (calc.html): fit to the window, the menu, loading files, installing.
// Copyright (C) 2026 Rudi Bjørn Rasmussen. SPDX-License-Identifier: GPL-2.0-only
(() => {
  const $ = id => document.getElementById(id), C = window.DM42Calc, body = $('calcBody');

  // ---- fit the calculator to the window; landscape layout when the window is clearly wider than tall ----
  function fit() {
    const W = $('stage').clientWidth, H = $('stage').clientHeight;
    body.classList.toggle('land', W > H * 1.15); document.body.classList.toggle('wide', W > H * 1.15);
    const w = body.offsetWidth, h = body.offsetHeight, m = 10;
    const z = Math.max(0.2, Math.min((W - 2 * m) / w, (H - 2 * m) / h));
    $('fit').style.transform = `translate(-50%,-50%) scale(${z})`;
    C.setZoom(z);
  }
  addEventListener('resize', fit); addEventListener('orientationchange', () => setTimeout(fit, 200));
  addEventListener('dm42skin', () => requestAnimationFrame(fit));
  if (window.ResizeObserver) new ResizeObserver(() => fit()).observe(body);

  // ---- the menu, from the strip above the display ----
  const menu = $('menu');
  $('menuBtn').addEventListener('click', () => { menu.showModal(); });
  $('menuClose').addEventListener('click', () => menu.close());
  menu.addEventListener('click', ev => { if (ev.target === menu) menu.close(); }); // the backdrop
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
  fit();
  C.resume();
})();
