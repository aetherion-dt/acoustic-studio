// Layout, acoustic estimates, and comparison state. Distances are metres.
const design = {items:[], selected:-1, compare:null, side:0, pov:false, freq:125, heat:false};
const catalog = [
  ["책상","Desk",1.3,.65,.74],["소파","Sofa",1.75,.82,.84],
  ["침대","Bed",1.45,2,.55],["창문","Window",1.4,.05,1.2],
  ["커튼","Curtain",1.6,.09,2.1],["흡음 패널","Absorber",1.2,.1,1.3],
  ["디퓨저","Diffuser",1,.16,1.2],["베이스 트랩","Bass trap",.45,.45,2],
  ["책장","Bookshelf",1.2,.35,1.9],["러그","Rug",1.9,1.3,.025]
];
// Named for a listener who faces the speakers: x = 0 is the wall behind them, +y is on the left.
const wallNames=()=>words(["앞쪽","뒤쪽","오른쪽","왼쪽","바닥","천장"],["Front","Back","Right","Left","Floor","Ceiling"]);
const fixed=(v,n=2)=>v.toFixed(n);
function bounds(o) {
  const [,,w,h]=catalog[o.type];
  return o.turn?[h,w]:[w,h];
}
function fitItem(o,x=o.x,y=o.y) {
  const [w,h]=bounds(o), [X,Y]=data.cfg.size;
  o.x=clamp(x,w/2,X-w/2);o.y=clamp(y,h/2,Y-h/2);
  if(o.type>=3 && o.type!==9){
    if(o.turn)o.x=x<X/2?w/2:X-w/2;
    else o.y=y<Y/2?h/2:Y-h/2;
  }
}
function collision(point){
  if(isCustom()&&!inRoom(point))return true;
  return design.items.some(o=>{
    const [w,h]=bounds(o);
    return (o.type<3||o.type===7||o.type===8) && Math.abs(point[0]-o.x)<w/2+.16 && Math.abs(point[1]-o.y)<h/2+.16;
  });
}
function snapshotRig(){
  return structuredClone({pair:stage.pair,listener:stage.listener,toe:stage.toe,heights:stage.heights,earZ:stage.earZ,pattern:stage.pattern});
}
function world(rig){
  const [X,Y]=data.cfg.size;
  const pos=([x,y],z)=>[x*X,y*Y,z];
  return {pair:rig.pair.map((q,i)=>pos(q,rigZ(rig,i))),p:pos(rig.listener,rigZ(rig,2))};
}
function metrics(rig){
  const room=world(rig), paths=stagePaths(room,rig.toe,rig.pattern);
  const [l,r]=paths.filter(t=>t.wall===-1);
  const early=[0,1].map(i=>paths.filter(t=>t.i===i&&t.wall>=0).reduce((s,t)=>s+t.amp**2,0));
  const db=(a,b)=>20*Math.log10(Math.max(1e-8,a)/Math.max(1e-8,b));
  const width=Math.hypot(...room.pair[0].map((x,i)=>x-room.pair[1][i]));
  const [first,second]=arrivals(room,rig.yaw??0);
  return {width,ms:Math.abs(first.ms-second.ms),level:db(l.amp,r.amp),
    reflection:db(Math.sqrt(early[0]),Math.sqrt(early[1])),
    energy:db(Math.sqrt(early[0]+early[1]),Math.hypot(l.amp,r.amp)),paths};
}

