
function drawGaps(details){
  const g=$("gapChart").getContext("2d");
  const limit=Math.max(6,Math.ceil(Math.max(...details.map(r=>Math.abs(r.delta)))/3)*3);
  g.fillStyle="#0b1628";g.fillRect(0,0,660,228);
  g.font="20px system-ui";g.textAlign="right";
  for(const v of [-limit,0,limit]){
    const y=99-v/limit*75;
    g.fillStyle="#2c435c";g.fillRect(63,y,572,2);
    g.fillStyle="#c5daee";g.fillText((v>0?"+":"")+v,52,y+6);
  }
  g.textAlign="center";
  details.forEach(({hz,delta,span},i)=>{
    const x=78+i*27;
    g.fillStyle=delta>=0?"#ffbb77":"#71e3cb";
    g.fillRect(x-10,100,20,-75*delta/limit);
    if(span>3){g.fillStyle="#fff";g.fillText("*",x,23)}
    if(i%4===0){
      g.fillStyle="#c5daee";g.fillText(hz>=1000?hz/1000+"k":hz,x,212);
    }
  });
}

// Third-octave energies. Normalize independently so changes in level do not
// masquerade as changes in response shape.
const repeatHz=[50,63,80,100,125,160,200,250,315,400,500,630,800,1000,1250,1600,2000,2500,3150,4000,5000];
function middle(values){
  const a=values.slice().sort((x,y)=>x-y),i=a.length>>1;
  return a.length%2?a[i]:(a[i]+a[i-1])/2;
}
function relativeBands(rows){
  const bands=repeatHz.map(hz=>{
    let power=0,n=0;
    const edge=2**(1/6);
    for(const [f,v] of rows){
      if(f<hz/edge)continue;
      if(f>=hz*edge)break;
      power+=10**(v/10);n++;
    }
    if(!n||!Number.isFinite(power)||!power)throw Error("Missing band");
    return 10*Math.log10(power/n);
  });
  const ref=bands.slice(6,16).reduce((a,b)=>a+b,0)/10;
  return bands.map(v=>v-ref);
}
function summarizeRuns(runs,channel){
  const bands=runs.map(r=>relativeBands(r.rows));
  const ranges=repeatHz.map((hz,i)=>{
    const a=bands.map(row=>row[i]);
    return {hz,value:middle(a),span:Math.max(...a)-Math.min(...a)};
  });
  const spans=ranges.map(r=>r.span);
  const max=Math.max(...spans),typical=middle(spans);
  const grade=typical<=1&&max<=3?2:typical<=2&&max<=6?1:0;
  const normalized=runs.map(r=>relativeCurve(r.rows));
  const rows=runs[0].rows.map(([f])=>[f,middle(normalized.map(fn=>fn(f)).filter(Number.isFinite))])
    .filter(([,v])=>Number.isFinite(v));
  const stats=runs.every(r=>r.stats)?Object.fromEntries(["edt","c50","c80"].map(k=>
    [k,middle(runs.map(r=>r.stats[k]).filter(Number.isFinite))])):null;
  const {fs,processing}=runs[0];
  return {channel,runs,ranges,grade,max,typical,rows,stats,fs,processing,
    type:(fs?"Mic":"CSV")+" · "+"LR"[channel]+" × "+runs.length};
}
function compareRuns(group){
  const pred=relativeBands(curveFromIR(modelIR(group.channel),24000));
  const details=group.ranges.map((d,i)=>({...d,pred:pred[i],delta:d.value-pred[i]}));
  const mae=details.reduce((sum,d)=>sum+Math.abs(d.delta),0)/details.length;
  return {details,mae,worst:details.slice().sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))[0]};
}
function installRuns(runs){
  const groups=[0,1].map(channel=>{
    const set=runs.filter(r=>r.channel===channel);
    if(!set.length)return null;
    if(set.length<3)throw Error("Insufficient repeats");
    return summarizeRuns(set,channel);
  });
  lab.groups=groups;lab.reading=groups[0]||groups[1];
  $("testChannel").value=lab.reading.channel;
  showReading();
}
function gradeName(grade){
  return W(["재측정","보통","높음"],["Repeat","Fair","High"])[grade];
}
function adviceFor(group,worst){
  if(!group.grade||worst.span>3)return W("먼저 다시 측정하세요. 휴대폰을 귀 높이에 고정하고 주변 소음과 자동 게인을 확인하세요.","Retest in quiet conditions. Fix the phone at ear height and check automatic gain.");
  if(group.processing?.includes("ON"))return W("마이크 자동 처리가 켜져 있습니다. 보정 마이크로 교차 확인하세요.","Microphone processing is active. Cross-check with a calibrated microphone.");
  if(Math.abs(worst.delta)<3)return W("큰 차이가 없습니다. 현재 위치를 기록하고 다른 좌석과 비교하세요.","No large mismatch. Save this position and compare another seat.");
  if(worst.hz<=250)return worst.delta>0?
    W("저역이 예측보다 강합니다. 좌석을 앞뒤로 20–30 cm 옮겨 재측정해 보세요.","Bass exceeds the model. Move the seat 20–30 cm forward or back and retest."):
    W("저역이 예측보다 약합니다. EQ를 올리기 전에 좌석이나 벽과 스피커 사이 거리를 바꿔 비교하세요.","Bass falls below the model. Compare seat or speaker-to-wall distances before boosting EQ.");
  return W("스피커 각도와 마이크 방향, 가까운 반사면을 확인하세요. 한 번에 하나만 바꿔 재측정하세요.","Check toe-in, microphone orientation and nearby surfaces. Change one thing and repeat.");
}

