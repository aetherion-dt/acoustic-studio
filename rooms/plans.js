"use strict";
const Plans=(()=>{
  const get=id=>document.getElementById(id);
  const dialog=document.createElement("dialog");
  document.body.append(dialog);
  const bg=document.createElement("canvas");
  let canvas,items=[],meters=0,first=null,ref=null,tool="",apply,ready=false,epoch=0;
  const l=Words.pick;
  function error(msg){get("message").textContent=msg}
  function open(callback){
    apply=callback;epoch++;
    dialog.innerHTML=`<div class="head"><h2>${l("도면에서 방 만들기","Build from plan")}</h2><button id="dismiss" aria-label="${l("닫기","Close")}">✕</button></div>
      <p>${l("PNG · JPG · SVG · DXF(선) · IFC(직사각 공간) · PDF(지원 브라우저 첫 쪽). 도면은 이 창의 메모리에서만 처리합니다.","PNG · JPEG · SVG · DXF lines · IFC rectangular spaces · PDF page 1 on supported browsers. Plans stay in this window.")}</p>
      <input type="file" id="file" accept=".png,.jpg,.jpeg,.svg,.dxf,.pdf,.ifc">
      <div class="dialogLine"><button id="demo">${l("합성 예제","Synthetic plan")}</button><button id="factory">${l("기본 공간 복원","Default rooms")}</button></div>
      <div id="trace"><div class="dialogLine"><button data-tool="scale">① ${l("축척","Scale")}</button><input type="number" aria-label="${l("실제 길이","Length in metres","実際の長さ")}" min=".1" max="500" step=".1" id="metres" value="5"> m
        <button data-tool="auto">② ${l("방 안 터치","Detect inside")}</button><button data-tool="manual">${l("두 모서리","Two corners")}</button>
        <button id="undo">${l("취소","Undo")}</button></div>
      <p id="help"></p><div class="dialogLine"><button id="smaller">−</button><button id="larger">＋</button><span id="ratio">100%</span></div>
      <div id="paper"><canvas id="blueprint"></canvas></div></div>
      <p id="message" role="status"></p><div id="editRows"></div>
      <p>${l("가로·세로 2~50 m, 높이 2.2~8 m, 최대 12실. 마주 보는 경계 간격이 35 cm 이하면 인접실로 봅니다. 적용 시 고정 기준과 비교 기록이 지워집니다.","Width/depth 2–50 m, height 2.2–8 m, up to 12 rooms. Facing edges within 35 cm count as adjoining. Applying clears the baseline and comparisons.")}</p>
      <button id="apply">③ ${l("3D 반영","Build 3D")}</button>`;
    canvas=get("blueprint");get("dismiss").onclick=()=>dialog.close();
    get("factory").onclick=()=>{ready=false;items=[];Scene.underlay=null;apply();dialog.close()};
    get("demo").onclick=()=>{epoch++;bg.width=1000;bg.height=560;const c=bg.getContext("2d");
      c.fillStyle="white";c.fillRect(0,0,1000,560);c.lineWidth=8;
      for(const a of [[30,30,400,250],[430,30,250,250],[680,30,290,250],[30,280,400,240],[430,280,540,240]])c.strokeRect(...a);
      start();
    };
    get("file").onchange=load;
    get("trace").hidden=!ready;
    if(!ready)items=Acoustics.rooms.map(q=>({...q}));
    else{canvas.width=bg.width;canvas.height=bg.height}
    dialog.querySelectorAll("[data-tool]").forEach(b=>b.onclick=()=>choose(b.dataset.tool));
    let magnification=1;
    function resize(z){
      magnification=Math.max(1,Math.min(5,z));
      canvas.style.width=magnification*100+"%";canvas.style.maxHeight=43*magnification+"vh";
      get("ratio").textContent=magnification*100+"%";
    }
    get("smaller").onclick=()=>resize(magnification-1);
    get("larger").onclick=()=>resize(magnification+1);
    get("undo").onclick=()=>{if(first)first=null;else items.pop();rows();draw()};
    get("metres").onchange=()=>{if(ref)calibrate(ref[0],ref[1])};
    canvas.onclick=click;
    get("apply").onclick=()=>{
      try{
        if(!items.length)throw Error("rooms");
        apply(items.map(q=>({...q})));
        Scene.underlay=null;
        if(ready&&meters){
          const image=document.createElement("canvas");
          image.width=bg.width;image.height=bg.height;
          image.getContext("2d").drawImage(bg,0,0);
          Scene.underlay={image,meters};
          Scene.reset("top");
        }
        dialog.close();
      }catch(e){error(l("치수·이름·겹침을 확인하세요 · ","Check dimensions, names and overlaps · ")+e.message)}
    };
    choose(meters?"auto":"scale");rows();dialog.showModal();
  }
  function start(){
    ready=true;get("trace").hidden=false;canvas.width=bg.width;canvas.height=bg.height;
    items=[];meters=0;ref=null;choose("scale");rows();draw();
  }
  function choose(mode){
    first=null;tool=meters?mode:"scale";error("");
    get("help").textContent=tool==="scale"?l("실제 길이를 입력하고 도면에서 해당 선의 양 끝을 누르세요. 예제는 왼쪽 위 방의 세로가 5 m입니다.","Enter a length and tap its endpoints. Sample top left room is 5 m deep."):
      tool==="manual"?l("직사각형 방의 대각선 모서리를 차례로 누르세요.","Tap opposite corners of a rectangle."):
      l("폐쇄된 직사각형 방 안의 빈 곳을 누르세요. 벽이 끊기면 두 모서리로 지정하세요.","Tap a blank area in an enclosed rectangle. Use two corners for broken outlines.");
    dialog.querySelectorAll("[data-tool]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.tool===tool));
    draw();
  }
  function dxf(text){
    const a=text.trim().split(/\r?\n/).map(x=>x.trim()),lines=[];
    for(let i=0;i<a.length;i+=2)if(a[i]==="0"&&a[i+1]==="LINE"){
      const p={};let j=i+2;
      for(;j<a.length&&a[j]!=="0";j+=2)p[a[j]]=+a[j+1];
      const v=[p[10],-p[20],p[11],-p[21]];
      if(v.every(Number.isFinite))lines.push(v);
      i=j-2;
    }
    for(let i=0;i<a.length;i+=2)if(a[i]==="0"&&a[i+1]==="LWPOLYLINE"){
      const points=[];let close=false,j=i+2;
      for(;j<a.length&&a[j]!=="0";j+=2){
        if(a[j]==="10")points.push([+a[j+1]]);
        if(a[j]==="20"&&points.length)points.at(-1).push(-a[j+1]);
        if(a[j]==="70")close=!!(+a[j+1]&1);
        if(a[j]==="42"&&+a[j+1])throw Error();
      }
      if(points.some(p=>p.length!==2||!p.every(Number.isFinite)))throw Error();
      if(close&&points.length)points.push(points[0]);
      for(let t=1;t<points.length;t++)lines.push([...points[t-1],...points[t]]);
      i=j-2;
    }
    if(!lines.length||lines.length>20000)throw Error();
    const xs=lines.flatMap(v=>[v[0],v[2]]),ys=lines.flatMap(v=>[v[1],v[3]]);
    const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    if(!(w>0&&h>0))throw Error();
    const k=1500/Math.max(w,h);
    bg.width=Math.ceil(w*k)+30;bg.height=Math.ceil(h*k)+30;
    const c=bg.getContext("2d");c.fillStyle="white";c.fillRect(0,0,bg.width,bg.height);
    c.lineWidth=3;c.beginPath();
    for(const [a,b,d,e] of lines){c.moveTo(15+(a-x)*k,15+(b-y)*k);c.lineTo(15+(d-x)*k,15+(e-y)*k)}
    c.stroke();
  }
  async function load(){
    const file=get("file").files[0],id=++epoch;
    if(!file)return;
    try{
      if(file.size>16000000)throw Error();
      if(/\.ifc$/i.test(file.name)){
        const text=await file.text();if(id!==epoch)return;
        const boxes=spaceBoxes(text);
        ready=false;get("trace").hidden=true;items=boxes;rows();
        error(l("IFC 공간 치수와 정원을 검토하세요.","Review IFC space dimensions and seat counts."));
        return;
      }
      if(/\.dxf$/i.test(file.name)){
        const text=await file.text();if(id!==epoch)return;dxf(text);
      }else{
        if(!/\.(jpe?g|png|svg|pdf)$/i.test(file.name))throw Error();
        const image=new Image(),url=URL.createObjectURL(file);
        try{
          image.src=url;await image.decode();if(id!==epoch)return;
          const k=Math.min(/\.(pdf|svg)$/i.test(file.name)?3:1,1800/Math.max(image.naturalWidth,image.naturalHeight));
          if(!k||Math.min(image.naturalWidth,image.naturalHeight)*k<40)throw Error();
          bg.width=Math.round(image.naturalWidth*k);bg.height=Math.round(image.naturalHeight*k);
          const c=bg.getContext("2d");c.fillStyle="white";c.fillRect(0,0,bg.width,bg.height);c.drawImage(image,0,0,bg.width,bg.height);
        }finally{URL.revokeObjectURL(url)}
      }
      start();
    }catch{if(/\.ifc$/i.test(file.name))error(l("단일 층 직사각형 IfcSpace만 지원합니다.","Only single-floor rectangular IfcSpace solids are supported."));else if(/\.pdf$/i.test(file.name))error(l("이 브라우저에서 PDF를 읽지 못했습니다. Safari에서 열거나 PNG로 내보내세요.","This browser could not read the PDF. Try Safari or export a PNG."));else error(l("가져오기 실패 · 16 MB 이하 이미지 또는 LINE 도면을 확인하세요.","Import failed. Use an image up to 16 MB or a DXF with LINE entities."))}
  }
  function calibrate(a,b){
    const dist=Math.hypot(a[0]-b[0],a[1]-b[1]),len=+get("metres").value;
    if(dist<10||!(len>=.1&&len<=500)){error(l("기준선을 더 길게 지정하고 길이를 확인하세요.","Check length and use a longer reference."));return}
    const k=len/dist;
    if(meters)for(const r of items)for(const key of ["x","y","width","depth"])r[key]*=k/meters;
    meters=k;ref=[a,b];choose("auto");rows();draw();
  }
  function detect(x,y){
    const w=bg.width,h=bg.height,c=bg.getContext("2d"),img=c.getImageData(0,0,w,h).data;
    const todo=new Int32Array(w*h),seen=new Uint8Array(w*h);
    let count=0,head=0,left=x,right=x,top=y,bottom=y;
    function push(i){
      if(!seen[i]&&img[4*i]+img[4*i+1]+img[4*i+2]>555){
        seen[i]=1;todo[count++]=i;
      }
    }
    push(x+y*w);
    while(head<count){
      const i=todo[head++],a=i%w,b=Math.floor(i/w);
      if(!a||!b||a===w-1||b===h-1)return;
      left=Math.min(left,a);right=Math.max(right,a);top=Math.min(top,b);bottom=Math.max(bottom,b);
      push(i-1);push(i+1);push(i+w);push(i-w);
    }
    if(count<100||count<.82*(right-left+1)*(bottom-top+1))return;
    return [[left,top],[right+1,bottom+1]];
  }
  function click(e){
    const r=canvas.getBoundingClientRect(),k=Math.min(r.width/bg.width,r.height/bg.height);
    const p=[Math.floor((e.clientX-r.left-r.width/2)/k+bg.width/2),Math.floor((e.clientY-r.top-r.height/2)/k+bg.height/2)];
    if(p[0]<0||p[1]<0||p[0]>=bg.width||p[1]>=bg.height)return;
    error("");
    let a=first,b=p;
    if(tool==="auto"){
      const area=detect(...p);
      if(!area){error(l("윤곽을 찾지 못했습니다. 두 모서리를 사용하세요.","No closed outline. Use two corners."));return}
      [a,b]=area;
    }else if(!first){first=p;draw();return}
    first=null;
    if(tool==="scale"){calibrate(a,b);return}
    const width=Math.abs(a[0]-b[0])*meters,depth=Math.abs(a[1]-b[1])*meters;
    if(items.length>=12||Math.min(width,depth)<2||Math.max(width,depth)>50){
      error(l("방 크기 또는 개수 범위를 확인하세요.","Check the size and room limit."));draw();return
    }
    let index=1;while(items.some(r=>r.name==="Room "+index))index++;
    items.push({x:Math.min(a[0],b[0])*meters,y:Math.min(a[1],b[1])*meters,width,depth,height:2.8,
      name:"Room "+index,seats:Math.min(10,Math.max(2,Math.floor(width*depth/3)))});
    rows();draw();
  }
  function rows(){
    const root=get("editRows");root.replaceChildren();
    items.forEach((r,i)=>{
      const div=document.createElement("div");div.className="roomLine";div.append(String.fromCharCode(65+i));
      const names=l(["이름","X","Y","가로","세로","높이","정원"],["Room","X","Y","W","D","H","Seats"],["部屋名","X","Y","幅","奥行","高さ","定員"]);
      ["name","x","y","width","depth","height","seats"].forEach((key,j)=>{
        const label=document.createElement("label"),field=document.createElement("input");
        label.textContent=names[j];field.dataset.key=key;field.type=j?"number":"text";field.step=".01";
        field.value=j?+r[key].toFixed(2):r[key];
        field.onchange=()=>{r[key]=j?Number(field.value):field.value;if(key==="depth"||key==="width")delete r.distance;draw()};
        label.append(field);div.append(label);
      });
      const remove=document.createElement("button");remove.textContent="×";remove.onclick=()=>{items.splice(i,1);rows();draw()};div.append(remove);root.append(div);
    });
  }
  function draw(){
    if(!ready)return;
    const c=canvas.getContext("2d"),u=Math.max(2,canvas.width/260);
    c.drawImage(bg,0,0);c.lineWidth=u;c.font="bold "+u*7+"px system-ui";
    if(ref){
      c.beginPath();c.moveTo(...ref[0]);c.lineTo(...ref[1]);c.strokeStyle="#ed7832";c.stroke();
    }
    if(first){c.fillStyle="#f26e18";c.beginPath();c.arc(...first,u*3,0,7);c.fill()}
    items.forEach((r,i)=>{
      const dims=[r.x,r.y,r.width,r.depth].map(x=>x/meters);
      c.fillStyle="#00a28d45";c.strokeStyle="#026e65";c.fillRect(...dims);c.strokeRect(...dims);
      c.fillStyle="#094752";c.fillText(String.fromCharCode(65+i),dims[0]+u*2,dims[1]+u*8);
    });
  }
  return {open};
})();
