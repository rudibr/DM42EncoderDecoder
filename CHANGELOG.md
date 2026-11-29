# Changelog

All notable changes to DM42EncoderDecoder. Version numbers follow [semantic versioning](https://semver.org/):
0.x.y while the tool is young, a new patch number for fixes, a new minor number for new features.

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

[0.1.0]: https://github.com/rudibr/DM42EncoderDecoder/releases/tag/v0.1.0
