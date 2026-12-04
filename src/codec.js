// DM42EncoderDecoder — codec (encoder/decoder for HP-42S / Free42 / DM42 / Plus42 program files)
// Copyright (C) 2026 Rudi Bjørn Rasmussen
// The instruction table and encoding rules are adapted from Free42 (core_tables.cc, export_hp42s),
// Copyright (C) 2004-2026 Thomas Okken, GPL-2.0. See NOTICE.
// SPDX-License-Identifier: GPL-2.0-only
const DM42 = (() => {
  // name scode code1 code2 argtype   (hex). argtypes: N none, V var, NM named, RV rvar, M mat, P prgm, N9 N11 N99, F func
  const T = `CLX 00 00 77 N|ENTER 00 00 83 N|X<>Y 00 00 71 N|R↓ 00 00 75 N|+/- 00 00 54 N|÷ 00 00 43 N|× 00 00 42 N|- 00 00 41 N|+ 00 00 40 N
LASTX 00 00 76 N|SIN 00 00 59 N|COS 00 00 5a N|TAN 00 00 5b N|ASIN 00 00 5c N|ACOS 00 00 5d N|ATAN 00 00 5e N|LOG 00 00 56 N|10↑X 00 00 57 N
LN 00 00 50 N|E↑X 00 00 55 N|SQRT 00 00 52 N|X↑2 00 00 51 N|1/X 00 00 60 N|Y↑X 00 00 53 N|% 00 00 4c N|PI 00 00 72 N|COMPLEX 00 a0 72 N
STO 81 00 91 V|STO÷ 85 00 95 V|STO× 84 00 94 V|STO- 83 00 93 V|STO+ 82 00 92 V|RCL 91 00 90 V|RCL÷ 95 f2 d4 V|RCL× 94 f2 d3 V|RCL- 93 f2 d2 V|RCL+ 92 f2 d1 V
FIX d4 00 9c N11|SCI d5 00 9d N11|ENG d6 00 9e N11|ALL 00 a2 5d N|ASTO b2 00 9a V|ARCL b3 00 9b V|CLA 00 00 87 N|DEG 00 00 80 N|RAD 00 00 81 N|GRAD 00 00 82 N
RECT 00 a2 5a N|POLAR 00 a2 59 N|CPXRES 00 a2 6a N|REALRES 00 a2 6b N|KEYASN 00 a2 63 N|LCLBL 00 a2 64 N|RDX. 00 a2 5b N|RDX, 00 a2 5c N|CLΣ 00 00 70 N
CLP f0 00 00 P|CLV b0 f2 d8 NM|CLST 00 00 73 N|CLRG 00 00 8a N|CLKEYS 00 a2 62 N|CLLCD 00 a7 63 N|CLMENU 00 a2 6d N|→DEG 00 00 6b N|→RAD 00 00 6a N
→HR 00 00 6d N|→HMS 00 00 6c N|→REC 00 00 4e N|→POL 00 00 4f N|IP 00 00 68 N|FP 00 00 69 N|RND 00 00 6e N|ABS 00 00 61 N|SIGN 00 00 7a N|MOD 00 00 4b N
SF a0 00 a8 N99|CF a1 00 a9 N99|FS? a4 00 ac N99|FC? a5 00 ad N99|FS?C a2 00 aa N99|FC?C a3 00 ab N99|COMB 00 a0 6f N|PERM 00 a0 70 N|N! 00 00 62 N
GAMMA 00 a0 74 N|RAN 00 a0 71 N|SEED 00 a0 73 N|RTN 00 00 85 N|INPUT c5 f2 d0 V|VIEW 80 00 98 V|AVIEW 00 00 7e N|PROMPT 00 00 8e N|PSE 00 00 89 N
ISG 96 00 96 V|DSE 97 00 97 V|AIP 00 a6 31 N|XTOA 00 a6 6f N|AGRAPH 00 a7 64 N|PIXEL 00 a7 65 N|BEEP 00 00 86 N|TONE d7 00 9f N9|MVAR 90 00 00 RV
VARMENU c1 f2 f8 P|GETKEY 00 a2 6e N|MENU 00 a2 5e N|X=0? 00 00 67 N|X≠0? 00 00 63 N|X<0? 00 00 66 N|X>0? 00 00 64 N|X≤0? 00 00 7b N|X≥0? 00 a2 5f N
X=Y? 00 00 78 N|X≠Y? 00 00 79 N|X<Y? 00 00 44 N|X>Y? 00 00 45 N|X≤Y? 00 00 46 N|X≥Y? 00 a2 60 N|PRΣ 00 a7 52 N|PRV b1 f2 d9 NM|PRSTK 00 a7 53 N
PRA 00 a7 48 N|PRX 00 a7 54 N|PRUSR 00 a7 61 N|ADV 00 00 8f N|PRLCD 00 a7 62 N|DELAY 00 a7 60 N|PRON 00 a7 5e N|PROFF 00 a7 5f N|MAN 00 a7 5b N
NORM 00 a7 5c N|TRACE 00 a7 5d N|Σ+ 00 00 47 N|Σ- 00 00 48 N|STOP 00 00 84 N|NEWMAT 00 a6 da N|R↑ 00 00 74 N|REAL? 00 a2 65 N|CPX? 00 a2 67 N
STR? 00 a2 68 N|MAT? 00 a2 66 N|DIM? 00 a6 e7 N|ON 00 a2 70 N|OFF 00 00 8d N|ΣREG d3 00 99 N99|ΣREG? 00 a6 78 N|CLD 00 00 7f N|ACOSH 00 a0 66 N
ALENG 00 a6 41 N|ALLΣ 00 a0 ae N|AND 00 a5 88 N|AOFF 00 00 8b N|AON 00 00 8c N|AROT 00 a6 46 N|ASHF 00 00 88 N|ASINH 00 a0 64 N|ATANH 00 a0 65 N
ATOX 00 a6 47 N|BASE+ 00 a0 e6 N|BASE- 00 a0 e7 N|BASE× 00 a0 e8 N|BASE÷ 00 a0 e9 N|BASE+/- 00 a0 ea N|BEST 00 a0 9f N|BINM 00 a0 e5 N|BIT? 00 a5 8c N
CORR 00 a0 a7 N|COSH 00 a0 62 N|CROSS 00 a6 ca N|CUSTOM 00 a2 6f N|DECM 00 a0 e3 N|DELR 00 a0 ab N|DET 00 a6 cc N|DIM c4 f2 ec M|DOT 00 a6 cb N
EDIT 00 a6 e1 N|EDITN c6 f2 ef M|EXITALL 00 a2 6c N|EXPF 00 a0 a0 N|E↑X-1 00 00 58 N|FCSTX 00 a0 a8 N|FCSTY 00 a0 a9 N|FNRM 00 a6 cf N|GETM 00 a6 e8 N
GROW 00 a6 e3 N|HEXM 00 a0 e2 N|HMS+ 00 00 49 N|HMS- 00 00 4a N|I+ 00 a6 d2 N|I- 00 a6 d3 N|INDEX 87 f2 da M|INSR 00 a0 aa N|INTEG b6 f2 ea RV
INVRT 00 a6 ce N|J+ 00 a6 d4 N|J- 00 a6 d5 N|LINF 00 a0 a1 N|LINΣ 00 a0 ad N|LN1+X 00 00 65 N|LOGF 00 a0 a2 N|MEAN 00 00 7c N|NOT 00 a5 87 N
OCTM 00 a0 e4 N|OLD 00 a6 db N|OR 00 a5 89 N|PGMSLV b5 f2 e9 P|PGMINT b4 f2 e8 P|POSA 00 a6 5c N|PUTM 00 a6 e9 N|PWRF 00 a0 a3 N|RCLEL 00 a6 d7 N
RCLIJ 00 a6 d9 N|RNRM 00 a6 ed N|ROTXY 00 a5 8b N|RSUM 00 a6 d0 N|R<>R 00 a6 d1 N|SDEV 00 00 7d N|SINH 00 a0 61 N|SLOPE 00 a0 a4 N|SOLVE b7 f2 eb RV
STOEL 00 a6 d6 N|STOIJ 00 a6 d8 N|SUM 00 a0 a5 N|TANH 00 a0 63 N|TRANS 00 a6 c9 N|UVEC 00 a6 cd N|WMEAN 00 a0 ac N|WRAP 00 a6 e2 N|X<> 86 00 ce V
XOR 00 a5 8a N|YINT 00 a0 a6 N|→DEC 00 00 5f N|→OCT 00 00 6f N|← 00 a6 dc N|↑ 00 a6 de N|↓ 00 a6 df N|→ 00 a6 dd N|%CH 00 00 4d N
[MAX] 00 a6 eb N|[MIN] 00 a6 ea N|[FIND] 00 a6 ec N|ACCEL 00 a7 cf N|LOCAT 00 a7 d0 N|HEADING 00 a7 d1 N|ADATE 00 a6 81 N|ATIME 00 a6 84 N
ATIME24 00 a6 85 N|CLK12 00 a6 86 N|CLK24 00 a6 87 N|DATE 00 a6 8c N|DATE+ 00 a6 8d N|DDAYS 00 a6 8e N|DMY 00 a6 8f N|DOW 00 a6 90 N|MDY 00 a6 91 N
TIME 00 a6 9c N|FPTEST 00 a7 d2 N|LSTO c7 f2 ed NM|YMD 00 a7 d5 N|GETKEY1 00 a7 d9 N|GETKEYA 00 a6 ee N|LASTO f5 f2 c8 NM|LCLV 71 f2 64 NM
TRY 00 a7 78 N|TRYX 00 a7 79 N|CATCH? 00 a7 7a N|PRTRACE 00 a7 7b N|SL 00 a7 dc N|SR 00 a7 dd N|ASR 00 a7 2c N|SLN 00 a7 73 N|SRN 00 a7 74 N
ASRN 00 a7 75 N|LJ 00 a7 2b N|RJ 00 a7 72 N|RL 00 a7 e0 N|RR 00 a7 fa N|RLC 00 a7 fb N|RRC 00 a7 2a N|RLN 00 a7 2d N|RRN 00 a7 2e N|RLCN 00 a7 2f N
RRCN 00 a7 30 N|SB 00 a7 31 N|CB 00 a7 32 N|B? 00 a7 33 N|#B 00 a7 34 N|MASKL 00 a7 35 N|MASKR 00 a7 36 N|SC 00 a7 37 N|CC 00 a7 38 N|C? 00 a7 39 N
N→BS 00 a7 3f N|N→BD 00 a7 67 N|N→BQ 00 a7 68 N|N→DS 00 a7 69 N|N→DD 00 a7 6a N|N→DQ 00 a7 6b N|N→PS 00 a6 a6 N|N→PD 00 a6 a7 N|N→PQ 00 a6 a8 N
BS→N 00 a7 6c N|BD→N 00 a7 6d N|BQ→N 00 a7 6e N|DS→N 00 a7 6f N|DD→N 00 a7 70 N|DQ→N 00 a7 71 N|PS→N 00 a6 a9 N|PD→N 00 a6 aa N|PQ→N 00 a6 ab N
WSIZE 00 a7 d3 N|WSIZE? 00 a7 d4 N|BSIGNED 00 a7 d6 N|BWRAP 00 a7 d7 N|BRESET 00 a7 d8 N|DECINT 00 a7 3a N|BINSEP 00 a7 3b N|OCTSEP 00 a7 3c N
DECSEP 00 a7 3d N|HEXSEP 00 a7 3e N|ANUM 00 a6 42 N|X<>F 00 a6 6e N|RCLFLAG 00 a6 60 N|STOFLAG 00 a6 6d N|FUNC 00 f2 e0 F|ERRMSG 00 a7 f6 N
ERRNO 00 a7 f7 N|RTNYES 00 a7 de N|RTNNO 00 a7 df N|RTNERR dc f2 a0 N99|STRACE 00 a7 e1 N|4STK 00 a7 e2 N|L4STK 00 a7 e3 N|NSTK 00 a7 e4 N
LNSTK 00 a7 e5 N|DEPTH 00 a7 e6 N|DROP 00 a2 71 N|DROPN f1 f2 a1 N9|DUP 00 a7 e7 N|DUPN f2 f2 a2 N9|PICK f3 f2 a3 N9|UNPICK f4 f2 a4 N9
R↓N f6 f2 a5 N9|R↑N f7 f2 a6 N9|NOP 00 00 f0 N|FMA 00 a7 da N|PGMMENU 00 a7 e8 N|PGMVAR 40 f2 30 P|VARMNU1 42 f2 31 P|MENU1 00 a7 77 N
PARAMS 00 a7 7c N|RCOMPLX 00 a7 f8 N|PCOMPLX 00 a7 f9 N|RE 00 a7 7e N|IM 00 a7 7f N|CONJ 00 a6 a4 N|ARG 00 a6 a5 N|SKIP 00 a2 74 N
CPXMAT? 00 a2 75 N|TYPE? 00 a2 76 N|A...F 00 a7 1b N|PRREG 00 a7 50 N|CSLD? 00 a7 db N|C.LN1+X 00 a6 fe N|C.E↑X-1 00 a6 ff N
GETMI 72 f2 65 V|PUTMI 73 f2 66 V|GETLI 74 f2 67 V|PUTLI 75 f2 68 V|IDENT 00 a7 f5 N|XASTO 01 f2 11 V|LXASTO 02 f2 12 NM|XVIEW 00 a7 19 N
APPEND 00 a7 e9 N|EXTEND 00 a7 ea N|SUBSTR 00 a7 eb N|LENGTH 00 a7 ec N|HEAD 03 f2 13 V|REV 00 a7 ed N|SORT 00 a7 7d N|POS 00 a7 ee N|S→N 00 a7 ef N
N→S 00 a7 f0 N|NN→S 00 a7 1d N|IP→S 00 a7 76 N|C→N 00 a7 f1 N|N→C 00 a7 f2 N|LIST? 00 a7 f3 N|NEWLIST 00 a7 f4 N|→LIST 00 a6 fc N|LIST→ 00 a6 fd N
X=? 04 f2 14 V|X≠? 05 f2 15 V|X<? 06 f2 16 V|X>? 07 f2 17 V|X≤? 20 f2 18 V|X≥? 21 f2 19 V|0=? 22 f2 1a V|0≠? 23 f2 1b V|0<? 24 f2 1c V|0>? 25 f2 1d V
0≤? 26 f2 1e V|0≥? 27 f2 1f V|ΣN 00 a7 ba N|ΣX 00 a7 bb N|ΣX2 00 a7 bc N|ΣY 00 a7 bd N|ΣY2 00 a7 be N|ΣXY 00 a7 bf N|ΣLNX 00 a7 c1 N|ΣLNX2 00 a7 c2 N
ΣLNY 00 a7 c3 N|ΣLNY2 00 a7 c4 N|ΣLNXLNY 00 a7 c5 N|ΣXLNY 00 a7 c6 N|ΣYLNX 00 a7 c7 N|WIDTH 00 a2 72 N|HEIGHT 00 a2 73 N`;

  // Plus42 additions (equations, directories, units, TVM, plotting). Byte codes taken from
  // Free42's stress.txt / stress.raw pair. The DM42 does not run these; they are here so
  // Plus42 programs round-trip.
  const T42P = `CHDIR 53 f2 10 NM|COMP 00 a7 a6 N|CONVERT 00 a6 f1 N|CRDIR 51 f2 3e NM|DDAYSC 00 a7 b5 N|DIRECT 00 a2 7e N|EQNINT 45 f2 38 V|EQNMENU 47 f2 3a V|EQNPLOT 56 f2 61 V
EQNSLV 44 f2 37 V|EQNVAR 46 f2 39 V|EQN? 00 a7 ff N|EVAL 00 a7 fe N|EVALN 43 f2 36 V|FSTACK 00 a7 b8 N|FSTART 00 a7 1c N|FV 00 a2 7b N|GETDS 00 a2 7c N
GETEQN 00 a7 b6 N|GETITEM 00 a7 a8 N|GRCL 35 00 00 NM|GSTO 34 00 00 NM|HOME 00 a6 fa N|IF? 00 a7 b3 N|I%YR 00 a2 78 N|LIFE 00 a7 24 N|LINE 00 a7 23 N
N 00 a2 77 N|NUMERIC 00 a2 7f N|PARSE 00 a7 fc N|PATH 00 a6 fb N|PGDIR 52 f2 3f NM|PGMPLOT 55 f2 60 NM|PLOT 00 a7 1a N|PMT 00 a2 7a N|PRALL 00 a6 ef N
PUTITEM 00 a7 b9 N|PV 00 a2 79 N|RENAME 54 f2 08 NM|SCAN 00 a7 22 N|SETDS 00 a2 7d N|SPFV 00 a7 c9 N|SPPV 00 a7 c8 N|STD 00 a7 a5 N|SVAR 00 a7 a7 N
TRUNC 00 a7 b4 N|UBASE 00 a6 f2 N|UFACT 00 a6 f4 N|UNIT? 00 a6 f8 N|UNIT→ 00 a6 f6 N|UNPARSE 00 a7 fd N|UPDIR 00 a6 f9 N|USFV 00 a7 cb N|USPV 00 a7 ca N
UVAL 00 a6 f3 N|XAXIS 57 f2 62 NM|XMAX 00 a7 1f N|XMIN 00 a7 1e N|YAXIS 70 f2 63 NM|YMAX 00 a7 21 N|YMIN 00 a7 20 N|RAISE 34 f2 3d N99`;
  const T42Q = ['→PAR 00 a7 b7 N', '→UNIT 00 a6 f5 N', '$N 00 a7 cc N', '$I%YR 00 a7 cd N', '$PV 00 a7 ce N', '$PMT 00 a7 c0 N',
    '$FV 00 a6 f0 N', '&& 00 a7 af N', '|| 00 a7 b0 N', '^^ 00 a7 b1 N', '! 00 a7 b2 N', '= 00 a7 a9 N', '≠ 00 a7 aa N',
    '< 00 a7 ab N', '> 00 a7 ac N', '≤ 00 a7 ad N', '≥ 00 a7 ae N'];
  const CMDS = {}, BYNAME = {}, ONE = {}, POST = {}, XROM = {}, F2 = {}, SC = {};
  // Plus42-only instructions: they encode in either mode, but a DM42 cannot run them (warning in DM42 mode)
  const PLUS42_ONLY = new Set([...T42P.split(/[|\n]/), ...T42Q].map(e => e.trim().split(' ')[0]).concat('GTOL', 'XEQL'));
  for (const e of [...(T + '\n' + T42P).split(/[|\n]/), ...T42Q]) {
    const [name, sc, c1, c2, at] = e.trim().split(' ');
    const c = { name, sc: parseInt(sc, 16), c1: parseInt(c1, 16), c2: parseInt(c2, 16), at };
    CMDS[name] = c;
    if (c.c1 === 0 && c.c2) (at === 'N' ? ONE : POST)[c.c2] = c;
    else if (c.c1 >= 0xa0 && c.c1 <= 0xa7) XROM[(c.c1 << 8) | c.c2] = c;
    else if (c.c1 === 0xf2) F2[c.c2] = c;
    if (c.sc) {
      const numOnly = at.startsWith('N9') || at === 'N11' || at === 'N99';
      if (!numOnly) SC[c.sc] = { c, ind: false };
      SC[c.sc + 8] = { c, ind: true };
    }
  }
  // special commands
  for (const n of ['LBL', 'GTO', 'XEQ', 'END', 'SIZE', 'KEYX', 'KEYG', 'ASSIGN', 'XSTR', 'XROM', 'GTOL', 'XEQL']) CMDS[n] = { name: n, special: true };
  F2[0xee] = CMDS.INPUT; // INPUT IND nn is F2 EE nn
  SC[0xae] = { c: { name: 'GTO' }, ind: true }; SC[0xaf] = { c: { name: 'XEQ' }, ind: true };

  // ---- HP-42S character set <-> Unicode ----
  // Plus42 mode: ↑ in strings is byte 1E (not 5E), '…' / `…` are equation literals, 12_km is a unit
  // literal, and only ; and @ start comments. P42 is set by encode/decode/encodeLine/viewListing.
  let P42 = false, SAW42 = false;
  const LOW = '÷×√∫░Σ▶π¿≤␊≥≠↵↓→←µ£°ÅÑÄ∡ᴇÆ…␛ÖÜ▒•';
  const toUni = b => b === 0x1e && P42 ? '↑' : b === 10 ? '[LF]' : b === 27 ? '[ESC]' : b < 32 ? LOW[b] : b === 127 ? '├' : b < 127 ? String.fromCharCode(b) : '\\x' + b.toString(16).toUpperCase().padStart(2, '0');
  // A string with byte 1E (Plus42's ↑) suggests Plus42 text, but only if the rest is plain text: DM42 graphics
  // strings (bitmaps for AGRAPH) are full of 1E and other control bytes, and are not Plus42.
  const bytesToStr = a => {
    if (Array.prototype.includes.call(a, 0x1e) && Array.prototype.every.call(a, b => b === 0x1e || (b >= 32 && b < 127))) SAW42 = true;
    return Array.from(a, toUni).join('');
  };
  function strToBytes(s) {
    const out = [];
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      const esc = s.slice(i).match(/^\[(LF|ESC)\]/i);
      if (esc) { out.push(esc[1].toUpperCase() === 'LF' ? 10 : 27); i += esc[0].length - 1; continue; }
      if (ch === '\\' && s[i + 1] === 'x' && /^[0-9a-fA-F]{2}$/.test(s.substr(i + 2, 2))) { out.push(parseInt(s.substr(i + 2, 2), 16)); i += 3; continue; }
      let k = LOW.indexOf(ch);
      if (ch === 'μ') k = 17; if (ch === '⊢') { out.push(127); continue; }
      if (k >= 0) out.push(k);
      else if (ch === '↑') out.push(P42 ? 0x1e : 94);
      else if (ch === '├') out.push(127);
      else { const c = ch.charCodeAt(0); if (c > 126) throw `Character "${ch}" not in the HP-42S character set`; out.push(c); }
    }
    return out;
  }

  // ---- name normalisation for lookup ----
  const norm = s => s.toUpperCase().replace(/SIGMA/g, 'Σ').replace(/÷/g, '/').replace(/×/g, '*').replace(/↑/g, '^').replace(/↓/g, 'V')
    .replace(/→/g, '->').replace(/←/g, '<-').replace(/≤/g, '<=').replace(/≥/g, '>=').replace(/≠|!=/g, '#').replace(/π/g, 'PI').replace(/[►▸▶▷◆◇]/g, '');
  const LOOK = {};
  for (const n in CMDS) LOOK[norm(n)] = CMDS[n];
  const ALIAS = { 'RDN': 'R↓', 'RUP': 'R↑', 'CHS': '+/-', 'SWAP': 'X<>Y', '√X': 'SQRT', '√': 'SQRT', 'X': '×', 'STOX': 'STO×', 'RCLX': 'RCL×', 'BASEX': 'BASE×', 'ENTER^': 'ENTER', 'LSTX': 'LASTX', 'X<>F': 'X<>F', '1/X': '1/X', 'X^2': 'X↑2', 'SQ': 'X↑2', 'EXP': 'E↑X', 'ALOG': '10↑X', 'Σ+': 'Σ+', 'RV': 'R↓', 'R^': 'R↑', '.END.': 'END', 'KEYX': 'KEYX', 'KEYG': 'KEYG', 'X<>0?': 'X≠0?', 'X<>Y?': 'X≠Y?', 'X2': 'X↑2', 'X⇔Y': 'X<>Y', 'X↔Y': 'X<>Y', 'X<->Y': 'X<>Y', 'Y^X': 'Y↑X', 'E^X-1': 'E↑X-1' };
  for (const a in ALIAS) LOOK[norm(a)] = CMDS[ALIAS[a]];

  // ---- argument encoding ----
  const STK = { T: 0x70, Z: 0x71, Y: 0x72, X: 0x73, L: 0x74 };
  function parseArg(s) {
    s = s.trim();
    if (!s) return null;
    let ind = false;
    const m = s.match(/^IND\s+(.*)$/i);
    if (m) { ind = true; s = m[1].trim(); }
    let a;
    if (s[0] === '"') { if (s.length < 2 || !s.endsWith('"')) throw 'Unterminated name'; a = { t: 'str', v: s.slice(1, -1) }; }
    else if (/^ST\s*[XYZTL]$/i.test(s)) a = { t: 'stk', v: s.slice(-1).toUpperCase() };
    else if (/^\d+$/.test(s)) a = { t: 'num', v: parseInt(s, 10) };
    else if (/^[A-Ja-e]$/.test(s)) a = { t: 'lbl', v: s };
    else throw `Bad argument "${s}"`;
    a.ind = ind;
    return a;
  }
  function suffix(a, allowLbl) {
    if (a.t === 'num') { if (a.v > 127) throw 'Register / number must be 0–99 (100–127 synthetic)'; return (a.ind ? 0x80 : 0) + a.v; }
    if (a.t === 'stk') return (a.ind ? 0x80 : 0) + STK[a.v];
    if (a.t === 'lbl') {
      if (!allowLbl || a.ind) throw 'Local label not allowed here';
      return a.v <= 'J' ? 0x66 + a.v.charCodeAt(0) - 65 : 0x7b + a.v.charCodeAt(0) - 97;
    }
    throw 'Name not allowed here';
  }
  function strArg(code, name, extra = [], pre = []) {
    const b = strToBytes(name);
    if (!b.length) throw 'Empty name';
    const ext = code < 0x80;
    const body = [...(ext ? [0xa7] : []), code, ...pre, ...b, ...extra];
    if (body.length > 15) throw 'Name too long';
    return [0xf0 + body.length, ...body];
  }
  function numArg(c, a) { // default numeric path
    const s = suffix(a, false);
    if (c.c1 === 0xf2) return c.c2 < 0x80 ? [0xf3, 0xa7, c.c2, s] : [0xf2, c.c2, s];
    if (c.c1 === 0 && c.c2) return [c.c2, s];
    throw `${c.name} needs a name argument`;
  }

  // text as XSTR chunks: Fn A7 49 <13 chars> … Fn A7 41 <last chars>
  function xstrChunks(b) {
    if (!b.length) return [0xf2, 0xa7, 0x41];
    const out = [];
    for (let i = 0; i < b.length; i += 13) { const ch = b.slice(i, i + 13), last = i + 13 >= b.length; out.push(0xf2 + ch.length, 0xa7, last ? 0x41 : 0x49, ...ch); }
    return out;
  }
  // ---- encode one instruction (text without line number/comment) ----
  const NUMRE = /^-?(\d+[.,]?\d*|[.,]\d+)?([Eᴇ]-?\d*)?$/i;
  const isNum = s => NUMRE.test(s) && /[\dEeᴇ]/.test(s);
  function encLine(s) {
    s = s.trim();
    // Plus42 equation literal: 'EQ', `EQ`, EVAL 'EQ', EVAL `EQ` → F6 A7 76|7E FF FF FF FF|FE + text as XSTR chunks
    const eq = s.match(/^(EVAL\s+)?(['`])(.*)\2$/i);
    if (eq && (P42 || eq[2] === '`')) {
      if (!P42) throw 'Equation literal: turn on Plus42 mode';
      const ev = !!eq[1];
      return { bytes: [0xf6, 0xa7, ev ? 0x7e : 0x76, 0xff, 0xff, 0xff, eq[2] === "'" ? 0xff : 0xfe, ...xstrChunks(strToBytes(eq[3]))], text: (ev ? 'EVAL ' : '') + eq[2] + eq[3] + eq[2] };
    }
    // Plus42 unit literal: 40076_km → A6 F7, the number, the unit as XSTR chunks
    const un = s.match(/^([^_\s]+)_(\S+)$/);
    if (un && isNum(un[1])) {
      if (!P42) throw 'Unit literal: turn on Plus42 mode';
      const n = encLine(un[1]);
      return { bytes: [0xa6, 0xf7, ...n.bytes, ...xstrChunks(strToBytes(un[2]))], text: n.text + '_' + un[2] };
    }
    if (/^(├|⊢|\|-)?".*"$/.test(s)) { // string literal
      const app = !s.startsWith('"');
      const txt = s.slice(s.indexOf('"') + 1, -1);
      const b = [...(app ? [127] : []), ...strToBytes(txt)];
      if (b.length > 15) throw 'String longer than 15 characters';
      return { bytes: [0xf0 + b.length, ...b], text: (app ? '├' : '') + '"' + txt + '"' };
    }
    if (isNum(s)) {
      const t = s.replace(/[Ee]/, 'ᴇ').replace(',', '.');
      const b = Array.from(t, ch => ch === '.' ? 0x1a : ch === 'ᴇ' ? 0x1b : ch === '-' ? 0x1c : 0x10 + +ch);
      return { bytes: [...b, 0x00], text: t, num: true };
    }
    let m = s.match(/^(\S+)\s*(.*)$/);
    let name = m[1], rest = m[2];
    // "STO + 01" style
    const ar = rest.match(/^([-+×÷*/xX])\s+(\S.*)$/);
    if (ar && /^(STO|RCL)$/i.test(name)) { name += ar[1]; rest = ar[2]; }
    // KEY n XEQ/GTO arg
    const k = s.match(/^KEY\s*(-?\d)\s+(XEQ|GTO)\s+(.+)$/i);
    if (k) {
      const key = +k[1], g = k[2].toUpperCase() === 'GTO', a = parseArg(k[3]);
      if (key === 0 || key > 9 || key < -6) throw 'Key must be 1–9 (or -1 to -6 for shifted keys)';
      const kb = key > 0 ? key : 9 - key;
      const bytes = a.t === 'str' ? strArg((g ? 0xc3 : 0xc2) + (a.ind ? 8 : 0), a.v, [], [kb]) : [0xf3, g ? 0xe3 : 0xe2, kb, suffix(a, true)];
      return { bytes, text: `KEY ${key} ${g ? 'GTO' : 'XEQ'} ${fmtArg(a, 2)}` };
    }
    const as = s.match(/^ASSIGN\s+(".*")\s+TO\s+(-?\d+)$/i);
    if (as) {
      const a = parseArg(as[1]), key = +as[2];
      if (key === 0 || key > 18 || key < -18) throw 'ASSIGN key must be 01–18 (or -01 to -18 for shifted keys)';
      return { bytes: strArg(0xc0, a.v, [key > 0 ? key - 1 : 17 - key]), text: `ASSIGN ${as[1]} TO ${key < 0 ? '-' : ''}${String(Math.abs(key)).padStart(2, '0')}` };
    }
    const xr = s.match(/^XROM\s+(\d+)\s*,\s*(\d+)$/i);
    if (xr) {
      const mm = +xr[1], ff = +xr[2]; if (mm > 31 || ff > 63) throw 'XROM out of range';
      return { bytes: [0xa0 | (mm >> 2), ((mm & 3) << 6) | ff], text: `XROM ${String(mm).padStart(2, '0')},${String(ff).padStart(2, '0')}` };
    }
    const hx = s.match(/^HEX\s+([0-9A-Fa-f\s]+)$/i);
    if (hx) { const b = hx[1].trim().split(/\s+/).map(x => parseInt(x, 16)); return { bytes: b, text: 'HEX ' + hexs(b) }; }
    const c = LOOK[norm(name)];
    if (!c) throw `Unknown instruction "${name}"`;
    const a = parseArg(rest);
    const t = c.name + (a ? ' ' + fmtArg(a, argW(c)) : '');
    const need = () => { if (!a) throw `${c.name} needs an argument`; };
    switch (c.name) {
      case 'END': if (a) throw 'END takes no argument'; return { bytes: [0xc0, 0x00, 0x0d], text: 'END', end: true };
      case 'LBL': need();
        if (a.ind) throw 'LBL cannot be indirect';
        if (a.t === 'str') { const b = strToBytes(a.v); if (!b.length || b.length > 14) throw 'Label must be 1–14 characters'; return { bytes: [0xc0, 0x00, 0xf1 + b.length, 0x00, ...b], text: t, glob: true }; }
        if (a.t === 'num' && a.v <= 14) return { bytes: [0x01 + a.v], text: t };
        return { bytes: [0xcf, suffix(a, true)], text: t };
      case 'GTO': case 'XEQ': { need(); const x = c.name === 'XEQ';
        if (a.t === 'str') {
          if (a.ind) return { bytes: strArg(x ? 0xaf : 0xae, a.v), text: t };
          const b = strToBytes(a.v); if (!b.length || b.length > 14) throw 'Label must be 1–14 characters';
          return { bytes: [x ? 0x1e : 0x1d, 0xf0 + b.length, ...b], text: t };
        }
        if (a.ind) return { bytes: [0xae, suffix({ ...a, ind: false }) | (x ? 0x80 : 0)], text: t };
        if (!x && a.t === 'num' && a.v <= 14) return { bytes: [0xb1 + a.v, 0x00], text: t };
        return { bytes: [x ? 0xe0 : 0xd0, 0x00, suffix(a, true)], text: t };
      }
      case 'GTOL': case 'XEQL': need(); if (a.t !== 'num' || a.ind || a.v > 65535) throw `${c.name} needs a line number`;
        return { bytes: [0xf4, 0xa7, c.name === 'GTOL' ? 0x32 : 0x33, a.v >> 8, a.v & 255], text: c.name + ' ' + String(a.v).padStart(4, '0') };
      case 'SIZE': need(); if (a.t !== 'num' || a.ind || a.v > 9999) throw 'SIZE needs 0–9999';
        return { bytes: [0xf3, 0xf7, a.v >> 8, a.v & 255], text: 'SIZE ' + a.v };
      case 'XSTR': { need(); if (a.t !== 'str' || a.ind) throw 'XSTR needs a "string"';
        return { bytes: xstrChunks(strToBytes(a.v)), text: t };
      }
      case 'KEYX': case 'KEYG': case 'ASSIGN': throw `Use "KEY n XEQ/GTO …" or 'ASSIGN "name" TO nn'`;
    }
    if (c.at === 'N') { if (a) throw `${c.name} takes no argument`; return { bytes: c.c1 ? [c.c1, c.c2] : [c.c2], text: t }; }
    need();
    if (a.t === 'str') {
      if (!c.sc) throw `${c.name} does not take a name`;
      if (!a.ind && /^N/.test(c.at) && c.at !== 'NM') throw `${c.name} takes a number or IND`;
      if (c.at === 'F') throw 'FUNC takes a number';
      return { bytes: strArg(c.sc + (a.ind ? 8 : 0), a.v), text: t };
    }
    if (a.t === 'lbl') throw 'Local label not allowed here';
    if (['NM', 'RV', 'M', 'P'].includes(c.at) && !a.ind) throw `${c.name} needs a name or IND argument`;
    if (c.at === 'N9' && !a.ind && a.t === 'num' && a.v > 9) throw `${c.name} needs 0–9`;
    if (c.at === 'N11' && !a.ind) {
      if (a.t === 'num' && a.v > 11) throw `${c.name} needs 0–11`;
      if (a.t === 'num' && a.v >= 10) return { bytes: [0xf1, { FIX: 0xd5, SCI: 0xd6, ENG: 0xd7 }[c.name] + (a.v === 11 ? 0x10 : 0)], text: t };
    }
    if (c.at === 'F' && (a.ind || a.t !== 'num')) throw `${c.name} needs a number`;
    if (c.name === 'STO' && a.t === 'num' && !a.ind && a.v <= 15) return { bytes: [0x30 + a.v], text: t };
    if (c.name === 'INPUT' && a.ind) return { bytes: [0xf2, 0xee, suffix(a, false)], text: t };
    if (c.name === 'RCL' && a.t === 'num' && !a.ind && a.v <= 15) return { bytes: [0x20 + a.v], text: t };
    return { bytes: numArg(c, a), text: t };
  }
  const p2 = (n, w) => String(n).padStart(w, '0');
  const argW = c => c.at === 'N9' || c.name === 'RTNERR' ? 1 : 2;
  function fmtArg(a, w) {
    const ind = a.ind ? 'IND ' : '';
    if (a.t === 'str') return ind + '"' + a.v + '"';
    if (a.t === 'stk') return ind + 'ST ' + a.v;
    if (a.t === 'lbl') return a.v;
    return ind + p2(a.v, a.ind ? 2 : w);
  }
  const hexs = b => Array.from(b, x => x.toString(16).toUpperCase().padStart(2, '0')).join(' ');

  // A " ends a string if followed by end of line or whitespace, or by a comment character
  // when no further " follows on the line (so "A"'B" stays one string, LBL "S";x is a comment).
  const isCmt = ch => ch === ';' || ch === '@' || ch === "'";
  // Plus42 mode: a ' starts an equation only when it is the whole instruction ('A*B' or EVAL 'A*B'):
  // at the start of the code, not followed by a space, closed on the same line, and followed only by
  // whitespace or a comment. Otherwise it is a comment, as in DM42 mode.
  const eqStart = (raw, i) => {
    if (!/^\s*(\d+\s*[▸►▶▷◆◇>•]?\s*)?(EVAL\s+)?$/i.test(raw.slice(0, i)) || !/\S/.test(raw[i + 1] || '')) return false;
    const j = raw.indexOf("'", i + 1);
    return j > i + 1 && /^(\s*$|\s+[';@]|[;@])/.test(raw.slice(j + 1));
  };
  function closesStr(raw, i) {
    const n = raw[i + 1];
    if (n === undefined || /\s/.test(n)) return true;
    return isCmt(n) && raw.indexOf('"', i + 1) < 0;
  }
  // where the comment starts in a raw listing line (raw.length if none), skipping quoted text
  function commentAt(raw) {
    let q = null;
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (q === '"') { if (ch === '"' && closesStr(raw, i)) q = null; continue; }
      if (q) { if (ch === q) q = null; continue; }
      if (ch === '"' || (P42 && (ch === '`' || (ch === "'" && eqStart(raw, i))))) { q = ch; continue; }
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
  function encode(text, o = {}) {
    P42 = !!o.plus42;
    const lines = text.replace(/\r/g, '').split('\n');
    const progs = []; let cur = null; const errors = [], warnings = [], items = [];
    const start = () => { cur = { lines: [], bytes: [] }; progs.push(cur); };
    lines.forEach((raw, i) => {
      const { code, comment } = splitLine(raw);
      if (!code) { items.push({ blank: true, comment, raw }); return; }
      if (/^\{.*Byte\s*Prgm\s*\}$/i.test(code)) { items.push({ header: true, comment }); return; }
      try {
        const r = encLine(code);
        if (!P42 && PLUS42_ONLY.has(r.text.split(' ')[0])) warnings.push({ line: i + 1, msg: 'Plus42 only: a DM42 cannot run this instruction', src: raw.trim() });
        if (!cur) start();
        cur.lines.push(r); cur.bytes.push(...r.bytes);
        items.push({ prog: cur, r, comment });
        if (r.end) cur = null;
      } catch (e) {
        let msg = String(e);
        errors.push({ line: i + 1, msg, src: raw.trim() }); items.push({ blank: true, comment: null, raw });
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

  // ---- decode raw bytes ----
  function sfx(b, lblCtx) {
    const ind = !!(b & 0x80), v = b & 0x7f;
    if (v <= 99) return { t: 'num', v, ind };
    if (v >= 0x70 && v <= 0x74) return { t: 'stk', v: 'TZYXL'[v - 0x70], ind };
    if (lblCtx && !ind && v >= 0x66 && v <= 0x6f) return { t: 'lbl', v: String.fromCharCode(65 + v - 0x66) };
    if (lblCtx && !ind && v >= 0x7b) return { t: 'lbl', v: String.fromCharCode(97 + v - 0x7b) };
    return { t: 'num', v, ind }; // synthetic register 100-127
  }
  const keyNo = kb => kb > 9 ? -(kb - 9) : kb;
  // read XSTR chunks starting at byte j: { s: bytes, end } or null
  function readXstr(bytes, j) {
    const s = []; const st = j;
    while (j < bytes.length && bytes[j] >= 0xf2 && bytes[j + 1] === 0xa7 && (bytes[j + 2] === 0x41 || bytes[j + 2] === 0x49)) {
      const LL = bytes[j] & 15, more = bytes[j + 2] === 0x49; s.push(...bytes.slice(j + 3, j + 1 + LL)); j += 1 + LL; if (!more) return { s, end: j };
    }
    return null;
  }
  function decode(bytes, o = {}) {
    P42 = !!o.plus42; SAW42 = false;
    const progs = []; let cur = null, i = 0;
    const emit = (text, len, isEnd) => {
      if (!cur) { cur = { lines: [], size: 0 }; progs.push(cur); }
      cur.lines.push({ text, hex: hexs(bytes.slice(i, i + len)) });
      if (!isEnd) cur.size += len; else cur = null;
      i += len;
    };
    while (i < bytes.length) {
      const b = bytes[i], n1 = bytes[i + 1], n2 = bytes[i + 2];
      const raw = len => emit('HEX ' + hexs(bytes.slice(i, i + len)), len);
      if (b === 0x00) { i++; if (cur) cur.size++; continue; }
      if (b <= 0x0f) { emit('LBL ' + p2(b - 1, 2), 1); continue; }
      if (b <= 0x1c) {
        let j = i, s = '';
        while (j < bytes.length && bytes[j] >= 0x10 && bytes[j] <= 0x1c) { const x = bytes[j++]; s += x === 0x1a ? '.' : x === 0x1b ? 'ᴇ' : x === 0x1c ? '-' : String(x - 0x10); }
        if (bytes[j] === 0x00) j++; // number terminator belongs to the number
        emit(s, j - i); continue;
      }
      if (b === 0x1d || b === 0x1e) {
        const len = (n1 & 0x0f); if (n1 >> 4 !== 0xf) { raw(1); continue; }
        emit(`${b === 0x1d ? 'GTO' : 'XEQ'} "${bytesToStr(bytes.slice(i + 2, i + 2 + len))}"`, 2 + len); continue;
      }
      if (b >= 0x20 && b <= 0x3f) { emit(`${b < 0x30 ? 'RCL' : 'STO'} ${p2(b & 15, 2)}`, 1); continue; }
      if (ONE[b]) { emit(ONE[b].name, 1); continue; }
      if (POST[b] && b !== 0xae) { const a = sfx(n1, false); if (!a) { raw(2); continue; } emit(`${POST[b].name} ${fmtArg(a, argW(POST[b]))}`, 2); continue; }
      if (b === 0xae) { const x = n1 & 0x80; const a = sfx(n1 & 0x7f, false); if (!a) { raw(2); continue; } a.ind = true; emit(`${x ? 'XEQ' : 'GTO'} ${fmtArg(a, 2)}`, 2); continue; }
      if (b === 0xa6 && n1 === 0xf7 && n2 >= 0x10 && n2 <= 0x1c) { // Plus42 unit literal
        let j = i + 2, num = '';
        while (j < bytes.length && bytes[j] >= 0x10 && bytes[j] <= 0x1c) { const x = bytes[j++]; num += x === 0x1a ? '.' : x === 0x1b ? 'ᴇ' : x === 0x1c ? '-' : String(x - 0x10); }
        if (bytes[j] === 0x00) j++;
        const u = readXstr(bytes, j);
        if (u) { SAW42 = true; emit(`${num}_${bytesToStr(u.s)}`, u.end - i); continue; }
      }
      if (b >= 0xa0 && b <= 0xa7) { const c = XROM[(b << 8) | n1]; emit(c ? c.name : `XROM ${p2(((b & 7) << 2) | (n1 >> 6), 2)},${p2(n1 & 63, 2)}`, 2); continue; }
      if (b >= 0xb1 && b <= 0xbf) { emit('GTO ' + p2(b - 0xb1, 2), 2); continue; }
      if (b >= 0xc0 && b <= 0xcd) {
        if (n2 >= 0xf1) { const len = (n2 & 15) - 1; emit(`LBL "${bytesToStr(bytes.slice(i + 4, i + 4 + len))}"`, 4 + len); }
        else emit('END', 3, true);
        continue;
      }
      if (b === 0xcf) { const a = sfx(n1, true); if (!a || a.ind) { raw(2); continue; } emit('LBL ' + fmtArg(a, 2), 2); continue; }
      if (b >= 0xd0 && b <= 0xef) { const a = sfx(n2 & 0x7f, true); if (!a) { raw(3); continue; } emit(`${b < 0xe0 ? 'GTO' : 'XEQ'} ${fmtArg(a, 2)}`, 3); continue; }
      if (b === 0xf0) { emit('NOP', 1); continue; }
      if (b >= 0xf1) {
        const L = b & 15, body = bytes.slice(i + 1, i + 1 + L);
        if (body.length < L) { raw(bytes.length - i); continue; }
        const op = body[0];
        if (op < 0x80) { const app = op === 127; emit((app ? '├' : '') + '"' + bytesToStr(body.slice(app ? 1 : 0)) + '"', 1 + L); continue; }
        if (L === 1 && [0xd5, 0xd6, 0xd7, 0xe5, 0xe6, 0xe7].includes(op)) { emit(`${['FIX', 'SCI', 'ENG'][(op & 15) - 5]} ${op < 0xe0 ? 10 : 11}`, 2); continue; }
        if (L === 3 && op === 0xf7) { emit('SIZE ' + ((body[1] << 8) | body[2]), 4); continue; }
        if (L === 3 && (op === 0xe2 || op === 0xe3)) { const a = sfx(body[2], true); if (!a) { raw(4); continue; } emit(`KEY ${keyNo(body[1])} ${op === 0xe3 ? 'GTO' : 'XEQ'} ${fmtArg(a, 2)}`, 4); continue; }
        if (op === 0xc0 && L >= 3) { { const kb = body[L - 1]; emit(`ASSIGN "${bytesToStr(body.slice(1, -1))}" TO ${kb >= 18 ? '-' + p2(kb - 17, 2) : p2(kb + 1, 2)}`, 1 + L); } continue; }
        if ([0xc2, 0xc3, 0xca, 0xcb].includes(op) && L >= 3) { emit(`KEY ${keyNo(body[1])} ${op & 1 ? 'GTO' : 'XEQ'} ${op & 8 ? 'IND ' : ''}"${bytesToStr(body.slice(2))}"`, 1 + L); continue; }
        if (op === 0xa7) {
          const c2 = body[1];
          if (L === 6 && (c2 === 0x76 || c2 === 0x7e)) { // Plus42 equation literal + its text
            const t = readXstr(bytes, i + 7);
            if (t) { SAW42 = true; const q = body[5] === 0xfe ? '`' : "'"; emit(`${c2 === 0x7e ? 'EVAL ' : ''}${q}${bytesToStr(t.s)}${q}`, t.end - i); continue; }
          }
          if (L === 4 && (c2 === 0x32 || c2 === 0x33)) { emit(`${c2 === 0x32 ? 'GTOL' : 'XEQL'} ${p2((body[2] << 8) | body[3], 4)}`, 5); continue; }
          if (c2 === 0x41 || c2 === 0x49) { // XSTR chunks
            const x = readXstr(bytes, i);
            if (x) { emit(`XSTR "${bytesToStr(x.s)}"`, x.end - i); continue; }
          }
          if (L === 3 && F2[c2]) { const a = sfx(body[2], false); if (!a) { raw(4); continue; } emit(`${F2[c2].name} ${fmtArg(a, argW(F2[c2]))}`, 4); continue; }
          if (SC[c2] && L >= 3) { const { c, ind } = SC[c2]; emit(`${c.name} ${ind ? 'IND ' : ''}"${bytesToStr(body.slice(2))}"`, 1 + L); continue; }
          raw(1 + L); continue;
        }
        if (L === 2 && F2[op]) { const a = sfx(body[1], false); if (!a) { raw(3); continue; } emit(`${F2[op].name} ${fmtArg(a, argW(F2[op]))}`, 3); continue; }
        if (SC[op] && L >= 2) { const { c, ind } = SC[op]; emit(`${c.name} ${ind ? 'IND ' : ''}"${bytesToStr(body.slice(1))}"`, 1 + L); continue; }
        raw(1 + L); continue;
      }
      raw(1);
    }
    progs.plus42 = SAW42;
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
  function viewListing(text, hideC, hideN, o = {}) {
    if (!hideC && !hideN) return text;
    P42 = !!o.plus42;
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
  const encodeLine = (s, o = {}) => { P42 = !!o.plus42; return encLine(s); };
  return { encode, decode, format, listing, hexListing, parseHex, hexs, encodeLine, viewListing, viewHex };
})();
if (typeof module !== 'undefined') module.exports = DM42;
