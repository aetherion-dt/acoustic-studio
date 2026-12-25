"""First screen: the question, two seats, slow motion, sound, languages and layout."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
import gzip
import json
import math
import time
from playwright.sync_api import sync_playwright

# Arrival times worked out here from positions alone. Nothing below comes from the page.
room = json.loads(Path("room.json").read_text())
WIDTH, DEPTH, _ = room["size"]
SPEED = 343
LEFT = (.18 * WIDTH, .76 * DEPTH, room["speaker"][2])
RIGHT = (.18 * WIDTH, .24 * DEPTH, room["speaker"][2])
def nearest_ear(speaker, head):
    # The listener looks toward x = 0, so the left ear is on the +y side.
    ears = {"left": (head[0], head[1] + .0875, head[2]), "right": (head[0], head[1] - .0875, head[2])}
    return min((math.dist(speaker, ear) / SPEED * 1000, name) for name, ear in ears.items())
middle = (.68 * WIDTH, (LEFT[1] + RIGHT[1]) / 2, room["ear"])
aside = (middle[0], middle[1] + 1, middle[2])
SEATS = {"offset": aside, "align": middle}
expected = {seat: (nearest_ear(LEFT, head), nearest_ear(RIGHT, head)) for seat, head in SEATS.items()}
assert [e[0][1] + e[1][1] for e in expected.values()] == ["leftright"] * 2
print({k: [round(ms, 2) for ms, _ in v] for k, v in expected.items()})
assert abs(expected["align"][0][0] - expected["align"][1][0]) < 1e-9
assert 1.6 < expected["offset"][1][0] - expected["offset"][0][0] < 1.8

hosted = gzip.compress(Path("_site/index.html").read_bytes(), 6)
class Quiet(SimpleHTTPRequestHandler):
    """The page is compressed the way the public host does it."""
    def log_message(self, *_): pass
    def do_GET(self):
        if self.path.split("?")[0] != "/":
            return super().do_GET()
        self.send_response(200)
        for name, value in (("Content-Type", "text/html"), ("Content-Encoding", "gzip"), ("Content-Length", str(len(hosted)))):
            self.send_header(name, value)
        self.end_headers()
        self.wfile.write(hosted)
server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory="_site"))
Thread(target=server.serve_forever, daemon=True).start()
site = f"http://127.0.0.1:{server.server_port}/"
release = Path("Acoustic-Studio.html").resolve().as_uri()

VISIBLE = """() => [...document.querySelectorAll('a,button,select,input,summary,[tabindex="0"]')]
  .filter(e => e.checkVisibility() && e.getClientRects().length).map(e => {
    const r = e.getBoundingClientRect();
    return {id: e.id, tag: e.tagName, w: r.width, h: r.height, top: r.top, bottom: r.bottom, right: r.right};
  })"""
SHIFTS = """window.shift = 0; window.firstSound = 0; window.contexts = 0;
new PerformanceObserver(list => { for (const e of list.getEntries()) if (!e.hadRecentInput) shift += e.value })
  .observe({type: 'layout-shift', buffered: true});
