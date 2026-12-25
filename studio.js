const $ = (id) => document.getElementById(id);
let currentTrack;
let data,
  seat,
  ctx,
  node,
  gain,
  epoch,
  playing = false,
  ticket = 0;
// Say "Stop" only when something is sounding or about to.
function paintPlay(waiting = false) {
  $("play").textContent = waiting ? words("불러오는 중… 취소", "Loading… Cancel", "読み込み中… 中止")
    : playing ? words("■ 정지", "■ Stop") : words("▶ 재생", "▶ Play");
  $("play").classList.toggle("sounding", playing);
  $("play").setAttribute("aria-busy", String(waiting));
}
async function audio() {
  const id = ++ticket;
  try {
  paintPlay();
  if (!playing) {
    node?.stop();
    node = null;
    currentTrack=null;
    stage.routes=[];
    return;
  }
  if (!ctx) {
    ctx = early.sound || new AudioContext();
    epoch = ctx.currentTime;
  }
  await ctx.resume();
  if (!spatial() && edited && !preview) return;
  paintPlay(!node);
  const buf = spatial() ? await dryLoop($("sound").value) : await ctx.decodeAudioData(
    await (
      await fetch(
        edited
          ? "data:audio/wav;base64," + preview.audio
          : "output/" + $("sound").value + seat + ".wav",
      )
    ).arrayBuffer(),
  );
  if (id !== ticket) return;
  const t = ctx.currentTime;
  if (node) {
    if (gain.gain.cancelAndHoldAtTime) gain.gain.cancelAndHoldAtTime(t);
    else gain.gain.cancelScheduledValues(t);
    gain.gain.linearRampToValueAtTime(0, t + 0.025);
    node.stop(t + 0.026);
  }
  node = ctx.createBufferSource();
  node.buffer = buf;
  node.loop = true;
  gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(1, t + 0.025);
  connectStage(node,gain);
  monitor(gain);
  if(currentTrack!==$("sound").value){
    epoch=t;
    currentTrack=$("sound").value;
  }
  startClip(node,t);
  paintPlay();
  $("error").textContent="";
  } catch (err) {
    if(id!==ticket) return;
    playing=false;
    stage.routes=[];
    try {node?.stop()} catch {}
    node=null;
    paintPlay();
    // A recording that did not arrive has its own message.
    if(!$("error").textContent)$("error").textContent=words("재생할 수 없습니다. 최신 브라우저에서 다시 시도하세요.","Audio unavailable. Try a current browser.");
  }
}
$("play").onclick = () => {
  playing = !playing;
  $("error").textContent="";
  audio();
};
$("sound").onchange = () => {
  $("error").textContent="";
  if(spatial())studioChoice=$("sound").value;
  else monoChoice=$("sound").value;
  trackInfo();
  // Get a chosen recording ready, but stay silent until someone presses play.
  if(!playing && recordings[$("sound").value] && !stage.buffers.has($("sound").value))
    loadRecording($("sound").value).catch(()=>{});
  if(!spatial() && edited)update();
  else audio();
};
let pins,
  iso = true,
  targets = [],
  cursor = 94;
let mint = "#82f2d5",
  gold = "#ffc277",
  gray = "#9eafc8";
