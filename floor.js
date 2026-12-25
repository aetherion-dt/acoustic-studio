// Clockwise in screen coordinates. Geometry is normalized to the room bounds.
function emptyPlan(){
  return {points:[[0,0],[1,0],[1,1],[0,1]],open:[],posts:[]};
}
design.plan=emptyPlan();
function isCustom(plan=design.plan){
  return plan.posts.length>0||plan.open.length>0||JSON.stringify(plan.points)!==JSON.stringify(emptyPlan().points);
}
const orient=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function loopEdges(points){return points.map((a,i)=>[a,points[(i+1)%points.length]])}
function planArea(points){return loopEdges(points).reduce((s,[a,b])=>s+a[0]*b[1]-a[1]*b[0],0)/2}
function segmentDistance(p,a,b){
  const x=b[0]-a[0],y=b[1]-a[1];
  const t=clamp(((p[0]-a[0])*x+(p[1]-a[1])*y)/(x*x+y*y||1),0,1);
  return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*y);
}
function inside(p,points){
  let yes=false;
  for(const [a,b] of loopEdges(points)){
    if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
  }
  return yes;
}
function planGeometry(plan=design.plan,size=data.cfg.size){
  const xy=([x,y])=>[x*size[0],y*size[1]];
  const points=plan.points.map(xy);
  const posts=plan.posts.map(q=>{
    const [x,y]=xy(q);
    return [[x-.2,y-.2],[x-.2,y+.2],[x+.2,y+.2],[x+.2,y-.2]];
  });
  const edges=[points,...posts].flatMap((poly,j)=>loopEdges(poly).map(([a,b],i)=>{
    const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
    const normal=[-dy/len,dx/len];
    const wall=Math.abs(dy)>Math.abs(dx)?Number(dy>0):2+Number(dx<0);
    return {a,b,len,normal,wall,open:!j&&plan.open.includes(i),post:j>0};
  }));
  return {points,posts,edges,area:planArea(points)-posts.length*.16};
}
function inRoom(q,g=planGeometry(),pad=.08){
  return inside(q,g.points)&&!g.posts.some(t=>inside(q,t))&&g.edges.every(e=>segmentDistance(q,e.a,e.b)>=pad);
}
function validPlan(g){
  if(g.area<2||g.edges.some(e=>e.len<.16))return false;
  for(const p of g.posts)if(!p.every(q=>inside(q,g.points)))return false;
  for(const e of g.edges)for(const f of g.edges){
    if(e===f||e.a===f.b||e.b===f.a)continue;
    if(segmentDistance(e.a,f.a,f.b)<.04||segmentDistance(e.b,f.a,f.b)<.04)return false;
    if(orient(e.a,e.b,f.a)*orient(e.a,e.b,f.b)<0&&orient(f.a,f.b,e.a)*orient(f.a,f.b,e.b)<0)return false;
  }
  return true;
}
function keepInside(){
  if(!isCustom())return;
  const [x,y]=data.cfg.size,g=planGeometry();
  for(const q of [...stage.pair,stage.listener]){
    const p=[q[0]*x,q[1]*y];
    if(inRoom(p,g))continue;
    let best=Infinity;
    for(let i=.22;i<x;i+=.15)for(let j=.22;j<y;j+=.15){
      const d=Math.hypot(i-p[0],j-p[1]);
      if(d<best&&inRoom([i,j],g,.18)){best=d;q[0]=i/x;q[1]=j/y}
    }
  }
}
// Example dimensions in metres. Template selection only changes the draft.
function floorTemplates(){
  const box=emptyPlan().points;
  return [
    ["원룸","Studio flat",[4.6,3.4,2.4],box],
    ["침실","Bedroom",[3.6,3.2,2.3],box],
    ["거실","Living room",[6,4.4,2.5],box],
    ["오픈 키친","Open kitchen",[7.2,4.8,2.5],[[0,0],[1,0],[1,.25],[1,.8],[1,1],[0,1]],[2]],
    ["ㄱ자 거실","L lounge",[7,5.4,2.6],[[0,0],[1,0],[1,.56],[.62,.56],[.62,1],[0,1]]],
    ["베이 창 거실","Bay window",[5.6,4.2,2.5],[[0,0],[.84,0],[.84,.16],[1,.32],[1,.68],[.84,.84],[.84,1],[0,1]]],
    ["홈 시어터","Cinema",[6.8,4.2,2.7],[[0,.1],[.12,0],[1,0],[1,1],[.12,1],[0,.9]]],
    ["음악 작업실","Mix room",[5.4,4,2.8],[[0,.12],[1,0],[1,1],[0,.88]]],
    ["알코브 서재","Study nook",[4.8,3.8,2.4],[[0,.22],[.32,.22],[.32,0],[.7,0],[.7,.22],[1,.22],[1,1],[0,1]]],
    ["기둥형 로프트","Loft",[8.4,6,3.6],box,[],[[.46,.22],[.46,.78]]]
  ];
}
function templateGrid(choose){
  const grid=$("templates");
  floorTemplates().forEach(([ko,en,size,points,open=[],posts=[]],i)=>{
    const plan={points,open,posts},geom=planGeometry(plan,size);
    const el=document.createElement("button");
    el.dataset.template=i;
    el.innerHTML=`<svg viewBox="-0.4 -0.4 ${size[0]+.8} ${size[1]+.8}" aria-hidden="true">
      <polygon points="${geom.points.join(" ")}" fill="currentColor" opacity=".12"/>
      ${geom.edges.map(e=>`<path d="M${e.a}L${e.b}" fill="none" stroke="currentColor" stroke-width=".12" stroke-dasharray="${e.open?".22 .22":"none"}"/>`).join("")}
      ${geom.posts.map(poly=>`<polygon points="${poly.join(" ")}" fill="#ffad61"/>`).join("")}</svg>
      <strong>${W(ko,en)}</strong><small>${size.join(" × ")} m</small>`;
    el.onclick=()=>choose(structuredClone(plan),size.slice());
    grid.append(el);
  });
}