// Search shifted 60-degree listening triangles with unobstructed direct paths.
function searchRoom(A,goal){
  const [X,Y]=data.cfg.size,original=world(A),g=planGeometry(),choices=[];
  for(const center of [.5,.4,.6,.3,.7])
    for(const fraction of [.1,.16,.22,.28])
      for(let span=1;span<=Y-.6;span+=.15){
        const seatX=fraction*X+Math.sqrt(3)*span/2;
        if(seatX>X-.45||span/2+.3>Math.min(center,1-center)*Y)continue;
        const pair=[1,-1].map(sign=>[fraction,center+sign*span/(2*Y)]);
        const rig={...A,pair,listener:[seatX/X,center],toe:30};
        const room=world(rig),points=[...room.pair,room.p];
        if(points.some(q=>!inRoom(q,g,.21)||collision(q)))continue;
        const m=metrics(rig);
        if(m.paths.some(t=>t.wall<0&&t.blocked))continue;
        const distance=points.reduce((sum,q,i)=>{
          const old=[...original.pair,original.p][i];
          return sum+Math.hypot(q[0]-old[0],q[1]-old[1]);
        },0);
        const score=distance*[1,3,.2][goal]+Math.abs(m.reflection)*.25+
          m.energy*[.24,.1,.8][goal]+Math.abs(m.level)+m.ms;
        choices.push({score,rig,distance});
      }
  choices.sort((a,b)=>goal===1?a.distance-b.distance||a.score-b.score:a.score-b.score);
  return {best:choices[0],count:choices.length};
}
function suggestPanel(rig){
  const [X,Y,Z]=data.cfg.size,g=planGeometry(),a=treatedAlpha(true);
  const paths=metrics(rig).paths,candidates=[];
  for(const {wall,bounce:[x,y,z],blocked} of paths){
    if(blocked||wall<0||wall>3||a[wall]>=.85||z<.65||z>Z-.65)continue;
    const turn=wall<2,along=turn?y:x;
    if(Math.abs([x,x-X,y,y-Y][wall])>.01)continue;
    if(!g.edges.some(e=>!e.open&&!e.post&&e.wall===wall&&
      Math.abs(e.normal[turn?1:0])<1e-6&&segmentDistance([x,y],e.a,e.b)<.01&&
      Math.min(...[e.a,e.b].map(p=>Math.hypot(p[0]-x,p[1]-y)))>=.6))continue;
    const panel={type:5,turn,x,y};fitItem(panel);
    const [w,h]=bounds(panel);
    if(design.items.some(o=>{
      const [u,v]=bounds(o);
      return Math.abs(o.x-panel.x)<(w+u)/2&&Math.abs(o.y-panel.y)<(h+v)/2;
    }))continue;
    const loss=treatedAlpha(true,[...design.items,panel])[wall]-a[wall];
    const energy=paths.filter(t=>t.wall===wall).reduce((s,t)=>s+t.amp*t.amp,0);
    if(loss>0)candidates.push({panel,wall,along,score:energy*loss/(1-a[wall])});
  }
  return candidates.sort((a,b)=>b.score-a.score)[0];
}

function goalControls(){
  const box=$("goalChoices");
  box.innerHTML=W(["균형","최소 이동","약한 반사"],["Balanced","Less moving","Less reflection"]).map((name,i)=>
    `<button class="${i===design.goal?"on":""}" aria-pressed="${design.goal===i}" data-goal="${i}">${name}</button>`).join("");
  box.querySelectorAll("button").forEach(btn=>btn.onclick=()=>{
    if(design.compare)Object.assign(stage,structuredClone(design.compare[0]));
    recommend(+btn.dataset.goal);refreshStage();
  });
}
function optimizerReport(A,B){
  const panel=suggestPanel(B);
  $("optStats").textContent=design.candidates+W("개 배치 비교 · 총 이동 "," layouts · total move ")+fixed(design.distance,1)+" m";
  const preview=$("panelPreview");
  if(!panel){
    preview.textContent=W("빈 벽면에 맞는 패널 후보를 찾지 못했습니다.","No clear panel placement on supported walls.");
    return;
  }
  const {panel:item,wall,along}=panel;
  const now=adjustedDecay(roomEstimates(treatedAlpha(true)).rt);
  const alpha=treatedAlpha(true,[...design.items,item]);
  const after=adjustedDecay(roomEstimates(alpha).rt);
  preview.innerHTML=`<strong>${W("추천 배치에서 시도할 흡음 패널","Panel to try in the suggested layout")} · 120 × 130 cm</strong>
    <p>${wallNames()[wall]+W(" 벽"," wall","の壁")} · ${wall<2?W("오른쪽 벽에서 "+fixed(along)+" m",fixed(along)+" m from the right wall","右の壁から "+fixed(along)+" m")
      :W("스피커 뒤 벽에서 "+fixed(along)+" m",fixed(along)+" m from the wall behind the speakers","スピーカーの後ろの壁から "+fixed(along)+" m")}　/　${W("잔향 예측","Decay estimate")} ${fixed(now,3)} → ${fixed(after,3)} s</p>
    <small>${W("벽 전체 평균 흡음 기준입니다. 패널을 실제로 설치하기 전에 창문과 통로를 확인하세요.","Wall-average absorption. Check windows and access before installation.")}</small>
    <button id="tryPanel">${W("추천 배치와 패널 적용","Apply suggested layout and panel")}</button>`;
  $("tryPanel").onclick=()=>{
    design.optUndo={rig:structuredClone(A),treated:design.treated,item};
    Object.assign(stage,structuredClone(B));design.compare=null;
    design.items.push(item);design.treated=true;design.selected=design.items.length-1;
    refreshStage();$("iso").click();
    if(!desktopView.matches)document.querySelector("main").scrollIntoView({block:"start"});
  };
}

