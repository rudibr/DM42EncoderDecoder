# Changelog

All notable changes to DM42EncoderDecoder. Version numbers follow [semantic versioning](https://semver.org/):
a new patch number for fixes, a new minor number for new features, a new major number for changes that can break existing listings or files.

## [4.8.1] - 2026-12-06

### Changed
- The stand-alone calculator and app is named **Web42**: the app's name and Home Screen label, the page title, the
  menu heading, the button on the encoder/decoder page (**Open Web42 (own window / app)**), the README and the user
  guide. Before, the app was called "DM42 Calc"; the new name avoids suggesting an official SwissMicros app. The link
  stays `calc.html`.

## [4.8.0] - 2026-12-06

### Added
- **Copy display image** (stand-alone calculator's menu, and next to Copy X on the encoder/decoder page): copies a
  picture of the display, with the status line, to the clipboard as a PNG, in the current skin's colours and at twice
  the display's size (800 × 520 pixels for the DM42 display). Where the browser cannot put an image on the clipboard,
  the picture is saved as a PNG file instead.

## [4.7.3] - 2026-12-06

### Fixed
- **DM42 graphics mode left on:** a graphics program stopped with EXIT while it waits for a key (GETKEY) stops at once,
  before it can store 0 in `GrMod`, which left the display in 400 × 240 mode with a tiny font, also after a restart.
  The calculator now starts with the normal display (in DM42 mode, when no program runs), and **Normal display
  (GrMod 0)** under Display does it at any time.
- **`GrMod` values as in the DM42 manual:** 3 is 400 × 240, 2 is 200 × 120, and 1 counts as 0 (before: 2 and 3 were
  400 × 240 and 1 was 200 × 120).
- **iPhone app not filling the screen:** an app on the Home Screen can report a window shorter than the screen by the
  status bar's height; the calculator now uses the real screen height there.

### Changed
- Stand-alone calculator: a tap anywhere above the display opens the menu (the strip, the case's edge, the top of the
  screen), not only the MENU strip.
- The browser shell has a new function, `p42_grmod_set`, to set `GrMod` (`plus42.wasm` rebuilt; the Plus42 core is
  unchanged).

## [4.7.2] - 2026-12-05

### Fixed
- Stand-alone calculator on phones: the shifted labels and the letters beside the keys were shrunk twice (by the
  encoder page's small-screen rules and by the scaling to the screen). Those rules now apply only to the encoder page,
  and the labels are a little larger in the stand-alone calculator.
- The loading progress no longer shows a wrong total ("4.4 of 3.1 MB") when the website sends the calculator compressed.

### Added
- Screen measurements at the end of the menu's About section, to help fit the calculator on screens that report
  their size unusually.

## [4.7.1] - 2026-12-05

### Changed
- Stand-alone calculator: **portrait** with the Photo Realistic skin is the default. A new **Layout** choice in the menu:
  Portrait, Landscape, or Auto (whichever shows the calculator larger in the window). Before, a window wider than tall
  always switched to landscape.
- **Size** in the menu: **Fill screen** (the default on phones and tablets) uses the whole screen in portrait, the
  extra height going to taller keys and the gaps between rows, with the display kept in the DM42 shape;
  **Keep proportions** (the default on computers) shows the calculator exactly as drawn, scaled to fit.
- **User guide** for the stand-alone calculator, with screenshots: `docs/calculator.md`, linked from the README, the
  app's menu (About → User guide) and the About box.
- The menu marks the chosen skin and layout plainly: the name in the heading, a yellow ring and a "✓ Selected" badge;
  the other skins are dimmed.

## [4.7.0] - 2026-12-05

### Added
- **Stand-alone calculator, installable as an app:** `calc.html` shows only the calculator, filling its window, with a
  landscape layout in wide windows. It is a direct link, and **Open in own window / as app** on the encoder/decoder
  page opens it in a window of its own.
- **Menu** from the strip above the display (stand-alone page): skin with previews, Load .txt / Load .raw (or drop a
  file), DM42 / Plus42 mode and display size, Copy X / Paste, PC keyboard, Reset, install, about.
- **App:** a web app manifest, icons and a service worker, so it can be installed (Chrome/Edge: Install app;
  iPhone/iPad: Share → Add to Home Screen; Mac Safari: File → Add to Dock) and works offline.
- **One calculator across windows:** the encoder/decoder page and the stand-alone calculator share memory and take
  turns running it; a program loaded in the encoder/decoder goes to the open calculator window, and closing that
  window hands the calculator back.

### Changed
- Both pages are built from the same calculator code and markup (`src/calc.js`, `src/calcbody.html`).

## [4.6.0] - 2026-12-05

### Added
- **Night LED skin for Free42 and Plus42** in `skins/` (`NightLED.layout` + `NightLED.gif`), drawn from the web page's
  Night LED look. Free42 shows its 2-line display at the bottom of the LED window; Plus42 fills it, 22 × 10, like
  the DM42 screen. Also as **Night LED Landscape** (`NightLED-Landscape.*`, 1000 × 515): display and softkeys on
  the left, keyboard on the right. Install notes in `skins/README.md`.

### Fixed
- Night LED: a pressed softkey now lights up like the other keys.

## [4.5.0] - 2026-12-04

### Added
- **Night LED skin:** a near-black case with a red LED display (every pixel drawn as a round, glowing LED dot), key
  labels glowing red and shifted labels glowing amber-red. With shift on, the amber labels brighten and the red ones
  dim; a held key lights up. In DM42 graphics mode the dots become sharp squares with less glow, so detail stays clear.

## [4.4.0] - 2026-12-04

### Added
- **Calculator skins**, chosen under Display → **Skin** and kept in the browser:
  - **Photo Realistic** (the new default): a moulded dark case, a glossy black bezel round a grey-white LCD with the
    status line in it, raised keys that go down when pressed, a yellow shift key, yellow shifted labels and the ALPHA
    letters beside the keys. Drawn entirely in CSS, no images.
  - **Classic**: the flat look of 4.0–4.3.

## [4.3.0] - 2026-12-04

### Added
- **DM42 mode**, on whenever Plus42 mode is off: the calculator's screen works like a DM42's. It shows the normal
  large-font display, switches to 400 × 240-pixel graphics while a program sets `GrMod` to 2 or 3 (200 × 120 for 1)
  and switches back for 0. `GrMod` is created when the calculator starts, as it always exists on a DM42, without
  touching the stack. DM42 graphics programs (CHESS, PFAC …) run unchanged. Plus42 mode stays plain Plus42.
  The work is done in the browser shell (`calc/web_shell.cc`, `plus42.js`, `calc.js`); the Plus42 core is unchanged.

### Fixed
- The decoder no longer turns on Plus42 mode for DM42 graphics strings (bitmaps for `AGRAPH`), which contain byte 1E
  (Plus42's `↑`) among other control bytes.

## [4.2.0] - 2026-12-04

### Removed
- The **DM42 graphics (GrMod)** option, the automatic `0 STO "GrMod"` and the screen switching that followed `GrMod`.
  The calculator now behaves exactly like Plus42, which has no `GrMod`: DM42-only firmware features are not emulated,
  so DM42 programs that use `GrMod` stop with **Nonexistent**. The GrMod check is also gone from the browser shell
  (`calc/web_shell.cc`), and `plus42.wasm` is rebuilt without it. The Plus42 core was never changed.

### Kept
- A program waiting in `GETKEY` is no longer ended by the automatic memory save or by Copy X (a fix in the browser shell, not related to GrMod).

## [4.1.0] - 2026-12-03

### Added
- **Load .txt** and **Load .raw** buttons next to Save .raw / Save .txt. Each opens a file selector for that kind of file:
  Load .txt opens a listing and encodes it, Load .raw opens a program file and decodes it.
  Open file… (any of them) and drag and drop work as before.

## [4.0.0] - 2026-12-03

### Added
- **Plus42 calculator** under the encoder, collapsed by default (**Show Plus42 Calculator**). It is Thomas Okken's
  Plus42, compiled to WebAssembly unchanged (`plus42.wasm`, downloaded only when the calculator is shown), with his permission.
  - **Load program into calculator** puts the encoded program straight into its memory.
  - DM42 400 × 240 screen, six softkeys, HP-42S keyboard, PC keyboard (Plus42's key map), memory kept in the browser.
  - Display size can be changed in Plus42 mode (also by `SETDS`).
  - **DM42 graphics (GrMod):** programs that use the DM42 firmware's `GrMod` work; the screen follows its value.
- **Splitter** under the listing and hex boxes to make them taller or shorter (remembered; double-click resets).

### Changed
- Releases and the website now include `plus42.wasm` next to `DM42EncoderDecoder.html`.

## [3.0.0] - 2026-12-02

Thomas Okken has given permission to use his files, so the Free42-based version is back.

### Changed
- The instruction table and encoding rules adapted from Free42, and the Plus42 instruction codes, are restored (the code of 0.1.0).
- Credits: Thomas Okken's files are used with his kind permission.

### Restored (compared with 2.0.0)
- Plus42 mode: equations, unit values, directories, `GTOL`/`XEQL` and the other Plus42 instructions.
- The newest Free42 instructions: `TRY`, `TRYX`, `CATCH?`, `PRTRACE`, `ΣN` … `ΣYLNX`, `RE`, `IM`, `CONJ`, `ARG`, `SORT`, `IP→S`,
  `MENU1`, `PARAMS`, `N→PS`/`PD`/`PQ`, `PS→N`/`PD→N`/`PQ→N`.
- Synthetic registers 100–127 and shifted key numbers (`KEY -6 GTO 99`, `ASSIGN "X" TO -18`).

### Removed
- The instruction data from vscode-hp42s-free42 and `tools/extract-instructions.js`.

## [2.0.0] - 2026-12-02

The encoder/decoder is rebuilt on new instruction data, and the instruction table adapted from Free42's source code is gone.

### Changed
- All instruction data (names, argument forms, byte templates, character set) now comes from Jochen Heilingbrunner's
  [vscode-hp42s-free42](https://github.com/heilingbrunner/vscode-hp42s-free42) (MIT License). It is extracted by a script,
  `tools/extract-instructions.js`, into `src/hp42s-data.js`; `src/codec.js` only interprets it.
- The instruction table adapted from Free42 (`core_tables.cc`, `export_hp42s`) and the Plus42 codes taken from `stress.raw` are removed.
- Shifted keys are numbered 10–18 (`KEY 15 GTO 99`), as in the data, instead of `-1` to `-9`.
- Byte `5E` in strings is shown as `↑` (the HP-42S character); `^` is still accepted. Byte `1F` is shown as `■`; `•` is still accepted.
- Names longer than the HP-42S allows are encoded with a warning. `XSTR` text of any length is split into chunks.
- Error messages list the forms an instruction accepts, e.g. `STO takes: IND ST L,T,X,Y,Z | … | 00-99`.

### Removed (not in the new data)
- Plus42 mode, Plus42 instructions, equation and unit literals.
- The newest Free42 instructions: `TRY`, `TRYX`, `CATCH?`, `PRTRACE`, `ΣN` … `ΣYLNX`, `RE`, `IM`, `CONJ`, `ARG`, `SORT`, `IP→S`,
  `MENU1`, `PARAMS`, `N→PS`/`PD`/`PQ`, `PS→N`/`PD→N`/`PQ→N`.
- Synthetic registers 100–127 and negative key numbers.

Files that use any of these still decode and re-encode unchanged; the instructions show as `XROM`/`HEX` lines.

### Tests
- Every one of the 719 instruction forms is tested (encode → decode → encode).
- Free42 program library: 71 byte-identical, 8 equivalent, 5 unsupported (Plus42 / newer instructions, still round-tripping), 0 failed.

## [0.1.0] - 2026-11-29

First versioned release.

### Encoder / decoder
- Encodes HP-42S / Free42 / DM42 program listings to `.raw` files and decodes `.raw` files (or pasted hex) back to listings, entirely in the browser.
- Full HP-42S instruction set, the Free42/DM42 extensions (`FUNC`, `LSTO`, `L4STK`, `X=?`, `XSTR`, …) and Plus42's named instructions.
- Listing syntax: optional line numbers and `{ n-Byte Prgm }` header; comments with `'`, `;` or `@`; `├"…"` append strings; `[LF]` and `[ESC]` in strings; `ᴇ`/`E` exponents and comma decimals; shifted keys (`KEY -6 GTO 99`, `ASSIGN "X" TO -18`); synthetic registers 100–127.
- Plus42 mode (off by default): equation literals (`'A*B'`, `` `A*B` ``, `EVAL 'A*B'`), unit values (`40076_km`) and the Plus42 `↑`. Switches on by itself when a decoded file needs it.
- In DM42 mode, Plus42-only instructions are encoded but flagged with a warning, because a DM42 cannot run them.
- Unknown bytes decode as `XROM` / `HEX` lines and encode back unchanged.

### Page
- Dark and light themes, Hide comments / Hide line numbers per pane, open / save `.raw` and `.txt`, copy, drag and drop.
- About & Credits panel with a short guide, how it works, credits and licence.
- Fonts are embedded: the page works offline and makes no network requests.

### Project
- Licensed under the GNU General Public License, version 2 (the instruction table and encoding rules are adapted from Free42, © Thomas Okken, GPLv2).
- Source split into `src/`; `node build.js` builds the single-file `DM42EncoderDecoder.html`.
- Tests: `node tests/run.js` (offline unit tests, own test programs) and `node tests/online.js` (byte-for-byte against Thomas Okken's published program library: 84 files, all exact or equivalent).
- GitHub Actions run the build check and tests on every pull request; releases are published from the Actions tab (Release → Run workflow) or by pushing a version tag; the page is served with GitHub Pages.

[4.2.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v4.2.0
[4.1.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v4.1.0
[4.0.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v4.0.0
[3.0.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v3.0.0
[2.0.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v2.0.0
[0.1.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v0.1.0
