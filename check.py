"""Run both test suites using the local demo or a temporary loopback server."""
from pathlib import Path
import base64
import json
import re
import numpy as np
import subprocess
import sys
import time
from urllib.request import urlopen
from urllib.error import HTTPError, URLError


def run(script):
    subprocess.run([sys.executable,script],check=True)


def ready():
    try:
        with urlopen('http://127.0.0.1:8742/',timeout=2) as response:
            if response.read()!=Path('index.html').read_bytes():
                raise RuntimeError('Port 8742 is serving a different page')
            return True
    except HTTPError:
        raise
    except URLError:
        return False


run('simulate.py')
run('portable.py')
release = Path('Acoustic-Studio.html').read_bytes()
assert b'MIT License' in release
# Scientific libraries can round a grid score or sample differently on ARM and x86.
# Keep code and layout byte-identical and compare just the numeric payloads with tolerance.
def split_bundle(blob):
    head, body = blob.split(b"const offlineData=", 1)
    model, body = body.split(b",workerSource=", 1)
    sound = rb'rawArrived[(]"([a-z]+)","([^"]+)"[)]'
    audio = dict(re.findall(sound, body))
    assert audio
    return head, re.sub(sound, b"", body), json.loads(model), audio


h1, t1, m1, a1 = split_bundle(release)
h2, t2, m2, a2 = split_bundle(Path("output/Acoustic-Studio.html").read_bytes())
assert (h1,t1)==(h2,t2), "Rebuild the release HTML"
for key in ("rows", "freqs"):
    np.testing.assert_allclose(m1.pop(key), m2.pop(key), rtol=1e-6, atol=1e-5)
assert m1==m2 and a1.keys()==a2.keys()
for key in a1:
    x,y = (np.frombuffer(base64.b64decode(a[key]),dtype="<f4") for a in (a1,a2))
    np.testing.assert_allclose(x,y,rtol=1e-6,atol=1e-7)

server = None
try:
    if not ready():
        server = subprocess.Popen([sys.executable,'serve.py'])
        for _ in range(100):
            if ready():
                break
            time.sleep(.1)
        else:
            raise RuntimeError('Local server unavailable')
    run('verify.py')
    run('verify_portable.py')
finally:
    if server:
        server.terminate()
        server.wait()
run('verify_pro.py')
run('verify_floor.py')
run('verify_quick.py')
# The hosted copy is what first-time visitors open.
run('web_build.py')
run('verify_first.py')
