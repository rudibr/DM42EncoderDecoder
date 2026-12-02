// DM42EncoderDecoder — codec (encoder/decoder for HP-42S / Free42 / DM42 program files)
// Copyright (C) 2026 Rudi Bjørn Rasmussen
// All instruction data (names, argument forms, byte templates and the character set) comes from
// HP42S_DATA in src/hp42s-data.js, extracted from Jochen Heilingbrunner's vscode-hp42s-free42
// (MIT License). This file only interprets that data. See NOTICE.
// SPDX-License-Identifier: GPL-2.0-only
const DM42 = (() => {
  const DATA = typeof HP42S_DATA !== 'undefined' ? HP42S_DATA : require('./hp42s-data.js');
  const p2 = (n, w) => String(n).padStart(w, '0');
  const hexs = b => Array.from(b, x => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');

  // ---- character set ----
  // From the data; plus a few extra input spellings, and [LF] / [ESC] / ├ for display.
  const CH2B = new Map(), B2CH = [];
  for (const [k, v] of DATA.chars) { CH2B.set(k, v); if (B2CH[v] === undefined) B2CH[v] = k; }
  for (const [k, v] of [['▶', 6], ['►', 6], ['•', 31], ['├', 127], ['⊢', 127]]) if (!CH2B.has(k)) CH2B.set(k, v);
  B2CH[10] = '[LF]'; B2CH[27] = '[ESC]'; B2CH[127] = '├';
  const toUni = b => B2CH[b] !== undefined ? B2CH[b] : b >= 32 && b < 127 ? String.fromCharCode(b) : '\\x' + p2(b.toString(16).toUpperCase(), 2);
  const bytesToStr = a => Array.from(a, toUni).join('');
  function strToBytes(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const esc = s.slice(i).match(/^\[(LF|ESC)\]/i);
      if (esc) { out.push(esc[1].toUpperCase() === 'LF' ? 10 : 27); i += esc[0].length - 1; continue; }
      if (ch === '\\' && s[i + 1] === 'x' && /^[0-9a-fA-F]{2}$/.test(s.substr(i + 2, 2))) { out.push(parseInt(s.substr(i + 2, 2), 16)); i += 3; continue; }
      if (CH2B.has(ch)) { out.push(CH2B.get(ch)); continue; }
      const c = ch.charCodeAt(0);
      if (c < 32 || c > 126) throw `Character "${ch}" not in the HP-42S character set`;
      out.push(c);
    }
    return out;
  }

  // ---- name normalisation for lookup (ASCII spellings) ----
  const norm = s => s.toUpperCase().replace(/SIGMA/g, 'Σ').replace(/±/g, '+/-').replace(/÷/g, '/').replace(/×/g, '*').replace(/↑/g, '^').replace(/↓/g, 'V')
    .replace(/→/g, '->').replace(/←/g, '<-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠|!=/g, '#').replace(/π/g, 'PI').replace(/[►▸▶▷◆◇]/g, '');
  const ALIAS = { 'RDN': 'R↓', 'RUP': 'R↑', 'CHS': '+/-', 'SWAP': 'X<>Y', '√X': 'SQRT', '√': 'SQRT', 'X': '×', 'STOX': 'STO×', 'RCLX': 'RCL×', 'BASEX': 'BASE×',
    'ENTER^': 'ENTER', 'LSTX': 'LASTX', 'X^2': 'X↑2', 'SQ': 'X↑2', 'X2': 'X↑2', 'EXP': 'E↑X', 'ALOG': '10↑X', 'RV': 'R↓', 'R^': 'R↑', 'X<>0?': 'X≠0?',
    'X<>Y?': 'X≠Y?', 'X⇔Y': 'X<>Y', 'X↔Y': 'X<>Y', 'X<->Y': 'X<>Y', 'Y^X': 'Y↑X', 'E^X-1': 'E↑X-1' };
  const SHOW = { 'BASE±': 'BASE+/-' }; // names shown the way Free42 prints them

  // ---- compile the rules ----
  // A rule's pattern is NAME + argument spec, e.g. 'STO IND ST L,T,X,Y,Z', 'KEY 1-18 XEQ "<name[1-7]>"'.
  // Spec parts: words (IND ST GTO XEQ TO), stack L,T,X,Y,Z, number range NN-MM (NN-e also allows
  // local labels A-J, a-e), a fixed number, "<name[a-b]>" / "<text[a-b]>", or a fixed "NAME".
  const W = s => s.replace(/[A-Za-z]/g, c => `[${c.toUpperCase()}${c.toLowerCase()}]`);
  function parseSpec(spec, kind) {
    const parts = [];
    for (const tok of spec ? spec.split(' ') : []) {
      let m;
      if (tok === 'L,T,X,Y,Z') parts.push({ t: 'stk' });
      else if ((m = tok.match(/^(\d+)-(\d+|e)$/))) {
        const hi = m[2] === 'e' ? 99 : +m[2];
        parts.push({ t: 'num', lo: +m[1], hi, lbl: m[2] === 'e', w: m[1].length === 1 && hi <= 9 ? 1 : 2 });
      } else if (/^\d+$/.test(tok)) parts.push({ t: 'fix', v: +tok });
      else if ((m = tok.match(/^"<(?:name|text)\[(\d+)-(\d+)\]>"$/))) parts.push({ t: 'str', lo: +m[1], hi: +m[2] });
      else if ((m = tok.match(/^"([^"<]+)"$/))) parts.push({ t: 'lstr', v: m[1] });
      else parts.push({ t: 'w', v: tok });
    }
    if (kind === 'kn' || kind === 'ks') { parts[0].key = true; parts[0].w = 1; }
    if (kind === 'sk') parts[parts.length - 1].key = true;
    let re = '';
    parts.forEach((p, i) => {
      re += i === 0 ? '' : parts[i - 1].t === 'w' && parts[i - 1].v === 'ST' ? '\\s*' : '\\s+';
      re += p.t === 'stk' ? '([LTXYZltxyz])' : p.t === 'num' ? (p.lbl ? '(\\d+|[A-Ja-e])' : '(\\d+)') : p.t === 'fix' ? '(\\d+)'
        : p.t === 'str' ? '"(.*)"' : p.t === 'lstr' ? `"${p.v}"` : W(p.v);
    });
    return { parts, re: new RegExp('^' + re + '$') };
  }
  const RULES = [], BYNAME = new Map();
  for (const [pat, kind, tpl, lid] of DATA.rules) {
    let name, spec;
    if (/^⊢?"</.test(pat)) { name = pat[0] === '⊢' ? '├' : ''; spec = pat.replace(/^⊢/, ''); } // text literal
    else { const i = pat.indexOf(' '); name = i < 0 ? pat : pat.slice(0, i); spec = i < 0 ? '' : pat.slice(i + 1); }
    const r = { pat, name, kind, lid, ...parseSpec(spec, kind) };
    if (kind === 'x2') { const [a, b] = tpl.split('|'); r.more = a.split(' '); r.tpl = b.split(' '); } else r.tpl = tpl.split(' ');
    RULES.push(r);
    const key = name === '' || name === '├' ? '"' + name : norm(name);
    if (!BYNAME.has(key)) BYNAME.set(key, []);
    BYNAME.get(key).push(r);
  }
  for (const a in ALIAS) { const t = BYNAME.get(norm(ALIAS[a])); if (t && !BYNAME.has(norm(a))) BYNAME.set(norm(a), t); }

  // ---- byte placeholders in the templates ----
  const STK = 'TZYXL';
  const LBLB = v => typeof v === 'string' ? (v <= 'J' ? 0x66 + v.charCodeAt(0) - 65 : 0x7b + v.charCodeAt(0) - 97) : v;
  const PUT = { rr: v => v, nn: v => v, er: v => v, fl: v => v, tn: v => v, '0n': v => v, '8r': v => 0x80 + v, '7t': v => 0x70 + v, Ft: v => 0xf0 + v,
    '0l': v => v + 1, Bl: v => 0xb1 + v, '2r': v => 0x20 + v, '3r': v => 0x30 + v, '0e': LBLB, '1e': LBLB };
  const lblFrom = b => b >= 0x66 && b <= 0x6f ? String.fromCharCode(65 + b - 0x66) : b >= 0x7b && b <= 0x7f ? String.fromCharCode(97 + b - 0x7b) : null;
  const GET = { rr: b => b, nn: b => b, er: b => b, fl: b => b, tn: b => b, '0n': b => b,
    '8r': b => b >= 0x80 ? b - 0x80 : null, '7t': b => b >> 4 === 7 && (b & 15) <= 4 ? b & 15 : null, Ft: b => b >> 4 === 15 && (b & 15) <= 4 ? b & 15 : null,
    '0l': b => b >= 1 && b <= 15 ? b - 1 : null, Bl: b => b >> 4 === 11 && (b & 15) ? (b & 15) - 1 : null,
    '2r': b => b >> 4 === 2 ? b & 15 : null, '3r': b => b >> 4 === 3 ? b & 15 : null,
    '0e': b => b <= 99 ? b : lblFrom(b), '1e': b => b <= 99 ? b : lblFrom(b) };
  const isHex = t => /^[0-9A-F]{2}$/.test(t);

  // value of a spec part from the input text, or undefined if out of range
  function inRange(p, v) {
    if (p.t === 'stk') return true;
    if (typeof v === 'string') return p.lbl;
    if (p.t === 'fix') return v === p.v;
    return v >= p.lo && v <= p.hi;
  }
  // bytes for a rule with captured values: p = main argument, k = key number, s = string bytes
  function build(r, p, k, s) {
    const out = [], tail = [];
    let fn = -1;
    for (let i = 0; i < r.tpl.length; i++) {
      const t = r.tpl[i];
      if (isHex(t)) out.push(parseInt(t, 16));
      else if (t === 'Fn') { fn = out.length; out.push(0); }
      else if (t === 'k0') out.push(k);
      else if (t === 'kk') tail.push(k - 1);
      else if (t === 'ss') { out.push(p >> 8, p & 255); i++; }
      else out.push(PUT[t](p));
    }
    if (s) out.push(...s);
    out.push(...tail);
    if (fn >= 0) { const n = out.length - fn - 1; if (n > 15) throw 'Name or text too long for one instruction'; out[fn] = 0xf0 + n; }
    return out;
  }
  // canonical text of a rule with values
  function show(r, vals) {
    let j = 0;
    const args = r.parts.map(p => {
      if (p.t === 'w') return p.v;
      if (p.t === 'lstr') return `"${p.v}"`;
      const v = vals[j++];
      if (p.t === 'stk') return STK[v];
      if (p.t === 'str') return `"${v}"`;
      if (typeof v === 'string') return v;
      return p2(v, p.w || 2);
    });
    if (r.name === '' || r.name === '├') return r.name + args.join('');
    return [SHOW[r.name] || r.name, ...args].join(' ');
  }

  // ---- encode one instruction (text without line number/comment) ----
  const NUMRE = /^-?(\d+[.,]?\d*|[.,]\d+)?([Eᴇ]-?\d*)?$/i;
  const isNum = s => NUMRE.test(s) && /[\dEeᴇ]/.test(s);
  const xstrChunks = (r, b) => { // XSTR longer than one instruction: chunks of 13
    const out = [];
    for (let i = 0; i < b.length; i += 13) { const last = i + 13 >= b.length; out.push(...build(last ? r : { tpl: r.more }, 0, 0, b.slice(i, i + 13))); }
    return out;
  };
  function tryRule(r, rest, lenient) {
    const m = rest.match(r.re);
    if (!m) return null;
    const caps = m.slice(1), vals = [];
    let p = 0, k = 0, s = null, warn = null;
    let j = 0;
    for (const part of r.parts) {
      if (part.t === 'w' || part.t === 'lstr') continue;
      const c = caps[j++];
      let v;
      if (part.t === 'stk') v = STK.indexOf(c.toUpperCase());
      else if (part.t === 'str') {
        v = c; const b = strToBytes(c);
        if (b.length < part.lo) return null;
        if (b.length > part.hi) { if (!lenient) return null; warn = `longer than the HP-42S allows (${part.hi} characters)`; }
        s = b;
      } else v = /^\d+$/.test(c) ? +c : c;
      if (part.t !== 'str' && !inRange(part, v)) return null;
      vals.push(v);
      if (part.key) k = v; else if (part.t !== 'str') p = v;
    }
    let bytes;
    try { bytes = r.kind === 'x2' ? xstrChunks(r, s) : build(r, p, k, s); } catch (e) { if (lenient) return null; throw e; }
    if (r.kind === 'x2') warn = null; // any length is fine in chunks
    return { bytes, text: show(r, vals), warn };
  }
  function encLine(s) {
    s = s.trim();
    let name, rest;
    const tx = s.match(/^(├|⊢|\|-)?"(.*)"$/);
    if (tx) { name = tx[1] ? '"├' : '"'; rest = `"${tx[2]}"`; } // text literal
    else {
      if (isNum(s)) { // number: digits 10-19, . 1A, E 1B, - 1C, then 00
        const t = s.replace(/[Ee]/, 'ᴇ').replace(',', '.');
        return { bytes: [...Array.from(t, ch => ch === '.' ? 0x1a : ch === 'ᴇ' ? 0x1b : ch === '-' ? 0x1c : 0x10 + +ch), 0x00], text: t, num: true };
      }
      const xr = s.match(/^XROM\s+(\d+)\s*,\s*(\d+)$/i); // HP-41 XROM mm,ff
      if (xr) {
        const mm = +xr[1], ff = +xr[2]; if (mm > 31 || ff > 63) throw 'XROM out of range';
        return { bytes: [0xa0 | (mm >> 2), ((mm & 3) << 6) | ff], text: `XROM ${p2(mm, 2)},${p2(ff, 2)}` };
      }
      const hx = s.match(/^HEX\s+([0-9A-Fa-f\s]+)$/i); // raw bytes
      if (hx) { const b = hx[1].trim().split(/\s+/).map(x => parseInt(x, 16)); return { bytes: b, text: 'HEX ' + hexs(b) }; }
      const m = s.match(/^(\S+)\s*(.*)$/);
      name = m[1]; rest = m[2];
      const ar = rest.match(/^([-+×÷*/xX])\s+(\S.*)$/); // "STO + 01"
      if (ar && /^(STO|RCL)$/i.test(name)) { name += ar[1]; rest = ar[2]; }
      name = norm(name);
    }
    const rules = BYNAME.get(name);
    if (!rules) throw `Unknown instruction "${m1(s)}"`;
    for (const lenient of [false, true]) for (const r of rules) {
      const got = tryRule(r, rest.trim(), lenient);
      if (got) { if (r.name === 'END' || r.name === '.END.') { got.end = true; got.text = 'END'; } if (r.name === 'LBL' && r.kind === 's') got.glob = true; return got; }
    }
    if (rules[0].name === '' || rules[0].name === '├') throw 'Text too long or empty';
    throw `${SHOW[rules[0].name] || rules[0].name} takes: ` + [...new Set(rules.map(r => r.pat.slice(r.name.length).trim() || '(no argument)'))].join(' | ');
  }
  const m1 = s => s.split(/\s/)[0];

  // ---- comments ----
  // A " ends a string if followed by end of line or whitespace, or by a comment character
  // when no further " follows on the line (so "A"'B" stays one string, LBL "S";x is a comment).
  const isCmt = ch => ch === ';' || ch === '@' || ch === "'";
  function closesStr(raw, i) {
    const n = raw[i + 1];
    if (n === undefined || /\s/.test(n)) return true;
    return isCmt(n) && raw.indexOf('"', i + 1) < 0;
  }
  // where the comment starts in a raw listing line (raw.length if none), skipping quoted text
  function commentAt(raw) {
    let q = false;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (q) { if (ch === '"' && closesStr(raw, i)) q = false; continue; }
      if (ch === '"') { q = true; continue; }
      if (isCmt(ch)) return i;
    }
    return raw.length;
  }
  // ---- split a listing line into line-number / code / comment ----
  function splitLine(raw) {
    const cut = commentAt(raw);
    let code = raw.slice(0, cut).trim(); const comment = cut < raw.length ? raw.slice(cut) : null;
    const m = code.match(/^(\d+)(?:\s*[▸►▶▷◆◇>•]\s*|\s+)(\S.*)$/);
    if (m) code = m[2];
    code = code.replace(/^[▸►▶▷◆◇•]\s*/, '');
    return { code, comment };
  }

  // ---- encode full listing ----
  function encode(text) {
    const lines = text.replace(/\r/g, '').split('\n');
    const progs = []; let cur = null; const errors = [], warnings = [], items = [];
    const start = () => { cur = { lines: [], bytes: [] }; progs.push(cur); };
    lines.forEach((raw, i) => {
      const { code, comment } = splitLine(raw);
      if (!code) { items.push({ blank: true, comment, raw }); return; }
      if (/^\{.*Byte\s*Prgm\s*\}$/i.test(code)) { items.push({ header: true, comment }); return; }
      try {
        const r = encLine(code);
        if (r.warn) warnings.push({ line: i + 1, msg: r.warn, src: raw.trim() });
        if (!cur) start();
        cur.lines.push(r); cur.bytes.push(...r.bytes);
        items.push({ prog: cur, r, comment });
        if (r.end) cur = null;
      } catch (e) {
        errors.push({ line: i + 1, msg: String(e), src: raw.trim() }); items.push({ blank: true, comment: null, raw });
      }
    });
    if (cur && cur.lines.length) { const r = { bytes: [0xc0, 0x00, 0x0d], text: 'END', end: true, auto: true }; cur.lines.push(r); cur.bytes.push(...r.bytes); items.push({ prog: cur, r, comment: null }); }
    for (const p of progs) p.size = p.bytes.length - 3;
    const bytes = progs.flatMap(p => p.bytes);
    return { progs, bytes: Uint8Array.from(bytes), errors, warnings, items };
  }

  // reformat listing: renumber, fresh headers, keep comments
  function format(enc) {
    const out = []; let n = 0, last = null, pend = [];
    const pad = (s, c) => c ? (s.length < 22 ? s.padEnd(22) : s + '  ') + c : s;
    for (const it of enc.items) {
      if (it.header) continue;
      if (it.blank) { pend.push(it.comment || (it.raw && it.raw.trim()) || ''); continue; }
      if (it.prog !== last) {
        if (last) out.push('');
        out.push(`0000 { ${it.prog.size}-Byte Prgm }`); n = 0; last = it.prog;
        while (pend.length && pend[0] === '') pend.shift();
      }
      out.push(...pend); pend = [];
      out.push(pad(`${p2(++n, 4)} ${it.r.text}`, it.comment));
    }
    out.push(...pend);
    while (out.length && out[out.length - 1] === '') out.pop();
    return out.join('\n');
  }

  // ---- decode ----
  // Every rule becomes a byte matcher. Decoding tolerates the jump-distance bits that HP-41
  // programs keep in GTO/XEQ/LBL/END (low nibble of the first byte, the second byte, and the top
  // bit of the third byte of GTO/XEQ); encoding writes them as 0.
  function matcher(r) {
    if (r.name === '.END.') return null; // same bytes as END
    const loose = new Set();
    const t = r.tpl, lead = t.slice(0, 2).join(' '), jump = lead === 'D0 00' || lead === 'E0 00';
    if (lead === 'C0 00' || lead === 'D0 00' || lead === 'E0 00') loose.add(0).add(1);
    if (lead === 'Bl 00') loose.add(1);
    const consts = t.filter(isHex).length;
    const cmp = (i, tok, b) => {
      const c = parseInt(tok, 16);
      if (!loose.has(i)) return b === c;
      if (i === 1) return true;
      return c === 0xc0 ? b >= 0xc0 && b <= 0xcd : b >> 4 === c >> 4;
    };
    const isEnd = r.name === 'END';
    function chunk(bytes, i, tpl) { // one Fn instruction with its string; returns { len, s, k } or null
      const b0 = bytes[i]; if (b0 === undefined || b0 < 0xf1) return null;
      const end = i + 1 + (b0 & 15); if (end > bytes.length) return null;
      let j = i + 1, k = null;
      const kk = tpl.filter(x => x === 'kk').length;
      for (const tok of tpl.slice(tpl.indexOf('Fn') + 1)) {
        if (tok === 'kk') continue;
        if (j >= end) return null;
        if (tok === 'k0') k = bytes[j]; else if (bytes[j] !== parseInt(tok, 16)) return null;
        j++;
      }
      if (kk) { if (end - kk < j) return null; k = bytes[end - 1] + 1; }
      return { len: end - i, s: bytes.slice(j, end - kk), k };
    }
    const match = (bytes, i) => {
      if (isEnd) {
        const [a, , c] = [bytes[i], bytes[i + 1], bytes[i + 2]];
        return a >= 0xc0 && a <= 0xcd && c !== undefined && c < 0xf1 ? { len: 3, vals: [] } : null;
      }
      const vals = []; let j = i, p = null, k = null, s = null;
      if (r.kind === 's' || r.kind === 'ks' || r.kind === 'sk' || r.kind === 'x2') {
        const fn = t.indexOf('Fn');
        for (let x = 0; x < fn; x++, j++) if (bytes[j] === undefined || !cmp(x, t[x], bytes[j])) return null;
        let all = [], len = 0;
        if (r.kind === 'x2') { // one or more "more" chunks, then the last chunk
          let c;
          while ((c = chunk(bytes, j, r.more))) { all.push(...c.s); j += c.len; }
          if (!all.length) return null;
        }
        const c = chunk(bytes, j, t.slice(fn)); if (!c) return null;
        all.push(...c.s); len = j + c.len - i; k = c.k;
        if (r.name === '' && (all[0] === undefined || all[0] >= 0x7f)) return null; // a text literal starts below 7F
        s = all;
        for (const part of r.parts) {
          if (part.t === 'w') continue;
          if (part.t === 'lstr') { if (bytesToStr(s) !== part.v) return null; continue; }
          if (part.key) { if (k === null || !inRange(part, k)) return null; vals.push(k); }
          else if (part.t === 'str') { if (s.length < Math.min(part.lo, 1) && r.name !== '├') return null; vals.push(bytesToStr(s)); }
        }
        return { len, vals };
      }
      for (let x = 0; x < t.length; x++) {
        const tok = t[x], b = bytes[j];
        if (b === undefined) return null;
        if (isHex(tok)) { if (!cmp(x, tok, b)) return null; j++; continue; }
        if (tok === 'k0') { k = b; j++; continue; }
        if (tok === 'ss') { if (bytes[j + 1] === undefined) return null; p = (b << 8) | bytes[j + 1]; j += 2; x++; continue; }
        const v = GET[tok](jump && x === 2 ? b & 0x7f : b); if (v === null) return null;
        p = v; j++;
      }
      for (const part of r.parts) {
        if (part.t === 'w' || part.t === 'lstr') continue;
        if (part.t === 'fix') { vals.push(part.v); continue; }
        const v = part.key ? k : p;
        if (!inRange(part, v)) return null;
        vals.push(v);
      }
      return { len: j - i, vals };
    };
    // which first bytes can start this instruction
    const first = b => {
      const tok = t[0];
      if (isEnd) return b >= 0xc0 && b <= 0xcd;
      if (isHex(tok)) return cmp(0, tok, b);
      if (tok === 'Fn') return b >= 0xf1;
      return GET[tok] ? GET[tok](b) !== null : false;
    };
    return { r, consts, match, first };
  }
  const MATCHERS = RULES.map(matcher).filter(Boolean).sort((a, b) => b.consts - a.consts);
  const BYFIRST = Array.from({ length: 256 }, (_, b) => MATCHERS.filter(m => m.first(b)));

  // HP-41 instruction lengths, for bytes that match no rule
  const rawLen = (bytes, i) => {
    const b = bytes[i];
    if (b >= 0xf0) return 1 + (b & 15);
    if (b >= 0xd0) return 3;
    if (b >= 0xc0) return b >= 0xce ? 2 : 3;
    if (b >= 0x90) return 2;
    return 1;
  };
  function decode(bytes) {
    const progs = []; let cur = null, i = 0;
    const emit = (text, len, isEnd) => {
      len = Math.min(len, bytes.length - i);
      if (!cur) { cur = { lines: [], size: 0 }; progs.push(cur); }
      cur.lines.push({ text, hex: hexs(bytes.slice(i, i + len)) });
      if (!isEnd) cur.size += len; else cur = null;
      i += len;
    };
    outer: while (i < bytes.length) {
      const b = bytes[i];
      if (b === 0x00) { i++; if (cur) cur.size++; continue; } // null
      if (b >= 0x10 && b <= 0x1c) { // number
        let j = i, s = '';
        while (j < bytes.length && bytes[j] >= 0x10 && bytes[j] <= 0x1c) { const x = bytes[j++]; s += x === 0x1a ? '.' : x === 0x1b ? 'ᴇ' : x === 0x1c ? '-' : String(x - 0x10); }
        if (bytes[j] === 0x00) j++; // the terminator belongs to the number
        emit(s, j - i); continue;
      }
      for (const m of BYFIRST[b]) {
        const got = m.match(bytes, i);
        if (got) { emit(show(m.r, got.vals), got.len, m.r.name === 'END'); continue outer; }
      }
      if (b >= 0xa0 && b <= 0xa7 && i + 1 < bytes.length) { const n1 = bytes[i + 1]; emit(`XROM ${p2(((b & 7) << 2) | (n1 >> 6), 2)},${p2(n1 & 63, 2)}`, 2); continue; }
      emit('HEX ' + hexs(bytes.slice(i, i + rawLen(bytes, i))), rawLen(bytes, i));
    }
    return progs;
  }
  function listing(progs) {
    return progs.map(p => [`0000 { ${p.size}-Byte Prgm }`, ...p.lines.map((l, k) => `${p2(k + 1, 4)} ${l.text}`)].join('\n')).join('\n\n');
  }
  function hexListing(progs) {
    return progs.map(p => [`; { ${p.size}-Byte Prgm }`, ...p.lines.map((l, k) => `${p2(k + 1, 4)}: ${l.hex}`)].join('\n')).join('\n\n');
  }
  function parseHex(t) {
    const out = [];
    for (let line of t.replace(/\r/g, '').split('\n')) {
      line = line.replace(/;.*$/, '').replace(/^\s*\d+\s*:/, '');
      for (const tok of line.match(/[0-9A-Fa-f]{2}/g) || []) out.push(parseInt(tok, 16));
    }
    return Uint8Array.from(out);
  }
  // ---- display views (hide comments / line numbers); never used for encoding ----
  const NUMPFX = /^\d+(?:\s*[▸►▶▷◆◇>•]\s*|\s+)(?=\S)/;
  function tidy(out) {
    const res = [];
    for (const l of out) if (l !== '' || (res.length && res[res.length - 1] !== '')) res.push(l);
    while (res.length && res[res.length - 1] === '') res.pop();
    return res.join('\n');
  }
  function viewListing(text, hideC, hideN) {
    if (!hideC && !hideN) return text;
    const out = [];
    for (const raw of text.replace(/\r/g, '').split('\n')) {
      const cut = commentAt(raw);
      let code = raw.slice(0, cut).trim(); const comment = cut < raw.length ? raw.slice(cut).trimEnd() : '';
      if (!code) { if (comment && !hideC) out.push(comment); else if (!comment) out.push(''); continue; }
      if (hideN) code = code.replace(NUMPFX, '');
      if (hideC || !comment) out.push(code);
      else { const w = hideN ? 17 : 22; out.push((code.length < w ? code.padEnd(w) : code + '  ') + comment); }
    }
    return tidy(out);
  }
  function viewHex(text, hideC, hideN) {
    if (!hideC && !hideN) return text;
    const out = [];
    for (let l of text.replace(/\r/g, '').split('\n')) {
      if (hideC) { if (/^\s*;/.test(l)) continue; l = l.replace(/\s*;.*$/, ''); }
      if (hideN) l = l.replace(/^\s*\d+\s*:\s*/, '');
      out.push(l.trimEnd());
    }
    return tidy(out);
  }
  return { encode, decode, format, listing, hexListing, parseHex, hexs, encodeLine: encLine, viewListing, viewHex, source: DATA.source };
})();
if (typeof module !== 'undefined') module.exports = DM42;
