# Acoustic Studio · 사용 설명서 / User guide

[← Room Acoustics](../README.md)

## 실시간 편집 / Live room editor

1. **재생** 후 **현재 방 기억**을 누르세요. 방 크기와 여섯 면의 재질을 바꿔 보고 **이전 방과 교체**를 반복하면 같은 구간에서 두 방을 비교할 수 있습니다. 방 기억과 A/B 좌석은 새로고침하면 사라집니다.
2. 입체 화면에서 드래그로 회전하고 마우스 휠이나 두 손가락으로 확대하세요. 이동 버튼 또는 Shift 드래그로 화면을 옮깁니다. 집 모양 버튼은 시점을 복원합니다. S를 끌면 스피커가 움직입니다. 높이는 슬라이더에서 바꿉니다.
3. **분포**를 끄면 바닥 마감이 보입니다. 스피커와 의자는 위치 표시용이며 가구 산란이나 지향성은 계산하지 않습니다. 분포 색 범위는 방마다 다시 맞추므로 방 간 비교에는 dB 수치를 사용하세요.
4. 재질 이름과 흡음률은 비교 실험용 예시값입니다. 제품별 실측 계수나 주파수별 물성 자료가 아닙니다. 브라우저에서 저장을 허용하면 테마와 언어 선택을 유지합니다.

Drag to orbit, wheel or pinch to zoom, Shift-drag to pan and drag S to reposition the source. Turn off the heatmap to inspect the flooring. Store a room and swap between two configurations during playback. The camera uses an orthographic projection with full azimuth and elevation from near floor level to overhead. Theme and language persist locally when browser storage is available.

Editor ranges are 3–10 m width, 3–9 m depth and 2.2–5 m height. Each surface uses a single illustrative broadband energy absorption coefficient. Changing a room moves unavailable seats to the nearest valid grid point. If distinct pins collapse, the editor selects the new extremes. The map rescales per room. Compare numeric ratios between rooms.

In server mode, the browser updates geometry immediately. A local POST to /preview recalculates order-six responses for the listener and pins, then updates the spectrum, IR download and audio with a 25 ms crossfade. The last completed sound may continue briefly during edits. Time depends on the computer. Edited audio targets RMS 0.035 with a peak guard at 0.995. CSV export computes the full grid on demand. Only the default experiment is written by simulate.py. Rerun it after upgrading to generate both dry signals.

## 스튜디오 / Studio

- 입체 화면의 바닥을 눌러 좌석을 정하고 평면에서 방향키로 20 cm씩 조정하세요. 파동 버튼은 343 m/s로 이동하는 경로별 펄스를 90배 느리게 보여 줍니다. 파동장의 수치 해석은 포함하지 않습니다.
- A와 B에 원하는 좌석을 저장하고 전환하세요. 선택은 새로고침할 때 초기화됩니다. 현재 좌석이 두 자리와 다르면 점선으로 응답이 추가됩니다.
- 주파수 그래프를 터치하면 세 응답을 읽을 수 있습니다. IR WAV는 현재 자리의 필터 지연 포함 32비트 부동소수점 응답입니다. CSV는 전 좌석의 위치와 지표 및 주파수별 dB 값입니다.

Click the floor or adjust the focused map with the arrow keys. Pulse markers trace geometric paths at 1/90 speed. Save two temporary seats and use A/B to switch. The chart compares both pins with a third seat while exploring. Download a float32 IR WAV for the current seat or a CSV of all seats. Pin choices reset on reload.

The frequency plot uses the 8192-point FFT of each sixth-order response at 24 kHz. At 181 log-spaced centers from 80 Hz to 10 kHz, average squared magnitudes within ±1/12 octave, then convert to dB relative to the ideal direct gain 1/d. This includes interference and differs from the map score. The low end is particularly limited by the geometric model.

verify.py checks all first-arrival delays and energy ratios against the browser geometry, exercises playback and seat controls, verifies both downloads and saves output/studio.png, output/light.png, output/interior.png and output/mobile.png.

## 입력과 결과 / Data contract

room.json에서 방 크기(size), 스피커(speaker), 귀 높이(ear)를 미터로 지정합니다. 좌상단 바닥이 원점이며 오른쪽, 아래쪽, 높이 순입니다. walls, floor, ceiling은 에너지 흡음률입니다. 수정 후 다시 계산하세요.

