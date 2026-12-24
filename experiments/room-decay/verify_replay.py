"""Check the replay page: its numbers, its sound, the way it is used, and three languages."""
import json
import math
import re
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parent
page_file = root / 'replay.html'
rows = json.loads(re.search(r'window\.rirRecords=(\[.*\])', (root / 'rir-records.js').read_text(), re.S)[1])
RATE = 44100
late = [1 / (1 + 10 ** (r['c50'] / 10)) for r in rows]            # energy later than 50 ms
shares = [f'{round(100 * v)}%' for v in late]


def near(a, b, tolerance):
    assert abs(a - b) <= tolerance, (a, b, tolerance)


def measure(h):
    """C50, T20 and the level every 2.5 ms of a response, by backward integration."""
    left, total = [0.0] * (len(h) + 1), 0.0
    for i in range(len(h) - 1, -1, -1):
        total += h[i] * h[i]
        left[i] = total
    level = [10 * math.log10(max(v / left[0], 1e-12)) for v in left]
    cut = round(.05 * RATE)
    c50 = 10 * math.log10((left[0] - left[cut]) / left[cut])
    part = [(i / RATE, v) for i, v in enumerate(level) if -25 <= v <= -5]
    mx, my = (sum(p[k] for p in part) / len(part) for k in (0, 1))
    slope = sum((x - mx) * (y - my) for x, y in part) / sum((x - mx) ** 2 for x, _ in part)
    return dict(c50=c50, t20=-60 / slope, energy=left[0], curve=[level[round(k * .0025 * RATE)] for k in range(201)])


def check_sound(page):
    """The echo that is played must have the published clarity and fade, for every spot."""
    made = page.evaluate('rows.map(r => Array.from(response(r)))')
    played = page.evaluate('''async () => {
        const x = new Float32Array(2 * RATE); x[0] = 1
        return (await render(x)).map(part => Array.from(part))
    }''')
    for r, h, out in zip(rows, made, played):
        for kind, one in (('made', measure(h)), ('played', measure(out))):
            near(one['c50'], r['c50'], .02)
            near(one['energy'], 1, .001)
            if r['r2'] >= .98:
                near(one['t20'] / r['t20'], 1, .04)
            assert max(abs(a - b) for a, b in zip(one['curve'], r['curve'])) < .1, (r['cm'], kind)
    loud = page.evaluate('''async () => (await prepare('voice')).map(x => 10 * Math.log10(x.reduce((s, v) => s + v * v, 0) / x.length))''')
    assert max(loud) - min(loud) < 1, loud


def boxes(page):
    return page.evaluate('''() => ['.map', '.answer', '#play', '#pick', '#verdict', '.facts', '#echoNote', '#fadeNote', '#clearNote', '.about', '#more', '.credit']
        .map(s => { const b = document.querySelector(s).getBoundingClientRect(); return [s, b.x, b.y, b.width, b.height].map(v => v.toFixed ? +v.toFixed(1) : v) })''')


def check_use(page, phone):
    press = page.tap if phone else page.click
    first = page.locator('.spot').nth
    assert page.evaluate('audio === null && now === null'), 'no sound before a press'
    assert page.locator('.share').all_text_contents() == shares
    assert page.inner_text('#echo') == shares[0] and page.inner_text('#clear') == '7.8 dB' and page.inner_text('#fade') == '0.68초'
    assert page.inner_text('#verdict') == '다섯 자리 중 가장 적게 울립니다'
    # The control, the drawing and the answer share one screen.
    assert page.evaluate("scrollY === 0 && ['spots', 'play', 'verdict', 'echo'].every(i => document.getElementById(i).getBoundingClientRect().bottom <= innerHeight)")
    place = boxes(page)
    press('#play')
    page.wait_for_function("now && audio.state === 'running'")
    page.evaluate('''() => { window.source = now.source; window.meter = audio.createAnalyser(); now.out.connect(meter) }''')
    page.wait_for_function('''() => { const x = new Float32Array(2048); meter.getFloatTimeDomainData(x); return x.some(v => Math.abs(v) > .01) }''')
    assert page.inner_text('#playText') == '멈추기'
    for i in (3, 2, 4, 1):
        (first(i).tap if phone else first(i).click)()
        page.wait_for_function(f'now.gains.every((g, k) => Math.abs(g.gain.value - (k === {i})) < .02)')
        assert page.evaluate('now.source === source'), 'another spot must not restart the sound'
        assert page.inner_text('#echo') == shares[i]
        assert page.inner_text('#fade') == (f"{rows[i]['t20']:.2f}초" if rows[i]['r2'] >= .98 else '–')
        assert f"{late[i] / late[0]:.1f}배" in page.inner_text('#echoNote')
        moved = [pair for pair in zip(place, boxes(page)) if pair[0] != pair[1]]
        assert not moved, ('nothing moves while it plays', moved)
    first(3).click()
    assert page.inner_text('#verdict') == '다섯 자리 중 가장 많이 울립니다'
    ring = lambda i: page.evaluate(f"getComputedStyle(document.querySelectorAll('.dot')[{i}]).outlineStyle")
    assert ring(3) == 'none', 'no focus ring after a press'
    page.locator('#pick label').nth(1).click()
    page.wait_for_function("now && now.name === 'clap'")
    assert page.evaluate('now.gains.map(g => g.gain.value).join()') == '0,0,0,1,0'
    press('#play')
    assert page.evaluate('now === null') and page.inner_text('#playText') == '들어 보기' and boxes(page) == place
    # Keys: arrows change the spot, the play button takes Enter.
    page.locator('[name=spot]').nth(3).focus()
    page.keyboard.press('ArrowLeft')
    assert page.inner_text('#echo') == shares[2] and page.inner_text('#fade') == '–'
    assert ring(2) == 'solid'
    page.focus('#play')
    page.keyboard.press('Enter')
    page.wait_for_function('now !== null')
    page.keyboard.press('Enter')
    assert page.evaluate('now === null')


