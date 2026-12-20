"use strict";
const $=id=>document.getElementById(id);
const M=Acoustics;
let input={...M.defaults}, selected=0, english=false, base=null, mode=0;
const L=(ko,en)=>english?en:ko;
const f=x=>x.toFixed(1);
const fields=()=>[
  ["people",L("참석 인원","Attendees"),1,10,L("명","people")],
  ["lounge",L("라운지 소음","Lounge level"),40,85,"dBA"],
  ["neighbor",L("인접실 소음 · 방당","Each adjacent room"),40,85,"dBA"],
  ["speech",L("1 m 거리 말소리","Voice at 1 m"),50,75,"dBA"],
  ["door",L("문 열린 면적 비율","Open door area"),0,100,"%"],
  ["panels",L("흡음재 추가","Added treatment"),0,15,"m²"]
];
const sources=()=>[L("라운지 · 문과 벽","Lounge · door and wall"),L("옆 회의실 · 벽","Adjacent rooms · walls"),L("환기 설비","Ventilation")];
const reasons=()=>[L("정원 초과","Too small"),L("말소리 부족","Low speech margin"),L("잔향 과다","Long decay")];
const describe=r=>r.ok?L("조건 충족","Pass"):r.issues.flatMap((v,i)=>v?[reasons()[i]]:[]).join(" · ");
const color=["var(--gold)","var(--blue)","var(--mint)"];
function setup(){
  document.documentElement.lang=english?"en":"ko";
  $("lang").textContent=english?"한국어":"EN";
  $("importPlan").textContent=L("도면","Plan");
  $("tag").textContent=L("V8　/　합성 음향 시뮬레이션","V8　/　SYNTHETIC ACOUSTICS");
  $("title").textContent=L("어느 방에서 말소리가 잘 들릴까요?","Which room suits this meeting?");

  $("conditions").textContent=L("회의 조건","Meeting setup");
  $("reset").textContent=L("초기화","Reset");
  $("save").textContent=L("CSV 저장","Export CSV");
  $("sourceTitle").textContent=L("배경 소음 기여도","Noise energy share");
  $("bandTitle").textContent=L("대역별 말소리 여유 · dB","Speech margin by octave · dB");
  $("method").textContent=L("계산 가정과 대역별 수치","Assumptions and octave data");
  $("notes").textContent=L("모든 방은 공용 라운지 출입구를 하나씩 가진다고 가정합니다. 도면은 크기와 인접 관계만 정하며 문과 자재는 가정값입니다. 직접 맞닿은 벽과 선택한 우회 유입을 합산합니다. 500 Hz와 1 kHz의 사빈식 잔향 시간 평균과 좌석의 직접음 대비 배경 소음을 비교합니다. 실측, 명료도 시험, 방음 인증이 아닙니다.","Each room has one assumed lounge entrance. Imported geometry defines dimensions and adjacency, not actual doors or finishes. Direct paths and optional flanking are summed. RT averages Sabine estimates at 500 Hz and 1 kHz. Speech margin compares the direct voice at a seat with background. These are synthetic estimates, not measurements or certification.");
  $("tune").textContent=L("3D 보며 조절","Adjust with 3D");
  $("presets").innerHTML=[L("팀 미팅","Team sync"),L("혼잡 시간","Rush hour"),L("워크숍","Workshop"),L("옆방 회의","Loud neighbors")].map((name,i)=>'<button data-preset="'+i+'">'+name+'</button>').join("");
  $("inputs").innerHTML=fields().map(([id,name,min,max])=>'<div><label for="'+id+'">'+name+'<output id="'+id+'Val"></output></label><input type="range" min="'+min+'" max="'+max+'" id="'+id+'"></div>').join("");
  $("rooms").innerHTML=M.rooms.map((r,i)=>'<button data-room="'+i+'"></button>').join("");
  render();
}
function compareSeats(rooms,r){
  const select=$("seatOther"),others=rooms.filter(x=>x!==r);
  $("seatHeading").textContent=L("대표 좌석 비교 · 대역별 말소리 여유","Compare representative seats · speech margin");
  $("seatLabel").textContent=r.name+" − ";
  function update(){
    const other=rooms[select.value];
    const {rows,peak,leaders}=M.seatDiff(r,other);
    const count=rows.filter(x=>x.delta!==null).length;
    $("seatPeak").textContent=!others.length?L("회의실이 두 개 이상 필요합니다.","Two rooms required."):
      !count?L("비교 가능한 대역 없음","No shared bands"):
      (peak?L("최대 차이 ","Largest gap ")+f(peak)+" dB · "+leaders.join(", ")+" Hz":L("표시 정밀도에서 차이 없음","No difference at displayed precision"))+
      (count<rows.length?L(" · 누락 제외"," · Missing bands excluded"):"")+
      L(" · 양수는 선택한 방이 유리"," · Positive favors the selected room");
    $("seatBands").replaceChildren(...rows.map(({hz,delta})=>{
      const cell=document.createElement("div");
      cell.classList.toggle("peak",leaders.includes(hz));
      const value=document.createElement("strong");
      value.textContent=delta===null?"—":(delta>0?"+":"")+f(delta)+" dB";
      cell.append(hz+" Hz",value);
      return cell;
    }));
  }
  const previous=select.value;
  select.replaceChildren(...others.map(x=>new Option(x.name,x.index)));
  if(others.some(x=>String(x.index)===previous))select.value=previous;
  select.hidden=$("seatLabel").hidden=$("seatBands").hidden=!others.length;
  select.setAttribute("aria-label",L("비교할 방","Comparison room"));
  select.onchange=update;
  update();
}
function render(){
  const rooms=M.rooms.map((_,i)=>M.solve(input,i)),r=rooms[selected],best=M.rank(input)[0];
  if(playingNoise){playingNoise.stop();playingNoise=null}
  fields().forEach(([id,,min,max,unit])=>{
    $(id).style.setProperty("--progress",100*(input[id]-min)/(max-min)+"%");
    $(id).value=input[id];$(id+"Val").textContent=input[id]+" "+unit;
    $(id).setAttribute("aria-valuetext",input[id]+" "+unit);
  });
  document.querySelectorAll("[data-preset]").forEach(b=>b.setAttribute("aria-pressed",+b.dataset.preset===mode));
  Scene.update(rooms,selected,input,english);
  $("mapTitle").textContent=({plain:L("회의실 배치","Room layout"),noise:L("배경 소음","Background noise"),paths:L("소음 전달","Transmission"),privacy:L("외부 음성 노출","Speech exposure")})[layer];
  $("key").textContent=layer==="privacy"?L("TX 발화실","TX source"):layer==="paths"?L("주황 라운지 · 파랑 인접실","Amber lounge · Blue adjacent"):L("카드 수치 · 말소리 여유","Cards · speech margin");
  if(route==="desk")overview(rooms);
  roleView(rooms);
  compareSeats(rooms,r);
  Readings.refresh(rooms,selected,english);
  designer(r);
  timeline(r);
  layerUI(r,rooms);
  document.querySelectorAll("#rooms button").forEach((b,i)=>{
    const s=rooms[i];
    b.setAttribute("aria-pressed",i===selected);
    b.innerHTML=s.id+" · "+s.name+'<br><span>'+s.seats+L("인실"," seats")+'</span><strong>'+f(s.margin)+' <span class="unit">dB</span></strong><span class="'+(s.ok?"ok":"warn")+'">'+describe(s)+'</span>';
  });
  $("verdict").className=best.ok?"":"warn";
  $("verdict").innerHTML=(best.ok?'<b>'+L("추천 ","Try ")+best.name+'</b>'+L("말소리 여유 ","Speech margin ")+f(best.margin)+" dB":"<b>"+L("추천 보류","No match")+"</b>"+L("조건을 모두 만족하는 방이 없습니다.","No room meets every target."))+
    "<br>"+L("기준 · 정원 이내, 말소리 여유 10 dB 이상, 잔향 0.8초 이하","Targets · enough seats, margin ≥10 dB and RT ≤0.8 s");
  $("live").innerHTML="<b>"+r.name+" · "+f(r.margin)+" dB</b><span>"+describe(r)+"</span>";
  $("detail").textContent=r.id+" / "+r.name+"　"+L("소음 분석","Noise analysis");
  $("dimensions").textContent=f(r.width)+" × "+f(r.depth)+" × "+f(r.height)+" m　·　"+L("발표자까지 ","Talker distance ")+r.distance+" m";
  $("stats").innerHTML=[[L("말소리 여유","Speech margin"),f(r.margin),"dB"],[L("배경 소음","Background"),f(r.noise),"dBA"],[L("좌석 말소리","Speech at seat"),f(r.speech),"dBA"],[L("예상 잔향","Estimated RT"),r.rt.toFixed(2),"s"]].map(([k,v,u])=>'<div><span>'+k+'</span><strong>'+v+' <span>'+u+'</span></strong></div>').join("");
  $("sources").innerHTML=r.parts.map((v,i)=>{
    const share=100*10**((v-r.noise)/10);
    return '<div class="row"><span>'+sources()[i]+'</span><b>'+(Number.isFinite(v)?f(v)+' dBA':'—')+' · '+Math.round(share)+'%</b></div><div class="track"><i style="background:'+color[i]+';width:'+share+'%"></i></div>';
  }).join("");
  $("chart").setAttribute("title",L("표시 범위 −20~30 dB, 기준선 10 dB, 주파수 Hz","Display range −20 to 30 dB, line at 10 dB, frequencies in Hz"));
  $("chart").innerHTML=r.rows.map(b=>'<div>'+f(b.margin)+'<i><b style="height:'+Math.min(100,Math.max(2,(b.margin+20)*2))+'%;background:'+(b.margin>=10?"var(--mint)":"var(--gold)")+'"></b></i>'+b.hz+'</div>').join("");
  $("table").innerHTML='<table><thead><tr><th>Hz</th><th>'+L("발화","Voice")+' dBA</th><th>'+L("소음","Noise")+' dBA</th><th>Δ dB</th><th>RT s</th></tr></thead><tbody>'+r.rows.map(b=>'<tr>'+[b.hz,f(b.speech),f(b.noise),f(b.margin),b.rt.toFixed(2)].map(n=>'<td>'+n+'</td>').join("")+'</tr>').join("")+'</tbody></table>';
  const old=base&&M.solve(base,selected);
  if(old)$("live").innerHTML+="<span>Δ "+dB(r.margin-old.margin)+" dB</span>";
  $("pin").textContent=base?L("기준 해제","Unpin"):L("현재 기준 고정","Pin setup");
  $("delta").textContent=base?L("같은 방의 기준 대비 여유 변화 ","Margin change in this room ")+(r.margin>old.margin?"+":"")+f(r.margin-old.margin)+" dB　·　RT "+(r.rt-old.rt).toFixed(2)+" s":"";
  const changes=[
    ["door",0,L("문 닫기","Close the door")],
    ["neighbor",Math.max(40,input.neighbor-6),L("인접실 소음 낮추기","Quiet adjacent rooms")],
    ["lounge",Math.max(40,input.lounge-6),L("라운지 소음 낮추기","Quiet the lounge")],
    ["panels",Math.min(15,input.panels+5),L("흡음재 추가","Add treatment")]
  ].filter(([key,v])=>v!==input[key]).map(([key,v,label])=>({key,v,label,next:M.solve({...input,[key]:v},selected)}));
  changes.sort((a,b)=>Number(b.next.ok)-Number(a.next.ok)||b.next.margin-a.next.margin);
  const trial=changes.find(a=>a.next.margin>r.margin+.05||a.next.rt<r.rt-.01);
  $("advice").innerHTML="<b>"+L("주요 소음원","Main source")+"</b>"+sources()[r.dominant]+" · "+r.neighbors+L("개 인접실"," adjoining room(s)")+"<br>";
  if(r.issues[0])$("advice").append(L("인원에 맞는 더 큰 방을 선택하세요.","Choose a room with more seats."));
  else if(trial){
    const field=fields().find(a=>a[0]===trial.key);
    $("advice").append(trial.label+" → "+trial.v+" "+field[4]+"　"+L("예상 여유 +","Margin +")+f(trial.next.margin-r.margin)+" dB　·　RT "+trial.next.rt.toFixed(2)+" s　");
    const button=document.createElement("button");
    button.textContent=L("적용해 비교","Try change");
    button.onclick=()=>{base??={...input};input[trial.key]=trial.v;mode=-1;render()};
    $("advice").append(button);
  }else $("advice").append(L("현재 조절 범위에서 추가 제안이 없습니다.","No further adjustments in this range."));
}
$("inputs").oninput=e=>{input[e.target.id]=+e.target.value;mode=-1;render()};
$("presets").onclick=e=>{
  if(!e.target.hasAttribute("data-preset"))return;
  mode=+e.target.dataset.preset;input={...M.presets[mode],spec:input.spec};render();
};
for(const el of [$("rooms")])el.onclick=e=>{
  const b=e.target.closest("[data-room]");
  if(b){selected=+b.dataset.room;Scene.recenter();render()}
};
$("reset").onclick=()=>{input={...M.defaults};mode=0;selected=0;base=null;layer="noise";band=-1;Scene.reset();render()};
$("pin").onclick=()=>{base=base?null:{...input};render()};
$("lang").onclick=()=>{english=!english;setup()};
$("theme").onclick=()=>{$("theme").textContent=document.body.classList.toggle("light")?"☾":"☀"};
$("save").onclick=()=>{
  const rows=[["synthetic","room",...Object.keys(M.defaults),"construction_json","activity","sources_json","margin_dB","background_dBA","speech_dBA","rt_s","meets_targets","band_Hz","band_margin_dB","band_noise_dBA","band_rt_s"]];
  for(const [name,s] of [["current",input],["baseline",base]]){
    if(!s)continue;
    for(const r of M.rank(s))for(const b of r.rows)rows.push([name,r.name,...Object.keys(M.defaults).map(k=>s[k]),JSON.stringify(s.spec||{}),s.activity||"talk",JSON.stringify(s.emit||{}),r.margin,r.noise,r.speech,r.rt,r.ok,b.hz,b.margin,b.noise,b.rt]);
  }
  rows[0].push("worst_receiver","outbound_speech_dBA","receiver_background_dBA","outbound_margin_dB");
  for(const line of rows.slice(1)){
    const s=line[0]==="current"?input:base;
    const v=M.privacy(s,M.rooms.findIndex(r=>r.name===line[1]),M.bands.indexOf(line[line.length-3]))[0];
    line.push(v.name,v.speech,v.noise,v.margin);
  }
  const a=document.createElement("a");
  a.href=URL.createObjectURL(new Blob([rows.map(row=>row.map(v=>'"'+String(v).replaceAll('"','""')+'"').join(",")).join("\r\n")],{type:"text/csv"}));
  a.download="synthetic-room-comparison.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
};
$("importPlan").onclick=()=>Plans.open(english,items=>{
  M.layout(items);picked=draft=null;Readings.clear();delete input.spec;delete input.emit;selected=0;base=null;Scene.reset();setup();
});
function tune(on){
  document.body.classList.toggle("tuning",on);
  $("tune").setAttribute("aria-expanded",on);
  if(on)$("doneTune").focus({preventScroll:true});
  else $("tune").focus({preventScroll:true});
}
$("tune").onclick=()=>tune(true);
$("doneTune").onclick=()=>tune(false);
document.addEventListener("keydown",e=>{if(e.key==="Escape"&&document.body.classList.contains("tuning"))tune(false)});
matchMedia("(max-width:860px)").addEventListener("change",()=>tune(false));
Scene.pick=i=>{selected=i;render()};

