# DM42EncoderDecoder

A single-file, in-browser encoder/decoder for SwissMicros DM42 / Free42 / HP-42S programs (and Plus42).
It turns program listings into `.raw` files the calculator can load, and `.raw` files back into listings,
and has a built-in **Plus42 calculator** to run them right away.

- **Use it online:** https://rudibr.github.io/DM42EncoderDecoder/
- **Or offline:** download `DM42EncoderDecoder.html` and `plus42.wasm` from the [latest release](https://github.com/rudibr/DM42EncoderDecoder/releases/latest),
  put them in the same folder and open the HTML file in any browser. The encoder/decoder needs nothing else;
  `plus42.wasm` is only needed for the calculator. Some browsers do not let a page opened from disk load files,
  so for the calculator offline, open the folder through a local web server (for example `python3 -m http.server`).

![Typing and encoding a program, saving a .raw, resizing the boxes with the splitter, and running the program on the built-in Plus42 calculator (v4.0.0, whole window)](docs/demo.gif)

## Using it

- **Left:** the program listing, with line numbers and a `0000 { n-Byte Prgm }` header.
- **Right:** the raw bytes as hex, one line per instruction.
- **Encode →** (Ctrl+Enter) turns the listing into bytes and renumbers it. **← Decode** turns hex back into a listing.
- **Load .txt / Load .raw:** open a listing (encoded) or a program file (decoded); each button's file selector shows only that kind of file.
- **Open file / drag and drop:** any of them: `.raw` files are decoded; text listings (`.txt`) are encoded.
- **Save .raw / Save .txt:** download the program for the calculator, or as text.
- **Hide comments / Hide line numbers** (on each pane): display-only filters. Encoding always uses the full text, and a pane is read-only while something is hidden. Copy and Save .txt take what is shown, so they also export a clean listing.
- **Splitter:** drag the bar under the two boxes to make them taller or shorter (or focus it and use the arrow keys).
  The height is remembered; double-click the bar to reset it.
- **Plus42 mode:** for Plus42 programs (see below). Off by default.
- **Show Plus42 Calculator:** a calculator below the boxes (see below). Hidden until you open it.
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

## The Plus42 calculator

Press **Show Plus42 Calculator** under the status bar. The calculator is the real
[Plus42](https://thomasokken.com/plus42/) by Thomas Okken, compiled to WebAssembly unchanged (`plus42.wasm`,
about 3 MB to download, fetched the first time the calculator is shown), so it calculates exactly like Plus42
and the DM42 (34-digit decimal).

- **Load program into calculator** puts the program in the left box straight into the calculator's memory.
  Then press **XEQ** and pick it from the menu.
- **DM42 screen and keyboard:** the 400 × 240 screen, the six softkeys under it (clicking a menu label on the screen
  works too) and the HP-42S keyboard.
- **Skins:** **Photo Realistic** (default: a realistic dark case with raised keys, yellow labels and the ALPHA letters
  beside the keys), **Night LED** (a red LED display on black with keys glowing red and amber-red) or **Classic**
  (flat), under Display → Skin. Night LED is also available as a skin for Free42 and Plus42: see [skins/](skins/).
- **PC keyboard:** click the calculator, then type. The keys follow Plus42's default key map (digits, Enter,
  Backspace, Esc = EXIT, F1–F6 = softkeys, letters directly in ALPHA mode).
- **DM42 mode (default):** the screen works like a DM42's. It shows the normal large-font display, switches to
  400 × 240-pixel graphics while a program sets the variable `GrMod` to 3 (200 × 120 for 2), and switches back
  when the program stores 0. `GrMod` exists from the start, as on a DM42, so DM42 graphics programs run as they are.
  The calculator always starts with the normal display; **Normal display (GrMod 0)** leaves graphics mode at any time.
- **Plus42 mode:** plain Plus42 (no `GrMod`). A medium or small font, the HP-42S 2-line display or any
  rows × columns can be chosen, and programs can change it with `SETDS`.
- **Memory** is kept in the browser between visits; **Reset calculator** clears it.

### Web42: the stand-alone calculator and app

