// Local files and privacy modes may deny storage. Preferences are optional.
const preferences = {
  getItem(key) {
    try { return localStorage.getItem(key); }
    catch { return null; }
  },
  setItem(key, value) {
    try { localStorage.setItem(key, value); }
    catch { /* Keep the selection for this tab only. */ }
  },
};
const offlineHelp = "저장한 HTML 파일을 데스크톱 Chrome에서 열고 웹 워커 사용을 허용해 주세요.";
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
let panX = 0,
  panY = 0,
  panning = false,
  savedRoom,
  lastUpdate = 0;
let az = 0.58,
  tilt = 0.58,
  zoom = 1,
  light = document.body.classList.contains("light"),
  sourceXY,
  base,
  edited = typeof offlineData !== "undefined",
  preview,
  revision = 0,
  timer;
const materials = [
  ["콘크리트", 0.05],
  ["유리", 0.1],
  ["목재", 0.18],
  ["석고", 0.28],
  ["카펫", 0.45],
  ["커튼", 0.55],
  ["흡음 패널", 0.8],
];
function camera() {
  const reverse=$("reverseTouch");
  reverse.checked=preferences.getItem("reverseTouch")==="true";
  reverse.onchange=()=>preferences.setItem("reverseTouch",String(reverse.checked));
  const el = $("map"),
    touches = new Map();
  let start, last, pinch, moved;
  function panMode(on) {
    panning = on;
    $("pan").classList.toggle("on", on);
    $("pan").setAttribute("aria-pressed", String(on));
    el.dataset.mode = on ? "pan" : "default";
  }
  function scale(v) {
    zoom = clamp(v, 0.55, 3);
    mapView();
  }
  $("pan").onclick = () => {
    panMode(!panning);
  };
  $("heat").onchange = () => mapView();
  $("plus").onclick = () => scale(zoom * 1.2);
  $("minus").onclick = () => scale(zoom / 1.2);
  $("home").onclick = () => {
    design.pov=false;$("pov").classList.remove("on");
    panMode(false);
    $("spin").classList.remove("on");
    az = 0.58;
    tilt = 0.58;
    panX = panY = 0;
    scale(1);
  };
  el.onwheel = (e) => {
    if (asking()) return;
    e.preventDefault();
    scale(zoom * Math.exp(-e.deltaY * 0.001));
  };
  function pair() {
    const [a, b] = touches.values();
    const r = el.getBoundingClientRect();
    return {
      span: Math.max(1, Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY)),
      x: (a.clientX+b.clientX-r.left-r.right)/2,
      y: (a.clientY+b.clientY-r.top-r.bottom)/2,
    };
  }
  el.oncontextmenu = (e) => { if (iso) e.preventDefault(); };
  // One finger moving up or down scrolls the page. Two fingers, and a finger on
  // something that can be moved, belong to the drawing.
  const held = () => start && !start.wait;
  for (const type of ["touchstart", "touchmove"])
    el.addEventListener(type, (e) => {
      if (!asking() && (e.touches.length > 1 || held()) && e.cancelable) e.preventDefault();
    }, { passive: false });
  el.onpointerdown = (e) => {
    if (asking()) return;
    if (!sourceXY || touches.size >= 2 || e.button>2 || (!iso && e.button!==0)) return;
    $("spin").classList.remove("on");
    el.setPointerCapture(e.pointerId);
    touches.set(e.pointerId, e);
    if (touches.size === 2) {
      start = null;
      pinch = pair();
      return;
    }
    // Touch orbit never moves the speaker. Use the plan for placement.
    const touch = e.pointerType === "touch";
    const dx = e.offsetX - sourceXY[0], dy = e.offsetY - sourceXY[1];
    if(spatial() && !iso && !panning && !e.shiftKey){
      const hits=stage.view.map(([x,y],i)=>({i,x:e.offsetX-x,y:e.offsetY-y}))
        .sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y));
      const hit=hits[0];
      if(hit && Math.hypot(hit.x,hit.y)<(touch?23:15)){
        start={mode:"place",...hit,threshold:touch?6:3};
        last=e; moved=false;return;
      }
    }
    if(spatial()&&!iso&&!panning&&!e.shiftKey){
      const item=itemHit(e.offsetX,e.offsetY);
      if(item){start=item;last=e;moved=false;report();mapView();return}
    }
    const speaker = !spatial() && (!touch || !iso) && Math.hypot(dx,dy) < (touch ? 24 : 19);
    const mode = panning || e.shiftKey || e.button!==0 ? "pan" : speaker ? "speaker" : iso ? "orbit" : "seat";
    start = { mode, dx, dy, sign:touch && reverse.checked ? 1 : -1, threshold: touch ? 8 : 3,
      wait: touch && ["orbit","seat"].includes(mode) };
    last = e;
    moved = false;
  };
  el.onpointermove = (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, e);
    if (touches.size === 2) {
      const next = pair();
      const z = clamp(zoom * next.span / pinch.span, 0.55, 3);
      panX = next.x + (panX - pinch.x) * z / zoom;
      panY = next.y + (panY - pinch.y) * z / zoom;
      pinch = next;
      scale(z);
      return;
    }
    if (!start) return;
    const dx = e.clientX - last.clientX, dy = e.clientY - last.clientY;
    if (!moved && Math.hypot(dx, dy) < start.threshold) return;
    if (!moved && start.wait && Math.abs(dx) <= Math.abs(dy)) return;
    moved = true;
    last = e;
    if(start.mode==="item"){
      const [x,y]=sourceXY.floorInverse(e.offsetX,e.offsetY,0);
      fitItem(start.o,x+start.dx,y+start.dy);
      design.compare=null;design.matched=false;design.blocked=false;refreshStage();
    }else if(spatial()&&design.pov){
      if(start.mode==="pan")return;
      stage.yaw=Math.round((stage.yaw+start.sign*dx*.45+540)%360-180);refreshStage();
    }else if (start.mode === "pan") {
      panX += dx;
      panY += dy;
      mapView();
    } else if (start.mode === "orbit") {
      // The near edge follows the finger. Plan and pan already use screen coordinates.
      az += start.sign * dx * 0.009;
      tilt = clamp(tilt + dy * 0.007, 0.1, 1.55);
      mapView();
    } else if (start.mode === "place") {
      place(start.i,...sourceXY.floorInverse(e.offsetX-start.x,e.offsetY-start.y,0));
    } else if (start.mode === "seat") pick(e);
    else {
      const [x, y] = sourceXY.inverse(e.offsetX-start.dx, e.offsetY-start.dy, data.cfg.speaker[2]);
      $("sx").value = x;
      $("sy").value = y;
      edit();
    }
  };
  function finish(e) {
    if (!touches.delete(e.pointerId)) return;
    if (e.type === "pointerup" && start && !moved &&
        ["seat","orbit"].includes(start.mode) &&
        Math.hypot(e.clientX-last.clientX,e.clientY-last.clientY) < start.threshold)
      pick(e);
    start = null;
  }
  el.onpointerup = el.onpointercancel = el.onlostpointercapture = finish;
}
function mapView(time = -1) {
  const { w, h, g, path, text } = frame("map"),
    { rows, cfg, ab } = data,
    [X, Y, Z] = cfg.size;
  if (asking()) frameQuestion(w, h);
  const { p, s, paths } = geometry(seat);
  const c = iso ? Math.cos(az) : 1,
    b = iso ? Math.sin(az) : 0,
    v = iso ? Math.sin(tilt) : 1,
    u = iso ? Math.cos(tilt) : 0;
  // Use a fixed fit for every bearing, including a desktop mouse orbit.
  const k = zoom * Math.min((w - (iso ? 46 : 80)) / (iso ? Math.hypot(X,Y) : X),
    (h - (iso ? 34 : 64)) / (iso ? Math.hypot(X,Y,Z) : Y));
  const P = ([x, y, z = 0]) => [
    panX + w / 2 + k * ((x - X / 2) * c - (y - Y / 2) * b),
    panY +
      h / 2 +
      k * ((x - X / 2) * b * v + (y - Y / 2) * c * v - (z - Z / 2) * u),
  ];
  sourceXY = P(s);
  sourceXY.floorInverse = sourceXY.inverse = (x, y, z) => {
    const a = (x - panX - w / 2) / k,
      d = ((y - panY - h / 2) / k + (z - Z / 2) * u) / v;
    return [X / 2 + c * a + b * d, Y / 2 - b * a + c * d];
  };
  $("zoom").textContent = Math.round(100 * zoom) + "%";
  const face = (pts, ...args) => path(pts.map(P), ...args);
  const rect = (x, y, r, t, z = 0) => [
    [x, y, z],
    [r, y, z],
    [r, t, z],
    [x, t, z],
    [x, y, z],
  ];
  const ink = light ? "#304a63" : "#adc9ed",
    grid = light ? "#58789330" : "#9fceff24";
  const dot = (pt, r, color) => {
    g.beginPath();
    g.arc(...P(pt), r, 0, 7);
    g.fillStyle = color;
    g.fill();
  };
  const floor = rect(0, 0, X, Y);
  if (iso)
    for (let i = 0; i < 4; i++) {
      const a = floor[i],
        d = floor[i + 1];
      face(
        [a, d, [...d, -0.1], [...a, -0.1]],
        i % 2 ? "#566d85" : "#34475d",
        true,
      );
    }
  g.shadowColor = "#06153955";
  g.shadowBlur = 24;
  g.shadowOffsetY = 14;
  face(floor, light ? "#cbdce6" : "#253750", true);
  g.shadowBlur = 0;
  g.shadowOffsetY = 0;
  if (iso) {
    for (const j of [0, 1]) {
      const end = (j ? c : b) < 0,
        a = end ? cfg.size[j] : 0,
        L = cfg.size[1 - j];
      const q = (d, z) => (j ? [d, a, z] : [a, d, z]);
      const wall = [q(0, 0), q(L, 0), q(L, Z), q(0, Z), q(0, 0)];
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, light ? "#ffffff" : "#364f71");
      grad.addColorStop(1, light ? "#b9d1df" : "#111b2f");
      face(wall, grad, true);
      face(wall, grid);
      const alpha = cfg.alpha[2 * j + Number(end)];
      const panel = (x, y, r, t, col) =>
        face([q(x, y), q(r, y), q(r, t), q(x, t)], col, true);
      // Material details are visual cues. The solver uses a single broadband coefficient.
      if (alpha === 0.1) {
        panel(0, 0, L, Z, "#59bee854");
        for (let i = 0; i < L; i += 1.2) {
          panel(i, 0, i + 0.045, Z, "#304860");
          face(
            [
              q(i + 0.1, 0.05),
              q(Math.min(i + 0.4, L), 0.05),
              q(Math.min(i + 1.15, L), Z),
              q(Math.min(i + 0.85, L), Z),
            ],
            "#ffffff36",
            true,
          );
        }
      } else if (alpha === 0.55 || alpha === 0.18) {
        for (let i = 0; i < L; i += 0.1) {
          const fold = alpha === 0.55;
          panel(i, 0, Math.min(i + 0.1, L), Z, fold ? "#374776" : "#9a684c");
          panel(i, 0, Math.min(i + 0.065, L), Z, fold ? "#6776a3" : "#d09c71");
          panel(i, 0, Math.min(i + 0.022, L), Z, "#ffffff33");
        }
      } else if (alpha === 0.8) {
        const n = Math.ceil(L / 0.65);
        for (let j = 0; j < n; j++)
          for (let r = 0; r < 2; r++) {
            const a = (j * L) / n + 0.04,
              t = ((j + 1) * L) / n - 0.04,
              z = 0.24 + (r * (Z - 0.4)) / 2,
              H = z + (Z - 0.4) / 2 - 0.1;
            panel(a - 0.025, z - 0.045, t + 0.025, H, "#10223680");
            panel(a, z, t, H, light ? "#648298" : "#203042");
            panel(a, H - 0.024, t, H, "#b6e3ec99");
            for (let d = a + 0.04; d < t; d += 0.045)
              panel(d, z, d + 0.01, H, "#00000022");
          }
      } else {
        for (let i = 0; i < L; i += 1) panel(i, 0, i + 0.012, Z, grid);
        for (let z = 0.8; z < Z; z += 0.8) panel(0, z, L, z + 0.012, grid);
        if (alpha === 0.05) panel(0, 0, L, Z, "#67707966");
      }
      panel(0, 0, L, 0.085, "#26354c");
      panel(0, Z - 0.04, L, Z, "#b5ecec");
    }
  }
  const heat = !spatial() && $("heat").checked;
  $("legend").style.visibility = heat ? "visible" : "hidden";
  if (!heat) {
    const wood = cfg.alpha[4] === 0.18;
    face(
      floor,
      wood
        ? "#c59b70"
        : cfg.alpha[4] === 0.45
          ? "#75859b"
          : light
            ? "#c7d3de"
            : "#405872",
      true,
    );
    if (wood)
      for (let i = 0; i < Y; i += 0.18) {
        for (let x = -((Math.round(i / 0.18) % 3) * 0.44); x < X; x += 1.32) {
          const l = Math.max(0, x),
            r = Math.min(x + 1.32, X);
          face(
            rect(l, i, r, Math.min(Y, i + 0.18)),
            Math.sin(x * 63 + i * 32) > 0 ? "#fff1d827" : "#522f2417",
            true,
          );
          face(
            [
              [l, i],
              [l, Math.min(Y, i + 0.18)],
            ],
            grid,
          );
        }
      }
    for (let y = 0; y < Y; y += wood ? 0.18 : 0.5)
      face(
        [
          [0, y],
          [X, y],
        ],
        "#26364640",
      );
    for (let x = 0; !wood && x < X; x += 0.5)
      face(
        [
          [x, 0],
          [x, Y],
        ],
        "#26364635",
      );
  }
  const palette = [
    "#4c51ae",
    "#397fca",
    "#19b5b2",
    "#8bd7b6",
    "#ffcf72",
    "#f57853",
  ];
  const min = rows[ab[1]][2],
    max = rows[ab[0]][2];
  targets = rows.map(([x, y, val]) => {
    const f = (5 * (val - min)) / (max - min || 1),
      j = Math.min(4, Math.floor(f));
    if (heat)
      face(
        rect(x - 0.1, y - 0.1, x + 0.1, y + 0.1),
        "color-mix(in srgb," +
          palette[j] +
          " " +
          100 * (1 - f + j) +
          "%," +
          palette[j + 1] +
          ")",
        true,
      );
    return P([x, y]);
  });
  face(floor, ink);
  if (iso) {
    face(rect(0, 0, X, Y, Z), grid);
    for (const [x, y] of floor.slice(0, 4))
      face(
        [
          [x, y],
          [x, y, Z],
        ],
        grid,
      );
  }
  // Furniture is an orientation aid, outside the acoustic model.
  function furniture(point, isSource, direction) {
    const [x, y, z] = point;
    const angle = direction ?? Math.atan2(p[1] - s[1], p[0] - s[0]);
    const C = Math.cos(angle),
      S = Math.sin(angle);
    const world = (a, d, h) => [x + C * a - S * d, y + S * a + C * d, h];
    function box(a, d, h, length, width, height, colors) {
      const low = rect(a, d, a + length, d + width, h).map((t) => world(...t));
      const high = low.map(([x, y]) => [x, y, h + height]);
      const depths = low.map(([x, y]) => x * b + y * c);
      for (const i of [0, 1, 2, 3]) {
        if (
          depths[i] + depths[i + 1] <
          depths[(i + 2) % 4] + depths[(i + 3) % 4]
        )
          continue;
        face([low[i], low[i + 1], high[i + 1], high[i]], colors[i % 2], true);
      }
      face(high, colors[2], true);
      face(high, "#ffffff70");
    }
    const steel = ["#344259", "#132135", "#51677a"];
    const fabric = ["#ae5234", "#db7747", "#ffc078"];
    const shadow = Array.from({ length: 36 }, (_, i) =>
      world(
        0.41 * Math.cos((i * Math.PI) / 18),
        0.34 * Math.sin((i * Math.PI) / 18),
        0,
      ),
    );
    face(shadow, "#10223f38", true);
    if (isSource) {
      box(-0.18, -0.18, 0, 0.36, 0.36, 0.04, steel);
      box(-0.035, -0.035, 0.04, 0.07, 0.07, Math.max(0.01, z - 0.32), steel);
      box(-0.16, -0.18, Math.max(0, z - 0.28), 0.32, 0.36, 0.56, steel);
      if (C * b + S * c > 0) {
        for (const [h, r] of [
          [z - 0.065, 0.125],
          [z + 0.14, 0.052],
        ]) {
          for (const [ratio, color] of [
            [1, "#080e16"],
            [0.73, "#53697c"],
            [0.38, "#111827"],
          ]) {
            face(
              Array.from({ length: 36 }, (_, i) =>
                world(
                  0.16,
                  ratio * r * Math.cos((i * Math.PI) / 18),
                  h + ratio * r * Math.sin((i * Math.PI) / 18),
                ),
              ),
              color,
              true,
            );
          }
        }
      }
    } else {
      for (const a of [-0.2, 0.17])
        for (const d of [-0.21, 0.17]) box(a, d, 0, 0.045, 0.045, 0.42, steel);
      box(-0.27, -0.27, 0.41, 0.54, 0.54, 0.12, fabric);
      box(0.19, -0.27, 0.53, 0.08, 0.54, 0.43, fabric);
    }
  }
  if (iso && !spatial()) {
    furniture(s, true);
    furniture(p, false);
  }
  const ray = (pts, color, thick, dash) => {
    face(pts, "#13244055", false, thick + 1.5, dash);
    face(pts, color, false, thick, dash);
    let left = time * 0.343;
    for (let i = 1; left >= 0 && i < pts.length; i++) {
      const a = pts[i - 1],
        d = a.map((v, j) => pts[i][j] - v),
        m = Math.hypot(...d);
      if (left <= m) {
        const pt = a.map((v, j) => v + (d[j] * left) / m);
        dot(pt, 10, "#fffffe66");
        dot(pt, 4, "white");
        break;
      }
      left -= m;
    }
  };
  if(spatial()){
    if(!iso)planLayer({P,face,g,text});
    let rendered=false;
    if(iso && viewport!==false){
      g.clearRect(0,0,w,h);
      rendered=renderRoom({w,h,g,k,b,c,u,v});
      if(!rendered){
        design.pov=false;$("pov").disabled=true;
        face(floor,light?"#becfd8":"#354760",true);

      }
      if(design.pov){
        // On a PC the slider with the same angle lies over this place.
        if(!matchMedia("(min-width: 981px) and (min-height: 560px)").matches)
          text(words("좌우로 끌어 고개 돌리기","Drag to turn your head")+"  ·  "+stage.yaw+"°",w/2,h-18,"#fff");
        return;
      }
    }
    if(time>=0){
      const r=time*.343;
      for(const [index,s] of layout().pair.entries()){
        if(stage.solo!=="both"&&stage.solo!=="LR"[index])continue;
        for(let j=0;j<3;j++){
          const ring=Array.from({length:81},(_,n)=>{
            const a=n*Math.PI/40,q=s.slice();
            q[j]+=r*Math.cos(a);q[(j+1)%3]+=r*Math.sin(a);return q;
          });
          for(let n=1;n<ring.length;n++)if([ring[n-1],ring[n]].every(q=>q.every((x,i)=>x>=0&&x<=cfg.size[i])))face([ring[n-1],ring[n]],mint,false,1.5);
        }
      }
    }
    if(iso&&viewport===false){
      planLayer({P,face,g,text});
      text("Canvas 2D",w-50,18,gray);
    }
    if(isCustom()&&!rendered){
      g.clearRect(0,0,w,h);
      const geom=planGeometry();
      face(geom.points.map(q=>[...q,0]),light?"#cedee5":"#314967",true);
      for(const {a,b,post,open} of geom.edges){
        const z=iso&&!open?cfg.size[2]:0;
        if(z)face([[...a,0],[...b,0],[...b,z],[...a,z]],post?"#8392a8":"#83abdd44",true);
        face([[...a,0],[...b,0]],open?mint:gray,false,3,open?[6,6]:[]);
      }
      if(!iso)planLayer({P,face,g,text});
    }
    drawStage({g,P,face,dot,text,ray,furniture:rendered?()=>{}:furniture});
    plotChecks(P,g,text);
  } else {
  if ($("rays").checked)
    for (const { j, bounce } of paths) {
      if (!iso && j === 2) continue;
      ray([s, bounce, p], light ? "#234868bb" : "#def6ffff", 1.25, [5, 5]);
      dot(bounce, 3, "white");
    }
  ray([s, p], "#fff", 2.6, []);
  for (const [point, label, color] of [
    [s, "S", "#74f7d8"],
    [p, seat === pins[0] ? "A" : seat === pins[1] ? "B" : "L", "#ffd27a"],
  ]) {
    const foot = point.slice(0, 2);
    if (iso && heat) {
      dot(foot, 5, color);
    }
    if (iso) {
      const [x, y] = P(point);
      const offset =
        point === s ? Math.max(22, k * u * 0.4) : Math.max(19, k * u * 0.16);
      path(
        [
          [x, y],
          [x, y - offset],
        ],
        ink,
      );
      if (point === s) {
        sourceXY[1] -= offset;
        const invert = sourceXY.inverse;
        sourceXY.inverse = (a, d, z) => invert(a, d + offset, z);
      }
      g.beginPath();
      g.arc(x, y - offset, 11, 0, 7);
      g.fillStyle = color;
      g.fill();
      text(label, x, y - offset + 4, "#061426");
      continue;
    }
    dot(point, 21, color + "44");
    dot(point, 15, "#10243d");
    dot(point, 12, color);
    const [x, y] = P(point);
    text(label, x, y + 4, "#061426");
  }
  }
  if (time >= 0) text(time.toFixed(1) + " ms", 12, 22, ink, "left");
  // On a PC the camera row and the head slider lie over the lower edge.
  const floorEnd = !asking() && desktopView.matches
    ? $("camera").getBoundingClientRect().top - $("map").getBoundingClientRect().top - 10 : h - 6;
  if (!asking()) for (const [pt, value] of [
    [[X / 2, iso && c >= 0 ? Y : 0], X],
    [[!iso || b >= 0 ? X : 0, Y / 2], Y],
  ]) {
    // Just outside the edge, clear of the floor and of the camera buttons.
    const [x, y] = P(pt), [mx, my] = P([X / 2, Y / 2]), far = Math.hypot(x - mx, y - my) || 1,
      dx = (x - mx) / far, dy = (y - my) / far;
    const at = [clamp(x + dx * (iso ? 28 : 20), 20, w - 20), clamp(y + dy * (iso ? 28 : 11) + (iso ? 8 : 5), 14, floorEnd)];
    // An outline keeps the figure readable where the room fills the drawing.
    g.font = "500 14px system-ui"; g.textAlign = "center"; g.lineJoin = "round"; g.lineWidth = 4;
    g.strokeStyle = light ? "#eef3f5" : "#17272e"; g.strokeText(value + " m", ...at);
    text(value + " m", ...at, ink);
  }
}
const ids = ["widthM", "depthM", "heightM", "sx", "sy", "sz", "ear"];
function controls() {
  base = structuredClone(data);
  $("focus").onclick = () => {
    document.body.classList.toggle("wide");
    $("focus").classList.toggle("on");
    mapView();
    chart();
  };
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("wide"))
      $("focus").click();
  });
  new ResizeObserver(() => {
    if (seat != null) mapView();
  }).observe($("map"));
  $("spin").onclick = () => {
    $("spin").classList.toggle("on");
    let prev = performance.now();
    function orbit(t) {
      if (!$("spin").classList.contains("on")) return;
      if (!iso) {
        $("spin").classList.remove("on");
        return;
      }
      az += Math.min(t - prev, 60) * 0.00032;
      prev = t;
      mapView();
      requestAnimationFrame(orbit);
    }
    if ($("spin").classList.contains("on")) requestAnimationFrame(orbit);
  };
  ids.forEach((id, i) => {
    const [name, min, max, step] = [
      ["앞뒤 길이", 3, 10, 0.2],
      ["좌우 폭", 3, 9, 0.2],
      ["높이", 2.2, 5, 0.1],
      ["X", 0.2, 10, 0.1],
      ["Y", 0.2, 9, 0.1],
      ["Z", 0.2, 5, 0.1],
      ["귀 높이", 0.6, 2, 0.05],
    ][i];
    $(i < 3 ? "dims" : "speaker").insertAdjacentHTML(
      "beforeend",
      "<label>" +
        name +
        '<input type="range" id="' +
        id +
        '" min="' +
        min +
        '" max="' +
        max +
        '" step="' +
        step +
        '"><output id="' +
        id +
        'V"></output></label>',
    );
    $(id).oninput = edit;
  });
  ["앞쪽", "뒤쪽", "오른쪽", "왼쪽", "바닥", "천장"].forEach((name, j) => {
    $("surfaces").insertAdjacentHTML(
      "beforeend",
      "<label>" +
        name +
        '<select id="mat' +
        j +
        '">' +
        materials
          .map(
            ([s, a]) =>
              '<option value="' + a + '">' + s + " · " + a + "</option>",
          )
          .join("") +
        "</select></label>",
    );
    $("mat" + j).onchange = edit;
  });
  $("preset").onchange = () => preset($("preset").value);
  $("restore").onclick = () => {design.plan=emptyPlan();design.items=[];design.treated=true;stage.heights=[null,null];stage.earZ=null;stage.pattern=.28;stage.sub.on=false;design.selected=-1;design.compare=null;preset("0"); if(spatial()) resetPair()};
  $("storeRoom").onclick = () => {
    savedRoom = snapshot();
    $("swap").disabled = false;
    $("storeRoom").textContent = "다시 기억";
  };
  $("swap").onclick = () => {
    const old = savedRoom;
    savedRoom = snapshot();
    applyRoom(old);
  };
  $("theme").onclick = () => {
    theme(!light);
    preferences.setItem("mode", light ? "light" : "dark");
  };
  theme(preferences.getItem("mode") !== "dark");
  camera();
  sync(data.cfg);
}
function snapshot() {
  return {
    items:structuredClone(design.items),
    plan:structuredClone(design.plan),rig:structuredClone({...snapshotRig(),yaw:stage.yaw,sub:stage.sub}),treated:design.treated,
    cfg: structuredClone(data.cfg),
    coords: [seat, ...pins].map((i) => data.rows[i].slice(0, 2)),
    preset: $("preset").value,
  };
}
function applyRoom(old) {
  design.plan=old.plan;design.items=old.items;design.selected=-1;design.compare=null;
  Object.assign(stage,old.rig);design.treated=old.treated;
  sync(old.cfg);
  edit(old.coords);
  $("preset").value = old.preset;
}
// The room stays with this tab, so a reload brings it back. The seat pressed on the first screen does not.
function keepRoom() {
  const room = ({ cfg, plan, items }) => JSON.stringify([cfg, plan, items]);
  const first = snapshot();
  try {
    const saved = JSON.parse(sessionStorage.getItem("room"));
    if (saved) applyRoom(saved);
  } catch { /* Start with the default room. */ }
  addEventListener("pagehide", () => {
    const now = snapshot();
    try {
      if (JSON.stringify(now) === JSON.stringify(first) || (asking() && room(now) === room(first)))
        sessionStorage.removeItem("room");
      else sessionStorage.setItem("room", JSON.stringify(now));
    } catch { /* Storage may be denied. */ }
  });
}
function theme(value) {
  light = value;
  document.body.classList.toggle("light", light);
  $("theme").textContent = light ? "☾" : "☀";
  $("theme").setAttribute("aria-label", light ? words("어두운 화면으로", "Switch to dark", "ダーク表示にする") : words("밝은 화면으로", "Switch to light", "ライト表示にする"));
  mint = light ? "#00675f" : "#87e0c0";
  gold = light ? "#98410c" : "#ffbe85";
  gray = light ? "#485c70" : "#b3c6c6";
  if (seat != null) {
    mapView();
    chart();
  }
}
function sync(cfg) {
  ids.forEach((id, i) => {
    if (i >= 3 && i <= 5) $(id).max = cfg.size[i - 3] - 0.2;
    $(id).value = [...cfg.size, ...cfg.speaker, cfg.ear][i];
    $(id + "V").textContent = $(id).value + " m";
  });
  cfg.alpha.forEach((a, j) => {
    const sel = $("mat" + j);
    if (![...sel.options].some((o) => +o.value === a))
      sel.add(new Option("직접값 " + a, a));
    sel.value = a;
  });
}
function preset(n) {
  $("preset").value = n;
  if (n === "0") {
    revision++;
    clearTimeout(timer);
    edited = typeof offlineData !== "undefined";
    preview = null;
    data = structuredClone(base);
    pins = data.ab.slice();
    sync(data.cfg);
    summary(data);
    seat = null;
    show(pins[0]);
    $("status").textContent = "기본 모델";
    $("error").textContent = "";
    return;
  }
  if (n === "custom") return;
  const rooms = {
    3: [
      [5.6, 4.4, 2.6],
      [1, 2.2, 1.1],
      [0.18, 0.55, 0.18, 0.1, 0.18, 0.28],
    ],
    4: [
      [7.2, 4.8, 3],
      [1.2, 2.4, 1.4],
      [0.8, 0.28, 0.1, 0.28, 0.45, 0.8],
    ],
    5: [
      [3.2, 3, 2.3],
      [0.7, 1.5, 1.2],
      [0.8, 0.8, 0.8, 0.55, 0.45, 0.8],
    ],
  };
  const [size, speaker, alpha] =
    rooms[n] ||
    (n === "1"
      ? [
          [4, 3.4, 2.4],
          [0.8, 1.7, 1.1],
          [0.8, 0.8, 0.55, 0.55, 0.45, 0.8],
        ]
      : [
          [9, 6, 3.6],
          [1, 3, 1.6],
          [0.05, 0.1, 0.05, 0.1, 0.18, 0.28],
        ]);
  sync({ size, speaker, ear: 1.15, alpha });
  edit();
  $("preset").value = n;
}
function edit(saved) {
  $("preset").value = "custom";
  const val = (id) => +$(id).value,
    size = ids.slice(0, 3).map(val);
  const speaker = ids
    .slice(3, 6)
    .map((id, i) => Math.min(val(id), +(size[i] - 0.2).toFixed(2)));
  const cfg = {
    size,
    speaker,
    ear: val("ear"),
    alpha: Array.from({ length: 6 }, (_, j) => val("mat" + j)),
  };
  sync(cfg);
  const prev = Array.isArray(saved)
    ? saved
    : [seat, ...pins].map((i) => data.rows[i]);
  const rows = [],
    ab = [0, 0];
  data = { cfg, rows, ab, freqs: base.freqs, spectra: [] };
  for (let y = 2; y <= Math.round(size[1] * 5) - 2; y++)
    for (let x = 2; x <= Math.round(size[0] * 5) - 2; x++) {
      if (Math.hypot(x / 5 - speaker[0], y / 5 - speaker[1]) < 1) continue;
      const i = rows.length,
        r = [x / 5, y / 5];
      rows.push(r);
      const { paths } = geometry(i);
      r.push(
        10 * Math.log10(paths.reduce((a, b) => a + 10 ** (b.db / 10), 0)),
        paths[0].delay,
      );
      if (r[2] > rows[ab[0]][2]) ab[0] = i;
      if (r[2] < rows[ab[1]][2]) ab[1] = i;
    }
  const nearest = ([x, y]) => {
    let best = Infinity,
      idx;
    rows.forEach(([a, b], i) => {
      const d = (a - x) ** 2 + (b - y) ** 2;
      if (d < best) {
        best = d;
        idx = i;
      }
    });
    return idx;
  };
  edited = true;
  pins = prev.slice(1).map(nearest);
  if (!Array.isArray(saved) && pins[0] === pins[1]) pins = ab.slice();
  summary(data);
  show(nearest(prev[0]));
}
async function request(indices, all = false) {
  if (typeof localRender === "function") return localRender(indices, all);
  const res = await fetch("/preview", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      cfg: data.cfg,
      points: indices.map((i) => [...data.rows[i].slice(0, 2), data.cfg.ear]),
      sound: $("sound").value,
      all,
    }),
  });
  if (!res.ok) throw Error("preview");
  return res.json();
}
function update() {
  const id = ++revision,
    idx = [seat, ...pins];
  clearTimeout(timer);
  ticket++;
  preview = null;
  $("ir").removeAttribute("href");
  $("status").textContent = "음향 계산 중";
  timer = setTimeout(
    async () => {
      lastUpdate = performance.now();
      try {
        const result = await request(idx);
        if (id !== revision) return;
        idx.forEach((i, j) => (data.spectra[i] = result.spectra[j]));
        preview = result;
        $("ir").href = "data:audio/wav;base64," + result.ir;
        $("ir").download = "room-ir.wav";
        $("status").textContent = "계산 완료";
        $("error").textContent = "";
        chart();
        if (playing) audio();
      } catch (e) {
        if (id === revision) {
          $("status").textContent = "계산 실패";
          $("error").textContent =
            typeof offlineData !== "undefined" ? offlineHelp : "로컬 서버와 합성 음원 파일을 확인해 주세요.";
          playing = false;
          audio();
        }
      }
    },
    clamp(105 - (performance.now() - lastUpdate), 12, 105),
  );
}
