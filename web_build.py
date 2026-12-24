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
    assets = [name for name in re.findall(r'(?:href|src)="([^"]+)"', source.read_text())
              if name.removeprefix("../") not in icons]
    if "campus.js" not in assets:
        raise ValueError("Campus entry point is missing")
    for name in assets:
        if not re.fullmatch(r"[a-zA-Z0-9_-]+[.](?:css|js)", name):
            raise ValueError(f"Unexpected room asset: {name}")
        (rooms / name).write_bytes((source.parent / name).read_bytes())
    guide = Path("web-guide.html").read_text()
    def guided(page, name):
        if page.count("<header>") != 1:
            raise ValueError(f"Expected one header in {name}")
        return page.replace("<header>", guide.replace("__PAGE__", name) + "<header>", 1)
    (rooms / source.name).write_text(guided(source.read_text(), "rooms"))
    html = guided(html, "studio")
    card = "acoustic-v26.png"
    (out/card).write_bytes(Path(card).read_bytes())
    (out/"app.webmanifest").write_text(json.dumps({
        "name":"Acoustic Studio","short_name":"Acoustic","start_url":"/#measure",
        "display":"standalone","background_color":"#0b1930","theme_color":"#0b1930",
        "icons":[{"src":"/studio.svg","sizes":"any","type":"image/svg+xml"}]
    }))
    (out/"studio.svg").write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#0b1930"/><path d="M24 56v16m20-36v56m20-74v92m20-68v44m20-30v16" stroke="#63eed0" stroke-width="10" stroke-linecap="round"/></svg>')
    for name in ("listen-start.css", "listen-start.js"):
        (out/name).write_bytes(Path(name).read_bytes())
    html = html.replace("</title>", '</title><link rel="stylesheet" href="listen-start.css">', 1)
    html = html.replace("</html>", '<script src="listen-start.js"></script></html>', 1)
    meta = f'''<link rel="manifest" href="/app.webmanifest">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta property="og:type" content="website">
  <meta property="og:title" content="Acoustic Studio · Aetherion Open Source">
  <meta property="og:url" content="https://acoustic.atrn.ai/">
  <meta property="og:image" content="https://acoustic.atrn.ai/{card}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta name="twitter:card" content="summary_large_image">
  <meta property="og:description" content="Compare room decay by phone and test stereo layouts in 3D. 휴대폰으로 울림을 비교하세요. スマホで響きを比較できます。">'''
    (out/"index.html").write_text(html.replace("</title>", "</title>\n  "+meta, 1))

if __name__ == "__main__":
    build()
