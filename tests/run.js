// node tests/run.js — runs every check and exits non-zero on failure.
const D = require('./codec.js'), fs = require('fs'), path = require('path');
const f = n => fs.readFileSync(path.join(__dirname, n), 'utf8');
let fails = 0; const check = (ok, msg) => { console.log((ok ? 'ok   ' : 'FAIL ') + msg); if (!ok) fails++; };

// 1. Own test programs (tests/programs) with hand-counted { n-Byte Prgm } headers, plus a stable round trip.
//    Byte-for-byte checks against published .raw files are in tests/online.js.
for (const file of fs.readdirSync(path.join(__dirname, 'programs')).sort()) {
  const src = f('programs/' + file), exp = +src.match(/\{\s*(\d+)-Byte Prgm\s*\}/)[1];
  const r = D.encode(src);
  check(!r.errors.length && !r.warnings.length && r.progs.length === 1 && r.progs[0].size === exp, `${file}: ${r.progs[0].size} bytes (hand count ${exp})`);
  const again = D.encode(D.listing(D.decode(r.bytes)));
  check(D.hexs(again.bytes) === D.hexs(r.bytes), `${file}: encode → decode → encode is stable`);
}

// 3. Single instructions.
const cases = [
  ['LBL "ABC"', 'C0 00 F4 00 41 42 43'], ['5', '15 00'], ['TONE 5', '9F 05'], ['DSE ST X', '97 73'],
  ['X=? 05', 'F3 A7 14 05'], ['X≤? ST Y', 'F3 A7 18 72'], ['LSTO "A"', 'F2 C7 41'], ['LCLV "AB"', 'F4 A7 71 41 42'],
  ['FUNC 21', 'F2 E0 15'], ['RTNERR IND "E"', 'F2 E4 45'], ['L4STK', 'A7 E3'], ['FIX 11', 'F1 E5'], ['SCI 10', 'F1 D6'],
  ["SIZE 100", "F3 F7 00 64"], ['XEQ a', 'E0 00 7B'], ['GTO A', 'D0 00 66'], ['LBL J', 'CF 6F'], ['XEQ IND ST X', 'AE F3'],
  ['GTO IND 05', 'AE 05'], ['KEY 3 XEQ IND "Q"', 'F3 CA 03 51'], ['ASSIGN "AB" TO 18', 'F4 C0 41 42 11'], ['STO 15', '3F'],
  ['STO 16', '91 10'], ['RCL IND ST L', '90 F4'], ['-1.5E-3', '1C 11 1A 15 1B 1C 13 00'], ['DROPN 3', 'F2 A1 03'],
  ['XROM 05,12', 'A1 4C'], ['├"X"', 'F2 7F 58'], ['INPUT 07', 'F2 D0 07'], ['CLV IND 03', 'F2 D8 83'],
  ['XSTR "HELLO"', 'F7 A7 41 48 45 4C 4C 4F'], ['x2', '51'], ['X⇔Y', '71'], ['STO + 01', '92 01'], ['X!=Y?', '79'], ['RDN', '75'],
];
for (const [src, hx] of cases) {
  let got; try { got = D.hexs(D.encodeLine(src).bytes); } catch (err) { got = 'ERR ' + err; }
  const back = got.startsWith('ERR') ? '' : D.listing(D.decode(Uint8Array.from(got.split(' ').map(x => parseInt(x, 16)))));
  check(got === hx && !back.includes('HEX '), `${src} → ${got}`);
}

// 4. Comments and errors.
const c = D.encode(`LBL "T" ' entry\n"it's" ' apostrophe inside a string\nFOO 1\nSTO 128\nEND`);
check(c.errors.length === 2 && c.progs[0].size === 10, 'comments ignored, bad lines reported');

