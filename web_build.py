"""Split verified standalone HTML into a small page and on-demand audio."""
from pathlib import Path
import base64
import re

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
    card = "acoustic-v26.png"
    (out/card).write_bytes(Path(card).read_bytes())
    meta = f'''<meta property="og:type" content="website">
  <meta property="og:title" content="Acoustic Studio · Aetherion Labs">
  <meta property="og:url" content="https://acoustic.atrn.ai/">
  <meta property="og:image" content="https://acoustic.atrn.ai/{card}">
  <meta property="og:image:width" content="1280">
  <meta property="og:image:height" content="640">
  <meta name="twitter:card" content="summary_large_image">
  <meta property="og:description" content="Compare room decay by phone and test stereo layouts in 3D. 휴대폰으로 울림을 비교하세요. スマホで響きを比較できます。">'''
    (out/"index.html").write_text(html.replace("</title>", "</title>\n  "+meta, 1))

if __name__ == "__main__":
    build()
