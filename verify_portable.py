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
    context = browser.new_context(offline=True, viewport={'width':1440,'height':1050}, locale='ko-KR')
    page = context.new_page()
    page.set_default_timeout(10000)
    errors, external = [], []
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.on('request',lambda r: external.append(r.url) if r.url.startswith(('http:', 'https:')) else None)
    page.goto(Path('Acoustic-Studio.html').resolve().as_uri()+'#tools')
    # Verify the signal after the Web Audio graph, not just the mode labels.
    page.wait_for_function("stage.view.length===3")
    # Track a projected listener, not just an angle, across both drag directions.
    page.locator('#map').scroll_into_view_if_needed()
    r = page.locator('#map').bounding_box()
    x, y = r['x']+r['width']*.53, r['y']+r['height']*.64
    before = page.evaluate('stage.view[2][0]')
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+42,y,steps=6)
    assert page.evaluate('stage.view[2][0]')>before
    page.mouse.move(x,y,steps=6)
    page.mouse.up()
    assert abs(page.evaluate('stage.view[2][0]')-before)<.1
    # V8–V10: compare actual rigs, validate independent analytic references.
    assert page.evaluate("""() => {
      const {rt,modes}=roomEstimates(), m=metrics(stage);
      return Math.abs(rt-.3258795181)<1e-8 &&
        Math.abs(modes[0].hz-343/12)<1e-8 &&
        Math.abs(m.ms-1.688)<.005 && m.paths.length===14 &&
        m.paths.every(t=>t.bounce.every(Number.isFinite));
    }""")
    original=page.evaluate("snapshotRig()")
    page.click("#task02")
    page.click("#rigB")
    page.wait_for_function("stage.routes.length===14")
    assert page.evaluate("""() => {
      const m=metrics(stage),{pair,p}=layout();
      return m.ms<1e-7 && Math.abs(m.level)<1e-7 &&
        [...pair,p].every(q=>!collision(q)) &&
        Math.abs(Math.hypot(pair[0][0]-p[0],pair[0][1]-p[1])-m.width)<1e-6;
    }""")
    assert page.evaluate("currentTrack==='clap' && node.buffer.duration===4 && recordingJobs.size===0")
    page.select_option('#sound','canon')
    page.wait_for_function("currentTrack==='canon' && node?.buffer && stage.routes.length===14")
    assert page.evaluate("node.buffer.numberOfChannels===2 && Math.abs(node.buffer.duration-42.98)<0.02")
    for key, seconds, channels in [('jazz',24,2),('voice',15,1),('strings',24,2),('snare',28,2)]:
        page.select_option('#sound',key)
        page.wait_for_function("key=>currentTrack===key && node?.buffer && stage.routes.length===14",arg=key)
        assert page.evaluate("[node.buffer.duration,node.buffer.numberOfChannels]")==[seconds,channels]
        assert page.evaluate("Math.abs(node.inputGain.gain.value-sourceLevel(recordings[currentTrack]))<1e-5")
    page.uncheck('#matchLevel')
    page.wait_for_function("Math.abs(node.inputGain.gain.value-1)<.001")
    page.check('#matchLevel')
    page.select_option('#sound','trio')
    page.wait_for_function('node?.buffer.duration===20')
    assert page.evaluate("node.buffer.numberOfChannels===2 && node.buffer.sampleRate===48000 && node.buffer.duration===20")
    page.select_option('#sound','prism')
    page.wait_for_function('node.buffer.duration===12')
    assert page.evaluate("""() => {
        const energy=(ch,t)=>node.buffer.getChannelData(ch).subarray(t*48000,(t+1)*48000).reduce((s,x)=>s+x*x,0);
        return energy(0,0)>100*energy(1,0) && energy(1,2)>100*energy(0,2) &&
            Math.abs(energy(0,1)-energy(1,1))<0.1;
    }""")
    page.select_option('#sound','guitar')
    page.wait_for_function('node.buffer.duration===4')
    page.click("#rigA")
    assert original==page.evaluate("snapshotRig()")
    page.click("#exitAB")
    page.click("#play")
    page.click("#field")
    assert page.evaluate("design.heat && !iso && Number.isFinite(fieldAt(2,2))")
    page.click("#field")
    page.click('[data-add="0"]')
    assert page.evaluate("collision([3,.88]) && !iso")
    page.click("#turnItem")
    assert page.evaluate("design.items[0].turn")
    page.click("#deleteItem")
    assert page.evaluate("!design.items.length")
    page.click("#iso")
    if page.evaluate("!!viewport"):
        page.click("#pov")
        assert page.evaluate("design.pov")
        page.screenshot(path='output/listener-view.png')
        page.click("#iso")
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path="output/stereo.png",full_page=True)
    page.click("#offset")
    page.wait_for_function("stage.routes.length===14 && ctx.state==='running'")
    assert page.evaluate("""() => {
      const [l,r]=stagePaths().filter(x=>x.wall===-1);
      return Math.abs((r.d-l.d)*1000/343-1.83)<.02 &&
        stage.routes.every(x=>x.pan.panningModel==="HRTF");
    }""")
    page.click("#align")
    assert page.evaluate("""() => {
      const [l,r]=stagePaths().filter(x=>x.wall===-1);
      return Math.abs(l.d-r.d)<1e-6;
    }""")
    page.click('[data-solo="L"]')
    page.evaluate("""() => {
      const split=ctx.createChannelSplitter(2);
      gain.connect(split);
      window.probes=[0,1].map(i=>{
        const a=ctx.createAnalyser();a.fftSize=4096;split.connect(a,i);return a;
      });
      window.levels=()=>probes.map(a=>{
        const x=new Float32Array(a.fftSize);
        a.getFloatTimeDomainData(x);
        return x.reduce((s,y)=>s+y*y,0);
      });
    }""")
    def turn(angle):
        page.eval_on_selector('#head',"""(s,a)=>{
          s.value=a;s.dispatchEvent(new Event("input"));
        }""",angle)
        page.wait_for_timeout(350)
        page.wait_for_function('levels().every(v=>v>1e-7 && Number.isFinite(v))')
        return np.mean([page.evaluate('levels()') for _ in range(6)],axis=0)
    left=turn(70)
    right=turn(-110)
    print("HRTF channel energies at two headings",left,right)
    assert left[0]>left[1] and right[0]<right[1]
    page.click('[data-mode-btn="room"]')
    page.wait_for_function('stage.routes.length===14 && stage.routes[0].pan.pan?.value===-1')
    assert page.evaluate("stage.routes[7].pan.pan.value===1 && stage.routes[7].volume.gain.value===0")
    page.click('[data-mode-btn="dry"]')
    page.wait_for_function("!stage.routes.length")
    page.click("#play")
    page.click('[data-mode-btn="phones"]')
    page.click("#plan")
    box=page.locator("#map").bounding_box()
    for i in range(3):
        x,y=page.evaluate("i=>stage.view[i]",i)
        page.mouse.move(box["x"]+x,box["y"]+y)
        page.mouse.down()
        page.mouse.move(box["x"]+x+25,box["y"]+y,steps=4)
        page.mouse.up()
        assert abs(page.evaluate("i=>stage.view[i][0]",i)-x-25)<2
    page.click("#iso")
    page.select_option('#lang','en')
    for width in (360,390,768,1024):
        page.set_viewport_size({"width":width,"height":844})
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth"),width
        if width<980:
            page.click("#panelToggle")
            assert page.locator("#pairEdit").is_visible()
            page.click("#closePanel")
    page.select_option('#lang','ko')
    page.set_viewport_size({"width":390,"height":844})
    page.click("#panelToggle")
    page.click("#pairReset")
    page.click("#closePanel")
    page.click("#offset")
    page.click("#play")
    page.evaluate("window.scrollTo(0,0)")
    page.screenshot(path="output/mobile-stereo.png")
    page.set_viewport_size({"width":1440,"height":1050})
    page.click('#mono')
    page.wait_for_function('preview!==null')
    for lang in ('ja','en'):
        page.select_option('#lang',lang)
        assert page.locator('html').get_attribute('lang')==lang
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
    page.click("#mono")
    page.wait_for_function('preview!==null')
    assert page.evaluate('!light && document.documentElement.lang==="en"')
    for width in (390,768,1024,1440):
        page.set_viewport_size({'width':width,'height':850})
        page.wait_for_timeout(150)
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth && $("map").height<2400'),width
    page.select_option('#lang','ko')
    assert page.locator('#toolTitle').inner_text().strip()=='공간 음향 스튜디오'
    page.add_init_script("""Object.defineProperty(window,'localStorage',{
        get(){throw new DOMException('Disabled','SecurityError')}
    })""")
    page.set_viewport_size({'width':360,'height':800})
    page.reload()
    page.click("#mono")
    page.wait_for_function('preview!==null')
    assert page.locator('h1:visible').count()==1
    page.screenshot(path="output/touch.png")
    assert page.locator("#camera").bounding_box()["y"] >= page.evaluate('$("map").getBoundingClientRect().bottom') - 1
    # Replay finger motion in CSS pixels, including a staggered pinch release.
    assert page.evaluate("""() => {
      const m=$("map"), r=m.getBoundingClientRect(), before=seat, sx=data.cfg.speaker[0];
      const send=(kind,id,x,y)=>m.dispatchEvent(new PointerEvent("pointer"+kind,{
        pointerType:"touch",pointerId:id,clientX:x+r.left,clientY:y+r.top
      }));
      // Synthetic events do not own native pointer capture.
      m.setPointerCapture=()=>{};
      const [x,y]=sourceXY;
      send("down",1,x,y); send("move",1,x+42,y); send("up",1,x+42,y);
      if(Math.abs(az-(.58-42*.009))>.01 || data.cfg.speaker[0]!==sx || seat!==before) return false;
      $("reverseTouch").click();
      send("down",1,x,y); send("move",1,x+42,y); send("up",1,x+42,y);
      $("reverseTouch").click();
      if(Math.abs(az-.58)>.01)return false;
      send("down",1,80,100); send("down",2,180,100);
      send("move",2,230,100); send("up",2,230,100);
      send("move",1,110,120); send("up",1,110,120);
      if(zoom<1.4 || seat!==before) return false;
      $("home").click();
      send("down",1,2,2); send("up",1,2,2);
      if(seat!==before) return false;
      $("plan").click();
      const [u,v]=sourceXY, pos=data.rows[seat].slice(0,2);
      send("down",1,u,v); send("move",1,u+30,v); send("up",1,u+30,v);
      delete m.setPointerCapture;
      return data.cfg.speaker[0]>sx && pos.every((x,k)=>data.rows[seat][k]===x);
    }""")
    page.wait_for_function("preview!==null")
    page.select_option('#lang','en')
    page.click('#theme')
    assert page.evaluate('!light && document.documentElement.lang==="en"')
    page.add_init_script('window.Worker=undefined')
    page.reload()
    page.click("#mono")
    page.wait_for_function('document.getElementById("error").textContent.length>0')
    assert 'Chrome' in page.locator('#error').inner_text()
    assert not errors and not external,(errors,external)
    browser.close()
    print('Offline tests passed')