function frame(id) {
  const c = $(id),
    w = c.clientWidth,
    h = c.clientHeight,
    d = devicePixelRatio;
  c.width = w * d;
  c.height = h * d;
  const g = c.getContext("2d");
  g.scale(d, d);
  function path(pts, color, fill = false, width = 1, dash = []) {
    g.beginPath();
    pts.forEach(([x, y]) => g.lineTo(x, y));
    g.setLineDash(dash);
    g.lineWidth = width;
    if (fill) {
      g.fillStyle = color;
      g.fill();
    } else {
      g.strokeStyle = color;
      g.stroke();
    }
  }
  function text(str, x, y, color = gray, align = "center") {
    g.fillStyle = color;
    g.font = "500 14px system-ui";
    g.textAlign = align;
    g.fillText(str, x, y);
  }
  return { w, h, g, path, text };
}
function geometry(i) {
  const { cfg, rows } = data,
    p = [...rows[i].slice(0, 2), cfg.ear],
    s = cfg.speaker;
  const dist = Math.hypot(...s.map((v, j) => v - p[j]));
  let paths = [];
  cfg.size.forEach((length, j) => {
    for (const wall of [0, length]) {
      const image = [...s];
      image[j] = 2 * wall - s[j];
      const u = (wall - p[j]) / (image[j] - p[j]);
      const bounce = p.map((v, k) => v + u * (image[k] - v));
      const m = Math.hypot(...p.map((v, k) => v - image[k]));
      const alpha = cfg.alpha[2 * j + Number(!!wall)];
      paths.push({
        j,
        bounce,
        m,
        name: ["앞쪽 벽", "뒤쪽 벽", "오른쪽 벽", "왼쪽 벽", "바닥", "천장"][
          2 * j + Number(!!wall)
        ],
        delay: ((m - dist) * 1000) / 343,
        db: 10 * Math.log10((1 - alpha) * (dist / m) ** 2),
      });
    }
  });
  return { p, s, dist, paths: paths.sort((a, b) => a.delay - b.delay) };
}
function chart() {
  $("chart").setAttribute("aria-valuenow", String(cursor));
  if(spatial()) return;
  const { w, h, g, path, text } = frame("chart"),
    { spectra, freqs } = data;
  if ([...pins, seat].some((i) => !spectra[i])) {
    $("read").textContent = "계산 중…";
    return;
  }
  const X = (k) => 36 + ((w - 54) * k) / 180,
    Y = (v) => 14 + ((h - 39) * (24 - v)) / 48;
  for (let v = -24; v <= 24; v += 6) {
    path(
      [
        [36, Y(v)],
        [w - 18, Y(v)],
      ],
      v ? (light ? "#dce5ef" : "#293348") : "#52637b",
    );
    text(v, 25, Y(v) + 4);
  }
  for (const f of [100, 250, 500, 1000, 2000, 5000, 10000]) {
    const x = X((180 * Math.log(f / 80)) / Math.log(125));
    path(
      [
        [x, 14],
        [x, h - 25],
      ],
      light ? "#dce5ef" : "#293348",
    );
    text(f < 1000 ? f : f / 1000 + "k", x, h - 6);
  }
  g.save();
  g.beginPath();
  g.rect(36, 14, w - 54, h - 39);
  g.clip();
  [...pins, seat].forEach((i, j) => {
    if (j === 2 && pins.includes(i)) return;
    path(
      spectra[i].map((v, k) => [X(k), Y(v)]),
      [mint, gold, light ? "#1e2c45" : "white"][j],
      false,
      1.8,
      j === 2 ? [3, 3] : [],
    );
  });
  g.restore();
  path(
    [
      [X(cursor), 14],
      [X(cursor), h - 25],
    ],
    light ? "#475569" : "#ffffff88",
    false,
    1,
    [3, 3],
  );
  $("read").textContent =
    Math.round(freqs[cursor]) +
    " Hz　" +
    [...pins, seat]
      .map(
        (i, j) => ["A", "B", "현재"][j] + " " + spectra[i][cursor].toFixed(1),
      )
      .join("　") +
    " dB";
  $("chart").setAttribute("aria-valuetext", $("read").textContent);
}
$("chart").onkeydown = (event) => {
  const values = { ArrowLeft: cursor - 1, ArrowDown: cursor - 1,
    ArrowRight: cursor + 1, ArrowUp: cursor + 1, Home: 0, End: 180 };
  if (!Object.hasOwn(values, event.key) || event.altKey || event.metaKey || event.ctrlKey) return;
  event.preventDefault();
  cursor = Math.max(0, Math.min(180, values[event.key]));
  chart();
};
function show(i) {
  const changed = seat !== i;
  seat = i;
  const { p, dist, paths } = geometry(i),
    { rows } = data;
  $("pos").textContent =
    p
      .slice(0, 2)
      .map((v) => v.toFixed(1))
      .join(" , ") + " m";
  Object.entries({
    ratio: rows[i][2],
    delay: rows[i][3],
    distance: dist,
    arrival: (dist * 1000) / 343,
  }).forEach(([k, v]) => ($(k).textContent = v.toFixed(2)));
  $("paths").innerHTML = paths
    .map(
      (r) =>
        "<tr><td>" +
        r.name +
        "</td>" +
        [r.m, r.delay, r.db]
          .map((v) => "<td>" + v.toFixed(2) + "</td>")
          .join("") +
        "</tr>",
    )
    .join("");
  $("ir").href = "output/ir" + i + ".wav";
  pins.forEach((idx, j) => {
    const el = $(j ? "b" : "a"),
      [x, y, v] = rows[idx];
    el.innerHTML =
      "<b>" +
      (j ? "B" : "A") +
      "</b><code>" +
      x.toFixed(1) +
      ", " +
      y.toFixed(1) +
      " m</code><code>" +
      v.toFixed(2) +
      " dB</code>";
    el.classList.toggle("on", i === idx);
  });
  $("compare").textContent =
    "반사 비율 차이  A − B　" +
    (rows[pins[0]][2] - rows[pins[1]][2]).toFixed(2) +
    " dB";
  mapView();
  chart();
  if (spatial()) {
    clearTimeout(timer); revision++; report(); tuneStage();
    $("status").textContent=""; return;
  }
  if (edited) update();
  else if (changed && playing) audio();
}
function pick(e) {
  const m = $("map"),
    r = m.getBoundingClientRect();
  if(spatial()&&design.pov)return;
  const [fx, fy] = sourceXY.floorInverse(e.clientX-r.left, e.clientY-r.top, 0);
  if (fx < 0 || fy < 0 || fx > data.cfg.size[0] || fy > data.cfg.size[1]) return;
  if(spatial()) return place(2,fx,fy);
  let best = Infinity,
    i;
  targets.forEach(([x, y], k) => {
    const d = Math.hypot(e.clientX - r.left - x, e.clientY - r.top - y);
    if (d < best) {
      best = d;
      i = k;
    }
  });
  if (i !== seat) show(i);
}
function summary(d) {
  $("room").textContent =
    d.cfg.size.join(" × ") +
    " m　 /　" +
    d.rows.length +
    " 좌석　 /　20 cm 격자";
  $("legend").innerHTML =
    d.rows[d.ab[1]][2].toFixed(1) +
    "<i></i>" +
    d.rows[d.ab[0]][2].toFixed(1) +
    " dB";
}
function init(d) {
  data = d;
  const c = d.cfg;
  c.alpha = [c.walls, c.walls, c.walls, c.walls, c.floor, c.ceiling];
  pins = d.ab.slice();
  summary(d);
  initStage();
  controls();
  ["a", "b"].forEach((k, j) => {
    $(k).onclick = () => show(pins[j]);
    $("save" + k.toUpperCase()).onclick = () => {
      pins[j] = seat;
      show(seat);
    };
  });
  $("reset").onclick = () => {
    pins = data.ab.slice();
    show(pins[0]);
  };
  for (const k of ["iso", "plan"])
    $(k).onclick = () => {
      if (panning) $("pan").click();
      design.pov=false;$("pov").classList.remove("on");
      // Each view fits the room on its own, so a zoom made for one would cut the other.
      if (iso !== (k === "iso")) {
        zoom = 1;
        panX = panY = 0;
      }
      iso = k === "iso";
      $("field").classList.toggle("on",!iso&&design.heat);
      $("map").dataset.view = k;
      $("iso").classList.toggle("on", iso);
      $("plan").classList.toggle("on", !iso);
      mapView();
    };
  $("rays").onchange = () => mapView();
  let run = 0;
  $("pulse").onclick = () => {
    const id = ++run,
      start = performance.now();
    function step(now) {
      if (id !== run) return;
      const ms = Math.max(0, now - start) / 90;
      if (ms < 35) {
        mapView(ms);
        requestAnimationFrame(step);
      } else mapView();
    }
    requestAnimationFrame(step);
  };
  $("map").onkeydown = (e) => {
    if (asking()) return;
    const delta = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[e.key];
    if (!delta) return;
    e.preventDefault();
    if(spatial()){
      const {p}=layout();
      place(2,p[0]+delta[0]*.1,p[1]+delta[1]*.1);
      return;
    }
    const i = data.rows.findIndex((r) =>
      delta.every((v, j) => Math.round((r[j] - data.rows[seat][j]) * 5) === v),
    );
    if (i >= 0) show(i);
  };
  $("chart").onpointermove = $("chart").onpointerdown = (e) => {
    cursor = Math.max(
      0,
      Math.min(
        180,
        Math.round(((e.offsetX - 36) * 180) / ($("chart").clientWidth - 54)),
      ),
    );
    chart();
  };
  $("csv").onclick = async () => {
    const d = data;
    if (edited) {
      $("csv").disabled = true;
      $("csv").textContent = "계산 중";
      try {
        d.spectra = (
          await request(
            d.rows.map((_, i) => i),
            true,
          )
        ).spectra;
      } catch (e) {
        $("error").textContent = "CSV 계산 실패";
        return;
      } finally {
        $("csv").disabled = false;
        $("csv").textContent = "CSV ↓";
      }
    }
    const rows = [
      [
        "seat",
        "x_m",
        "y_m",
        "reflection_dB",
        "delay_ms",
        ...d.freqs.map((f) => f.toFixed(2) + "Hz_dB"),
      ],
      ...d.rows.map((r, i) => [i, ...r, ...d.spectra[i]]),
    ];
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([rows.map((r) => r.join(",")).join("\n")], { type: "text/csv" }),
    );
    a.download = "aetherion-seats.csv";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  show(pins[0]);
  keepRoom();
  window.onresize = () => {
    mapView();
    chart();
  };
}
// Called at the end of first.js, once every part of the page is ready.
const start = () => (typeof offlineData === "undefined"
  ? fetch("output/map.json")
  : Promise.resolve({ json: () => offlineData })
)
  .then((r) => r.json())
  .then(init)
  .catch((e) => {
    console.error(e);
    $("error").textContent = typeof offlineData !== "undefined" ? offlineHelp : "simulate.py 실행 후 로컬 서버에서 열어 주세요.";
  });