const sc = D.encode(`LBL "S";entry\n"A;B" ; semicolon inside a string is text\nSTO 01 ; store\n; whole-line comment\n"it's; ok"' both\nEND`);
check(!sc.errors.length && D.hexs(sc.bytes) === 'C0 00 F2 00 53 F3 41 3B 42 31 F8 69 74 27 73 3B 20 6F 6B C0 00 0D', '; comments, ; and \' inside strings kept as text');
check(D.format(sc).includes('0003 STO 01           ; store') && D.format(sc).includes('; whole-line comment'), '; comments preserved when renumbering');

// 5. EDLEN listing: ▶ label markers, ; comments, [LF] in strings, Free42 extensions.
const ed = D.encode(f('edlen.txt'));
check(!ed.errors.length && ed.progs.length === 1 && ed.progs[0].lines.length === 257, `EDLEN: 257 lines, no errors (${ed.errors.length} errors)`);
check(D.hexs(D.encodeLine('├"°C[LF]RH="').bytes) === 'F7 7F 13 43 0A 52 48 3D', '[LF] encodes as one 0A byte');
check(D.hexs(D.encode(D.listing(D.decode(ed.bytes))).bytes) === D.hexs(ed.bytes), 'EDLEN encode → decode → encode is stable');
check(D.hexs(D.encodeLine('LBL "A▶"').bytes) === 'C0 00 F3 00 41 06', '▶ inside a string is still a character');

// 6. Hide comments / line numbers (display only).
const lst = `0000 { 10-Byte Prgm }\n; header comment\n0001 LBL "T"           ' entry\n0002 "A;B"            ; text keeps its ;\n0003 12\n0004 END`;
check(D.viewListing(lst, true, false) === `0000 { 10-Byte Prgm }\n0001 LBL "T"\n0002 "A;B"\n0003 12\n0004 END`, 'listing: hide comments');
check(D.viewListing(lst, false, true) === `{ 10-Byte Prgm }\n; header comment\nLBL "T"          ' entry\n"A;B"            ; text keeps its ;\n12\nEND`, 'listing: hide line numbers');
check(D.viewListing(lst, true, true) === `{ 10-Byte Prgm }\nLBL "T"\n"A;B"\n12\nEND`, 'listing: hide both');
check(D.viewListing(lst, false, false) === lst, 'listing: nothing hidden is unchanged');
check(D.hexs(D.encode(D.viewListing(lst, true, true)).bytes) === D.hexs(D.encode(lst).bytes), 'a cleaned listing encodes to the same bytes');
const hx = D.hexListing(D.decode(D.encode(lst).bytes));
check(D.viewHex(hx, true, true) === 'C0 00 F2 00 54\nF3 41 3B 42\n11 12 00\nC0 00 0D', 'hex: hide both');
check(D.viewHex(hx, true, false).startsWith('0001: C0 00') && D.viewHex(hx, false, true).startsWith('; {'), 'hex: hide one at a time');
check(D.hexs(D.parseHex(D.viewHex(hx, true, true))) === D.hexs(D.encode(lst).bytes), 'cleaned hex still decodes');

// 7. Findings from the Free42 program library (thomasokken.com/free42/42progs), used as test data.
const lib = [
  ['INPUT IND 99', 'F2 EE E3'], ['INPUT IND ST L', 'F2 EE F4'], ['INPUT IND "Z"', 'F2 CD 5A'],
  ['KEY 15 GTO 99', 'F3 E3 0F 63'], ['KEY 10 XEQ "Z"', 'F3 C2 0A 5A'], ['ASSIGN "Z" TO 18', 'F3 C0 5A 11'], ['ASSIGN "Z" TO 01', 'F3 C0 5A 00'],
  ['ᴇ', '1B 00'], ['-ᴇ', '1C 1B 00'], ['14,1041', '11 14 1A 11 10 14 11 00'],
  ['RTNERR 4', 'F2 A0 04'], ['SIZE 26', 'F3 F7 00 1A'], ['"kg/cm^2"', 'F7 6B 67 2F 63 6D 5E 32'], ['"↑"', 'F1 5E'],
];
for (const [src, hx] of lib) {
  let got; try { got = D.hexs(D.encodeLine(src).bytes); } catch (err) { got = 'ERR ' + err; }
  const back = got.startsWith('ERR') ? '' : D.listing(D.decode(Uint8Array.from(got.split(' ').map(x => parseInt(x, 16))))).split('\n')[1].slice(5);
  check(got === hx && D.hexs(D.encodeLine(back).bytes) === hx, `${src} → ${got} (decodes as ${back})`);
}
const odd = D.encode(`"   [YYY"'-3YY'"\nLBL "S";entry\n"ABC" ' say "hi"\nSTO 01 @ at-sign comment`);
check(!odd.errors.length && odd.progs[0].lines.map(l => l.text).join('|') === `"   [YYY"'-3YY'"|LBL "S"|"ABC"|STO 01|END`, 'quotes and comment markers inside/after strings, @ comments');

