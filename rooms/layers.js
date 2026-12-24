"use strict";
let layer="noise",band=-1,exposures=[];
const riskColor=["#40ceba","#f9bb5a","#ff795c"];
const exposed=i=>exposures.find(v=>v.index===i);
const dB=n=>(n>0?"+":"")+f(n);
const levelOf=r=>band<0?r.noise:r.rows[band].noise;
function heat(d){
  const v=Math.min(1,Math.max(0,(d-28)/35)),stops=[[49,186,188],[59,205,154],[227,192,90],[248,106,74]],i=Math.min(2,Math.floor(v*3));
  return "rgb("+stops[i].map((a,j)=>Math.round(a+(stops[i+1][j]-a)*(v*3-i))).join(",")+")";
}
Scene.layer=({r,rect,poly,g})=>{
 if(layer==="plain")return;
 const {x,y,width:w,depth:d}=r;
 g.globalAlpha=.73;
 poly(rect(x,y,w,d,.01),layer==="privacy"?
  (exposed(r.index)?riskColor[exposed(r.index).risk]:r.index===selected?"#629afa":"#5b7181"):heat(levelOf(r)));
 g.globalAlpha=1;
};
Scene.label=r=>layer==="plain"?r.name:layer==="privacy"?
 r.id+" · "+(r.index===selected?L("말하는 방","Talking"):exposed(r.index)?dB(exposed(r.index).margin):"—"):r.id+"  "+f(levelOf(r));
