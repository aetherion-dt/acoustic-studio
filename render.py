import json, os, subprocess
from pathlib import Path
from scipy.io.wavfile import read, write
import numpy as np
os.environ['PLAYWRIGHT_BROWSERS_PATH']=str(Path('.venv/browser').resolve())
from playwright.sync_api import sync_playwright

a,b=json.loads(Path('output/map.json').read_text())['ab']
clips=[read(f'output/{name}{i}.wav')[1] for name in ['guitar','clap'] for i in [a,b]]
write('output/track.wav',24000,np.concatenate(clips))
with sync_playwright() as p:
    browser=p.chromium.launch(channel="chrome",args=["--disable-gpu"])
    page=browser.new_page(viewport={'width':450,'height':800},device_scale_factor=2)
    errors=[]
    page.on('pageerror',lambda e:print(e,flush=True) or errors.append(str(e)))
    page.goto('http://127.0.0.1:8742/?lang=ko#tools')
    page.click('#mono')
    page.wait_for_selector('#a.on', timeout=3000)

    page.click('#play')
    page.wait_for_function('node && ctx.state==="running"')
    page.click('#b')
    page.wait_for_function('seat===data.ab[1]')
    page.click('#map')
    assert page.evaluate('!data.ab.includes(seat)')
    page.select_option('#sound','clap')
    page.wait_for_timeout(350)
    page.click('#play')
    assert not errors,errors
    page.click('#reset')
    page.add_style_tag(content="""nav .tools,.tools,#editor,#camera,#scene .row small:last-child,.stats + .row,section:nth-child(n+3),.pair,#compare,button,section>small,body>footer{display:none}
    body{padding:0 20px}header{padding:24px 0}nav{margin:26px 0}h1{font-size:30px;margin-bottom:12px}
    #map{height:320px;min-height:320px}#scene .stats{grid-template-columns:repeat(4,1fr);gap:6px}#scene .stats strong{font-size:18px}section{padding:16px}.stats small{font-size:10px}.stats{grid-template-columns:repeat(4,1fr);margin:12px 0 0;border-bottom:none;padding:16px 0 0}
    #chart{height:120px}main{gap:12px}#read,section footer{display:none}
    body.blind main{display:none}#wave{display:none}body.blind #wave{display:block;margin:50px 0}
    #caption{font-size:13px;color:#a0adc3;text-align:center;margin:15px 0}
    #progress{background:#82f2d5;height:3px;margin-bottom:16px}""")
    page.evaluate("""()=>{
      document.querySelector('main').insertAdjacentHTML('beforebegin','<div id="progress"></div><canvas id="wave" width="820" height="690"></canvas>')
      document.body.insertAdjacentHTML('beforeend','<div id="caption"></div>')
    }""")
    proc=subprocess.Popen('ffmpeg -loglevel error -y -framerate 12 -f image2pipe -i - -i output/track.wav -threads 2 -c:v libx264 -preset veryfast -pix_fmt yuv420p -c:a aac -movflags +faststart output/short.mp4'.split(),stdin=subprocess.PIPE)
    for f in range(192):
        j=f//48
        start=(f%48)*2000
        wave=np.resize(np.roll(clips[j],-start),8500).reshape(85,100)
        wave=(np.max(abs(wave),axis=1)/5000).clip(0,1).tolist()
        page.evaluate("""([j,f,wave])=>{
        document.body.classList.toggle('blind',j<2)
        document.querySelector('h1').textContent=['같은 스피커, 같은 음악','의자만 옮겼습니다','A · 강한 반사','B · 약한 반사'][j]
        $('room').textContent=j<2?'헤드폰으로 들어보세요  /  기타 · 합성음':'같은 박수 · 1차 반사 경로 · 시간 확대'
        $('progress').style.width=(f%48+1)*100/48+'%'
        $('caption').textContent=j<2?'같은 RMS로 맞춘 두 자리의 소리':'직접음 대비 반사 에너지 · 가상 실험'
        if(j<2){
          const g=$('wave').getContext('2d')
          g.clearRect(0,0,820,690)
          g.fillStyle=j?'#ffc277':'#82f2d5'
          g.font='bold 144px system-ui';g.textAlign='center';g.fillText(j?'B':'A',410,174)
          wave.forEach((v,k)=>g.fillRect(30+k*9,446-v*200,6,6+400*v))
        }else{
          az=.3+.012*(f-96);show(data.ab[j%2]);mapView((f%24)*1.2)
        }
        }""",[j,f,wave])
        if f==107: page.screenshot(path='output/cover.png')
        proc.stdin.write(page.screenshot(type='jpeg',quality=93))
    proc.stdin.close()
    assert proc.wait()==0
    browser.close()
