"""Exercise the listening workspace on a touch-sized viewport."""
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
    def tab(i):
        p.tap(f'[data-tab="{i}"]')
        assert p.evaluate("labBody.scrollWidth<=labBody.clientWidth+2")
    def close():
        p.tap('#labClose')
    tab(0)
    p.set_input_files('#localTrack','voice.flac')
    p.wait_for_function("currentTrack==='local' && lab.drawn && lab.drawn.duration===15")
    p.locator('#loop0').fill('2')
    p.wait_for_function("node.loopStart===2")
    p.tap('#storeRigA')
    close()
    p.evaluate("place(2,3,2)")
    tab(0)
    p.tap('#storeRigB')
    p.tap('#hearX')
    p.tap('#guessA')
    assert "X =" in p.inner_text('#resultLab')
    close()
    p.tap('#play')
    tab(1)
    p.locator("#mount0").fill("1.45")
    assert p.evaluate("layout().pair[0][2]===1.45")
    p.tap("#subOn")
    p.tap("#labPlay")
    p.wait_for_function("lab.bass?.low.frequency.value===80")
    p.locator("#crossHz").fill("100")
    p.wait_for_function("Math.abs(lab.bass.high.frequency.value-100)<.1")
    p.tap("#labPlay")
    close()
    tab(2)
    p.tap('#anaR')
    assert p.evaluate("""() => {
      const ir=modelIR(1,Array(6).fill(1));
      const exp=Float64Array.from({length:24000},(_,i)=>10**(-3*i/12000));
      const m=decayStats(exp);
      return Math.abs(m.edt-.5)<.002 && Math.abs(m.rt-.5)<.002 &&
        Math.abs(ir[0]-stagePaths()[7].amp)<1e-8 && ir.slice(2).every(x=>x===0);
    }""")
    close()
    tab(3)
    p.tap('#panelLab')
    assert p.evaluate("roomEstimates().rt<roomEstimates(data.cfg.alpha).rt")
    p.tap('#beforeLab')
    assert p.evaluate("treatedAlpha()===data.cfg.alpha")
    p.tap('#afterLab')
    p.tap('#gridLab')
    assert p.evaluate("design.grid && design.items.at(-1).type===5")
    assert not errors,errors
    browser.close()
    print("Touch workspace passed")
