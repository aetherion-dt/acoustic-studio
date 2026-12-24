"""Split verified standalone HTML into a small page and on-demand audio."""
from pathlib import Path
import base64
import re
import json

def build():
    html = Path("Acoustic-Studio.html").read_text()
    out = Path("_site")
    out.mkdir(exist_ok=True)
    def split(match):
        name = match[1] + ".flac"
        raw = base64.b64decode(match[2], validate=True)
        assert raw == Path(name).read_bytes()
        (out/name).write_bytes(raw)
        return match[1] + ':{file:"' + name + '"'
    html,count = re.subn(r'(\w+):\{file:"data:audio/flac;base64,([^"]+)"',split,html)
    assert count == 5
    icons = ("favicon.ico", "favicon.svg", "apple-touch-icon.png")
    for name in icons:
        (out/name).write_bytes(Path(name).read_bytes())
    links = "".join(re.findall(r'\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>', Path("index.html").read_text()))
    html,count = re.subn(r'\s*<link rel="icon" type="image/svg[+]xml" href="data:[^>]*>', lambda _: links, html, count=1)
    assert count == 1
    rooms = out / "rooms"
    rooms.mkdir(exist_ok=True)
    source = Path("rooms/index.html")
    assets = [name for name in re.findall(r'<(?:link|script)[^>]* (?:href|src)="([^"]+)"', source.read_text())
              if name.removeprefix("../") not in icons]
    if "campus.js" not in assets:
        raise ValueError("Campus entry point is missing")
    for name in assets:
        if not re.fullmatch(r"[a-zA-Z0-9_-]+[.](?:css|js)", name):
            raise ValueError(f"Unexpected room asset: {name}")
        (rooms / name).write_bytes((source.parent / name).read_bytes())
    # The two pages sit next to each other here. Elsewhere their links name the public address.
    page,count = re.subn(r'href="https://acoustic[.]atrn[.]ai/"', 'href="/"', source.read_text())
    assert count == 1
    (rooms / source.name).write_text(page)
    card = "acoustic-v26.png"
    (out/card).write_bytes(Path(card).read_bytes())
    (out/"app.webmanifest").write_text(json.dumps({
        "name":"Acoustic Studio","short_name":"Acoustic","start_url":"/#measure",
        "display":"standalone","background_color":"#fcfcfa","theme_color":"#fcfcfa",
        "icons":[{"src":"/studio.svg","sizes":"any","type":"image/svg+xml"}]
    }))
    (out/"studio.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#00675f"/><path d="M24 56v16m20-36v56m20-74v92m20-68v44m20-30v16" stroke="#fff" stroke-width="10" stroke-linecap="round"/></svg>')
    html,count = re.subn(r'href="https://acoustic[.]atrn[.]ai/rooms/', 'href="/rooms/', html)
    assert count == 1
    meta = f'''<link rel="manifest" href="/app.webmanifest">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Acoustic Studio · Aetherion Open Source">
  <meta property="og:url" content="https://acoustic.atrn.ai/">
  <meta property="og:image" content="https://acoustic.atrn.ai/{card}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta name="twitter:card" content="summary_large_image">
  <meta property="og:description" content="Pick a seat and see which speaker reaches your ear first. 자리를 눌러 어느 스피커 소리가 먼저 귀에 닿는지 보세요. 席を押すと、どちらのスピーカーの音が先に耳へ届くか分かります。">
  <meta name="description" content="Pick a seat and see which speaker reaches your ear first. 자리를 눌러 어느 스피커 소리가 먼저 귀에 닿는지 보세요. 席を押すと、どちらのスピーカーの音が先に耳へ届くか分かります。">'''
    (out/"index.html").write_text(html.replace("</title>", "</title>\n  "+meta, 1))

if __name__ == "__main__":
    build()
