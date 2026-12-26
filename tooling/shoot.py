"""Screenshots of app screens in light mode, dark mode, desktop width and 768px.

Usage (from the repo root, with the app running):
    python tooling/shoot.py <set-name> <route> [<route> ...]
    e.g. python tooling/shoot.py before-123 / settings reports
Output: .screenshots/<set-name>/<route>-<theme>-<width>.png  (keep that folder git-ignored)
Needs: pip install playwright && playwright install chromium
"""

import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

BASE = "<DEV_URL>"  # e.g. http://localhost:5173
THEME_KEY = "<THEME_STORAGE_KEY>"  # the localStorage key your app reads for light/dark
OUT = Path(".screenshots") / sys.argv[1]
ROUTES = sys.argv[2:] or ["/"]
SIZES = ((1440, 900), (768, 1024))


def sign_in(page):
    """Adapt to your app's local login, or leave empty if none.
    The original project clicked a "Dev login" button that only exists in local mode."""
    pass


OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for theme in ("light", "dark"):
        for w, h in SIZES:
            ctx = browser.new_context(viewport={"width": w, "height": h})
            ctx.add_init_script(f"localStorage.setItem('{THEME_KEY}', '{theme}')")
            page = ctx.new_page()
            for route in ROUTES:
                page.goto(BASE + (route if route.startswith("/") else "/" + route))
                sign_in(page)
                page.wait_for_load_state("networkidle")
                page.wait_for_timeout(1000)  # let animations settle
                name = route.strip("/").replace("/", "_") or "home"
                f = OUT / f"{name}-{theme}-{w}.png"
                page.screenshot(path=str(f), full_page=True)
                # Flag sideways scrolling, the most common 768px bug.
                wide = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
                print(f, "SCROLLS SIDEWAYS" if wide else "ok")
            ctx.close()
    browser.close()
