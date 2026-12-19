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
</style>`);
document.body.insertAdjacentHTML("beforeend",`<dialog data-local id="lab" aria-labelledby="labTitle">
<div id="labTop"><strong id="labTitle"></strong><button id="labPlay"></button><button id="labClose" aria-label="닫기 / Close">✕</button></div>
<div id="labBody"></div></dialog>`);
function labDock(){
  $("labDock").innerHTML=lab.tabs.map(([title],i)=>`<button data-tab="${i}">${i?"":"◈ PRO　"}${title()}</button>`).join("");
  $("labDock").onclick=e=>{
    const i=e.target.dataset.tab;
    if(i==null||!data)return;
    lab.tab=+i;
    $("labTitle").textContent=lab.tabs[i][0]();
    $("lab").showModal();
    $("lab").scrollTop=0;
    lab.tabs[i][1]();
    labFrame();
  };
}
document.getElementById("labClose").onclick=()=>$("lab").close();
document.getElementById("labPlay").onclick=()=>$("play").click();
document.getElementById("lab").onclose=()=>{cancelAnimationFrame(lab.raf);lab.cleanup?.();lab.cleanup=null};
function labFrame(){
  if(!$("lab").open)return;
  $("labPlay").textContent=playing?W("Ⅱ 정지","Ⅱ Stop"):W("▶ 재생","▶ Play");
  if(lab.tab===0)drawScope();
  lab.raf=requestAnimationFrame(labFrame);
}
function monitor(bus){
  bus.connect(ctx.destination);
  const split=ctx.createChannelSplitter(2);
  bus.connect(split);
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
  if(!playing||!b){g.fillText("▶  "+W("재생하여 분석","Play to analyse"),40,155);return}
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
  const summary=r=>{const m=metrics(r);return "Δ "+fixed(m.ms)+" ms　L−R "+fixed(m.level,1)+" dB"};
  function update(){
    refreshStage();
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