// Translate static labels and newly rendered values without resetting playback.
const labels = {
  "원음": "Dry",
  "스테레오": "Stereo",
  "헤드폰 3D": "Headphones",
  "모노 분석": "Mono lab",
  "헤드폰으로 재생하고 두 자리를 번갈아 들어보세요.": "Use headphones and compare both seats.",
  "좌우 스피커의 직접음과 1차 반사를 각각 왼쪽·오른쪽 채널로 듣습니다.": "Each channel carries one speaker and its first reflections.",
  "공간 효과 없는 원음입니다. 위치와 벽 재질은 재생에 영향을 주지 않습니다.": "Dry source only. Room and seat changes do not affect this sound.",
  "재생 후 바닥을 눌러 자리를 바꿔 보세요. 이 모드에서는 스피커 한 대의 반사음을 분석합니다.": "Press play and tap the floor. This mode analyses reflections from one speaker.",
  "바닥을 눌러 자리 이동 · 평면에서 L / R과 내 자리를 끌어 이동": "Tap the floor to listen · Drag L, R or your seat in Plan",
  "방 편집": "Edit room",
  "L만": "L only",
  "R만": "R only",
  "양쪽": "Both",
  "고개 돌리기": "Turn head",
  "닫기": "Close",
  "스피커 한 쌍": "Speaker pair",
  "배치 복원": "Reset layout",
  "안쪽 각도": "Toe-in",
  "스피커와 귀 높이": "Speaker and ear height",
  "공간 시뮬레이션 · 스테레오는 좌우 독립, 모노는 양쪽에 같은 신호를 보냅니다. 헤드폰 3D는 브라우저의 일반 HRTF와 1차 반사를 사용합니다. 직접음 도착 시각은 가까운 귀까지의 직선 거리 기준이며 실측값이 아닙니다.": "Simulation · Stereo channels feed separate speakers. Mono feeds both. 3D headphones use the browser HRTF and first reflections. Arrival times use the straight distance to the nearer ear and were not measured.",

  집중: "Focus", 회전: "Spin", 복원: "Reset",
  "옆으로 밀어 회전 · 두 손가락 확대 및 이동": "Swipe sideways to rotate \u00b7 Pinch to zoom \u00b7 Two fingers to pan",
  "바닥 탭으로 좌석 선택 · 스피커는 평면에서 이동": "Tap the floor to listen \u00b7 Move S in Plan view",
  "S를 끌어 스피커 이동 · 바닥 탭으로 좌석 선택": "Drag S to move the speaker \u00b7 Tap the floor to listen",
  "화면 이동 중 · 이동 버튼을 다시 눌러 종료": "Panning \u00b7 Tap Pan again to exit",
  "좌석 A/B는 왼쪽·오른쪽 귀가 아닌 두 청취 위치입니다.": "A and B are listening positions, not left and right ears.",

  [offlineHelp]: "Open the saved HTML in desktop Chrome with Web Workers enabled.",
  "공간 시뮬레이션": "Simulation",
  "공간 음향 스튜디오": "Acoustic Studio",
  "음원": "Source",
  "가로 회전 반전": "Invert horizontal drag",
  "쇼팽 · 실연": "Chopin · Piano",
  "재즈 · 색소폰": "Jazz · Sax duo",
  "여성 보컬": "Female vocal",
  "현악 사중주": "String quartet",
  "타악 · 스네어": "Snare drum",
  "트리오 · 합성": "Trio · Synth",
  "유리 종 · 합성": "Bells · Synth",
  "기타 현": "Guitar",
  박수: "Clap",
  재생: "Play",
  정지: "Stop",
  "화면 이동 · Shift 드래그": "Pan · Shift drag",
  이동: "Pan",
  "90배 슬로 모션": "90× slow motion",
  파동: "Pulse",
  입체: "3D",
  평면: "Plan",
  경로: "Paths",
  분포: "Map",
  "드래그 회전 · 휠 확대 · S 이동 · 바닥 클릭":
    "Orbit · Scroll to zoom · Drag S · Click floor",
  "집중 보기": "Focus",
  "자동 회전": "Orbit",
  확대: "Larger",
  축소: "Smaller",
  "시점 복원": "Reset view",
  "반사 / 직접음": "Reflected / direct",
  "첫 반사 지연": "First delay",
  "직접음 거리": "Distance",
  "직접음 도달": "Arrival",
  "공간 편집": "Edit room",
  "기본 모델": "Default",
  초기화: "Reset",
  "방 크기": "Dimensions",
  "공간 프리셋": "Room preset",
  "기본 리스닝 룸": "Listening room",
  "흡음 스튜디오": "Treated studio",
  "오픈 갤러리": "Open gallery",
  "우드 라운지": "Wood lounge",
  회의실: "Meeting room",
  "보컬 부스": "Vocal booth",
  "직접 설정": "Custom",
  "표면 재질": "Materials",
  "예시 흡음률": "Example absorption",
  "스피커 위치와 청취 높이": "Speaker and listener",
  "방 설정 비교": "Compare",
  "현재 방 기억": "Store room",
  "이전 방과 교체": "Swap rooms",
  "청취 위치": "Listener",
  "좌석 비교": "Compare seats",
  "최대 · 최소 복원": "Reset extremes",
  "A에 저장": "Save A",
  "B에 저장": "Save B",
  "RMS 정규화 · 24 kHz 모노 · 6차 반사 합성":
    "RMS matched · 24 kHz mono · Order 6",
  "주파수 응답": "Frequency response",
  현재: "Current",
  "직접음 기준 dB · 1/6 옥타브 평활 · 그래프에서 주파수 선택":
    "dB relative to direct sound · 1/6 octave · Select a frequency",
  "초기 반사 경로": "Early reflections",
  "1차 · 도달 순서": "Order 1 · By arrival",
  반사면: "Surface",
  거리: "Length",
  지연: "Delay",
  상대: "Relative",
  "지도는 6개 면의 1차 반사 에너지 합과 직접음의 비율입니다. 실선은 직접음, 점선은 반사음입니다. 평면에서는 네 벽만 표시합니다.":
    "The map compares six first reflections with the direct sound. Solid line = direct. Dashed lines = reflections. Plan view shows four walls.",
  "합성 결과이며 실측값이 아닙니다. 저역 방 모드와 개인별 청감은 반영하지 않습니다.":
    "Synthetic model. No measurements, low-frequency modes or individual hearing responses.",
  "앞뒤 길이": "Front–back",
  "좌우 폭": "Left–right",
  높이: "Height",
  "귀 높이": "Ear",
  콘크리트: "Concrete",
  유리: "Glass",
  목재: "Wood",
  석고: "Plaster",
  카펫: "Carpet",
  커튼: "Curtain",
  "흡음 패널": "Panel",
  왼쪽: "Left",
  오른쪽: "Right",
  뒤쪽: "Back",
  앞쪽: "Front",
  바닥: "Floor",
  천장: "Ceiling",
  " 벽": " wall",
  "다시 기억": "Replace",
  직접값: "Value",
  "음향 계산 중": "Rendering",
  "계산 완료": "Ready",
  "계산 실패": "Failed",
  "계산 중": "Computing",
  "반사 비율 차이": "Ratio difference",
  좌석: "seats",
  격자: "grid",
  "로컬 서버와 합성 음원 파일을 확인해 주세요.":
    "Check the local server and audio files.",
  "CSV 계산 실패": "CSV failed",
  "좌석 데이터 불러오는 중…": "Loading seats…",
  "simulate.py 실행 후 로컬 서버에서 열어 주세요.":
    "Run simulate.py and start the local server.",
};
const originals = new WeakMap(),
  keys = Object.keys(labels).sort((a, b) => b.length - a.length);