function arrow(g,a,b,value,col){
 if(!Number.isFinite(value))return;
 const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
 if(len<4)return;
 const thick=Math.max(1.5,Math.min(7,(value-12)/6));
 g.save();g.translate(...a);g.rotate(Math.atan2(dy,dx));g.lineCap="round";
 g.shadowColor="#03152c";g.shadowBlur=5;g.strokeStyle=col;g.fillStyle=col;
 g.beginPath();g.moveTo(0,0);g.lineTo(len-6,0);g.lineWidth=thick;g.stroke();
 g.beginPath();g.moveTo(len+1,0);g.lineTo(len-10,6);g.lineTo(len-10,-6);g.closePath();g.fill();
 g.restore();
}
Scene.routes=({rooms,sel,project,g,shown,diag})=>{
 if(layer==="privacy"){
   const a=diag(rooms[sel]);a[2]=.9;
   for(const v of exposures){
     const b=v.index<0?[rooms[sel].x+.65,rooms[sel].y-.25,.85]:[...diag(rooms[v.index]).slice(0,2),.9];
     const end=a.map((x,i)=>x+(b[i]-x)*.8);
     arrow(g,project(a),project(end),v.speech,riskColor[v.risk]);
   }
   return;
 }
 if(layer!=="paths")return;
 const r=rooms[sel],parts=M.breakdown(r,band),z=.84;
 const ext=project([r.x+.65,r.y,z]);
 arrow(g,ext,project([r.x+.65,r.y+r.depth*.41,z]),M.add(parts.slice(0,3)),"#ffbc68");
 for(const {j} of M.links(sel)){
   const q=rooms[j],a=diag(q),b=diag(r);
   const mid=[0,1].map(i=>{
     const key=i?"y":"x",size=i?"depth":"width";
     return (Math.max(q[key],r[key])+Math.min(q[key]+q[size],r[key]+r[size]))/2;
   });
   const rows=band<0?r.rows:[r.rows[band]];
   const v=M.add(rows.map(row=>10*Math.log10(row.incoming.find(e=>e.j===j).power)));
   const end=p=>project([mid[0]*.53+p[0]*.47,mid[1]*.53+p[1]*.47,z]);
   arrow(g,end(a),end(b),v,"#9acaff");
 }
};
function layerUI(r,rooms){
 const list=[["plain",L("공간","Rooms")],["noise",L("소음","Noise")],["paths",L("전달","Paths")],["privacy",L("노출","Privacy")]];
 const host=$("layers");
 host.innerHTML=list.map(([id,name])=>'<button data-layer="'+id+'" aria-pressed="'+(layer===id)+'">'+name+'</button>').join("")+
   '<select id="band" aria-label="'+L("주파수 대역","Frequency band","周波数帯")+'">'+[L("전체","All"),...M.bands.map(v=>v+" Hz")].map((x,i)=>'<option value="'+(i-1)+'" '+(band===i-1?"selected":"")+'>'+x+'</option>').join("")+'</select>';
 host.onclick=e=>{if(e.target.dataset.layer){layer=e.target.dataset.layer;render()}};
 $("band").onchange=e=>{band=+e.target.value;if(layer==="plain")layer="noise";render()};
 $("legend").innerHTML=layer==="plain"?"":'<span>28</span><i></i><span>63+ dBA</span><b>'+L("방 평균 · ","Room mean · ")+r.id+" "+f(levelOf(r))+'</b>';
 exposures=M.privacy(input,selected,band);
 privacyPanel(r);
 const names=L(["라운지 벽","문짝","개구부·틈","인접벽","우회 유입","환기"],["Lounge wall","Door leaf","Opening","Shared walls","Flanking","HVAC"]);
 const values=M.breakdown(r,band);
 const path=$("paths");
 path.innerHTML='<div class="head"><h3>'+L("경로별 도달 소음","Received by path")+" · "+(band<0?L("전체","All"):M.bands[band]+" Hz")+'</h3><div><button id="listen">'+L("소음 듣기","Listen")+'</button> <button id="listenBase" '+(!base?"disabled":"")+'>'+L("기준","Before")+'</button></div></div>'+
 '<div class="routeGrid">'+values.map((v,i)=>'<div><span>'+names[i]+'</span><b>'+(Number.isFinite(v)?f(v)+" dBA":"—")+'</b><div class="track"><i style="background:'+color[i<3?0:i<5?1:2]+';width:'+100*10**((v-levelOf(r))/10)+'%"></i></div></div>').join("")+'</div><p>'+
 L("실별 균일한 추정치입니다. 화살표 두께는 전달 레벨을 나타냅니다. 낮은 음량으로 시작하세요. 합성 잡음 2초, 절대 음량 미보정.","Uniform room estimates. Arrow width tracks received level. Start at low volume. Two seconds of synthetic noise, no playback calibration.")+'</p>';
 $("listen").onclick=()=>playNoise(r);
 $("listenBase").onclick=()=>playNoise(M.solve(base,selected));
}
let audio,playingNoise;
async function playNoise(r){
 try{
   audio??=new AudioContext();
   await audio.resume();
   playingNoise?.stop();
   const fs=audio.sampleRate,buf=audio.createBuffer(1,2*fs,fs),y=buf.getChannelData(0);
   let seed=11;
   const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
   for(const [i,row] of r.rows.entries()){
     if(band!==-1&&band!==i)continue;
     const gain=.0018*10**((Math.min(60,row.noise)-50)/20);
     for(let k=0;k<12;k++){
       const speed=2*Math.PI*row.hz*2**(random()-.5)/fs,phase=random()*Math.PI*2;
       for(let n=0;n<y.length;n++)y[n]+=gain*Math.sin(n*speed+phase);
     }
   }
   for(let i=0;i<y.length;i++)y[i]=.11*Math.tanh(y[i]/.11)*Math.min(1,i/(fs*.08),(y.length-i)/(fs*.12));
   const source=audio.createBufferSource();source.buffer=buf;source.connect(audio.destination);source.start();playingNoise=source;
   const button=$("listen");button.textContent=L("중단","Stop");button.onclick=()=>source.stop();
   source.onended=()=>{source.disconnect();if(playingNoise===source){playingNoise=null;button.textContent=L("소음 듣기","Listen");button.onclick=()=>playNoise(r)}};
 }catch{$("listen").textContent=L("재생 불가","Unavailable")}
}
function privacyPanel(r){
 const panel=$("exposure");
 if(layer!=="privacy"){panel.replaceChildren();return}
 const risks=L(["낮은 편","주의","높은 편"],["Lower","Check","Higher"]);
 const keys={wall:L("벽","Wall"),leaf:L("문짝","Door"),gap:L("열린 면·틈","Opening"),direct:L("인접벽","Shared wall"),flank:L("우회","Flanking")};
 const worst=exposures[0];
 const candidates=[
   [{...input,door:0},L("문 닫기","Close door")],
   [M.modify(input,selected,"gap",0),L("문틈 밀폐","Seal gap")],
   [M.modify(input,selected,"leaf","sealed"),L("방음문","Acoustic door")],
   [M.modify(input,selected,"wall","double"),L("이중벽","Double partition")],
   [M.modify(input,selected,"side","double"),L("인접벽 보강","Upgrade shared walls")]
 ];
 if(worst.index!==-1)candidates.push([M.modify(input,worst.index,"bypass",0),L("우회 차단","Seal flanking path")]);
 const trial=candidates.map(([s,label])=>({s,label,value:M.privacy(s,selected,band)[0].margin})).sort((a,b)=>a.value-b.value)[0];
 const old=base&&M.privacy(base,selected,band)[0];
 $("legend").innerHTML="<span>"+L("","How much speech from ","")+"<b>"+r.name+"</b>"+L("에서 말할 때 밖에서 들리는 정도"," is heard outside","で話す声が外でどれだけ聞こえるか")+"</span>";
 panel.innerHTML='<div class="head"><b>'+L("음성 노출 추정","Speech exposure")+'</b><span>'+L("직접 연결만","Direct paths only")+'</span></div>'+
   exposures.map(v=>'<div class="risk"><i style="background:'+riskColor[v.risk]+'"></i><div><b>'+(v.index<0?L("라운지","Lounge"):v.name)+'</b> · '+keys[v.weak]+'<br><span>'+L("말소리 ","Speech ","話し声 ")+f(v.speech)+" · "+L("배경 ","background ","背景騒音 ")+f(v.noise)+' dBA</span></div><strong>'+dB(v.margin)+' dB<br><span>'+risks[v.risk]+'</span></strong></div>').join("")+
   (old?'<p>'+L("기준 대비 최대 노출 변화 ","Worst exposure change ")+dB(worst.margin-old.margin)+" dB</p>":"")+
   (trial.value<worst.margin-.05?'<button id="secure">'+trial.label+" · "+dB(trial.value-worst.margin)+' dB ↗</button>':'')+
   '<p>'+L("0 dB 이상은 높은 편, −10 dB 미만은 낮은 편입니다. — 는 미계산입니다. 기밀성이나 대화 이해 여부를 보장하지 않습니다.","Higher ≥0 dB, lower below −10 dB. A dash means unmodeled. This cannot establish confidentiality or intelligibility.")+'</p>';
 if($("secure"))$("secure").onclick=()=>{base??={...input};input=trial.s;render()};
}
