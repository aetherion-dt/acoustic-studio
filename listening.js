// Original, dry test pieces. Generate each once, without external samples or codecs.
const listeningTracks = {
  trio: [20,"건반·베이스·브러시 · 저역과 악기 분리","Keys, bass and brushes · bass definition"],
  prism: [12,"왼쪽 → 중앙 → 오른쪽 · 위치와 잔향","Left → centre → right · imaging and decay"],
};
function listeningPiece(name){
  const fs=48000, length=fs*listeningTracks[name][0];
  const L=new Float32Array(length), R=new Float32Array(length);
  let seed=701;
  const noise=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2147483648-1);
  // Damped partials with a smooth hammer attack. Wrap tails across the loop boundary.
  function tone(time,hz,amp,pan,life,attack){
    if(hz>20200)return;
    const start=Math.round(time*fs), w=2*Math.PI*hz/fs;
    const decay=Math.exp(-1/(life*fs)), a=2*Math.cos(w)*decay,b=decay*decay;
    const fade=Math.exp(-1/(attack*fs)), n=Math.min(Math.ceil(life*fs*9),name==="prism"?fs-start%fs:length);
    const left=amp*Math.sqrt(.5-.5*pan),right=amp*Math.sqrt(.5+.5*pan);
    let prev=-Math.sin(w)/decay, now=0, env=1;
    for(let j=0,i=start;j<n;j++,i++){
      if(i===length)i=0;
      const v=now*(1-env);
      L[i]+=left*v;R[i]+=right*v;
      const next=a*now-b*prev;prev=now;now=next;env*=fade;
    }
  }
  function brush(time,amp,pan,life){
    const start=Math.round(time*fs), fall=Math.exp(-1/(life*fs));
    let last=0,smooth=0,env=1,attack=1;
    for(let j=0,i=start;j<life*fs*10;j++,i++){
      if(i===length)i=0;
      const v=noise();smooth=.52*smooth+.48*(v-last);last=v;
      const s=amp*smooth*env*(1-attack);
      L[i]+=s*Math.sqrt(.5-.5*pan);R[i]+=s*Math.sqrt(.5+.5*pan);
      env*=fall;attack*=.982;
    }
  }
  const freq=midi=>440*2**((midi-69)/12);
  if(name==="trio"){
    // Eight bars at 96 BPM. Each tuple contains a bass note and four upper voices.
    const bars=[[38,53,57,60,64],[36,52,55,59,62],[34,53,57,60,65],[33,52,55,58,64],
                [31,50,53,57,62],[36,52,58,62,67],[29,52,57,60,67],[33,49,55,58,64]];
    const melody=[[69,72,76],[74,71,67],[69,72,77],[76,73,69],[70,74,77],[79,76,74],[72,69,67],[64,67,73]];
    const key=(t,n,vel,pan)=>{
      const f=freq(n);
      for(let k=1;k<=13;k++){
        const partial=f*k*Math.sqrt(1+.00014*k*k);
        const level=vel*(k===1?1:.55/k**1.12)*(.94+.06*noise());
        const life=1.18/(1+.29*k);
        tone(t,partial,level,pan,life,.0026);
        if(k<=4)tone(t+.0012,partial*1.0016,.38*level,pan*.6,life*.89,.003);
      }
      brush(t,.036*vel,pan,.012);
    };
    bars.forEach(([root,...notes],i)=>{
      const t=i*2.5;
      notes.forEach((n,k)=>key(t+.024+k*.012,n,.115,-.62+k*.17));
      melody[i].forEach((n,k)=>key(t+[.338,.96,1.565][k],n,[.25,.18,.22][k],.32+.12*Math.sin(i+k)));
      for(const [at,n,vel] of [[0,root,.38],[1.25,root+12,.21],[2.19,root+7,.11]]){
        [1,.52,.22,.085,.06,.035].forEach((v,j)=>tone(t+at,freq(n)*(j+1),v*vel,0,.47/(1+j*.44),.005));
      }
      for(let j=0;j<8;j++)brush(t+j*.3125+(j%2?.022:0),j%2?.032:.052,.68,j===6?.14:.043);
      for(const at of [.625,1.875]){
        brush(t+at,.1,-.43,.082);tone(t+at,184,.09,-.25,.049,.001);
      }
    });
  }else{
    for(let j=0;j<12;j++){
      const f=freq([74,76,81,86][Math.floor(j/3)]),pan=[-1,0,1][j%3];
      [1,2.01,3.96,5.43,7.91,11.07,14.13,18.6].forEach((ratio,k)=>
        tone(j+.04,f*ratio,[.65,.29,.16,.11,.07,.05,.03,.015][k],pan,.24/(1+.5*k),.001));
      brush(j+.04,.16,pan,.014);
    }
  }
  let peak=0,power=0;
  for(let i=0;i<length;i++){
    peak=Math.max(peak,Math.abs(L[i]),Math.abs(R[i]));
    power+=L[i]*L[i]+R[i]*R[i];
  }
  const gain=Math.min(.65/peak,.048/Math.sqrt(power/(2*length)));
  for(let i=0;i<length;i++){L[i]*=gain;R[i]*=gain}
  if(name==="prism"){
    // Leave a quiet gap between probes, including across the loop boundary.
    for(let i=0;i<length;i++){
      const f=Math.min(1,(fs-1-i%fs)/4800);
      const envelope=f*f*(3-2*f);
      L[i]*=envelope;R[i]*=envelope;
    }
  }
  return [L,R];
}
// Integrated loudness measured on each distributed excerpt with FFmpeg ebur128.
const recordings={
  canon:{file:"canon.flac",lufs:-18.7,format:"24 bit / 48 kHz · Stereo · 43 s",
    title:"Chopin · Canon in F minor",artist:"Aya Higuchi · Musopen",url:"https://commons.wikimedia.org/wiki/File:Chopin_-_Canon_in_F_minor,_B._129a_(Aya_Higuchi).flac",
    cue:["피아노의 잔향","Piano decay"]},
  jazz:{file:"jazz.flac",lufs:-23.9,format:"16 bit / 44.1 kHz · Stereo · 24 s",
    title:"Buenas noches Blues",artist:"P. F. Arrizabalaga & A. Martínez",url:"https://archive.org/details/hr067",
    cue:["두 알토 색소폰의 위치","Locate the two alto saxes"]},
  voice:{file:"voice.flac",lufs:-15.9,format:"16 bit / 44.1 kHz · Mono · 15 s",
    title:"Better Days",artist:"Courtney Odom",url:"https://archive.org/details/femaleacapellavocals",
    cue:["무반주 보컬의 중앙 음상","Listen for a centred solo voice"]},
  strings:{file:"strings.flac",lufs:-27.9,format:"24 bit / 48 kHz · Stereo · 24 s",
    title:"Haydn · The Lark I",artist:"Musopen String Quartet",url:"https://commons.wikimedia.org/wiki/File:Haydn_-_String_Quartet,_Op._64_No._5_in_D_major_'The_Lark'_-_I._Allegro_moderato_(Musopen_String_Quartet).flac",
    cue:["현악기의 분리감","Listen for separation between strings"]},
  snare:{file:"snare.flac",lufs:-23.7,format:"16 bit / 44.1 kHz · Stereo · 28 s",
    title:"Snare",artist:"San Antonio Regional Band Tryouts 2004",url:"https://archive.org/details/2004SanAntonioRegionalBandPercussionTryouts-Snare",
    cue:["타격 직후의 반사음","Hear reflections after each strike"]}
};
let studioChoice="clap",monoChoice="guitar",matchLevel=true;
// Recordings are large. Fetch one only after it is chosen, and say how far it is.
const recordingJobs=new Map();
function loadRecording(name){
  if(recordingJobs.has(name))return recordingJobs.get(name);
  const job=(async()=>{
    showLoading(name,0,0);
    const response=await fetch(recordings[name].file);
    if(!response.ok)throw Error("Recording unavailable");
    const total=+response.headers.get("Content-Length")||0;
    if(!response.body?.getReader)return response.arrayBuffer();
    const reader=response.body.getReader(),parts=[];
    let size=0;
    for(;;){
      const {done,value}=await reader.read();
      if(done)break;
      parts.push(value);size+=value.length;showLoading(name,size,total);
    }
    return new Blob(parts).arrayBuffer();
  })();
  recordingJobs.set(name,job);
  job.catch(()=>{
    recordingJobs.delete(name);
    if(name!==$("sound").value)return;
    $("error").textContent=words("녹음을 불러오지 못했습니다. 인터넷 연결을 확인하거나 박수를 골라 보세요.","The recording could not be loaded. Check your connection or choose Clap.","録音を読み込めませんでした。通信を確認するか、拍手を選んでください。");
    $("error").scrollIntoView({block:"nearest"});
  }).finally(()=>showLoading(null));
  return job;
}
function showLoading(name,size,total){
  const box=$("loading"),bar=box.querySelector("progress");
  box.hidden=!name||name!==$("sound").value;
  if(box.hidden)return;
  const mb=n=>(n/1e6).toFixed(1);
  box.firstElementChild.textContent=words("녹음 불러오는 중","Loading the recording","録音を読み込み中")+(total?" · "+mb(size)+" / "+mb(total)+" MB":" …");
  if(total)bar.value=size/total;else bar.removeAttribute("value");
}
// The first screen has no room for the full source line, but always names the player.
function credit(){
  const track=recordings[$("sound").value],link=(href,text)=>{
    const a=document.createElement("a");
    a.href=href;a.rel="noopener noreferrer";a.target="_blank";a.textContent=text+" ↗";
    return a;
  };
  $("credit").replaceChildren(...track?[track.title+" · ",link(track.url,track.artist),
    ...track===recordings.snare?[" · ",link("https://creativecommons.org/licenses/by/4.0/","CC BY 4.0")]:[]]:[]);
}
function trackInfo(){
  credit();
  if($("sound").value==="local"){
    $("trackInfo").textContent=lab.file;
    return;
  }
  const track=recordings[$("sound").value];
  if(track){
    const link=document.createElement("a");
    link.href=track.url;
    link.rel="noopener noreferrer";
    link.target="_blank";
    link.textContent=track.artist+" ↗";
    const label=document.createElement("label"),box=document.createElement("input");
    box.type="checkbox";
    box.id="matchLevel";
    box.checked=matchLevel;
    box.onchange=()=>{
      matchLevel=box.checked;
      if(playing && node?.inputGain && currentTrack===$("sound").value)
        node.inputGain.gain.setTargetAtTime(sourceLevel(track),ctx.currentTime,.02);
    };
    label.append(box,words("실연 음량 맞춤","Match recordings")+" · −24 LUFS");
    $("trackInfo").replaceChildren(track.title+" · ",link," · FLAC "+track.format,
      document.createElement("br"),words(...track.cue),label);
    if(track===recordings.snare){
      const license=link.cloneNode(false);
      license.href="https://creativecommons.org/licenses/by/4.0/";
      license.textContent="CC BY 4.0 ↗";
      $("trackInfo").append(document.createElement("br"),words("발췌 및 페이드 적용","Excerpt with fades")+" · ",license);
    }
    return;
  }
  const info=listeningTracks[$("sound").value];
  $("trackInfo").textContent=info?"48 kHz · Stereo · "+info[0]+" s　"+words(info[1],info[2]):"24 kHz · Mono · 4 s";
}
function chooseTrack(mode){
  const mono=mode==="mono";
  for(const option of $("sound").options)if(option.value==="local" || recordings[option.value] || listeningTracks[option.value])option.hidden=option.disabled=mono;
  $("sound").value=mono?monoChoice:studioChoice;
  trackInfo();
}

// Transfer PCM off the UI thread. Keep the audio context on the main thread
// so iOS can resume it synchronously inside the play gesture.
const trackJobs=new Map();
function prepareTrack(name){
  if(trackJobs.has(name))return trackJobs.get(name);
  const job=new Promise((resolve,reject)=>{
    const code="const listeningTracks="+JSON.stringify(listeningTracks)+";"+
      listeningPiece.toString()+
      ";onmessage=e=>{const a=listeningPiece(e.data);postMessage(a,a.map(x=>x.buffer))}";
    const url=URL.createObjectURL(new Blob([code],{type:"text/javascript"}));
    try{
      const worker=new Worker(url);
      worker.onmessage=e=>{worker.terminate();resolve(e.data)};
      worker.onerror=()=>{worker.terminate();reject(Error("Synthesis unavailable"))};
      worker.postMessage(name);
    }finally{URL.revokeObjectURL(url)}
  }).catch(()=>listeningPiece(name));
  trackJobs.set(name,job);
  return job;
}