Edit room.json and rerun simulate.py. The default 6 × 4 × 2.8 m box has a source at (1.1, 1.5, 1.2) m and ears at 1.15 m. Axes run right, down the plan and up from the floor. Use broadband energy absorption fractions in [0,1). Seats use a 0.2 m grid with 0.4 m wall clearance and at least 1 m horizontal separation from the source. The plan and axonometric view scale with the box.

- output/map.json → rows[i] = [x, y, dB, first excess delay in ms], ab = [A index, B index].
- output/ir{i}.npy → mono 24 kHz impulse response including 40 samples of filter delay.
- output/guitar{i}.wav, output/clap{i}.wav → 4 s mono PCM16, seed 23, RMS 0.035. Default A = 382, B = 160.
- output/tour.gif, output/cover.png, output/short.mp4, output/preview.gif → local media. Guitar A/B precedes the reveal with clap A/B.

## Portable edition / 단일 파일 버전

Open the downloaded Acoustic-Studio.html in desktop Chrome. It embeds the original dry signals, the initial seat grid, UI code and a worker. The worker traces up to six reflections, applies an 81-sample windowed fractional delay and a zero-phase 10 Hz high-pass filter, then convolves the dry signal with the response using a 131072-point FFT. IR and playback use mono float32 WAV at 24 kHz. The standalone file does not require a local HTTP server.

오프라인 파일은 브라우저 내부에서 반사 경로와 주파수 응답을 계산합니다. 내보내는 IR에는 40샘플의 필터 지연이 포함됩니다. 저장한 방과 A/B 좌석은 새로고침하면 초기화됩니다. 설정을 바꿔 파일을 다시 생성할 때는 원본 파일을 별도로 보관하세요.

## 테스트와 미디어 / Tests and media

서버 실행 중 별도 터미널에서 아래 명령을 실행하세요. Run in a second terminal while serving.

```sh
.venv/bin/python verify.py
.venv/bin/python render.py
.venv/bin/python tour.py
ffmpeg -y -ss 10 -t 4 -i output/short.mp4 -vf 'fps=8,scale=360:-1' -threads 1 output/preview.gif
```

## 검증과 해석 / Validation

기본 383개 좌석에서 직접음 대비 6개 면의 1차 반사 경로 에너지 합을 비교했습니다. 벽 흡음률 세 조건 모두 A는 (5.6, 3.6), B는 (2.0, 2.0)입니다. 이 순위는 청취 선호도를 뜻하지 않습니다. 입체 화면에서는 여섯 면, 평면에서는 네 벽의 반사 경로를 점선으로 표시합니다.

The score is 10 log10 of the sum of (1 − absorption) × (direct distance / reflected distance)² across six faces. It ignores interference. Audio uses coherent convolution through order six. Dashed lines show all six surfaces in the axonometric view and four side walls in plan.

| Wall absorption | A (dB) | B (dB) |
|---|---:|---:|
| 0.15 | 5.105 | −4.107 |
| 0.28 | 4.616 | −4.491 |
| 0.65 | 2.818 | −5.817 |

simulate.py checks image distances against geometry at 343 m/s. For each face, squared path length equals squared direct distance plus four times the product of source and ear offsets from that face. It checks peaks near predicted arrivals in order zero and order one minus order zero (maximum error 0.516 sample rounded up, tolerance one sample), RMS and clipping. render.py tests playback, seat and source controls in Chrome.

합성 실험입니다. 실측, 저역 방 모드, 개인별 방향감, 잔향 전체를 예측하지 않습니다. RMS가 같아도 체감 음량은 다를 수 있습니다.

Synthetic only. No measured responses, low-frequency modal analysis, personalized spatial cues or full late decay. Equal RMS does not ensure equal perceived loudness.

## 외부 도구와 라이선스 / Third-party tools and licenses

Original additive strings and noise bursts. No external recordings. Dependencies and tools retain their own licenses.

- [pyroomacoustics](https://github.com/LCAV/pyroomacoustics) MIT · image sources and impulse responses
- [NumPy](https://github.com/numpy/numpy), [SciPy](https://github.com/scipy/scipy) BSD-3-Clause · arrays, convolution and WAV
- [Playwright](https://github.com/microsoft/playwright-python) Apache-2.0 · browser automation, [greenlet](https://github.com/python-greenlet/greenlet) MIT/PSF
- [FFmpeg](https://ffmpeg.org/legal.html) LGPL/GPL depending on build, [x264](https://www.videolan.org/developers/x264.html) GPL · encoding
- [uv](https://github.com/astral-sh/uv) MIT/Apache-2.0 · environment management. Chrome is a separately installed browser.
