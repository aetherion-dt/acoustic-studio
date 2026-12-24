// First screen: one question, two seats, and a slow-motion view of the sound reaching the ears.
const slow = { factor: 300, at: null, frame: 0, chosen: false, still: false };
const asking = () => document.body.classList.contains("ask");
const calm = matchMedia("(prefers-reduced-motion: reduce)");

// Look from behind the seats, so the left speaker is on the left. Fit the room to the drawing.
function frameQuestion(w, h) {
  const [X, Y, Z] = data.cfg.size;
  az = Math.PI / 2;
  tilt = 0.92;
  panX = 0;
  // A low drawing leaves out the empty floor behind the seats and the top of the wall.
  const low = h < 300, seats = seatPoints() || [],
    back = low && seats.length ? Math.min(X, Math.max(...seats.map((q) => q[0])) + 1.1) : X, wall = low ? Z * 0.82 : Z,
    up = Math.sin(tilt), over = Math.cos(tilt), tall = back * up + wall * over,
    base = Math.min((w - 46) / Math.hypot(X, Y), (h - 34) / Math.hypot(X, Y, Z));
  zoom = clamp(Math.min((w - 40) / (Y + 0.6), (h - 16) / tall) / base, 0.55, 3);
  panY = zoom * base * ((X - back) * up + (wall - Z) * over) / 2;
}

// Arrival rows next to the seat buttons. A row fills while its sound is on the way.
function paintArrivals() {
  const list = arrivals(), waiting = asking() && !slow.chosen,
    now = slow.at == null || slow.still ? Infinity : slow.at,
    end = Math.max(12, Math.ceil(list[1].ms), Math.ceil(list[0].ms)),
    earliest = Math.min(list[0].ms, list[1].ms),
    together = Math.abs(list[0].ms - list[1].ms) < 0.1;
  const speakers = words(["왼쪽 스피커", "오른쪽 스피커"], ["Left speaker", "Right speaker"], ["左のスピーカー", "右のスピーカー"]),
    sides = words(["왼쪽 귀", "오른쪽 귀"], ["left ear", "right ear"], ["左耳", "右耳"]);
  for (const row of document.querySelectorAll(".arrival")) {
    const { i, ear, ms } = list[+row.dataset.side], there = !waiting && now >= ms - 1e-9;
    const [name, value, bar] = row.children;
    const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
    put(name, speakers[i] + " → " + sides[ear]);
    put(value, waiting ? "– ms" : there ? ms.toFixed(2) + " ms" : "…");
    row.classList.toggle("first", there && !together && ms === earliest);
    bar.firstElementChild.style.transform = "scaleX(" + (waiting ? 0 : Math.min(now, ms) / end).toFixed(4) + ")";
  }
  const clock = $("slowClock");
  clock.hidden = slow.at == null;
  if (slow.at != null) {
    const t = slow.at.toFixed(1) + " ms";
    clock.textContent = slow.still ? words("첫 소리가 닿는 순간 · " + t, "The moment the first sound arrives · " + t, "最初の音が届く瞬間 · " + t)
      : words(slow.factor + "배 느린 화면 · " + t, slow.factor + "× slow motion · " + t, slow.factor + "倍スロー · " + t);
  }
}

// Run the two wavefronts once, then keep the last frame. Reduced motion gets the decisive still.
function showArrival() {
  cancelAnimationFrame(slow.frame);
  const times = arrivals().map((a) => a.ms), last = Math.max(...times);
  slow.still = calm.matches;
  if (slow.still) {
    slow.at = Math.min(...times);
    mapView();
    return paintArrivals();
  }
  const start = performance.now();
  function step(now) {
    slow.at = Math.min(Math.max(0, now - start) / slow.factor, last);
    mapView();
    paintArrivals();
    if (slow.at < last) slow.frame = requestAnimationFrame(step);
  }
  slow.at = 0;
  slow.frame = requestAnimationFrame(step);
}
function clearArrival() {
  cancelAnimationFrame(slow.frame);
  slow.at = null;
  paintArrivals();
}

