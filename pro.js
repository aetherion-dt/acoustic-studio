// Listening workspace. The dialog owns no audio context or persistent files.
const lab={tabs:[],saved:[],loop:null,tab:0,file:"",x:null};
const W=(ko,en)=>words(ko,en);
document.head.insertAdjacentHTML("beforeend",`<style>
#labDock{display:flex;gap:6px;align-items:center;margin:-8px 0 16px;flex-wrap:wrap}
#labDock button,#lab button,#lab select{min-height:44px;touch-action:manipulation}
#labDock button:first-child,#lab button.active{background:var(--mint);color:#082629}
#labDock button{flex:auto;padding:8px;font-size:13px}
#lab{color:inherit;background:#111b2b;width:min(780px,96vw);border:1px solid #839bb54d;border-radius:22px;padding:0;max-height:90dvh;overscroll-behavior:contain;box-shadow:0 32px 100px #0006}
.light #lab{background:#f5f9fd}
#lab::backdrop{background:#030912b8;backdrop-filter:blur(5px)}
body:has(#lab[open]){overflow:hidden}
#labTop,#lab .line{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
#labTop{position:sticky;top:0;background:inherit;z-index:2;padding:12px 16px;border-bottom:1px solid #809abb44}
#labTop strong{flex:1;font-size:17px;letter-spacing:-.5px}
#labBody{padding:16px 18px max(24px,env(safe-area-inset-bottom));line-height:1.55}
#lab .card{background:#849fc012;border:1px solid #809abb38;border-radius:16px;padding:14px;margin:12px 0}
#lab h3{margin:0 0 8px;letter-spacing:.3px;color:var(--mint);font-size:14px}
#lab p{margin:6px 0 12px;color:var(--muted);font-size:13px}
#lab canvas{width:100%;display:block;background:#091426;border-radius:12px;height:auto;touch-action:pan-y}
#lab .line>*{flex:1;min-width:0}
#lab input[type=range]{width:100%;height:40px;accent-color:var(--mint);margin:0}
#lab input[type=file]{display:block;max-width:100%;font-size:14px;padding:10px 0}
#lab input::file-selector-button{border:0;border-radius:8px;padding:13px}
#lab label{display:block;font-size:14px}
#lab output{color:var(--mint);font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
#lab button:disabled{opacity:.45}
@media(max-width:650px){
#labDock{margin:0 0 8px;gap:4px}
#labDock button{font-size:12px;padding:6px 4px}
#lab{margin:auto 0 0;max-width:100vw;width:100%;border-radius:20px 20px 0 0;max-height:92dvh}
#labBody{padding:12px 12px max(25px,env(safe-area-inset-bottom))}
#lab button{padding:8px;font-size:13px}
#lab .card{padding:11px}
#labTop strong{font-size:15px}
}
#labDock{display:grid;grid-template-columns:1.35fr repeat(4,1fr);background:#7797c012;padding:5px;border:1px solid #869cc12e;border-radius:14px}
#labDock button{font-weight:650;white-space:nowrap;padding-inline:2px}
#labDock button:not(:first-child){background:transparent;border-color:transparent}
#labDock button:hover{border-color:var(--mint)}
#lab .line button{margin:3px 0}
#lab canvas{margin:7px 0}
#lab .card input[type=file]{min-width:0;width:100%}
#lab #labClose{min-width:44px}
#labTop strong{color:var(--mint)}
#labBody>p:first-child{margin-top:0}
#lab button[hidden],body[data-listen="mono"] #labDock{display:none}
@media(max-width:500px){
#labDock{grid-template-columns:1.22fr 1.12fr 1fr .88fr 1fr;gap:0;padding:3px}
#labDock button{font-size:clamp(10px,3vw,13px);min-width:0}
#labDock button:first-child{white-space:normal}
#trackInfo a{display:inline-block;max-width:100%;padding:4px 7px;font-size:11px}
}
@media print{
body:has(#lab[open])>*:not(#lab):not(main),body:has(#lab[open]):not(.consoleView)>main,
body.consoleView:has(#lab[open]) main>*:not(#deskSide),body.consoleView:has(#lab[open]) #deskSide>*:not(#lab),#labTop button,#lab .noPrint{display:none!important}
body.consoleView:has(#lab[open]) main,body:has(#lab[open]),#lab[open]{color:#132337!important;background:white!important;--mint:#136355;--muted:#324059;display:block;position:static!important;width:100%;max-width:none;height:auto;max-height:none;overflow:visible!important;margin:0;padding:0;border:0;box-shadow:none}
#lab::backdrop{background:white}
#labTop{position:static}
#lab canvas{width:94%;print-color-adjust:exact}
}
</style>`);
document.body.insertAdjacentHTML("beforeend",`<dialog data-local id="lab" aria-labelledby="labTitle">
<div id="labTop"><strong id="labTitle"></strong><button id="labPlay"></button><button id="labClose" aria-label="닫기 / Close">✕</button></div>
<div id="labBody"></div></dialog>`);
function labDock(){
  if($("lab").open)$("lab").close();
  $("labDock").innerHTML=lab.tabs.map(([title],i)=>`<button data-tab="${i}">${i?"":"◈ PRO　"}${title()}</button>`).join("");
  $("labDock").onclick=e=>{
    const i=e.target.dataset.tab;
    if(i==null||!data)return;
    lab.tab=+i;
    $("labTitle").textContent="0"+(+i+1)+"　"+lab.tabs[i][0]();
    if(desktopView.matches){
      if(document.body.classList.contains("wide"))$("focus").click();
      if($("lab").open)releaseWorkspace();
      else $("lab").show();
    }else $("lab").showModal();
    $("lab").scrollTop=0;
    for(const b of $("labDock").children)b.setAttribute("aria-pressed",String(b.dataset.tab===i));
    lab.tabs[i][1]();
    labFrame();
  };
}
document.getElementById("labClose").onclick=()=>$("lab").close();
document.getElementById("labPlay").onclick=()=>$("play").click();
function releaseWorkspace(){
  clearTimeout(lab.plotTimer);cancelAnimationFrame(lab.raf);lab.cleanup?.();lab.cleanup=null;
}
document.getElementById("lab").onclose=()=>{if(!$("lab").open){releaseWorkspace();for(const b of $("labDock").children)b.removeAttribute("aria-pressed")}};
document.addEventListener("keydown",e=>{
  if(e.key==="Escape"&&desktopView.matches&&$("lab").open)$("lab").close();
});
function labFrame(){
  if(!$("lab").open)return;
  const title=playing?W("Ⅱ 정지","Ⅱ Stop"):W("▶ 재생","▶ Play");
  if($("labPlay").textContent!==title)$("labPlay").textContent=title;
  if(lab.tab===0)drawScope();
  lab.raf=requestAnimationFrame(labFrame);
}
function monitor(bus){
  bus.connect(ctx.destination);
  const split=ctx.createChannelSplitter(2),stereo=ctx.createGain();
  stereo.channelCountMode="explicit";stereo.channelCount=2;
  bus.connect(stereo).connect(split);
  lab.meters=[0,1].map(i=>{
    const a=ctx.createAnalyser();a.fftSize=2048;split.connect(a,i);return a;
  });
}
function startClip(src,t){
  const len=src.buffer.duration;
  if(lab.loop?.buffer!==src.buffer)lab.loop=null;
  const [a,b]=lab.loop?.range||[0,len];
  src.loopStart=a;src.loopEnd=b;
  src.began=t;
  src.offset=lab.loop?a:(t-epoch)%len;
  src.start(t,src.offset);
}
function slider(id,title,min,max,step,value,fn,unit=""){
  const wrap=document.createElement("label");
  wrap.innerHTML=`${title}　<output></output><input id="${id}" type="range" min="${min}" max="${max}" step="${step}" value="${value}">`;
  const el=wrap.lastChild;
  const show=()=>wrap.querySelector("output").textContent=el.value+unit;
  el.oninput=()=>{fn(+el.value);show()};show();
  return wrap;
}
function listeningLab(){
  $("labBody").innerHTML=`<p>${W("재생 후 반복할 부분을 지정하세요. 파일은 이 기기에서만 열립니다.","Play first, then select a loop. Your file stays on this device.")}</p>
  <input type="file" id="localTrack" accept=".wav,.flac" aria-label="WAV / FLAC">
  <output id="localStatus"></output>
  <canvas width="720" height="310" id="scope"></canvas>
  <div class="card"><h3>LOOP　·　<output id="clockLab"></output></h3><div id="trim"></div>
  <button id="fullTrack">${W("전체 반복","Loop all")}</button></div>
  <div class="card"><h3>BLIND A / B / X</h3>
  <p>${W("현재 배치를 A에 저장하고 창을 닫아 스피커를 옮긴 뒤 B에 저장하세요. X를 듣고 어느 쪽인지 맞혀보세요.","Save A, close and move the speakers, then save B. Listen to X and identify the layout.")}</p>
  <div class="line"><button id="storeRigA">A · ${W("저장","Save")}</button><button id="storeRigB">B · ${W("저장","Save")}</button></div>
  <div class="line"><button id="hearA">▶ A</button><button id="hearB">▶ B</button><button id="hearX">▶ X</button></div>
  <div class="line"><button id="guessA">X = A</button><button id="guessB">X = B</button></div><output id="resultLab" aria-live="polite"></output></div>`;
  $("localStatus").textContent=$("sound").selectedOptions[0].textContent;
  $("localTrack").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    const status=$("localStatus");
    try{
      if(f.size>50000000||!/[.](wav|flac)$/i.test(f.name))throw Error();
      ctx??=new AudioContext();await ctx.resume();
      const buf=await ctx.decodeAudioData(await f.arrayBuffer());
      if(!status.isConnected||!$("lab").open)return;
      if(buf.numberOfChannels>2)throw Error();
      stage.buffers.set("local",buf);lab.file=f.name;
      if(!$("sound").querySelector('[value="local"]'))$("sound").add(new Option("Local","local"));
      $("sound").value="local";playing=true;currentTrack=null;$("sound").onchange();
      status.textContent=f.name;
    }catch{status.textContent=W("50 MB 이하 모노·스테레오 WAV/FLAC을 선택하세요.","Choose mono/stereo WAV or FLAC up to 50 MB.")}
  };
  lab.drawn=null;
  $("fullTrack").onclick=()=>{lab.loop=null;lab.drawn=null;if(playing)audio()};
  const sync=()=>{
    for(const [i,key] of ["A","B"].entries()){
      $("hear"+key).disabled=!lab.saved[i];
      $("guess"+key).disabled=lab.x==null;
      $("storeRig"+key).classList.toggle("active",!!lab.saved[i]);
    }
    $("hearX").disabled=!lab.saved[0]||!lab.saved[1];
  };
  const hear=i=>{
    if(stage.mode==="dry")modeChange("phones");
    Object.assign(stage,structuredClone(lab.saved[i]),{solo:"both"});
    refreshStage();if(!playing)$("play").click();
  };
  for(const [i,key] of ["A","B"].entries()){
    $("storeRig"+key).onclick=()=>{lab.saved[i]=snapshotRig();lab.x=null;sync()};
    $("hear"+key).onclick=()=>hear(i);
    $("guess"+key).onclick=()=>{
      $("resultLab").textContent=(lab.x===i?"✓ ":"× ")+ "X = "+"AB"[lab.x];
      lab.x=null;sync();
    };
  }
  $("hearX").onclick=()=>{lab.x??=Math.floor(Math.random()*2);hear(lab.x);$("resultLab").textContent="X …";sync()};
  sync();
}
function drawScope(){
  const c=$("scope"),g=c.getContext("2d"),b=node?.buffer;
  g.fillStyle="#091426";g.fillRect(0,0,720,310);g.fillStyle="#8ce9de";g.font="20px system-ui";
  if(!playing||!b){if(lab.drawn){$("trim").replaceChildren();lab.drawn=null;$("clockLab").textContent=""}g.fillText("▶  "+W("재생하여 분석","Play to analyse"),40,155);return}
  if(lab.drawn!==b){
    lab.drawn=b;
    const x=b.getChannelData(0),step=Math.max(1,Math.floor(x.length/350));
    lab.wave=Array.from({length:350},(_,i)=>{
      let peak=0;for(let j=0;j<step;j+=Math.max(1,Math.floor(step/220)))peak=Math.max(peak,Math.abs(x[i*step+j]||0));return peak;
    });
    const r=lab.loop?.range.slice()||[0,b.duration];
    $("trim").replaceChildren(...["IN","OUT"].map((k,i)=>{
      const label=slider("loop"+i,k,0,b.duration,.01,r[i],v=>{
        const gap=Math.min(.1,b.duration/2);
        r[i]=i?Math.max(r[0]+gap,v):Math.min(r[1]-gap,v);
        label.lastChild.value=r[i];lab.loop={buffer:b,range:r};
      }," s");
      label.lastChild.onchange=()=>{if(playing)audio()};
      return label;
    }));
  }
  const [a,z]=lab.loop?.range||[0,b.duration],pos=a+(ctx.currentTime-node.began+node.offset-a)%(z-a);
  $("clockLab").textContent=pos.toFixed(1)+" / "+b.duration.toFixed(1)+" s";
  lab.wave.forEach((v,i)=>{g.fillStyle=i/350*b.duration<a||i/350*b.duration>z?"#42536c":"#74e8d1";g.fillRect(10+2*i,64-v*55,1.6,2+110*v)});
  g.fillStyle="#ffca79";g.fillRect(10+700*pos/b.duration,6,3,120);
  const [l,r]=lab.meters.map(m=>{const x=new Float32Array(2048);m.getFloatTimeDomainData(x);return x});
  let L=0,R=0,P=0;
  for(let i=0;i<l.length;i++){L+=l[i]**2;R+=r[i]**2;P+=l[i]*r[i]}
  const db=x=>Math.max(-100,10*Math.log10(x/2048)).toFixed(1);
  g.fillText(`L ${db(L)}   R ${db(R)} dBFS     ρ ${(P/Math.sqrt(L*R||1)).toFixed(2)}`,18,298);
  lab.meters.forEach((m,i)=>{
    const f=new Float32Array(1024);m.getFloatFrequencyData(f);g.fillStyle=i?"#83aaff":"#77efd4";
    for(let k=0;k<86;k++)g.fillRect(12+8*k+i*3,240,3,-clamp(95+f[Math.min(1023,Math.round(40*500**(k/85)*2048/ctx.sampleRate))],0,100));
  });
  g.fillText("40 Hz                         1 kHz                        20 kHz",15,264);
}
lab.tabs.push([()=>W("청취","Listen"),listeningLab]);

