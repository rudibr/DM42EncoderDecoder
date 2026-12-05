# Draws the app icons (icons/*.png) for the stand-alone calculator. Run: python3 tools/icons.py (needs Playwright).
# An original design: a dark calculator with a light display showing "42", rows of keys and one yellow shift key.
import os
from playwright.sync_api import sync_playwright
OUT = os.path.join(os.path.dirname(__file__), '..', 'icons')
def svg(full):
    # full: the background fills the square (maskable / Apple); else a rounded square with a margin
    bg = '<rect width="512" height="512" fill="#141416"/>' if full else '<rect x="16" y="16" width="480" height="480" rx="108" fill="#141416"/>'
    keys = ''.join(f'<rect x="{164 + c * 50}" y="{304 + r * 44}" width="36" height="28" rx="7" fill="{"#f2c335" if (r, c) == (2, 0) else "#3a3d42"}"/>'
                   for r in range(3) for c in range(4))
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{bg}
      <rect x="140" y="88" width="232" height="350" rx="34" fill="#2b2d31"/>
      <rect x="140" y="88" width="232" height="350" rx="34" fill="none" stroke="#3d4045" stroke-width="3"/>
      <rect x="162" y="114" width="188" height="164" rx="12" fill="#0b0b0c"/>
      <rect x="172" y="124" width="168" height="144" rx="5" fill="#d6d9cf"/>
      <text x="256" y="236" text-anchor="middle" font-family="DejaVu Sans Mono, monospace" font-weight="700" font-size="104" fill="#14171a">42</text>
      {keys}</svg>'''
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page(viewport={'width': 512, 'height': 512})
    for name, size, full in [('icon-512', 512, False), ('icon-192', 192, False), ('icon-maskable-512', 512, True), ('apple-touch-icon', 180, True)]:
        pg.set_viewport_size({'width': size, 'height': size})
        pg.set_content(f'<html><body style="margin:0;background:transparent">{svg(full).replace("<svg ", f"<svg width=\"{size}\" height=\"{size}\" ", 1)}</body></html>')
        pg.screenshot(path=os.path.join(OUT, name + '.png'), omit_background=not full, clip={'x': 0, 'y': 0, 'width': size, 'height': size})
    b.close()
print('icons written')