// Marks of the first screen on top of the room: speakers, both seats, paths, wavefronts and ears.
function drawSeats({ g, P, face, furniture }) {
  const { pair, p } = layout(), list = arrivals(), points = ears(), seats = seatPoints() || [],
    colors = [mint, gold], dark = "#0f2229", waiting = !slow.chosen;
  const t = slow.at ?? -1, big = $("map").clientWidth > 600 ? 1.25 : 1;
  const font = (size) => { g.font = "700 " + Math.round(size * big) + "px system-ui"; };
  const chip = (text, x, y, fill, ink) => {
    font(14);
    const half = g.measureText(text).width / 2 + 8, tall = 12 * big;
    x = clamp(x, half + 4, $("map").clientWidth - half - 4);
    g.fillStyle = fill;
    g.beginPath(); g.roundRect(x - half, y - tall, 2 * half, 2 * tall, 6); g.fill();
    g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillText(text, x, y + 1); g.textBaseline = "alphabetic";
  };
  const onDark = light ? "#ffffff" : dark;
  if (viewport === false) {
    pair.forEach((s, i) => furniture(s, true, (i ? 1 : -1) * stage.toe * Math.PI / 180));
    furniture(p, false, 0);
  }
  // Both seats on the floor. The empty one is a dashed ring to press.
  slow.targets = seats.map((q, i) => {
    const here = !waiting && Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05,
      [x, y] = P([q[0] + (Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.05 ? 0.72 : 0), q[1], 0]), r = 15 * big;
    g.beginPath(); g.arc(x, y, r, 0, 7);
    g.fillStyle = here ? (light ? "#00675f" : "#95e2c9") : light ? "#ffffffee" : "#15242aee";
    g.fill();
    g.lineWidth = 2; g.setLineDash(here ? [] : [4, 3]);
    g.strokeStyle = light ? "#00675f" : "#87e0c0"; g.stroke(); g.setLineDash([]);
    font(15); g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = here ? onDark : light ? "#00675f" : "#87e0c0";
    g.fillText("AB"[i], x, y + 1); g.textBaseline = "alphabetic";
    return [x, y];
  });
  // Straight paths. The part already travelled is solid.
  if (!waiting) for (const { i, ear, d } of list) {
    const from = pair[i], to = points[ear], done = t < 0 ? 1 : Math.min(1, (t * 0.343) / d),
      reach = from.map((v, k) => v + (to[k] - v) * done);
    face([from, to], colors[i] + "66", false, 2, [5, 5]);
    if (done > 0) face([from, reach], colors[i], false, 3.5);
  }
  // Wavefronts at ear height, cut off at the walls.
  if (t > 0) pair.forEach((s, i) => {
    const [X, Y] = data.cfg.size;
    [0, 0.13, 0.26].forEach((lag, n) => {
      const r = t * 0.343 - lag;
      if (r <= 0) return;
      const ring = Array.from({ length: 121 }, (_, k) => [s[0] + r * Math.cos(k * Math.PI / 60), s[1] + r * Math.sin(k * Math.PI / 60), p[2]]);
      const inside = ([x, y]) => x >= 0 && y >= 0 && x <= X && y <= Y;
      let run = [];
      const flush = () => { if (run.length > 1) face(run, colors[i] + ["", "88", "44"][n], false, [4, 3, 2][n]); run = []; };
      for (const q of ring) inside(q) ? run.push(q) : flush();
      flush();
    });
  });
  // Speakers with their names.
  stage.view = pair.map((s, i) => {
    const [x, y] = P([s[0], s[1], s[2] + 0.5]);
    chip(words(["왼쪽 스피커", "오른쪽 스피커"], ["Left speaker", "Right speaker"], ["左スピーカー", "右スピーカー"])[i],
      x + (i ? 1 : -1) * 34 * big, y - 4 * big, light ? "#ffffffee" : "#15242aee", colors[i]);
    return [x, y];
  });
  // Head from above, nose toward the speakers. An ear lights up when its sound arrives.
  const [x, y] = P(p), R = 13 * big;
  g.beginPath(); g.moveTo(x - 5, y - R + 2); g.lineTo(x, y - R - 7); g.lineTo(x + 5, y - R + 2); g.fillStyle = dark; g.fill();
  g.beginPath(); g.arc(x, y, R, 0, 7); g.fillStyle = dark; g.fill();
  g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke();
  [0, 1].forEach((ear) => {
    const hit = !waiting && list.find((a) => a.ear === ear && (t < 0 || t >= a.ms - 1e-9)),
      ex = x + (ear ? R : -R);
    g.beginPath(); g.arc(ex, y, (hit ? 7 : 5) * big, 0, 7);
    g.fillStyle = hit ? colors[hit.i] : "#c4d2d8"; g.fill();
    g.lineWidth = 2; g.strokeStyle = "#ffffff"; g.stroke();
    if (hit) chip(hit.ms.toFixed(2) + " ms", ex + (ear ? 1 : -1) * 48 * big, y, colors[hit.i], onDark);
  });
  stage.view.push([x, y]);
}
// The seats in the drawing answer to a press as well.
$("map").addEventListener("click", (event) => {
  if (!asking() || !slow.targets) return;
  const box = $("map").getBoundingClientRect(), x = event.clientX - box.left, y = event.clientY - box.top,
    near = slow.targets.map(([a, b], i) => [Math.hypot(a - x, b - y), i]).sort((a, b) => a[0] - b[0])[0];
  if (near && near[0] < 34) $(["offset", "align"][near[1]]).click();
});
$("map").addEventListener("pointermove", (event) => {
  if (!asking() || !slow.targets) return;
  const near = slow.targets.some(([a, b]) => Math.hypot(a - event.offsetX, b - event.offsetY) < 34);
  $("map").style.cursor = near ? "pointer" : "";
});