// Flood-fill a light enclosed area on a downsampled plan. Trace its outer
// pixel boundary and simplify each of two arcs against a chord tolerance.
function detectFloor(image,point){
  const canvas=document.createElement("canvas"),w=400,h=310;
  canvas.width=w;canvas.height=h;
  const c=canvas.getContext("2d"),scale=Math.min(w/image.width,h/image.height);
  const dx=(w-scale*image.width)/2,dy=(h-scale*image.height)/2;
  c.fillStyle="white";c.fillRect(0,0,w,h);
  c.drawImage(image,dx,dy,w-2*dx,h-2*dy);
  const pixels=c.getImageData(0,0,w,h).data,mask=new Uint8Array(w*h);
  const queue=[Math.floor(point[0]/2)+w*Math.floor(point[1]/2)];
  for(let i=0;i<queue.length;i++){
    const j=queue[i],x=j%w,y=Math.floor(j/w);
    if(mask[j])continue;
    mask[j]=1;
    if(pixels[4*j]+pixels[4*j+1]+pixels[4*j+2]<525)continue;
    if(x<=dx||y<=dy||x>=w-dx-1||y>=h-dy-1)return null;
    mask[j]=2;
    queue.push(j+1,j-1,j+w,j-w);
  }
  if(queue.length<1600)return null;
  const links=new Map(),stride=w+1;
  for(let j=0;j<mask.length;j++)if(mask[j]===2){
    const a=j+Math.floor(j/w),b=a+1,d=a+stride;
    if(mask[j-w]!==2)links.set(a,b);
    if(mask[j+1]!==2)links.set(b,b+stride);
    if(mask[j+w]!==2)links.set(d+1,d);
    if(mask[j-1]!==2)links.set(d,a);
  }
  const start=links.keys().next().value,path=[];
  let cur=start;
  do{
    if(!links.has(cur))return null;
    path.push([cur%stride,Math.floor(cur/stride)]);
    const next=links.get(cur);links.delete(cur);cur=next;
  }while(cur!==start);
  function simplify(points,depth=0){
    if(depth>20)return points;
    let far=3,index=0;
    for(let i=1;i<points.length-1;i++){
      const d=segmentDistance(points[i],points[0],points.at(-1));
      if(d>far){far=d;index=i}
    }
    return index?[...simplify(points.slice(0,index+1),depth+1),...simplify(points.slice(index),depth+1)]:[points[0]];
  }
  const outline=simplify([...path,path[0]]);
  if(outline.length<3||outline.length>16||planArea(outline)<400)return null;
  const lengths=loopEdges(outline).map(([a,b])=>Math.hypot(a[0]-b[0],a[1]-b[1]));
  const first=lengths.indexOf(Math.max(...lengths));
  return [...outline.slice(first),...outline.slice(0,first)].map(q=>q.map(n=>2*n));
}

