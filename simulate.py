import json
from pathlib import Path
import numpy as np
import pyroomacoustics as pra
from scipy.io.wavfile import write
from scipy.signal import fftconvolve

out = Path('output')
out.mkdir(exist_ok=True)
cfg = json.loads(Path('room.json').read_text())
size, src = map(np.array, (cfg['size'], cfg['speaker']))
fs = 24000
points = np.array([[x/5,y/5,cfg['ear']] for y in range(2,int(size[1]*5)-1)
                   for x in range(2,int(size[0]*5)-1)
                   if np.linalg.norm(src[:2]-[x/5,y/5]) >= 1])
assert np.all((src>0)&(src<size)) and 0 < cfg['ear'] < size[2]

def model(alpha, order):
    materials = pra.make_materials(**{k:cfg.get(k,alpha) for k in
                                     'west east south north floor ceiling'.split()})
    room = pra.ShoeBox(size, fs=fs, materials=materials, max_order=order)
    room.add_source(src)
    room.add_microphone_array(points.T)
    room.image_source_model()
    if order == 0: return (room,)
    s = room.sources[0]
    d = np.linalg.norm(points[:,:,None]-s.images,axis=1)
    direct = d[:,s.orders==0].ravel()
    first = s.orders==1
    ratio = ((s.damping[0,first]/d[:,first])**2).sum(axis=1)*direct**2
    return room,10*np.log10(ratio),direct,d[:,first].min(axis=1)

room,score,d,r = model(cfg['walls'],6)
ab = [int(score.argmax()),int(score.argmin())]
for a in [cfg['walls'],0.15,0.65]:
    v = model(a,1)[1]
    print(a,[(points[i,:2].tolist(),round(float(v[i]),3)) for i in [v.argmax(),v.argmin()]])
# Specular path has normal component equal to the sum of wall offsets.
expected = np.linalg.norm(points-src,axis=1)
paths = [np.sqrt(expected**2+4*abs(points[:,j]-w)*abs(src[j]-w))
         for j in range(3) for w in (0,size[j])]
assert np.allclose(d,expected) and np.allclose(r,np.min(paths,axis=0))
room.compute_rir()
rng = np.random.default_rng(23)
t = np.arange(fs*4)/fs
guitar, clap = np.zeros_like(t),np.zeros_like(t)
for i,f in enumerate([110,164.81,220,261.63,329.63,440,392,329.63]):
    u = np.maximum(t-i*.445,0)
    for h in range(1,24):
        guitar += (1-np.exp(-900*u))*np.exp(-(2.7+h*.55)*u)*np.sin(
            2*np.pi*f*h*(1+.00002*h*h)*u+rng.uniform(-3,3))/h**.9
for start in [.15,1.08,2.01,2.94]:
    u = t-start
    clap += rng.normal(size=len(t))*np.exp(-65*abs(u))*(u>=0)
for sound in (guitar,clap):
    sound[-2400:] *= np.linspace(1,0,2400)

for name, sound in [("guitar",guitar),("clap",clap)]:
    sound.astype("<f4").tofile(out/f"dry-{name}.f32")
    np.save(out/f"dry-{name}.npy",sound)

rows = []
analysis = []
freqs = np.geomspace(80, 10000, 181)
bins = np.fft.rfftfreq(8192,1/fs)
errors = []
direct_room = model(cfg['walls'],0)[0]
direct_room.compute_rir()
first_room = model(cfg['walls'],1)[0]
first_room.compute_rir()
for i,p in enumerate(points):
    ir = room.rir[i][0]
    dry = direct_room.rir[i][0]
    reflected = first_room.rir[i][0].copy()
    reflected[:len(dry)] -= dry
    for distance,signal in [(expected[i],dry),(min(path[i] for path in paths),reflected)]:
        sample = distance*fs/343+40
        start = round(sample)-2
        errors.append(abs(start+np.argmax(abs(signal[start:start+5]))-sample))
        assert np.max(abs(signal[start:start+5])) > .001
    # Smooth power over one sixth of an octave, relative to direct gain.
    power = abs(np.fft.rfft(ir,8192)*d[i])**2
    cumulative = np.r_[0, np.cumsum(power)]
    lo, hi = [np.searchsorted(bins,freqs*2**k) for k in (-1/12,1/12)]
    spectrum = 10*np.log10(np.maximum((cumulative[hi]-cumulative[lo])/(hi-lo),1e-12))
    assert np.isfinite(spectrum).all() and len(ir)<=8192
    analysis.append(spectrum.round(3).tolist())
    write(out/f'ir{i}.wav',fs,ir.astype('float32'))
    np.save(out/f'ir{i}.npy',ir)
    rows.append([*p[:2],score[i],1000*(r[i]-d[i])/343])
    for name,sound in [('guitar',guitar),('clap',clap)]:
        wet = fftconvolve(sound,ir)[:len(t)]
        pcm = np.rint(wet*.035/np.sqrt(np.mean(wet**2))*32767)
        assert abs(pcm).max()<32767 and abs(np.sqrt(np.mean(pcm**2))-1146.845)<.1
        write(out/f'{name}{i}.wav',fs,pcm.astype('int16'))
assert max(errors)<=1
print(len(rows),ab,max(errors))
(out/'map.json').write_text(json.dumps(dict(cfg=cfg,rows=rows,ab=ab,freqs=freqs.tolist(),spectra=analysis)))