// On the first screen the two buttons do everything the drawing does, so the keyboard skips it.
const reachDrawing = () => { $("map").tabIndex = asking() ? -1 : 0; };
// The tools open around the drawing. The room keeps its place and its angle.
function openTools() {
  if (!asking()) return;
  document.body.classList.remove("ask");
  reachDrawing();
  $("map").style.cursor = "";
  clearArrival();
  if (data) modeChange("phones");
  else stage.mode = "phones";
  if (location.hash.length < 2) history.pushState({ tools: true }, "", "#tools");
  if (seat != null) refreshStage();
}
function showQuestion() {
  if ($("lab").open) $("lab").close();
  $("closePanel").click();
  if (document.body.classList.contains("wide")) $("focus").click();
  if (stage.mode !== "room") modeChange("room");
  $("iso").click();
  Object.assign(stage, { yaw: 0, solo: "both" });
  $("spin").classList.remove("on");
  document.body.classList.add("ask");
  reachDrawing();
  scrollTo(0, 0);
  refreshStage();
}
// The browser's Back does the same as the button.
function closeTools() {
  showQuestion();
  if (history.state?.tools) history.back();
  else history.replaceState(null, "", location.pathname + location.search);
}
addEventListener("popstate", () => {
  if (location.hash.length < 2 && !asking() && data) showQuestion();
});
$("openTools").onclick = () => {
  openTools();
  $("closeTools").focus({ preventScroll: true });
};
$("closeTools").onclick = () => {
  closeTools();
  $("openTools").focus({ preventScroll: true });
};

// Guide: a small sheet under the header. It covers the page instead of pushing it down.
function guide(open) {
  $("guidePanel").hidden = !open;
  $("guide").setAttribute("aria-expanded", String(open));
}
$("guide").onclick = () => guide($("guidePanel").hidden);
document.addEventListener("click", (event) => {
  if (!event.target.closest("#guidePanel,#guide")) guide(false);
  if (event.target.closest("#guidePanel a")) guide(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !$("guidePanel").hidden) {
    guide(false);
    $("guide").focus();
  }
});

// #measure opens the phone measurement, also from a link on this page.
function followAddress() {
  if (location.hash.length > 1) openTools();
  if (location.hash !== "#measure") return;
  let attempts = 0;
  const timer = setInterval(() => {
    if (location.hash !== "#measure" || $("lab").open || ++attempts > 150) return clearInterval(timer);
    if (data) {
      clearInterval(timer);
      document.querySelector('[data-tab="4"]').click();
    }
  }, 100);
}
addEventListener("hashchange", followAddress);
language();
reachDrawing();
start().then(() => {
  // Answer a press that came while the page was still arriving.
  removeEventListener("click", early.press, true);
  showLoading(null);
  if (early.id && data) $(early.id).click();
});
followAddress();