function recommend(goal=0){
  const A=snapshotRig(),result=searchRoom(A,goal),B=result.best?.rig;
  design.goal=goal;design.distance=result.best?.distance;design.candidates=result.count;
  goalControls();
  design.matched=!!B && A.toe===B.toe &&
    [...A.pair.flat(),...A.listener].every((v,i)=>Math.abs(v-[...B.pair.flat(),...B.listener][i])<1e-6);
  design.matchKey=JSON.stringify(A);
  design.compare=B?[A,B]:null;design.side=0;
  design.input=JSON.stringify(data.cfg);
  design.blocked=!B;
  report();
}
function compareSide(i){
  if(!design.compare)return;
  design.side=i;
  Object.assign(stage,structuredClone(design.compare[i]),{solo:"both"});
  refreshStage();
  if(!playing)$("play").click();
}
function roomEstimates(a=treatedAlpha()){
  const {size:[x,y,z]}=data.cfg;
  const area=y*z*(a[0]+a[1])+x*z*(a[2]+a[3])+x*y*(a[4]+a[5]);
  const modes=[];
  [x,y,z].forEach((s,i)=>{
    for(let n=1;n*343/(2*s)<=200;n++)modes.push({hz:n*343/(2*s),axis:"XYZ"[i],n});
  });
  return {rt:customRT(a)??.161*x*y*z/area,modes:modes.sort((a,b)=>a.hz-b.hz)};
}
function designReport(){
  if(!$("designNav"))return;
  if(design.input!==JSON.stringify(data.cfg)){design.compare=null;design.blocked=false;design.matched=false;design.matched=false}
  if(design.matchKey!==JSON.stringify(snapshotRig()))design.matched=false;
  design.items.forEach(o=>fitItem(o));
  const w=words, m=metrics(stage), {rt,modes}=roomEstimates();
  const {pair,p}=layout();
  const reflections=m.paths.filter(t=>t.wall>=0).sort((a,b)=>b.amp-a.amp);
  const peak=reflections[0], gap=peak.d-m.paths.find(t=>t.i===peak.i&&t.wall<0).d;
  const fmt=q=>q.map(v=>fixed(v)).join(" / ");
  const tile=(name,value,caption)=>'<div><small>'+name+'</small><strong>'+value+'</strong><small>'+caption+'</small></div>';
  $("insights").innerHTML=
    tile(w("예상 잔향 RT60","Estimated RT60"),fixed(adjustedDecay(rt))+" s",adjustedDecay(rt)!==rt?w("간편 보정 · 추정","Phone fit · estimate"):w("사빈식 · 광대역","Sabine · broadband"))+
    tile(w("저역 축 모드","Axial fundamentals"),fixed(modes[0].hz,1)+" Hz",w("최저 공진 후보","Lowest resonance"))+
    tile(w("경계 간섭 SBIR","Boundary interference"),gap>.001?Math.round(343/(2*gap))+" Hz":"—",w("최강 반사와 역위상","First opposition"))+
    tile(w("직접음 L − R","Direct L − R"),m.paths.some(t=>t.wall<0&&t.blocked)?"—":fixed(m.level,1)+" dB",w("머리 중심 기준","At head centre"));
  $("early").textContent=!peak.amp?w("유효한 반사 없음","No valid reflection"):w("강한 초기 반사 · ","Strongest first reflection · ")+"LR"[peak.i]+" → "+wallNames()[peak.wall]+" · XYZ "+fmt(peak.bounce)+" m · +"+fixed(gap/343*1000)+" ms";
  if($("modesList").dataset.size!==String(data.cfg.size)){
    $("modesList").dataset.size=String(data.cfg.size);
    $("modesList").innerHTML=modes.map(t=>'<button data-hz="'+fixed(t.hz,1)+'">'+t.axis+t.n+' · '+fixed(t.hz,1)+'</button>').join("");
  }
  $("points").innerHTML=reflections.filter(t=>!t.blocked).map(t=>"<div>"+"LR"[t.i]+" · "+wallNames()[t.wall]+"　"+fmt(t.bounce)+" m</div>").join("");
  $("axis").textContent=w("스테레오 중심 경향","Direct image bias")+" · "+(Math.abs(m.level)<.2?w("중앙","Centre"):m.level>0?"L":"R")+" · "+w("반사 에너지 L − R ","Reflected energy L − R ")+fixed(m.reflection,1)+" dB";
  $("balance").value=clamp(-m.level,-9,9);
  $("clash").textContent=[...pair,p].some(collision)?w("가구와 위치가 겹칩니다.","Placement overlaps furniture."):"";
  $("items").innerHTML=design.items.map((o,i)=>'<button class="'+(i===design.selected?'on':'')+'" data-item="'+i+'">'+w(...catalog[o.type])+' '+(i+1)+'</button>').join("");
  $("itemTools").hidden=design.selected<0;
  if(design.compare){
    const current=JSON.stringify(snapshotRig());
    if(!design.compare.some(r=>JSON.stringify(r)===current))design.compare=null;
  }
  $("abRig").hidden=!design.compare;
  $("noFit").textContent=design.matched?w("이미 추천 배치와 일치합니다. 추가 이동이 필요하지 않습니다.","Already in the suggested layout. No move needed."):design.blocked?w("가구와 겹치지 않는 대칭 배치를 찾지 못했습니다.","No clear symmetric layout found."):"";
  const undo=design.optUndo;
  $("undoOpt").hidden=!undo||!design.items.includes(undo.item);
  if(!design.compare)return;
  const [A,B]=design.compare, a=metrics(A), b=metrics(B);
  optimizerReport(A,B);
  const from=world(A),to=world(B);
  // Directions of someone who sits facing the speakers.
  const moves=(x,y)=>[[-x,w("앞으로","forward","前へ"),w("뒤로","back","後ろへ")],[-y,w("오른쪽으로","right","右へ"),w("왼쪽으로","left","左へ")]]
    .filter(([v])=>Math.abs(v)>=.005).map(([v,plus,minus])=>{
      const cm=Math.round(Math.abs(v)*100)+" cm",way=v>0?plus:minus;
      return w(way+" "+cm,cm+" "+way,way+" "+cm);
    }).join(" · ")||w("그대로","no move","そのまま");
  const row=(label,x,y,unit)=>'<tr><th>'+label+'</th><td>'+fixed(x)+'</td><td>'+fixed(y)+' '+unit+'</td></tr>';
  $("compareData").innerHTML='<tr><th></th><th>'+w("현재","Original","今")+'</th><th>'+w("추천","Suggested","おすすめ")+'</th></tr>'+
    row(w("도착 차이","Arrival gap"),a.ms,b.ms,"ms")+
    row(w("간격","Spacing"),a.width,b.width,"m")+
    row(w("반사 / 직접","Reflected / direct"),a.energy,b.energy,"dB")+
    row(w("반사 좌우차","Reflection gap"),Math.abs(a.reflection),Math.abs(b.reflection),"dB");
  $("moveList").innerHTML=[...to.pair,to.p].map((q,i)=>{
    const old=[...from.pair,from.p][i];
    return "<div>"+["L","R",w("좌석","Seat")][i]+"　"+moves(q[0]-old[0],q[1]-old[1])+"</div>";
  }).join("")+"<div>"+w("안쪽 각도","Toe-in")+"　"+A.toe+"° → 30°</div>";
  $("rigA").classList.toggle("on",!design.side);
  $("rigB").classList.toggle("on",!!design.side);
}
function initDesign(){
  const w=(ko,en)=>'<span class="ko">'+ko+'</span><span class="en">'+en+'</span><span class="ja">'+japanese(en)+'</span>';
  $("designNav").innerHTML=[
    ["01","내 방 만들기","Build my room"],["02","배치 추천","Find a layout"],["03","헤드폰 체험","Listen in 3D"]
  ].map(([id,k,e])=>'<button id="task'+id+'"><b>'+id+'</b>'+w(k,e)+'</button>').join("");
  $("furnish").innerHTML='<h3>'+w("가구 배치","Furnish")+'</h3><div class="chips">'+catalog.map(([ko,en],i)=>'<button data-add="'+i+'">＋ '+w(ko,en)+'</button>').join("")+'</div><div id="items" class="chips"></div><div id="itemTools" hidden><button id="turnItem">'+w("90° 회전","Rotate 90°")+'</button> <button id="deleteItem">'+w("삭제","Remove")+'</button></div><small>'+w("평면에서 끌기 · 창문과 커튼은 벽에 부착됩니다. 커튼과 시공재는 면적에 따라 흡음을 근사합니다.","Drag in Plan. Windows and curtains snap to walls. Curtains and treatments use area-weighted absorption.")+'</small><div id="clash"></div>';
  $("furnish").onclick=e=>{
    const b=e.target.closest("button");if(!b)return;
    const [x,y]=data.cfg.size;
    if(b.dataset.add!=null){
      design.items.push({type:+b.dataset.add,x:x*.5,y:y*.22,turn:false});
      design.selected=design.items.length-1;
    }else if(b.dataset.item!=null)design.selected=+b.dataset.item;
    else if(b.id==="turnItem")design.items[design.selected].turn=!design.items[design.selected].turn;
    else if(b.id==="deleteItem"){design.items.splice(design.selected,1);design.selected=-1}
    design.compare=null;design.blocked=false;design.matched=false;
    $("closePanel").click();$("plan").click();refreshStage();
    if(!desktopView.matches)$("map").scrollIntoView({block:"nearest"});
  };
  $("task01").onclick=openDraft;
  $("undoOpt").onclick=()=>{
    const undo=design.optUndo;
    if(!undo)return;
    design.items=design.items.filter(o=>o!==undo.item);
    design.treated=undo.treated;design.selected=-1;
    Object.assign(stage,undo.rig);design.optUndo=null;design.compare=null;
    refreshStage();
  };
  $("task02").onclick=()=>{
    if(stage.mode==="dry")modeChange("phones");
    $("closePanel").click();$("home").click();$("plan").click();recommend();refreshStage();
    if(desktopView.matches)deskJump("proposal");else document.querySelector("main").scrollIntoView({block:"start"});
  };
  $("task03").onclick=()=>{
    $("closePanel").click();modeChange("phones");$("iso").click();
    if(!playing)$("play").click();
    if(!desktopView.matches)$("map").scrollIntoView({block:"nearest"});
  };
  $("exitAB").onclick=()=>{design.compare=null;design.blocked=false;design.matched=false;refreshStage()};
  $("rigA").onclick=()=>compareSide(0);$("rigB").onclick=()=>compareSide(1);
  $("freq").oninput=e=>setFrequency(+e.target.value);
  $("modesList").onclick=e=>{if(e.target.dataset.hz)setFrequency(+e.target.dataset.hz)};
  function setFrequency(hz){
    design.freq=hz;$("freq").value=hz;$("hz").textContent=hz+" Hz";
    design.heat=true;$("field").classList.add("on");$("plan").click();
    if(!desktopView.matches)$("map").scrollIntoView({block:"nearest"});
  }
  $("field").onclick=()=>{
    if(!design.heat || iso)setFrequency(design.freq);
    else{design.heat=false;$("field").classList.remove("on");mapView()}
    if(!desktopView.matches)$("map").scrollIntoView({block:"nearest"});
  };
  $("pov").onclick=()=>{
    const next=!design.pov;
    $("iso").click();design.pov=next;
    $("pov").classList.toggle("on",next);mapView();
  };
}
// Coherent pressure sum at ear height for the same signal at both cabinets.
function fieldAt(x,y){
  const room=layout();room.p=[x,y,room.p[2]];
  let re=0,im=0;
  for(const t of stagePaths(room)){
    if(stage.solo!=="both"&&stage.solo!=="LR"[t.i])continue;
    const phase=2*Math.PI*design.freq*t.d/343;
    re+=t.amp*Math.cos(phase); im+=t.amp*Math.sin(phase);
  }
  return 20*Math.log10(Math.max(1e-6,Math.hypot(re,im)));
}
function planLayer({P,face,g,text}){
  const [X,Y]=data.cfg.size;
  if(design.heat){
    const key=JSON.stringify([design.plan,data.cfg,snapshotRig(),stage.solo,design.freq,treatedAlpha()]);
    if(key!==design.key){
      const img=document.createElement("canvas");img.width=64;img.height=48;
      const c=img.getContext("2d");
      for(let i=0;i<64;i++)for(let j=0;j<48;j++){
        if(isCustom()&&!inRoom([(i+.5)*X/64,(j+.5)*Y/48],planGeometry(),0))continue;
        const db=fieldAt((i+.5)*X/64,(j+.5)*Y/48);
        c.fillStyle="hsl("+(235-225*clamp((db+24)/30,0,1))+" 74% 52%)";
        c.fillRect(i,j,1,1);
      }
      design.key=key;design.img=img;
    }
    const [x,y]=P([0,0]),[r,b]=P([X,Y]);
    g.globalAlpha=.85;g.drawImage(design.img,x,y,r-x,b-y);g.globalAlpha=1;
    text(design.freq+" Hz  ·  "+fixed(fieldAt(...layout().p),1)+" dB rel.",14,18,light?"#152131":"#fff","left");
  }
  design.items.forEach((o,i)=>{
    const [w,h]=bounds(o), [x,y]=P([o.x,o.y]);
    const pts=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,-1]].map(([a,b])=>[o.x+a*w/2,o.y+b*h/2]);
    face(pts,"#182b42ca",true);face(pts,i===design.selected?"#7cf9da":"#9bb9ce",false,2);
    text(words(...catalog[o.type]),x,y+4,"white");
  });
  if($("rays").checked){
    for(const t of stagePaths())if(!t.blocked&&t.wall>=0&&t.wall<4){
      const [x,y]=P(t.bounce);
      g.fillStyle=t.i?"#ffb755":"#66ffdf";g.beginPath();g.arc(x,y,5,0,Math.PI*2);g.fill();
    }
  }
  if(design.compare){
    const other=world(design.compare[1-design.side]);
    face([...other.pair,other.p,other.pair[0]],"#fff",false,2,[4,5]);
  }
}
function itemHit(x,y){
  const q=sourceXY.floorInverse(x,y,0);
  const i=design.items.findLastIndex(o=>{
    const [w,h]=bounds(o);
    return Math.abs(o.x-q[0])<w/2+.08&&Math.abs(o.y-q[1])<h/2+.08;
  });
  if(i<0)return null;
  design.selected=i;
  const o=design.items[i];
  return {mode:"item",o,dx:o.x-q[0],dy:o.y-q[1],threshold:3};
}