// Fit two sweeps only. Evaluate against a separate third sweep at the same seat.
function holdout(group,details){
  const [a,b,c]=group.runs.slice(0,3).map(r=>relativeBands(r.rows));
  const residual=details.map(({pred},i)=>(a[i]+b[i])/2-pred);
  const offset=residual.map((v,i)=>clamp(((residual[i-1]??v)+2*v+(residual[i+1]??v))/4,-4,4));
  const error=fit=>details.reduce((s,d,i)=>s+Math.abs(c[i]-d.pred-(fit?offset[i]:0)),0)/details.length;
  const raw=error(false),fit=error(true);
  const accepted=group.grade===2&&raw-fit>=.2;
  return {raw,fit,accepted,offset};
}
function fitCard(m,check){
  const {raw,fit,accepted}=check;
  const bar=(n,label,color)=>`<div style="display:grid;grid-template-columns:65px 1fr 75px;align-items:center;gap:8px;margin:8px 0;font-size:13px"><span>${label}</span>
    <div style="background:#829ab925;border-radius:8px"><div style="width:${100*n/Math.max(.1,raw,fit)}%;height:9px;border-radius:8px;background:${color}"></div></div>
    <span>${fixed(n,2)} dB</span></div>`;
  return `<div class="card" style="border:1px solid #829ab940">
    <h3>${W("3회차 예측 오차","How well did the model predict sweep 3?")}</h3>
    ${m.grade===2?bar(raw,W("원본","Raw"),"#94a5c2")+bar(fit,W("보정안","Fit"),accepted?"#35c5ac":"#e3aa67"):""}
    <strong>${accepted?W("3회차 평균 오차 감소 ","Sweep 3 error reduced by ")+fixed(raw-fit,2)+" dB":
    m.grade===2?W("차이가 작거나 커져 원본을 유지합니다.","No useful gain. Keeping the original."):W("반복 신뢰도 ‘높음’에서만 보정합니다.","Fit available with high repeatability.")}</strong>
    <details><summary>${W("보정 방식과 한계","How this works")}</summary><p>${W("1·2회로 보정하고 3회로 확인합니다. 이 자리의 예측만 바뀝니다. 재생음이나 방 자체가 개선된 수치는 아닙니다.","Fit on sweeps 1–2 and check on 3. Only this seat’s prediction changes. Playback and physical acoustics are unchanged.")}</p></details>
    ${accepted?`<div class="line"><button id="rawGap" class="active">${W("원본 차이","Raw gap")}</button><button id="fitGap">${W("보정 후 차이","Fitted gap")}</button></div>`:""}
  </div>`;
}