**Web42** is the calculator on its own page, installable as an app. **Open Web42 (own window / app)** (next to
*Show Plus42 Calculator*) opens it:
[calc.html](https://rudibr.github.io/DM42EncoderDecoder/calc.html), which is also a direct link to it.
The full user guide, with screenshots: **[docs/calculator.md](docs/calculator.md)**.

- The calculator fills the window, in portrait by default. **Layout** in the menu switches to landscape (display and
  softkeys on the left, keyboard on the right) or Auto (whichever shows the calculator larger). **Size: Fill screen**
  (the default on phones) uses the whole screen, with taller keys; **Keep proportions** shows it exactly as drawn.
- **MENU**, the strip above the display, opens the menu: skin (with previews) and layout, **Load .txt** / **Load .raw**,
  DM42 / Plus42 mode and display size, Copy X / Copy display image / Paste, PC keyboard, Reset. Files can also be dropped on the window.
- **Install as an app:** in Chrome or Edge use *Install app* in the menu (or the browser's install button); on the
  iPhone or iPad open the page in Safari and choose **Share → Add to Home Screen**; in Safari on a Mac,
  **File → Add to Dock**. The app has its own icon and window, and works offline.
- **One calculator, several windows:** the encoder/decoder page and Web42 share the same memory.
  Only one runs it at a time: opening Web42 takes it over (the page shows *in use in its own
  window*, with **Use it here** to take it back), **Load program into calculator** sends the program to the open
  window, and closing that window hands the calculator back to the page.

**How it works:** an illustrated explainer of the layers (page JavaScript, the browser shell, Plus42 compiled to
WebAssembly) and of how Thomas Okken's C++ files are compiled into `plus42.wasm`, with a step-by-step key press:
[rudibr.github.io/DM42EncoderDecoder/how-it-works.html](https://rudibr.github.io/DM42EncoderDecoder/how-it-works.html)
(source: [`docs/how-it-works.html`](docs/how-it-works.html)). Build steps: [`calc/README.md`](calc/README.md).

## Development

The page is built from the files in `src/`:

| File | Contents |
|---|---|
| `src/codec.js` | the encoder/decoder: instruction table, listing parser, byte encoding and decoding |
| `src/ui.js` | the page logic |
| `src/plus42.js`, `src/calc.js` | the calculator: the JavaScript side of the Plus42 shell, and the calculator (shared by both pages) |
| `src/calc.html`, `src/app.js`, `src/app.css`, `src/sw.js`, `manifest.webmanifest`, `icons/` | Web42, the stand-alone calculator `calc.html`, and what makes it an installable app that works offline (`build.js` writes `calc.html` and `sw.js`) |
| `src/calcbody.html`, `src/thumbs/`, `tools/` | the calculator's markup shared by both pages; skin previews and app icons, and the scripts that draw them |
| `plus42.wasm` | Plus42 compiled to WebAssembly; built with `calc/build.sh` (see [`calc/README.md`](calc/README.md)) |
| `docs/how-it-works.html` | the illustrated explainer of how the calculator is built and runs (published on the website as `how-it-works.html`) |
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
GitHub Actions builds, tests, creates the tag and publishes the release with the HTML file and `plus42.wasm` attached.
Pushing a tag such as `v0.2.0` does the same; a release created on GitHub's website gets the HTML file attached.

## Credits

- **Thomas Okken**, author of [Free42](https://thomasokken.com/free42/) and [Plus42](https://thomasokken.com/plus42/).
  The instruction table and encoding rules are adapted from Free42's source (`core_tables.cc`, `export_hp42s`, GPLv2);
  the Plus42 instruction codes come from his `stress.raw`. His [program library](https://thomasokken.com/free42/42progs/)
  is the reference for the byte-for-byte test (`tests/online.js`, which downloads it when run); the DPLOT example on his
  [txt2raw](https://thomasokken.com/free42/unsupported/txt2raw/) page was the first reference.
  His files are used with his kind permission. The calculator is his [Plus42](https://thomasokken.com/plus42/)
  ([source](https://codeberg.org/thomasokken/plus42desktop)), compiled for the browser unchanged, also with his permission.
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
Parts are adapted from Free42, and the calculator is Plus42, both © 2004–2026 Thomas Okken, also GPLv2. See [NOTICE](NOTICE) for details, including the font licences.
