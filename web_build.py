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
    (out/"index.html").write_text(html)

if __name__ == "__main__":
    build()