function baselineCard(m,worst){
  const old=lab.reference?.[m.channel];
  const current=old&&m.ranges.find(r=>r.hz===old.hz);
  const change=current?current.value-old.value:0;
  const comparable=current&&m.grade===2&&Math.abs(change)>Math.max(current.span,old.span);
  return `<div class="card">
    <h3>${W("한 가지만 바꿔 다시 측정","Change one thing and remeasure")}</h3>
    ${current?`<b>${old.hz} Hz　${change>0?"+":""}${fixed(change,1)} dB</b>
    <p>${!comparable?W("반복 편차 내이거나 신뢰도가 낮습니다.","Within repeat spread or low confidence."):W("저장한 기준과의 상대 음량 변화입니다. 같은 기기와 방향을 유지하세요.","Relative level change from the saved baseline. Use the same device and orientation.")}</p>`:""}
    <div class="line noPrint">
    <button id="saveBaseline" ${m.grade!==2?"disabled":""}>${W("기준 저장","Pin channel")} · ${worst.hz} Hz</button>
    <button id="retrySeat">${W("측정 준비","Set up retest")}</button></div>
    <p>${W("신뢰도 높은 채널의 최대 차이 대역을 이 탭에서만 기억합니다.","Pin the largest gap for a high-confidence channel in this tab.")}</p>
  </div>`;
}

