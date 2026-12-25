// Positions are in room metres. Looking toward -X puts +Y on the listener's left.
const stage = {
  heights:[null,null],earZ:null,pattern:.28,
  sub:{on:false,hz:80,x:.16,y:.5},
  // The first screen sends each speaker to its own ear. The tools open with the browser HRTF.
  mode: document.body.classList.contains("ask") ? "room" : "phones", solo: "both", yaw: 0, toe: 20,
  pair: [[.18,.76],[.18,.24]], listener: [.68,.75],
  view: [], routes: [], buffers: new Map(),
};
const spatial = () => stage.mode !== "mono";
// The page language is on <html lang>. Japanese comes from ja.js unless it is given here.
const words = (ko,en,ja) => {
  const lang=document.documentElement.lang;
  return lang==="ko" ? ko : lang==="ja" ? ja??japanese(en) : en;
};
function rigZ(rig,i){
  const z=i===2?rig.earZ??data.cfg.ear:rig.heights?.[i]??data.cfg.speaker[2];
  return Math.min(z,data.cfg.size[2]-.32);
}
function layout() {
  const {size:[w,h],speaker,ear} = data.cfg;
  const point = ([x,y],z) => [x*w,y*h,z];
  return { pair:stage.pair.map((q,i)=>point(q,rigZ(stage,i))), p:point(stage.listener,rigZ(stage,2)) };
}
// Direct sound at the ears. Each ear sits 8.75 cm from the head centre. No head shadow.
const EAR_OFFSET=.0875;
function ears(p=layout().p,yaw=stage.yaw) {
  const t=yaw*Math.PI/180;
  return [1,-1].map(side=>[p[0]-side*Math.sin(t)*EAR_OFFSET,p[1]+side*Math.cos(t)*EAR_OFFSET,p[2]]);
}
// For each speaker, the ear it reaches first and the arrival time there.
function arrivals({pair,p}=layout(),yaw=stage.yaw) {
  const points=ears(p,yaw);
  return pair.map((s,i)=>{
    const d=points.map(q=>Math.hypot(...s.map((x,k)=>x-q[k])));
    const ear=d[i]<=d[1-i]+1e-9?i:1-i;
    return {i,ear,d:d[ear],ms:d[ear]*1000/343};
  });
}
// Where a speaker stands as seen from the turned head: ahead, left, right or behind.
function facing({pair,p}=layout(),i=0,yaw=stage.yaw) {
  const x=p[0]-pair[i][0],y=pair[i][1]-p[1],t=yaw*Math.PI/180;
  const angle=Math.atan2(x*Math.sin(t)+y*Math.cos(t),x*Math.cos(t)-y*Math.sin(t))*180/Math.PI;
  return Math.abs(angle)<8?"ahead":Math.abs(angle)>172?"behind":angle>0?"left":"right";
}
// A: one step to the left of the middle. B: equal distance from both speakers.
function seatPoints() {
  const {pair,p}=layout(), middle=balancePoint(pair,p);
  if(!middle) return null;
  const [w,h]=data.cfg.size;
  const shifted=middle.map((x,k)=>x+(pair[0][k]-pair[1][k])*25/52);
  return [shifted.every((x,k)=>x>=.2 && x<=[w,h][k]-.2)
    ? shifted : middle.map((x,k)=>(x+pair[0][k])/2), middle];
}
function place(i,x,y) {
  const [w,h] = data.cfg.size;
  const q = [clamp(x,.2,w-.2)/w,clamp(y,.2,h-.2)/h];
  if(i===2) stage.listener=q;
  else stage.pair[i]=q;
  refreshStage();
}
function resetPair() {
  Object.assign(stage,{pair:[[.18,.76],[.18,.24]],listener:[.68,.5],yaw:0,toe:20,solo:"both"});
  refreshStage();
}
// Closest point on the perpendicular bisector, clipped to usable floor space.
function balancePoint(pair,p) {
  const [a,b]=pair, [w,h]=data.cfg.size;
  const dx=b[0]-a[0], dy=b[1]-a[1], len=Math.hypot(dx,dy);
  if(len<.01) return null;
  const v=[-dy/len,dx/len], mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
  let low=-Infinity, high=Infinity, t=0;
  for(let i=0;i<2;i++){
    t+=(p[i]-mid[i])*v[i];
    if(Math.abs(v[i])<1e-8) continue;
    const ends=[(.2-mid[i])/v[i],([w,h][i]-.2-mid[i])/v[i]];
    low=Math.max(low,Math.min(...ends));
    high=Math.min(high,Math.max(...ends));
  }
  return mid.map((x,i)=>x+v[i]*clamp(t,low,high));
}
function stagePaths(room=layout(),toe=stage.toe,pattern=stage.pattern) {
  if(isCustom())return polygonPaths(room,toe,pattern);
  const {pair,p}=room, {size}=data.cfg,alpha=treatedAlpha();
  const list=[];
  pair.forEach((s,i)=>{
    const angle=(i?1:-1)*toe*Math.PI/180;
    for(let wall=-1;wall<6;wall++){
      const j=wall>>1, image=s.slice();
      if(wall>=0) image[j]=2*(wall%2?size[j]:0)-s[j];
      const delta=image.map((x,k)=>x-p[k]);
      const d=Math.hypot(...delta);
      const u=wall<0?1:((wall%2?size[j]:0)-p[j])/delta[j];
      const bounce=p.map((x,k)=>x+u*delta[k]);
      const direction=delta.map((x,k)=>(k===j?x:-x)/Math.max(.001,d));
      const aim=direction[0]*Math.cos(angle)+direction[1]*Math.sin(angle);
      // Illustrative broad cardioid with a rear floor.
      const amp=(1-pattern+pattern*aim)*(wall<0?1:Math.sqrt(1-alpha[wall]))/Math.max(.35,d);
      list.push({i,wall,d,amp,delta,bounce});
    }
  });
  return list;
}
function report() {
  designReport();
  const {pair,p}=layout(), [l,r]=stagePaths().filter(q=>q.wall<0);
  const seats=seatPoints(), list=arrivals(), gap=Math.abs(list[0].ms-list[1].ms);
  const first=list[0].ms<list[1].ms?0:1, together=gap<.1, waiting=asking() && !slow.chosen;
  const side=words(["왼쪽","오른쪽"],["left","right"],["左","右"])[first];
  // The HRTF puts the sound where the speaker stands. In stereo it leans to the ear of that speaker.
  const from=stage.mode==="phones"&&seats?facing({pair,p},first):["left","right"][first];
  const pull=from==="ahead"
    ? words("소리는 먼저 닿은 쪽에서 나는 것처럼 들립니다. "+side+" 스피커가 이 자리의 정면에 있어서 앞에서 들립니다.","A sound seems to come from whichever side reaches you first. Here the "+side+" speaker is straight ahead, so you hear it in front.","音は先に届いた側で鳴っているように聞こえます。この席では"+side+"のスピーカーが正面にあるため、前から聞こえます。")
    : from==="behind"
    ? words("소리는 먼저 닿은 쪽에서 나는 것처럼 들립니다. "+side+" 스피커가 뒤에 있어서 뒤에서 들립니다.","A sound seems to come from whichever side reaches you first. The "+side+" speaker is behind you, so you hear it from behind.","音は先に届いた側で鳴っているように聞こえます。"+side+"のスピーカーが後ろにあるため、後ろから聞こえます。")
    : words("소리는 먼저 닿은 쪽에서 나는 것처럼 들립니다. 그래서 "+(from==="left"?"왼쪽":"오른쪽")+"으로 쏠립니다.","A sound seems to come from whichever side reaches you first, so it pulls to the "+from+".","音は先に届いた側で鳴っているように聞こえます。そのため"+(from==="left"?"左":"右")+"に寄ります。");
  $("roomSize").textContent=data.cfg.size.join(" × ")+" m";
  const [finding,action]=!seats
    ? [words("스피커가 겹쳤어요","Speakers overlap"),words("평면에서 L과 R을 떨어뜨려 놓으세요.","Separate L and R in Plan.")]
    : l.blocked||r.blocked
    ? [words("직접음 차단","Direct sound blocked"),words("평면에서 기둥과 벽을 피해 좌석을 옮겨 보세요.","Move the seat so both speakers are in sight.")]
    : waiting
    ? [words("A나 B를 눌러 보세요","Press A or B","AかBを押してください"),
       words("소리가 나고, 귀에 닿는 순간을 느린 화면으로 보여 줍니다. 헤드폰을 쓰면 더 잘 들립니다.","You will hear the sound and watch it reach the ears in slow motion. Best on headphones.","音が鳴り、耳に届くまでをスローで表示します。ヘッドホンだとよく分かります。")]
    : together
    ? [gap<.01?words("두 스피커 소리가 동시에 닿습니다","Both speakers arrive together","2つのスピーカーの音が同時に届きます")
              :words("두 스피커 소리가 거의 함께 닿습니다","Both speakers arrive almost together","2つのスピーカーの音がほぼ同時に届きます"),
       words("어느 쪽도 앞서지 않아 두 스피커의 가운데에서 들립니다.","Neither side is ahead, so you hear the sound midway between the speakers.","どちらも先にならないため、2つのスピーカーの真ん中から聞こえます。")]
    : [words(side+" 스피커가 "+gap.toFixed(2)+" ms 먼저 닿습니다",(first?"Right":"Left")+" speaker first, by "+gap.toFixed(2)+" ms",side+"のスピーカーが"+gap.toFixed(2)+" ms早く届きます"),
       pull];
  for(const [id,value] of [["finding",finding],["action",action]])
    if($(id).textContent!==value) $(id).textContent=value;
  const blocked=!seats||!!l.blocked||!!r.blocked;
  for(const [id,on] of [["offset",!blocked && !together && !first],["align",!blocked && together]]){
    $(id).disabled=!seats||(id==="align" && blocked);
    $(id).classList.toggle("on",on && !waiting);
    $(id).setAttribute("aria-pressed",String(on && !waiting));
  }
  paintArrivals();
  $("meters").textContent="L  "+l.d.toFixed(2)+" m   ·   R  "+r.d.toFixed(2)+" m";
  $("pose").textContent=words("내 자리 ","Seat ","自分の席 ")+p[0].toFixed(2)+" × "+p[1].toFixed(2)+" m";
  $("headVal").textContent=stage.yaw+"°";
  $("toeVal").textContent=stage.toe+"°";
  $("head").value=stage.yaw;
  $("toe").value=stage.toe;
  $("spacing").textContent=words("스피커 간격 ","Spacing ","スピーカーの間隔 ")+Math.hypot(...pair[0].map((x,k)=>x-pair[1][k])).toFixed(2)+" m";
  for(const el of document.querySelectorAll("[data-solo],[data-mode-btn]")){
    const on=el.dataset.solo?el.dataset.solo===stage.solo:el.dataset.modeBtn===stage.mode;
    el.classList.toggle("on",on);
    el.setAttribute("aria-pressed",String(on));
  }
  for(const [i,q] of pair.entries()) for(const k of [0,1]){
    const el=$("coord"+i+k);
    el.max=(data.cfg.size[k]-.2).toFixed(2);
    el.value=q[k];
    $(el.id+"V").textContent=q[k].toFixed(2)+" m";
  }
}
function refreshStage() {
  keepInside();
  if(!spatial() || seat==null) return;
  report();
  mapView();
  tuneStage();
  refreshInspector();
}
function modeChange(mode) {
  $("closePanel").click();
  design.pov=false;$("pov").classList.remove("on");
  stage.mode=mode;
  if(desktopView.matches){deskMenu();deskJump("editor")}
  chooseTrack(mode);
  document.body.dataset.listen=mode;
  $("rays").checked=mode==="mono";
  $("head").disabled=mode!=="phones";
  if(panning) $("pan").click();
  report();
  if(spatial()) refreshStage();
  else show(seat);
  if(playing) audio();
}
function initStage(){
  initDesign();
  chooseTrack(stage.mode);

  for(const el of document.querySelectorAll("[data-mode-btn]"))
    el.onclick=()=>modeChange(el.dataset.modeBtn);
  for(const el of document.querySelectorAll("[data-solo]"))
    el.onclick=()=>{stage.solo=el.dataset.solo;refreshStage()};
  for(const key of ["head","toe"]) $(key).oninput=e=>{
    stage[key==="head"?"yaw":"toe"]=+e.target.value;
    refreshStage();
  };
  for(let i=0;i<2;i++) for(let k=0;k<2;k++){
    const id="coord"+i+k;
    $("pairEdit").insertAdjacentHTML("beforeend",'<label>'+("LR"[i])+" · "+"XY"[k]+'<input type="range" min="0.2" step="0.01" id="'+id+'"><output id="'+id+'V"></output></label>');
    $(id).oninput=e=>{
      const q=layout().pair[i];
      q[k]=+e.target.value;
      place(i,...q);
    };
  }
  // Changing the seat only retunes the running paths, so playback carries on from the same moment.
  for(const [i,id] of ["offset","align"].entries()) $(id).onclick=()=>{
    const seats=seatPoints();
    if(!seats) return;
    stage.solo="both";
    slow.chosen=true;
    place(2,...seats[i]);
    if(asking()) showArrival();
    if(!playing) $("play").click();
  };
  $("pairReset").onclick=resetPair;
  $("panelToggle").onclick=()=>{
    if(desktopView.matches){deskJump("editor");return}
    if(innerWidth>980){
      $("editor").focus();
      $("editor").scrollIntoView({block:"nearest"});
      return;
    }
    const open=document.body.classList.toggle("panelOpen");
    $("panelToggle").setAttribute("aria-expanded",String(open));
    if(open) $("editor").scrollTop=0;
  };
  $("closePanel").onclick=()=>{
    document.body.classList.remove("panelOpen");
    $("panelToggle").setAttribute("aria-expanded","false");
  };
  document.addEventListener("keydown",e=>{if(e.key==="Escape") $("closePanel").click()});
  document.body.dataset.listen=stage.mode;
  $("rays").checked=false;
  $("mono").disabled=false;
}

