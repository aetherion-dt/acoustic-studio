"""Render the repository card from the bundled demo in desktop Chrome."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--disable-gpu"])
    page = browser.new_page(viewport={"width":1280, "height":640}, offline=True)
    page.goto(Path("Acoustic-Studio.html").resolve().as_uri())
    page.wait_for_function("preview !== null")
    page.add_style_tag(content="""
    body {margin:0; padding:0; height:640px; overflow:hidden;
      background:radial-gradient(ellipse at 74% 44%,#1c3952,transparent 60%),#081321}
    body > * {display:none!important}
    #card {display:block!important; position:absolute; inset:0; color:#f5fbff;
      font-family:Arial,sans-serif; padding:66px 0 0 78px}
    #card::before {content:"";position:absolute;inset:0 0 0 520px;
      background:radial-gradient(#a7c9ec35 1px,transparent 1px) 0 0/22px 22px;
      mask-image:linear-gradient(90deg,transparent,black 45%)}
    #card #map {position:absolute; width:720px; height:570px; right:14px; top:36px}
    #card b {color:#80f9d3;letter-spacing:6px;font-size:22px}
    #card h1 {font:700 105px/.93 Arial,sans-serif;letter-spacing:-6px;margin:70px 0 29px}
    #card p {color:#c1d4e6;font:400 31px/1.4 Arial;letter-spacing:-.7px}
    #card aside {display:flex;align-items:center;gap:16px;color:#84e7ce;font:17px monospace;
        position:absolute;bottom:60px;letter-spacing:2px}
    #card aside div {width:56px;height:3px;background:#83f3d0}
    """)
    page.evaluate("""()=>{
      const card=document.createElement('div');card.id='card'
      card.innerHTML='<b>◢ AETHERION</b><h1>Acoustic<br>Studio</h1><p>Move the chair. Hear the room.</p><aside><div></div>3D ROOM SIMULATOR</aside>'
      document.body.appendChild(card);card.appendChild($('map'))
      az=.62; tilt=.56; zoom=.99; mapView()
    }""")
    page.screenshot(path="docs/social-preview.png")
    browser.close()
