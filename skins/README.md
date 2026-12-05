# Night LED skin for Free42 and Plus42

![Night LED](NightLED.gif)

The calculator's **Night LED** look from the web page, as a skin for Thomas Okken's
[Free42](https://thomasokken.com/free42/) and [Plus42](https://thomasokken.com/plus42/):
a red LED display on black, keys glowing red and shifted functions glowing amber.

- **Free42:** the 2-line display sits at the bottom of the LED window.
- **Plus42:** the display fills the window, 22 columns × 10 rows, like the DM42 screen.
- The keyboard is laid out like Plus42's own skin: six softkeys under the display, and the Σ+ … XEQ row as direct commands.

Free42 and Plus42 draw the display themselves, so the LEDs are square pixels without the glow of the web page.

## Install

Copy both files, `NightLED.layout` and `NightLED.gif`, into the skins folder, then pick **Night LED** in the Skin menu:

| System | Folder |
| --- | --- |
| Windows | the folder with `Free42.exe` / `Plus42.exe`, or `%APPDATA%\Free42` (`%APPDATA%\Plus42`) |
| macOS | `~/Library/Application Support/Free42` (`…/Plus42`) |
| Linux | `~/.local/share/free42` (`~/.local/share/plus42`) |
| Android / iOS | Main Menu → Select Skin → Load (iOS: or upload with the built-in HTTP server) |

The image is 510 × 912 pixels; the GIF is 1020 pixels wide because the right half holds the pressed keys and lit annunciators.
