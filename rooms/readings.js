"use strict";
const Readings=(()=>{
 const el=id=>document.getElementById(id),api=Comparison,defs=api.metrics;
 let rooms=[],entries=[],selected=0,dialog=null,revision=0;
 const l=Words.pick;
 const title=m=>l(defs[m].ko,defs[m].en);
 const signed=(n,dp)=>{const v=Number(n.toFixed(dp));return (v>0?"+":"")+v.toFixed(dp)};
 const unit=k=>k==="background_dba"?"dB":defs[k].unit;
 const openButton=el("compareOpen");
 function refresh(results,index){
   rooms=results;selected=index;
   const last=entries.find(e=>e.index===index);
   const start=l("입력값 비교","Compare readings");
   openButton.textContent=start+"　";
   if(last){
     const b=document.createElement("span");
     b.textContent=(last.source==="synthetic"?l("합성","Synthetic"):l("사용자","User"))+
       " · "+title(last.metric)+" Δ "+signed(api.compare(rooms[index],last).delta,defs[last.metric].dp)+" "+unit(last.metric);
     openButton.append(b);
   }else openButton.append("iPhone / CSV");
   openButton.append("　↗");
 }
 function clear(){entries=[];revision++}
 function describe(e){
   const origin=e.firstLine?l(e.firstLine+"행과 중복 · ","Matches line "+e.firstLine+" · ",e.firstLine+"行目と重複 · "):l("이전에 가져온 CSV와 중복 · ","Matches a previous CSV import · ");
   const mixed=e.firstLine?l(e.firstLine+"행과 단위 혼용 · ","Mixed units with line "+e.firstLine+" · ",e.firstLine+"行目と単位が混在 · "):"";
   const actual=/^[a-zA-Z()]{1,12}$/.test(e.actual||"")?e.actual+" → ":"";
   const m={
     csv:l("따옴표 또는 열 개수를 확인하세요.","Check quoting and field count."),
     header:l("필수 열 누락 · ","Missing required columns · ")+e.fields,
     columns:l("중복 또는 미지원 열입니다. 선택 열은 timestamp, unit입니다.","Duplicate or unknown header. Optional columns are timestamp and unit."),
     count:l("열 개수 오류 · 필요 "+e.expected+"개, 입력 "+e.actual+"개","Wrong column count · expected "+e.expected+", got "+e.actual,"列の数が違います · 必要 "+e.expected+"、入力 "+e.actual),
     blank:l("빈 값 · ","Empty fields · ")+e.fields,
     time:l("시간 형식과 날짜를 확인하세요. 예시 2026-01-01T09:00:00+09:00","Check date and time. Example 2026-01-01T09:00:00+09:00"),
     duplicateTime:origin+l("같은 방·지표·출처에 중복된 시각입니다.","Duplicate time for this room, metric and source."),
     reverse:l("시간 역순입니다. 기존 기록보다 늦은 시각부터 오름차순으로 입력하세요.","Time runs backwards. Use ascending times after the last import."),
     duplicateRow:origin+l("시각 없는 동일 기록입니다. 반복 측정은 timestamp 열로 구분하세요.","Duplicate undated record. Include timestamp to distinguish repeats."),
     unit:mixed+l("단위 오류 · ","Wrong unit · ")+e.metric+" · "+actual+l("필요 ","expected ")+e.expected,
     suffix:l("value에는 숫자만 입력하세요. 단위는 unit 열에 입력하세요 · ","Use a number in value and a separate unit column · ")+e.expected,
     source:l("source는 user 또는 synthetic입니다.","Use user or synthetic for source."),
     number:l("단위를 제외한 숫자를 입력하세요.","Enter a number without units."),
     range:l("선택 지표의 허용 범위를 확인하세요.","Value outside the allowed range."),
     room:l("현재 도면의 방 이름과 일치하지 않습니다.","Room name does not match this layout."),
     metric:l("지표는 tail_db, background_dba, rt_s 중 하나입니다.","Use tail_db, background_dba or rt_s."),
     empty:l("데이터 행이 없습니다.","No data rows."),
     size:l("최대 128 KiB, 전체 기록 100개까지 가능합니다.","Limit: 128 KiB, 100 entries total.")
   };
   return (e.line?e.line+l("행 · "," · ","行目 · "):"")+(m[e.message]||l("UTF-8 CSV 파일을 확인하세요.","Check your UTF-8 CSV file."));
 }
 function message(text,error=false){
   el("readingStatus").textContent=text;
   el("readingStatus").classList.toggle("invalid",error);
 }
 function report(){
   const list=el("readingList");
   list.replaceChildren();
   el("readingCount").textContent=l("비교 기록","Comparisons")+" · "+entries.length;
   el("eraseReadings").hidden=!entries.length;
   if(!entries.length){
     list.textContent=l("아직 입력값이 없습니다. 직접 입력하거나 합성 예제로 확인하세요.","No entries. Enter a reading or try a synthetic example.");
     return;
   }
   entries.forEach((entry,i)=>{
     const {index,metric,value,source,via}=entry,r=rooms[index],m=defs[metric];
     const {expected,delta}=api.compare(r,entry);
     const demo=source==="synthetic",dp=m.dp;
     const card=document.createElement("article");
     card.className="readingCard";
     const badge=demo?l("합성 예제","Synthetic"):l("사용자 입력","User supplied");
     const label=via==="csv"?"CSV":via==="demo"?l("예시","Demo"):l("수동","Manual");
     const extent=metric==="rt_s"?.5:10;
     const length=Math.min(.5,Math.abs(delta)/(2*extent))*100;
     card.innerHTML=`<div class="readingLine"><b>${r.name}</b><span class="origin ${demo?"demo":""}">${badge}${via==="demo"?"":" · "+label}</span><button class="removeEntry" aria-label="${l("삭제","Remove")} ${i+1}">×</button></div>
       <div class="readingLine"><span>${title(metric)}</span><strong>${signed(delta,dp)} ${unit(metric)}</strong></div>
       <div class="deviation"><i style="left:${delta<0?50-length:50}%;width:${length}%"></i></div>
       <div class="readingLine values"><span>${l("예측","Model")} ${expected.toFixed(dp)} ${m.unit}</span><span>${l("입력","Entry")} ${value.toFixed(dp)} ${m.unit}</span></div>`;
     if(entry.timestamp!=null){
       const stamp=document.createElement("time");
       stamp.dateTime=new Date(entry.timestamp).toISOString();
       stamp.textContent=stamp.dateTime;
       card.append(stamp);
     }
     card.querySelector("button").onclick=()=>{entries.splice(i,1);report();refresh(rooms,selected);message("")};
     list.append(card);
   });
 }
 function add(rows,via){
   if(entries.length+rows.length>100)throw Error("size");
   const ordered=rows[0].timestamp==null?rows:rows.slice().sort((a,b)=>b.timestamp-a.timestamp);
   entries=[...ordered.map(r=>({...r,via})),...entries];
   refresh(rooms,selected);report();
   const synthetic=rows.filter(r=>r.source==="synthetic").length;
   message(l(rows.length+"건 추가 · 합성 "+synthetic+"건",rows.length+" added · "+synthetic+" synthetic",rows.length+"件追加 · うち合成"+synthetic+"件"));
   el("readingValue").blur();
   el("readingCount").scrollIntoView({block:"start"});
 }
 function hint(){
   const k=el("metric").value,m=defs[k],r=rooms[+el("readingRoom").value];
   el("entryUnit").textContent=m.unit;
   el("predicted").textContent=l("현재 예측","Current model")+" "+api.prediction(r,k).toFixed(m.dp)+" "+m.unit;
   el("readingValue").placeholder=m.lo+" ~ "+m.hi;
   el("sign").hidden=k!=="tail_db";
   el("readingHelp").textContent=k==="tail_db"?l("아이폰 간편 측정에서 표시된 후반/초반 에너지 비를 입력하세요. 예측은 잔향 시간에서 단일 감쇠를 가정한 추정치입니다.","Enter the late/early power ratio from a phone check. The model assumes exponential decay."):
     k==="rt_s"?l("500 Hz와 1 kHz의 잔향 시간 평균을 초 단위로 입력하세요. 간편 측정 dB와 다릅니다.","Enter mean RT at 500 Hz and 1 kHz in seconds. Do not enter a phone ratio."):
     l("발표자가 말하지 않을 때의 A 가중 배경 소음만 입력하세요. dBFS나 상대값은 사용할 수 없습니다.","Use A-weighted background noise with the talker silent. Do not enter dBFS or relative dB.");
   message("");
 }
 function open(){
   if(dialog?.open)return;
   const token=++revision;
   dialog=document.createElement("dialog");dialog.id="readingDialog";dialog.setAttribute("aria-labelledby","readingTitle");
   dialog.innerHTML=`<div class="head"><h2 id="readingTitle">${l("예측과 입력값 비교","Compare with model")}</h2><button id="readingClose" aria-label="${l("닫기","Close")}">✕</button></div>
     <p>${l("이 기기에서만 처리 · 마이크 미사용 · 새로고침 또는 도면 적용 시 기록 삭제","Local only · No microphone · Reloading or applying a plan clears entries")}</p>
     <form id="readingForm">
       <div class="readingLine"><label>${l("방","Room")}<select id="readingRoom">${rooms.map((r,i)=>'<option value="'+i+'">'+r.name+'</option>').join("")}</select></label>
       <label>${l("지표","Metric")}<select id="metric">${Object.keys(defs).map(k=>'<option value="'+k+'">'+title(k)+'</option>').join("")}</select></label></div>
       <p id="readingHelp"></p>
       <div class="readingLine"><label>${l("직접 입력","Manual entry")}<span id="entryUnit"></span></label><b id="predicted"></b></div>
       <div class="readingLine"><button type="button" id="sign" aria-label="±">±</button>
       <input type="text" id="readingValue" aria-label="${l("입력값","Reading")}" inputmode="decimal" autocomplete="off">
       <button class="primary">${l("추가","Add")}</button></div>
     </form>
     <div class="readingLine actions"><button id="readCSV">${l("CSV 가져오기","Load CSV")}</button><button id="demoReading">${l("합성 예제","Synthetic demo")}</button></div>
     <input type="file" id="localCSV" accept=".csv,text/csv" hidden>
     <details><summary>${l("CSV 양식 및 범위","CSV format and limits")}</summary>
       <p>UTF-8 · room,metric,value,source</p>
       <p>${l("선택 열 · timestamp, unit. 같은 방·지표·출처는 기존 CSV 기록에 이어 시간순으로 입력하세요. 시각 예시 2026-01-01T09:00:00+09:00. 단위는 아래 표기와 일치해야 합니다.","Optional timestamp and unit. Use increasing times per room, metric and source across imports. Example 2026-01-01T00:00:00Z. Match units exactly.")}</p>
       <p>${l("현재 방 이름과 정확히 일치해야 합니다. 출처는 user 또는 synthetic입니다.","Match room names exactly. Use user or synthetic as source.")}</p>
       ${Object.entries(defs).map(([k,m])=>'<p>'+k+' · '+m.lo+' ~ '+m.hi+' '+m.unit+'</p>').join("")}
       <button id="downloadExample">${l("합성 예제 CSV 저장","Save synthetic CSV")}</button></details>
     <div role="status" id="readingStatus"></div>
     <div class="readingLine"><h3 id="readingCount"></h3><button id="eraseReadings">${l("모두 지우기","Clear all")}</button></div>
     <p>${l("편차 = 입력 − 현재 예측. 막대 중앙은 0, 양끝은 ±10 dB 또는 ±0.5초입니다. 설정 변경 시 다시 계산되며 검증된 실측값이 아닙니다.","Difference = entry − current model. Center is zero, ends are ±10 dB or ±0.5 s. Values update with settings. Entries are unverified.")}</p>
     <div id="readingList"></div>`;
   document.body.append(dialog);
   dialog.onclose=()=>{if(token===revision)revision++;dialog.remove();dialog=null};
   el("readingClose").onclick=()=>dialog.close();
   el("readingRoom").value=String(selected);
   el("metric").onchange=el("readingRoom").onchange=()=>{el("readingValue").value="";hint()};
   el("sign").onclick=()=>{
     const field=el("readingValue");field.value=field.value.startsWith("-")?field.value.slice(1):"-"+field.value;
     field.focus();
   };
   el("readingForm").onsubmit=e=>{
     e.preventDefault();
     const metric=el("metric").value;
     try{
       add([{index:+el("readingRoom").value,metric,value:api.value(el("readingValue").value,metric),source:"user"}],"manual");
       el("readingValue").value="";
     }catch(err){message(describe(err),true)}
   };
   const example=()=>Object.keys(defs).map((metric,i)=>({index:+el("readingRoom").value,metric,value:[-9.8,47.2,.74][i],source:"synthetic"}));
   el("demoReading").onclick=()=>{try{add(example(),"demo")}catch(err){message(describe(err),true)}};
   el("downloadExample").onclick=()=>{
     const rows=example().map(r=>[rooms[r.index].name,r.metric,r.value,r.source].join(","));
     const a=document.createElement("a");
     a.href=URL.createObjectURL(new Blob(["\uFEFFroom,metric,value,source\r\n"+rows.join("\r\n")],{type:"text/csv;charset=utf-8"}));
     a.download="synthetic-example.csv";a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
   };
   el("eraseReadings").onclick=()=>{
     if(confirm(l("모든 비교 기록을 지울까요?","Clear all comparisons?"))){entries=[];report();refresh(rooms,selected);message("")}
   };
   el("readCSV").onclick=()=>el("localCSV").click();
   el("localCSV").onchange=async e=>{
     const file=e.target.files[0];if(!file)return;
     e.target.value="";el("readCSV").disabled=true;
     try{
       if(file.size>131072)throw Error("size");
       const data=await file.arrayBuffer();
       if(token!==revision||!dialog?.open)return;
       const prior=entries.filter(r=>r.via==="csv");
       add(api.parse(new TextDecoder("utf-8",{fatal:true}).decode(data),rooms,prior),"csv");
     }catch(err){if(token===revision){message(describe(err)+l(" · 파일 전체 미반영"," · File not imported"),true);el("readingStatus").scrollIntoView({block:"nearest"})}}
     finally{if(token===revision)el("readCSV").disabled=false}
   };
   hint();report();dialog.showModal();
 }
 openButton.onclick=open;
 return {refresh,clear};
})();
