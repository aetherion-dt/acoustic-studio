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
    tab(4)
    p.set_input_files('#rewFile',{'name':'reference.txt','mimeType':'text/plain',
        'buffer':b'* Freq SPL Phase\n40 70 0\n60 71 0\n80 82 0\n100 73 0\n200 70 0\n400 70 0\n800 70 0\n1600 70 0\n5000 70 0'})
    p.wait_for_function("lab.reading?.rows.length===9")
    assert "Hz" in p.inner_text("#eqLab")
    assert p.evaluate("""() => {
        const x=sweep(24000),y=new Float32Array(96000);
        y.set(x,3000);
        for(let i=0;i<x.length;i++) y[3000+720+i]+=.35*x[i];
        const ir=deconvolve(x,y,24000);
        return Math.abs(ir[720]/ir[0]-.35)<.02;
    }""")
    if not wk:
        assert len(p.pdf(path="output/report-test.pdf"))>10000
    p.tap("#clearLab")
    assert p.evaluate("!lab.reading")
    close()
    if not wk:
        # Virtual cable. Never request real input or play the test sweep to hardware.
        tab(4)
        p.evaluate("""() => {
          const cable=ctx.createMediaStreamDestination();
          Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>cable.stream}});
          const connect=AudioBufferSourceNode.prototype.connect;
          AudioBufferSourceNode.prototype.connect=function(){return connect.call(this,cable)};
          window.testTrack=cable.stream.getAudioTracks()[0];
        }""")
        p.tap("#beginSweep")
        p.wait_for_function("lab.reading?.type==='Mic · L'",timeout=18000)
        assert "AEC" in p.inner_text("#captureInfo")
        with p.expect_download() as download:
            p.click("#readingCSV")
        assert "Relative_dB" in download.value.path().read_text()
        assert p.evaluate("testTrack.readyState==='ended' && !lab.measuring")
        close()
    for width,height in [(1024,600),(1280,720),(1440,900)]:
        p.set_viewport_size({"width":width,"height":height})
        p.wait_for_selector("#deskLinks")
        p.click("#lang")
        for key in ("surfaces","analytics","furnish","editor"):
            p.click(f'[data-jump="{key}"]')
            assert p.evaluate("""() => {
                const r=$("map").getBoundingClientRect();
                return scrollY===0 && r.top>0 && r.height>160 && r.bottom<=innerHeight &&
                  document.documentElement.scrollWidth<=innerWidth && $("play").getBoundingClientRect().top>=0;
            }""")
        for i in [1,2,4]:
            p.click(f'[data-tab="{i}"]')
            assert p.evaluate('$("lab").getBoundingClientRect().left>=$("map").getBoundingClientRect().right')
        p.click("#labClose")
    assert not errors,errors
    browser.close()
    print("Touch workspace passed")