def check_details(page):
    page.click('#more summary')
    page.wait_for_selector('#table tbody tr')
    cells = lambda n: page.locator('#table tbody tr').nth(n).locator('td').all_text_contents()
    assert cells(0) == shares
    assert cells(1) == [f"{r['c50']:.1f}" for r in rows]
    assert cells(2) == ['0.68', '0.76', '보류', '1.30', '1.25']
    assert [c.replace('\u200b', '') for c in cells(3)] == ['–'.join(f'{v:.2f}' for v in r['span']) for r in rows]
    until = lambda r, db: next((str(int(k * 2.5 + .5)) for k, v in enumerate(r['curve']) if v <= db), '>500')
    assert [cells(n) for n in (5, 6, 7)] == [[until(r, db) for r in rows] for db in (-10, -20, -30)]
    assert cells(8) == ['–'] * 5
    page.fill('#goalFade', '0.8')
    assert cells(8) == ['맞음', '맞음', '보류', '벗어남', '벗어남']
    page.fill('#goalClear', '7')
    assert cells(8) == ['맞음', '벗어남', '벗어남', '벗어남', '벗어남']
    page.fill('#goalFade', '')
    page.fill('#goalClear', '6')
    assert cells(8) == ['맞음', '맞음', '벗어남', '벗어남', '벗어남']
    # The door has no fitted line; comparing a spot with itself draws one curve.
    assert page.evaluate("spot") == 2 and page.locator('#fall polyline').count() == 2 and not page.is_visible('#fitKey')
    page.select_option('#against', '2')
    assert page.locator('#fall polyline').count() == 1 and not page.is_visible('#otherKey')
    page.locator('.spot').nth(3).click()
    assert page.locator('#fall polyline').count() == 3 and page.is_visible('#fitKey') and page.is_visible('#otherKey')


def check_look(page, width):
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
    small = page.evaluate('''() => [...document.querySelectorAll('button, select, .spot, #pick label, summary, input[type=number], .bar a')]
        .map(e => [e.id || e.className || e.tagName, e.getBoundingClientRect()]).filter(([, b]) => b.width && (b.height < 40 || b.width < 40)).map(([n, b]) => [n, b.width, b.height])''')
    assert not small, (width, small)
    tiny = page.evaluate('''() => [...document.querySelectorAll('body *')].filter(e => e.offsetWidth && [...e.childNodes].some(n => n.nodeType === 3 && n.nodeValue.trim())
        && parseFloat(getComputedStyle(e).fontSize) < 13).map(e => e.className || e.tagName)''')
    assert not tiny, (width, tiny)
    broken = page.evaluate('''() => [...document.querySelectorAll('#playText, #pick span, .where b')].filter(e => e.offsetHeight > 24 || e.getClientRects().length > 1).map(e => e.textContent)''')
    assert not broken, (width, broken)
    # The names under the plan stay apart from each other and from the edge of the card.
    space = page.evaluate('''() => {
      const card = document.querySelector('.map').getBoundingClientRect(), all = [...document.querySelectorAll('.speaker span, .where')].map(e => {
        const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT), found = [];
        while (walk.nextNode()) if (walk.currentNode.data.trim()) { const r = document.createRange(); r.selectNode(walk.currentNode); found.push(...r.getClientRects()) }
        return [Math.min(...found.map(r => r.left)), Math.max(...found.map(r => r.right))];
      });
      return [all[0][0] - card.left, card.right - all[5][1], ...all.slice(1).map((r, i) => r[0] - all[i][1])];
    }''')
    assert min(space) >= 4, (width, space)


