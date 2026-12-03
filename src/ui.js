// DM42EncoderDecoder — page logic
// Copyright (C) 2026 Rudi Bjørn Rasmussen
// SPDX-License-Identifier: GPL-2.0-only
{
const $ = id => document.getElementById(id);
const src = $('src'), hex = $('hex'), status = $('status');
let lastBytes = null, lastName = 'PROGRAM';
// Full text of both panes. The textareas may show a filtered view (comments / line numbers hidden).
const full = { src: '', hex: '' };
const hides = ['srcHideC', 'srcHideN', 'hexHideC', 'hexHideN'];
const mode = () => ({ plus42: $('p42').checked });
function showMode() { const on = $('p42').checked; $('modeTag').textContent = on ? 'Plus42 syntax' : 'DM42 syntax'; $('modeTag').className = on ? 'on' : ''; }
const hidden = side => $(side + 'HideC').checked || $(side + 'HideN').checked;
function render(keepCaret) {
  const pos = src.selectionStart;
  src.value = DM42.viewListing(full.src, $('srcHideC').checked, $('srcHideN').checked, mode());
  hex.value = DM42.viewHex(full.hex, $('hexHideC').checked, $('hexHideN').checked);
  src.readOnly = hidden('src'); hex.readOnly = hidden('hex');
  if (keepCaret) src.selectionStart = src.selectionEnd = Math.min(pos, src.value.length);
  counts();
}
function setSrc(t) { full.src = t; try { localStorage.setItem('dm42src', t); } catch {} }

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function say(html) { status.innerHTML = html; }
function counts() {
  const n = src.value.split('\n').filter(l => l.trim()).length;
  $('lcount').innerHTML = (n ? n + ' lines' : '') + (src.readOnly ? ' · <span class="ro">read-only while hiding</span>' : '');
  $('hcount').innerHTML = (lastBytes ? lastBytes.length + ' bytes in file' : '') + (hex.readOnly ? ' · <span class="ro">read-only while hiding</span>' : '');
}
function nameFrom(progs) {
  for (const p of progs) for (const l of (p.lines || [])) {
    const m = (l.text || '').match(/^LBL "(.+)"$/);
    if (m) return m[1].replace(/[^\w\-+.]/g, '_') || 'PROGRAM';
  }
  return 'PROGRAM';
}
function summary(progs) {
  return progs.map(p => `${esc(nameFrom([p]))} ${p.size} B`).join(' · ');
}

function doEncode() {
  const e = DM42.encode(full.src, mode());
  if (!e.progs.length && !e.errors.length) { say('<span class="err">Nothing to encode.</span>'); return; }
  lastBytes = e.bytes;
  const dec = DM42.decode(e.bytes, mode());
  full.hex = DM42.hexListing(dec);
  lastName = nameFrom(dec);
  if ($('renum').checked) setSrc(DM42.format(e));
  render(true);
  const lines = (list, cls) => list.map(x => `<a class="${cls}" data-src="${esc(x.src)}">${esc(x.src)}</a> — ${esc(x.msg)}`).join('<br>');
  const plural = n => `${n} line${n > 1 ? 's' : ''}`;
  let html = e.errors.length
    ? `<span class="err">${plural(e.errors.length)} not encoded:</span><br>` + lines(e.errors, 'err')
    : `<span class="ok">Encoded ${e.progs.length} program${e.progs.length > 1 ? 's' : ''}, ${e.bytes.length} bytes.</span> ${summary(e.progs)}`;
  if (e.warnings.length) html += `<br><span class="warn">${plural(e.warnings.length)} with Plus42-only instructions (they encode, but won't run on a DM42):</span><br>` + lines(e.warnings, 'warn');
  say(html);
  counts();
}
function showDecoded(bytes, from) {
  if (!bytes.length) { say('<span class="err">No bytes found.</span>'); return; }
  lastBytes = bytes;
  let progs = DM42.decode(bytes, mode()), switched = false;
  if (progs.plus42 && !$('p42').checked) { // Plus42 literals or the Plus42 ↑ found: switch mode and decode again
    $('p42').checked = true; switched = true; showMode();
    progs = DM42.decode(bytes, mode());
  }
  setSrc(DM42.listing(progs));
  full.hex = DM42.hexListing(progs);
  render();
  lastName = nameFrom(progs);
  const unk = progs.reduce((n, p) => n + p.lines.filter(l => l.text.startsWith('HEX ')).length, 0);
  say(`<span class="ok">Decoded ${progs.length} program${progs.length > 1 ? 's' : ''} from ${esc(from)} (${bytes.length} bytes).</span> ${summary(progs)}` +
    (unk ? ` <span class="err">${unk} unrecognised instruction${unk > 1 ? 's' : ''} kept as HEX lines.</span>` : '') +
    (switched ? ' <span class="ro">Plus42 content found: Plus42 mode turned on.</span>' : ''));
  counts();
}
function doDecode() { showDecoded(DM42.parseHex(full.hex), 'hex'); }

status.addEventListener('click', ev => {
  const a = ev.target.closest('a[data-src]'); if (!a) return;
  const i = src.value.indexOf(a.dataset.src); if (i < 0) return;
  src.focus(); src.setSelectionRange(i, i + a.dataset.src.length);
});

// ---- files in ----
// as: 'txt' (a listing: encode it), 'raw' (program bytes: decode them), or undefined (guess from name and contents)
async function loadFile(f, as) {
  if (!f) return;
  const buf = new Uint8Array(await f.arrayBuffer());
  const textLike = as ? as === 'txt' : /\.(txt|42s|free42|hp42s|lst)$/i.test(f.name) ||
    (!/\.raw$/i.test(f.name) && !buf.some(b => b < 9 || (b > 13 && b < 32)));
  if (textLike) { setSrc(new TextDecoder().decode(buf)); render(); doEncode(); say(status.innerHTML.replace('Encoded', 'Loaded ' + esc(f.name) + ' and encoded')); }
  else showDecoded(buf, f.name);
}
$('file').addEventListener('change', e => { loadFile(e.target.files[0]); e.target.value = ''; });
$('fileTxt').addEventListener('change', e => { loadFile(e.target.files[0], 'txt'); e.target.value = ''; });
$('fileRaw').addEventListener('change', e => { loadFile(e.target.files[0], 'raw'); e.target.value = ''; });
for (const t of [src, hex]) {
  t.addEventListener('dragover', e => { e.preventDefault(); t.classList.add('drag'); });
  t.addEventListener('dragleave', () => t.classList.remove('drag'));
  t.addEventListener('drop', e => { e.preventDefault(); t.classList.remove('drag'); loadFile(e.dataTransfer.files[0]); });
}

// ---- files out ----
const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function zip1(name, data) { // single stored entry
  let crc = 0xffffffff; for (const b of data) crc = crcT[(crc ^ b) & 255] ^ (crc >>> 8); crc = (crc ^ 0xffffffff) >>> 0;
  const nm = new TextEncoder().encode(name), L = 30 + nm.length, C = 46 + nm.length;
  const out = new Uint8Array(L + data.length + C + 22), v = new DataView(out.buffer);
  const hdr = (o, sig, central) => {
    v.setUint32(o, sig, true); let p = o + 4;
    if (central) { v.setUint16(p, 20, true); p += 2; }
    v.setUint16(p, 20, true); v.setUint16(p + 2, 0, true); v.setUint16(p + 4, 0, true);
    v.setUint16(p + 6, 0, true); v.setUint16(p + 8, 0x21, true);
    v.setUint32(p + 10, crc, true); v.setUint32(p + 14, data.length, true); v.setUint32(p + 18, data.length, true);
    v.setUint16(p + 22, nm.length, true); v.setUint16(p + 24, 0, true); p += 26;
    if (central) p += 14; // comment len, disk, attrs, offset (all 0)
    out.set(nm, p);
  };
  hdr(0, 0x04034b50, false); out.set(data, L);
  hdr(L + data.length, 0x02014b50, true);
  const e = L + data.length + C; v.setUint32(e, 0x06054b50, true);
  v.setUint16(e + 8, 1, true); v.setUint16(e + 10, 1, true); v.setUint32(e + 12, C, true); v.setUint32(e + 16, L + data.length, true);
  return out;
}
const inHost = !!(window.claude && window.claude.use);
let dl = null;
if (inHost) window.claude.use('downloads').then(d => { dl = d; }).catch(() => {});
function anchorSave(name, data, type) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
async function save(name, data, type) {
  if (!inHost) { anchorSave(name, data, type); return true; }
  if (!dl) { say('<span class="err">Saving files is not available in this view.</span> Use Copy instead, or open the standalone HTML file.'); return false; }
  try { await dl.save({ filename: name, data }); return true; }
  catch (e) { if (e && e.code !== 'declined') say(`<span class="err">Could not save: ${esc(e.message || e.code)}</span>`); return false; }
}
$('saveRaw').addEventListener('click', async () => {
  if (!lastBytes || !lastBytes.length) doEncode();
  if (!lastBytes || !lastBytes.length) return;
  if (inHost) { // .raw is not an allowed download type inside Claude: wrap it in a zip
    if (await save(lastName + '.zip', zip1(lastName + '.raw', lastBytes))) say(`<span class="ok">Saved ${esc(lastName)}.zip containing ${esc(lastName)}.raw (${lastBytes.length} bytes).</span>`);
  } else if (await save(lastName + '.raw', lastBytes, 'application/octet-stream')) say(`<span class="ok">Saved ${esc(lastName)}.raw (${lastBytes.length} bytes).</span>`);
});
$('saveTxt').addEventListener('click', async () => {
  if (!src.value.trim()) return;
  if (await save(lastName + '.txt', src.value, 'text/plain;charset=utf-8')) say(`<span class="ok">Saved ${esc(lastName)}.txt.</span>`);
});
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($(b.dataset.copy).value); b.textContent = 'Copied'; }
  catch { $(b.dataset.copy).select(); b.textContent = 'Press Ctrl+C'; }
  setTimeout(() => b.textContent = 'Copy', 1500);
}));