lab.seats=[];
function speakersLab(){
  const s=stage.sub,[X,Y,Z]=data.cfg.size;
  $("labBody").innerHTML=`<canvas id="rigPlan" width="700" height="255"></canvas>
  <div class="card"><h3>01　${W("음상과 높이","Imaging & height")}</h3>
  <output id="rigDelta"></output><div id="rigTools"></div>
  <button id="bestPair">${W("대칭 배치 추천 적용","Apply suggested symmetry")}</button><p id="bestMsg"></p></div>
  <div class="card"><h3>02　SUB · ${W("저역 분리","Crossover")}</h3>
  <button id="subOn"></button><p>${W("직접음만 적용 · 원음 모드 및 좌우 단독 재생 제외","Direct path only · bypassed in Dry, muted in solo")}</p><div id="subTools"></div></div>
  <div class="card"><h3>03　${W("좌석 비교","Seat comparison")}</h3>
  <p>${W("평면에서 내 자리를 옮기고 저장하세요. 차이가 작을수록 좌우가 균형을 이룹니다.","Move in Plan and save each seat. Smaller differences indicate better symmetry.")}</p><div id="seatRows"></div></div>`;
  lab.redrawRig=()=>update(false);
  const summary=r=>{const m=metrics(r);return "Δ "+fixed(m.ms)+" ms　L−R "+fixed(m.level,1)+" dB"};
  function update(push=true){
    if(push)refreshStage();
    $("rigDelta").textContent=summary(stage);
    $("subOn").textContent=s.on?"● SUB ON":"○ SUB OFF";
    $("subOn").classList.toggle("active",s.on);
    $("subTools").hidden=!s.on;
    const g=$("rigPlan").getContext("2d");
    g.clearRect(0,0,700,255);
    const dot=([x,y],text,color)=>{
      g.fillStyle=color;g.beginPath();g.arc(28+x*644,22+(1-y)*210,20,0,7);g.fill();
      g.fillStyle="#071627";g.font="bold 18px system-ui";g.textAlign="center";g.fillText(text,28+x*644,28+(1-y)*210);
    };
    g.strokeStyle="#527289";g.lineWidth=2;
    stage.pair.forEach(([x,y],i)=>{
      g.beginPath();g.moveTo(28+x*644,22+(1-y)*210);g.lineTo(28+stage.listener[0]*644,22+(1-stage.listener[1])*210);g.stroke();
      dot([x,y],"LR"[i],i?"#ffbc79":"#7de7cd");
    });
    if(s.on)dot([s.x,s.y],"SW","#ceadff");
    dot(stage.listener,"◎","#93baff");
    $("seatRows").replaceChildren();
    for(let i=0;i<3;i++){
      const row=document.createElement("div"),q=lab.seats[i];
      row.className="line";
      row.innerHTML=`<button>${i+1} · ${W("저장","Save")}</button><button style="flex:2" ${q?"":"disabled"}>${q?summary({...stage,listener:q}):"—"}</button>`;
      row.firstChild.onclick=()=>{lab.seats[i]=stage.listener.slice();update()};
      row.lastChild.onclick=()=>{stage.listener=q.slice();update()};
      $("seatRows").append(row);
    }
  }
  const add=(id,name,a,b,step,val,set,unit,root="rigTools")=>$(root).append(slider(id,name,a,b,step,val,x=>{set(x);update()},unit));
  ["L","R",W("귀","Ear")].forEach((name,i)=>add("mount"+i,name,.35,Z-.32,.01,rigZ(stage,i),v=>i===2?stage.earZ=v:stage.heights[i]=v," m"));
  add("directivity",W("지향성 · 무지향 → 카디오이드","Omni → cardioid"),0,100,1,stage.pattern*200,v=>stage.pattern=v/200,"%");
  add("toeLab",W("토인","Toe-in"),0,45,1,stage.toe,v=>stage.toe=v,"°");
  $("bestPair").onclick=()=>{
    recommend();
    if(design.compare){compareSide(1);$("toeLab").value=stage.toe;$("toeLab").oninput()}
    $("bestMsg").textContent=$("noFit").textContent||W("적용됨 · 메인 화면에서 A/B 비교","Applied · compare A/B in Studio");
    update();
  };
  $("subOn").onclick=()=>{s.on=!s.on;update();if(playing)audio()};
  add("crossHz","Crossover",40,160,5,s.hz,v=>s.hz=v," Hz","subTools");
  for(const [axis,len] of [["x",X],["y",Y]])add("sub"+axis,axis.toUpperCase(),.25,len-.25,.01,s[axis]*len,v=>s[axis]=v/len," m","subTools");
  update();
}
lab.tabs.push([()=>W("스피커","Speakers"),speakersLab]);
function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let span = 2; span <= n; span *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / span,
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (let start = 0; start < n; start += span) {
      let a = 1,
        b = 0;
      for (let i = start; i < start + span / 2; i++) {
        const j = i + span / 2,
          x = a * re[j] - b * im[j],
          y = b * re[j] + a * im[j];
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
        const next = a * c - b * s;
        b = b * c + a * s;
        a = next;
      }
    }
  }
  if (inverse)
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
}
function transform(samples, n) {
  const r = new Float64Array(n),
    i = new Float64Array(n);
  r.set(samples);
  fft(r, i);
  return [r, i];
}