const page = document.documentElement;
const translated = (key) => page.lang === "ja" ? japanese(labels[key]) : labels[key];
function translate(root) {
  if (root.nodeType === 3) {
    if (root.parentElement?.closest("[data-local],script,style")) return;
    if (!originals.has(root)) originals.set(root, root.data);
    let str = originals.get(root);
    if (page.lang !== "ko" && /[가-힣]/.test(str)) {
      str = str.replace(/\s+/g, " ");
      for (const key of keys) str = str.replaceAll(key, () => translated(key));
    }
    if (root.data !== str) root.data = str;
    return;
  }
  if (root.nodeType !== 1 || root.matches("script,style")) return;
  for (const key of ["aria-label", "title"]) {
    const v = root.getAttribute(key);
    if (v) {
      const saved = root.dataset[key === "title" ? "tip" : "aria"] ?? v;
      root.dataset[key === "title" ? "tip" : "aria"] = saved;
      root.setAttribute(key, page.lang !== "ko" && labels[saved] ? translated(saved) : saved);
    }
  }
  root.childNodes.forEach(translate);
}
// Redraw every text in the page language without resetting playback.
function language() {
  $("lang").value = page.lang;
  translate(document.body);
  $("map").setAttribute("aria-label", words("위에서 비스듬히 본 방. 스피커 두 대와 앉은 자리", "The room seen from above with two speakers and your seat", "斜め上から見た部屋。スピーカー2台と自分の席"));
  // The site this Studio belongs to opens in the same language.
  for (const link of document.querySelectorAll('a[href^="https://labs.atrn.ai/"],#toRooms')) {
    const url = new URL(link.href);
    url.searchParams.set("lang", page.lang);
    link.href = url;
  }
  labDock();deskMenu();
  trackInfo();paintPlay();theme(light);
  if(seat!=null && spatial()) refreshStage();
}
// Only a choice made here is remembered. An address that names a language is kept in step.
function setLanguage(value) {
  page.lang = value;
  preferences.setItem("language", value);
  const url = new URL(location.href);
  if (url.searchParams.has("lang")) {
    url.searchParams.set("lang", value);
    history.replaceState(history.state, "", url);
  }
  language();
}
$("lang").onchange = () => setLanguage($("lang").value);
new MutationObserver((events) => {
  if (page.lang !== "ko") for (const e of events) e.addedNodes.forEach(translate);
}).observe(document.body, { childList: true, subtree: true });
desktopLayout();desktopView.addEventListener("change",desktopLayout);
