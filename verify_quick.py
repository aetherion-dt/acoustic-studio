"""Touch checks for phone-only acoustic reports."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    wk = bool(os.getenv("USE_WEBKIT"))
    browser = pw.webkit.launch() if wk else pw.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=browser.new_page(**pw.devices['iPhone 13'],locale='ko-KR')
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path('Acoustic-Studio.html').resolve().as_uri()+'#tools')
    p.wait_for_function('stage.view.length===3')
    assert p.evaluate("""()=>{
      const y=new Float32Array(4400).fill(.001);
      if(inputCheck(y,1000,.001).reason!=="weak")return false;
      y.fill(.05,500,3300);
      return !inputCheck(y,1000,.05).reason&&inputCheck(y,1000,1).reason==="clip";
    }""")
    assert p.evaluate("""()=>{
      const run=tail=>({tail,quality:{margin:21},bands:[500]});
      const test=a=>consensus(a.map(run));
      return !test([-8,-8,-15])&&test([-8,-8,-15,-8]).value===-8&&
        !test([-8,-8,-15,-15])&&!test([null,null,null,-7,-7,-7]);
    }""")
    # Delayed synthetic sweep with two discrete reflections, no hardware.
    responses=p.evaluate("""()=>{
   const out=[];
   for(const fs of [44100,48000]){
     const x=sweep(fs),y=new Float32Array(fs*4.4);
     for(let i=0;i<x.length;i++)for(const [delay,g] of [[.4,1],[.44,.35],[.52,.12]])y[i+Math.round(delay*fs)]+=g*x[i];
     const {ir,lag}=deconvolve(x,y,fs,true);
     out.push([fs,lag/fs,tailSample(ir,fs),sweepCoverage(x,y,fs,lag,inputCheck(y,fs,.05))])
   }
   return out;
 }""")
    for fs,lag,ratio,coverage in responses:
        assert abs(lag-.4)<1/fs and abs(ratio+13.56)<.05 and len(coverage)==5
    p.tap('[data-tab="4"]')
    for _ in range(3):
        p.tap('#phoneLang')
    assert p.evaluate("document.querySelector('#phoneCard').scrollWidth<=document.querySelector('#phoneCard').clientWidth+1")
    # Until there is news the strip at the bottom stays away from the start button.
    assert not p.is_visible('#autoPanel')
    p.tap('#externalMode')
    assert p.inner_text('#micStatus')
    p.tap('#quickMode')
    assert not p.is_visible('#autoPanel')
    p.screenshot(path="output/phone-ready.png",scale="css")
    # Without a microphone the reason stays on screen with the start button, and names no browser.
    for name,part in (("NotAllowedError","사이트 설정"),("NotFoundError","찾지 못했습니다")):
        p.evaluate("""name=>Object.defineProperty(navigator,"mediaDevices",{configurable:true,
          value:{getUserMedia:async()=>{throw new DOMException("",name)}}})""",name)
        p.tap('#quickStart')
        p.wait_for_function('!lab.measuring')
        assert part in p.inner_text('#micStatus') and "Safari" not in p.inner_text('#micStatus')
        assert p.evaluate("""()=>["quickStart","micStatus"].every(id=>{
          const r=$(id).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})""")
    p.evaluate("$('micStatus').textContent='';$('lab').scrollTop=0")
    assert p.is_visible('#quickStart') and not p.is_visible('#beginSweep')
    assert p.evaluate("""()=>{
      const ir=Float32Array.from({length:550},(_,i)=>Math.exp(-i/60));
      const tail=tailSample(ir,1000);
      return tail<0&&!phoneSummary([{tail},{tail},{tail:tail+5}])&&
        !phoneSummary([{tail},{tail},{tail:null}])&&phoneSummary([{tail},{tail},{tail}]).spread===0;
    }""")
    p.screenshot(path="output/quick.png",scale="css")
    p.evaluate("phoneReport({value:-8,spread:1,processing:'Test'})")
    for i in range(5):
        p.tap(f'[data-use="{i}"]')
        assert p.locator(f'[data-use="{i}"]').get_attribute('aria-pressed')=='true'
    assert '8.0' in p.inner_text('#phoneResult')
    p.tap('#pinPhone')
    p.evaluate("phoneReport({value:-12,spread:.5,processing:'Test'})")
    assert len(p.locator('#phoneResult > .tailRow').all())==2
    assert '빨리' in p.inner_text('#phoneResult') or 'Faster' in p.inner_text('#phoneResult')
    p.locator('#phoneResult').evaluate('el=>el.scrollIntoView({block:"center"})')
    p.screenshot(path="output/report.png",scale="css")
    assert p.evaluate("""()=>{
      const v=tailPrediction(roomEstimates().rt/1.27);
      const sample=phoneSummary([v,v,v].map(tail=>({tail,processing:'AEC OFF'})));
      if(fitDecay({...sample,processing:'AGC ON'})||fitDecay({...sample,spread:3}))return false;
      phoneReport(sample);
      return !!fitDecay(sample);
    }""")
    p.tap('#twinFit summary')
    p.tap('#toggleTwin')
    assert p.evaluate('adjustedDecay(1)<1')
    p.tap('#toggleTwin')
    assert p.evaluate('adjustedDecay(1)===1')
    p.evaluate("""()=>{
      lab.phone={value:-9,spread:.3,processing:'AEC OFF · AGC OFF · NS OFF',fs:48000};
      phoneReport(lab.phone);
    }""")
    p.tap('#saveLocal')
    assert p.evaluate("readHistory().length===1")
    p.tap('#archive summary')
    p.tap('[data-baseline="0"]')
    assert p.evaluate("lab.phoneRef.value===-9")
    p.evaluate("phoneReport({...lab.phone,fs:44100})")
    assert "달라" in p.inner_text('#phoneResult h2') or "changed" in p.inner_text('#phoneResult h2')
    p.tap('#archive summary')
    p.once("dialog",lambda dialog:dialog.accept())
    p.tap('[data-delete="0"]')
    assert p.evaluate("readHistory().length===0&&!lab.phoneRef")
    p.tap('#archive summary')
    p.tap('#spotMap summary')
    for count in [3,5,9]:
        p.tap(f'[data-grid="{count}"]')
        assert p.locator('#pickSpot circle').count()==count
    p.tap('[data-grid="0"]')
    p.tap('#pickSpot')
    assert p.is_enabled('#scanSpot')
    p.evaluate("""()=>{
      lab.spots=[{q:[1,1],value:-6,spread:.4},{q:[4,3],value:-11,spread:.5}];
      phoneSpots();
    }""")
    assert '2' in p.inner_text('#spotAdvice')
    p.locator('#spotMap').evaluate('el=>el.scrollIntoView({block:"center"})')
    p.screenshot(path='output/spots.png',scale='css')
    p.tap('#viewSpots')
    assert p.evaluate("lab.showSpots&&iso&&!$('lab').open")
    p.tap('[data-tab="4"]')
    p.tap('#spotMap summary')
    p.tap('#clearSpots')
    p.tap('#pickSpot')
    if not wk:
        # Simulated early and late echoes routed to a virtual microphone only.
        p.evaluate("""async()=>{
          ctx??=new AudioContext();
          const cable=ctx.createMediaStreamDestination();
          Object.defineProperty(navigator,"mediaDevices",{value:{getUserMedia:async()=>cable.stream}});
          window.phoneTrack=cable.stream.getAudioTracks()[0];
          window.pulses=0;
          const connect=AudioBufferSourceNode.prototype.connect;
          AudioBufferSourceNode.prototype.connect=function(){
            window.pulses++;
            for(const [seconds,level] of [[0,1],[.04,.4],[.12,.16]]){
              const delay=ctx.createDelay(),gain=ctx.createGain();
              delay.delayTime.value=seconds;gain.gain.value=level;
              connect.call(this,delay);delay.connect(gain);gain.connect(cable);
            }
          };
        }""")
        p.tap('#scanSpot')
        p.wait_for_function('!lab.measuring',timeout=42000)
        assert p.evaluate("lab.spots.length===1 && pulses===3 && phoneTrack.readyState==='ended' && !!lab.phone"),p.inner_text('#micStatus')

    p.tap('#labClose')
    p.tap('#task02')
    assert p.evaluate("design.candidates>0&&!!design.compare")
    # The drawing and the A/B switch share the screen, and the moves are told from the seat.
    p.tap('#rigB')
    assert p.evaluate("""()=>[$("map"),$("rigB")].every(el=>{
      const r=el.getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})""")
    assert '앞으로 111 cm · 오른쪽으로 100 cm' in p.inner_text('#moveList')
    assert '오른쪽 벽 · 스피커 뒤 벽에서 2.30 m' in p.inner_text('#panelPreview')
    p.tap('#rigA')
    p.tap('[data-goal="1"]')
    short=p.evaluate("design.distance")
    p.tap('[data-goal="2"]')
    assert p.evaluate("design.distance")>=short-.001
    p.locator('#proposal').evaluate("el=>el.scrollIntoView({block:'start'})")
    p.wait_for_timeout(400)
    p.screenshot(path='output/optimizer.png',scale='css')
    p.tap('#tryPanel')
    assert p.evaluate('design.items.at(-1).type===5')
    p.tap('#undoOpt')
    assert p.evaluate('!design.items.length')
    assert not errors, errors
    browser.close()
