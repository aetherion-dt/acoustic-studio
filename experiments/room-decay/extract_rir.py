"""Read selected records only from the published ZIP64 via HTTP byte ranges."""
import io, zipfile, subprocess, json, struct
import numpy as np
URL='https://zenodo.org/records/4506379/files/Dataset%20of%20Room%20Impulse%20Responses%20for%20the%20Transition%20between%20Coupled%20Rooms%20WAV.zip'
SIZE=5483938690
class Archive(io.RawIOBase):
    pos=0
    def tell(self):return self.pos
    def seek(self,n,whence=0):
        self.pos=[0,self.pos,SIZE][whence]+n
        return self.pos
    def seekable(self):return True
    def read(self,n=-1):
        n=min(n if n>=0 else SIZE,SIZE-self.pos)
        if not n:return b''
        if not hasattr(self,'block') or not self.start<=self.pos<=self.start+len(self.block)-n:
            self.start=min(self.pos,SIZE-800000)
            size=min(SIZE-self.start,max(n+4096,800000))
            assert size<16000000
            self.block=subprocess.check_output(['curl','-fsSL','--retry','2','--max-filesize',str(size),'-r',f'{self.start}-{self.start+size-1}',URL])
            assert len(self.block)==size
        i=self.pos-self.start
        self.pos+=n
        return self.block[i:i+n]

def fit_decay(db):
    """Sensitivity to the regression window, not independent repeated trials."""
    def line(start,end):
        idx=np.flatnonzero((db<=start)&(db>=end))
        if len(idx)<48 or db[-1]>end or db[0]<start:
            raise ValueError("insufficient decay")
        x=idx/48000
        y=db[idx]
        slope,offset=np.polyfit(x,y,1)
        if not np.isfinite(slope) or slope>=0:
            raise ValueError("invalid slope")
        r2=1-np.sum((y-(slope*x+offset))**2)/np.sum((y-y.mean())**2)
        return -60/slope,r2,[x[0]*1000,slope*x[0]+offset,x[-1]*1000,slope*x[-1]+offset]
    t,r2,segment=line(-5,-25)
    times=[t,line(-5,-20)[0],line(-10,-25)[0]]
    return dict(t20=round(t,4),r2=round(r2,7),span=[round(min(times),4),round(max(times),4)],
                segment=[round(float(x),5) for x in segment])

def analyze(raw,cm):
    assert raw[:4]==b'RIFF' and raw[36:40]==b'data'
    assert struct.unpack_from('<HHIIHH',raw,20)==(1,25,48000,3600000,75,24)
    samples=np.frombuffer(raw,dtype=np.uint8,count=struct.unpack_from('<I',raw,40)[0],offset=44).reshape(-1,25,3)[:,0].astype(np.int32)
    y=((samples[:,0]+256*samples[:,1]+65536*samples[:,2])<<8>>8).astype(float)
    peak=int(np.argmax(abs(y)))
    energy=np.cumsum((y[peak:]**2)[::-1])[::-1]
    db=10*np.log10(np.maximum(energy/energy[0],1e-10))
    fit=fit_decay(db)
    assert len(db)>24000
    c50=10*np.log10((energy[0]-energy[2400])/energy[2400])
    return dict(cm=cm,peak=peak,**fit,c50=round(c50,3),curve=db[:24001:120].round(3).tolist())

if __name__=='__main__':
    remote=Archive()
    z=zipfile.ZipFile(remote)
    rows=[]
    for cm in [0,125,250,375,500]:
        name=next(n for n in z.namelist() if n.endswith(f'/Meeting Room to Hallway/Source in Room 1/With Line of Sight/RIR_{cm}cm.wav'))
        info=z.getinfo(name)
        remote.seek(info.header_offset)
        remote.read(info.compress_size+512)
        row=analyze(z.read(name),cm)
        print(cm,row['t20'],row['c50'],flush=True)
        rows.append(row)
    from pathlib import Path
    Path(__file__).with_name('rir-records.js').write_text('// Derived from McKenzie, Schlecht & Pulkki (2021), https://doi.org/10.5281/zenodo.4506379\n// Five decay curves and estimates, CC BY 4.0 https://creativecommons.org/licenses/by/4.0/\n'+'window.rirRecords='+json.dumps(rows,separators=(',',':'))+';\n')
