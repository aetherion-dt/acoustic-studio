"""Run in project root with .venv/bin/python validate_response.py. No mic or playback."""
import base64, csv, io, urllib.request
from pathlib import Path
import numpy as np
from scipy.io import wavfile
from scipy.signal import fftconvolve,resample_poly
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
out=root/'output'
out.mkdir(exist_ok=True)
paths={'Genesis':'genesis-6-studio-live-room-drum-set/b-format/kick_ir.wav',
       'Terry':'terrys-typing-room/mono/terrys_typing_omni.wav'}
cache={}
def real(name,fs):
    url='https://webfiles.york.ac.uk/OPENAIR/IRs/'+paths[name]
    if name not in cache:
        with urllib.request.urlopen(url,timeout=30) as response:
            cache[name]=wavfile.read(io.BytesIO(response.read()))
    rate,x=cache[name]
    if x.ndim>1:x=x[:,0]
    x=x.astype(float)
    return resample_poly(x/np.linalg.norm(x),fs,rate)
def encode(x):return base64.b64encode(x.astype('<f4').tobytes()).decode()
def refmetrics(h,fs):
    e=np.cumsum((h*h)[::-1])[::-1]
    def c(ms):
        late=e[round(ms*fs/1000)]
        return 10*np.log10((e[0]-late)/late) if late>0 else None
    return [6*np.argmax(e<=e[0]*.1)/fs,c(50),c(80)]
centres=[50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000]
def bands(f,a):
    return np.array([10*np.log10(a[(f>=fc/2**(1/6))&(f<fc*2**(1/6))].mean()) for fc in centres])
def test(p,fs,x,name,h,snr):
    # Compare against full reference beginning at first arrival above -20 dB.
    start=np.flatnonzero(abs(h)>.1*abs(h).max())[0]
    ref=h[start:]
    y=np.zeros(round(fs*4.4))
    delay=round(fs*.40)
    z=fftconvolve(x,h)[:len(y)-delay]
    y[delay:delay+len(z)]=z*.32/abs(z).max()
    if snr:y+=np.random.default_rng(150).normal(size=len(y))*np.sqrt(np.mean(y[delay:delay+len(x)]**2))*10**(-snr/20)
    rows,stats=p.evaluate("""([raw,fs])=>{
        const y=new Float32Array(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer);
        const {ir:h,response}=deconvolve(sweep(fs),y,fs,true), rows=curveFromIR(response,fs), fn=relativeCurve(rows);
        return [rows.map(([f])=>[f,fn(f)]),decayStats(h,fs)];
    }""",[encode(y),fs])
    f,v=np.array(rows).T
    freq=np.fft.rfftfreq(len(ref),1/fs)
    power=abs(np.fft.rfft(ref))**2
    err=bands(f,10**(v/10))-bands(freq,power)
    err-=err[6:16].mean()
    true=refmetrics(ref,fs) if name in paths else [None]*3
    result=[stats[key] for key in ('edt','c50','c80')] if name in paths else [None]*3
    return [name,fs,snr or 'clean',round(np.mean(abs(err)),3),round(max(abs(err)),3),centres[np.argmax(abs(err))],*[round(s,3) if s is not None else '' for s in true+result],*np.round(err,3)]
with sync_playwright() as pw, (out/'v151-results.csv').open('w',newline='') as file:
    b=pw.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=b.new_page(offline=True)
    p.goto((root/'Acoustic-Studio.html').as_uri())
    w=csv.writer(file)
    w.writerow(['source','Hz','SNR_dB','MAE_dB','max_abs_dB','worst_Hz','ref_EDT_s','ref_C50_dB','ref_C80_dB','V15_EDT_s','V15_C50_dB','V15_C80_dB']+[str(f)+'Hz_error_dB' for f in centres])
    for fs in [44100,48000]:
        x=np.array(p.evaluate('fs=>Array.from(sweep(fs))',fs))
        h=np.zeros(fs);h[0]=1
        for name in ['flat','echo',*paths]:
            if name=='echo':h[round(.03*fs)]=.35
            if name in paths:h=real(name,fs)
            for snr in [None,30]:
                r=test(p,fs,x,name,h,snr);w.writerow(r);print(*r[:12],flush=True)
    b.close()
