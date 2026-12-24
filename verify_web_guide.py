"""Check the header, languages and guide of the staged site or the published Acoustic pages."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse
import re
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--live", action="store_true")
live = parser.parse_args().live
domain = "https://acoustic.atrn.ai"
root = Path("_site").resolve()
icon_files = ("favicon.ico", "favicon.svg", "apple-touch-icon.png")
names = dict(ko="에테리온 오픈소스", en="Aetherion Open Source", ja="エテリオンのオープンソース")
hangul, kana = re.compile("[가-힣]"), re.compile("[ぁ-ヿ]")

def local_asset(route):
    parts = urlsplit(route.request.url)
    path = (root / parts.path.lstrip("/")).resolve()
    if parts.hostname != "acoustic.atrn.ai" or not path.is_relative_to(root):
        route.abort()
        return
    if path.is_dir():
        path /= "index.html"
    if path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()

def english_words(page):
    """Text on the page that is still English while another language is chosen."""
    return page.evaluate("""() => {
      const found = [], walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      const known = /Aetherion|atrn|Acoustic Studio|English|iPhone|CSV|Cove|Forum|Atlas|dBA?|kHz|Hz|RT|UTF|KiB|PNG|JPE?G|SVG|DXF|IFC|PDF|LINE|IfcSpace|Safari|timestamp|unit|room|metric|value|source|user|synthetic|tail_db|background_dba|rt_s|ms?/g;
      while (walk.nextNode()) {
        const node = walk.currentNode;
        if (!node.parentElement.checkVisibility() || node.parentElement.closest('script,style')) continue;
        if (/[A-Za-z]{3,}/.test(node.data.replace(known, ''))) found.push(node.data.trim());
      }
      return found;
    }""")

with sync_playwright() as pw:
    for width in (390, 1440, 820, 320):
        mobile = width < 1000
        browser = pw.webkit.launch() if mobile else pw.chromium.launch(channel="chrome")
        def opened(locale="ko-KR"):
            context = browser.new_context(viewport=dict(width=width, height=844), is_mobile=mobile, has_touch=mobile, locale=locale)
            page = context.new_page()
            page.set_default_timeout(8000)
            page.errors = []
            page.on("pageerror", lambda error: page.errors.append(str(error)))
            if not live:
                page.route(re.compile("^https?:"), local_asset)
            return page
        page = opened()
        press = page.tap if mobile else page.click

        def check(link, code):
            """One line of header in the same order everywhere, and links that keep the language."""
            assert page.goto(domain + link).ok
            page.locator("#guide").wait_for()
            assert page.evaluate("document.documentElement.lang") == code, (link, code)
            assert page.inner_text("#back").strip("←\n ") == names[code], (link, code, page.inner_text("#back"))
            assert page.get_attribute("#back", "href") == "https://labs.atrn.ai/?lang=" + code
            boxes = [page.locator(q).bounding_box() for q in ("#back", "#lang", "#theme", "#guide")]
            assert all(a["x"] + a["width"] <= b["x"] + 1 for a, b in zip(boxes, boxes[1:])), (width, link, boxes)
            assert all(b["y"] >= 0 and b["y"] + b["height"] <= 58 and b["height"] >= 40 for b in boxes), (width, link, boxes)
            icons = page.eval_on_selector_all("link[rel=icon],link[rel=apple-touch-icon]", "all=>all.map(e=>e.href)")
            assert icons == [domain + "/" + name for name in icon_files], (link, icons)
            assert page.evaluate("document.documentElement.scrollWidth<=innerWidth+1"), (width, link, "overflow")
            assert not page.errors, page.errors

        for name in icon_files:
            assert page.request.get(domain + "/" + name).ok if live else (root / name).stat().st_size
        views = ["/", "/rooms/"] + ["/rooms/?scale=campus&role=" + role for role in ("desk", "owner", "field", "staff", "guest")]
        views += ["/rooms/?role=" + role for role in ("owner", "field", "staff", "guest")]
        for code in ("ko", "en", "ja"):
            for view in views:
                check(view + ("&" if "?" in view else "?") + "lang=" + code, code)
                text = page.locator("body").inner_text().replace("한국어", "").replace("日本語", "")
                assert bool(hangul.search(text)) == (code == "ko"), (view, code, hangul.search(text))
                assert bool(kana.search(text)) == (code == "ja"), (view, code)
                assert bool(english_words(page)) == (code == "en"), (view, code, english_words(page))
                # The answer to the button comes after it, so the button stays under the finger.
                if page.locator("#pointAction").count():
                    place = "document.getElementById('pointAction').getBoundingClientRect().top + scrollY"
                    before = page.evaluate(place)
                    press("#pointAction")
                    assert abs(page.evaluate(place) - before) < 1, (view, code)
                    press("#pointAction")
                press("#guide")
                assert len(page.inner_text("#guidePanel")) > 60
                box = page.locator("#guidePanel").bounding_box()
                assert box["x"] >= 0 and box["x"] + box["width"] <= width and box["y"] < 80, (width, view, box)
                page.keyboard.press("Escape")
                assert page.locator("#guidePanel").is_hidden()

        # From the Studio to Rooms and back. The language stays, and a choice is shared by both pages.
        check("/?lang=ja", "ja")
        press("#guide")
        press("#toRooms")
        page.wait_for_url("**/rooms/**")
        assert page.evaluate("document.documentElement.lang") == "ja" and page.evaluate("localStorage.getItem('language')") is None
        page.select_option("#lang", "en")
        assert page.evaluate("document.documentElement.lang") == "en" and "lang=en" in page.url
        press("#pointAction")
        press("#matches button:nth-child(2)")
        assert "Reference" in page.inner_text("#point")
        press("#guide")
        press("#toStudio")
        page.wait_for_url(domain + "/?lang=en")
        assert page.locator("#ask h1:visible").inner_text().startswith("Why does")
        page.goto(domain + "/rooms/")
        assert page.evaluate("document.documentElement.lang") == "en"

        # Rooms: the drawing, a press on a room and its figures share one screen.
        page.select_option("#lang", "ko")
        assert page.evaluate("scrollY") == 0
        if width == 1440 or width == 390:
            for selector in ("#plan", "#rooms button:nth-child(3)"):
                box = page.locator(selector).bounding_box()
                assert box["y"] > 0 and box["y"] + box["height"] <= 844, (width, selector, box)
        press("[data-layer=privacy]")
        rows = page.locator(".risk").all_inner_texts()
        assert rows and all("말소리" in row and "배경" in row and "−" not in row for row in rows), rows
        press("[data-layer=noise]")
        press("#rooms button:nth-child(2)")
        assert page.get_attribute("#rooms button:nth-child(2)", "aria-pressed") == "true"
        assert page.locator("h1:visible").inner_text() == "어느 방에서 말소리가 잘 들릴까요?"
        press("#visitor")
        assert "조용" in page.inner_text("h1:visible")
        page.select_option("#lang", "en")
        assert page.inner_text("h1:visible") == "Find a quiet seat"
        press("#manager")
        # Dialogs in the third language, and dark kept between the pages.
        page.select_option("#lang", "ja")
        for button, dialog in (("#compareOpen", "#readingDialog"), ("#importPlan", "dialog[open]")):
            press(button)
            text = page.locator(dialog).inner_text()
            assert kana.search(text) and not hangul.search(text) and not english_words(page), english_words(page)
            page.keyboard.press("Escape")
        press("#theme")
        page.goto(domain + "/")
        assert page.evaluate("!document.body.classList.contains('light')") and page.evaluate("document.documentElement.lang") == "ja"
        assert not page.errors, page.errors
        page.context.close()

        # The analysis runs in the background in Safari's engine as well.
        if width == 390:
            page = opened()
            page.goto(domain + "/#tools")
            page.wait_for_function("typeof seat !== 'undefined' && seat != null")
            page.tap("#mono")
            page.evaluate("(() => { const p = document.getElementById('preset'); p.selectedIndex = 2; p.dispatchEvent(new Event('change', {bubbles: true})); })()")
            page.wait_for_function("preview !== null || document.getElementById('error').textContent", timeout=30000)
            assert page.inner_text("#error") == "" and not page.errors, page.errors
            page.context.close()

        # The browser language decides on a first visit, English when it is none of the three.
        for locale, code in (("en-US", "en"), ("ja-JP", "ja"), ("fr-FR", "en")):
            page = opened(locale)
            page.goto(domain + "/rooms/")
            assert page.evaluate("document.documentElement.lang") == code, (locale, code)
            page.context.close()

        # The phone check opens straight from its link, also when the address changes in place.
        page = opened()
        press = page.tap if mobile else page.click
        page.goto(domain + "/#measure")
        page.locator("#phoneCard").wait_for()
        press("#phoneLang")
        page.locator("#phoneCard").wait_for()
        assert page.evaluate("document.documentElement.lang") == "en" and "How long" in page.inner_text("#phoneCard")
        page.keyboard.press("Escape")
        page.locator("#lab").wait_for(state="hidden")
        assert not page.errors, page.errors
        browser.close()
        print(width, "passed", flush=True)

    # Safari on a computer draws its own lists 22px high unless the page draws them.
    browser = pw.webkit.launch()
    page = browser.new_page(viewport=dict(width=1440, height=900), locale="ko-KR")
    if not live:
        page.route(re.compile("^https?:"), local_asset)
    for link, least in (("/", 2), ("/#tools", 9), ("/rooms/", 2)):
        page.goto("about:blank")
        page.goto(domain + link)
        page.wait_for_function("least => [...document.querySelectorAll('select')].filter(e => e.checkVisibility()).length >= least", arg=least)
        low = page.evaluate("[...document.querySelectorAll('select')].filter(e => e.checkVisibility() && e.offsetHeight < 40).map(e => e.id + ' ' + e.offsetHeight)")
        assert not low, (link, low)
    browser.close()
    print("lists in Safari's engine passed")
