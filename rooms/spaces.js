"use strict";
// Narrow STEP subset. Fail closed on non-rectangular or mixed-floor exports.
function spaceBoxes(text){
  const nodes=new Map();
  function fail(){throw Error("IFC")}
  const ref=id=>nodes.get(id)||fail();
  const refs=s=>s.match(/#\d+/g)||[];
  for(const match of text.matchAll(/(#\d+)\s*=\s*(IFC\w+)\s*\(([^;]*)\)\s*;/gi)){
    const parts=[],s=match[3].replace(/'(?:[^']|'')*'/g,"''");
    let level=0,k=0;
    for(let j=0;j<s.length;j++){
      if(s[j]==="(")level++;
      if(s[j]===")")level--;
      if(s[j]===","&&!level){parts.push(s.slice(k,j).trim());k=j+1}
    }
    parts.push(s.slice(k).trim());
    nodes.set(match[1],{type:match[2].toUpperCase(),a:parts});
  }
  const all=[...nodes.values()];
  const unit=all.find(n=>n.type==="IFCSIUNIT"&&n.a[1]===".LENGTHUNIT."&&n.a[3]===".METRE.");
  const scale={"$":1,".MILLI.":.001,".CENTI.":.01}[unit?.a[2]];
  if(!scale)fail();
  function coords(id,type){
    const v=ref(id);if(v.type!==type)fail();
    const a=v.a[0].slice(1,-1).split(",").map(Number);
    if(!a.every(Number.isFinite)||a.length<2)fail();
    return [a[0],a[1],a[2]||0];
  }
  function axis(id){
    if(!id||id==="$")return [0,0,0,0];
    const n=ref(id),flat=n.type==="IFCAXIS2PLACEMENT2D";
    if(!flat&&n.type!=="IFCAXIS2PLACEMENT3D")fail();
    if(!flat&&n.a[1]!=="$"){
      const [x,y,z]=coords(n.a[1],"IFCDIRECTION");
      if(Math.abs(x)+Math.abs(y)>.00001||z<=0)fail();
    }
    const v=n.a[flat?1:2];
    const [dx,dy]=v==="$"?[1,0]:coords(v,"IFCDIRECTION");
    const angle=Math.atan2(dy,dx);
    if(Math.abs(Math.sin(angle*2))>1e-6)fail();
    return [...coords(n.a[0],"IFCCARTESIANPOINT"),angle];
  }
  function compose([x,y,z,a],[u,v,w,b]){
    return [x+u*Math.cos(a)-v*Math.sin(a),y+u*Math.sin(a)+v*Math.cos(a),z+w,a+b];
  }
  function place(id,k=0){
    if(k>32)fail();
    if(id==="$")return [0,0,0,0];
    const n=ref(id);if(n.type!=="IFCLOCALPLACEMENT")fail();
    return compose(place(n.a[0],k+1),axis(n.a[1]));
  }
  const spaces=all.filter(n=>n.type==="IFCSPACE");
  if(!spaces.length||spaces.length>12)fail();
  const list=spaces.map(({a},i)=>{
    const product=ref(a[6]);
    if(product.type!=="IFCPRODUCTDEFINITIONSHAPE")fail();
    const body=refs(product.a[2]).map(ref).find(n=>n.type==="IFCSHAPEREPRESENTATION"&&n.a[2]!==undefined&&
      refs(n.a[3]).length===1&&ref(refs(n.a[3])[0]).type==="IFCEXTRUDEDAREASOLID");
    if(!body)fail();
    const solid=ref(refs(body.a[3])[0]),profile=ref(solid.a[0]);
    if(profile.type!=="IFCRECTANGLEPROFILEDEF")fail();
    const [dx,dy,dz]=coords(solid.a[2],"IFCDIRECTION");
    if(Math.abs(dx)+Math.abs(dy)>1e-6||dz<=0)fail();
    const [x,y,z,angle]=compose(compose(place(a[5]),axis(solid.a[1])),axis(profile.a[2]));
    const flip=Math.abs(Math.sin(angle))>.5;
    const width=scale*Number(profile.a[flip?4:3]),depth=scale*Number(profile.a[flip?3:4]);
    const height=scale*Number(solid.a[3]);
    if(![width,depth,height,x,y,z].every(Number.isFinite)||Math.min(width,depth)<2||Math.max(width,depth)>50||height<2.2||height>8)fail();
    return {name:"Room "+(i+1),x:x*scale-width/2,y:-y*scale-depth/2,z:z*scale,width,depth,height,seats:Math.max(2,Math.min(10,Math.floor(width*depth/3)))};
  });
  const left=Math.min(...list.map(r=>r.x)),top=Math.min(...list.map(r=>r.y));
  return list.map(({x,y,z,...r})=>{
    if(Math.abs(z-list[0].z)>.1)fail();
    return {...r,x:x-left,y:y-top};
  });
}
if(typeof module!=="undefined")module.exports=spaceBoxes;