function openDraft(){
  if(!data)return;
  if($("lab").open)releaseWorkspace();
  else if(desktopView.matches){
    if(document.body.classList.contains("wide"))$("focus").click();
    $("lab").show();
  }else $("lab").showModal();
  lab.tab=5;
  $("labTitle").textContent=W("내 방 만들기","Build my room");
  $("lab").scrollTop=0;
  $("labBody").innerHTML=`<div class="line" id="footChoices">${W(["직사각형","ㄱ자형","개방형","자유형"],["Box","L room","Open","Custom"]).map((t,i)=>`<button data-shape="${i}">${t}</button>`).join("")}</div>
    <div id="traceSlot" style="margin-top:3px"></div>
    <div class="line" id="planSize"></div>
    <canvas width="800" height="620" id="floorPad"></canvas>
    <output id="planInfo" aria-live="polite"></output>
    <p id="planHint"></p>
    <div class="line" id="toolsPlan">${W(["꼭짓점","벽 추가","개방","기둥"],["Drag","Split","Open","Post"]).map((s,i)=>`<button data-tool="${i}">${s}</button>`).join("")}</div>
    <div class="line" style="margin-top:8px"><button id="undoPlan">↶ ${W("이전","Undo")}</button><button id="cutPlan">− ${W("삭제","Delete")}</button><button class="active" id="applyPlan">${W("3D 적용","Apply 3D")}</button></div>
    <p>${W("점선은 열린 벽입니다. 40 cm 기둥을 끌어 옮기세요. 방 밖의 스피커와 좌석은 안으로 이동합니다.","Dashed walls are open. Drag 40 cm posts. Sources and seats outside the new floor are moved inside.")}</p>
    <button id="finishRoom">${W("벽 재질과 가구 편집","Edit walls & furniture")}</button>`;
  const canvas=$("floorPad"),ctx2=canvas.getContext("2d"),history=[];
  let plan=structuredClone(design.plan),size=data.cfg.size.slice(),mode=0,drag=null,selection=null;
  const remember=()=>{history.push(structuredClone({plan,size}));if(history.length>40)history.shift()};
  const tools=Array.from($("toolsPlan").children);
  const labels=W(["앞뒤 길이","좌우 폭","높이"],["Front–back","Left–right","Height"]);
  const fields=["widthM","depthM","heightM"].map((id,i)=>{
    const label=document.createElement("label");
    label.innerHTML=`${labels[i]} · m<input id="dimension${i}" type="number" inputmode="decimal" step="${$(id).step}" min="${$(id).min}" max="${$(id).max}" value="${size[i]}">`;
    $("planSize").append(label);
    const f=label.lastChild;
    f.onchange=()=>{remember();size[i]=clamp(Math.round(+f.value/+f.step)*+f.step,+f.min,+f.max);size[i]=+fixed(size[i]);f.value=size[i];draw()};
    return f;
  });
  let photo=null,corners=[],detecting=false;
  $("traceSlot").innerHTML=`<button id="loadMap">＋ ${W("평면도 사진으로 그리기","Trace a floor plan")}</button>
    <input id="mapFile" hidden type="file" accept="image/png,image/jpeg,image/webp">
    <div id="traceControls" hidden>
    <p>${W("위에서 본 평면도의 모서리를 순서대로 누르세요. 첫 벽의 실제 길이를 입력하세요. 사진은 이 기기에서만 처리됩니다.","Tap corners in sequence on a top-down plan. Enter the first wall length. Photos stay on this device.")}</p>
    <button id="detectPlan" aria-pressed="false">✧ ${W("윤곽 자동 찾기","Detect outline")}</button>
    <label>① → ②　m <input id="scaleM" style="width:6em;font-size:16px" type="number" inputmode="decimal" min=".1" step=".01" placeholder="4.00"></label>
    <div class="line"><button id="undoTrace">↶</button><button id="cancelTrace">${W("취소","Cancel")}</button><button class="active" id="useTrace">${W("윤곽 완성","Finish")}</button></div></div>
    <output id="traceError" role="status"></output>`;
  $("loadMap").insertAdjacentHTML("beforebegin",`<button id="browsePlans" aria-expanded="false">▦ ${W("방 템플릿 10","10 templates")}</button>`);
  $("traceSlot").insertAdjacentHTML("afterend",`<section id="gallery" hidden>
    <p>${W("모양과 치수를 골라 수정하세요. 가구와 재질은 유지됩니다.","Pick a shape and size to edit. Furniture and finishes stay in place.")}</p>
    <div id="templates"></div></section>`);
  function gallery(show){
    $("gallery").hidden=!show;
    $("browsePlans").setAttribute("aria-expanded",String(show));
    for(const el of [$("footChoices"),$("planSize"),canvas,$("toolsPlan"),$("undoPlan").parentNode,$("finishRoom"),$("finishRoom").previousElementSibling,$("planHint"),$("planInfo")])el.style.display=show?"none":"";
    $("lab").scrollTop=0;
  }
  $("browsePlans").onclick=()=>gallery($("gallery").hidden);
  templateGrid((next,dims)=>{
    remember();plan=next;size=dims;selection=null;mode=0;
    fields.forEach((el,i)=>el.value=size[i]);gallery(false);draw();
  });
  $("loadMap").onclick=()=>$("mapFile").click();
  function traceMode(img){
    gallery(false);$("browsePlans").style.display=img?"none":"";
    detecting=false;$("detectPlan").classList.remove("active");$("detectPlan").setAttribute("aria-pressed","false");
    photo=img;canvas.style.width=img?"100%":"";corners=[];$("traceError").textContent="";
    $("traceControls").hidden=!img;
    for(const el of [$("loadMap"),$("footChoices"),$("planSize"),$("toolsPlan"),$("undoPlan").parentNode,$("finishRoom"),$("finishRoom").previousElementSibling,$("planHint")]){
      el.style.display=img?"none":"";
    }
    draw();
  }
  $("mapFile").onchange=async e=>{
    const f=e.target.files[0];if(!f)return;
    e.target.value="";
    const img=new Image(),url=URL.createObjectURL(f);
    try{
      img.src=url;await img.decode();
      if(canvas.isConnected)traceMode(img);
    }catch{$("traceError").textContent=W("PNG 또는 JPEG 파일을 선택하세요.","Choose PNG or JPEG.")}
    finally{URL.revokeObjectURL(url)}
  };
  $("detectPlan").onclick=()=>{
    detecting=!detecting;
    $("detectPlan").classList.toggle("active",detecting);
    $("detectPlan").setAttribute("aria-pressed",String(detecting));
    $("traceError").textContent=detecting?W("닫힌 벽 안쪽의 밝은 바닥을 누르세요.","Tap a bright floor within closed walls."):"";
  };
  $("undoTrace").onclick=()=>{corners.pop();draw()};
  $("cancelTrace").onclick=()=>traceMode(null);
  $("useTrace").onclick=()=>{
    const [a,b]=corners,scale=Number($("scaleM").value)/Math.hypot(a[0]-b[0],a[1]-b[1]);
    const min=[0,1].map(j=>Math.min(...corners.map(q=>q[j])));
    const span=min.map((v,j)=>Math.max(...corners.map(q=>q[j]))-v);
    const dims=span.map((n,j)=>+fixed(Math.round(n*scale/fields[j].step)*fields[j].step));
    const next=emptyPlan();
    next.points=corners.map(q=>q.map((v,j)=>(v-min[j])/span[j]));
    if(planArea(next.points)<0)next.points.reverse();
    if(dims.some((n,j)=>!Number.isFinite(n)||n<+fields[j].min||n>+fields[j].max)){
      $("traceError").textContent=W("첫 벽 길이를 확인하세요. 허용 범위 ","Check scale. Allowed ")+fields.slice(0,2).map(f=>f.min+"–"+f.max).join(" × ")+" m";return;
    }
    const nextSize=[...dims,size[2]];
    if(!validPlan(planGeometry(next,nextSize))){
      $("traceError").textContent=W("겹치는 벽과 짧은 구간을 확인하세요.","Check crossings and short edges.");return;
    }
    remember();size=nextSize;plan=next;selection=null;mode=0;
    fields.forEach((f,i)=>f.value=size[i]);traceMode(null);
  };
  function drawPhoto(c){
    const k=Math.min(800/photo.width,620/photo.height),w=k*photo.width,h=k*photo.height;
    c.drawImage(photo,(800-w)/2,(620-h)/2,w,h);
    c.fillStyle="#0c192b44";c.fillRect(0,0,800,620);
    c.beginPath();corners.forEach(q=>c.lineTo(...q));
    if(corners.length>=3)c.closePath();
    c.strokeStyle="#28ecc4";c.lineWidth=6;c.stroke();
    c.textAlign="center";c.font="bold 26px sans-serif";
    corners.forEach(([x,y],i)=>{
      c.fillStyle=i<2?"#ffc066":"#46f3d1";c.beginPath();c.arc(x,y,21,0,7);c.fill();
      c.fillStyle="#102034";c.fillText(i+1,x,y+9);
    });
    $("planInfo").textContent=corners.length+" / 16 · "+W("꼭짓점 3개 이상","At least 3 corners");
    $("useTrace").disabled=corners.length<3;
  }
  function coords(){
    const s=Math.min(590/size[0],490/size[1]);
    return {s,x:(800-s*size[0])/2,y:(620-s*size[1])/2};
  }
  function draw(){
    const {x,y,s}=coords(),g=planGeometry(plan,size),c=ctx2;
    const point=q=>[x+q[0]*s,y+q[1]*s];
    c.fillStyle="#0c192b";c.fillRect(0,0,800,620);
    if(photo)return drawPhoto(c);
    for(let i=0;i<=size[0];i+=.5)for(let j=0;j<=size[1];j+=.5){
      c.fillStyle="#42617b";c.fillRect(x+i*s,y+j*s,3,3);
    }
    c.beginPath();g.points.forEach((q,i)=>i?c.lineTo(...point(q)):c.moveTo(...point(q)));
    c.closePath();c.fillStyle="#49d0af2e";c.fill();
    c.textAlign="center";c.font="bold 30px system-ui";
    for(const e of g.edges){
      const a=point(e.a),b=point(e.b);
      c.strokeStyle=e.open?"#ffb975":"#71e4c8";c.lineWidth=5;c.setLineDash(e.open?[12,10]:[]);
      c.beginPath();c.moveTo(...a);c.lineTo(...b);c.stroke();c.setLineDash([]);
      if(!e.post&&e.len*s>110){
        c.fillStyle="#e3eef8";c.fillText(fixed(e.len,1)+" m",(a[0]+b[0])/2-e.normal[0]*52,(a[1]+b[1])/2-e.normal[1]*31+8);
      }
    }
    // The drawing lies on its side: the speaker wall is on the left.
    c.save();c.translate(x+44,y+size[1]*s/2);c.rotate(-Math.PI/2);
    c.font="600 34px system-ui";c.fillStyle="#b3c6c6";c.fillText(W("앞쪽 · 스피커","Front · speakers","前 · スピーカー"),0,0);c.restore();
    g.points.forEach((q,i)=>{
      c.fillStyle=selection?.list==="points"&&selection.i===i?"#ffb96b":"#80f4d6";
      c.beginPath();c.arc(...point(q),15,0,7);c.fill();
      c.fillStyle="#0b3546";c.beginPath();c.arc(...point(q),6,0,7);c.fill();
    });
    g.posts.forEach((post,i)=>{
      c.fillStyle=selection?.list==="posts"&&selection.i===i?"#ffe5b7":"#fa9968";
      c.fillRect(...point(post[0]),.4*s,.4*s);
    });
    const valid=validPlan(g);
    $("applyPlan").disabled=!valid;
    $("finishRoom").disabled=!valid;
    $("undoPlan").disabled=!history.length;
    $("cutPlan").disabled=!selection||(selection.list==="points"&&plan.points.length<=3);
    $("planInfo").textContent=valid?fixed(g.area,1)+" m²　·　"+fixed(g.area*size[2],1)+" m³　·　"+plan.open.length+W("면 개방"," open"):W("벽의 교차, 간격 또는 기둥 위치를 확인하세요.","Check wall intersections, spacing and posts.");
    tools.forEach((t,i)=>t.classList.toggle("active",mode===i));
    $("planHint").textContent=W(["점을 끌어 벽을 바꾸세요. 점을 선택하면 삭제할 수 있어요.","벽을 눌러 점을 추가한 뒤 끌어 옮기세요.","벽을 눌러 열거나 닫으세요.","바닥을 눌러 기둥을 추가하세요."],["Drag a corner or select it to delete.","Tap a wall to add a corner, then drag.","Tap a wall to open or close it.","Tap the floor to add a post."])[mode];
  }
  function presetShape(i){
    remember();plan=emptyPlan();selection=null;mode=0;
    if(i===1)plan.points=[[0,0],[1,0],[1,.54],[.62,.54],[.62,1],[0,1]];
    if(i===2)plan.open=[1];
    if(i===3)plan.points=[[0,0],[.75,0],[1,.34],[1,1],[0,1]];
    draw();
  }
  $("footChoices").onclick=e=>{if(e.target.dataset.shape!=null)presetShape(+e.target.dataset.shape)};
  tools.forEach((el,i)=>el.onclick=()=>{mode=i;draw()});
  function pos(e){
    const r=canvas.getBoundingClientRect(),{x,y,s}=coords();
    return [((e.clientX-r.left)*800/r.width-x)/s,((e.clientY-r.top)*620/r.height-y)/s];
  }
  const snap=p=>p.map((n,i)=>clamp(Math.round(n*20)/20/size[i],0,1));
  canvas.onpointerdown=e=>{
    if(drag)return;
    if(photo){
      if(detecting){
        const r=canvas.getBoundingClientRect();
        const found=detectFloor(photo,[(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*620/r.height]);
        $("detectPlan").click();
        if(found)corners=found;
        $("traceError").textContent=found?
          W("윤곽을 확인하고 ① → ② 길이를 입력하세요.","Check the outline and enter the length from ① to ②."):
          W("경계를 찾지 못했어요. 모서리를 직접 누르거나 다른 도면을 선택하세요.","No closed outline. Tap corners manually or choose another drawing.");
        draw();return;
      }
      if(corners.length<16){
        const r=canvas.getBoundingClientRect();
        corners.push([(e.clientX-r.left)*800/r.width,(e.clientY-r.top)*620/r.height]);
        draw();
      }
      return;
    }
    const p=pos(e),g=planGeometry(plan,size),{s}=coords();
    const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])*s<48;
    const edge=g.edges.findIndex(t=>!t.post&&segmentDistance(p,t.a,t.b)*s<38);
    if(mode===2&&edge>=0){
      remember();plan.open=plan.open.includes(edge)?plan.open.filter(j=>j!==edge):[...plan.open,edge];
    }else if(mode===1&&edge>=0&&plan.points.length<16){
      remember();plan.points.splice(edge+1,0,snap(p));plan.open=plan.open.flatMap(j=>j===edge?[j,j+1]:[j>edge?j+1:j]);
      mode=0;selection={list:"points",i:edge+1};
    }else if(mode===3&&plan.posts.length<4){
      remember();plan.posts.push(snap(p));selection={list:"posts",i:plan.posts.length-1};mode=0;
    }else if(mode===0){
      const post=plan.posts.findIndex(q=>near(p,q.map((t,i)=>t*size[i])));
      const i=post>=0?post:g.points.findIndex(q=>near(p,q));
      if(i<0)return;
      remember();selection={list:post>=0?"posts":"points",i};drag=e.pointerId;canvas.setPointerCapture(drag);
    }
    draw();
  };
  canvas.onpointermove=e=>{
    if(e.pointerId===drag){plan[selection.list][selection.i]=snap(pos(e));draw()}
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=()=>{drag=null};
  // A finger beside the corners and posts scrolls past the plan.
  canvas.addEventListener("touchstart",e=>{if((drag!==null||mode||photo)&&e.cancelable)e.preventDefault()},{passive:false});
  $("undoPlan").onclick=()=>{
    if(!history.length)return;
    ({plan,size}=history.pop());fields.forEach((el,i)=>el.value=size[i]);selection=null;draw();
  };
  $("cutPlan").onclick=()=>{
    remember();plan[selection.list].splice(selection.i,1);
    if(selection.list==="points")plan.open=[];
    selection=null;draw();
  };
  function apply(){
    if(!validPlan(planGeometry(plan,size)))return;
    design.plan=structuredClone(plan);
    ["widthM","depthM","heightM"].forEach((id,i)=>$(id).value=size[i]);
    design.pov=false;design.compare=null;keepInside();
    edit();$("lab").close();$("iso").click();refreshStage();
    if(playing)audio();
  }
  $("applyPlan").onclick=apply;
  $("finishRoom").onclick=()=>{apply();$("panelToggle").click()};
  draw();labFrame();
}
document.head.insertAdjacentHTML("beforeend",`<style>
#lab #traceSlot{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}
#lab :is(#browsePlans,#loadMap){flex:1}
#lab #loadMap{border-style:dashed}
#lab #traceError{font-size:14px;color:var(--bad)}
#lab #traceError:empty{display:none}
#lab #templates{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
#lab #templates button{display:grid;grid-template-columns:30% 70%;gap:2px 0;align-items:center;padding:9px 3px}
#lab #templates svg{width:100%;height:50px;grid-row:span 2;color:var(--mint)}
#lab #templates strong{font-size:14px}
#lab #templates small{font-size:14px;font-weight:400;letter-spacing:-.03em;white-space:nowrap}
#lab #traceControls .line{margin:8px 0}
#lab #planSize{margin:4px 0}
#planSize input{display:block;width:100%;min-height:44px;background:var(--panel);color:inherit;border:1px solid var(--edge);border-radius:8px;padding:8px;font-size:16px}
#lab :is(#footChoices,#toolsPlan) button{padding:6px 4px}
@media(max-width:600px){#lab #floorPad{width:min(100%,38dvh);margin:auto;height:auto}}
#lab #applyPlan{flex:1.55}
#lab #toolsPlan{margin:3px 0}
#planInfo{font-size:14px}
#lab #planHint{margin:4px 0}
</style>`);

