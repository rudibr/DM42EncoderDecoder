// node tests/online.js — byte-for-byte test against Thomas Okken's published program library
// (https://thomasokken.com/free42/42progs/). The files are downloaded into tests/.cache/ when the test
// runs; they are not part of this repository. Every .raw / .txt pair is checked in both directions:
//   1. encoding the published .txt gives the published .raw (exactly, or the same program when the .raw
//      still has HP-41 label-chain bytes, or the same programs in another order)
//   2. decoding the .raw and encoding the result again gives the same bytes
//   3. the { n-Byte Prgm } headers in the .txt match the calculated sizes
// Programs that use instructions missing from the instruction data (Plus42, the newest Free42
// instructions) are reported as "unsupported" when they still round-trip. Exits 1 if any pair fails.
// SPDX-License-Identifier: GPL-2.0-only
const D = require('../src/codec.js'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const BASE = 'https://thomasokken.com/free42/42progs/';
const CACHE = path.join(__dirname, '.cache', '42progs');

const sleep = ms => new Promise(r => setTimeout(r, ms));
const isHtml = b => /^\s*<!DOCTYPE|^\s*<html/i.test(Buffer.from(b.slice(0, 200)).toString('latin1'));
async function get(url, tries = 4) { // the site sometimes answers fast clients with a "One moment, please" page
  for (let i = 0; i < tries; i++) {
    const res = await fetch(url);
    const buf = new Uint8Array(await res.arrayBuffer());
    if (res.ok && (url.endsWith('/') || !isHtml(buf))) return buf;
    await sleep(2000 * (i + 1));
  }
  throw new Error('could not download ' + url);
}
async function cached(name) {
  const file = path.join(CACHE, name);
  if (fs.existsSync(file)) return new Uint8Array(fs.readFileSync(file));
  const buf = await get(BASE + name.split('/').map(encodeURIComponent).join('/'));
  fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, buf); await sleep(400);
  return buf;
}
// minimal .zip reader (stored and deflated entries)
function unzip(buf) {
  const v = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), out = {};
  let e = buf.length - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw new Error('not a zip file');
  let p = v.getUint32(e + 16, true);
  for (let n = v.getUint16(e + 10, true); n > 0; n--) {
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nlen = v.getUint16(p + 28, true);
    const name = Buffer.from(buf.slice(p + 46, p + 46 + nlen)).toString('utf8'), off = v.getUint32(p + 42, true);
    p += 46 + nlen + v.getUint16(p + 30, true) + v.getUint16(p + 32, true);
    if (name.endsWith('/')) continue;
    const data = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true);
    const raw = buf.slice(data, data + csize);
    out[name] = method === 0 ? raw : new Uint8Array(zlib.inflateRawSync(raw));
  }
  return out;
}

(async () => {
  const index = Buffer.from(await get(BASE)).toString('latin1');
  const links = [...new Set([...index.matchAll(/href="([^"]+\.(?:raw|txt|zip))"/gi)].map(m => m[1]))].filter(l => !/^(https?:|mailto:)/.test(l));
  const files = {}; // name → bytes, zip contents flattened (nested zips too)
  const add = (name, buf) => {
    if (/\.zip$/i.test(name)) for (const [n, b] of Object.entries(unzip(buf))) add(name.replace(/\.zip$/i, '') + '/' + n, b);
    else files[name] = buf;
  };
  process.stdout.write(`Downloading ${links.length} files (cached in tests/.cache)… `);
  for (const l of links) add(decodeURIComponent(l), await cached(decodeURIComponent(l)));
  console.log('done.\n');

  const raws = Object.keys(files).filter(n => /\.raw$/i.test(n)).sort();
  const base = n => n.replace(/^.*\//, '').replace(/\.\w+$/, '').toLowerCase();
  const dir = n => n.replace(/\/[^/]*$/, '').replace(/\/(raw|txt)$/, '');
  const findTxt = r => {
    const c = Object.keys(files).filter(n => /\.txt$/i.test(n) && base(n) === base(r));
    return c.find(n => dir(n) === dir(r)) || c[0];
  };
  const hx = D.hexs, progSet = b => D.encode(D.listing(D.decode(b))).progs.map(p => hx(p.bytes.slice(4))).sort().join('|');
  let failed = 0; const rows = [];
  for (const r of raws) {
    const raw = files[r], t = findTxt(r);
    const dec = D.decode(raw);
    const reenc = D.encode(D.listing(dec));
    const roundTrip = hx(reenc.bytes) === hx(raw);
    let result, note = '';
    if (!t) { result = roundTrip || hx(reenc.bytes) === hx(D.encode(D.listing(D.decode(reenc.bytes))).bytes) ? 'ok' : 'FAIL'; note = 'no .txt'; }
    else {
      const text = Buffer.from(files[t]).toString('utf8').replace(/^﻿/, '');
      const e = D.encode(text);
      const missing = [...new Set(e.errors.filter(x => /^Unknown instruction|takes:/.test(x.msg)).map(x => x.msg.replace(/^Unknown instruction /, '').replace(/ takes:.*/, '')))];
      const headers = [...text.matchAll(/\{\s*(\d+)-Byte Prgm\s*\}/g)].map(m => +m[1]);
      const sizesOk = !headers.length || headers.join() === e.progs.map(p => p.size).join();
      if (hx(e.bytes) === hx(raw)) result = 'exact';
      else if (hx(e.bytes) === hx(reenc.bytes)) result = 'equivalent', note = 'label-chain bytes in .raw';
      else if (progSet(e.bytes) === progSet(raw)) result = 'equivalent', note = 'same programs, other order';
      else if (missing.length && roundTrip) result = 'unsupported', note = 'not in the data: ' + missing.slice(0, 6).join(' ') + (missing.length > 6 ? ' …' : '');
      else result = 'FAIL';
      if (!sizesOk && result !== 'unsupported') { result = 'FAIL'; note += ' header sizes differ'; }
      if (e.errors.length && result !== 'unsupported') note += ` (${e.errors.length} non-instruction line${e.errors.length > 1 ? 's' : ''} skipped)`;
    }
    if (result === 'FAIL') failed++;
    rows.push([r, raw.length, result, roundTrip ? 'yes' : 'chain bytes', note]);
  }
  const w = Math.max(...rows.map(x => x[0].length));
  console.log('file'.padEnd(w), '  bytes  encode       round trip   note');
  for (const [r, n, res, rt, note] of rows) console.log(r.padEnd(w), String(n).padStart(7), ' ', res.padEnd(11), ' ', rt.padEnd(11), ' ', note);
  const count = k => rows.filter(x => x[2] === k).length;
  console.log(`\n${rows.length} files: ${count('exact')} exact, ${count('equivalent')} equivalent, ${count('unsupported')} unsupported, ${failed} failed.`);
  process.exit(failed ? 1 : 0);
})().catch(err => { console.error(err.message); process.exit(2); });