// 8. Every rule in the instruction data (src/hp42s-data.js): an example of each form encodes,
//    decodes to the same text and re-encodes to the same bytes.
const DATA = require('../src/hp42s-data.js');
const example = pat => pat.replace(/(\d+)-(\d+|e)/g, (_, lo, hi) => hi === 'e' ? 'C' : lo.length === 1 ? String(Math.min(+hi, +lo + 3)) : String(Math.min(+hi, +lo + 3)).padStart(2, '0'))
  .replace('L,T,X,Y,Z', 'Y').replace(/<(?:name|text)\[(\d+)-(\d+)\]>/, (_, lo, hi) => 'ABCDEFGHIJKLMNOPQRSTUV'.slice(0, Math.max(+lo, Math.min(+hi, 3))) || '')
  .replace(/^⊢/, '├');
let bad = [];
for (const [pat] of DATA.rules) {
  const ex = example(pat);
  try {
    const e = D.encodeLine(ex), back = D.decode(Uint8Array.from(e.bytes))[0].lines[0].text, again = D.encodeLine(back);
    if (D.hexs(again.bytes) !== D.hexs(e.bytes)) bad.push(`${ex} → ${D.hexs(e.bytes)} → ${back}`);
  } catch (err) { bad.push(`${ex}: ${err}`); }
}
check(!bad.length, `all ${DATA.rules.length} instruction forms round-trip` + (bad.length ? ':\n  ' + bad.join('\n  ') : ''));

// 9. The built-in example must encode cleanly.
const sample = fs.readFileSync(path.join(__dirname, '..', 'DM42EncoderDecoder.html'), 'utf8').match(/const SAMPLE = `([\s\S]*?)`;/)[1];
const smp = D.encode(sample);
check(!smp.errors.length && smp.progs[0].size === 78, 'example QUAD encodes, 78 bytes');

// 10. Messages for forms the data does not have, and over-long names.
const bad1 = D.encode('LBL "W"\nSTO 122\nTRY\nEND');
check(bad1.errors.length === 2 && /STO takes:/.test(bad1.errors[0].msg) && /Unknown instruction "TRY"/.test(bad1.errors[1].msg), 'unsupported forms are explained');
const long = D.encode('LBL "LONGNAME1"\nEND');
check(!long.errors.length && long.warnings.length === 1 && D.hexs(long.bytes).startsWith('C0 00 FA 00'), 'labels longer than 7 characters encode with a warning');
check(!D.encode('LBL "W"\nLSTO "A"\nX=? 05\nFUNC 11\nEND').warnings.length, 'no warning for Free42 extensions (LSTO, X=?, FUNC)');
const xs = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
check(D.listing(D.decode(D.encodeLine(`XSTR "${xs}"`).bytes)).includes(`XSTR "${xs}"`), 'XSTR longer than 22 characters (three chunks)');

console.log(fails ? `\n${fails} FAILED` : '\nAll tests passed');
process.exit(fails ? 1 : 0);
