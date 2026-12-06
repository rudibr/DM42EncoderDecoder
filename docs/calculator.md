# The stand-alone calculator

**Open it:** <https://rudibr.github.io/DM42EncoderDecoder/calc.html>

A calculator on its own page, and an app you can install: the real [Plus42](https://thomasokken.com/plus42/)
by Thomas Okken, compiled for the browser unchanged, with the DM42's 400 × 240 display and its graphics mode.
It is part of [DM42EncoderDecoder](../README.md) and shares its calculator with the encoder/decoder page.

<p>
<img src="img/calc-phone.jpg" width="240" alt="The calculator on a phone, Photo Realistic skin, filling the screen">
<img src="img/calc-phone-led.jpg" width="240" alt="The same with the Night LED skin">
<img src="img/calc-menu.jpg" width="240" alt="The menu: skin, layout and size, with the chosen ones marked">
</p>

## Contents

- [Opening it](#opening-it)
- [Installing it as an app](#installing-it-as-an-app)
- [The calculator](#the-calculator)
- [The menu](#the-menu)
- [Loading programs](#loading-programs)
- [Together with the encoder/decoder page](#together-with-the-encoderdecoder-page)
- [Memory, data use and updates](#memory-data-use-and-updates)
- [PC keyboard](#pc-keyboard)
- [Troubleshooting](#troubleshooting)
- [Credits](#credits)

## Opening it

- **Direct link:** <https://rudibr.github.io/DM42EncoderDecoder/calc.html>. Bookmark it, or share it.
- **From the encoder/decoder page:** **Open in own window / as app**, next to *Show Plus42 Calculator*,
  opens it in a window of its own.

  <img src="img/calc-open-button.jpg" width="460" alt="The two buttons on the encoder/decoder page">

The first start downloads the calculator, about 3 MB (see [data use](#memory-data-use-and-updates)).

## Installing it as an app

Installed, the calculator gets its own icon, opens in its own window or full screen without the browser's bars,
and works **offline**.

| Device | How |
| --- | --- |
| **iPhone / iPad** | Open the link in **Safari**, tap **Share** (the square with the arrow), then **Add to Home Screen**. |
| **Android** | Open the link in Chrome, then **⋮ → Add to Home screen** (or **Install app**). |
| **Windows, Mac, Linux: Chrome or Edge** | Open **MENU → Install app**, or the install icon in the address bar. |
| **Mac: Safari** | **File → Add to Dock**. |

The menu's *Install as an app* section shows the right instructions for your browser.

## The calculator

- **DM42 mode** (the default): the display works like a DM42's. It shows the normal large-font display, switches to
  400 × 240-pixel graphics while a program sets the variable `GrMod` to 3 (200 × 120 for 2), and back when the
  program stores 0 (1 counts as 0, as in the DM42 manual). The calculator always starts with the normal display. DM42 graphics programs, such as games and plots, run as they are.
- **Plus42 mode** (MENU → Display): plain Plus42, with any display size; programs can change it with `SETDS`.
- **Softkeys:** the six blank keys under the display work the menu shown at the bottom of the display.
  You can also tap the menu labels on the display itself.
- **Top row:** Σ+, 1/x, √x, LOG, LN and XEQ (with their shifted functions above them), as in Plus42's own skin.
- **Shift:** the yellow key. The letters beside the keys are the ALPHA keyboard.

<img src="img/calc-landscape.jpg" width="720" alt="Landscape layout with the Night LED skin, running a chess program in DM42 graphics mode">

## The menu

Tap **MENU**, the strip at the top of the calculator, or anywhere above the display (the case's edge, the top of the screen). The current choices are named in yellow
in the headings and marked with a check.

| Section | What it does |
| --- | --- |
| **Skin** | **Photo Realistic** (default), **Night LED** (red LED display, keys glowing red and amber) or **Classic** (flat). Each has a preview. |
| **Layout** | **Portrait** (default), **Landscape** (display and softkeys on the left, keyboard on the right) or **Auto** (whichever shows the calculator larger in the window; it changes when you turn the phone). |
| **Size** | **Fill screen** (default on phones and tablets): the calculator uses the whole screen; the keys and the gaps between rows grow taller, the display keeps the DM42 shape. **Keep proportions** (default on computers): exactly as drawn, scaled to fit. |
| **Load a program** | **Load .txt listing** or **Load .raw file**; see [Loading programs](#loading-programs). |
| **Display** | **Plus42 mode** on or off; in Plus42 mode, the display size (DM42 large, medium or small font, the HP-42S's 2 lines, or any rows × columns). In DM42 mode, **Normal display (GrMod 0)** leaves graphics mode. |
| **Calculator** | **Copy X** (or the ALPHA register) to the clipboard, **Copy display image** (a picture of the display with the status line, in the skin's colours, ready to paste into a post or message; saved as a PNG file where the browser cannot copy images), **Paste** into X, **Reset calculator** (clears memory; tap twice), **Use the PC keyboard**. |
| **Install as an app** | An **Install app** button where the browser offers one, otherwise how to install on your device. |
| **About** | Version, credits and a link to the encoder/decoder. |

All choices are kept in the browser.

## Loading programs

- **Load .raw file:** the program bytes go straight into the calculator's memory, like importing a `.raw` file in Free42
  or Plus42, or copying it to a DM42.
- **Load .txt listing:** the listing is encoded first, exactly as on the encoder/decoder page, then loaded.
  The same listing syntax applies (line numbers optional, comments with `'`, `;` or `@`, ASCII alternatives
  like `RDN`, `SIGMA+`). Plus42 listings are recognised. If a line cannot be encoded, the message says which;
  open the file in the [encoder/decoder](https://rudibr.github.io/DM42EncoderDecoder/) to fix it.
- **Drag and drop:** on a computer, drop a `.raw` or `.txt` file anywhere on the window.

Then press **XEQ** and pick the program from the menu on the display.

## Together with the encoder/decoder page

The encoder/decoder page and the stand-alone calculator are built from the same code and share one memory in the
browser: programs, stack, variables and settings. Only one of them runs the calculator at a time:

- Opening the stand-alone calculator **takes the calculator over**, including the stack. The encoder/decoder page then
  shows *The calculator is open in its own window*, with **Use it here** to take it back.

  <img src="img/calc-in-use.jpg" width="640" alt="The encoder/decoder page while the calculator runs in its own window">

- **Load program into calculator** on the encoder/decoder page sends the program to the open calculator window.
  You can write or decode a program in one window and run it in the other.
- **Closing** the calculator window gives the calculator back to the encoder/decoder page, as it was left.

On an iPhone or iPad, an app added to the Home Screen keeps **its own memory**, separate from Safari: programs loaded
in Safari's encoder/decoder page are not in the app. Use **MENU → Load** in the app instead.

## Memory, data use and updates

- **Memory** (programs, stack, variables, settings) is kept in the browser, or in the app, between uses.
  *Reset calculator* clears it. Clearing the browser's website data clears it too, and private browsing does not keep it.
- **Data use:** the first start downloads the calculator (`plus42.wasm`, about 3 MB compressed, 4.4 MB unpacked). After
  that it is stored on the device, so the calculator starts without downloading anything and works offline.
  On a limited mobile plan, open it the first time on Wi-Fi.
- **Updates:** when a new version is published, the calculator downloads it in the background the next time it is
  opened (again about 3 MB), and uses it from the following start. To get it at once, close the app or tab and open it
  again.

## PC keyboard

With **Use the PC keyboard** on, click the calculator first, then type. The keys follow Plus42's default key map:

| Key | Calculator key | Key | Calculator key |
| --- | --- | --- | --- |
| F1 – F6, or a v q o l x | softkeys 1 – 6 | 0 – 9, `.` or `,` | digits, decimal point |
| m r d s c t | STO RCL R↓ SIN COS TAN | `+` `-` `*` `/` | + − × ÷ |
| Enter | ENTER | Backspace | ← |
| w | x≷y | n | +/− |
| e | E | Esc | EXIT |
| ↑ ↓ | ▲ ▼ | `\` | R/S |
| g | GTO (shift XEQ) | p | π (shift R↓) |

In ALPHA mode, letters and other characters you type go straight into the ALPHA register.

## Troubleshooting

| What you see | What to do |
| --- | --- |
| *The calculator is in use in another window* | Another tab or window runs it. Tap **Use it here**, or close the other one. |
| The app still shows an old version | Close it and open it again; the new version was fetched in the background. |
| A program that uses `GrMod` stops with *Nonexistent* | Plus42 mode is on, and Plus42 has no `GrMod`: turn it off (MENU → Display). |
| The display stays in graphics, with a tiny font, after a program | The program was stopped before it could store 0 in `GrMod` (EXIT while it waits for a key stops a program at once, as on the HP-42S). Use **MENU → Display → Normal display**, or 0 STO and the **GrMod** softkey. The calculator also starts with the normal display next time. |
| Keys type nothing on the PC keyboard | Click the calculator first; check *Use the PC keyboard* in the menu. |
| Nothing happens on the first start offline | The first start needs the internet, to download the calculator. |

## Credits

- **Plus42** © 2004–2026 [Thomas Okken](https://thomasokken.com/plus42/), GNU GPL v2, compiled for the browser
  unchanged, and used with his kind permission. Thank you, Thomas.
- Decimal arithmetic: Intel® Decimal Floating-Point Math Library (BSD licence).
- The page, skins, app and encoder/decoder: Rudi Bjørn Rasmussen, GNU GPL v2.
  Source: [github.com/rudibr/DM42EncoderDecoder](https://github.com/rudibr/DM42EncoderDecoder).

How the calculator is built and runs in the browser: [how-it-works.html](https://rudibr.github.io/DM42EncoderDecoder/how-it-works.html).