function renderRepeats(m){
  const area=$("repeatResults");
  area.replaceChildren();
  if(!m?.ranges)return;
  const models=lab.groups.map(g=>g&&compareRuns(g));
  const {details,mae,worst}=models[m.channel];
  const check=holdout(m,details);
  if(stagePaths().some(t=>t.wall===-1&&t.i===m.channel&&t.blocked)){
    const other=lab.groups[1-m.channel];
    area.innerHTML='<div class="card">'+W("직접음 경로가 가려졌어요. 평면에서 좌석과 스피커 사이를 확인한 후 다시 비교하세요.","Direct path blocked. Check the seat and speakers in Plan before comparing.")+'</div>';
    if(other){
      const btn=document.createElement("button");
      btn.textContent="LR"[other.channel]+" · "+gradeName(other.grade);
      btn.onclick=()=>{lab.reading=other;$("testChannel").value=other.channel;showReading()};
      area.append(btn);
    }
    return;
  }
  const signed=v=>(v>0?"+":"")+fixed(v,1);
  const worstSpan=details.find(r=>r.span===m.max);
  const [a,b]=lab.groups;
  const similar=a&&b&&a.ranges.every((r,i)=>Math.abs(r.value-b.ranges[i].value)<.5);
  area.innerHTML=`<div class="line resultsSwitch">${lab.groups.map((g,i)=>g?`<button data-result="${i}" class="${g===m?"active":""}">${"LR"[i]}　${gradeName(g.grade)} · ${fixed(models[i].mae,1)} dB</button>`:"").join("")}</div>
  <div class="card">
    <h3>${"LR"[m.channel]}　·　${W("반복 신뢰도","Repeatability")}　${gradeName(m.grade)}</h3>
    <div class="line"><div>${W("중앙 편차","Median spread")}<br><b>${fixed(m.typical,2)} dB</b></div>
    <div>${W("예측 차이 평균","Mean model gap")}<br><b>${fixed(mae,1)} dB</b></div></div>
    <p style="margin:3px 0">${W("최대 반복 편차","Largest spread")} ${worstSpan.hz} Hz · ${fixed(m.max,2)} dB</p>
    <h3>${W("가장 큰 예측 차이","Largest model gap")} · ${worst.hz} Hz　${signed(worst.delta)} dB</h3>
    <div style="border-left:3px solid var(--mint);padding:9px 12px;margin:10px 0;background:#7acabb12;border-radius:6px">${adviceFor(m,worst)}</div>
    ${fitCard(m,check)}
    <h3 id="gapTitle">${W("3회 이상 중앙값 − 원본 예측","Median − raw model")}</h3>
    <canvas id="gapChart" width="660" height="228" role="img" aria-label="${W("대역별 측정과 예측 차이","Measured minus predicted by band")}"></canvas>
    <p>${W("주황은 예측보다 강함 · 민트는 약함","Amber above model · mint below")} · Hz / dB${m.max>3?W(" · * 편차 3 dB 초과"," · * spread >3 dB"):""}</p>
    <p>${W("방 치수와 위치, 벽 재질을 맞춰 주세요. 실제 스피커와 마이크 특성도 차이에 포함됩니다.","Match room dimensions, positions and walls. Gaps include speaker and mic response.")}</p>
    ${similar?`<p>${W("좌우 응답이 매우 비슷합니다. 실제 스피커가 번갈아 울렸는지 확인하세요.","Very similar responses. Check that the physical speakers alternated.")}</p>`:""}
    ${baselineCard(m,worst)}
    <details><summary>${W("21개 대역 · 측정 − 예측","21 bands · measured − predicted")}</summary>
    <p>${W("200–1600 Hz 기준 상대값 · 편차는 최댓값과 최솟값의 차이입니다. 같은 결과가 반복돼도 절대 정확도는 보장되지 않습니다.","Relative to 200–1600 Hz. Spread is maximum minus minimum. Repeatability cannot establish accuracy.")}</p>
    <table><thead><tr><th>Hz</th><th>${W("편차","Span")}</th><th>${W("측정","Mic")}</th><th>${W("예측","Model")}</th><th>Δ dB</th></tr></thead>
    <tbody>${details.map(r=>`<tr><td>${r.hz}</td><td style="color:${r.span>3?"#dc843b":"inherit"}">${fixed(r.span,1)}</td><td>${fixed(r.value,1)}</td><td>${fixed(r.pred,1)}</td><td>${signed(r.delta)}</td></tr>`).join("")}</tbody></table></details>
    <details><summary>${W("신뢰도 기준 및 개별 CSV","Criteria & individual CSVs")}</summary>
    <p>${W("높음은 중앙 편차 1 dB 이하, 최대 3 dB 이하입니다. 보통은 각각 2 dB, 6 dB 이하이며 그 밖에는 재측정을 권합니다. 앱 내부의 비교 기준입니다.","High requires median ≤1 and maximum ≤3 dB. Fair requires ≤2 and ≤6 dB. Otherwise repeat. These are app heuristics.")}</p>
    <div class="line noPrint">${m.runs.map((_,i)=>`<button data-export="${i}">${"LR"[m.channel]}${i+1} ↓</button>`).join("")}</div></details>
  </div>`;
  drawGaps(details);
  if(check.accepted){
    ["rawGap","fitGap"].forEach((id,i)=>$(id).onclick=()=>{
      $("rawGap").classList.toggle("active",!i);
      $("fitGap").classList.toggle("active",!!i);
      $("gapTitle").textContent=i?W("측정 중앙값 − 보정 예측","Median − fitted model"):W("측정 중앙값 − 원본 예측","Median − raw model");
      drawGaps(details.map((d,j)=>({...d,delta:d.delta-i*check.offset[j]})));
    });
  }
  $("saveBaseline").onclick=()=>{
    lab.reference??=[];
    lab.reference[m.channel]={hz:worst.hz,value:worst.value,span:worst.span};
    $("saveBaseline").textContent=W("저장됨 · 재측정하세요","Pinned · ready to retest");
  };
  $("retrySeat").onclick=()=>{$("lab").scrollTop=0;$("beginSweep").focus({preventScroll:true})};
  area.querySelectorAll("[data-result]").forEach(btn=>btn.onclick=()=>{
    lab.reading=lab.groups[+btn.dataset.result];$("testChannel").value=btn.dataset.result;showReading();
  });
  area.querySelectorAll("[data-export]").forEach(btn=>btn.onclick=()=>saveCurve(m.runs[+btn.dataset.export]));
}
function saveCurve(m){
  const actual=relativeCurve(m.rows);
  const csv=["* "+m.type+" | "+(m.processing||"import"),"Frequency_Hz,Relative_dB",
    ...m.rows.map(([hz])=>hz.toFixed(4)+","+actual(hz).toFixed(4))].join("\n");
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));
  a.download="Acoustic-"+("LR"[m.channel])+"-"+Date.now()+".csv";a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),30000);
}
async function importRuns(input){
  const files=Array.from(input.files);
  if(!files.length)return;
  const seen=new Set(),runs=[];
  try{
    if(files.length<3||files.length>20)throw Error();
    for(const f of files){
      if(f.size>1000000)throw Error();
      const text=await f.text(),match=text.match(/^\* (Mic|CSV) · ([LR]) \|/);
      if(!match||!text.includes("Frequency_Hz,Relative_dB"))throw Error();
      const key=text.slice(text.indexOf("Frequency_Hz")).trim();
      if(seen.has(key))throw Error();
      seen.add(key);
      const rows=parseREW(text),channel="LR".indexOf(match[2]);
      runs.push({rows,channel,type:"CSV · "+match[2]});
    }
    if(!input.isConnected||lab.measuring)return;
    installRuns(runs);
    $("micStatus").textContent=W("반복 측정 파일 비교 완료","Repeated captures compared");
  }catch{
    $("micStatus").textContent=W("중복 없이 각 채널의 개별 측정 CSV를 3개 이상 선택하세요. 합산 파일은 제외하세요.","Select at least three distinct individual CSVs per included channel. Exclude summaries.");
  }finally{input.value=""}
}

function markProgress(order,index){
  $("runProgress").innerHTML=order.map((ch,i)=>`<span class="${i<index?"complete":i===index?"current":""}">${i<index?"✓ ":""}${"LR"[ch]}${1+Math.floor(i/2)}</span>`).join("");
}
function roomForm(){
  const el=$("roomSetup");
  const dims=["widthM","depthM","heightM"];
  const room=data.cfg.size;
  const {pair,p}=layout();
  const names=W(["가로","깊이","높이"],["Width","Depth","Height"]);
  const input=(id,val,min,max,step,title)=>`<label>${title}<input required type="number" id="${id}" inputmode="decimal" value="${fixed(val)}" min="${min}" max="${max}" step="${step}"></label>`;
  el.innerHTML=`<summary>${W("내 방 설정","My room")} · ${room.join(" × ")} m</summary>
    <form id="roomFit">
      <p>${W("직사각형 공간 · 치수는 m 단위입니다. 예시를 고르거나 직접 입력하세요.","Rectangular rooms in metres. Choose a starting shape or enter your own.")}</p>
      <div class="line">${W(["정사각형","긴 방","넓은 방"],["Square","Long","Wide"]).map((title,i)=>`<button type="button" data-form="${i}">${title}</button>`).join("")}</div>
      <div class="line">${dims.map((id,i)=>input("fit"+i,room[i],$(id).min,$(id).max,$(id).step,names[i])).join("")}</div>
      <p>${W("평면 왼쪽 위가 기준입니다. X는 오른쪽, Y는 아래로, Z는 바닥에서부터 잽니다. 벽 재질은 방 편집에서 설정하세요.","From the top-left in Plan, X runs right and Y down. Z is height above floor. Set surfaces in Edit room.")}</p>
      ${[...pair,p].map((point,j)=>`<div class="line">${point.map((v,i)=>input("loc"+j+i,v,i===2?.35:.2,room[i]-(i===2?.32:.2),.01,["L","R",W("귀","Ear")][j]+" · "+"XYZ"[i])).join("")}</div>`).join("")}
      <button type="submit" class="active">${W("시뮬레이션에 적용","Apply to simulation")}</button>
      <p>${W("측정 결과는 유지되며 예측값만 바뀝니다.","Updates the model while keeping measurements.")}</p>
    </form>`;
  function resize(){
    for(let j=0;j<3;j++)for(let i=0;i<3;i++){
      const q=$("loc"+j+i);q.max=(+$("fit"+i).value-(i===2?.32:.2)).toFixed(2);
    }
  }
  dims.forEach((_,i)=>$("fit"+i).oninput=resize);
  el.querySelectorAll("[data-form]").forEach(b=>b.onclick=()=>{
    const [x,y,z]=[[4,4,2.6],[7,3.6,2.6],[5,7,2.8]][b.dataset.form];
    [x,y,z].forEach((v,i)=>$("fit"+i).value=v);
    resize();
    [[.18,.76],[.18,.24],[.68,.5]].forEach(([u,v],j)=>{
      $("loc"+j+0).value=fixed(u*x);$("loc"+j+1).value=fixed(v*y);
      $("loc"+j+2).value=j===2?1.15:1.2;
    });
  });
  $("roomFit").onsubmit=e=>{
    e.preventDefault();
    if(lab.measuring)return;
    dims.forEach((id,i)=>$(id).value=$("fit"+i).value);
    const pts=[0,1,2].map(j=>[0,1,2].map(i=>+$("loc"+j+i).value));
    const norm=([x,y])=>[x/+$("widthM").value,y/+$("depthM").value];
    stage.pair=pts.slice(0,2).map(norm);stage.listener=norm(pts[2]);
    stage.heights=pts.slice(0,2).map(v=>v[2]);stage.earZ=pts[2][2];
    design.compare=null;edit();refreshStage();el.open=false;roomForm();showReading();
    $("micStatus").textContent=W("방 설정을 적용했습니다.","Room applied.");
  };
}
document.head.insertAdjacentHTML("beforeend",`<style>
#roomFit input{display:block;padding:9px 4px;font-size:16px;background:#799fc215;border:1px solid #849dc955;border-radius:8px;color:inherit;width:100%;margin:3px 0 10px}
#roomSetup summary{color:var(--mint);font-weight:650}
#lab #roomSetup{margin:0 0 5px}
#lab:has(#autoPanel) #labPlay{display:none}
#lab #repeatResults .resultsSwitch button{white-space:normal}
#lab #autoPanel{margin-top:0;background:linear-gradient(125deg,#48d9bc16,#779aff10)}
#lab #beginSweep,#lab #abortSweep{width:100%;font-size:16px;min-height:48px}
#lab #abortSweep{background:#9c3646;color:white}
#runProgress{display:flex;gap:4px;margin:14px 0}
#runProgress span{border-radius:7px;flex:1;text-align:center;font-size:12px;font-weight:650;padding:8px 0;background:#8ea2c526}
#runProgress .complete{color:var(--mint);background:#3bb49c24}
#runProgress .current{background:var(--mint);color:#092535;box-shadow:0 0 14px #5ae6c333}
#lab #micStatus{margin:9px 0 0}
#lab details{font-size:13px;margin:12px 0}
#lab summary{padding:10px 0;cursor:pointer}
#lab #repeatResults b{font:600 20px system-ui;color:var(--mint)}
#lab #repeatResults table{width:100%;font-size:12px}
#lab #repeatResults :is(th,td){padding:5px 2px;text-align:right}
#lab .resultsSwitch button{padding-inline:4px;font-size:13px}
#lab #importTools{border-block:1px solid #88a4bc4a}
#lab input[type=file]{width:100%}
@media print{#lab #repeatResults details{display:none}#lab .card{break-inside:avoid}}
</style>`);