// dark / light theme (dark by default, choice remembered)
function setTheme(t) {
  document.documentElement.dataset.theme = t;
  const b = $('themeBtn'); b.textContent = t === 'dark' ? '☀ Light' : '☾ Dark';
  b.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}
{ let t = 'dark'; try { t = localStorage.getItem('dm42theme') === 'light' ? 'light' : 'dark'; } catch {} setTheme(t); }
$('themeBtn').addEventListener('click', () => {
  const t = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  setTheme(t); try { localStorage.setItem('dm42theme', t); } catch {}
});
const about = $('about');
$('aboutBtn').addEventListener('click', () => { if (about.showModal) about.showModal(); else about.setAttribute('open', ''); });
$('aboutClose').addEventListener('click', () => about.close ? about.close() : about.removeAttribute('open'));
about.addEventListener('click', e => { if (e.target === about) about.close(); }); // click outside the panel
$('enc').addEventListener('click', doEncode);
$('dec').addEventListener('click', doDecode);
$('clear').addEventListener('click', () => { full.src = full.hex = ''; lastBytes = null; render(); say('<span class="ok">Cleared.</span>'); try { localStorage.removeItem('dm42src'); } catch {} });
src.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); doEncode(); } });
hex.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') { e.preventDefault(); doDecode(); } });
src.addEventListener('input', () => { if (!src.readOnly) setSrc(src.value); counts(); });
hex.addEventListener('input', () => { if (!hex.readOnly) full.hex = hex.value; });
try { localStorage.removeItem('dm42p42'); } catch {} // Plus42 mode always starts off
showMode();
$('p42').addEventListener('change', () => {
  render(); showMode();
  say($('p42').checked
    ? `<span class="ok">Plus42 mode on.</span> ↑ in strings is byte 1E; 'A*B' / \`A*B\` on a line of their own are equations; 12_km is a unit value. Comments work as usual. Press Encode.`
    : `<span class="ok">DM42 mode.</span> ↑ and ^ are byte 5E. Press Encode.`);
});
for (const id of hides) {
  try { $(id).checked = localStorage.getItem('dm42' + id) === '1'; } catch {}
  $(id).addEventListener('change', () => { try { localStorage.setItem('dm42' + id, $(id).checked ? '1' : '0'); } catch {} render(); });
}
for (const t of [src, hex]) t.addEventListener('beforeinput', () => { if (t.readOnly) say('<span class="err">This pane is read-only while comments or line numbers are hidden.</span> Untick the boxes to edit.'); });

