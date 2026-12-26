"""Screenshots of app screens at desktop width and 768px. The site is dark only, so one set is enough.

Usage (from the repo root, with the app running):
    python tooling/shoot.py <set-name> <route> [<route> ...]
    e.g. python tooling/shoot.py before-123 / settings reports
In Git Bash, put MSYS_NO_PATHCONV=1 in front, or use PowerShell. Otherwise Git Bash turns / into a
Windows folder and the script gets the wrong address.
It stops at the first page that doesn't answer 200.
Output: .screenshots/<set-name>/<route>-<width>.png  (keep that folder git-ignored)
Needs: pip install playwright && playwright install chromium
"""

import sys
from pathlib import Path

from playwright.sync_api import Error, sync_playwright

BASE = "http://localhost:3000"
OUT = Path(".screenshots") / sys.argv[1]
ROUTES = sys.argv[2:] or ["/"]
SIZES = ((1440, 900), (768, 1024))


def sign_in(page):
    """Adapt to your app's local login, or leave empty if none.
    The original project clicked a "Dev login" button that only exists in local mode."""
    pass


def open_page(page, url):
    """Opens the address, or stops the script, so a wrong page never gets a screenshot."""
    try:
        response = page.goto(url)
    except Error as error:
        sys.exit(f"STOPPED: {url} didn't open. Is the site running?\n{error.message.splitlines()[0]}")
    if response is None or response.status != 200:
        status = "nothing" if response is None else response.status
        sys.exit(f"STOPPED: {url} answered {status}, not 200.")


OUT.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch()
    for w, h in SIZES:
        ctx = browser.new_context(viewport={"width": w, "height": h})
        for route in ROUTES:
            # a new page each time, so a search or filter can't carry over into the next screenshot
            page = ctx.new_page()
            open_page(page, BASE + (route if route.startswith("/") else "/" + route))
            sign_in(page)
            page.wait_for_load_state("networkidle")
            page.wait_for_timeout(1000)  # let animations settle
            name = route.strip("/").replace("/", "_") or "home"
            f = OUT / f"{name}-{w}.png"
            page.screenshot(path=str(f), full_page=True)
            # Flag sideways scrolling, the most common 768px bug.
            wide = page.evaluate("document.documentElement.scrollWidth > window.innerWidth")
            print(f, "SCROLLS SIDEWAYS" if wide else "ok")
            page.close()
        ctx.close()
    browser.close()
