"""Compose the sharing card from the offline simulator. No microphone access."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width":1280, "height":640}, offline=True)
    p.goto(Path("Acoustic-Studio.html").resolve().as_uri())
    p.wait_for_function('stage.view.length===3')
    p.click("#lang")
    p.add_style_tag(content="""
    body {margin:0!important; padding:0!important; background:#07141f}
    body > * {display:none!important}
    #card {display:block!important; position:fixed; inset:0; color:#f2f7fa;
      font-family:Arial,sans-serif; padding:58px 0 0 66px;
      background:radial-gradient(ellipse at 76% 42%,#204963,transparent 58%),#07131f}
    #card::before {content:"";position:absolute;inset:0 0 0 380px;
      background:radial-gradient(#a7c9ec38 1px,transparent 1px) 0 0/22px 22px;
      mask-image:linear-gradient(90deg,transparent,black 45%)}
    #card #map {position:absolute!important;width:822px!important;height:574px!important;
      max-height:none!important;right:-16px;top:30px;background:transparent!important}
    #card b {color:#80f9d3;letter-spacing:4px;font-size:20px}
    #card h1 {font:700 108px/.91 Arial,sans-serif;letter-spacing:-6px;margin:74px 0 32px}
    #card h1 span{color:#85f3d4}
    #card p {color:#c1d4e6;font:400 24px/1.58 system-ui;letter-spacing:-.6px}
    #card aside {display:flex;align-items:center;gap:18px;color:#84e7ce;font:18px monospace;
        position:absolute;bottom:54px;letter-spacing:1px}
    #card aside i {width:44px;height:2px;background:#83f3d0}
    #card small{position:absolute;right:60px;top:58px;font:16px monospace;letter-spacing:3px}
    """)
    p.evaluate("""()=>{
      const card=document.createElement('div');card.id='card';
      card.innerHTML='<b>◢ AETHERION OPEN SOURCE</b><h1>Acoustic<br><span>Studio</span></h1><p>Phone check · 3D room layouts<br>휴대폰으로 측정하고 3D로 배치하기<br>スマホで測定、3Dで配置を比較</p><aside><i></i>acoustic.atrn.ai</aside><small>WEB　/　V26</small>';
      document.body.appendChild(card);card.appendChild($('map'));
      design.items=[{type:9,x:3,y:2,turn:false},{type:8,x:2,y:.18,turn:false}];
      $("rays").checked=true;az=.58;tilt=.59;zoom=1.07;mapView()
    }""")
    p.wait_for_timeout(400)
    p.evaluate("mapView()")
    p.screenshot(path="acoustic-v26.png")
    browser.close()