const SAMPLE = `; Example: quadratic solver  a·x² + b·x + c = 0
LBL "QUAD"          ; global label
MVAR "A"
MVAR "B"
MVAR "C"
VARMENU "QUAD"
STOP
EXITALL
RCL "B"
+/-
RCL "B"
X↑2
4
RCL× "A"
RCL× "C"
-
SQRT               ; complex result if negative (CPXRES)
STO 01
+
2
RCL× "A"
STO 02
÷
"X1="
ARCL ST X
AVIEW
STOP
RCL "B"
+/-
RCL- 01
RCL÷ 02
"X2="
ARCL ST X
AVIEW
END`;
$('sample').addEventListener('click', () => { setSrc(SAMPLE); doEncode(); });

let saved = null; try { saved = localStorage.getItem('dm42src'); } catch {}
setSrc(saved || SAMPLE); doEncode();
}

// ---- splitter: drag (or arrow keys) to set the height of both text boxes ----
(() => {
  const split = document.getElementById('split'), root = document.documentElement;
  const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch {} } };
  const cur = () => document.getElementById('src').getBoundingClientRect().height;
  const clamp = h => Math.round(Math.max(120, Math.min(h, Math.max(160, innerHeight * 0.9))));
  const set = (h, save = true) => { h = clamp(h); root.style.setProperty('--paneH', h + 'px'); split.setAttribute('aria-valuenow', h); if (save) store.set('dm42paneH', h); };
  const saved = +store.get('dm42paneH'); if (saved) set(saved, false);
  split.setAttribute('aria-valuemin', 120); split.setAttribute('aria-valuemax', Math.round(innerHeight * 0.9));
  let y0 = 0, h0 = 0;
  split.addEventListener('pointerdown', e => {
    e.preventDefault(); split.setPointerCapture(e.pointerId);
    y0 = e.clientY; h0 = cur(); split.classList.add('drag'); document.body.classList.add('resizing');
  });
  split.addEventListener('pointermove', e => { if (split.classList.contains('drag')) set(h0 + e.clientY - y0, false); });
  const end = () => { if (!split.classList.contains('drag')) return; split.classList.remove('drag'); document.body.classList.remove('resizing'); set(cur()); };
  split.addEventListener('pointerup', end); split.addEventListener('pointercancel', end);
  split.addEventListener('dblclick', () => { root.style.removeProperty('--paneH'); try { localStorage.removeItem('dm42paneH'); } catch {} });
  split.addEventListener('keydown', e => {
    const step = e.shiftKey ? 100 : 20, k = e.key;
    if (k === 'ArrowUp') set(cur() - step); else if (k === 'ArrowDown') set(cur() + step);
    else if (k === 'Home') set(120); else if (k === 'End') set(innerHeight * 0.9); else return;
    e.preventDefault();
  });
})();
