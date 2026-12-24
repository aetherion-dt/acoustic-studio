// Room axes (x,y,height) map to Three.js (x,height,z).
let viewport;
function renderRoom(view){
  if(viewport===false)return false;
  try{
    if(!viewport)viewport=createViewport();
    viewport(view);
    return true;
  }catch(error){
    console.warn("WebGL unavailable, using canvas",error.message);
    viewport=false;
    return false;
  }
}
function createViewport(){
  const T=THREE, canvas=document.createElement("canvas");
  const gl=canvas.getContext("webgl2",{antialias:true,alpha:true});
  if(!gl)throw Error("No WebGL2");
  const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true});
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=T.PCFSoftShadowMap;
  const unit=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,32),ball=new T.SphereGeometry(1,24,16);
  const mats=new Map();
  function material(color){
    if(!mats.has(color))mats.set(color,new T.MeshStandardMaterial({color,roughness:.72}));
    return mats.get(color);
  }
  let scene,key,panels,slab;
  const V=(x,y,z)=>new T.Vector3(x,z,y);
  function mesh(geo,x,y,z,w,d,h,color,parent=scene){
    const m=new T.Mesh(geo,material(color));
    m.position.set(x,z,y);m.scale.set(w,h,d);m.castShadow=true;m.receiveShadow=true;
    parent.add(m);return m;
  }
  const box=(...a)=>mesh(unit,...a);
  function build(){
    scene=new T.Scene();panels=[];
    const {size:[X,Y,Z],alpha}=data.cfg;
    const sun=new T.DirectionalLight(0xffedcf,2.2);
    sun.position.set(X*.6,10,Y*.8);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-13,right:13,top:13,bottom:-13});
    sun.shadow.mapSize.set(1024,1024);
    scene.add(new T.HemisphereLight(0xe5f4ff,0x998377,1.95),sun);
    if(!isCustom())box(X/2,Y/2,-.09,X,Y,.16,0x273950);
    slab?.dispose();
    if(isCustom()){
      const geom=planGeometry();
      slab=new T.ShapeGeometry(new T.Shape(geom.points.map(([x,y])=>new T.Vector2(x,-y))));
      mesh(slab,0,0,0,1,1,1,alpha[4]>.3?0x607681:0xbf946e).rotation.x=-Math.PI/2;
      // Cut each plank seam at the polygon intersections.
      if(alpha[4]<=.3)for(let y=.22;y<Y;y+=.22){
        const cuts=geom.edges.filter(e=>!e.post&&(e.a[1]>y)!==(e.b[1]>y))
          .map(({a,b})=>a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1])).sort((a,b)=>a-b);
        for(let i=1;i<cuts.length;i+=2){
          box((cuts[i-1]+cuts[i])/2,y,.001,cuts[i]-cuts[i-1],.009,.002,0x957456);
        }
      }
      for(const {a,b,len,normal,open,wall,post} of geom.edges){
        if(post)continue;
        const panel=new T.Group();
        scene.add(panel);
        panel.position.copy(V((a[0]+b[0])/2,(a[1]+b[1])/2,0));
        panel.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
        const base=box((a[0]+b[0])/2,(a[1]+b[1])/2,-.075,len,.045,.15,open?0x41cdb0:0x273950);
        base.rotation.y=panel.rotation.y;
        box(0,0,.025,len,.1,.05,open?0x4bcab1:0x465267,panel);
        if(open)continue;
        box(0,0,Z/2,len,.08,Z,alpha[wall]>.4?0x53657c:0xd2dce5,panel);
        if(alpha[wall]>.4)for(let t=.15;t<len;t+=.28)box(t-len/2,0,Z*.56,.24,.11,Z*.7,0x32465e,panel);
        box(0,0,Z,len,.1,.045,0x657891,panel);
        panel.userData.normal=normal;panels.push(panel);
      }
      for(const [[x,y]] of geom.posts)box(x+.2,y+.2,Z/2,.4,.4,Z,0x8899ab);
    }else{
    const woods=[0xb38a65,0xb58f6c,0xbd9671,0xc8a27c];
    for(let j=0;j<Math.ceil(Y/.22);j++){
      const d=Math.min(.22,Y-j*.22);
      box(X/2,j*.22+d/2,-.008,X,d-.003,.016,alpha[4]===.18?woods[j%4]:alpha[4]>.3?0x607681:0x9caab3);
    }
    if(design.pov){
      const ceiling=box(X/2,Y/2,Z+.045,X,Y,.09,0xe7e6de);
      ceiling.castShadow=false;
      for(const side of [.14,.86]){
        const strip=box(X/2,Y*side,Z-.015,X*.82,.05,.03,0xfff4d7);
        strip.material.emissive.setHex(0xfff6d7);
      }
    }
    for(let j=0;j<4;j++){
      const wall=new T.Group(), len=j<2?Y:X;
      wall.position.copy(V(j<2?j*X:X/2,j<2?Y/2:(j-2)*Y,0));
      wall.rotation.y=j<2?Math.PI/2:0;scene.add(wall);panels.push(wall);
      const color=alpha[j]>.4?0x465b70:alpha[j]===.18?0xb69172:alpha[j]===.1?0x8dbaca:0xb4c4cc;
      box(0,0,Z/2,len,.055,Z,color,wall);
      box(0,0,.06,len,.09,.12,0x445167,wall);
      box(0,0,Z,len,.075,.04,0xc5eee8,wall);
      // Decorative trim is visual only. Surface absorption is set by the editor.
      if(alpha[j]===.28||alpha[j]===.18){
        for(const sign of [-1,1]){
          for(let n=0;n<6;n++)
            box(sign*(len/2-.08-.085*n),0,Z/2,.051,.114,Z-.05,n%2?0x785742:0x9e7559,wall);
          const strip=box(sign*(len/2-.63),0,Z*.55,.028,.09,Z*.64,0xffe6b4,wall);
          strip.material.emissive.setHex(0xe6a356);
        }
        box(0,0,Z-.14,len,.082,.065,0x394453,wall);
        if(j===0){
          for(const sign of [-1,0,1]){
            const size=len*.13;
            box(sign*size*1.12,0,Z*.57,size,.09,Z*.36,0x26394c,wall);
            for(let t=0;t<9;t++){
              const h=.08+Math.abs(Math.cos((t+sign*9)*1.12))*.38;
              box(sign*size*1.12+size*(t-4)/10,0,Z*.57,size*.046,.11,h,sign?0x6ab9b8:0xe7ba80,wall);
            }
          }
        }
      }
      if(alpha[j]>.4)for(let t=.15;t<len;t+=.28)box(t-len/2,0,Z*.57,.24,.105,Z*.7,0x32465e,wall);
    }
    }
    for(const o of design.items){
      const [, ,w,d,h]=catalog[o.type],group=new T.Group();
      group.position.copy(V(o.x,o.y,0));group.rotation.y=o.turn?Math.PI/2:0;scene.add(group);
      const part=(...args)=>box(...args,group);
      if(o.type===0){
        part(0,0,h,w,d,.065,0xe9be90);
        for(const x of [-.54,.54])for(const y of [-.24,.24])part(x,y,h/2,.05,.05,h,0x293946);
      }else if(o.type===1){
        part(0,0,.23,w,d,.42,0x307772);part(0,-.32,.56,w,.18,.58,0x418982);
        for(const x of [-.75,.75])part(x,0,.5,.2,.8,.29,0x438680);
        for(const x of [-.32,.32])part(x,.06,.45,.61,.55,.09,0x69a59b);
      }else if(o.type===2){
        part(0,0,.2,w,d,.4,0x644d40);part(0,0,.47,w,d,.16,0xf1e9de);
        part(0,.26,.56,w,1.42,.07,0x869dc1);
        for(const x of [-.35,.35])part(x,-.73,.6,.58,.32,.13,0xfff8eb);
      }else if(o.type===3){
        part(0,0,1.35,w,.11,h,0xf2eee7);
        for(const x of [-.33,.33])part(x,0,1.35,.61,.13,h-.12,0x76b7cf);
      }else if(o.type===9){
        part(0,0,.012,w,d,.024,0x366a78);
        for(const sign of [-1,1])part(sign*(w/2-.06),0,.026,.025,d,.004,0xf5c190);
      }else if(o.type===8){
        part(0,0,h/2,w,d*.68,h,0x553a2c);
        for(let k=0;k<5;k++)for(let j=0;j<10;j++)
          part((j-4.5)*.115,0,.2+.37*k,.095,d,.19+.045*((j+k)%4),[0x72b6ae,0xe3b687,0xefdacc,0x4e5b73][(j+3*k)%4]);
      }else if(o.type===6){
        for(let j=0;j<13;j++)part((j-6)*w/13,0,1.26,w/14,.045+.022*(j*j%7),h,j%2?0xb07743:0xdea765);
      }else if(o.type===5||o.type===7){
        const z=o.type===5?1.25:h/2;
        part(0,0,z,w,d,h,0x22334b);
        part(0,0,z,w-.06,d+.02,h-.06,o.type===5?0x499288:0x4c5974);
      }else for(let i=0;i<20;i++)part(-.76+.08*i,0,h/2,.08,.15,h,i%2?0x926449:0xbf875f);
    }
    const {pair,p}=layout();
    pair.forEach(([x,y,z],i)=>{
      const group=new T.Group();group.position.copy(V(x,y,z));group.rotation.y=(i?-1:1)*stage.toe*Math.PI/180;scene.add(group);
      const dark=0x152137;
      box(0,0,-z+.025,.39,.39,.05,dark,group);
      box(0,0,-z/2,.06,.06,z,dark,group);
      box(0,0,0,.33,.35,.56,0x273345,group);
      box(.169,0,0,.01,.33,.54,0x101a27,group);
      for(const [height,radius] of [[-.075,.128],[.14,.055]]){
        for(const [n,color] of [[1,0x768698],[.87,0x101625],[.58,0x364558],[.31,0x080f1a]])
          mesh(round,.19-n*.012,0,height,radius*n,radius*n,.012,color,group).rotation.z=Math.PI/2;
      }
      box(.18,0,-.25,.01,.16,.014,i?0xffab53:0x53ffe0,group);
    });
    if(stage.sub.on){
      const x=stage.sub.x*data.cfg.size[0],y=stage.sub.y*data.cfg.size[1];
      box(x,y,.24,.45,.45,.48,0x283544);
      mesh(round,x+.23,y,.24,.17,.17,.02,0x101522).rotation.z=Math.PI/2;
    }
    if(!design.pov){
      const [x,y,z]=p;
      box(x,y,.45,.5,.52,.13,0xc37146);
      box(x+.22,y,.67,.09,.52,.46,0xc37146);
      for(const a of [-.17,.17])for(const b of [-.18,.18])box(x+a,y+b,.21,.04,.04,.42,0x292d3c);
      mesh(ball,x,y,z,.115,.105,.143,0xe1af86);
    }
    if(design.grid){
      for(let i=0;i<18;i++)for(let j=0;j<13;j++){
        const x=X*(i+.5)/18,y=Y*(j+.5)/13;
        if(isCustom()&&!inRoom([x,y]))continue;
        const v=clamp((fieldAt(x,y)+24)/30,0,1);
        const point=mesh(ball,x,y,p[2],.027+.035*v,.027+.035*v,.027+.035*v,
          [0x475cdf,0x468ee9,0x60c7fa,0x64e2ba,0xe7da77,0xff9750,0xff5346][Math.round(6*v)]);
        point.castShadow=false;
      }
    }
    return sun;
  }
  let sun;
  return ({w,h,g,k,b,c,u,v})=>{
    const {size:[X,Y,Z],alpha}=data.cfg,{p,pair}=layout();
    const next=JSON.stringify([design.plan,X,Y,Z,alpha,p,pair,stage.toe,stage.sub,design.items,design.pov,design.grid,design.grid&&[design.freq,stage.pattern,stage.solo,design.treated]]);
    if(next!==key){
      sun?.shadow.map?.dispose();
      sun=build();key=next;
    }
    if(!w||!h)return;
    // Draw at the density of the screen. Two device pixels per CSS pixel are enough.
    const density=Math.min(2,Math.max(1,devicePixelRatio)),W=Math.round(w*density),H=Math.round(h*density);
    if(canvas.width!==W||canvas.height!==H)renderer.setSize(W,H,false);
    let cam;
    if(design.pov){
      cam=new T.PerspectiveCamera(76,w/h,.025,60);
      cam.position.copy(V(...p));
      const t=stage.yaw*Math.PI/180;
      cam.lookAt(V(p[0]-Math.cos(t),p[1]-Math.sin(t),p[2]-.045));
      panels.forEach(m=>m.visible=true);
    }else{
      cam=new T.OrthographicCamera((-w/2-panX)/k,(w/2-panX)/k,(h/2+panY)/k,(-h/2+panY)/k,.01,80);
      const center=V(X/2,Y/2,Z/2);
      cam.position.copy(center).add(V(30*b*u,30*c*u,30*v));cam.lookAt(center);
      // A wall seen exactly from its edge hides nothing and shows nothing. Leave it out.
      panels.forEach((m,i)=>m.visible=(m.userData.normal?m.userData.normal[0]*b+m.userData.normal[1]*c:[b,-b,c,-c][i])>1e-6);
    }
    if(design.pov)cam.fov=Math.max(76,Math.min(110,76*h/w));
    cam.updateProjectionMatrix();
    renderer.render(scene,cam);g.drawImage(canvas,0,0,w,h);
  };
}