// Stereo tracks feed individual cabinets. Mono tests share one signal. Solo is
// applied before the acoustic paths. A single bus preserves channel ratios.
async function dryLoop(name) {
  if(stage.buffers.has(name)) return stage.buffers.get(name);
  if(recordings[name]){
    const buffer=await ctx.decodeAudioData((await loadRecording(name)).slice(0));
    stage.buffers.set(name,buffer);
    recordingJobs.delete(name);
    return buffer;
  }
  if(listeningTracks[name]){
    const channels=await prepareTrack(name);
    trackJobs.delete(name);
    if(stage.buffers.has(name))return stage.buffers.get(name);
    const buf=ctx.createBuffer(2,channels[0].length,48000);
    channels.forEach((samples,i)=>buf.copyToChannel(samples,i));
    stage.buffers.set(name,buf);
    return buf;
  }
  const samples=typeof rawSound==="function"
    ? new Float32Array(Uint8Array.from(atob(await rawSound(name)),c=>c.charCodeAt(0)).buffer)
    : new Float32Array(await (await fetch("output/dry-"+name+".f32")).arrayBuffer());
  const buf=ctx.createBuffer(1,samples.length,24000);
  let peak=0,sum=0;
  for(const v of samples){ peak=Math.max(peak,Math.abs(v));sum+=v*v; }
  const level=Math.min(.62/peak,.035/Math.sqrt(sum/samples.length));
  buf.copyToChannel(samples.map(v=>v*level),0);
  stage.buffers.set(name,buf);
  return buf;
}
function sourceLevel(track){
  return matchLevel ? 10**((-24-track.lufs)/20) : 1;
}
function connectStage(src,bus) {
  const track=recordings[$("sound").value];
  let input=src;
  if(track && spatial()){
    input=src.inputGain=ctx.createGain();
    input.gain.value=sourceLevel(track);
    src.connect(input);
  }
  stage.routes=[];
  if(stage.mode==="dry" || !spatial()) {input.connect(bus);return}
  const limiter=ctx.createDynamicsCompressor();
  limiter.threshold.value=-8;
  limiter.ratio.value=12;
  limiter.knee.value=5;
  limiter.connect(bus);
  lab.bass=null;
  if(stage.sub.on){
    const filter=type=>{
      const f=ctx.createBiquadFilter();f.type=type;f.Q.value=-3;input.connect(f);return f;
    };
    const low=filter("lowpass"),high=filter("highpass"),delay=ctx.createDelay(1);
    low.channelCount=1;low.channelCountMode="explicit";
    const level=ctx.createGain(),pan=ctx.createStereoPanner();
    low.connect(delay).connect(level).connect(pan).connect(limiter);
    lab.bass={low,high,delay,level,pan};
    input=high;
  }
  const split=src.buffer.numberOfChannels===2?ctx.createChannelSplitter(2):null;
  if(split)input.connect(split);
  for(const path of stagePaths()){
    const delay=ctx.createDelay(1), volume=ctx.createGain();
    const pan=stage.mode==="phones"?ctx.createPanner():ctx.createStereoPanner();
    if(stage.mode==="phones"){
      pan.panningModel="HRTF";
      pan.rolloffFactor=0;
    } else pan.pan.value=path.i?1:-1;
    if(split)split.connect(delay,path.i);
    else input.connect(delay);
    delay.connect(volume).connect(pan).connect(limiter);
    stage.routes.push({delay,volume,pan});
  }
  tuneStage(true);
}
function tuneStage(initial=false) {
  if(!stage.routes.length || !spatial()) return;
  const paths=stagePaths(), yaw=stage.yaw*Math.PI/180;
  // In stereo each speaker feeds one ear, so its direct sound takes the time shown on the page.
  if(stage.mode==="room") for(const {i,d} of arrivals()){
    const direct=paths.find(t=>t.i===i && t.wall<0);
    if(direct) direct.d=d;
  }
  if(paths.length!==stage.routes.length)return;
  const norm=Math.max(1,Math.sqrt(paths.reduce((n,r)=>n+r.amp*r.amp,0)));
  const set=(param,value)=>{
    if(initial) param.value=value;
    else param.setTargetAtTime(value,ctx.currentTime,.012);
  };
  if(lab.bass){
    const {low,high,delay,level,pan}=lab.bass,s=stage.sub,[X,Y]=data.cfg.size,[x,y,z]=layout().p;
    const dx=s.x*X-x,dy=s.y*Y-y,d=Math.hypot(dx,dy,z-.25);
    for(const f of [low,high])set(f.frequency,s.hz);
    set(delay.delayTime,d/343);set(level.gain,stage.solo==="both"?.8/Math.max(1,d):0);
    set(pan.pan,clamp((dx*Math.sin(yaw)-dy*Math.cos(yaw))/Math.max(d,.01),-1,1));
  }
  paths.forEach(({i,delta:[x,y,z],d,amp},k)=>{
    const {delay,volume,pan}=stage.routes[k];
    const audible=stage.solo==="both"||stage.solo==="LR"[i];
    set(delay.delayTime,d/343);
    set(volume.gain,audible?amp/norm:0);
    if(pan.positionX){
      // Web Audio faces -Z with +X to the right.
      set(pan.positionX,x*Math.sin(yaw)-y*Math.cos(yaw));
      set(pan.positionY,z);
      set(pan.positionZ,x*Math.cos(yaw)+y*Math.sin(yaw));
    }
  });
}
function drawStage({g,P,face,dot,text,ray,furniture}) {
  if(asking()) return drawSeats({g,P,face,furniture});
  const {pair,p}=layout(), yaw=stage.yaw*Math.PI/180;
  const colors=light?["#006d63","#98410c"]:["#66ffdf","#ffc178"];
  const q=balancePoint(pair,p);
  const label=(pos,str,color,r=12)=>{
    dot(pos,r+2,"#0a1931");dot(pos,r,color);
    const [x,y]=P(pos);
    text(str,x,y+4,light?"white":"#081423");
  };
  // While two layouts are compared, the only dashed marks are the other layout.
  if(q && !design.compare && Math.hypot(q[0]-p[0],q[1]-p[1])>.04){
    face([p.slice(0,2),q],mint,false,2,[4,4]);
    g.beginPath();g.arc(...P(q),11,0,Math.PI*2);
    g.setLineDash([3,3]);g.strokeStyle=mint;g.lineWidth=2;g.stroke();g.setLineDash([]);
  }
  for(const {i,wall,bounce,blocked} of stagePaths()){
    if(blocked)continue;
    if(stage.solo!=="both" && stage.solo!=="LR"[i]) continue;
    if(wall<0) ray([pair[i],p],colors[i],2.3,[]);
    else if($("rays").checked && (iso||wall<4)) ray([pair[i],bounce,p],colors[i]+"aa",1,[5,5]);
  }
  stage.view=pair.map((s,i)=>{
    if(iso) furniture(s,true,(i?1:-1)*stage.toe*Math.PI/180);
    const marker=iso?[s[0],s[1],s[2]+.54]:s;
    label(marker,"LR"[i],colors[i]);
    return P(marker);
  });
  if(iso) furniture(p,false,yaw);
  const [x,y]=P(p), [fx,fy]=P([p[0]-Math.cos(yaw),p[1]-Math.sin(yaw),p[2]]);
  const a=Math.atan2(fy-y,fx-x);
  g.save();g.translate(x,y);g.rotate(a);
  g.beginPath();g.moveTo(0,0);g.arc(0,0,44,-.53,.53);g.closePath();
  g.fillStyle="#69e7ff38";g.fill();
  g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.fillStyle="#122339";g.fill();
  g.strokeStyle="#edf8ff";g.lineWidth=2;g.stroke();
  g.beginPath();g.moveTo(19,0);g.lineTo(9,5);g.lineTo(9,-5);g.closePath();
  g.fillStyle="#fff";g.fill();
  colors.forEach((color,i)=>{
    g.fillStyle=color;g.beginPath();g.arc(0,i?12:-12,4,0,Math.PI*2);g.fill();
  });
  g.restore();
  stage.view.push([x,y]);
  g.font="600 14px system-ui";
  const you=words("내 자리","YOU"),half=g.measureText(you).width/2+7;
  g.fillStyle="#0a1931de";g.fillRect(x-half,y+17,2*half,22);
  text(you,x,y+33,"#ffffff");
}
