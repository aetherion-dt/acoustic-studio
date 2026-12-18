"""Compare the standalone UI and its signal processing to the Python model."""
from pathlib import Path
import json
import re
import numpy as np
from scipy.io.wavfile import read
from playwright.sync_api import sync_playwright

reference = json.loads(Path('output/map.json').read_text())
with sync_playwright() as p:
    browser = p.chromium.launch(channel='chrome', args=['--disable-gpu'])
    context = browser.new_context(offline=True, viewport={'width':1440,'height':1050})
    page = context.new_page()
    page.set_default_timeout(10000)
    errors, external = [], []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: external.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    page.goto(Path('Acoustic-Studio.html').resolve().as_uri())
    page.wait_for_function('preview!==null')
    page.click('#lang')
    assert page.locator('html').get_attribute('lang')=='en'
    assert not re.search('[가-힣]',page.locator('body').inner_text().replace('한국어',''))
    page.screenshot(path='output/english.png',full_page=True)
    page.click('#focus')
    page.click('#spin')
    page.wait_for_function('az>.62')
    page.click('#spin')
    page.keyboard.press('Escape')
    assert page.evaluate('!document.body.classList.contains("wide")')
    with page.expect_download(timeout=30000) as download:
        page.click('#csv')
    table=np.loadtxt(download.value.path(),delimiter=',',skiprows=1)
    assert table.shape==(len(reference['rows']),186)
    delta=np.abs(table[:,5:]-np.array(reference['spectra']))
    print('Spectral error dB, mean / p99 / max:',delta.mean(),np.quantile(delta,.99),delta.max())
    assert delta.mean()<.03 and np.quantile(delta,.99)<.1
    with page.expect_download() as download:
        page.click('#ir')
    rate,ir=read(download.value.path())
    ref=np.load('output/ir%d.npy'%reference['ab'][0])
    assert rate==24000 and abs(np.argmax(abs(ir))-np.argmax(abs(ref)))<=1
    page.click('#play')
    page.wait_for_function('node && ctx.state==="running"')
    for value in '123450':
        page.evaluate('window.oldNode=node')
        page.select_option('#preset',value)
        page.wait_for_function('preview && node!==oldNode')
        assert page.evaluate('data.spectra[seat].every(Number.isFinite)')
    page.click('#theme')
    page.select_option('#preset','3')
    page.click('#heat')
    page.wait_for_function('preview!==null')
    page.screenshot(path='output/lounge.png',full_page=True)
    page.reload()
    page.wait_for_function('preview!==null')
    assert page.evaluate('light && english')
    for width in (390,768,1024,1440):
        page.set_viewport_size({'width':width,'height':850})
        page.wait_for_timeout(150)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && $("map").height<2400'),width
    page.click('#lang')
    assert page.locator('h1').inner_text().strip()=='공간 음향 스튜디오'
    page.add_init_script("""Object.defineProperty(window,'localStorage',{
        get(){throw new DOMException('Disabled','SecurityError')}
    })""")
    page.set_viewport_size({'width':360,'height':800})
    page.reload()
    page.wait_for_function('preview!==null')
    assert page.locator('.mobile-note').is_visible()
    page.click('#lang')
    page.click('#theme')
    assert page.evaluate('english && light')
    page.add_init_script('window.Worker=undefined')
    page.reload()
    page.wait_for_function('document.getElementById("error").textContent.length>0')
    assert 'Chrome' in page.locator('#error').inner_text()
    assert not errors and not external,(errors,external)
    browser.close()
    print('Offline tests passed')
