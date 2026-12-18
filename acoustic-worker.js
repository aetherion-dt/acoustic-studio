// Rectangular image sources. A signed lattice index counts reflections
// on a given axis, starting at its negative or positive wall.
function images({ size, speaker, alpha }) {
  const sources = [];
  for (let x = -6; x <= 6; x++)
    for (let y = -6; y <= 6; y++)
      for (let z = -6; z <= 6; z++) {
        if (Math.abs(x) + Math.abs(y) + Math.abs(z) > 6) continue;
        let gain = 1;
        const pos = [x, y, z].map((n, j) => {
          const hits = Math.abs(n),
            pairs = Math.floor(hits / 2),
            odd = hits % 2;
          gain *= Math.sqrt(
            (1 - alpha[2 * j]) ** (pairs + (n < 0 ? odd : 0)) *
              (1 - alpha[2 * j + 1]) ** (pairs + (n > 0 ? odd : 0)),
          );
          return size[j] * (n + odd) + (odd ? -1 : 1) * speaker[j];
        });
        sources.push([...pos, gain]);
      }
  return sources;
}
const taper = Array.from(
  { length: 81 },
  (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / 80),
);
function impulse(sources, [a, b, c]) {
  const ir = new Float64Array(8192);
  let end = 0;
  for (const [x, y, z, gain] of sources) {
    const d = Math.hypot(a - x, b - y, c - z),
      t = (d * 24000) / 343,
      k = Math.round(t);
    end = Math.max(end, Math.ceil(t) + 82);
    for (let i = 0; i <= 80; i++) {
      const u = Math.PI * (k - t + i - 40);
      ir[k + i] += (gain / d) * taper[i] * (u === 0 ? 1 : Math.sin(u) / u);
    }
  }
  return highpass(ir.slice(0, end));
}
// In-place radix-2 transform for the spectrum and linear convolution.
function fft(re, im, inverse = false) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    while (j & bit) {
      j ^= bit;
      bit >>= 1;
    }
    j |= bit;
    if (i < j) {
      [re[i], re[j]] = [re[j], re[i]];
      [im[i], im[j]] = [im[j], im[i]];
    }
  }
  for (let span = 2; span <= n; span *= 2) {
    const angle = ((inverse ? 2 : -2) * Math.PI) / span,
      c = Math.cos(angle),
      s = Math.sin(angle);
    for (let start = 0; start < n; start += span) {
      let a = 1,
        b = 0;
      for (let i = start; i < start + span / 2; i++) {
        const j = i + span / 2,
          x = a * re[j] - b * im[j],
          y = b * re[j] + a * im[j];
        re[j] = re[i] - x;
        im[j] = im[i] - y;
        re[i] += x;
        im[i] += y;
        const next = a * c - b * s;
        b = b * c + a * s;
        a = next;
      }
    }
  }
  if (inverse)
    for (let i = 0; i < n; i++) {
      re[i] /= n;
      im[i] /= n;
    }
}
function transform(samples, n) {
  const r = new Float64Array(n),
    i = new Float64Array(n);
  r.set(samples);
  fft(r, i);
  return [r, i];
}
function response(ir, d, freqs) {
  const [r, i] = transform(ir, 8192);
  return freqs.map((f) => {
    const k = (f * 8192) / 24000,
      low = Math.ceil(k * 2 ** (-1 / 12)),
      high = Math.ceil(k * 2 ** (1 / 12));
    let sum = 0;
    for (let j = low; j < high; j++) sum += r[j] ** 2 + i[j] ** 2;
    return +(
      10 * Math.log10(Math.max(1e-12, (d * d * sum) / (high - low)))
    ).toFixed(3);
  });
}
function wav(samples) {
  const bytes = new Uint8Array(44 + samples.length * 4),
    view = new DataView(bytes.buffer);
  for (const [k, str] of [
    [0, "RIFF"],
    [8, "WAVEfmt "],
    [36, "data"],
  ])
    bytes.set(new TextEncoder().encode(str), k);
  for (const [k, v] of [
    [4, bytes.length - 8],
    [16, 16],
    [20, 65539],
    [24, 24000],
    [28, 96000],
    [32, 2097156],
    [40, bytes.length - 44],
  ])
    view.setUint32(k, v, true);
  new Float32Array(bytes.buffer, 44).set(samples);
  let s = "";
  for (let j = 0; j < bytes.length; j += 8192)
    s += String.fromCharCode(...bytes.subarray(j, j + 8192));
  return btoa(s);
}
const dry = {};
function convolve(ir, sound, raw) {
  const n = 131072;
  if (!dry[sound])
    dry[sound] = transform(
      new Float32Array(
        Uint8Array.from(atob(raw), (x) => x.charCodeAt(0)).buffer,
      ),
      n,
    );
  const [a, b] = dry[sound],
    [r, i] = transform(ir, n);
  for (let j = 0; j < n; j++) {
    const x = r[j] * a[j] - i[j] * b[j];
    i[j] = i[j] * a[j] + r[j] * b[j];
    r[j] = x;
  }
  fft(r, i, true);
  const out = r.subarray(0, 96000);
  let peak = 0,
    energy = 0;
  for (const x of out) {
    peak = Math.max(peak, Math.abs(x));
    energy += x * x;
  }
  const gain = Math.min(0.995 / peak, 0.035 / Math.sqrt(energy / out.length));
  return wav(out.map((x) => x * gain));
}
onmessage = ({ data: { id, cfg, points, sound, raw, all, freqs } }) => {
  const sources = images(cfg);
  let first;
  const spectra = points.map((p, j) => {
    const ir = impulse(sources, p);
    if (!j) first = ir;
    return response(
      ir,
      Math.hypot(...p.map((x, k) => x - cfg.speaker[k])),
      freqs,
    );
  });
  postMessage({
    id,
    spectra,
    ...(all ? {} : { ir: wav(first), audio: convolve(first, sound, raw) }),
  });
};

// Second-order Butterworth, 10 Hz at 24 kHz. Odd extension and two
// directions match the zero-phase filtering in the Python reference.
function highpass(x) {
  const n = x.length,
    y = new Float64Array(n + 18);
  y.set(x, 9);
  for (let i = 1; i <= 9; i++) {
    y[9 - i] = 2 * x[0] - x[i];
    y[n + 8 + i] = 2 * x[n - 1] - x[n - 1 - i];
  }
  for (let pass = 0; pass < 2; pass++) {
    let x1 = y[0],
      x2 = y[0],
      y1 = 0,
      y2 = 0;
    for (let i = 0; i < y.length; i++) {
      const v = y[i];
      y[i] =
        0.9981505111904518 * (v - 2 * x1 + x2) +
        1.996297601769122 * y1 -
        0.9963044429926857 * y2;
      x2 = x1;
      x1 = v;
      y2 = y1;
      y1 = y[i];
    }
    y.reverse();
  }
  return y.slice(9, n + 9);
}
