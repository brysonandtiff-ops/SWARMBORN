"""Real Chromium PWA gate. No network mocks, no owner save, no install claims."""
import hashlib
import json
import os
from pathlib import Path
import subprocess
import threading
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
PWA = ROOT / "pwa"
OUT = ROOT / "pwa-runtime-evidence"
OUT.mkdir(exist_ok=True)
checks = []
errors = []
external_requests = []
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=str(PWA)))
thread = threading.Thread(target=server.serve_forever, daemon=True)
thread.start()
origin = f"http://127.0.0.1:{server.server_port}"
url = origin + "/index.html"

def passed(name):
    checks.append(name)
    print("PASS:", name, flush=True)

def wait_3d(page):
    page.wait_for_function("window.G3 && G3.ok && window.THREE && THREE.REVISION === '128'", timeout=20000)

def verify_canvas(page, selector):
    canvas = page.locator(selector)
    expect(canvas).to_be_visible(timeout=20000)
    assert canvas.evaluate("""c => {
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      return !!gl && !gl.isContextLost() && c.width > 0 && c.height > 0;
    }""")
    page.wait_for_timeout(350)

def finish_tutorial(page):
    for _ in range(35):
        if page.locator("#doneBtn").is_visible():
            break
        special = page.locator('#moves [data-m="special"]')
        strike = page.locator('#moves [data-m="strike"]')
        (special if special.is_enabled() else strike).click(timeout=10000)
        page.wait_for_function("SWUI.battle && !SWUI.battle.busy", timeout=15000)
    expect(page.locator("#doneBtn")).to_be_visible()
    expect(page.locator("#cover h1")).to_have_text("Victory")
    page.screenshot(path=str(OUT / "03-victory.png"))
    page.locator("#doneBtn").click()
    expect(page.locator("#quickBtn")).to_be_visible()

report = {"commit": subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=ROOT, text=True).strip(),
          "environment": "GitHub hosted or local Chromium; 412x760 emulation; software WebGL; not Samsung hardware",
          "checks": checks, "page_errors": errors, "external_requests": external_requests}
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True, args=["--enable-unsafe-swiftshader", "--use-angle=swiftshader"])
        report["chromium"] = browser.version
        ctx = browser.new_context(viewport={"width":412, "height":760}, is_mobile=True,
                                  has_touch=True, device_scale_factor=1, reduced_motion="reduce",
                                  service_workers="allow", record_video_dir=str(OUT / "video"),
                                  record_video_size={"width":412,"height":760})
        ctx.on("request", lambda req: external_requests.append(req.url) if not req.url.startswith(origin + "/") and req.url.startswith(("http://","https://")) else None)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        try:
            page.goto(url, wait_until="load", timeout=30000)
            expect(page.locator("#startBtn")).to_be_visible()
            wait_3d(page)
            passed("Original onboarding and local Three.js r128 load")
            page.wait_for_function("navigator.serviceWorker.controller !== null", timeout=25000)
            cache = page.evaluate("""async () => {
                const r = await navigator.serviceWorker.ready;
                const prefix = 'swarmborn-pwa:' + r.scope + ':';
                const names = (await caches.keys()).filter(k=>k.startsWith(prefix));
                if(names.length !== 1) return [];
                return (await (await caches.open(names[0])).keys()).map(k=>k.url);
            }""")
            assert len(cache) == 15, cache
            passed("Real service worker controls the page and caches 15 assets")
            assert page.evaluate("""async () => {
                const a = await document.fonts.load('600 16px "Chakra Petch"');
                const b = await document.fonts.load('400 16px Barlow');
                return a.length > 0 && b.length > 0 && a.every(x=>x.status==='loaded') && b.every(x=>x.status==='loaded');
            }""")
            passed("Original local font faces load")
            page.screenshot(path=str(OUT / "01-onboarding.png"))
            page.locator("#pname").fill("SWARMBORN QA")
            page.locator('[data-sp="scorpion"]').click()
            page.locator("#startBtn").click()
            verify_canvas(page, "#pit canvas.gl")
            page.screenshot(path=str(OUT / "02-online-3d-battle.png"))
            passed("Actual 3D tutorial battle canvas with live WebGL context")
            finish_tutorial(page)
            verify_canvas(page, "#app canvas.gl")
            passed("Tutorial victory, XP and collection returned to arena")
            expected = page.evaluate("JSON.parse(localStorage.getItem('swarmborn.save.v1'))")
            assert expected["player"] == "SWARMBORN QA" and expected["wins"] == 1
            assert expected["amber"] == 80 and len(expected["eggs"]) == 1
            page.locator("#setBtn").click()
            page.locator("#sExport").click()
            code = page.locator("#saveOut").input_value()
            assert page.evaluate("c=>SW.decodeSave(c).player === 'SWARMBORN QA'", code)
            page.get_by_role("button", name="Close", exact=True).click()
            passed("Save export and real localStorage reward record")
            ctx.set_offline(True)
            page.reload(wait_until="load", timeout=30000)
            wait_3d(page)
            expect(page.locator("#quickBtn")).to_be_visible()
            assert page.evaluate("JSON.parse(localStorage.getItem('swarmborn.save.v1'))") == expected
            verify_canvas(page, "#app canvas.gl")
            page.screenshot(path=str(OUT / "04-offline-arena.png"))
            passed("Real network-off reload preserves progress and 3D viewer")
            page.close()
            page = ctx.new_page()
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(url, wait_until="load", timeout=30000)
            wait_3d(page)
            assert page.evaluate("JSON.parse(localStorage.getItem('swarmborn.save.v1'))") == expected
            passed("Offline close and reopen preserves the same save")
            for tab, title in [("bugs","Your bugs"),("lab","Genetic lab"),("eggs","Incubator"),("trade","Trader")]:
                page.locator(f'nav [data-tab="{tab}"]').click()
                expect(page.get_by_role("heading",name=title,exact=True)).to_be_visible()
            passed("All four collection tabs open offline")
            page.locator('nav [data-tab="arena"]').click()
            page.locator("#quickBtn").click()
            verify_canvas(page, "#pit canvas.gl")
            page.screenshot(path=str(OUT / "05-offline-3d-battle.png"))
            page.locator('#moves [data-m="special"]').click()
            page.wait_for_function("SWUI.battle && !SWUI.battle.busy", timeout=15000)
            assert page.evaluate("SWUI.battle.B.turn") >= 2
            passed("Offline 3D combat resolves an actual turn")
            assert not external_requests, external_requests
            assert not errors, errors
            passed("No external asset requests or uncaught page errors")
        finally:
            ctx.close()
            browser.close()
finally:
    server.shutdown()
    server.server_close()
    report["captures"] = [{"path": str(f.relative_to(OUT)), "bytes": f.stat().st_size,
                            "sha256": hashlib.sha256(f.read_bytes()).hexdigest()}
                           for f in sorted(OUT.rglob("*")) if f.is_file() and f.name != "report.json"]
    (OUT / "report.json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2), flush=True)
