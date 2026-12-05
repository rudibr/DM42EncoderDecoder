# Draws the skin previews for the stand-alone calculator's menu (src/thumbs/*.jpg) from the built page.
# Run from the repository folder with a local web server on port 8765 (python3 -m http.server 8765), then: python3 tools/thumbs.py
import os
from playwright.sync_api import sync_playwright
from PIL import Image
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'thumbs')
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 1200, 'height': 1300}, device_scale_factor=1)
    pg.goto('http://127.0.0.1:8765/DM42EncoderDecoder.html'); pg.evaluate('localStorage.clear()'); pg.reload(); pg.wait_for_timeout(300)
    pg.click('#calcToggle'); pg.wait_for_function('window.dm42calc', timeout=30000); pg.mouse.move(1, 1)
    pg.add_style_tag(content='.lcdcap{visibility:hidden}.calcBody{box-shadow:none!important}body{background:#1c1d20!important}')
    for k in ['31', '35', '30', '19', '13', '24']:  # something on the display: 3.27 ENTER 4
        pg.locator(f'button[data-key="{k}"]').first.click(); pg.wait_for_timeout(60)
    for skin in ['photo', 'led', 'classic']:
        pg.select_option('#calcSkin', skin); pg.wait_for_timeout(300)
        pg.locator('#calcBody').screenshot(path='/tmp/thumb.png')
        im = Image.open('/tmp/thumb.png').convert('RGB'); w = 184; im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
        im.save(os.path.join(OUT, skin + '.jpg'), quality=82, optimize=True)
    b.close()
print('thumbs written')