let visitor=false,picked=null,draft=null;
function roleView(rooms){
  $("manager").textContent=L("관리자 · 공간 비교","Admin · Compare");
  $("visitor").textContent=L("이용자 · 조용한 자리","Guest · Quiet seat");
  $("manager").setAttribute("aria-pressed",!visitor);
  $("visitor").setAttribute("aria-pressed",visitor);
  $("jumpBands").textContent=L("대표 좌석 대역 비교 ↓","Compare seats by band ↓");
  $("quiet").hidden=!visitor;
  if(!visitor)return;
  $("quietTitle").textContent=L("조용한 자리 찾기","Find a quiet seat");
  $("quietInfo").textContent=L("합성 예측 · 방별 대표 좌석을 배경 소음이 낮은 순으로 표시합니다. 실시간 센서·예약 연동 없이 이 화면에서만 선택합니다.","Synthetic estimates · One seat per room, lowest background noise first. Local selection only, no sensors or booking.");
  if(route==="guest")$("quietInfo").textContent=L("합성 예측 · 조용한 순서 · 선택만 가능하며 예약되지 않습니다.","Synthetic · Quietest first · No booking or access rights.");
  if(route==="staff"){
    $("repeat").hidden=false;
    $("repeat").textContent=memoryNote();
  }
  const valid=rooms.filter(r=>Number.isFinite(r.noise)).sort((a,b)=>a.noise-b.noise);
  const list=$("quietList"),plan=$("quietPlan");
  list.replaceChildren();
  plan.replaceChildren();
  $("choose").textContent=L("이 자리 선택","Choose seat");
  $("undoChoice").textContent=L("선택 취소","Undo");
  $("undoChoice").disabled=picked===null;
  $("choose").disabled=!valid.length;
  if(!valid.length){
    $("choice").textContent=L("비교할 소음값이 없습니다. 관리자 화면에서 도면을 확인하세요.","No noise estimates. Check the admin floor plan.");
    return;
  }
  if(!valid.some(r=>r.index===draft))draft=valid[0].index;
  const left=Math.min(...rooms.map(r=>r.x)),top=Math.min(...rooms.map(r=>r.y));
  const width=Math.max(...rooms.map(r=>r.x+r.width))-left,height=Math.max(...rooms.map(r=>r.y+r.depth))-top;
  const map=document.createElement("div");
  map.style.aspectRatio=width+"/"+height;
  map.style.width="min(100%, "+(280*width/height)+"px)";
  map.setAttribute("aria-hidden","true");
  plan.append(map);
  for(const r of valid){
    const tile=document.createElement("span"),btn=document.createElement("button");
    tile.style.cssText="left:"+100*(r.x-left)/width+"%;top:"+100*(r.y-top)/height+"%;width:"+100*r.width/width+"%;height:"+100*r.depth/height+"%";
    tile.textContent=r.id;
    tile.dataset.room=btn.dataset.room=r.index;
    map.append(tile);
    const name=document.createElement("strong"),level=document.createElement("span");
    name.textContent=r.id+" · "+r.name;
    level.textContent=f(r.noise)+" dBA";
    btn.append(name,level);
    if(f(r.noise)===f(valid[0].noise))btn.append(L("최저 소음","Quietest"));
    btn.onclick=()=>{draft=r.index;refresh()};
    list.append(btn);
  }
  function refresh(){
    for(const node of map.children)node.classList.toggle("active",+node.dataset.room===draft);
    for(const node of list.children)node.setAttribute("aria-pressed",+node.dataset.room===draft);
    $("choose").disabled=picked===draft;
    $("undoChoice").disabled=picked===null;
    $("choice").textContent=(picked===null?L("후보 · ","Preview · "):L("선택됨 · ","Selected · "))+rooms[picked??draft].name;
    $("choose").textContent=rooms[draft].name+L(" 선택"," · Choose");
  }
  $("choose").onclick=()=>{picked=draft;rememberSeat();refresh();$("undoChoice").focus()};
  $("undoChoice").onclick=()=>{picked=null;rememberSeat();refresh();$("choose").focus()};
  refresh();
}
function switchRole(next){
  visitor=next;
  document.body.classList.toggle("guest",next);
  render();
  window.dispatchEvent(new Event("resize"));
}
$("visitor").onclick=()=>switchRole(true);
$("manager").onclick=()=>switchRole(false);
$("jumpBands").onclick=()=>{
  $("seatCompare").open=true;
  $("seatHeading").focus();
  $("seatCompare").scrollIntoView({block:"center"});
};
document.body.classList.add("light");
$("theme").textContent="☾";
const route=new URLSearchParams(location.search).get("role");
const localFile=location.protocol==="file:";
const seatKey="acoustic-rooms:staff:seat";
let storageOK=true,inspection=null,checked=null;
function memoryNote(){
  if(!storageOK)return L("기기 저장 불가 · 이 화면에서만 선택됩니다.","Storage unavailable · Session only.");
  if(localFile)return picked===null?L("직원 · 선택 후 이 주소를 북마크하세요. 주소에 방 코드가 포함됩니다.","Staff · Bookmark after choosing. The link includes the room code."):
    L("직원 · 이 주소에 저장됨 · ","Staff · Saved in this link · ")+M.rooms[picked].name;
  return picked===null?L("직원 · 이 브라우저에 선택을 기억합니다. 취소하면 삭제됩니다.","Staff · Saved in this browser until cleared."):
    L("직원 · 기억한 자리 ","Staff · Saved seat ")+M.rooms[picked].name;
}
function rememberSeat(){
  if(route!=="staff")return;
  try{
    if(localFile){
      const hash=picked===null?"#":"#seat="+M.rooms[picked].id;
      location.replace(location.href.split("#")[0]+hash);
    }else if(picked===null)localStorage.removeItem(seatKey);
    else localStorage.setItem(seatKey,M.rooms[picked].id);
    storageOK=true;
  }catch{storageOK=false}
  $("repeat").textContent=memoryNote();
}
function overview(rooms){
  const owner=route==="owner",host=$("brief");
  host.hidden=false;
  const series=M.schedule.map(([hour],i)=>{
    const values=M.rooms.map((_,j)=>M.solve({...input,...M.scenario(i)},j).noise);
    return {hour,level:Math.max(...values)};
  });
  const high=Math.max(...series.map(x=>x.level));
  const pending=rooms.filter(r=>r.noise>40).sort((a,b)=>b.noise-a.noise);
  host.innerHTML='<small>'+ (owner?L("소유주 · 읽기 전용","Owner · Read only"):L("관리실 · 소음 추세","Desk · Noise trend"))+
    '</small><h2>'+L("시간대별 가장 시끄러운 방의 배경 소음","Highest room background by time")+'</h2><div class="trend">'+
    series.map(({hour,level})=>'<div><b>'+f(level)+'</b><i style="height:'+Math.max(1,level/high*68)+'px"></i>'+hour+':00</div>').join("")+
    '</div><h3>'+L("현재 설정 · 미해결 예시 ","Current settings · Example open issues ")+pending.length+' / '+rooms.length+'</h3><div class="issues"></div><p>'+
    L("합성 예측(dBA) · 시간대별 시나리오와 별개로 현재 설정에서 40 dBA 초과 시 표시합니다. 예시 기준이며 실제 민원·센서·권한과 연동하지 않습니다.","Synthetic dBA scenarios. Open items use current settings above an illustrative 40 dBA, separate from the trend. No tickets, sensors or access enforcement.")+'</p>';
  for(const r of pending){
    const item=document.createElement("strong");
    item.textContent=r.name+" · "+r.noise.toFixed(2)+" dBA";
    host.querySelector(".issues").append(item);
  }
  if(!pending.length)host.querySelector(".issues").textContent=L("초과한 방 없음","No rooms above threshold");
}
function fieldView(rooms){
  const host=$("brief");
  host.hidden=false;
  host.innerHTML='<small>'+L("현장 · 단건 점검","Field · Single check")+'</small><h1>'+L("점검할 방 선택","Select a room")+'</h1><p>'+
    L("합성 예측 · 40 dBA 초과 여부를 확인하세요. 모의 점검은 이 화면에만 남으며 실제 조치나 권한과 무관합니다.","Synthetic · Review against 40 dBA. Local demo only, no action or authorization.")+
    '</p><div id="checks"></div><p role="status" id="checkState"></p><div id="fieldActions"><button id="discard"></button><button id="confirmCheck"></button></div>';
  for(const r of rooms){
    const btn=document.createElement("button");
    btn.textContent=r.name+" · "+f(r.noise)+" dBA";
    btn.onclick=()=>{inspection=r.index;update()};
    $("checks").append(btn);
  }
  function update(){
    const r=rooms[inspection];
    [...$("checks").children].forEach((btn,i)=>{
      btn.disabled=checked!==null;
      btn.setAttribute("aria-pressed",inspection===i);
    });
    $("checkState").textContent=!r?L("한 곳을 선택하세요.","Choose one room."):
      r.name+(r.noise>40?L(" · 기준 초과"," · Above threshold"):L(" · 기준 이내"," · Within threshold"))+
      (checked!==null?L(" · 모의 점검 완료"," · Demo checked"):"");
    $("discard").textContent=checked===null?L("취소","Cancel"):L("점검 되돌리기","Undo check");
    $("discard").disabled=!r;
    $("confirmCheck").textContent=L("점검 확인","Confirm check");
    $("confirmCheck").disabled=!r||checked!==null;
  }
  $("confirmCheck").onclick=()=>{checked=inspection;update();$("discard").focus()};
  $("discard").onclick=()=>{inspection=checked=null;update();$("checks").firstChild.focus()};
  update();
}
if(new URLSearchParams(location.search).get("scale")==="campus"){
  Campus.open(route);
}else if(["staff","guest","owner","field"].includes(route)){
  document.body.classList.add("guest","direct");
  visitor=true;
  if(route==="staff"){
    try{
      const saved=localFile?new URLSearchParams(location.hash.slice(1)).get("seat"):localStorage.getItem(seatKey);
      const idx=M.rooms.findIndex(r=>r.id===saved); picked=draft=idx<0?null:idx;
    }catch{storageOK=false}
  }
  const rooms=M.rooms.map((_,i)=>M.solve(input,i));
  function directView(){
    document.documentElement.lang=english?"en":"ko";
    $("lang").textContent=english?"KO":"EN";
    if(route==="owner")overview(rooms);
    else if(route==="field")fieldView(rooms);
    else roleView(rooms);
  }
  $("lang").onclick=()=>{english=!english;directView()};
  directView();
}else setup();