// Sample times are relative to the direct arrival at the head centre.
function modelIR(channel,alpha=treatedAlpha()){
  const {p,pair}=layout(),s=pair[channel],dims=data.cfg.size;
  const dist=Math.hypot(...s.map((v,k)=>v-p[k])),ir=new Float64Array(16384);
  if(isCustom()){
    for(const path of polygonPaths(layout(),stage.toe,stage.pattern,alpha)){
      if(path.i!==channel||path.blocked)continue;
      const t=Math.max(0,(path.d-dist)*24000/343),k=Math.floor(t);
      ir[k]+=path.amp*(1-t+k);ir[k+1]+=path.amp*(t-k);
    }
    return ir;
  }
  const axes=s.map((v,k)=>Array.from({length:37},(_,j)=>{
    const n=j-18,h=Math.abs(n),odd=h%2,pairs=h>>1;
    const gain=Math.sqrt((1-alpha[2*k])**(pairs+(odd&&n<0?1:0))*
      (1-alpha[2*k+1])**(pairs+(odd&&n>0?1:0)));
    return {h,gain,d:(n+odd)*dims[k]+(odd?-v:v)-p[k],sign:odd?1:-1};
  }));
  const a=(channel?1:-1)*stage.toe*Math.PI/180;
  for(const x of axes[0])for(const y of axes[1])for(const z of axes[2]){
    if(x.h+y.h+z.h>18)continue;
    const d=Math.hypot(x.d,y.d,z.d);
    const aim=(x.sign*x.d*Math.cos(a)+y.sign*y.d*Math.sin(a))/Math.max(d,.001);
    const amp=(1-stage.pattern+stage.pattern*aim)*x.gain*y.gain*z.gain/Math.max(.35,d);
    const t=Math.max(0,(d-dist)*24000/343),k=Math.floor(t);
    if(k+1<ir.length){ir[k]+=amp*(1-t+k);ir[k+1]+=amp*(t-k)}
  }
  return ir;
}
function spectrum(ir,from=0){
  const [r,i]=transform(ir.subarray(from),ir.length);
  return r.map((v,k)=>10*Math.log10(1e-14+v*v+i[k]*i[k]));
}
function decayStats(x,fs=24000){
  const e=new Float64Array(x.length);
  let sum=0;
  for(let i=x.length-1;i>=0;i--)e[i]=sum+=x[i]*x[i];
  const time=db=>{
    const k=e.findIndex(v=>v<=sum*10**(-db/10));
    return k<0||!sum?NaN:k/fs;
  };
  const clarity=t=>{
    const late=e[Math.round(fs*t)];
    return late>0&&sum>late?10*Math.log10((sum-late)/late):NaN;
  };
  return {edt:6*time(10),rt:3*(time(25)-time(5)),c50:clarity(.05),c80:clarity(.08)};
}
function bandStats(ir,hz){
  const w=2*Math.PI*hz/24000,a=Math.sin(w)/Math.sqrt(8),c=2*Math.cos(w);
  const y=new Float64Array(ir.length);
  for(let i=0;i<ir.length;i++)
    y[i]=(a*(ir[i]-(ir[i-2]||0))+c*(y[i-1]||0)-(1-a)*(y[i-2]||0))/(1+a);
  return decayStats(y);
}
function graphBase(id,title){
  const g=$(id).getContext("2d");
  g.fillStyle="#0a1527";g.fillRect(0,0,720,334);
  g.strokeStyle="#233950";g.lineWidth=1;g.font="20px system-ui";
  for(let i=0;i<6;i++){g.beginPath();g.moveTo(54,50+48*i);g.lineTo(690,50+48*i);g.stroke()}
  g.fillStyle="#c6dcf6";g.fillText(title,18,30);return g;
}
function trace(g,points,color){
  g.lineWidth=2.6;g.strokeStyle=color;g.beginPath();
  points.forEach(([x,y],i)=>{if(Number.isFinite(y))i?g.lineTo(x,y):g.moveTo(x,y)});g.stroke();
}
function responsePlot(id,curves,title){
  const g=graphBase(id,title);
  for(const f of [20,50,100,250,500,1000,2000,5000]){
    const x=54+636*Math.log(f/20)/Math.log(250);
    g.fillText(f>=1000?f/1000+"k":f,x-13,319);
  }
  for(let i=0;i<6;i++)g.fillText(20-i*8,9,57+48*i);
  curves.forEach((fn,i)=>trace(g,Array.from({length:637},(_,j)=>[54+j,170-6*clamp(fn(20*250**(j/636)),-20,20)]),["#70edd6","#ffba7a"][i]));
}
const metricText=(x,d=2)=>Number.isFinite(x)?x.toFixed(d):"—";
const labChart=(id,h=334)=>`<canvas width="720" height="${h}" id="${id}"></canvas>`;
function analysisLab(ch=0){
  lab.analysisSide=ch;
  const irs=[modelIR(0),modelIR(1)],ir=irs[ch],stats=decayStats(ir);
  const rows=[125,250,500,1000,2000,4000].map(f=>[f,bandStats(ir,f)]);
  const {modes}=roomEstimates();
  const paths=stagePaths().filter(t=>t.i===ch);
  const first=paths.slice(1).sort((a,b)=>b.amp-a.amp)[0],delta=first.d-paths[0].d;
  $("labBody").innerHTML=`<p>${isCustom()?W("자유형 · 1차 반사 · 모드는 외곽 치수 기준","Custom · first reflections · modes use bounding dimensions"):W("18차 반사 예측 · 서브 제외 · 청취는 1차 반사","Order 18 prediction · mains only · first-order playback")}</p>
  ${labChart("frLab")}<p>${W("민트 L · 주황 R · 직접음 기준","Mint L · amber R · relative to direct sound")}</p>
  <div class="line"><button id="anaL">L</button><button id="anaR">R</button></div>
  <div class="card"><h3>SBIR · ${wallNames()[first.wall]}　${delta>.001?Math.round(343/(2*delta))+" Hz":"—"}</h3>
  <p>${W("가장 강한 반사의 첫 역위상 후보 · 축 모드","First opposition of strongest reflection · axial modes")}</p>
  <output>${modes.slice(0,6).map(m=>m.axis+m.n+" "+fixed(m.hz,1)).join("　")} Hz</output></div>
  ${labChart("waterLab")}<p>${W("뒤로 갈수록 늦은 잔향 · 8 ms 간격","Later decay toward the back · 8 ms spacing")}</p>
  ${labChart("etcLab")}
  <div class="card"><h3>C50　${metricText(stats.c50,1)} dB　　 C80　${metricText(stats.c80,1)} dB</h3><p>${W("초기 대 후기 에너지 · 말소리 50 ms / 음악 80 ms","Early to late energy · speech 50 ms / music 80 ms")}</p>
  <div class="line"><b>Hz</b><b>EDT · s</b><b>RT60 · s</b></div>
  ${rows.map(([f,m])=>`<div class="line"><span>${f}</span><output>${metricText(m.edt)}</output><output>${metricText(m.rt)}</output></div>`).join("")}
  <p>${W("T20 외삽 · 반사 차수 제한으로 잔향이 짧게 추정될 수 있습니다.","T20 extrapolation · finite reflection order can shorten estimates.")}</p></div>`;
  if(isCustom())$("labBody").lastElementChild.hidden=true;
  ["anaL","anaR"].forEach((id,i)=>{
    $(id).classList.toggle("active",ch===i);
    $(id).onclick=()=>analysisLab(i);
  });
  responsePlot("frLab",irs.map(x=>{
    const db=spectrum(x);
    return f=>{
      const k=f*x.length/24000;
      const lo=Math.round(k/2**(1/24)),hi=Math.round(k*2**(1/24));
      let sum=0;
      for(let j=lo;j<=hi;j++)sum+=10**(db[j]/10);
      return 10*Math.log10(sum/(hi-lo+1))-20*Math.log10(Math.max(1e-7,x[0]||Math.max(...x)));
    };
  }),"L / R     ·     dB    /    Hz     ·     1/12 oct");
  const g=graphBase("waterLab","WATERFALL    ·    20 – 300 Hz     /     0 – 160 ms");
  for(let i=20;i>=0;i--){
    const db=spectrum(ir,i*192);
    const pts=Array.from({length:191},(_,k)=>[48+2.8*k+5*i,286-i*6-3*clamp(db[14+k]-20*Math.log10(Math.max(1e-7,ir[0]))+36,0,46)]);
    trace(g,pts,`hsl(${169+3*i} 78% ${72-i}%)`);
    g.lineTo(580+i*5,290-i*6);g.lineTo(48+i*5,290-i*6);g.fillStyle="#0a1c30db";g.fill();
  }
  g.fillStyle="#c6dcf6";
  [20,100,200,300].forEach(f=>g.fillText(f,38+(f-20)*1.9,318));
  const h=graphBase("etcLab","ETC    ·    0 to −60 dB     /     ms");
  const peak=Math.max(...ir.map(Math.abs));
  for(let i=0;i<600;i++){
    const v=Math.max(...ir.slice(i*6,i*6+6).map(Math.abs));
    h.fillStyle=i<200?"#77ebd7":"#f5af77";h.fillRect(55+i,290,1,-4*clamp(60+20*Math.log10(v/peak),0,60));
  }
  for(let i=0;i<=150;i+=25)h.fillText(i,48+4*i,319);
}
lab.tabs.push([()=>W("분석","Analysis"),analysisLab]);

