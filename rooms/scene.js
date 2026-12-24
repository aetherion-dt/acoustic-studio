"use strict";
// World coordinates in metres. Screen Y points down, Z is elevation.
const Scene=(()=>{
 const el=id=>document.getElementById(id),canvas=el("space"),g=canvas.getContext("2d");
 const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
 const camera={};
 let rooms=[],sel=0,state,code,W,H,project,depth,scale,frame=0,labels=[],faces=[],hit=[],origin;
 const api={reset,camera,update,recenter,draw:queue};
 const diag=(r)=>[r.x+r.width/2,r.y+r.depth/2,0];
 const rect=(x,y,w,d,z=0)=>[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
 function reset(mode="orbit"){
   Object.assign(camera,{yaw:mode==="orbit"?.28:0,tilt:mode==="top"?Math.PI/2:mode==="eye"?.15:.79,zoom:1,x:0,y:0,mode});
   queue();
 }
 function recenter(){camera.x=camera.y=0;if(camera.mode==="focus")camera.zoom=1}
 function queue(){if(!frame)frame=requestAnimationFrame(paint)}
 function update(values,i,s){
   let x=0;
   rooms=values.map(r=>{const q={x,y:0,depth:4.5,height:2.8,...r};x+=q.width;return q});
   sel=i;state=s;
   if(code!==Words.code||!el("views").children.length){
     code=Words.code;
     const names=Words.pick(["3D","평면","선택 방","좌석"],["3D","Plan","Focus","Seat"],["3D","平面","選んだ部屋","席から"]);
     el("views").innerHTML=["orbit","top","focus","eye"].map((name,j)=>'<button data-view="'+name+'">'+names[j]+'</button>').join("");
   }
   queue();
 }
 function axes(){
   const c=camera,t=c.tilt,a=Math.cos(c.yaw),b=Math.sin(c.yaw),ct=Math.cos(t),st=Math.sin(t);
   const eye=c.mode==="eye",focus=eye||c.mode==="focus",r=rooms[sel];
   const shown=focus?[r]:rooms;
   const x=Math.min(...shown.map(r=>r.x)),y=Math.min(...shown.map(r=>r.y));
   const w=Math.max(...shown.map(r=>r.x+r.width))-x,d=Math.max(...shown.map(r=>r.y+r.depth))-y;
   origin=[x+w/2,y+d/2,eye?1.2:.67];
   if(eye){origin[1]+=r.depth*.32;origin[0]-=r.width*.17}
   // Keep a fixed scale while orbiting. The plan uses its true bounds.
   const top=c.mode==="top",bearing=c.mode==="orbit"?.28:0;
   const ca=Math.cos(bearing),sa=Math.sin(bearing);
   const width=top?w:Math.hypot(w,d);
   const height=top?d:(ca*d+sa*w)*Math.sin(.79)+2.5*Math.cos(.79);
   scale=Math.min((W-24)/(width+.4),(H-85)/(height+.5))*c.zoom;
   const coord=([x,y,z=0])=>{
     x-=origin[0];y-=origin[1];z-=origin[2];
     const v=x*b+y*a;
     return [x*a-y*b,v*st-z*ct,v*ct+z*st];
   };
   depth=p=>coord(p)[2];
   project=p=>{
     const [x,y,z]=coord(p),k=eye?W*.59*c.zoom/Math.max(.045,-z):scale;
     return [W/2+c.x+x*k,H/2+c.y+y*k];
   };
 }
 function clip(ps){
   if(camera.mode!=="eye")return ps;
   const out=[];
   ps.forEach((p,i)=>{
     const q=ps[(i+1)%ps.length],v=depth(p)+.045,w=depth(q)+.045;
     if(v<0)out.push(p);
     if((v<0)!==(w<0))out.push(p.map((x,j)=>x+(q[j]-x)*v/(v-w)));
   });
   return out;
 }
 function path(ps){
   const p=clip(ps);
   if(p.length<3)return false;
   g.beginPath();p.forEach((v,i)=>i?g.lineTo(...project(v)):g.moveTo(...project(v)));g.closePath();return true;
 }
 function poly(ps,fill,line,width=1){
   if(!path(ps))return;
   if(fill){g.fillStyle=fill;g.fill()}
   if(line){g.strokeStyle=line;g.lineWidth=width;g.stroke()}
 }
 function face(ps,fill,line,offset=0){
   faces.push({ps,fill,line,z:ps.reduce((a,p)=>a+depth(p),0)/ps.length+offset});
 }
 function box(x,y,z,w,d,h,colors){
   const low=rect(x,y,w,d,z),high=rect(x,y,w,d,z+h);
   const [top,front,side]=colors;
   const signX=camera.mode==="eye"?origin[0]>x+w:Math.sin(camera.yaw)>0;
   const signY=camera.mode==="eye"?origin[1]>y+d:Math.cos(camera.yaw)>0;
   for(const j of [signX?1:3,signY?2:0]){
     const k=(j+1)%4;
     face([low[j],low[k],high[k],high[j]],j%2?side:front,"#08132c22");
   }
   if(camera.mode!=="eye"||origin[2]>z+h)face(high,top,"#ffffff26");
 }
 function shadow(x,y,w,d,alpha=.17){
   for(let j=0;j<4;j++){
     const e=j*.04;poly(rect(x-e+.045,y-e+.065,w+e*2,d+e*2),"rgba(10,20,37,"+alpha/4+")");
   }
 }
 function furniture(r){
   const [cx,cy]=diag(r),w=Math.min(r.width*.69,r.seats*.44),d=Math.min(1.18,r.depth*.35),n=Math.ceil(r.seats/2);
   const wood=["#f2d1a0","#be9269","#a47552"],metal=["#59738b","#2b3c54","#182638"];
   const pad=r.index===sel?["#5ad4c1","#218e86","#196162"]:["#90aec9","#557494","#3c5673"];
   shadow(cx-w/2,cy-d/2,w,d,.3);
   for(const sign of [-1,1])for(let i=0;i<n;i++){
     if(sign===1&&n+i>=r.seats)break;
     const x=cx-w/2+w*(i+.5)/n,y=cy+sign*Math.min(d/2+.41,r.depth*.32),u=Math.min(w/n*.76,.52);
     shadow(x-u/2,y-.19,u,.4);
     box(x-.12,y-.12,0,.24,.24,.38,metal);
     box(x-u/2,y-.21,.38,u,.42,.1,pad);
     box(x-u/2,y+sign*.21-.05,.46,u,.1,.45,pad);
   }
   for(const sign of [-1,1])box(cx+sign*w*.36-.08,cy-d*.36,.02,.16,d*.72,.69,metal);
   box(cx-w/2,cy-d/2,.72,w,d,.085,wood);
   for(let j=0;j<8;j++){
     face(rect(cx-w/2+.01,cy-d/2+(j+.4)*d/8,w-.02,.009,.807),"#b2714344");
   }
   for(const s of [-1,1]){
     const x=cx+s*w*.24;
     box(x-.18,cy-.12,.81,.36,.23,.023,metal);
     box(x-.18,cy+s*.11,.83,.36,.026,.23,["#b7d2d7","#50687b","#364655"]);
   }
   box(cx-.13,cy-.08,.81,.26,.16,.045,metal);
   if(w>2)for(const s of [-1,1]){
     box(cx+s*w*.4-.085,cy-.16,.81,.17,.24,.013,["#fff9ed","#e3e1d3","#c1cad3"]);
     box(cx+s*w*.4-.07,cy-.14,.827,.13,.018,.007,pad);
   }
   const x=r.x+r.width-.45,y=r.y+.48;
   shadow(x-.16,y-.16,.32,.32);
   box(x-.15,y-.15,0,.3,.3,.38,["#e9edf5","#c8c3ae","#a1a495"]);
   for(let j=0;j<13;j++){
     const a=j*2.4,u=.22*Math.sin(a),v=.23*Math.cos(a);
     face([[x,y,.32],[x+u-v*.45,y+v+u*.45,.68],[x+u*1.4,y+v*1.4,1+.2*Math.sin(j)],[x+u+v*.45,y+v-u*.45,.68]],["#438d75","#6fc79a","#397062"][j%3]);
   }
 }
 function walls(r){
   const {x,y,width:w,depth:d}=r,h=camera.mode==="eye"?r.height:Math.min(r.height,1.93);
   const glass=!!r.glass,cut=camera.mode==="top";
   const metalFrame=["#c0d2dc","#476478","#2b485b"];
   const wall=glass?["#bfeeff","#91d6ed65","#70bbea51"]:["#d7e2e9","#9eb0bf","#8198ac"];
   const back=Math.cos(camera.yaw)>=0||camera.mode==="eye",side=Math.sin(camera.yaw)>=0||camera.mode==="eye";
   const line=["#e5f0fa","#90aac4","#6884a4"];
   for(const [xx,show] of [[x,side],[x+w,!side||camera.mode==="eye"]]){
     const hh=show&&!cut?h:.12;
     box(xx-.042,y,0,.084,d,hh,wall);
   }
   box(x,y+d,0,w,.08,(!back||camera.mode==="eye")&&!cut?h:.12,wall);
   const hh=back&&!cut?h:.12;
   box(x,y,0,.18,.09,hh,wall);
   box(x+1.15,y,0,w-1.15,.09,hh,wall);
   const p=Acoustics.properties(state,r.index);
   const door=(r.open??state.door)/100;
   box(x+.18,y,0,.97*(1-door),.105,Math.min(2,hh),p.leaf==="sealed"?["#99b4ca","#30516c","#253e54"]:["#edc28a","#bb8b60","#986947"]);
   if(!cut&&back){
     for(const offset of [.14,1.15])box(x+offset,y+.105,0,.036,.04,hh,metalFrame);
     if(door<.7)box(x+.18+.8*(1-door),y+.14,.86,.04,.045,.18,metalFrame);
     if(glass)for(let j=1.24;j<w;j+=1.03)box(x+j,y+.085,0,.03,.045,hh,metalFrame);
   }
   if(back&&!cut){
     const sw=Math.min(1.68,w-1.4),sx=x+1.25+(w-1.4-sw)*.4;
     box(sx,y+.09,.83,sw,.09,.84,["#547087","#132741","#364e70"]);
     for(let j=0;j<10;j++){
       const b=.09+.36*Math.abs(Math.sin(j*4));
       box(sx+sw*(.12+j*.08),y+.19,1.24-b/2,.025,.018,b,["#76dfd7","#65e2cf","#299e9a"]);
     }
     if(state.panels)for(let i=0;i<Math.min(6,state.panels);i++)box(x+.055,y+.42+i*d*.12,.62,.075,d*.09,.96,line);
   }
 }
 function paint(){
   frame=0;if(!rooms.length)return;
   W=canvas.clientWidth;H=canvas.clientHeight;
   const dpi=Math.min(window.devicePixelRatio||1,2);
   if(canvas.width!==Math.round(W*dpi)||canvas.height!==Math.round(H*dpi)){
     canvas.width=Math.round(W*dpi);canvas.height=Math.round(H*dpi);
   }
   g.setTransform(dpi,0,0,dpi,0,0);g.clearRect(0,0,W,H);g.lineJoin="round";
   axes();faces=[];hit=[];labels=[];
   const eye=camera.mode==="eye",shown=eye||camera.mode==="focus"?[rooms[sel]]:rooms;
   if(!eye){
     g.fillStyle="#bacfe329";
     for(let i=7;i<W;i+=20)for(let j=7;j<H;j+=20)g.fillRect(i,j,1.25,1.25);
   }
   if(api.underlay&&camera.mode==="top"){
     const {image,meters}=api.underlay;
     const [a,b]=project([0,0,0]);
     g.save();g.globalAlpha=.63;
     g.translate(a,b);g.rotate(camera.yaw);
     g.drawImage(image,0,0,image.width*meters*scale,image.height*meters*scale);g.restore();
   }
   for(const r of shown){
     const {x,y,width:w,depth:d}=r,active=r.index===sel;
     const ps=rect(x,y,w,d);
     hit.push({ps:ps.map(project),i:r.index});
     g.shadowColor="#050d1cb0";g.shadowOffsetY=12;g.shadowBlur=22;
     poly(rect(x,y,w,d,-.21),"#344458");
     g.shadowBlur=g.shadowOffsetY=0;
     const p=Acoustics.properties(state,r.index);
     if(api.underlay&&camera.mode==="top")g.globalAlpha=.55;
     poly(ps,p.floor?"#445773":active?"#517f83":"#60788b");
     g.globalAlpha=1;
     for(let j=0;j<d;j+=.4)poly(rect(x,y+j,w,.012),"#ffffff24");
     for(let j=0;j<w;j+=.4)poly(rect(x+j,y,.012,d),"#ffffff17");
     if(api.layer)api.layer({r,poly,rect,project,g,eye});
     for(let k=0;k<8;k++){
       poly(rect(x,y+k*.036,w,.038),"rgba(4,24,42,"+(.28-.032*k)+")");
       poly(rect(x+k*.036,y,.038,d),"rgba(4,24,42,"+(.18-.02*k)+")");
     }
     if(camera.mode!=="eye"&&camera.mode!=="top"){
       for(let j=0;j<3;j++){
         const xx=x+.16+j*w*.27;
         poly([[xx,y+d,0],[xx+w*.2,y+d,0],[xx+w*.25,y+d*.49,0],[xx+w*.05,y+d*.49,0]],"#ffecc51b");
       }
     }
     walls(r);furniture(r);
   }
   for(const item of faces.sort((a,b)=>a.z-b.z))poly(item.ps,item.fill,item.line,.5);
   if(!eye){
     const r=rooms[sel];
     poly(rect(r.x,r.y,r.width,r.depth,.03),null,"#79f6de",1.7);
     if(api.routes)api.routes({rooms,sel,project,g,shown,diag});
     for(const r of shown){
       const p=diag(r);p[1]+=r.depth*.32;
       const [x,y]=project(p);
       const str=api.label?api.label(r):r.name;
       g.font="bold "+(W<440?11:13)+"px system-ui";
       const w=g.measureText(str).width+16;
       labels.push({x,y,w,i:r.index});
       g.fillStyle=sel===r.index?"#8ff5d9":"#0b1d34eb";g.beginPath();g.roundRect(x-w/2,y-12,w,24,7);g.fill();
       g.fillStyle=sel===r.index?"#102437":"#eaf6ff";g.textAlign="center";g.fillText(str,x,y+4);
     }
   }
   el("views").querySelectorAll("button").forEach(b=>b.setAttribute("aria-pressed",b.dataset.view===camera.mode));
   el("hint").textContent=matchMedia("(pointer:coarse)").matches?
     camera.mode==="top"?Words.pick("옆으로 밀어 이동\n두 손가락 확대","Swipe sideways to pan\nPinch to zoom","横にスワイプで移動\n2本指で拡大"):eye?Words.pick("옆으로 밀어 둘러보기","Swipe sideways to look around","横にスワイプで見回す"):Words.pick("옆으로 밀어 회전\n두 손가락 확대","Swipe sideways to turn\nPinch to zoom","横にスワイプで回転\n2本指で拡大"):
     camera.mode==="top"?Words.pick("드래그 이동 · 휠 확대","Drag to pan · Scroll to zoom","ドラッグで移動 · ホイールで拡大"):eye?Words.pick("드래그로 둘러보기","Drag to look around"):Words.pick("드래그 회전 · 휠 확대","Drag to turn · Scroll to zoom","ドラッグで回転 · ホイールで拡大");
 }
 const points=new Map();let start,travel=0,wait=null;
 function pos(e){const r=canvas.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
 function gesture(){
   const [a,b=a]=points.values();
   return [(a[0]+b[0])/2,(a[1]+b[1])/2,Math.hypot(a[0]-b[0],a[1]-b[1])];
 }
 function zoom(f,x=W/2,y=H/2){
   const c=camera,z=clamp(c.zoom*f,.42,6),k=z/c.zoom;
   if(c.mode!=="eye"){c.x+=(x-W/2-c.x)*(1-k);c.y+=(y-H/2-c.y)*(1-k)}
   c.zoom=z;queue();
 }
 canvas.oncontextmenu=e=>e.preventDefault();
 // One finger moving up or down scrolls the page (touch-action: pan-y). Two fingers always belong to the drawing.
 canvas.addEventListener("touchmove",e=>{if(e.touches.length>1&&e.cancelable)e.preventDefault()},{passive:false});
 canvas.onpointerdown=e=>{
   if(points.size>=2||e.button>2)return;
   canvas.setPointerCapture(e.pointerId);points.set(e.pointerId,pos(e));start=gesture();travel=points.size>1||e.button!==0||e.shiftKey?100:0;
   wait=e.pointerType==="touch"&&points.size<2?pos(e):null;
 };
 canvas.onpointermove=e=>{
   if(!points.has(e.pointerId))return;
   if(wait){
     // Until the finger goes sideways it may be scrolling past, so the view stays as it is.
     const [x,y]=pos(e),dx=Math.abs(x-wait[0]),dy=Math.abs(y-wait[1]);
     travel=Math.max(travel,dx+dy);
     if(dx<=dy)return;
     wait=null;
   }
   points.set(e.pointerId,pos(e));const next=gesture(),dx=next[0]-start[0],dy=next[1]-start[1];
   travel+=Math.hypot(dx,dy);
   if(points.size>1||e.shiftKey||(e.buttons&6)||camera.mode==="top"){
     if(camera.mode!=="eye"){camera.x+=dx;camera.y+=dy}
     if(start[2]>2)zoom(next[2]/start[2],next[0],next[1]);
   }else{
     // Objects in front of the pivot and objects seen from the seat
     // have opposite depth signs. Both should follow the pointer.
     const eye=camera.mode==="eye";
     camera.yaw+=(eye?1:-1)*dx*.009;
     camera.tilt=clamp(camera.tilt+(eye?-1:1)*dy*.008,eye?-.8:.12,eye?.8:1.53);
   }
   start=next;queue();
 };
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
   if(!points.delete(e.pointerId))return;
   if(points.size){start=gesture();return}
   if(travel>6||e.type!=="pointerup"||camera.mode==="eye")return;
   const [x,y]=pos(e);
   let chosen=labels.find(a=>Math.abs(x-a.x)<a.w/2&&Math.abs(y-a.y)<16);
   chosen??=hit.find(({ps})=>ps.every(([a,b],j)=>{const [c,d]=ps[(j+1)%4];return (c-a)*(y-b)-(d-b)*(x-a)>=0}));
   if(chosen)api.pick(chosen.i);
 };
 canvas.onkeydown=e=>{
   const d={ArrowLeft:[-.14,0],ArrowRight:[.14,0],ArrowUp:[0,.13],ArrowDown:[0,-.13]}[e.key];
   if(d){
     e.preventDefault();
     const eye=camera.mode==="eye";
     if(camera.mode==="top"||e.shiftKey){
       if(!eye){camera.x+=d[0]*130;camera.y-=d[1]*130}
     }else{
       camera.yaw+=(eye?1:-1)*d[0];
       camera.tilt=clamp(camera.tilt+(eye?1:-1)*d[1],eye?-.8:.12,eye?.8:1.53);
     }
     queue()
   }
   if(e.key==="+")zoom(1.2);
   if(e.key==="-")zoom(1/1.2);
   if(e.key==="Home")reset();
 };
 canvas.onwheel=e=>{e.preventDefault();zoom(Math.exp(-e.deltaY*.0015),...pos(e))};
 el("views").onclick=e=>{if(e.target.dataset.view)reset(e.target.dataset.view)};
 el("plus").onclick=()=>zoom(1.25);el("minus").onclick=()=>zoom(.8);el("home").onclick=()=>reset();
 new ResizeObserver(queue).observe(canvas);reset();return api;
})();
