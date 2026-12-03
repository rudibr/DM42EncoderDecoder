# DM42EncoderDecoder

A single-file, in-browser encoder/decoder for SwissMicros DM42 / Free42 / HP-42S programs (and Plus42).
It turns program listings into `.raw` files the calculator can load, and `.raw` files back into listings.

- **Use it online:** https://rudibr.github.io/DM42EncoderDecoder/
- **Or offline:** download `DM42EncoderDecoder.html` from the [latest release](https://github.com/rudibr/DM42EncoderDecoder/releases/latest) and open it in any browser. It needs no server and makes no network requests.

![Typing and encoding a program, hiding comments and line numbers, saving a .raw and opening a .raw file (v3.0.0, whole window)](docs/demo.gif)

## Using it

- **Left:** the program listing, with line numbers and a `0000 { n-Byte Prgm }` header.
- **Right:** the raw bytes as hex, one line per instruction.
- **Encode →** (Ctrl+Enter) turns the listing into bytes and renumbers it. **← Decode** turns hex back into a listing.
- **Open file / drag and drop:** `.raw` files are decoded; text listings (`.txt`) are encoded.
- **Save .raw / Save .txt:** download the program for the calculator, or as text.
- **Hide comments / Hide line numbers** (on each pane): display-only filters. Encoding always uses the full text, and a pane is read-only while something is hidden. Copy and Save .txt take what is shown, so they also export a clean listing.
- **Plus42 mode:** for Plus42 programs (see below). Off by default.
- **☀ Light / ☾ Dark** switches the colour theme; **ⓘ About & Credits** has a short guide, credits and the licence.

### Listing syntax

| | Example |
|---|---|
| Comments start with `'`, `;` or `@` outside a string | `STO 01   ' keep it`, `RTN ; done`, `X<>Y @ swap` |
| Line numbers and the header are optional | `0001`, `01▸`, `01▶`, `01◆` |
| Strings and append | `"TEXT"`, `├"MORE"` or `\|-"MORE"`; line feed `[LF]`, escape `[ESC]` |
| Registers, stack, indirect, names | `STO 07`, `RCL ST X`, `STO IND 03`, `RCL "NAME"`, `XEQ IND "P"` |
| Numbers | `1.5ᴇ-3` or `1.5E-3`, `ᴇ3`, `-ᴇ`, comma decimals `14,1041` |
| Labels | `LBL "MAIN"`, `LBL 05`, `LBL A`, `LBL a` |
| Menus and keys | `KEY 1 XEQ 01`, `KEY -6 GTO 99` (shifted), `ASSIGN "X" TO 03`, `ASSIGN "X" TO -18` |
| Synthetic registers | `RCL 122`, `LBL ST L` (100–127, as imported from HP-41 code) |
| ASCII spellings | `/ * ^ -> <= >= != RDN CHS SIGMA+ x2` |
| Unknown bytes | decode as `XROM mm,ff` or `HEX F2 …` and encode back unchanged |

It covers the full HP-42S instruction set, the Free42/DM42 extensions (`FUNC`, `LSTO`, `L4STK`, `X=?`, `XSTR`, …)
and Plus42's named instructions (directories, units, TVM, plotting, `EQNSLV`, `GTOL`, …).
In DM42 mode, Plus42-only instructions are encoded but flagged with a warning, because a DM42 cannot run them.

### Plus42 mode

Tick **Plus42 mode** for Plus42 listings. It changes three things:

- `↑` in strings is byte `1E` (in DM42/Free42 listings `↑` and `^` are both byte `5E`).
- `'A*B+C*D'`, `` `A*B+C*D` ``, `EVAL 'A*B+C*D'` are equation literals, and `40076_km` is a unit value.
- Comments still work as in DM42 mode. A `'` is only an equation when it is the whole instruction:
  at the start of the line, not followed by a space, and closed on the same line (`'A*B'`, `EVAL 'A*B'`).

Plus42 mode is off by default and not remembered between visits. Decoding a `.raw` with Plus42 equations,
units or the Plus42 `↑` turns it on for that session.

## Development

The page is built from the files in `src/`:

| File | Contents |
|---|---|
| `src/codec.js` | the encoder/decoder: instruction table, listing parser, byte encoding and decoding |
| `src/ui.js` | the page logic |
| `src/style.css`, `src/index.html` | styles and page template |
| `src/fonts/` | the embedded fonts and their licences |

```
node build.js           # build DM42EncoderDecoder.html from src/ (commit the result)
node tests/run.js       # unit tests (offline)
node tests/online.js    # byte-for-byte test against Thomas Okken's program library (downloads ~200 files)
```

No dependencies are needed apart from Node.js 18 or newer.

**Tests.** `tests/run.js` checks single instructions, comments, Plus42 mode and warnings, and three test programs
written for this project (`tests/programs/`) whose byte counts were worked out by hand. `tests/online.js` downloads
every `.raw`/`.txt` pair from [Thomas Okken's program library](https://thomasokken.com/free42/42progs/)
into `tests/.cache/` (not committed) and checks both directions. All 84 files there are exact or equivalent:
76 byte-identical, and 8 where the published `.raw` still contains HP-41 label-chain bytes or stores the same programs in another order.

**GitHub Actions.** Every pull request runs the build check and the unit tests. The online library test can be run by hand
from the Actions tab. Every push to `main` publishes the page with GitHub Pages.

**Releases.** The version is in `package.json` and shown on the page. To release: update the version in `package.json`
and add its section to `CHANGELOG.md`, merge, then open the **Actions** tab → **Release** → **Run workflow** (on `main`).
GitHub Actions builds, tests, creates the tag and publishes the release with the HTML file attached.
Pushing a tag such as `v0.2.0` does the same; a release created on GitHub's website gets the HTML file attached.

## Credits

- **Thomas Okken**, author of [Free42](https://thomasokken.com/free42/) and [Plus42](https://thomasokken.com/plus42/).
  The instruction table and encoding rules are adapted from Free42's source (`core_tables.cc`, `export_hp42s`, GPLv2);
  the Plus42 instruction codes come from his `stress.raw`. His [program library](https://thomasokken.com/free42/42progs/)
  is the reference for the byte-for-byte test (`tests/online.js`, which downloads it when run); the DPLOT example on his
  [txt2raw](https://thomasokken.com/free42/unsupported/txt2raw/) page was the first reference.
  His files are used with his kind permission.
- **Joseph K. Horn**, for the [HP-42S hex table](https://www.finseth.com/hpdata/hp42s.php) used to check byte codes.
- **Eddie Shore** ([blog](https://edspi31415.blogspot.com/)) and [HP Museum forum](https://www.hpmuseum.org/forum/) contributors, whose published programs were used to check early versions.
- The authors of the programs in Thomas Okken's library, which the online test checks against.
- **SwissMicros** for the DM42, and **Hewlett-Packard** for the HP-42S, whose manual contains the DPLOT program.
- Fonts: Inter Tight and JetBrains Mono (SIL Open Font License 1.1), embedded in the page.

Created by **Rudi Bjørn Rasmussen** ([rudibr](https://github.com/rudibr)), written with the help of Claude (Anthropic).

## Licence

Copyright © 2026 Rudi Bjørn Rasmussen.
This program is free software: you can redistribute it and/or modify it under the terms of the
GNU General Public License, version 2 ([LICENSE](LICENSE)). It comes with no warranty.
Parts are adapted from Free42, © 2004–2026 Thomas Okken, also GPLv2. See [NOTICE](NOTICE) for details, including the font licences.
