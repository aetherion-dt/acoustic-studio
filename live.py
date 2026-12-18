"""Local six-order image source preview. No files are written during editing."""
import base64
import io
import threading
import numpy as np
import pyroomacoustics as pra
from scipy.io.wavfile import write
from scipy.signal import fftconvolve

lock = threading.Lock()
FS = 24000
freq = np.geomspace(80, 10000, 181)
lo, hi = [np.searchsorted(np.fft.rfftfreq(8192, 1/FS), freq*2**k)
          for k in (-1/12, 1/12)]


def wav(samples):
    buf = io.BytesIO()
    write(buf, FS, samples)
    return base64.b64encode(buf.getvalue()).decode()


def compute(payload):
    cfg = payload['cfg']
    size = np.asarray(cfg['size'], float)
    src = np.asarray(cfg['speaker'], float)
    alpha = np.asarray(cfg['alpha'], float)
    points = np.asarray(payload['points'], float)
    sound = payload['sound']
    if (size.shape != (3,) or src.shape != (3,) or alpha.shape != (6,)
            or not np.all((size >= [3,3,2.2]) & (size <= [10,9,5]))
            or not np.all((src > 0) & (src < size))
            or not np.all((alpha >= 0) & (alpha < 1))
            or points.ndim != 2 or points.shape[1] != 3 or not 1 <= len(points) <= 2000
            or not np.all((points > 0) & (points < size))
            or not np.all(np.linalg.norm(points-src,axis=1) >= .5)
            or sound not in ('clap','guitar')):
        raise ValueError()
    names = 'west east south north floor ceiling'.split()
    with lock:
        room = pra.ShoeBox(size, fs=FS, max_order=6,
                           materials=pra.make_materials(**dict(zip(names,alpha))))
        room.add_source(src)
        room.add_microphone_array(points.T)
        room.compute_rir()
    spectra = []
    for p, (ir,) in zip(points,room.rir):
        power = abs(np.fft.rfft(ir,8192)*np.linalg.norm(p-src))**2
        sums = np.r_[0,np.cumsum(power)]
        db = 10*np.log10(np.maximum((sums[hi]-sums[lo])/(hi-lo),1e-12))
        spectra.append(db.round(3).tolist())
    if payload.get('all'):
        return dict(spectra=spectra)
    ir = room.rir[0][0]
    dry = np.load(f'output/dry-{sound}.npy')
    wet = fftconvolve(dry,ir)[:len(dry)]
    wet *= min(.035/np.sqrt(np.mean(wet**2)), .995/np.max(abs(wet)))
    return dict(spectra=spectra,ir=wav(ir.astype('float32')),
                audio=wav(np.rint(wet*32767).astype('int16')))
