"""Touch checks for custom floor plans."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    wk = bool(os.getenv("USE_WEBKIT"))
    browser = pw.webkit.launch() if wk else pw.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=browser.new_page(**pw.devices['iPhone 13'])
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path('Acoustic-Studio.html').resolve().as_uri())
    p.wait_for_function('stage.view.length===3')
    p.tap('[data-tab="4"]')
    assert p.is_visible('#quickStart') and not p.is_visible('#beginSweep')
    assert p.evaluate("""()=>{
      const ir=Float32Array.from({length:550},(_,i)=>Math.exp(-i/60));
      const tail=tailSample(ir,1000);
      return tail<0&&!phoneSummary([{tail},{tail},{tail:tail+5}])&&
        !phoneSummary([{tail},{tail},{tail:null}])&&phoneSummary([{tail},{tail},{tail}]).spread===0;
    }""")
    p.screenshot(path="output/quick.png",scale="css")
    p.evaluate("phoneReport({value:-8,spread:1,processing:'Test'})")
    assert '8.0' in p.inner_text('#phoneResult')
    assert not errors, errors
    browser.close()
