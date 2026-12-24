"""Compose the sharing card from the first screen of the offline simulator. No microphone access."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 1280, "height": 640}, device_scale_factor=2, offline=True, locale="en-US")
    p.goto(Path("Acoustic-Studio.html").resolve().as_uri())
    p.wait_for_function("seat != null && stage.view.length === 3")
    p.click("#offset")
    p.wait_for_function("slow.at > 10.4 && !document.querySelector('.arrival output').textContent.includes('…')")
    p.wait_for_timeout(300)
    p.add_style_tag(content="""
    body {margin:0!important; padding:0!important; max-width:none}
    body > * {display:none!important}
    #card {display:grid!important; position:fixed; inset:0; grid-template-columns:1fr 552px; background:var(--paper)}
    #card > div {display:flex; flex-direction:column; padding:52px 40px 48px 60px}
    #card b {font-size:32px; line-height:1.2; letter-spacing:-.02em}
    #card small {font-size:21px; line-height:1.4}
    #card h1 {font-size:52px; line-height:1.14; letter-spacing:-.03em; margin:42px 0 26px; text-wrap:balance}
    #card p {font-size:24px; line-height:1.5; color:var(--muted)}
    #card footer {margin-top:auto; display:flex; justify-content:space-between; align-items:baseline}
    #card footer em {font-size:25px; font-weight:700}
    #card #map {width:368px!important; height:426.7px!important; max-height:none!important; min-height:0!important;
      transform:scale(1.5); transform-origin:0 0; border:0; border-radius:0; background:var(--stage)}
    """)
    p.evaluate("""() => {
      const card = document.createElement("div");
      card.id = "card";
      card.dataset.local = "";
      card.innerHTML = `<div><b>Acoustic Studio</b><small>Aetherion Open Source</small>
        <h1>${document.querySelector("#ask h1 .en").textContent}</h1>
        <p lang="ko">${document.querySelector("#ask h1 .ko").textContent}</p>
        <p lang="ja">${document.querySelector("#ask h1 .ja").textContent}</p>
        <footer><em>acoustic.atrn.ai</em><small>Simplified model · not measured</small></footer></div>`;
      document.body.append(card);
      card.append($("map"));
      mapView();
    }""")
    p.wait_for_timeout(500)
    p.evaluate("mapView()")
    p.screenshot(path="acoustic-v26.png", scale="css")
    browser.close()
