/* Synthetic octave-band screening model. All power sums use linear units. */
const Acoustics = (() => {
  const bands=[125,250,500,1000,2000,4000];
  const rooms=[
    {id:"A",name:"Cove",width:3.6,seats:4,distance:1.8,abs:.21,wall:31,door:21,hvac:35},
    {id:"B",name:"Forum",width:5,seats:6,distance:2.5,abs:.16,wall:36,door:24,hvac:32},
    {id:"C",name:"Atlas",width:6.4,seats:10,distance:3.3,abs:.13,wall:43,door:30,hvac:29}
  ];
  rooms.forEach((r,i)=>Object.assign(r,{x:[0,3.6,8.6][i],y:0,depth:4.5,height:2.8}));
  const original=rooms.map(r=>({...r}));
  function layout(items=original){
    if(!Array.isArray(items)||items.length<1||items.length>12)throw RangeError("rooms");
    const next=items.map((q,i)=>{
      if(![q.x,q.y,q.width,q.depth,q.height].every(Number.isFinite)||Math.min(q.width,q.depth)<2||
        Math.max(q.width,q.depth)>50||q.height<2.2||q.height>8||!Number.isInteger(q.seats)||q.seats<1||q.seats>20)throw RangeError("dimensions");
      if(items.slice(0,i).some(r=>Math.min(q.x+q.width,r.x+r.width)>Math.max(q.x,r.x)+.001&&
        Math.min(q.y+q.depth,r.y+r.depth)>Math.max(q.y,r.y)+.001))throw RangeError("overlap");
      const name=String(q.name).trim();
      if(!/^[a-zA-Z0-9가-힣ぁ-ヿ一-龥][a-zA-Z0-9가-힣ぁ-ヿ一-龥 _-]{0,19}$/.test(name))throw RangeError("name");
      return {...original[1],...q,name,id:String.fromCharCode(65+i),distance:q.distance??Math.max(1,Math.min(12,Math.hypot(q.width,q.depth)*.38))};
    });
    if(new Set(next.map(r=>r.name)).size!==next.length)throw RangeError("duplicate name");
    rooms.splice(0,rooms.length,...next);
  }
  function shared(a,b){
    const dx=Math.min(a.x+a.width,b.x+b.width)-Math.max(a.x,b.x);
    const dy=Math.min(a.y+a.depth,b.y+b.depth)-Math.max(a.y,b.y);
    return Math.min(dx,dy)>=-.350001&&Math.max(dx,dy)>.35?Math.max(dx,dy):0;
  }
  function links(i){
    return rooms.map((r,j)=>({j,length:j===i?0:shared(rooms[i],r)})).filter(e=>e.length>0);
  }
  const defaults={people:4,lounge:68,neighbor:63,speech:62,door:0,panels:0};
  const presets=[defaults,{...defaults,people:6,lounge:77,neighbor:72,door:18},
    {...defaults,people:8,lounge:58,neighbor:55,panels:12},{...defaults,neighbor:73}];
  const lin=d=>10**(d/10),db=x=>10*Math.log10(x);
  const sum=xs=>xs.reduce((a,b)=>a+b,0);
  const add=xs=>db(sum(xs.map(lin)));
  // Fractions of A-weighted energy, already weighted. No second A correction.
  const voice=[.03,.13,.32,.29,.17,.06],air=[.24,.27,.22,.15,.08,.04];
  const lossShape=[-12,-7,-3,0,3,5],absShape=[.5,.75,1,1,1.1,1.12];
  function transmission(area,loss){return area*lin(-loss)}
  function partition(area,wall,door,open){
    return transmission(area-2,wall)+transmission(2*(1-open),door)+2*open;
  }
  // Illustrative loss curves only, not product ratings.
  const materials={
    light:[14,19,24,28,31,33],double:[25,31,40,45,49,52],
    concrete:[34,41,47,53,58,61],glass:[15,20,24,28,27,31],
    laminated:[21,26,31,36,39,43],hollow:[7,11,14,18,19,20],
    solid:[14,19,24,29,32,34],sealed:[22,27,32,38,42,44]
  };
  const properties=(s,i)=>({wall:"original",leaf:"original",gap:0,ceiling:0,floor:0,bypass:0,...s.spec?.[i]});
  const edgeKey=(a,b)=>[a,b].sort((x,y)=>x-y).join("-");
  const sharedType=(s,a,b)=>s.spec?.[edgeKey(a,b)]||"original";
  function loss(name,i,nominal){
    return name==="original"?nominal+lossShape[i]:materials[name][i];
  }
  function modify(s,index,key,value){
    const spec={...s.spec};
    if(key==="side"||key.startsWith("side:")){
      for(const e of links(index))if(key==="side"||key==="side:"+e.j)spec[edgeKey(index,e.j)]=value;
    }else spec[index]={...properties(s,index),[key]:value};
    return {...s,spec};
  }
  function paths(input,index,i){
    const r=rooms[index],p=properties(input,index);
    const opened=input.door/100,slit=(1-opened)*.95*p.gap/1000;
    const wall=transmission(r.width*r.height-2,loss(p.wall,i,r.wall));
    const leaf=transmission(2*(1-opened)-slit,loss(p.leaf,i,r.door));
    const gap=2*opened+slit;
    const side=links(index).map(({length,j})=>{
      const direct=transmission(length*Math.min(r.height,rooms[j].height),loss(sharedType(input,index,j),i,34));
      const flank=p.bypass?transmission(.05,loss("original",i,Math.max(13,36-p.bypass))):0;
      return {j,direct,flank,t:direct+flank};
    });
    return {wall,leaf,gap,side};
  }
  // Relative A-weighted energy by octave. Each activity sums to one.
  const profiles={
    talk:voice,call:[.01,.09,.25,.35,.25,.05],keys:[.01,.03,.1,.21,.37,.28],
    plant:air,event:[.16,.21,.23,.19,.15,.06],quiet:voice
  };
  const schedule=[
    [8,2,47,48,59,"plant"],[10,4,62,59,63,"keys"],[12,5,79,65,65,"talk"],
    [14,6,67,74,66,"call"],[16,8,81,76,70,"event"],[19,2,44,40,56,"quiet"]
  ];
  function scenario(i){
    const [hour,people,lounge,neighbor,speech,activity]=schedule[i];
    return {hour,people,lounge,neighbor,speech,activity,emit:{}};
  }
  function sourcePower(input,j,i){
    const q=input.emit?.[j];
    return lin(q?.level??input.neighbor)*profiles[q?.activity??input.activity??"talk"][i];
  }
  function solve(input,index){
    for(const [k,min,max] of [["people",1,10],["lounge",40,85],["neighbor",40,85],["speech",50,75],["door",0,100],["panels",0,15]]){
      if(!Number.isInteger(input[k])||input[k]<min||input[k]>max)throw RangeError(k);
    }
    if(!Number.isInteger(index)||!rooms[index])throw RangeError("room");
    const room=rooms[index],{depth,height}=room,w=room.width,volume=w*depth*height;
    const surfaces=2*(w*depth+(w+depth)*height);
    const edges=links(index),neighbors=edges.length,p=properties(input,index);
    const rows=bands.map((hz,i)=>{
      const absorption=surfaces*room.abs*absShape[i]+Math.min(input.people,room.seats)*.4+
        input.panels*[.12,.35,.6,.65,.65,.62][i]+
        w*depth*(p.floor*[.01,.03,.08,.16,.26,.32][i]+p.ceiling*[.08,.22,.45,.55,.59,.61][i]);
      const route=paths(input,index,i);
      const rear=route.wall+route.leaf+route.gap;
      const profile=profiles[input.activity||"talk"];
      const incoming=route.side.map(e=>({...e,power:sourcePower(input,e.j,i)*e.t/absorption}));
      const parts=[input.lounge+db(profile[i]*rear/absorption),
        db(sum(incoming.map(e=>e.power))),room.hvac+db(air[i])];
      const noise=add(parts),speech=input.speech+db(voice[i])-20*Math.log10(room.distance);
      return {hz,incoming,parts,noise,speech,margin:speech-noise,rt:.161*volume/absorption,absorption,route};
    });
    const parts=[0,1,2].map(j=>add(rows.map(r=>r.parts[j])));
    const noise=add(parts),speech=add(rows.map(r=>r.speech)),margin=speech-noise;
    const rt=(rows[2].rt+rows[3].rt)/2;
    const issues=[input.people>room.seats,margin<10,rt>.8];
    return {...room,glass:["glass","laminated"].includes(p.wall),index,parts,noise,speech,margin,rt,issues,rows,neighbors,
      dominant:parts.indexOf(Math.max(...parts)),ok:!issues.some(Boolean)};
  }
  function breakdown(result,band=-1){
    const list=band<0?result.rows:[result.rows[band]];
    const raw=list.map(({route:t,parts,incoming})=>{
      const ext=lin(parts[0])/(t.wall+t.leaf+t.gap);

      return [t.wall*ext,t.leaf*ext,t.gap*ext,sum(incoming.map(e=>e.power*e.direct/e.t)),
        sum(incoming.map(e=>e.power*e.flank/e.t)),lin(parts[2])];
    });
    return raw[0].map((_,j)=>db(sum(raw.map(row=>row[j]))));
  }
  // Outbound speech uses a diffuse source proxy. The source is removed
  // from each receiver's background to avoid masking itself.
  function privacy(input,index,band=-1){
    const source=solve(input,index);
    const use=rows=>band<0?rows:[rows[band]];
    const results=links(index).map(({j})=>{
      const receiver=solve(input,j);
      const rows=receiver.rows.map(({parts,incoming,absorption,route},i)=>{
        const e=route.side.find(edge=>edge.j===index);
        const coef=lin(input.speech)*voice[i]/absorption;
        return {direct:coef*e.direct,flank:coef*e.flank,
          mask:lin(parts[0])+lin(parts[2])+sum(incoming.filter(t=>t.j!==index).map(t=>t.power))};
      });
      return {index:j,name:receiver.name,rows};
    });
    results.push({index:-1,name:"Lounge",rows:source.rows.map(({route},i)=>{
      const coef=lin(input.speech)*voice[i]/24;
      return {wall:route.wall*coef,leaf:route.leaf*coef,gap:route.gap*coef,
        mask:lin(input.lounge)*profiles[input.activity||"talk"][i]};
    })});
    return results.map(({rows,...q})=>{
      const values=use(rows);
      const paths=Object.keys(values[0]).filter(k=>k!=="mask").map(k=>[k,sum(values.map(a=>a[k]))])
        .sort((a,b)=>b[1]-a[1]);
      const speech=db(sum(paths.map(p=>p[1]))),noise=db(sum(values.map(a=>a.mask)));
      const margin=speech-noise;
      return {...q,speech,noise,margin,weak:paths[0][0],risk:margin>=0?2:margin>=-10?1:0};
    }).sort((a,b)=>b.margin-a.margin);
  }
  function rank(input){
    return rooms.map((_,i)=>solve(input,i)).sort((a,b)=>Number(b.ok)-Number(a.ok)||
      Number(a.issues[0])-Number(b.issues[0])||b.margin-a.margin||a.rt-b.rt);
  }
  function seatDiff(a,b){
    const margin=(seat,hz)=>seat?.rows?.find(row=>row?.hz===hz)?.margin;
    const rows=bands.map(hz=>{
      const x=margin(a,hz),y=margin(b,hz);
      const delta=Number.isFinite(x)&&Number.isFinite(y)?Number((x-y).toFixed(1)):null;
      return {hz,delta};
    });
    const peak=Math.max(0,...rows.map(r=>Math.abs(r.delta??0)));
    return {rows,peak,leaders:rows.filter(r=>peak>0&&Math.abs(r.delta)===peak).map(r=>r.hz)};
  }
  return {seatDiff,privacy,profiles,schedule,scenario,breakdown,properties,sharedType,materials,modify,paths,layout,links,rooms,bands,defaults,presets,solve,rank,add,partition};
})();
if(typeof module!=="undefined")module.exports=Acoustics;
