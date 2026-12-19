// Within-device tail comparison. Exclude the dominant direct pulse.
function tailSample(ir,fs){
  function power(a,b){
    let sum=0;
    const start=Math.round(a*fs),end=Math.round(b*fs);
    for(let i=start;i<end;i++)sum+=ir[i]**2;
    return sum/(end-start);
  }
  const floor=Math.max(1e-20,power(.4,.52));
  const early=power(.02,.08),late=power(.08,.24);
  if(!(early>floor*10&&late>floor*2&&early>late&&early>ir[0]**2*1e-10))return null;
  return 10*Math.log10((late-floor)/(early-floor));
}
function phoneSummary(runs){
  const values=runs.map(r=>r.tail);
  if(values.length!==3||!values.every(Number.isFinite))return null;
  const spread=Math.max(...values)-Math.min(...values);
  if(spread>3)return null;
  return {values,value:middle(values),spread,processing:runs[0].processing};
}
function phoneSpots(){
  const key=JSON.stringify([design.plan,data.cfg.size]);
  if(lab.spotKey!==key){
    lab.spotKey=key;lab.twin=null;lab.spots=[];lab.spot=null;lab.phone=null;lab.phoneRef=null;
  }
  const g=planGeometry(),[w,h]=data.cfg.size;
  const root=$("spotMap");
  const count=lab.guideCount||0;
  const guide=count?suggestedPositions(g,w,h,count):[];
  const marker=lab.spot;
  const model=tailPrediction(roomEstimates().rt);
  const compatible=lab.spots.every(s=>s.processing===lab.spots[0].processing&&s.fs===lab.spots[0].fs);
  const r=Math.max(w,h)*.042;
  root.innerHTML=`<summary>${Q("여러 자리 비교","Compare positions","位置を比較")}　${lab.spots.length} / ${count||9}</summary>
    <div class="guideRow">${[0,3,5,9].map(n=>`<button data-grid="${n}" aria-pressed="${count===n}">${n||Q("직접","Free","自由")}</button>`).join("")}</div>
    ${count?`<p>${Q("점선은 추천 위치입니다. 실제 위치를 누르세요.","Dotted targets are suggestions. Tap your actual position.","点線は候補です。実際の場所をタップ。")}</p>`:""}
    <p>${W("평면에서 실제 위치를 누른 뒤 측정하세요. 같은 높이·방향·음량을 유지하세요.","Tap your position, then measure. Keep height, orientation and volume fixed.")}</p>
    <svg id="pickSpot" width="100%" height="170" viewBox="${-r} ${-r} ${w+2*r} ${h+2*r}" style="background:#0c192b;border-radius:14px;touch-action:manipulation">
      <polygon points="${g.points.join(" ")}" fill="#19394b"/>
      ${g.edges.map(e=>`<path d="M${e.a}L${e.b}" fill="none" stroke="#77dacb" stroke-width=".045" stroke-dasharray="${e.open?".16 .12":"none"}"/>`).join("")}
      ${guide.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="#e1f6ff" stroke-dasharray=".06 .06" stroke-width=".03" fill="none"/>`).join("")}
      ${lab.spots.map(({q},i)=>`<circle cx="${q[0]}" cy="${q[1]}" r="${r}" fill="#7fe7d4"/><text x="${q[0]}" y="${q[1]+r*.38}" text-anchor="middle" font-size="${r*1.2}" fill="#102039">${i+1}</text>`).join("")}
      ${marker?`<circle cx="${marker[0]}" cy="${marker[1]}" r="${r*1.2}" stroke="#ffbb68" stroke-width=".06" fill="none"/>`:""}
    </svg>
    <p id="spotHint">${marker?marker.map(n=>fixed(n,1)).join(" × ")+" m":Q("바닥 안을 누르세요.","Tap inside the room.","室内をタップ")}</p>
    <button id="scanSpot" class="active" ${!marker||lab.spots.length>=(count||9)?"disabled":""}>${Q("이 자리 측정","Measure here","ここで測定")}</button>
    <button id="clearSpots">${Q("초기화","Reset","リセット")}</button>
    ${lab.spots.length?`<button id="viewSpots">${Q("3D에서 보기","Show in 3D","3Dで表示")} ↗</button>
      <p>${Q("방 전체 예측","Room prediction","部屋全体の予測")} · ${fixed(model,1)} dB<br>${Q("위치별 측정과 편차","Measured by position · spread","位置別の測定値とばらつき")}</p>`:""}
    ${lab.spots.map(({value,spread},i)=>`<div class="tailRow"><span>${i+1} · Δ${fixed(spread,1)}</span><div><i style="width:${100*10**(value/20)}%"></i></div><b>${fixed(value,1)} dB</b></div>`).join("")}
    <p id="spotAdvice"></p>`;
  root.querySelectorAll("[data-grid]").forEach(button=>{
    button.disabled=+button.dataset.grid>0&&+button.dataset.grid<lab.spots.length;
    button.onclick=()=>{lab.guideCount=+button.dataset.grid;lab.spot=null;phoneSpots()};
  });
  if($("viewSpots"))$("viewSpots").onclick=()=>{
    lab.showSpots=true;$("lab").close();
    if(!spatial())modeChange("phones");
    $("iso").click();
    $("map").scrollIntoView({block:"center"});
  };
  if(lab.spots.length>=2){
    const sorted=lab.spots.slice().sort((a,b)=>a.value-b.value),a=sorted[0],b=sorted.at(-1);
    $("spotAdvice").textContent=!compatible?Q("입력 조건이 달라 비교 보류","Different input settings","入力条件が異なります"):
      sorted[1].value-a.value>Math.max(1,a.spread,sorted[1].spread)?
      W("후반 울림이 가장 약한 위치 후보 · ","Try the least lingering position · ")+(1+lab.spots.indexOf(a)):
      W("차이가 작습니다. 다른 위치도 확인하세요.","Small difference. Try another position.");
  }
  $("pickSpot").onclick=e=>{
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform($("pickSpot").getScreenCTM().inverse());
    const q=[p.x,p.y];
    lab.spot=inRoom(q,g)&&!lab.spots.some(s=>Math.hypot(q[0]-s.q[0],q[1]-s.q[1])<.1)?q:null;
    phoneSpots();
  };
  $("clearSpots").onclick=()=>{lab.spots=[];lab.showSpots=false;lab.spot=null;phoneSpots();mapView()};
  $("scanSpot").onclick=()=>{
    const q=lab.spot;
    if(!q||lab.measuring)return;
    root.open=false;
    $("quickStart").click();
    lab.pendingSpot={q,key};
  };
}

function phoneSetup(){
  const root=$("labBody");
  root.insertAdjacentHTML("afterbegin",`<div id="phonePanel">
    <div class="line"><button class="active" id="quickMode">${Q("휴대폰만","Phone only","スマホのみ")}</button>
    <button id="externalMode">${Q("외부 스피커","Stereo pair","外部スピーカー")}</button></div>
    <section id="phoneCard" class="card">
    <button class="phoneLang" id="phoneLang" aria-label="Language">KO / EN / JA</button>
    <small>V32 · 15–35 s</small>
    <div class="intro"><h2>${Q("내 방, 얼마나 울릴까?","How long does sound linger?","部屋の響きを調べる")}</h2>
    <svg viewBox="0 0 320 70" width="100%" aria-hidden="true">${Array.from({length:65},(_,i)=>{
      const h=3+60*Math.abs(Math.sin(i*.55))*Math.exp(-Math.abs(i-14)/20);
      return `<rect x="${i*4.9}" y="${35-h/2}" width="3" height="${h}" rx="1.5" fill="${i>30?"#db974d":"#38bca6"}"/>`;
    }).join("")}</svg>
    <div class="steps"><span><b>01</b>${Q("연결 해제","Unplug","接続解除")}</span><span><b>02</b>${Q("낮은 음량","Start low","小音量")}</span><span><b>03</b>${Q("귀 높이","Ear level","耳の高さ")}</span></div>
    <p>${Q("이어폰과 Bluetooth를 분리하고 음량을 낮추세요. 마이크와 스피커를 가리지 않게 귀 높이에 고정하세요.","Disconnect headphones and Bluetooth. Start at low volume. Keep the phone still at ear height with both ports clear.","イヤホンとBluetoothを外し、音量を下げて耳の高さに固定。マイクとスピーカーを塞がないでください。")}</p></div>
    <progress id="sweepMeter" hidden max="1" aria-label="Sweep"></progress>
    <div id="sweepTime" role="status"></div>
    <div id="quality" role="status"></div><details id="spotMap"></details>
    <button class="active" id="quickStart">◎　${Q("간편 측정 시작","Start phone check","測定開始")}</button>
    <p>${Q("마이크 허용 후 소리가 3~7번 납니다. 녹음은 기기 안에서만 처리합니다.","Allow microphone access for 3–7 sweeps. Audio stays on this device.","マイクを許可すると3〜7回鳴ります。音声処理は端末内のみ。")}</p>
    <button id="motionOpt" hidden></button>
    <div id="savedNotice" role="status"></div>
    <div id="phoneResult" role="status"></div>
    <details id="archive"></details></section></div>`);
  function choose(on){
    root.classList.toggle("phoneOnly",on);
    $("quickMode").classList.toggle("active",on);
    $("externalMode").classList.toggle("active",!on);
    $("phoneCard").hidden=!on;
    if(!on&&lab.reading)showReading();
  }
  $("quickMode").onclick=()=>choose(true);
  $("externalMode").onclick=()=>choose(false);
  $("quickStart").onclick=()=>{
    $("phoneResult").replaceChildren();
    lab.pendingSpot=null;lab.twin=null;designReport();lab.phone=null;measureSweep("phone");
  };
  $("phoneLang").textContent=["한국어","English","日本語"][lab.locale??(english?1:0)]+" ⌄";
  $("phoneLang").onclick=()=>{
    if(lab.measuring)return;
    lab.locale=((lab.locale??(english?1:0))+1)%3;
    preferences.setItem("phoneLocale",String(lab.locale));
    $("phonePanel").remove();phoneSetup();
  };
  const opt=$("motionOpt");
  if(typeof window.DeviceMotionEvent?.requestPermission==="function"&&!lab.motionAllowed){
    opt.hidden=false;
    opt.textContent=Q("선택 · 움직임 감지 허용","Optional · Enable motion checks","任意 · 動きの検出を許可");
    opt.onclick=async()=>{
      if(lab.measuring)return;
      try{lab.motionAllowed=await DeviceMotionEvent.requestPermission()==="granted"}catch{}
      opt.textContent=lab.motionAllowed?Q("감지 권한 허용","Motion allowed","許可済み"):Q("감지 불가 · 고정하세요","Keep still · Sensor unavailable","検出不可・固定してください");
    };
  }
  choose(true);phoneSpots();archivePanel();
  if(lab.phone)phoneReport(lab.phone);
}
// A diffuse, single-slope energy decay scenario. Fit two repeats and
// validate the direction of the update on a separate third capture.
function tailPrediction(seconds){
  const k=6*Math.LN10/seconds;
  const mean=(a,b)=>(Math.exp(-a*k)-Math.exp(-b*k))/(k*(b-a));
  return 10*Math.log10(mean(.08,.24)/mean(.02,.08));
}
function fitDecay(result){
  if(result?.attempts>3||!result?.values||result.spread>1.5||result.processing.includes("ON"))return null;
  const [a,b,c]=result.values,target=(a+b)/2;
  const base=roomEstimates().rt;
  let factor=1;
  for(let i=70;i<=130;i++){
    const error=f=>Math.abs(tailPrediction(base/f)-target);
    if(error(i/100)<error(factor))factor=i/100;
  }
  const raw=Math.abs(tailPrediction(base)-c),fit=Math.abs(tailPrediction(base/factor)-c);
  if(!Number.isFinite(raw+fit)||fit>2||raw-fit<Math.max(.5,result.spread))return null;
  return {factor,raw,fit,base,key:JSON.stringify([design.plan,data.cfg.size,data.cfg.alpha])};
}
function adjustedDecay(seconds){
  return lab.twin?.key===JSON.stringify([design.plan,data.cfg.size,data.cfg.alpha])?
    seconds/lab.twin.factor:seconds;
}

function twinCard(result){
  const host=$("twinFit");
  const candidate=fitDecay(result),active=lab.twin?.result===result;
  host.innerHTML=`<summary>${W("내 방 모델과 비교","Compare with my room")} · ${data.cfg.size.join(" × ")} m</summary>
    <p>${W("먼저 내 방 만들기에서 치수와 재질을 맞추세요. 단순한 지수 감쇠를 가정합니다.","Set dimensions and finishes first. Assumes exponential decay.")}</p>
    <div class="tailRow"><span>${W("모델","Model")}</span><div><i style="width:${100*10**(tailPrediction(roomEstimates().rt)/20)}%"></i></div><b>${fixed(tailPrediction(roomEstimates().rt),1)} dB</b></div>
    <div class="tailRow"><span>${W("측정","Phone")}</span><div><i style="width:${100*10**(result.value/20)}%"></i></div><b>${fixed(result.value,1)} dB</b></div>
    ${candidate?`<h3>${W("3회차 오차","Sweep 3 error")}　${fixed(candidate.raw,1)} → ${fixed(candidate.fit,1)} dB</h3>
      <p>${W("모델 잔향 추정","Model decay estimate")}　${fixed(candidate.base)} → ${fixed(candidate.base/candidate.factor)} s</p>
      <button class="active" id="toggleTwin">${active?W("원본 복원","Restore original"):W("설계에 보정 적용","Use fit in design")}</button>`:
      `<p>${W("보정 보류 · 반복 편차나 기기 처리, 3회차 오차를 확인하세요.","Fit withheld. Check repeat spread, device processing and third-sweep agreement.")}</p>`}
    <p>${W("1·2회로 맞추고 3회로 점검한 실험적 추정입니다. 개별 벽이나 재생음은 바뀌지 않습니다.","Experimental estimate from two runs checked on the third. Does not change wall properties or playback.")}</p>`;
  if(candidate)$("toggleTwin").onclick=()=>{
    lab.twin=active?null:{...candidate,result};
    designReport();twinCard(result);
  };
}

function phoneReport(result){
  const panel=$("phoneResult");
  if(!result){
    panel.textContent=W("울림을 분리하지 못했습니다. 조용한 곳에서 휴대폰을 고정하고 다시 시도하세요.","No stable decay detected. Retry in quiet conditions with a steady phone.");
    return;
  }
  const ref=lab.phoneRef,delta=ref?result.value-ref.value:0;
  const compatible=!ref||(ref.fs===result.fs&&ref.processing===result.processing);
  const clear=compatible&&ref&&Math.abs(delta)>Math.max(1,ref.spread,result.spread);
  const title=ref===result?Q("기준을 저장했어요","Baseline pinned","基準を保存しました"):!compatible?Q("입력 조건이 달라요","Input settings changed","入力条件が変わりました"):!ref?Q("첫 비교 기준을 만드세요","Set a starting point","基準を設定"):
    !clear?Q("뚜렷한 변화가 없어요","No clear change","明確な変化なし"):
    delta<0?Q("울림이 더 빨리 줄었어요","Faster decay","響きが短くなりました"):Q("울림이 더 오래 남아요","More lingering energy","響きが長くなりました");
  const tip=delta<0?Q("바뀐 상태에서 말소리가 더 또렷한지 직접 들어 보세요.","Listen to speech and check whether you prefer the change.","声が聞き取りやすくなったか確認してください。"):
    Q("이전 상태로 돌아가 차이가 반복되는지 확인하세요.","Restore the previous setup and check that the change repeats.","元の状態に戻し、差が再現するか確認します。");
  const bar=(r,name)=>`<div class="tailRow"><span>${name}</span>
    <div><i style="width:${100*Math.pow(10,r.value/20)}%"></i></div><b>${fixed(r.value,1)} dB</b></div>`;
  panel.innerHTML=`<small>${Q("반복 편차","Repeat spread","ばらつき")}　${fixed(result.spread,1)} dB</small>
    ${result.attempts?`<p>${Q("채택","Kept","採用")} ${result.values.length}/${result.attempts} · ${Q("최소 신호 차이","Min. margin","最小信号差")} ${fixed(result.margin,1)} dB<br>${Q("일관된 신호","Consistent signal","共通信号")} · ${result.bands.join(" / ")||"—"} Hz</p>`:""}
    <h2>${title}</h2>
    ${compatible&&ref?`<b>${Q("변화","Change","変化")} · ${delta>0?"+":""}${fixed(delta,1)} dB</b>`:""}
    <section id="coach"></section>
    ${compatible&&ref?bar(ref,Q("기준","Before","基準")):""}${bar(result,Q("현재","Now","現在"))}
    <p>${W("막대가 짧을수록 초반 대비 후반 울림이 약합니다.","Shorter bars indicate less late energy relative to early energy.")}</p>
    <div class="nextTry">${!compatible?Q("기준을 새로 저장하세요.","Pin a new baseline.","基準を再設定してください。"):ref&&clear?tip:Q("기준 저장 후 한 가지만 바꿔 다시 측정하세요.","Pin a baseline and change one thing before retesting.","基準を保存し、1つだけ変更して再測定します。")}</div>
    <div class="line"><button id="pinPhone">${Q("현재 기준 저장","Pin current","基準を保存")}</button>
    <button id="repeatPhone" class="active">${Q("다시 측정","Retest","再測定")}</button></div>
    <div id="storeCheck"></div>
    <details id="twinFit"></details>
    <details><summary>${Q("판정 기준과 한계","Method & limits","方法と制限")}</summary>
    <p>${W("20–80 ms 대비 80–240 ms의 평균 에너지입니다. 1 dB와 두 편차를 모두 넘는 변화만 표시합니다. 기기 처리 영향이 포함되며 절대 잔향 시간이나 명료도가 아닙니다.","Mean power at 80–240 ms relative to 20–80 ms. Changes must exceed 1 dB and both spreads. Includes device effects. Cannot establish RT60 or clarity.")}</p>
    <p>${result.processing}</p><button id="forgetPhone">${Q("이번 측정 지우기","Clear session","今回の測定を消去")}</button></details>`;
  savePanel(result);
  roomCoach(result);
  twinCard(result);
  $("pinPhone").onclick=()=>{lab.phoneRef=result;$("savedNotice").textContent="";phoneReport(result);$("pinPhone").textContent=Q("✓ 기준 저장됨","✓ Pinned","✓ 保存済み")};
  $("repeatPhone").onclick=()=>$("quickStart").click();
  $("forgetPhone").onclick=()=>{lab.twin=null;designReport();lab.phoneRef=lab.phone=null;$("savedNotice").textContent="";lab.spots=[];lab.spot=null;phoneSpots();panel.replaceChildren()};
}
document.head.insertAdjacentHTML("beforeend",`<style>
#labBody.phoneOnly>:not(#phonePanel):not(#autoPanel),#labBody.phoneOnly #autoPanel>:not(#micStatus):not(#abortSweep):not(#runProgress){display:none!important}
#lab #phoneCard[hidden],#lab #phonePanel[hidden]{display:none!important}
#lab #phoneCard{margin-top:12px;background:linear-gradient(145deg,#42cab217,transparent)}
#lab #phoneCard small{color:var(--mint);font-weight:700;letter-spacing:2px}
#lab #phoneCard h2{font-size:21px;letter-spacing:-.6px;margin:6px 0}
#lab #twinFit{border:1px solid #819ab544;border-radius:10px;padding:10px;margin:12px 0}
#lab #spotMap{margin:8px 0;padding:7px;background:#7f9cbe12;border-radius:12px}
#lab #spotMap summary{color:var(--mint);padding:6px;cursor:pointer}
#lab #quickStart{width:100%;font-size:16px;min-height:50px}
#lab #phoneResult:not(:empty){margin-top:12px;border-top:1px solid #809abb55;padding-top:10px}
#labBody.phoneOnly #runProgress{display:none!important}
#labBody.phoneOnly #autoPanel:has(#abortSweep:not([hidden])){position:sticky;bottom:0;background:#102038;color:white;z-index:1}
#labBody.phoneOnly:has(#spotMap[open]) #quickStart{display:none}
#labBody.phoneOnly #autoPanel:has(#micStatus:empty){display:none}
.tailRow{display:grid;grid-template-columns:50px 1fr 80px;align-items:center;margin:10px 0;font-size:13px}
.tailRow div{background:#8398ba33;border-radius:12px}
.tailRow i{display:block;height:12px;border-radius:12px;background:#32b49b}
.tailRow:has(+.tailRow) i{background:#e49c4a}
.tailRow b{text-align:right}
.nextTry{background:#3bc9a417;border-left:3px solid var(--mint);padding:10px;margin:10px 0;border-radius:6px}
</style>`);

// Relative digital levels only. No absolute microphone calibration.
function inputCheck(y,fs,peak){
  const db=(a,b)=>{
    let sum=0;
    const start=Math.round(a*fs),end=Math.round(b*fs);
    for(let i=start;i<end;i++)sum+=y[i]*y[i];
    return 10*Math.log10(Math.max(1e-12,sum/(end-start)));
  };
  const before=db(.05,.25),after=db(4.15,4.38),signal=db(.5,3.3);
  const margin=signal-Math.max(before,after);
  return {before,after,margin,reason:peak>=.995?"clip":peak<.0001||margin<10?"weak":""};
}
function showCheck(q,processing){
  const box=$("quality");
  const v=n=>Math.round(n)+" dB";
  box.innerHTML=`<div>${Q("입력 여유도","Signal / background","信号と背景音の差")} <b>${v(q.margin)}</b></div>
    <div>${Q("전후 배경","Background","前後の背景音")} <b>${Math.round(q.before)} → ${Math.round(q.after)} dBFS</b></div>
    <div>${Q("기기 처리","Processing","端末処理")} <b>${processing}</b></div>
    ${processing.includes("?")?W("? = 기기 미보고","? = unreported"):""}`;
  box.style.borderColor=q.reason?"#e49744":"#35bba5";
}
document.head.insertAdjacentHTML("beforeend",`<style>
#quality:not(:empty){padding:10px 12px;border:1px solid #7496ac55;border-radius:14px;font-size:12px;line-height:1.8;background:#5683ad0b}
#quality div{display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap}
#quality b{font-variant-numeric:tabular-nums}
</style>`);

// Require a strict majority of attempts. Never calibrate on a selected holdout.
function consensus(runs){
  const valid=runs.filter(r=>Number.isFinite(r.tail));
  if(valid.length<3)return null;
  const center=middle(valid.map(r=>r.tail));
  const keep=valid.filter(r=>Math.abs(r.tail-center)<=1.5);
  if(keep.length<3||keep.length*2<=runs.length||valid.length-keep.length>1)return null;
  const values=keep.map(r=>r.tail),spread=Math.max(...values)-Math.min(...values);
  if(spread>1.5)return null;
  return {value:middle(values),values,spread,attempts:runs.length,fs:keep[0].fs,
    processing:keep[0].processing,margin:Math.min(...keep.map(r=>r.quality.margin)),
    bands:keep[0].bands.filter(b=>keep.every(r=>r.bands.includes(b)))};
}
// Compare sweep segments to the quiet windows. These are usable excitation
// ranges, not estimates of room response or frequency-specific decay.
function sweepCoverage(x,y,fs,lag,quality){
  const out=[];
  for(const hz of [250,500,1000,2000,4000]){
    const at=Math.round(fs*3*Math.log(hz/30)/Math.log(8000/30));
    let xx=0,xy=0,yy=0;
    const n=Math.round(.16*fs);
    for(let i=at-n/2|0;i<at+Math.floor(n/2);i++){
      const a=x[i],b=y[i+lag];
      xx+=a*a;xy+=a*b;yy+=b*b;
    }
    if(10*Math.log10(yy/n)>Math.max(quality.before,quality.after)+15&&
      Math.abs(xy)>.15*Math.sqrt(xx*yy))out.push(hz);
  }
  return out;
}

document.head.insertAdjacentHTML("beforeend",`<style>
#lab #phoneCard{position:relative;overflow:visible;border:1px solid #4cc6ad55;border-radius:22px;padding:18px;background:radial-gradient(ellipse at 100% 0%,#37caba24,transparent 68%),linear-gradient(150deg,#89c6df0c,#5194af08)}
#lab #phonePanel button{min-height:46px;border-radius:14px;touch-action:manipulation}
#phonePanel>.line>button{flex:1}
#lab #phoneCard h2{line-height:1.24;font-size:clamp(21px,5vw,28px);letter-spacing:-.04em;margin:10px 0}
#lab #quickStart,#lab #scanSpot{background:linear-gradient(115deg,#73f5ce,#44d3d7);color:#052734;font-weight:800;box-shadow:0 6px 20px #13b49d23;border:0;width:100%;font-size:16px;min-height:54px}
#lab #phoneCard p{font-size:14px;line-height:1.55}
#lab #quickStart:disabled{opacity:.55}
#phonePanel progress{width:100%;height:9px;accent-color:#23b9aa}
#lab #phonePanel:has(#phoneResult:not(:empty)) #quickStart,#lab #phonePanel:has(#phoneResult h2) .intro{display:none}
#lab #phonePanel:has(#phoneResult:not(:empty):not(:has(h2))) #quickStart{display:block}
#lab #phoneCard .steps{display:grid;grid-template-columns:1fr 1fr 1fr;gap:5px;margin:12px 0}
#lab .steps span{padding:12px 2px;text-align:center;background:#549dba15;border-radius:11px;font-size:12px}
#lab .steps b{display:block;font-size:17px;color:var(--mint);margin-bottom:4px}
#lab .phoneLang{float:right;font-size:12px;min-height:34px;padding:4px 10px}
#labBody.phoneOnly:has(#abortSweep:not([hidden])) #quickStart{display:none}
#labBody.phoneOnly #autoPanel:has(#abortSweep:not([hidden])){border-radius:16px;padding:12px;box-shadow:0 -6px 28px #08243130}
#labBody.phoneOnly #autoPanel #micStatus{color:inherit}
#labBody.phoneOnly #abortSweep{width:100%;min-height:46px}
</style>`);
window.addEventListener("load",()=>{
  if(location.hash!=="#measure")return;
  let attempts=0;
  const timer=setInterval(()=>{
    const button=document.querySelector('[data-tab="4"]');
    if(++attempts>150||$("lab").open)return clearInterval(timer);
    if(button&&data){clearInterval(timer);button.click()}
  },100);
});

function Q(ko,en,ja){
  if(lab.locale==null&&/^[012]$/.test(preferences.getItem("phoneLocale")))lab.locale=+preferences.getItem("phoneLocale");
  return [ko,en,ja][lab.locale??(english?1:0)];
}

function roomCoach(result){
  const goals=[
    [Q("음악","Music","音楽"),Q("좌석을 벽에서 30 cm 앞으로 옮긴 뒤 같은 곡의 보컬 위치를 비교하세요.","Move the seat 30 cm from the wall. Listen for vocal focus on the same track.","席を壁から30 cm前に動かし、同じ曲の歌声を比べます。")],
    [Q("영화","Film","映画"),Q("커튼을 닫고 같은 대사를 들어 보세요.","Close the curtains and replay the same dialogue.","カーテンを閉じ、同じ台詞を聞き比べます。")],
    [Q("녹음","Recording","録音"),Q("옆 벽에 두꺼운 천을 걸고 같은 문장을 녹음해 비교하세요.","Hang a thick blanket along a side wall and record the same phrase.","横の壁に厚い布を掛け、同じ文を録音します。")],
    [Q("회의","Calls","会議"),Q("책상을 벽에서 20 cm 떼고 같은 자리에서 말소리를 확인하세요.","Move the desk 20 cm away from the wall and compare speech.","机を壁から20 cm離し、声を比べます。")],
    [Q("생활","Living","日常"),Q("러그를 한 장 깔고 같은 자리에서 다시 측정하세요.","Try a rug, then retest at the same spot.","ラグを敷き、同じ位置で再測定します。")]
  ];
  const strong=result.margin>=20&&result.spread<=1&&!/[?]|ON/.test(result.processing)&&result.attempts===3;
  const note=strong?Q("반복 일치","Consistent","安定"):Q("참고용","Indicative","参考値");
  const index=lab.goalIndex??0;
  const host=$("coach");
  host.innerHTML=`<div class="gauge" style="--amount:${Math.min(100,100*10**(result.value/10))}%"><b>${fixed(result.value,1)}<br>dB</b></div>
    <div><small>${note}</small><strong>${Q("초반 대비 후반 에너지","Late vs early power","初期に対する後期の強さ")}</strong>
    ${Q("낮을수록 빨리 줄어요","Lower means less lingering","低いほど響きが短い")}</div>
    <div class="goalList">${goals.map(([name],i)=>`<button aria-pressed="${i===index}" data-use="${i}">${name}</button>`).join("")}</div>
    <div class="experiment"><b>${Q("다음 실험","Next experiment","次の試み")}</b> · ${goals[index][1]}</div>`;
  host.querySelectorAll("button").forEach(b=>b.onclick=()=>{
    lab.goalIndex=+b.dataset.use;roomCoach(result);
    host.querySelector('[aria-pressed=true]').focus({preventScroll:true});
  });
}
document.head.insertAdjacentHTML("beforeend",`<style>
#coach{display:grid;grid-template-columns:80px 1fr;gap:13px;align-items:center;font-size:13px;line-height:1.55;margin:14px 0}
#coach .gauge{display:grid;place-items:center;border-radius:50%;height:80px;background:conic-gradient(#3bd4bc var(--amount),#779abe38 0)}
#coach .gauge b{display:grid;place-content:center;border-radius:50%;width:70px;height:70px;background:#102338;color:#efffff;text-align:center;font:700 15px/1.3 system-ui}
#coach strong{display:block;font-size:16px}
#coach .experiment,#coach .goalList{grid-column:1/-1}
#coach .goalList{display:flex;flex-wrap:wrap;gap:5px}
#coach button{font-size:12px;padding:4px 8px;flex:auto}
#coach button[aria-pressed=true]{background:#58dec2;color:#092b35}
#coach .experiment{border-left:3px solid #46c6af;background:#61b3bb15;padding:10px 12px;border-radius:0 10px 10px 0}
</style>`);

function suggestedPositions(g,w,h,count){
  const targets=count===3?[[.5,.5],[.23,.5],[.77,.5]]:
    count===5?[[.5,.5],[.24,.24],[.76,.24],[.24,.76],[.76,.76]]:
    [1,3,5].flatMap(y=>[1,3,5].map(x=>[x/6,y/6]));
  const grid=[];
  for(let x=1;x<24;x++)for(let y=1;y<24;y++){
    const q=[w*x/24,h*y/24];
    if(inRoom(q,g))grid.push(q);
  }
  const used=lab.spots.map(s=>s.q),points=[];
  for(const [x,y] of targets){
    if(used.length>=count)break;
    const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),goal=[w*x,h*y];
    if(used.some(q=>d(q,goal)<Math.min(w,h)*.12))continue;
    const near=grid.filter(q=>used.every(a=>d(q,a)>.12*Math.min(w,h)))
      .sort((a,b)=>d(a,goal)-d(b,goal))[0];
    if(near){points.push(near);used.push(near)}
  }
  return points;
}
function plotChecks(P,g,text){
  if(!lab.showSpots||!lab.spots?.length||lab.spotKey!==JSON.stringify([design.plan,data.cfg.size]))return;
  g.save();
  lab.spots.forEach(({q,value},i)=>{
    const [x,y]=P([...q,.04]);
    g.fillStyle="#101f34";g.strokeStyle="#6de4cc";g.lineWidth=1.5;
    g.beginPath();g.moveTo(x,y);g.lineTo(x,y-20);g.stroke();
    g.beginPath();g.roundRect(x-37,y-41,74,22,8);g.fill();g.stroke();
    text((i+1)+" · "+fixed(value,1),x,y-26,"#ffffff");
  });
  g.restore();
}

document.head.insertAdjacentHTML("beforeend",`<style>
.guideRow{display:flex;gap:6px;margin:8px 0}
.guideRow button{flex:1}
#lab .guideRow [aria-pressed=true]{background:#59e3c1;color:#0e2635}
#spotMap .tailRow{grid-template-columns:74px 1fr 74px}
#lab #viewSpots{color:var(--mint)}
</style>`);

const historyKey="acoustic.phone.v32";
function readHistory(){
  try{
    const items=JSON.parse(localStorage.getItem(historyKey));
    return items.filter(r=>Number.isFinite(r.value)&&r.value<=0&&Number.isFinite(r.spread)&&r.spread>=0&&
      Number.isFinite(r.fs)&&Number.isSafeInteger(r.time)&&Number.isInteger(r.change)&&r.change>=0&&r.change<=5&&
      typeof r.room==="string"&&typeof r.processing==="string"&&/^[A-Z ?·]+$/.test(r.processing)).slice(0,24);
  }catch{return []}
}
function changeLabels(){
  return [Q("기준","Baseline","基準"),Q("커튼","Curtain","カーテン"),Q("러그","Rug","ラグ"),Q("좌석","Seat","座席"),Q("가구","Furniture","家具"),Q("기타","Other","その他")];
}
function archivePanel(){
  const el=$("archive");
  const rows=readHistory();
  const labels=changeLabels();
  el.innerHTML=`<summary>${Q("이 기기의 기록","On this device","端末内の履歴")} · ${rows.length}/24</summary>
    <p>${Q("저장한 수치와 평면 정보만 보관합니다. 같은 기기·방·음량·방향을 확인하세요.","Only saved metrics and room geometry stay here. Check the device, room, volume and orientation.","数値と間取りのみ保存。同じ端末・部屋・音量・向きで比較します。")}</p>
    ${rows.map((r,i)=>`<div class="savedCheck"><span>${new Date(r.time).toLocaleDateString()} · ${labels[r.change]}<br><b>${fixed(r.value,1)} dB</b> · Δ${fixed(r.spread,1)}</span>
      <button data-baseline="${i}" ${r.room!==lab.spotKey?"disabled":""}>${Q("기준 선택","Use","選択")}</button>
      <button data-delete="${i}" aria-label="Delete ${i+1}">×</button></div>`).join("")}`;
  el.querySelectorAll("[data-baseline]").forEach(b=>b.onclick=()=>{
    if(lab.measuring)return;
    lab.phoneRef=rows[+b.dataset.baseline];el.open=false;
    if(lab.phone)phoneReport(lab.phone);
    $("savedNotice").textContent=Q("선택한 기준","Selected baseline","選択した基準")+" · "+fixed(lab.phoneRef.value,1)+" dB";
  });
  el.querySelectorAll("[data-delete]").forEach(b=>b.onclick=()=>{
    const i=+b.dataset.delete;
    if(!confirm(Q("이 기록을 삭제할까요?","Delete this reading?","この記録を削除しますか？")))return;
    const [item]=rows.splice(i,1);
    try{localStorage.setItem(historyKey,JSON.stringify(rows))}catch{return}
    if(lab.phoneRef?.time===item.time){
      lab.phoneRef=null;$("savedNotice").textContent="";
      if(lab.phone)phoneReport(lab.phone);
    }
    archivePanel();
  });
}
function savePanel(result){
  const labels=changeLabels();
  $("storeCheck").innerHTML=`<select id="changeType" aria-label="Change">${labels.map((label,i)=>`<option value="${i}">${label}</option>`).join("")}</select>
    <button id="saveLocal">${Q("기록 저장","Save","保存")}</button>
    <button id="phonePrint">PDF ↗</button><span role="status" id="saveState"></span>`;
  $("phonePrint").onclick=()=>window.print();
  $("saveLocal").onclick=()=>{
    const {value,spread,processing,fs}=result;
    const change=+$("changeType").value;
    const rows=readHistory();
    if(rows.length>=24){$("saveState").textContent=Q("기록을 하나 삭제하세요.","Remove a reading first.","先に1件削除してください。");return}
    const item={time:Date.now(),room:lab.spotKey,change,value,spread,processing,fs};
    try{
      localStorage.setItem(historyKey,JSON.stringify([item,...rows]));
      if(readHistory()[0]?.time!==item.time)throw Error();
      $("saveLocal").disabled=true;
      $("saveState").textContent="✓ "+labels[change];
      archivePanel();
    }catch{$("saveState").textContent=Q("저장 불가 · PDF로 보관하세요.","Storage unavailable. Print to PDF.","保存できません。PDFを利用してください。")}
  };
}
document.head.insertAdjacentHTML("beforeend",`<style>
#archive{padding:10px 0}
#phoneResult,#spotMap{scroll-margin-top:76px}
#lab .phoneOnly:has(#abortSweep:not([hidden])) #archive,#lab .phoneOnly:has(#abortSweep:not([hidden])) #motionOpt{display:none}
#lab #motionOpt{font-size:12px}
#lab #motionOpt[hidden]{display:none!important}
#archive summary{cursor:pointer;line-height:44px}
.savedCheck,#storeCheck{display:flex;align-items:center;gap:6px;flex-wrap:wrap;padding:9px 0;border-top:1px solid #829ab944;font-size:13px}
.savedCheck span{flex:1}
#storeCheck select{color:inherit;background:#7c98bf15;font-size:16px;border-radius:12px}
@media print{
#lab #phonePanel button,#lab #phonePanel details,#phonePanel .intro,#lab #storeCheck select,#phoneCard>p,#lab .goalList,#autoPanel{display:none!important}
#lab #phoneCard{background:white!important;color:#152640;print-color-adjust:exact}
#lab #phoneCard p{color:#27374a}
#lab #phoneCard:before{content:"Aetherion   /   Acoustic Studio   ·   Relative decay";display:block}
}
</style>`);
