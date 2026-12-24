"""Build a local, self-contained HTML file after simulate.py."""
import base64
import json
import re
from pathlib import Path
import numpy as np

out = Path('output')
data = json.loads((out/'map.json').read_text())
data['spectra'] = []
raw = {s:base64.b64encode(np.load(out/f'dry-{s}.npy').astype('<f4')).decode()
       for s in ('clap','guitar')}
worker = json.dumps(Path('acoustic-worker.js').read_text())
bundle = f'const offlineData={json.dumps(data)},rawDry={json.dumps(raw)},workerSource={worker};'
bundle += """
const queue=new Map()
let count=0
let engine
try {
 const url=URL.createObjectURL(new Blob([workerSource],{type:'text/javascript'}))
 engine=new Worker(url)
 URL.revokeObjectURL(url)
} catch { engine=null }
if(engine){
engine.onmessage=({data})=>{queue.get(data.id)?.resolve(data);queue.delete(data.id)}
engine.onerror=()=>{engine=null;for(const task of queue.values())task.reject(Error('Worker error'));queue.clear()}
}
function localRender(indices,all){
 if(!engine)return Promise.reject(Error('Worker unavailable'))
 const id=++count,sound=$('sound').value
 return new Promise((resolve,reject)=>{
  queue.set(id,{resolve,reject})
  engine.postMessage({id,all,sound,raw:all?null:rawDry[sound],cfg:data.cfg,freqs:data.freqs,
   points:indices.map(i=>[...data.rows[i].slice(0,2),data.cfg.ear])})
 })
}
"""
html = Path('index.html').read_text()
# A single file has no neighbours, so its tab icon travels inside it.
icon = base64.b64encode(Path('favicon.svg').read_bytes()).decode()
html,count = re.subn(r'(?:\s*<link rel="(?:icon|apple-touch-icon)"[^>]*>)+',
    '\n  <link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,'+icon+'">',html,count=1)
assert count == 1
html = html.replace('<html lang="ko">','<html lang="ko">\n<!--\n'+Path('LICENSE').read_text()+'-->')
for name in ['ja','editor','spatial','three.min','scene','design','listening','pro','repeat','quick','floor','studio','first']:
    script = (bundle if name=='editor' else '') + Path(name+'.js').read_text()
    if name == 'listening':
        for key in ('canon','jazz','voice','strings','snare'):
            filename = key + '.flac'
            recording = base64.b64encode(Path(filename).read_bytes()).decode()
            script = script.replace(json.dumps(filename), '"data:audio/flac;base64,' + recording + '"')
    html = html.replace(f'<script src="{name}.js"></script>',f'<script>{script}</script>')
(out/'Acoustic-Studio.html').write_text(html)