design.treated=true;
function treatedAlpha(enabled=design.treated,items=design.items){
  const {alpha,size:[x,y,z]}=data.cfg;
  if(!enabled||!items.length)return alpha;
  const areas=[y*z,y*z,x*z,x*z,x*y,x*y],used=areas.map(()=>0),out=alpha.slice();
  for(const o of items){
    if(o.type<4)continue;
    const [, ,w,d,h]=catalog[o.type];
    const k=o.type===9?4:o.turn?+(o.x>x/2):2+Number(o.y>y/2);
    const part=Math.min(1-used[k],w*(o.type===9?d:h)/areas[k]);
    used[k]+=part;
    out[k]+=part*([.55,.85,.2,.65,.28,.48][o.type-4]-alpha[k]);
  }
  return out;
}
function treatmentLab(){
  const plain=adjustedDecay(roomEstimates(data.cfg.alpha).rt);
  const after=adjustedDecay(roomEstimates(treatedAlpha(true)).rt);
  $("labBody").innerHTML=`<h3>RT60　·　${adjustedDecay(1)!==1?W("간편 보정 추정","Phone fit estimate"):W("면적 가중 예측","Area-weighted estimate")}</h3>
  ${[plain,after].map((v,i)=>`<div style="padding:9px 0">${i?W("적용","Treated"):W("기본","Original")}　<b>${fixed(v,3)} s</b>
  <div style="height:10px;margin-top:7px;border-radius:8px;width:${100*v/Math.max(plain,after)}%;background:${i?"#35bb9b":"#869bd1"}"></div></div>`).join("")}
  <div class="line"><button id="beforeLab">A · ${W("기본","Before")}</button><button id="afterLab">B · ${W("적용","After")}</button></div>
  <div class="card"><h3>${W("강한 벽 반사 지점","Strongest wall bounce")}</h3>
  <output id="bounceLab"></output><p>${W("벽별 평균 흡음만 계산합니다. 같은 벽에서 위치를 옮겨도 결과는 같습니다.","Absorption is averaged per wall. Moving within a wall gives the same estimate.")}</p>
  <button id="panelLab">＋ ${W("여기에 패널 놓기","Place panel here")}</button>
  <div id="extrasLab" class="line" style="margin-top:8px"></div>
  <p>${W("평면에서 끌어 이동 · 편집에서 회전 및 삭제","Drag in Plan · rotate and remove in Edit")}</p></div>
  <button id="gridLab">${W("3D 음압 격자","3D pressure grid")} · ${design.freq} Hz　${design.grid?"ON":"OFF"}</button>
  <p>${W("파랑 −24 → 빨강 +6 dB · 귀 높이의 상대 음압 · WebGL 필요","Blue −24 → red +6 dB · ear-height relative pressure · requires WebGL")}</p>`;
  const peak=stagePaths().filter(t=>t.wall>=0&&t.wall<4).sort((a,b)=>b.amp-a.amp)[0];
  $("panelLab").disabled=!peak.amp;
  $("bounceLab").textContent=!peak.amp?"—":wallNames()[peak.wall]+" · XYZ "+peak.bounce.map(n=>fixed(n)).join(" / ")+" m";
  ["beforeLab","afterLab"].forEach((id,i)=>{
    $(id).classList.toggle("active",!!i===design.treated);
    $(id).onclick=()=>{design.treated=!!i;if(stage.mode==="dry")modeChange("phones");refreshStage();treatmentLab()};
  });
  $("panelLab").onclick=()=>{
    const [x,y]=peak.bounce;
    design.items.push({type:5,x,y,turn:peak.wall<2});design.selected=design.items.length-1;
    design.treated=true;refreshStage();treatmentLab();
  };
  for(let k=4;k<catalog.length;k++){
    const el=document.createElement("button");el.textContent="＋ "+W(...catalog[k]);
    el.onclick=()=>{design.treated=true;$("lab").close();document.querySelector('[data-add="'+k+'"]').click()};
    $("extrasLab").append(el);
  }
  $("gridLab").onclick=()=>{design.grid=!design.grid;$("lab").close();$("iso").click();refreshStage()};
}
lab.tabs.push([()=>W("설계","Treat"),treatmentLab]);

// Import REW frequency/SPL text. Retain only numeric values, never file paths.
function parseREW(text){
  const rows=[];
  for(const line of text.split(/\r?\n/)){
    if(!/^\s*\d/.test(line))continue;
    const [hz,level]=line.trim().split(/[,;\s]+/).map(Number);
    if(hz>=10&&hz<=24000&&Number.isFinite(level)&&Math.abs(level)<300)rows.push([hz,level]);
  }
  rows.sort((a,b)=>a[0]-b[0]);
  const unique=rows.filter((r,i)=>!i||rows[i-1][0]!==r[0]);
  if(unique.length<8)throw Error("No spectrum");
  return unique;
}
function sweep(fs){
  const x=new Float32Array(3*fs),k=3/Math.log(8000/30);
  for(let i=0;i<x.length;i++){
    const t=i/fs;
    x[i]=.032*Math.min(1,t*20,(3-t)*20)*Math.sin(2*Math.PI*30*k*Math.expm1(t/k));
  }
  return x;
}
function deconvolve(x,y,fs,withLead=false){
  const n=2**Math.ceil(Math.log2(x.length+y.length));
  const [a,b]=transform(x,n),[r,i]=transform(y,n);
  let max=0;
  for(let k=0;k<n;k++)max=Math.max(max,a[k]**2+b[k]**2);
  for(let k=0;k<n;k++){
    const d=a[k]**2+b[k]**2+max*1e-6;
    const t=(a[k]*r[k]+b[k]*i[k])/d;
    i[k]=(a[k]*i[k]-b[k]*r[k])/d;r[k]=t;
  }
  fft(r,i,true);
  let peak=0;
  for(let k=0;k<Math.min(fs*1.2,r.length);k++)if(Math.abs(r[k])>Math.abs(r[peak]))peak=k;
  // Preserve both sides of the band-limited pulse for the magnitude response.
  // Decay timing keeps the largest peak as zero.
  const end=peak+Math.round(fs*.55);
  return withLead ? {lag:peak,ir:r.slice(peak,end),response:r.slice(Math.max(0,peak-Math.round(.012*fs)),end)} : r.slice(peak,end);
}
function curveFromIR(ir,fs){
  const n=2**Math.ceil(Math.log2(ir.length)),padded=new Float64Array(n);
  padded.set(ir);
  const db=spectrum(padded);
  return Array.from({length:Math.floor(6000*n/fs)},(_,k)=>[k*fs/n,db[k]]).filter(q=>q[0]>=40);
}
function relativeCurve(rows){
  const low=rows[0][0],high=rows.at(-1)[0];
  const average=f=>{
    let lo=0,hi=rows.length-1;
    while(hi-lo>1){const j=(lo+hi)>>1;if(rows[j][0]<f)lo=j;else hi=j}
    const [a,x]=rows[lo],[b,y]=rows[hi];
    return x+(y-x)*Math.log(f/a)/Math.log(b/a);
  };
  const mid=Array.from({length:37},(_,k)=>200*2**(k/12)).filter(f=>f>=low&&f<=high);
  if(!mid.length)throw Error("Missing reference frequencies");
  const ref=mid.reduce((s,f)=>s+average(f),0)/mid.length;
  return f=>f<low||f>high?NaN:average(f)-ref;
}
function eqHints(fn){
  const bands=Array.from({length:48},(_,k)=>{
    const hz=40*2**(k/12);
    const gain=[-1,0,1].reduce((s,j)=>s+fn(hz*2**(j/12)),0)/3;
    return {hz:Math.round(hz),gain:-Math.min(6,gain*.7),q:3};
  });
  const cuts=[];
  for(const b of bands.filter(b=>b.gain<=-2).sort((a,b)=>a.gain-b.gain)){
    if(cuts.every(c=>Math.abs(Math.log2(c.hz/b.hz))>.45))cuts.push(b);
    if(cuts.length===3)break;
  }
  return cuts;
}

async function measureSweep(channel){
  if(lab.measuring)return;
  const phone=channel==="phone";
  $("spotMap").hidden=true;
  $("quickStart").disabled=$("externalMode").disabled=$("quickMode").disabled=true;
  if(playing)$("play").click();
  $("roomSetup").open=false;$("roomSetup").hidden=true;
  $("importTools").open=false;$("importTools").hidden=true;$("lab").scrollTop=0;
  markProgress(channel==null?[0,1,0,1,0,1]:[channel],-1);
  $("beginSweep").hidden=true;
  if(!phone){$("repeatResults").replaceChildren();$("readingCSV").hidden=true}
  if(!phone){lab.reading=null;lab.groups=null;showReading()}
  const status=$("micStatus"),button=$("beginSweep"),play=$("labPlay");
  let stream,source,tap,mic,url,timer,done=false;
  let moved=false,wake;
  if(phone){
    $("phoneLang").disabled=true;
    navigator.wakeLock?.request("screen").then(lock=>{
      if(done)lock.release();else wake=lock;
    }).catch(()=>{});
  }
  function motion(e){
    const a=e.acceleration;
    if(a&&Math.hypot(a.x,a.y,a.z)>2.5)moved=true;
  }
  if(phone){
    $("quality").textContent=W("마이크 확인 중…","Checking microphone…");
    window.addEventListener("devicemotion",motion);
  }
  lab.measuring=true;
  const mutedControls=["singleSweep","repeatFiles","play","sound","lang","task02","task03","offset","align","rigA","rigB"];
  const savedDisabled=mutedControls.map(id=>$(id).disabled);
  for(const id of mutedControls)$(id).disabled=true;
  const stop=()=>{
    if(done)return;
    document.removeEventListener("visibilitychange",hide);
    window.removeEventListener("pagehide",leave);
    window.removeEventListener("devicemotion",motion);
    if(phone&&!$("quality").children.length)$("quality").textContent="";
    done=true;lab.measuring=false;
    if(phone){
      wake?.release().catch(()=>{});
      $("phoneLang").disabled=false;
      $("sweepMeter").hidden=true;
      $("sweepTime").textContent="";
    }
    $("spotMap").hidden=false;
    $("quickStart").disabled=$("externalMode").disabled=$("quickMode").disabled=false;
    mutedControls.forEach((id,i)=>$(id).disabled=savedDisabled[i]);
    clearTimeout(timer);
    try{source?.stop()}catch{}
    tap?.port.postMessage("stop");tap?.disconnect();mic?.disconnect();
    stream?.getTracks().forEach(t=>t.stop());
    button.disabled=play.disabled=$("clearLab").disabled=$("printLab").disabled=$("testChannel").disabled=$("rewFile").disabled=false;
    $("roomSetup").hidden=false;$("importTools").hidden=false;
    $("abortSweep").hidden=true;$("beginSweep").hidden=false;
    markProgress([0,1,0,1,0,1],-1);
    lab.cleanup=null;
  };
  const hide=()=>{if(document.hidden){stop();status.textContent=W("중단됨","Stopped")}};
  const leave=()=>stop();
  window.addEventListener("pagehide",leave);
  document.addEventListener("visibilitychange",hide);
  lab.cleanup=stop;
  $("abortSweep").onclick=()=>{stop();status.textContent=W("중단됨","Stopped")};
  $("abortSweep").hidden=false;
  button.disabled=play.disabled=$("clearLab").disabled=$("printLab").disabled=$("testChannel").disabled=$("rewFile").disabled=true;
  status.textContent=W("마이크 권한 대기 중","Waiting for microphone access");
  try{
    ctx??=new AudioContext();
    await ctx.resume();
    if(done)return;
    stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,autoGainControl:false,noiseSuppression:false,channelCount:1}});
    if(done){stream.getTracks().forEach(t=>t.stop());return}
    const settings=stream.getAudioTracks()[0].getSettings();
    if(channel==null&&ctx.destination.maxChannelCount===1){
      stop();status.textContent=W("스테레오 출력 장치를 연결하세요.","Connect a stereo output.");return;
    }
    const processing=["echoCancellation","autoGainControl","noiseSuppression"].map((k,i)=>
      ["AEC","AGC","NS"][i]+" "+(settings[k]==null?"?":settings[k]?"ON":"OFF")).join(" · ");
    stream.getAudioTracks()[0].onended=()=>{
      if(!done){stop();status.textContent=W("마이크 연결이 끊겼습니다.","Microphone disconnected.")}
    };
    const worker=`class Capture extends AudioWorkletProcessor{
      constructor(){super();this.port.onmessage=()=>this.closed=true}
      process(inputs){if(this.closed)return false;if(inputs[0][0])this.port.postMessage(inputs[0][0]);return true}
    }registerProcessor("studio-capture",Capture)`;
    if(!lab.captureLoaded){
      url="data:text/javascript;charset=utf-8,"+encodeURIComponent(worker);
      await ctx.audioWorklet.addModule(url);
      lab.captureLoaded=true;
    }
    if(done)return;
    const fs=ctx.sampleRate,x=sweep(fs);
    const order=phone?[0,0,0]:channel==null?[0,1,0,1,0,1]:[channel],runs=[];
    mic=ctx.createMediaStreamSource(stream);
    const next=()=>{
      if(done)return;
      const ch=order[runs.length],label=(phone?"PHONE":"LR"[ch])+" · "+(runs.length+1)+" / "+order.length;
      const y=new Float32Array(Math.round(fs*4.4)),buf=ctx.createBuffer(2,x.length,fs);
      buf.copyToChannel(x,ch);if(phone)buf.copyToChannel(x,1);
      source=ctx.createBufferSource();source.buffer=buf;source.connect(ctx.destination);
      tap=new AudioWorkletNode(ctx,"studio-capture");
      const capture=tap;
      let cursor=0,peak=0,energy=0,noise=0;
      status.textContent=label+W("　측정 중 · 움직이지 마세요","　Keep still");
      markProgress(order,runs.length);
      tap.port.onmessage=({data:chunk})=>{
        if(done||tap!==capture||cursor>=y.length)return;
        try{
          if(!cursor)source.start(ctx.currentTime+.35);
          for(const v of chunk){
            if(cursor>=y.length)break;
            y[cursor++]=v;peak=Math.max(peak,Math.abs(v));energy+=v*v;
            if(cursor<fs*.2)noise+=v*v;
          }
          if(phone&&cursor%4096<chunk.length){
            $("sweepMeter").hidden=false;
            $("sweepMeter").value=cursor/y.length;
            $("sweepTime").textContent=Q("이번 회차","This sweep","今回")+" · "+Math.ceil((y.length-cursor)/fs)+" s";
          }
          if(cursor<y.length)return;
          clearTimeout(timer);
          mic.disconnect();capture.port.postMessage("stop");capture.disconnect();capture.port.onmessage=null;
          source.disconnect();
          const quality=phone?inputCheck(y,fs,peak):null;
          if(phone){
            showCheck(quality,processing);
            if(moved){stop();status.textContent=W("움직임 감지 · 고정 후 재시도","Movement detected. Stabilize and retry.");return}
          }
          if(phone&&quality.reason==="weak"&&peak>=.0001&&runs.length<6&&runs.filter(r=>r.weak).length<2){
            runs.push({tail:null,weak:true});
            if(runs.length>=order.length)order.push(0);
            timer=setTimeout(next,300);return;
          }
          if(quality?quality.reason:peak>.995||peak<.0001||energy<=noise*60){
            stop();
            status.textContent=label+"　"+(peak>=.995?W("입력 과부하 · 음량을 낮춰 다시 시작하세요.","Clipping. Lower volume and retry."):
              W("신호 부족 · 스피커 연결과 주변 소음을 확인하세요.","Weak signal. Check routing and background noise."));
            return;
          }
          const {ir,response,lag}=deconvolve(x,y,fs,true);
          if(phone){
            const bands=sweepCoverage(x,y,fs,lag,quality);
            runs.push({tail:bands.length?tailSample(ir,fs):null,processing,quality,fs,bands});
            if(runs.length>=order.length&&runs.length<7&&!consensus(runs))order.push(0);
          }
          else runs.push({rows:curveFromIR(response,fs),processing,fs,type:"Mic · "+"LR"[ch],channel:ch,stats:decayStats(ir,fs)});
          if(runs.length<order.length){timer=setTimeout(next,180);return}
          stop();
          if(phone){
            lab.phone=consensus(runs);
            const spot=lab.pendingSpot;
            lab.pendingSpot=null;
            phoneSpots();
            if(spot&&spot.key===lab.spotKey&&lab.phone){
              lab.spots.push({...lab.phone,q:spot.q});
              lab.spot=null;phoneSpots();$("spotMap").open=true;
            }
            phoneReport(lab.phone);
            status.textContent="";
            $(spot&&lab.phone?"spotMap":"phoneResult").scrollIntoView({block:"start"});
            return;
          }
          markProgress(order,runs.length);
          if(order.length===1){lab.groups=null;lab.reading=runs[0];showReading()}
          else installRuns(runs);
          status.textContent=W("완료 · 같은 자리의 상대 응답","Complete · relative response at this seat");
          $("lab").scrollTop=Math.max(0,$("lab").scrollTop+(order.length>1?$("repeatResults"):status).getBoundingClientRect().top-$("labTop").getBoundingClientRect().bottom-8);
        }catch{
          stop();status.textContent=W("분석 중단 · 입력과 출력 장치를 확인하세요.","Analysis stopped. Check input and output devices.");
        }
      };
      mic.connect(tap);tap.connect(ctx.destination);
      timer=setTimeout(()=>{stop();status.textContent=W("입력 시간 초과","Input timed out")},11000);
    };
    next();
  }catch(err){
    if(!done){stop();status.textContent=phone&&err.name==="NotAllowedError"?
      Q("Safari 페이지 메뉴 → 웹사이트 설정 → 마이크 허용 후 다시 시도하세요.","Safari page menu → Website Settings → Allow Microphone, then retry.","Safari のサイト設定でマイクを許可し、再試行してください。"):W("마이크 권한과 HTTPS 환경을 확인하거나 REW 파일을 열어 주세요.","Check HTTPS and microphone access or open a REW file.")}
  }
}
function showReading(){
  const m=lab.reading;
  const ch=m?.channel??Number($("testChannel").value),ir=modelIR(ch);
  const pred=relativeCurve(curveFromIR(ir,24000)),actual=m&&relativeCurve(m.rows);
  responsePlot("compareLab",m?[pred,actual]:[pred],"LR"[ch]+"   ·   relative dB   /   Hz");
  const stats=decayStats(ir);
  const fmt=s=>`EDT ${metricText(s.edt)} s　C50 ${metricText(s.c50,1)} dB　C80 ${metricText(s.c80,1)} dB`;
  $("roomLab").textContent="AETHERION　/　"+data.cfg.size.join(" × ")+" m　·　XYZ "+layout().p.map(v=>fixed(v)).join(" / ")+" m";
  $("legendLab").textContent=W("민트 · 예측","Mint · model")+(m?W("　주황 · ","　Amber · ")+m.type:"");
  $("modelLab").textContent=isCustom()?W("자유형 · 1차 반사만 계산","Custom · first reflections only"):W("예측　","Model　")+fmt(stats);
  $("readLab").textContent=m?.stats?"Mic　"+fmt(m.stats):"";
  $("captureInfo").textContent=m?.processing?m.fs+" Hz · "+m.processing+" · "+W("? 미보고","? unreported"):"";
  $("readingCSV").hidden=!m;
  $("readingCSV").onclick=()=>saveCurve(m);
  renderRepeats(m);
  const eq=actual&&m.grade!==0?eqHints(actual):[];
  $("eqLab").innerHTML=eq.map(b=>`<div class="line"><b>${b.hz} Hz</b><output>${fixed(b.gain,1)} dB</output><span>Q ${b.q}</span></div>`).join("")||
    (m?.grade===0?W("재측정 후 확인하세요.","Retest first."):m?W("감쇠 후보 없음","No cuts suggested"):W("측정 후 표시","Waiting for measurement"));
}
function measureLab(){
  $("labBody").innerHTML=`<details class="noPrint" id="roomSetup"></details><div class="noPrint card" id="autoPanel">
  <h3>STEREO　/　${W("내 방 자동 측정","Measure my room")}</h3>
  <strong>${W("왼쪽 3회 · 오른쪽 3회","3 left · 3 right")}　≈ 30 s</strong>
  <p>${W("이 기기를 외부 스테레오 스피커에 연결하세요. 헤드폰을 벗고 음량을 낮춘 뒤, 휴대폰을 귀 높이에 고정하세요.","Connect this device to external stereo speakers. Remove headphones, lower volume and fix the phone at ear height.")}</p>
  <div id="runProgress"></div>
  <button class="active" id="beginSweep">◎　${W("측정 시작","Start measurement")}</button>
  <button hidden id="abortSweep">■　${W("측정 중단","Stop measurement")}</button>
  <p id="micStatus" role="status">${W("30 Hz–8 kHz · 녹음은 기기에서만 처리합니다.","30 Hz–8 kHz · Audio stays on your device.")}</p></div>
  <div id="repeatResults"></div>
  <details class="noPrint" id="importTools"><summary>${W("기존 CSV 비교 · REW · 한 번만 측정","Compare CSVs · REW · single sweep")}</summary>
  <p>${W("채널당 개별 측정 CSV 3개 이상 · 최대 20개","At least 3 individual CSVs per channel · up to 20")}</p>
  <input type="file" id="repeatFiles" multiple accept=".csv" aria-label="Repeat CSV">
  <div class="line"><select id="testChannel" aria-label="Channel"><option value="0">L</option><option value="1">R</option></select>
  <button id="singleSweep">${W("1회 측정","Single sweep")}</button></div>
  <p>REW · TXT / CSV　${W("앞 두 열은 Hz와 dB","First two columns in Hz and dB")}</p>
  <input type="file" accept=".txt,.csv" id="rewFile" aria-label="REW"></details>
  <p id="captureInfo"></p><button class="noPrint" id="readingCSV">↓ CSV · dB</button>
  <h3 id="roomLab"></h3>${labChart("compareLab")}
  <p id="legendLab"></p><div id="modelLab"></div><div id="readLab"></div>
  <div class="card"><h3>PEQ　·　${W("감쇠 제안","Suggested cuts")}</h3><div id="eqLab"></div></div>
  <p>${W("각 곡선은 200–1600 Hz 내 가용 구간의 평균 기준입니다. 마이크·기기 처리가 포함된 상대 응답이며 절대 SPL이 아닙니다. EQ는 자동 적용되지 않습니다.","Each trace references its available 200–1600 Hz mean. Device processing and mic response affect readings. No absolute SPL. EQ is advisory.")}</p>
  <button class="noPrint" id="printLab">↓ PDF · ${W("인쇄 / 저장","Print / save")}</button>
  <button class="noPrint" id="clearLab">${W("결과 지우기","Clear reading")}</button>`;
  phoneSetup();roomForm();
  $("testChannel").value=lab.reading?.channel??0;
  $("testChannel").onchange=()=>{lab.groups=null;lab.reading=null;markProgress([0,1,0,1,0,1],-1);$("rewFile").value="";$("micStatus").textContent="";showReading()};
  markProgress([0,1,0,1,0,1],-1);
  $("beginSweep").onclick=()=>measureSweep(null);
  $("singleSweep").onclick=()=>measureSweep(+$("testChannel").value);
  $("repeatFiles").onchange=e=>importRuns(e.target);
  $("rewFile").onchange=async e=>{
    const f=e.target.files[0],channel=+$("testChannel").value;
    if(!f)return;
    try{
      if(f.size>5000000)throw Error();
      const rows=parseREW(await f.text());relativeCurve(rows);
      if(!e.target.isConnected||lab.measuring)return;
      lab.groups=null;lab.reading={rows,channel,type:"REW · "+"LR"[channel]};
      $("micStatus").textContent=rows.length+" "+W("개 주파수","frequencies");showReading();
    }catch{$("micStatus").textContent=W("REW 형식과 주파수 범위를 확인하세요.","Check REW format and range.")}
  };
  $("clearLab").onclick=()=>{lab.reference=null;lab.groups=null;lab.reading=null;markProgress([0,1,0,1,0,1],-1);$("rewFile").value="";$("micStatus").textContent="";showReading()};
  $("printLab").onclick=()=>window.print();
  showReading();
}
lab.tabs.push([()=>W("측정","Measure"),measureLab]);

// Keep the room in the first phone viewport with the controls immediately below it.
const compactStudio=matchMedia("(max-width:760px)");
function arrangeStudio(){
  const find=id=>document.getElementById(id);
  const guide=document.querySelector(".lab"),credit=find("trackInfo");
  if(compactStudio.matches){
    find("camera").after(guide,credit);
  }else{
    find("labDock").after(credit);
    find("modes").after(guide);
  }
}
compactStudio.addEventListener("change",arrangeStudio);
arrangeStudio();

// Desktop keeps the stage mounted while only the inspector scrolls.
const desktopView=matchMedia("(min-width:981px) and (min-height:560px)");
const deskOrigins=new Map();
function deskJump(id){
  if(!desktopView.matches)return;
  if($("lab").open)$("lab").close();
  if(document.body.classList.contains("wide"))$("focus").click();
  const target=$(id),side=$("deskScroll");
  side.scrollTop+=target.getBoundingClientRect().top-side.getBoundingClientRect().top-8;
  for(const b of $("deskLinks").children)b.setAttribute("aria-current",String(id===b.dataset.jump));
}
function deskMenu(){
  if(!$("deskLinks"))return;
  const links=spatial()?
    [["editor","방","Room"],["furnish","가구","Items"],["pairEdit","배치","Pair"],["surfaces","재질","Walls"],["analytics","음압","Field"],["trackInfo","음원","Track"]]:
    [["editor","방","Room"],["surfaces","재질","Walls"],["comparePanel","좌석","Seats"],["chart","응답","Curve"],["pathsPanel","반사","Paths"]];
  $("deskLinks").replaceChildren(...links.map(([id,ko,en])=>{
    const b=document.createElement("button");
    b.dataset.jump=id;b.textContent=W(ko,en);
    b.onclick=()=>deskJump(id);
    return b;
  }));
}
function desktopLayout(){
  if(matchMedia("print").matches || desktopView.matches===document.body.classList.contains("consoleView"))return;
  const main=document.querySelector("main");
  if($("lab").open)$("lab").close();
  if(desktopView.matches&&!$("deskView")){
    document.body.classList.add("consoleView");
    main.insertAdjacentHTML("beforeend",'<div id="deskView"></div><aside id="deskSide"><div id="deskLinks" data-local></div><div id="deskScroll"></div></aside>');
    function move(dest,...elements){
      for(const el of elements){
        const mark=document.createComment("return");
        el.before(mark);deskOrigins.set(el,mark);$(dest).append(el);
      }
    }
    move("deskView",$("modes"),$("scene"),document.querySelector(".lab"));
    move("deskScroll",$("proposal"),$("editor"),$("analytics"),$("comparePanel"),$("chart").closest("section"),$("pathsPanel"),$("trackInfo"),...document.querySelectorAll("body>footer"));
    move("deskSide",$("lab"));
    deskMenu();
  }else if(!desktopView.matches&&$("deskView")){
    document.body.classList.remove("consoleView");
    for(const [el,mark] of deskOrigins)mark.replaceWith(el);
    deskOrigins.clear();$("deskView").remove();$("deskSide").remove();arrangeStudio();
  }
  if(seat!=null){mapView();chart()}
}

// Debounce the expensive response plots during pointer drags.
function refreshInspector(){
  if(!desktopView.matches||!$("lab").open)return;
  clearTimeout(lab.plotTimer);
  lab.plotTimer=setTimeout(()=>{
    if(!$("lab").open||!desktopView.matches||lab.measuring)return;
    const y=$("lab").scrollTop;
    if(lab.tab===1)lab.redrawRig?.();
    if(lab.tab===2)analysisLab(lab.analysisSide);
    if(lab.tab===3)treatmentLab();
    if(lab.tab===4){if(!$("roomSetup").open)roomForm();showReading()}
    $("lab").scrollTop=y;
  },180);
}
