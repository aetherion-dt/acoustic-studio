"use strict";
function designer(r){
 const panel=$("buildSpec");
 const p=M.properties(input,selected),edges=M.links(selected);
 const options={
  original:L("기본","Default"),light:L("경량벽","Light partition"),double:L("이중벽","Double stud"),
  concrete:L("콘크리트","Concrete"),glass:L("단판 유리","Glass"),laminated:L("접합 유리","Laminated glass"),
  hollow:L("경량문","Hollow"),solid:L("목재문","Solid"),sealed:L("방음문","Acoustic door"),
  carpet:L("카펫","Carpet"),tile:L("흡음 천장","Acoustic tile"),duct:L("덕트 경로","Duct"),open:L("천장 경로","Plenum")
 };
 const wall=["original","light","double","concrete","glass","laminated"];
 const fields=[["wall",L("라운지 벽","Lounge wall"),wall],["leaf",L("출입문","Door"),["original","hollow","solid","sealed"]],
  ["side",L("모든 인접벽","Shared walls"),wall],
  ...edges.map(e=>["side:"+e.j,r.id+" ↔ "+M.rooms[e.j].name,wall]),["gap",L("문 하부 틈","Door gap"),[0,3,6,10,15,20]],
  ["floor",L("바닥","Floor","床"),["original","carpet"]],["ceiling",L("천장","Ceiling"),["original","tile"]],
  ["bypass",L("우회 유입","Flanking in"),["original","duct","open"]]];
 const numeric=["floor","ceiling","bypass"];
 const current=edges.map(e=>M.sharedType(input,selected,e.j));
 const prior=panel.querySelector("details")?.open,focus=document.activeElement?.dataset.spec;
 const raw=M.solve({...input,spec:{}},selected);
 panel.innerHTML='<details '+(prior?"open":"")+'><summary>'+L("방음 설계","Construction")+' · '+r.name+'</summary>'+
 fields.map(([key,name,list])=>{
   const value=key.startsWith("side:")?M.sharedType(input,selected,+key.slice(5)):key==="side"?current[0]:key==="bypass"?p.bypass/10:p[key];
   const mixed=key==="side"&&new Set(current).size>1;
   return '<label>'+name+'<select data-spec="'+key+'" '+((key==="side"||key==="bypass")&&!edges.length?"disabled":"")+'>'+
    (mixed?'<option disabled selected>—</option>':'')+list.map((v,i)=>{
      const k=numeric.includes(key)?i:v;
      return '<option value="'+k+'" '+(!mixed&&k===value?"selected":"")+'>'+(options[v]||v+" mm")+'</option>';
    }).join("")+'</select></label>';
 }).join("")+'<p>'+L("기본 구성 대비 소음 ","Noise vs default ")+f(r.noise-raw.noise)+' dB · RT '+(r.rt-raw.rt).toFixed(2)+' s</p><p>'+
 L("인접벽 변경은 양쪽 방에 적용됩니다. 흡음재와 문 열림은 공통 조건입니다. 자재 수치는 합성 예시입니다.","Shared walls affect both sides. Treatment area and door opening are global. Synthetic material curves.")+'</p></details>';
 if(focus)panel.querySelector('[data-spec="'+focus+'"]')?.focus({preventScroll:true});
 panel.onchange=e=>{
   const key=e.target.dataset.spec,val=e.target.value;
   base??={...input};
   input=M.modify(input,selected,key,key==="bypass"?+val*10:numeric.includes(key)||key==="gap"?+val:val);
   render();
 };
}

function timeline(r){
 const host=$("hours");
 const profiles={talk:L("대화","Speech"),keys:L("키보드","Typing"),call:L("화상회의","Call"),
   plant:L("공조","Plant"),event:L("행사","Event"),quiet:L("저녁 대화","Evening","夜の会話")};
 const times=L(["출근 전","집중 업무","점심","화상회의","사내 행사","야간"],["Early","Focus","Lunch","Calls","Event","Evening"],["始業前","集中作業","昼休み","オンライン会議","社内イベント","夜間"]);
 const q=input.emit?.[selected],focus=document.activeElement?.id;
 host.innerHTML='<div class="row"><b>'+L("하루 시나리오","Day scenarios")+'</b><span>'+(mode===-2?input.hour+':00':L("사용자 설정","Custom"))+'</span></div>'+
 '<div class="timeButtons">'+M.schedule.map(([h],i)=>'<button data-time="'+i+'" aria-pressed="'+(mode===-2&&input.hour===h)+'">'+h+':00<br>'+times[i]+'</button>').join("")+'</div>'+
 '<details '+(host.querySelector("details")?.open?"open":"")+'><summary>'+r.name+L("에서 발생하는 소음"," as a source")+'</summary><p>'+
 L("이 방을 소음원으로 설정하면 인접 방에 반영됩니다. 이 방 자신의 수음값은 바뀌지 않습니다.","This changes the noise received next door, not this room’s own reading.")+'</p>'+
 '<label>'+L("소음 종류","Activity")+'<select id="sourceType">'+Object.entries(profiles).map(([id,name])=>'<option value="'+id+'" '+(id===(q?.activity??input.activity??"talk")?"selected":"")+'>'+name+'</option>').join("")+'</select></label>'+
 '<label>'+L("발생 레벨","Level")+'<input id="sourceLevel" type="number" min="40" max="85" value="'+(q?.level??input.neighbor)+'"> dBA</label>'+
 '<button id="clearSource">'+L("공통값 사용","Use common level")+'</button></details>';
 if(focus==="sourceLevel"||focus==="sourceType")$(focus).focus({preventScroll:true});
 host.onclick=e=>{
   const id=e.target.dataset.time;
   if(id!=null){input={...input,...M.scenario(+id)};mode=-2;render()}
 };
 host.onchange=()=>{
   const level=Math.max(40,Math.min(85,Math.round(+$("sourceLevel").value)));
   input={...input,emit:{...input.emit,[selected]:{level,activity:$("sourceType").value}}};mode=-1;render();
 };
 $("clearSource").onclick=()=>{const emit={...input.emit};delete emit[selected];input={...input,emit};render()};
}