// Only interior hits are specular. A ray grazing a corner is conservatively dropped.
function clearLeg(a,b,g){
  return !g.edges.some(({a:c,b:d})=>{
    const s=orient(c,d,a),t=orient(c,d,b);
    return s*t<0&&Math.min(Math.abs(s),Math.abs(t))>1e-8&&orient(a,b,c)*orient(a,b,d)<=1e-9;
  });
}
function polygonPaths({pair,p},toe,pattern,alpha=treatedAlpha()){
  const g=planGeometry(),out=[];
  pair.forEach((s,i)=>{
    const angle=(i?1:-1)*toe*Math.PI/180;
    const clear=clearLeg(s,p,g);
    function add(wall,image,bounce,valid){
      const delta=image.map((v,k)=>v-p[k]),d=Math.hypot(...delta);
      const dir=bounce.map((v,k)=>v-s[k]);
      const aim=(dir[0]*Math.cos(angle)+dir[1]*Math.sin(angle))/Math.max(.001,Math.hypot(...dir));
      const amp=valid?(1-pattern+pattern*aim)*Math.sqrt(1-(alpha[wall]||0))/Math.max(.35,d):0;
      out.push({wall,i,bounce,d,amp,delta,blocked:!valid});
    }
    add(-1,s,p,clear);
    for(const {a,b,len,normal:n,open,wall} of g.edges){
      const h=orient(a,b,s)/len,k=orient(a,b,p)/len;
      const image=[s[0]-2*h*n[0],s[1]-2*h*n[1],s[2]];
      const hit=p.map((v,j)=>v+(image[j]-v)*k/Math.max(1e-6,h+k));
      const valid=!open&&h>0&&k>0&&segmentDistance(hit,a,b)<1e-7&&
        [a,b].every(q=>Math.hypot(q[0]-hit[0],q[1]-hit[1])>.0001)&&clearLeg(p,hit,g)&&clearLeg(s,hit,g);
      add(wall,image,valid?hit:p,valid);
    }
    for(const wall of [4,5]){
      const z=wall===4?0:data.cfg.size[2],image=[s[0],s[1],2*z-s[2]];
      add(wall,image,p.map((v,j)=>v+(image[j]-v)*(z-p[2])/(image[2]-p[2])),clear);
    }
  });
  return out;
}

function customRT(a){
  if(!isCustom())return null;
  const {edges,area}=planGeometry(),z=data.cfg.size[2];
  const loss=edges.reduce((sum,e)=>sum+e.len*z*(e.open?1:a[e.wall]),area*(a[4]+a[5]));
  return .161*area*z/loss;
}
