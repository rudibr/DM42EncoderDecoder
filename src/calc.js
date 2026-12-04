// DM42EncoderDecoder — the calculator section: Plus42 (plus42.wasm) with a DM42-size display.
// Copyright (C) 2026 Rudi Bjørn Rasmussen. Plus42 core (C) 2004-2026 Thomas Okken.
// SPDX-License-Identifier: GPL-2.0-only
(() => {
  const $ = id => document.getElementById(id);
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  // Skins: the look of the case, keys and display. The LCD colours are drawn on the canvas, so they are set here.
  const SKINS = { classic: { bg: '#e4ebcb', ink: '#071e22' },   // the colours of Plus42's own skin
                  photo: { bg: '#d6d9cf', ink: '#14171a' },     // a photo-realistic case, grey-white reflective LCD
                  // Night LED: red LED dots on black; the case and key layout of Photo Realistic, recoloured
                  led: { bg: '#060101', ink: '#ff3b26', led: true, cls: 'skin-photo skin-led' } };
  let LCD_BG = SKINS.classic.bg, LCD_INK = SKINS.classic.ink, ledSkin = false, ledCanvas = null;
  const W = 400, H = 240;                         // the DM42 screen
  // Display sizes: rows x columns of the core's 6x8-pixel character cells, drawn at an integer scale.
  const SIZES = {
    dm42: { rows: 10, cols: 22, label: 'DM42: 400 × 240, large font (default)' },
    dm42m: { rows: 15, cols: 33, label: 'DM42: 400 × 240, medium font' },
    dm42s: { rows: 30, cols: 66, label: 'DM42: 400 × 240, small font' },
    hp42s: { rows: 2, cols: 22, label: 'HP-42S: 2 lines' },
    custom: { label: 'Custom rows × columns' },
  };
  // Keyboard, HP-42S layout. Top row: command keys as in Plus42's own skin (with shifted command and
  // the ALPHA character); other rows: HP-42S key codes. [label, shifted label, key]
  const TOP = [
    ['Σ+', 'Σ−', { cmd: 'Σ+', alpha: 'Σ' }, { cmd: 'Σ-', alpha: '' }], ['1/x', 'yˣ', { cmd: '1/X', alpha: '' }, { cmd: 'Y^X', alpha: '↑' }],
    ['√x', 'x²', { cmd: 'SQRT', alpha: '√' }, { cmd: 'X^2', alpha: '' }], ['LOG', '10ˣ', { cmd: 'LOG', alpha: '' }, { cmd: '10^X', alpha: '' }],
    ['LN', 'eˣ', { cmd: 'LN', alpha: '' }, { cmd: 'E^X', alpha: '' }], ['XEQ', 'GTO', { cmd: 'XEQ' }, { cmd: 'GTO' }],
  ];
  const ROWS = [
    [['STO', 'COMPLEX', 7], ['RCL', '%', 8], ['R↓', 'π', 9], ['SIN', 'ASIN', 10], ['COS', 'ACOS', 11], ['TAN', 'ATAN', 12]],
    [['ENTER', 'ALPHA', 13, 2], ['x≷y', 'LASTx', 14], ['+/−', 'MODES', 15], ['E', 'DISP', 16], ['←', 'CLEAR', 17]],
    [['▲', 'BST', 18], ['7', 'SOLVER', 19], ['8', '∫f(x)', 20], ['9', 'MATRIX', 21], ['÷', 'STAT', 22]],
    [['▼', 'SST', 23], ['4', 'BASE', 24], ['5', 'CONVERT', 25], ['6', 'FLAGS', 26], ['×', 'PROB', 27]],
    [['', '', 28], ['1', 'ASSIGN', 29], ['2', 'CUSTOM', 30], ['3', 'PGM.FCN', 31], ['−', 'PRINT', 32]],
    [['EXIT', 'OFF', 33], ['0', 'TOP.FCN', 34], ['.', 'SHOW', 35], ['R/S', 'PRGM', 36], ['+', 'CATALOG', 37]],
  ];
  // PC keyboard, as in Plus42's default keymap: [key, calculator keys]
  const PCKEYS = { F1: [1], F2: [2], F3: [3], F4: [4], F5: [5], F6: [6], a: [1], v: [2], q: [3], o: [4], l: [5], x: [6],
    m: [7], r: [8], d: [9], s: [10], c: [11], t: [12], Enter: [13], w: [14], n: [15], e: [16], Backspace: [17], ArrowUp: [18],
    7: [19], 8: [20], 9: [21], '/': [22], ArrowDown: [23], 4: [24], 5: [25], 6: [26], '*': [27], 1: [29], 2: [30], 3: [31],
    '-': [32], Escape: [33], 0: [34], '.': [35], ',': [35], '\\': [36], '+': [37], g: [28, 6], p: [28, 9] };

  let calc = null, starting = null, ann = {}, frame = null, sizeKey = store.get('dm42calcSize') || 'dm42';
  const lcd = $('lcd'), ctx = lcd.getContext('2d'), say = h => { $('calcStatus').innerHTML = h; };
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---- keyboard ----
  // ALPHA letters printed beside the keys (shown by skins that want them): top row by position, the rest by key code
  const LETTERS_TOP = 'ABCDEF', LETTERS = { 7: 'G', 8: 'H', 9: 'I', 10: 'J', 11: 'K', 12: 'L', 14: 'M', 15: 'N', 16: 'O',
    19: 'P', 20: 'Q', 21: 'R', 22: 'S', 24: 'T', 25: 'U', 26: 'V', 27: 'W', 29: 'X', 30: 'Y', 31: 'Z', 32: '–', 34: ':', 35: '.', 36: '?' };
  const keyHtml = (label, sh, data, cls = '', letter = '', below = '') => `<div class="ck ${cls}"><span class="cs">${esc(sh)}</span><button type="button" ${data}>${esc(label)}</button>` +
    (letter ? `<span class="cl" aria-hidden="true">${esc(letter)}</span>` : '') + (below ? `<span class="cb" aria-hidden="true">${esc(below)}</span>` : '') + '</div>';
  $('calcKeys').innerHTML =
    `<div class="krow six">${TOP.map((k, i) => keyHtml(k[0], k[1], `data-top="${i}"`, '', LETTERS_TOP[i])).join('')}</div>` +
    ROWS.map((row, r) => `<div class="krow ${r <= 1 ? 'six' : 'five'}">` + row.map(([l, s, code, span]) =>
      keyHtml(code === 28 ? '' : l, s, `data-key="${code}"${code === 28 ? ' aria-label="Shift"' : ''}`, (span ? 'wide ' : '') + (code === 28 ? 'shift' : '') + (r >= 2 && /^[0-9.]$|^[÷×−+]$/.test(l) ? ' num' : ''),
        LETTERS[code] || '', code === 33 ? 'ON' : '')).join('') + '</div>').join('');
  // ---- skin ----
  function setSkin(name) {
    if (!SKINS[name]) name = 'photo';
    for (const k of Object.keys(SKINS)) $('calcBody').classList.remove('skin-' + k);
    $('calcBody').classList.add(...(SKINS[name].cls || 'skin-' + name).split(' '));
    ({ bg: LCD_BG, ink: LCD_INK } = SKINS[name]); ledSkin = !!SKINS[name].led;
    $('calcSkin').value = name; store.set('dm42calcSkin', name);
    if (typeof paint === 'function') paint();
  }
  $('calcSkin').addEventListener('change', () => setSkin($('calcSkin').value));
  const keyOf = el => {
    if (el.dataset.soft) return +el.dataset.soft;
    if (el.dataset.key) return +el.dataset.key;
    const t = TOP[+el.dataset.top]; return ann.shf ? t[3] : t[2];
  };
  let held = null;
  const press = async key => { await start(); if (!calc) return; calc.keydown(key); };
  const release = () => { if (calc) calc.keyup(); if (held) held.classList.remove('down'); held = null; };
  $('calcBody').addEventListener('pointerdown', ev => {
    const b = ev.target.closest('button[data-key],button[data-top],button[data-soft]');
    if (!b) return;
    ev.preventDefault(); $('calcBody').focus({ preventScroll: true });
    held = b; b.classList.add('down'); press(keyOf(b));
  });
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
  // clicking a menu label on the display works like its softkey
  lcd.addEventListener('pointerdown', ev => {
    if (!calc || !calc.menu()) return;
    const r = lcd.getBoundingClientRect(), g = geom();
    const x = (ev.clientX - r.left) * W / r.width - g.x, y = (ev.clientY - r.top) * lcd.height / r.height / (devicePixelRatio || 1) - g.y;
    if (y < (g.h - 8) * g.s || y > g.h * g.s) return;
    const k = Math.min(6, Math.max(1, Math.floor(x / (g.w * g.s / 6)) + 1));
    ev.preventDefault(); press(k);
  });
  $('calcBody').addEventListener('keydown', ev => {
    if (!$('pcKeys').checked || ev.ctrlKey || ev.metaKey || ev.altKey || ev.repeat) return;
    let seq = PCKEYS[ev.key];
    if (calc && calc.alphaMenu() && ev.key.length === 1 && ev.key >= ' ' && ev.key <= '~') seq = [1024 + ev.key.charCodeAt(0)];
    if (!seq) return;
    ev.preventDefault();
    (async () => { for (let i = 0; i < seq.length; i++) { await press(seq[i]); if (i < seq.length - 1) calc && calc.keyup(); } })();
  });
  $('calcBody').addEventListener('keyup', ev => { if ($('pcKeys').checked && calc) calc.keyup(); });

  // ---- display ----
  function geom() {
    const s0 = calc ? calc.size() : { w: 131, h: 80 }, w = s0.w, h = s0.h;
    const box = H < h ? H : plus42() && sizeKey === 'hp42s' ? h * 3 : H;
    let s = Math.max(Math.min(Math.floor(W / w), Math.floor(box / h)), 0) || Math.min(W / w, box / h);
    if (s < 1 && w <= W + 8 && h <= box) s = 1;             // 401 x 240: one pixel per pixel, the canvas 1 px wider
    const cw = Math.max(W, Math.ceil(w * s));
    return { w, h, s, cw, x: Math.floor((cw - w * s) / 2), y: Math.floor((box - h * s) / 2), box };
  }
  function paint() {
    const g = geom(), dpr = devicePixelRatio || 1;
    if (lcd.height !== Math.round(g.box * dpr) || lcd.width !== Math.round(g.cw * dpr)) { lcd.width = Math.round(g.cw * dpr); lcd.height = Math.round(g.box * dpr); lcd.style.height = g.box + 'px'; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = LCD_BG; ctx.fillRect(0, 0, g.cw, g.box);
    if (!frame) return;
    const { bits, w, h } = frame;
    if (ledSkin) paintLed(g, dpr, bits, w, h);
    else {
      ctx.fillStyle = LCD_INK;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (bits[y * w + x]) ctx.fillRect(g.x + x * g.s, g.y + y * g.s, g.s, g.s);
    }
    $('lcdCap').textContent = graphics() ? `${w} × ${h} pixels · DM42 graphics, GrMod ${grmodValue}` : `${w} × ${h} pixels at ${+g.s.toFixed(2)}× · ${plus42() && sizeKey === 'hp42s' ? 'HP-42S display' : '400 × 240 DM42 screen'}`;
  }
  // Night LED: every lit pixel is a round LED dot, drawn once sharp and once blurred underneath as its glow.
  // At small pixel sizes (DM42 graphics) the dots become squares and the glow is kept low, so detail stays sharp.
  function paintLed(g, dpr, bits, w, h) {
    ledCanvas = ledCanvas || document.createElement('canvas');
    if (ledCanvas.width !== lcd.width || ledCanvas.height !== lcd.height) { ledCanvas.width = lcd.width; ledCanvas.height = lcd.height; }
    const o = ledCanvas.getContext('2d'), s = g.s, round = s >= 2, r = s * 0.42;
    o.setTransform(1, 0, 0, 1, 0, 0); o.clearRect(0, 0, ledCanvas.width, ledCanvas.height); o.setTransform(dpr, 0, 0, dpr, 0, 0);
    o.fillStyle = LCD_INK; o.beginPath();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (bits[y * w + x]) {
      const px = g.x + x * s, py = g.y + y * s;
      if (round) { o.moveTo(px + s / 2 + r, py + s / 2); o.arc(px + s / 2, py + s / 2, r, 0, 2 * Math.PI); } else o.rect(px, py, s, s);
    }
    o.fill();
    ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = round ? 0.85 : 0.5; ctx.filter = `blur(${Math.round((round ? s * 1.2 : 1) * dpr)}px)`;
    ctx.drawImage(ledCanvas, 0, 0);
    ctx.filter = 'none'; ctx.globalAlpha = 1; ctx.drawImage(ledCanvas, 0, 0);
    ctx.restore();
  }
  let pending = false;
  const onDisplay = (bits, w, h) => { frame = { bits, w, h }; if (!pending) { pending = true; requestAnimationFrame(() => { pending = false; paint(); }); } };
  function showAnn(a) {
    ann = a;
    for (const [k, v] of [['updn', a.updn], ['shf', a.shf], ['prt', a.prt], ['run', a.run]]) $('an_' + k).classList.toggle('on', !!v);
    $('an_rad').textContent = a.g ? 'GRAD' : 'RAD'; $('an_rad').classList.toggle('on', !!(a.g || a.rad));
    $('calcBody').classList.toggle('shifted', !!a.shf);
  }
  let audio = null;
  function beep(tone) {
    try {
      audio = audio || new AudioContext();
      const f = [165, 220, 247, 277, 294, 330, 370, 415, 440, 554, 1865][tone] || 440, o = audio.createOscillator(), g = audio.createGain();
      o.frequency.value = f; o.type = 'square'; g.gain.value = 0.05; o.connect(g); g.connect(audio.destination);
      o.start(); o.stop(audio.currentTime + (tone === 10 ? 0.125 : 0.25));
    } catch {}
  }

  // ---- display size ----
  // DM42 mode (Plus42 mode off): the screen works like a DM42's. The DM42 firmware switches to 400 x 240
  // pixels while the variable GrMod is 2 or 3 (200 x 120 for 1) and back to the normal display for 0;
  // the shell creates GrMod and reports every change. Plus42 mode: plain Plus42, any display size.
  const plus42 = () => $('p42').checked;
  const GRMOD = { 1: { rows: 15, cols: 33 }, 2: { rows: 30, cols: 67 }, 3: { rows: 30, cols: 67 } };
  let grmodValue = 0;
  const graphics = () => !plus42() && GRMOD[grmodValue];
  function wantedSize() {
    if (graphics()) return GRMOD[grmodValue];
    if (!plus42() || !SIZES[sizeKey]) return SIZES.dm42;
    if (sizeKey !== 'custom') return SIZES[sizeKey];
    const r = Math.min(Math.max(+$('dsRows').value || 10, 2), 60), c = Math.min(Math.max(+$('dsCols').value || 22, 22), 133);
    return { rows: r, cols: c };
  }
  function syncSizeUi() {
    const on = plus42();
    $('dsSize').disabled = !on; $('dsRows').disabled = $('dsCols').disabled = !on || sizeKey !== 'custom';
    $('dsSize').value = on ? sizeKey : 'dm42';
    $('dsNote').textContent = on ? 'Plus42 mode: plain Plus42. Any size can be chosen, and programs can change it with SETDS.'
      : graphics() ? `DM42 mode: GrMod is ${grmodValue}, so the screen is ${grmodValue === 1 ? '200 × 120' : '400 × 240'} pixels until a program stores 0 in GrMod.`
      : 'DM42 mode: the screen works like a DM42\'s, switching to 400 × 240-pixel graphics while a program sets GrMod to 2 or 3. Turn on Plus42 mode (at the top of the page) for plain Plus42 and other sizes.';
  }
  function applySize() {
    syncSizeUi();
    if (!calc) return;
    const s = wantedSize(), cur = calc.size();
    if (cur.rows !== s.rows || cur.cols !== s.cols) calc.resize(s.rows, s.cols);
    paint();
  }
  setSkin(store.get('dm42calcSkin') || 'photo');
  $('dsSize').innerHTML = Object.entries(SIZES).map(([k, v]) => `<option value="${k}">${esc(v.label)}</option>`).join('');
  $('dsRows').value = store.get('dm42calcRows') || 10; $('dsCols').value = store.get('dm42calcCols') || 22;
  $('dsSize').addEventListener('change', () => { sizeKey = $('dsSize').value; store.set('dm42calcSize', sizeKey); applySize(); });
  for (const id of ['dsRows', 'dsCols']) $(id).addEventListener('change', () => { store.set('dm42calcRows', $('dsRows').value); store.set('dm42calcCols', $('dsCols').value); applySize(); });
  // DM42 mode on/off in the shell (it creates GrMod if needed), then the size
  function applyMode() {
    if (calc) grmodValue = Math.max(calc.dm42Mode(!plus42()), 0);
    applySize();
  }
  const onGrMod = v => { grmodValue = Math.max(v, 0); applySize(); };
  $('p42').addEventListener('change', applyMode);
  function onSizeRequest(rows, cols) { // SETDS from a program or the keyboard: only in Plus42 mode
    if (!plus42()) { applySize(); return; }
    sizeKey = 'custom'; $('dsRows').value = rows; $('dsCols').value = cols; store.set('dm42calcSize', sizeKey); applySize();
  }

  // ---- start (downloads plus42.wasm the first time) ----
  const b64 = { enc: u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); },
    dec: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
  async function fetchWasm() {
    const res = await fetch('plus42.wasm');
    if (!res.ok) throw new Error('plus42.wasm: HTTP ' + res.status);
    const total = +res.headers.get('Content-Length') || 0, reader = res.body.getReader(), parts = []; let got = 0;
    for (;;) {
      const { done, value } = await reader.read(); if (done) break;
      parts.push(value); got += value.length;
      say(`Loading the calculator… ${(got / 1048576).toFixed(1)}${total ? ' of ' + (total / 1048576).toFixed(1) : ''} MB`);
    }
    const all = new Uint8Array(got); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
    return all;
  }
  function start() {
    if (calc) return Promise.resolve();
    if (!starting) starting = (async () => {
      $('calcStart').disabled = true;
      try {
        const wasm = await fetchWasm(), s = wantedSize();
        calc = await createPlus42({
          wasm, rows: s.rows, cols: s.cols, flags: 3, forceSize: true,
          onDisplay, onAnnunciators: showAnn, onBeep: beep, onSizeRequest, onGrMod,
          onMessage: m => say(esc(m)), onPrint: t => console.log('[print]', t),
          loadState: () => { const v = store.get('dm42calcState'); return v ? b64.dec(v) : null; },
          saveState: b => store.set('dm42calcState', b64.enc(b)),
        });
        window.dm42calc = calc; // for testing from the console
        $('calcBody').classList.add('ready'); $('calcStart').hidden = true;
        addEventListener('pagehide', () => calc.save());
        applyMode();
        say('Calculator ready. Press <b>Load program into calculator</b>, then XEQ and pick the program from the menu.');
      } catch (e) {
        starting = null; $('calcStart').disabled = false;
        say(`<span class="err">The calculator could not start: ${esc(e.message || e)}</span>`);
      }
    })();
    return starting;
  }
  $('calcStart').addEventListener('click', () => start());

  // ---- buttons ----
  $('calcLoad').addEventListener('click', async () => {
    const e = DM42.encode($('src').value, { plus42: plus42() });
    if (!e.progs.length) { say('<span class="err">There is no program to load: type or open one first.</span>'); return; }
    if (e.errors.length) { say(`<span class="err">${e.errors.length} line${e.errors.length > 1 ? 's' : ''} could not be encoded; fix ${e.errors.length > 1 ? 'them' : 'it'} first (see the status above after Encode).</span>`); return; }
    await start(); if (!calc) return;
    calc.importRaw(e.bytes);
    const names = e.progs.map(p => (p.lines.find(l => /^LBL "/.test(l.text)) || { text: 'END' }).text.replace(/^LBL /, ''));
    say(`Loaded ${e.progs.length} program${e.progs.length > 1 ? 's' : ''} (${e.bytes.length} bytes): ${esc(names.join(', '))}. Press XEQ and pick it from the menu.`);
    $('calcBody').focus({ preventScroll: true });
  });
  $('calcReset').addEventListener('click', async () => {
    await start(); if (!calc) return;
    if (!$('calcReset').dataset.armed) { $('calcReset').dataset.armed = 1; $('calcReset').textContent = 'Click again to clear memory'; setTimeout(() => { delete $('calcReset').dataset.armed; $('calcReset').textContent = 'Reset calculator'; }, 3000); return; }
    delete $('calcReset').dataset.armed; $('calcReset').textContent = 'Reset calculator';
    const s = wantedSize(); calc.reset(s.rows, s.cols); applyMode();
    say('Calculator reset: memory cleared.');
  });
  $('calcCopy').addEventListener('click', async () => {
    if (!calc) return;
    const x = calc.copy();
    if (x === null) { say('A program is running or waiting for a key; copy X when it has finished.'); return; }
    try { await navigator.clipboard.writeText(x); say('Copied X (or the ALPHA register) to the clipboard.'); } catch { say(esc(x)); }
  });
  syncSizeUi(); paint();
  // ---- show / hide: collapsed by default; plus42.wasm is only downloaded once the calculator is shown ----
  $('calcToggle').addEventListener('click', () => {
    const show = $('calcSec').hidden;
    $('calcSec').hidden = !show;
    $('calcToggle').setAttribute('aria-expanded', show);
    $('calcToggle').querySelector('span').textContent = show ? 'Hide Plus42 Calculator' : 'Show Plus42 Calculator';
    if (show) { start(); $('calcSec').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'nearest' }); }
  });
})();