const start = AudioBufferSourceNode.prototype.start;
AudioBufferSourceNode.prototype.start = function (...a) { firstSound ||= performance.now(); return start.apply(this, a) };
const Context = window.AudioContext;
window.AudioContext = class extends Context { constructor(...a) { super(...a); contexts++ } };"""

def opened(browser, url, width, height, locale="ko-KR", **more):
    context = browser.new_context(viewport=dict(width=width, height=height), locale=locale, **more)
    page = context.new_page()
    page.set_default_timeout(15000)
    page.problems = []
    page.on("pageerror", lambda e: page.problems.append(str(e)))
    page.on("console", lambda m: page.problems.append(m.text) if m.type == "error" else None)
    page.add_init_script(SHIFTS)
    page.goto(url)
    page.wait_for_function("typeof seat !== 'undefined' && seat != null")
    return page

def inside(page, *selectors):
    height = page.viewport_size["height"]
    for selector in selectors:
        box = page.locator(selector).bounding_box()
        assert box and box["y"] >= 0 and box["y"] + box["height"] <= height, (selector, box, height)

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--disable-gpu", "--autoplay-policy=user-gesture-required"])

    # One question, two seats, and the answer next to them on every screen size.
    for width, height in ((1440, 900), (1280, 720), (390, 844)):
        for url in (site, release):
            phone = width < 800
            page = opened(browser, url, width, height, is_mobile=phone, has_touch=phone)
            press = page.tap if phone else page.click
            assert page.locator("h1:visible").count() == 1 and page.locator("h1:visible").inner_text().endswith("?")
            controls = page.evaluate(VISIBLE)
            assert len(controls) == 9, [c["id"] or c["tag"] for c in controls]
            assert all(c["h"] >= 40 and c["w"] >= 40 for c in controls), controls
            assert page.evaluate("contexts === 0 && !playing"), "Sound context before a press"
            assert page.locator(".arrival output").all_inner_texts() == ["– ms", "– ms"]
            before = page.locator("#map").bounding_box()
            for seat in ("offset", "align"):
                press("#" + seat)
                page.wait_for_function("slow.at > 0 && slow.at < 6")
                running = page.locator(".arrival output").all_inner_texts()
                assert running == ["…", "…"], running
                page.wait_for_function("slow.at >= Math.max(...arrivals().map(a => a.ms))")
                shown = page.locator(".arrival output").all_inner_texts()
                names = page.evaluate("[...document.querySelectorAll('.arrival > span')].map(e => e.textContent)")
                assert shown == [f"{ms:.2f} ms" for ms, _ in expected[seat]], (seat, shown, expected[seat])
                assert names == ["왼쪽 스피커 → 왼쪽 귀", "오른쪽 스피커 → 오른쪽 귀"], names
                assert page.locator("#" + seat).get_attribute("aria-pressed") == "true"
                gap = expected[seat][1][0] - expected[seat][0][0]
                text = page.locator("#finding").inner_text()
                assert f"{gap:.2f} ms" in text if gap > .1 else "동시에" in text, text
                # The sound says the same: each speaker in its own ear, as late as the page shows.
                page.wait_for_timeout(250)
                heard = page.evaluate("stagePaths().flatMap((p, k) => p.wall < 0 ? [[stage.routes[k].pan.pan?.value, stage.routes[k].delay.delayTime.value * 1000]] : [])")
                assert [side for side, _ in heard] == [-1, 1], heard
                assert all(abs(ms - want) < .02 for (_, ms), (want, _) in zip(heard, expected[seat])), (heard, expected[seat])
                assert ("왼쪽으로 쏠립니다" if gap > .1 else "가운데에서") in page.locator("#action").inner_text()
                inside(page, "#map", "#offset", "#align", "#times", "#finding", "#action", "#play")
                assert page.evaluate("scrollY === 0 && document.documentElement.scrollWidth <= innerWidth")
            inside(page, "#openTools", "#modelNote")
            # The same recording position carries over from seat to seat.
            assert page.evaluate("""async () => {
              const same = node, began = node.began, delays = stage.routes.map(r => r.delay);
              document.getElementById('offset').click(); await new Promise(r => setTimeout(r, 250));
              return playing && node === same && node.began === began && stage.routes.every((r, i) => r.delay === delays[i]);
            }""")
            # A visible stop control ends the sound. The numbers stay.
            assert page.locator("#play").inner_text() == "■ 정지"
            press("#play")
            page.wait_for_function("!playing && node === null")
            page.wait_for_function("document.querySelector('.arrival output').textContent === '8.75 ms'")
            # The tools open around the drawing.
            view = page.evaluate("[az, tilt, zoom, panX, panY]")
            press("#openTools")
            assert page.locator("#map").bounding_box() == before and page.evaluate("[az, tilt, zoom, panX, panY]") == view
            assert page.evaluate("scrollY") == 0 and page.url.endswith("#tools")
            assert len(page.evaluate(VISIBLE)) > 30
            # The browser HRTF puts the sound where the speaker stands: straight ahead of seat A.
            assert page.evaluate("stage.mode") == "phones" and "정면" in page.locator("#action").text_content()
            # On a computer the reflection analysis opens in the same place, under its own question.
            if not phone:
                press("#mono")
                heading = page.locator("h1:visible")
                assert heading.count() == 1 and heading.inner_text().startswith("자리에 따라 벽에서 돌아온 소리가")
                assert page.locator("#map").bounding_box() == before
                press("[data-mode-btn=phones]")
            press("#closeTools")
            page.wait_for_function("!location.hash")
            assert page.locator("#openTools").is_visible() and page.locator("#map").bounding_box() == before
            # The browser's Back leaves the tools the same way.
            press("#openTools")
            page.go_back()
            page.wait_for_function("asking() && !location.hash && stage.mode === 'room'")
            assert page.locator("#openTools").is_visible()
            assert not page.problems, page.problems
            page.context.close()
    print("Question, seats, stop, tools: passed at three sizes")

    # A tablet, a phone whose browser bars are open, and a phone on its side: the answer and the stop button still fit.
    for width, height in ((820, 1180), (390, 664), (844, 390)):
        for locale in ("ko-KR", "en-US", "ja-JP"):
            page = opened(browser, site, width, height, locale, is_mobile=True, has_touch=True, reduced_motion="reduce")
            for seat in ("offset", "align"):
                page.tap("#" + seat)
                page.wait_for_function("playing && !document.querySelector('.arrival output').textContent.includes('…')")
                inside(page, "#map", "#offset", "#align", "#times", "#finding", "#play")
            wide, tall = page.evaluate("[document.documentElement.scrollWidth - innerWidth, document.documentElement.scrollHeight - innerHeight]")
            assert wide <= 0 and (tall <= 0 or height < 800), (width, height, locale, wide, tall)
            assert not page.problems, page.problems
            page.context.close()
    print("Tablet, short phone and phone on its side: passed in three languages")

    # A room built in the tools is still there after a reload. The seat pressed on the first screen is not kept.
    page = opened(browser, site, 1440, 900)
    page.click("#offset")
    page.reload()
    page.wait_for_function("typeof seat !== 'undefined' && seat != null")
    assert page.evaluate("sessionStorage.getItem('room')") is None
    # Both sides of the floor are readable above the bars that lie over the drawing.
    page.evaluate("""() => {
      const write = CanvasRenderingContext2D.prototype.fillText;
      window.sides = {};
      CanvasRenderingContext2D.prototype.fillText = function (text, x, y) { if (/ m$/.test(text)) sides[text] = y; return write.apply(this, arguments); };
    }""")
    page.click("#openTools")
    page.evaluate("mapView()")
    clear = page.evaluate("$('camera').getBoundingClientRect().top - $('map').getBoundingClientRect().top")
    sides = page.evaluate("sides")
    assert sides.keys() == {"6 m", "4 m"} and all(y < clear for y in sides.values()), (sides, clear)
    page.click("#task01")
    for i, metres in enumerate(("4", "3")):
        page.fill(f"#dimension{i}", metres)
    page.press("#dimension1", "Tab")
    page.click("#applyPlan")
    page.reload()
    page.wait_for_function("typeof seat !== 'undefined' && seat != null")
    assert page.evaluate("data.cfg.size") == [4, 3, 2.8] and page.locator("#closeTools").is_visible()
    page.click("#restore")
    page.reload()
    page.wait_for_function("typeof seat !== 'undefined' && seat != null")
    assert page.evaluate("data.cfg.size") == [6, 4, 2.8]
    assert not page.problems, page.problems
    page.context.close()

    # A recording that cannot be fetched says so next to the play button, and the clap still plays.
    for width, height in ((390, 664), (320, 640), (1440, 900)):
        page = opened(browser, site, width, height)
        page.route("**/*.flac", lambda route: route.abort())
        page.click("#align")
        page.select_option("#sound", "jazz")
        page.wait_for_function("$('error').textContent && !playing")
        assert "인터넷" in page.locator("#error").inner_text()
        inside(page, "#play", "#error")
        page.select_option("#sound", "clap")
        assert page.locator("#error").inner_text() == ""
        page.click("#play")
        page.wait_for_function("playing && node")
        page.context.close()
    print("Kept room, Back and failed recording: passed")

    # Loading on a 10 Mbps line: still layout, quick first sound, the large recording only on request.
    for width, height in ((1440, 900), (390, 844)):
        context = browser.new_context(viewport=dict(width=width, height=height), locale="ko-KR", is_mobile=width < 800, has_touch=width < 800)
        page = context.new_page()
        page.set_default_timeout(30000)
        page.add_init_script(SHIFTS)
        asked = []
        page.on("request", lambda r: asked.append(r.url))
        line = context.new_cdp_session(page)
        line.send("Network.enable")
        line.send("Network.emulateNetworkConditions", dict(offline=False, latency=40, downloadThroughput=10e6 / 8, uploadThroughput=2e6 / 8))
        # A press on the first frame, before the scripts are here, is shown at once and then answered.
        page.goto(site, wait_until="commit")
        page.wait_for_function("document.getElementById('openTools')", polling=10)
        x, y = page.evaluate("(() => { const r = document.getElementById('align').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()")
        page.mouse.click(x, y)
        pressed, held, waiting = page.evaluate("[performance.now(), typeof seat === 'undefined', document.getElementById('loading').checkVisibility()]")
        assert held and waiting and "on" in page.locator("#align").get_attribute("class")
        page.wait_for_function("firstSound && node")
        early = page.evaluate("firstSound") - pressed
        assert page.locator("#align").get_attribute("aria-pressed") == "true" and not page.locator("#loading").is_visible()
        page.goto(site, wait_until="commit")
        page.wait_for_function("typeof seat !== 'undefined' && seat != null", polling=10)
        ready = page.evaluate("performance.now()")
        page.wait_for_load_state()
        page.wait_for_timeout(600)
        shift = page.evaluate("shift")
        assert page.evaluate("contexts === 0 && !playing")
        assert shift <= .1, shift
        assert not [u for u in asked if u.endswith(".flac")]
        wait = page.evaluate("""async () => {
          const t = performance.now(); document.getElementById('offset').click();
          while (!firstSound) await new Promise(r => setTimeout(r, 5));
          return firstSound - t;
        }""")
        page.click("#play")
        page.wait_for_function("!playing")
        # Choosing a recording fetches it and says so, in silence.
        page.evaluate("firstSound = 0")
        page.select_option("#sound", "canon")
        page.wait_for_function("document.getElementById('loading').checkVisibility() && / MB/.test(document.getElementById('loading').textContent)")
        page.wait_for_function("document.querySelector('#loading progress').value > .2")
        assert page.evaluate("!firstSound && !playing")
        began = time.time()
        page.click("#align")
        page.wait_for_function("firstSound && currentTrack === 'canon'")
        assert not page.locator("#loading").is_visible() and "Musopen" in page.locator("#credit").inner_text()
        assert len([u for u in asked if u.endswith(".flac")]) == 1
        print(f"{width}px at 10 Mbps: ready {ready:.0f} ms, layout shift {shift:.3f}, first sound {wait:.0f} ms after a press, "
              f"{early:.0f} ms after a press on the first frame, recording ready after {time.time() - began:.1f} s")
        assert wait < 500, wait
        context.close()

    # Language: address, saved choice, browser, English.
    words = dict(ko="가운데를", en="Why does", ja="真ん中")
    def speaks(page, code):
        assert page.evaluate("document.documentElement.lang") == code
        assert page.locator("h1:visible").inner_text().startswith(words[code])
        assert page.locator("#lang").input_value() == code
        assert page.locator("#back").get_attribute("href") == "https://labs.atrn.ai/?lang=" + code
    for locale, code in (("ko-KR", "ko"), ("en-US", "en"), ("ja-JP", "ja"), ("fr-FR", "en")):
        page = opened(browser, site, 1280, 720, locale)
        speaks(page, code)
        assert page.evaluate("localStorage.getItem('language')") is None
        page.context.close()
    page = opened(browser, site, 1280, 720, "ko-KR")
    page.select_option("#lang", "ja")
    speaks(page, "ja")
    page.goto(site)
    speaks(page, "ja")
    page.goto(site + "?lang=en")
    speaks(page, "en")
    assert page.locator("#openTools").is_visible(), "A language in the address must not open the tools"
    page.select_option("#lang", "ko")
    assert page.url.endswith("?lang=ko")
    speaks(page, "ko")
    page.context.close()

    # Reduced motion: one still at the moment the first sound arrives.
    page = opened(browser, site, 390, 844, reduced_motion="reduce")
    page.click("#offset")
    page.wait_for_timeout(150)
    still = page.evaluate("[slow.still, slow.at]")
    assert still[0] and abs(still[1] - expected["offset"][0][0]) < 1e-6
    picture = page.evaluate("document.getElementById('map').toDataURL()")
    page.wait_for_timeout(500)
    assert picture == page.evaluate("document.getElementById('map').toDataURL()")
    assert page.locator(".arrival output").all_inner_texts() == ["8.75 ms", "10.44 ms"]
    page.context.close()

    # Keyboard: every control in order with a visible ring, and Escape closes the guide.
    page = opened(browser, site, 1280, 720, "en-US")
    order = []
    for _ in range(9):
        page.keyboard.press("Tab")
        order.append(page.evaluate("document.activeElement.id"))
        assert page.evaluate("parseFloat(getComputedStyle(document.activeElement).outlineWidth) >= 2"), order
    assert order == ["back", "lang", "theme", "guide", "offset", "align", "play", "sound", "openTools"], order
    page.focus("#guide")
    page.keyboard.press("Enter")
    assert page.locator("#guidePanel").is_visible() and page.locator("#guidePanel").bounding_box()["y"] < 120
    page.keyboard.press("Escape")
    assert page.locator("#guidePanel").is_hidden() and page.evaluate("document.activeElement.id") == "guide"
    page.focus("#align")
    page.keyboard.press("Enter")
    page.wait_for_function("playing && node")
    # The seats in the drawing work like the buttons.
    x, y = page.evaluate("slow.targets[0]")
    page.click("#map", position=dict(x=x, y=y))
    assert page.locator("#offset").get_attribute("aria-pressed") == "true"
    # Light first. Dark is kept once chosen.
    assert page.evaluate("light") and page.evaluate("localStorage.getItem('mode')") is None
    page.click("#theme")
    page.reload()
    page.wait_for_function("typeof seat !== 'undefined' && seat != null")
    assert page.evaluate("!light && !document.body.classList.contains('light')")
    assert not page.problems, page.problems
    page.context.close()

    # Type and width on phones in all languages.
    for locale in ("ko-KR", "en-US", "ja-JP"):
        for width in (320, 390):
            page = opened(browser, site, width, 844, locale, is_mobile=True, has_touch=True)
            page.tap("#align")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), (locale, width)
            a, b = (page.locator(seat).bounding_box() for seat in ("#offset", "#align"))
            assert (a["y"], a["height"]) == (b["y"], b["height"]), (locale, width, a, b)
            small = page.evaluate("""() => [...document.querySelectorAll('body *')].filter(e => e.checkVisibility() &&
              [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()) && parseFloat(getComputedStyle(e).fontSize) < 14)
              .map(e => e.id || e.tagName)""")
            assert not small, (locale, width, small)
            assert page.locator("header").bounding_box()["height"] <= 58, (locale, width)
            if width == 390:
                inside(page, "#offset", "#align", "#times", "#finding", "#action", "#play", "#openTools")
            page.context.close()
    # A finger over the drawing: up scrolls the page, sideways turns the room, and a speaker follows it any way.
    page = opened(browser, site, 390, 844, is_mobile=True, has_touch=True, reduced_motion="reduce")
    page.click("#openTools")
    page.wait_for_timeout(600)
    hand = page.context.new_cdp_session(page)
    def swipe(dx, dy, at=None):
        page.evaluate("$('map').scrollIntoView({block: 'center', behavior: 'instant'})")
        page.wait_for_timeout(150)
        box = page.locator("#map").bounding_box()
        x, y = at or (box["width"] / 2 + 60, box["height"] / 2)
        x, y = x + box["x"], y + box["y"]
        before = page.evaluate("[scrollY, az, tilt, stage.pair[0][1]]")
        hand.send("Input.dispatchTouchEvent", dict(type="touchStart", touchPoints=[dict(x=x, y=y)]))
        for i in range(1, 11):
            hand.send("Input.dispatchTouchEvent", dict(type="touchMove", touchPoints=[dict(x=x + dx * i / 10, y=y + dy * i / 10)]))
        hand.send("Input.dispatchTouchEvent", dict(type="touchEnd", touchPoints=[]))
        page.wait_for_timeout(400)
        return [abs(b - a) for a, b in zip(before, page.evaluate("[scrollY, az, tilt, stage.pair[0][1]]"))]
    scrolled, *still = swipe(0, -110)
    assert scrolled > 60 and still == [0, 0, 0], (scrolled, still)
    scrolled, turned, _, speaker = swipe(-90, 6)
    assert scrolled == 0 and turned > .5 and speaker == 0, (scrolled, turned, speaker)
    page.click("#plan")
    page.wait_for_timeout(300)
    scrolled, _, _, speaker = swipe(0, -50, page.evaluate("[...stage.view[0]]"))
    assert scrolled == 0 and speaker > .1, (scrolled, speaker)
    assert not page.problems, page.problems
    page.context.close()
    print("Finger over the drawing: passed")

    # On a phone the drawing stays in view while the tools below it change it, and the plan opens with the whole room.
    for width, height in ((390, 844), (320, 640)):
        page = opened(browser, site, width, height, is_mobile=True, has_touch=True, reduced_motion="reduce")
        page.tap("#openTools")
        page.locator("#panelToggle").scroll_into_view_if_needed()
        page.tap("#panelToggle")
        page.tap("[data-add='1']")
        assert page.evaluate("design.items.length === 1 && !iso && zoom === 1")
        inside(page, "#map")
        for view in ("#pov", "#plus", "#iso", "#plan"):
            page.tap(view)
            inside(page, "#map", view)
        # The dashed lines show the suggested layout before it is chosen, and only that.
        page.evaluate("""() => {
          const dash = CanvasRenderingContext2D.prototype.setLineDash;
          window.dashes = [];
          CanvasRenderingContext2D.prototype.setLineDash = function (list) { if (list.length) dashes.push(list.join()); return dash.call(this, list); };
        }""")
        page.tap("#task02")
        inside(page, "#map", "#goalChoices", "#rigB")
        assert "4,5" in page.evaluate("dashes")
        assert page.evaluate("dashes.length = 0, mapView(), dashes") == ["4,5"]
        # A and B name the two seats, never the two layouts.
        assert page.locator("#rigA").inner_text() == "현재 배치" and page.locator("#rigB").inner_text() == "추천 배치"
        page.tap("#rigB")
        inside(page, "#map", "#rigB")
        assert not page.problems, page.problems
        page.context.close()
    print("Drawing stays in view: passed")
    browser.close()
server.shutdown()
print("First screen passed")
