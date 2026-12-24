"use strict";
const Campus=(()=>{
  const towers={A:20,B:32,C:48};
  const acoustics=typeof module==="undefined"?Acoustics:require("./model.js");
  const pad=n=>String(n).padStart(2,"0");
  const mean=values=>acoustics.add(values)-10*Math.log10(values.length);
  function build(){
    const seats=[],rooms=[],floors=[],zones=[];
    for(const [building,count] of Object.entries(towers)){
      for(let floor=1;floor<=count;floor++){
        const prefix=building+pad(floor),seed=floor*37+building.charCodeAt(0)*13;
        const local=[];
        for(let z=1;z<=18;z++){
          const meeting=z>12,zone=prefix+"-"+(meeting?"M"+pad(z-12):"Z"+pad(z));
          const hvac=32+seed%7+z%3;
          const activity=43+((seed*7+z*11)%13)+(floor<=3?4:0)-(meeting?10:0);
          const points=[];
          for(let i=1;i<=(meeting?1:10);i++){
            const distance=meeting?2:1.5+Math.hypot((i-1)%5,Math.floor((i-1)/5)+z%3);
            const voice=activity-20*Math.log10(distance);
            const levels=[-3,0,3].map(d=>acoustics.add([hvac,voice+d]));
            const point={building,floor,id:meeting?zone:zone+"-"+pad(i),...range(levels)};
            points.push(point);
            if(meeting)rooms.push(point);
            else {seats.push(point);local.push(point)}
          }
          zones.push({id:zone,building,floor,...aggregate(points)});
        }
        floors.push({id:prefix,building,floor,...aggregate(local)});
      }
    }
    for(const rows of [seats,rooms,floors,zones])rows.sort((a,b)=>a.level-b.level||a.id.localeCompare(b.id));
    return {seats,rooms,floors,zones};
  }
  function range([low,level,high]){return {low,level,high}}
  function aggregate(points){
    return range(["low","level","high"].map(key=>mean(points.map(p=>p[key]))));
  }
  function find(rows,building,floor,query){
    const q=query.trim().toUpperCase();
    return rows.filter(p=>(!building||p.building===building)&&(!floor||p.floor===Number(floor))&&p.id.includes(q));
  }
  function open(role){
    const db=build(),owner=role==="owner",field=role==="field",desk=role==="desk"||!["guest","staff","owner","field"].includes(role);
    const host=document.createElement("section");
    host.id="campus";
    document.body.classList.add("campusView");
    document.querySelector("main").replaceChildren(host);
    document.body.classList.add("direct","guest");
    let expanded=false,kind=owner||desk?"floors":field?"zones":"seats",tower="",floor="",query="",limit=6,chosen=null,reference=null,done=false;
    if(role==="staff"){
      const code=new URLSearchParams(location.hash.slice(1)).get("seat");
      const saved=db.seats.find(s=>s.id===code);
      if(saved){chosen=saved;query=saved.id;done=true}
    }
    const t=Words.pick,fmt=x=>x.toFixed(1);
    function draw(){
      const labels={floors:t("층별 평균","Floor seat means"),zones:t("구역","Zones"),rooms:t("회의실","Meeting rooms"),seats:t("업무좌석","Desks")};
      host.innerHTML='<small>'+t("합성 예측 · 실제 센서·예약·권한 연동 없음","Synthetic · No sensors, booking or access control")+'</small><h1>'+
        (desk?t("두 공간의 소음 비교","Compare two spaces"):owner?t("소음이 높은 층","Loudest floors"):field?t("구역 한 곳 점검","Check one zone"):t("조용한 자리 찾기","Find a quiet seat"))+'</h1>'+
        '<p>'+t("3개 동 · 100층 · 12,000석","3 buildings · 100 floors · 12,000 seats")+'</p>'+
        '<div id="filters">'+(desk?'<label>'+t("비교 대상","Compare")+'<select id="kind">'+Object.entries(labels).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join("")+'</select></label>':'')+
        '<label>'+t("동","Building")+'<select id="tower"><option value="">'+t("전체","All")+'</option><option>A</option><option>B</option><option>C</option></select></label>'+
        '<label>'+t("층","Floor")+'<select id="floor"></select></label>'+
        '<label>'+t("코드 검색","Search code")+'<input id="lookup" type="search" maxlength="24" placeholder="'+({floors:"C48",zones:"B12-Z03",rooms:"A02-M01",seats:"C48-Z01-03"})[kind]+'"></label></div>'+
        '<div class="campGrid"><div><div class="resultHead"><div id="count" role="status"></div><button id="more"></button></div><div id="matches"></div></div><div id="point"></div></div>'+
        '<p>'+t("범위는 활동 소음 ±3 dB 가정에 따른 예측입니다. 측정 오차나 신뢰구간이 아닙니다.","Ranges vary activity by ±3 dB. They are not measurement errors or confidence intervals.")+'</p>';
      if(owner){
        const n=db.floors.filter(r=>r.level>40).length;
        host.querySelector("p").className="ownerTotal";
        host.querySelector("p").textContent+=t(" · 전체 100층 중 "+n+"개 층이 예시 기준 40 dBA 초과"," · "+n+" of 100 floors above illustrative 40 dBA"," · 全100フロアのうち"+n+"フロアが例の基準40 dBAを超過");
      }
      if(desk){
        $("kind").value=kind;
        $("kind").onchange=e=>{kind=e.target.value;reference=null;query="";chosen=null;limit=6;draw();$("kind").focus()};
      }
      function floorOptions(){
        $("floor").innerHTML='<option value="">'+t("전체","All")+'</option>'+Array.from({length:towers[tower]||48},(_,i)=>'<option>'+(i+1)+'</option>').join("");
        $("floor").value=floor;
      }
      $("tower").value=tower;$("lookup").value=query;floorOptions();
      const reset=()=>{chosen=null;done=false;limit=6;$("matches").scrollTop=0;results()};
      $("tower").onchange=e=>{tower=e.target.value;floor="";floorOptions();reset()};
      $("floor").onchange=e=>{floor=e.target.value;reset()};
      $("lookup").oninput=e=>{query=e.target.value;reset()};
      $("more").onclick=()=>{const next=limit;limit+=6;results();$("matches").children[next]?.focus()};
      results();
    }
    function results(){
      const rows=find(db[kind],tower,floor,query);
      if(owner||field)rows.reverse();
      const list=$("matches");
      list.replaceChildren();
      $("count").textContent=rows.length.toLocaleString("en-US")+t("건 · "," · ","件 · ")+(owner||field?t("높은 순","Highest first"):t("낮은 순","Lowest first"))+" · dBA";
      $("more").hidden=limit>=rows.length;
      $("more").textContent=t("더 보기","Show more");
      if(!rows.length){
        draftFor=null;draft=[];
        $("point").textContent=t("결과 없음 · 동과 층 또는 코드를 확인하세요.","No matches. Check building, floor or code.");
        const clear=document.createElement("button");
        clear.textContent=t("검색 초기화","Clear filters");
        clear.onclick=()=>{tower=floor=query="";chosen=null;done=false;limit=6;draw();$("lookup").focus()};
        list.append(clear);return;
      }
      chosen??=rows[0];
      for(const r of rows.slice(0,limit)){
        const b=document.createElement("button");
        b.innerHTML='<b>'+r.id+'</b><i aria-hidden="true" style="--level:'+Math.max(0,Math.min(100,(r.level-30)*3.33))+'%"></i>'+fmt(r.level);
        b.setAttribute("aria-pressed",chosen===r);
        b.onclick=()=>{
          chosen=r;done=false;
          [...list.children].forEach(x=>x.setAttribute("aria-pressed",x===b));
          detail();

        };
        list.append(b);
      }
      detail();
    }
    let draftFor=null, draft=[];
    function detail(){
      const r=chosen,box=$("point");
      if(draftFor!==r){draftFor=r;draft=[]}
      box.innerHTML='<div class="estimate" aria-live="polite"><h2>'+r.id+' · '+fmt(r.level)+' dBA</h2><p>'+t("예측 범위 ","Range ")+fmt(r.low)+' – '+fmt(r.high)+' dBA</p></div>'+
        (kind==="floors"?'<p>'+t("업무좌석 120석 에너지 평균","Energy mean of 120 seats · meeting rooms excluded")+'</p>':"");
      // What the button answers comes after it, so the button keeps its place.
      let note="";
      if(reference&&reference.id===r.id){
        note='<p role="status">'+t("기준으로 고정됨 · 다른 공간을 선택하세요.","Pinned · Select another space.")+'</p>';
      }else if(reference){
        const diff=r.level-reference.level;
        const delta=diff===0?"0.0":Math.abs(diff)<0.05?"&lt;0.1":(diff>0?"+":"")+fmt(diff);
        note='<p role="status">'+t("기준 ","Reference ")+reference.id+' · '+delta+' dB '+t("(반올림 전 기준)","(from unrounded levels)")+' · <br>' +
          (r.low<=reference.high&&reference.low<=r.high?t("범위 겹침 · 순위 불확실","Ranges overlap · ranking uncertain"):t("예측 범위 분리","Ranges do not overlap"))+'</p>';
      }
      if(owner)return;
      if(kind==="seats"){
        const alternatives=find(db.seats,tower,floor,query).filter(p=>p!==r&&p.low<=r.high&&r.low<=p.high);
        if(alternatives.length)box.innerHTML+='<p>'+t("후보 "+alternatives.length+"석과 범위 겹침 · 순위 불확실","Overlaps "+alternatives.length+" alternatives · rank uncertain","候補"+alternatives.length+"席と範囲が重なる · 順位は不確か")+'</p>';
      }
      const action=document.createElement("button");
      action.id="pointAction";
      action.textContent=desk?(reference?t("비교 초기화","Clear comparison"):t("비교 기준으로 고정","Pin reference")):
        done?t("취소","Undo"):field?t("모의 점검 확인","Mark demo check"):t("이 자리 선택","Choose seat");
      action.onclick=()=>{
        if(desk)reference=reference?null:r;
        else {
          done=!done;
          if(role==="staff")location.replace(location.href.split("#")[0]+(done?"#seat="+r.id:"#"));
        }
        detail();
        $("pointAction").focus({preventScroll:true});
      };
      if(done)note='<p role="status">'+(field?t("모의 점검 완료","Demo checked"):t("선택됨 · 예약 아님","Selected · No booking"))+'</p>';
      box.append(action);
      box.insertAdjacentHTML("beforeend",note);
      if(role==="staff"){
        const note=document.createElement("p");
        note.textContent=t("북마크 시 주소에 좌석 코드 포함","Bookmarks include the seat code");
        box.append(note);
      }
      if(field||desk){
        const panel=document.createElement("details");
        panel.open=expanded;
        panel.ontoggle=()=>{
          if(!panel.isConnected)return;
          const opening=panel.open&&(!expanded||draft.length>0);
          expanded=panel.open;
          if(opening&&panel.getBoundingClientRect().bottom>innerHeight-16)
            box.scrollIntoView({block:"end"});
        };
        const summary=document.createElement("summary");
        summary.textContent=t("비교값 및 오차 입력","Level and uncertainty");
        const form=document.createElement("div");
        form.innerHTML='<label>'+t("비교값 예시 (dBA)","Example level (dBA)")+'<input type="number" inputmode="decimal" min="0" max="140" step="any"></label><label>'+t("가정 오차 ± (dB)","Assumed error ± (dB)")+'<input type="number" inputmode="decimal" min="0" max="20" step="any"></label><p role="status"></p>';
        form.oninput=()=>{
          draft=[...form.querySelectorAll("input")].map(input=>input.value);
          const [v,u]=[...form.querySelectorAll("input")].map(x=>x.valueAsNumber);
          form.lastChild.textContent=!(v>=0&&v<=140&&u>=0&&u<=20)?t("값 0–140과 오차 0–20을 모두 입력하세요.","Enter level 0–140 and error 0–20."):
            fmt(v-u)+" – "+fmt(v+u)+" dBA · "+(v-u<=r.high&&v+u>=r.low?t("예측과 겹침","Overlaps prediction"):t("범위 밖 · 조건 재확인","Outside · recheck conditions"));
        };
        if(draft.length){
          form.querySelectorAll("input").forEach((input,i)=>input.value=draft[i]);
          form.oninput();
        }
        panel.append(summary,form);box.append(panel);
      }
    }
    Words.onchange(draw);
    draw();
  }
  return {build,find,open};
})();
if(typeof module!=="undefined")module.exports=Campus;