def check(engine, width, height):
    phone = width < 700
    context = engine.new_context(viewport=dict(width=width, height=height), is_mobile=phone, has_touch=phone, locale='ko-KR')
    page = context.new_page()
    page.set_default_timeout(9000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
    page.route(re.compile('^https?:'), lambda route: route.abort())
    page.goto(page_file.as_uri())
    check_use(page, phone)
    check_details(page)
    check_look(page, width)
    assert not errors, errors
    context.close()


def check_languages(engine):
    words = {'ko': '들어 보기', 'en': 'Listen', 'ja': '聴く'}
    for asked, browser, expected in (('?lang=ko', 'en-US', 'ko'), ('?lang=en', 'ko-KR', 'en'), ('?lang=ja', 'ko-KR', 'ja'), ('', 'ja-JP', 'ja'), ('', 'fr-FR', 'en')):
        context = engine.new_context(viewport=dict(width=360, height=740), is_mobile=True, has_touch=True, locale=browser)
        page = context.new_page()
        page.route(re.compile('^https?:'), lambda route: route.abort())
        page.goto(page_file.as_uri() + asked)
        assert page.evaluate('document.documentElement.lang') == expected and page.inner_text('#playText') == words[expected]
        page.click('#more summary')
        text = page.evaluate("document.title + document.querySelector('main').innerText + [...document.querySelectorAll('[aria-label]')].map(e => e.id === 'language' ? '' : e.getAttribute('aria-label')).join()")
        assert expected == 'ko' or not re.search('[가-힣]', text)
        assert expected == 'ja' or not re.search('[ぁ-んァ-ヶ一-龠]', text)
        assert 'undefined' not in text and 'NaN' not in text
        assert f'lang={expected}' in page.get_attribute('#home', 'href')
        for i in range(5):
            page.locator('.spot').nth(i).click()
        check_look(page, 360)
        context.close()
    context = engine.new_context(viewport=dict(width=390, height=844), locale='en-US')
    page = context.new_page()
    page.goto(page_file.as_uri())
    page.select_option('#language', 'ja')
    page.wait_for_function("document.documentElement.lang === 'ja' && document.readyState === 'complete'")
    page.goto(page_file.as_uri())
    assert page.evaluate('document.documentElement.lang') == 'ja', 'the choice is kept'
    assert page.evaluate('document.documentElement.dataset.theme') == 'light'
    page.click('#mode')
    page.reload()
    assert page.evaluate('document.documentElement.dataset.theme') == 'dark'
    context.close()


def check_missing(engine):
    """Without the record nothing is shown as a result; without the clip the numbers still work."""
    script = lambda text: lambda route: route.fulfill(body=text, content_type='text/javascript')
    broken = json.loads(json.dumps(rows))
    broken[2]['c50'] += .5
    for body in ('', 'window.rirRecords=' + json.dumps(broken), 'window.rirRecords=' + json.dumps(rows[:4])):
        page = engine.new_page(locale='en-US')
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.route('**/rir-records.js', script(body))
        page.goto(page_file.as_uri())
        assert 'cannot be opened' in page.inner_text('#trouble') and not page.is_visible('#play') and not page.is_visible('#more')
        assert not errors, errors
        page.close()
    page = engine.new_page(locale='en-US')
    page.route('**/voice-clip.js', script(''))
    page.goto(page_file.as_uri())
    page.click('#play')
    page.wait_for_selector('#trouble:not([hidden])')
    assert page.inner_text('#playText') == 'Listen' and page.inner_text('#echo') == shares[0]
    page.locator('.spot').nth(3).click()
    assert page.inner_text('#echo') == shares[3]
    page.close()


if __name__ == '__main__':
    with sync_playwright() as pw:
        for name in sys.argv[1:] or ('chromium', 'webkit'):
            engine = getattr(pw, name).launch()
            for size in ((360, 740), (390, 844), (820, 1180), (1280, 720), (1440, 900)):
                check(engine, *size)
            page = engine.new_page()
            page.goto(page_file.as_uri())
            check_sound(page)
            page.close()
            check_languages(engine)
            check_missing(engine)
            engine.close()
            print(name, 'passed')
