"""Browser check for the First Pinch site: screenshots + an end-to-end cart → WhatsApp test.

Run with the site served at http://127.0.0.1:8765 (python -m http.server 8765 in website/).
Usage: python tools/check_site.py <output_dir>
"""
import sys
import urllib.parse
from pathlib import Path
from playwright.sync_api import sync_playwright

BASE = "http://127.0.0.1:8765"
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=True)
errors = []

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME)

    for name, vp in [("desktop", {"width": 1440, "height": 900}), ("mobile", {"width": 390, "height": 844}),
                     ("se", {"width": 375, "height": 667}), ("android", {"width": 360, "height": 740})]:
        page = browser.new_page(viewport=vp, device_scale_factor=1)
        page.add_init_script("sessionStorage.setItem('fp_seen','1')")
        page.on("pageerror", lambda e, n=name: errors.append(f"{n}: {e}"))
        page.on("console", lambda m, n=name: errors.append(f"{n} console {m.type}: {m.text}") if m.type == "error" else None)
        for path in ["index.html", "shop.html"]:
            page.goto(f"{BASE}/{path}", wait_until="networkidle")
            page.evaluate("document.querySelectorAll('.reveal').forEach(e => e.classList.add('in'))")
            page.evaluate("document.querySelectorAll('img[loading=lazy]').forEach(i => i.loading = 'eager')")
            page.wait_for_load_state('networkidle')
            page.wait_for_timeout(1200)
            ov = page.evaluate("document.documentElement.scrollWidth - window.innerWidth")
            if ov > 0: errors.append(f"{name} {path}: page is {ov}px wider than the screen")
            page.screenshot(path=str(out / f"{name}_{path[:-5]}_top.png"))
            page.screenshot(path=str(out / f"{name}_{path[:-5]}_full.png"), full_page=True)
        page.close()

    # End-to-end: add products, open cart, check out, capture the WhatsApp URL.
    page = browser.new_page(viewport={"width": 390, "height": 844})
    page.on("pageerror", lambda e: errors.append(f"e2e: {e}"))
    page.add_init_script("sessionStorage.setItem('fp_seen','1'); window.__opened = []; window.open = (u) => { window.__opened.push(u); return {}; };")
    page.goto(f"{BASE}/shop.html", wait_until="networkidle")
    page.evaluate("localStorage.clear()")
    page.reload(wait_until="networkidle")
    card = page.locator('.card[data-pid="mojito"]')
    card.locator('[data-size="210g"]').click()
    card.locator('[data-add]').click()
    card.locator('[data-add]').click()
    page.locator('.card[data-pid="limbu-sharbat"] [data-add]').click()
    kk = page.locator('.card[data-pid="kala-khatta-twist"] [data-add]')
    for _ in range(5):
        kk.click()
    page.wait_for_timeout(500)
    page.screenshot(path=str(out / "e2e_bar_flash.png"))
    bar_shown = page.evaluate("document.querySelector('.mbar').classList.contains('show')")
    bar_text = page.locator('.mbar-main').inner_text()
    page.wait_for_timeout(1800)
    page.locator('.mbar-btn').click()
    page.wait_for_timeout(600)
    page.screenshot(path=str(out / "e2e_cart.png"))
    nudge = page.locator('.nudge').inner_text() if page.locator('.nudge').count() else ''
    page.locator('[data-swap]').click()
    page.wait_for_timeout(400)
    F = '[form=checkoutForm]'
    page.fill(f'{F}[name=name]', 'Test Customer')
    page.locator('[data-q="1"]').first.click()            # re-render must keep the typed name
    page.wait_for_timeout(200)
    kept = page.input_value(f'{F}[name=name]')
    page.locator('.checkout button[type=submit]').click()   # area empty -> must be flagged
    page.wait_for_timeout(500)
    flagged = page.evaluate("document.querySelector('[form=checkoutForm][name=area]').classList.contains('bad')")
    page.screenshot(path=str(out / "e2e_validation.png"))
    page.fill(f'{F}[name=area]', 'Adajan, Surat')
    page.fill(f'{F}[name=address]', 'A-12, Test Society')
    page.locator('.checkout button[type=submit]').click()
    page.wait_for_timeout(400)
    page.screenshot(path=str(out / "e2e_sent.png"))
    opened = page.evaluate("window.__opened")
    badge = page.locator('.cart-count').first.inner_text()

    # Quick view + hero wheel on the home page
    page.goto(f"{BASE}/index.html", wait_until="networkidle")
    page.wait_for_timeout(800)
    page.locator('[data-next]').click()
    page.wait_for_timeout(1500)
    wheel_name = page.locator('#dialInfo h2').inner_text()
    page.screenshot(path=str(out / "e2e_wheel_next.png"))
    page.locator('.card [data-qv]').first.click()
    page.wait_for_timeout(700)
    page.screenshot(path=str(out / "e2e_quickview.png"))
    page.locator('.modal').evaluate("m => m.scrollTop = m.scrollHeight")
    page.wait_for_timeout(300)
    page.screenshot(path=str(out / "e2e_quickview_scrolled.png"))
    browser.close()

print("BAR shown after adding:", bar_shown, "|", bar_text)
print("Typed name kept after qty change:", kept == 'Test Customer')
print("Empty area flagged:", flagged)
print("NUDGE:", nudge)
print("BADGE after order:", badge)
print("WHEEL after next:", wheel_name)
for u in opened:
    print("URL:", u[:60] + "...")
    print("MESSAGE:\n" + urllib.parse.unquote(u.split("text=", 1)[1]))
print("ERRORS:", errors or "none")
