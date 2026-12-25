<div align="center">

# Aetherion · Acoustic Studio

**Pick a seat and see which speaker reaches your ear first**<br>
자리를 눌러 어느 스피커 소리가 먼저 귀에 닿는지 보세요<br>
席を押すと、どちらのスピーカーの音が先に耳へ届くか分かります

**[Open live demo · 웹에서 바로 체험 · ブラウザで試す ↗](https://acoustic.atrn.ai/)**

[Offline / 오프라인](#offline)　·　[MIT](LICENSE)　·　[Quick start](#quick-start)　·　[한국어](#한국어)　·　[Model & validation](docs/guide.md)　·　[Room configuration](room.json)

<a href="https://acoustic.atrn.ai/"><img src="acoustic-v26.png" width="960" alt="A room with two speakers. From seat A the left sound arrives after 8.75 ms and the right after 10.44 ms"></a>

**WebGL room　·　Stereo A/B　·　Headphone HRTF　·　Acoustic estimates**

</div>

### Two seats, one clap · 두 자리, 박수 한 번 · 2つの席と1回の拍手

The page opens on one question: why does sound pull to one side when you sit off-centre? Press **A** for the left seat, then **B** for the middle seat. The clap keeps playing and only the seat changes. In the default room the left speaker reaches the nearer ear after **8.75 ms** and the right one after **10.44 ms**, so the left is **1.69 ms earlier**. From the middle seat, **1 m** to the right, both take **9.18 ms**. The drawing shows the same moment 300 times slower. These times are straight distances divided by 343 m/s, not measurements. On this screen each speaker plays into its own side of the headphones, so the left side leads by the printed **1.69 ms** at A. **Open the full tool** keeps the drawing in place and adds room editing, layouts, analysis and the phone check. It starts in Headphones mode, where the browser HRTF places each speaker around your head: at A the left speaker is straight ahead. A room you build there stays in the tab when you reload.

첫 화면은 질문 하나로 시작합니다. 가운데를 벗어나 앉으면 왜 소리가 한쪽으로 쏠릴까요? **A**(왼쪽 자리)를 누르고 이어서 **B**(가운데 자리)를 눌러 보세요. 박수 소리는 이어지고 자리만 바뀝니다. 기본 방의 A에서는 왼쪽 스피커 소리가 가까운 귀에 **8.75 ms**, 오른쪽 스피커 소리가 **10.44 ms** 뒤에 닿아 왼쪽이 **1.69 ms** 빠릅니다. 오른쪽으로 **1 m** 옮긴 B에서는 둘 다 **9.18 ms**입니다. 그림은 같은 순간을 300배 느리게 보여 줍니다. 직선 거리를 343 m/s로 나눈 값이며 실측이 아닙니다. 이 화면에서는 스피커마다 헤드폰의 자기 쪽으로만 소리를 보내므로 A에서 왼쪽이 화면에 적힌 **1.69 ms**만큼 앞섭니다. **전체 도구 열기**를 누르면 그림은 그대로 두고 방 편집, 배치, 분석, 휴대폰 측정이 열립니다. 전체 도구는 헤드폰 3D로 시작하며, 브라우저 HRTF가 스피커를 머리 둘레에 놓습니다. A에서는 왼쪽 스피커가 정면입니다. 만든 방은 새로고침해도 그 탭에 남습니다.

最初の画面は、真ん中からずれて座ると音が片側に寄る理由を扱います。**A**（左の席）、続けて**B**（真ん中の席）を押してください。標準の部屋のAでは、左のスピーカーの音が近い方の耳に**8.75 ms**、右の音が**10.44 ms**で届きます。Bではどちらも**9.18 ms**です。直線距離を343 m/sで割った値で、実測値ではありません。この画面では各スピーカーの音をヘッドホンの同じ側だけに送るので、Aでは左が**1.69 ms**先に鳴ります。すべてのツールはヘッドホン3Dで始まり、Aでは左のスピーカーが正面になります。作った部屋は再読み込みしてもそのタブに残ります。

### Start with your phone · 스마트폰으로 시작하기 · スマホで測定

[English](#english-guide)　·　[한국어](#korean-guide)　·　[日本語](#japanese-guide)

**[Start phone check · 내 방 바로 측정 · 測定を開く](https://acoustic.atrn.ai/#measure)**

| Step | 한국어 | English | 日本語 |
|---|---|---|---|
| 01 | 이어폰 분리 · 낮은 음량 | Disconnect headphones and start low | イヤホンを外し、小音量で開始 |
| 02 | 귀 높이에 고정 · 3~7회 자동 | Keep still at ear level for 3–7 sweeps | 耳の高さに固定し3〜7回測定 |
| 03 | 기준 저장 · 한 가지만 변경 | Pin a baseline and change one thing | 基準を保存して1つだけ変更 |
| 04 | 다시 측정 · 차이 확인 | Retest and check the spread | 再測定して差を確認 |

<p align="center">
<img src="phone-ready-v32.png" width="37%" alt="Phone check with three setup steps">
<img src="phone-report-v32.png" width="37%" alt="Synthetic comparison with a relative change of minus 2.5 dB">
<br><sub>Illustrative synthetic comparison · 합성 데이터 비교 예시 · 合成データの比較例</sub>
</p>

Motion permission is optional. A missing sensor signal cannot prove the phone is still. Weak input can end the check early. Keep the same device, volume, case and orientation. A repeatable result can still be biased by device processing.

<a id="english-guide"></a>

**No installation required.** The page follows your browser language. Change it at the top right, or add `?lang=ko`, `?lang=en` or `?lang=ja` to the address. Press **Open the full tool**, then open **Build my room** to select a template or trace a floor plan. Use **Find a layout** to compare speaker and seat positions. The phone check works independently of the model.

<a id="korean-guide"></a>

**설치 없이 시작하세요.** 화면 언어는 브라우저를 따르며 오른쪽 위에서 바꿀 수 있습니다. **전체 도구 열기**를 누른 뒤 내 방 만들기에서 템플릿을 선택하거나 평면도의 윤곽을 찾으세요. 배치 추천에서 스피커와 좌석 위치를 비교할 수 있습니다. 방을 그리기 전에도 간편 측정을 사용할 수 있습니다.

<a id="japanese-guide"></a>

**インストールは不要です。** 画面はブラウザーの言語に合わせて表示され、右上で日本語・韓国語・英語を選べます。イヤホンと Bluetooth を外し、音量を下げてスマホを耳の高さに固定します。**測定 → スマホのみ → 測定開始** を選び、マイクの使用を許可してください。3回の測定が終わったら **基準を保存** を押します。カーテンを閉めるなど一つだけ条件を変え、**再測定** で比べます。音声は端末内で処理されます。端末の音声処理によっては結果が出ないことがあります。

**すべてのツールを開く** を押すと、**部屋を作る** で10種類の間取りから選ぶか平面図の輪郭を読み取れます。**配置を提案** でスピーカーと座席の配置を比較できます。スマホの測定値は同じ端末で響きの変化を見るための相対値です。以下の数値は合成データによる表示例です。

**Demo values are synthetic.** Disconnect headphones and Bluetooth. Start at a low volume, keep the phone at ear height and open **Measure → Phone only → Start phone check**. Allow microphone access. Pin a stable result and change just one thing before repeating. The phone may suppress its own sound. If there is no reliable decay, check the output route and room noise. Never turn up to maximum to force a reading.

**위 수치는 합성 검증 예시입니다.** 이어폰과 Bluetooth를 분리하고 낮은 음량으로 시작하세요. 귀 높이에 고정한 뒤 **측정 → 휴대폰만 → 간편 측정 시작**을 누르고 마이크를 허용하세요. 결과가 안정적이면 기준을 저장하고 한 가지만 바꿔 다시 측정하세요. 기기가 자체 재생음을 제거할 수 있습니다. 결과가 나오지 않으면 출력 경로와 주변 소음을 확인하고 최대 음량으로 올리지 마세요.

### 10 editable templates · 방 템플릿 10종

**Build my room → 10 templates** opens scaled previews for a studio flat, bedroom, living room, open kitchen, L lounge, bay window, cinema, mix room, study nook and loft. Example sizes and outlines are editable. Check existing furniture after changing the footprint.

**내 방 만들기 → 방 템플릿 10**에서 원룸, 침실, 거실, 오픈 키친, ㄱ자 거실, 베이 창 거실, 홈 시어터, 음악 작업실, 알코브 서재, 기둥형 로프트를 고를 수 있습니다. 예시 치수를 실제 방에 맞추고 3D 적용 전에 모양을 확인하세요. 적용 후 기존 가구 위치를 확인하세요.

### Model → measure → retest · 내 방 만들기 → 측정 → 다시 확인

<p align="center">
  <img src="mobile-templates.png" width="31%" alt="Ten editable room templates">
  <img src="mobile-plan.png" width="31%" alt="Floor plan editor with an L-shaped room">
  <img src="layout-search.png" width="31%" alt="Current and suggested speaker positions with a panel to try">
</p>

The suggested positions and their figures come from the model, not from a measurement.

추천 위치와 수치는 모델로 계산한 값이며 실측이 아닙니다.

> **Model and measurement.** Measure collects readings. Design can use an optional phone-based decay fit. Materials use illustrative broadband absorption values. The examples below describe a virtual room, not measurements or a ranking of listening quality.

<p align="center">
<img src="room-v15.png" width="30%" alt="The full tool on a phone">
<img src="seats-v15.png" width="30%" alt="Speaker and ear height adjustments">
<img src="analysis-v15.png" width="30%" alt="Predicted left and right frequency response">
</p>

### V16 · Stereo room check / 내 방 자동 측정

<p align="center">
<img src="measure-v16.png" width="37%" alt="Start six alternating sweeps on mobile">
<img src="repeat-v16.png" width="37%" alt="Synthetic result with a peak at 100 Hz and the error of the third sweep">
</p>

*Illustrative synthetic input · 결과 예시는 합성 데이터입니다.*

**Measure → Stereo pair → My room** sets a rectangular room, speakers and listening position in metres. Square, long and wide are starting dimensions. Match the wall materials in Edit room. **Start measurement** requests microphone access and plays L1, R1, L2, R2, L3, R3 over about 30 seconds. Connect the phone to stereo speakers, remove headphones and begin at low volume. Keep the phone still at ear height with the page visible. Stop or leave the page to end capture. Verify that the speakers take turns. The browser cannot confirm physical routing.

**측정 → 외부 스피커 → 내 방 설정**에서 정사각형·긴 방·넓은 방 중 하나를 선택하거나 실제 치수와 스피커 및 귀 위치를 입력하세요. 재질은 방 편집에서 바꿀 수 있습니다. 휴대폰을 외부 스테레오 스피커에 연결하고 헤드폰을 벗은 뒤 낮은 음량에서 **측정 시작**을 누르세요. 약 30초간 화면을 켜 두고 휴대폰을 귀 높이에 고정합니다. 실제로 좌우가 번갈아 울리는지 확인하세요. 중단 버튼을 누르거나 페이지를 떠나면 마이크 입력이 종료됩니다.

- **Repeatability / 반복 신뢰도** compares maximum minus minimum over the repeated relative responses in each of 21 third-octave bands from 50 Hz to 5 kHz. High requires median spread ≤1 dB and worst spread ≤3 dB. Fair requires ≤2 and ≤6 dB. Otherwise repeat. These app heuristics cannot establish microphone accuracy.
- **Model gap / 예측 차이** averages absolute differences between the band medians and the current 18th-order main speaker model. Each curve is referenced to its 200–1600 Hz band mean. The gap includes real speaker response, microphone processing, positioning and room effects. It is not a measurement of simulator accuracy.
- **Compare CSVs / 기존 CSV 비교** accepts 3–20 distinct individual files, at least three per included channel. Open the criteria panel to save individual takes. Aggregate CSV and PDF are available separately. Readings stay in this tab until cleared or reloaded.

반복 신뢰도는 21개 대역의 측정값이 얼마나 일정한지 나타냅니다. 예측 차이는 현재 방 모델과의 상대 응답 차이이며 실제 스피커와 마이크의 특성도 포함합니다. 한 번에 한 가지 조건만 바꾼 뒤 재측정하세요. 결과에서 개별 CSV를 저장할 수 있으며, 기존 파일은 채널당 3개 이상 불러와 비교할 수 있습니다. 직사각형 방만 지원하며 카메라 스캔은 제공하지 않습니다.

### V15.1 · Desktop workspace / 데스크톱 작업 화면

At 981 × 560 CSS pixels or larger, playback, camera and room stay visible. Jump between inspector sections or open Pro on the right. Use Escape to close a tool. On smaller screens Pro opens a sheet. **Measure → CSV** saves relative levels without audio or device identifiers. AEC, AGC and NS show browser-reported echo cancellation, automatic gain and noise suppression. A question mark means the browser did not report the setting.

데스크톱에서는 왼쪽에 방과 재생·시점 조작을 고정했습니다. 오른쪽에서 방·가구·배치·재질·음압·음원으로 바로 이동합니다. 측정 CSV에는 음성이나 기기 식별자를 넣지 않습니다. AEC·AGC·NS는 브라우저가 보고한 에코 제거·자동 게인·소음 억제 상태이며 물음표는 미보고입니다.

#### Response recovery / 응답 복원 검증

Run `python validate_response.py` after setup. This optional benchmark downloads two OpenAIR WAVs into memory, convolves a digital sweep with each and runs the browser estimator. It bypasses microphones, speakers and the room simulator. At 48 kHz without added noise, mean absolute errors over 21 nominal third-octave bands from 50 Hz to 5 kHz were 0.030 dB for [Genesis 6, kick position, first B-format channel](https://webfiles.york.ac.uk/OPENAIR/IRs/genesis-6-studio-live-room-drum-set/) and 0.086 dB for [Terry’s Typing Room, omni](https://webfiles.york.ac.uk/OPENAIR/IRs/terrys-typing-room/). The comparison removes a constant offset using the 200–1600 Hz bands. At 30 dB simulated SNR, Genesis C80 differed by 6.77 dB. Treat clarity estimates cautiously.

두 실측 응답에 가상 스윕을 적용해 복원 알고리즘만 검사했습니다. 마이크 정확도나 방 모델의 실측 일치도를 뜻하지 않습니다. 피크 앞 12 ms를 주파수 응답에 포함합니다. 감쇠 지표는 피크부터 계산하므로 잡음과 늦은 반사에 민감합니다.

### V11 · Listening Lab · 청취 비교

Open **Pro** to import a local WAV or FLAC, select a waveform loop and monitor output spectrum, channel RMS and phase correlation. Save two speaker layouts and identify a random X by ear. A/B switches use the same source timeline. This informal test does not equalize room output or establish statistical significance. Files stay in browser memory. The web build can load FLAC on demand. The offline edition includes all five tracks.

**Pro**에서 내 음악을 열고 같은 구간을 반복하세요. 방에서 두 배치를 각각 저장하고 X가 어느 쪽인지 들어보세요. 서로 다른 방의 출력 레벨을 보정하지 않는 간이 비교입니다.


### V12 · Speaker lab · 스피커와 좌석

**Speakers** adjusts left/right heights, ear height and a shared directivity pattern. Compare three seats by direct arrival and level differences or apply a symmetric search. Turn on a mono sub with second-order low/high pass filters, adjustable crossover, position, distance gain and delay. This direct-only bass preview excludes sub reflections and room modes. Dry bypasses it. Head rotation uses the browser HRTF.

**스피커**에서 좌우 높이와 귀 높이, 지향성을 설정하고 세 좌석을 비교하세요. 추천은 대칭 배치 후보 중 가구 충돌과 초기 반사 및 이동량을 고려합니다. 서브우퍼는 거리와 지연을 적용한 직접음 시연이며 실제 저역 공진을 예측하지 않습니다.


### V13 · Room analysis · 음향 분석

Select **Analysis** for L/R response, a bass waterfall, energy-time curve, C50/C80, octave-band EDT and T20-derived RT60. The offline analysis uses a rectangular image model through order 18 at 24 kHz with linear fractional delays, fixed broadband absorption and a directional source. Graphs use the main cabinets only. The waterfall shows successive remaining IR spectra at 8 ms intervals. Decay estimates use backward integration after a second-order octave bandpass. Late truncation and filter ringing can bias estimates. These are illustrative, not ISO measurements. Live audio remains first-order for responsiveness.

**분석**에서 좌우 주파수 응답과 저역 감쇠, 반사 도착 시간, 대역별 잔향을 읽습니다. 18차 반사로 계산한 가상 응답이며 실측이 아닙니다. 서브우퍼는 분석에서 제외합니다. 실시간 청취는 1차 반사를 유지합니다.


### V14 · Room designer · 공간 설계

Choose **Treat** for a comparison with the untreated room. Place a panel at the strongest side-wall bounce, drag objects in Plan, or inspect the ear-height pressure grid in 3D. The model averages nominal absorption by covered area, capped per surface. Overlaps are counted until the cap. Diffusers and bass traps use broadband proxies only. No scattering, tuned bass response or diffraction is simulated. Mono lab keeps its own surface-only reference.

**설계**에서 반사 지점에 패널을 놓고 시공 전후를 비교하세요. 평면에서 위치를 바꾸고 3D에서 귀 높이의 상대 음압을 확인합니다. 면적 가중 흡음 근사이므로 같은 벽 안에서 옮겨도 흡음량은 같습니다. 실제 제품 성능이나 산란·회절을 예측하지 않습니다.


### V15 · Measurement & calibration · 측정과 보정

Open **Measure** to import a REW text/CSV export (frequency in Hz, dB, optional phase, decimal point) or explicitly run a 3 s, 30 Hz–8 kHz sweep on L or R. Use speakers at low volume, remove headphones and place a measurement microphone at the seat. HTTPS, mic permission and AudioWorklet are required for live input. Capture is local. The app deconvolves the sweep, aligns the largest early peak and uses the following 550 ms. A peak can be a reflection. The microphone path is tested with a synthetic loopback, not calibrated hardware. Mic response, automatic processing and routing can dominate. No SPL calibration or phase alignment is claimed.

The graph compares independent relative levels, referenced to each curve’s available 200–1600 Hz log mean. PEQ suggests up to three separated cuts between 40 and 605 Hz (Q 3, maximum 6 dB). Verify each by remeasuring. Filters are never applied automatically. Use **Print / save** to create a PDF via the browser. Clear readings or reload to discard them.

**측정**에서 REW 텍스트를 불러오거나 마이크 측정을 직접 시작합니다. 헤드폰을 벗고 스피커 음량을 낮춘 뒤 청취 위치에 마이크를 두세요. 녹음은 기기에서 처리합니다. 마이크 특성과 기기 보정이 포함된 상대 응답입니다. 큰 초기 반사가 기준점으로 잡힐 수 있습니다. 감쇠 제안은 자동 적용되지 않으며 적용 후 다시 측정하세요. **인쇄 / 저장**에서 브라우저 PDF 내보내기를 사용합니다.


### V17 · Floor designer / 내 방 만들기

**Build my room** → choose an outline → drag corners → apply in 3D. Split walls, mark openings or add up to four 40 cm posts. The first geometry preview uses rectangular acoustic estimates.

**내 방 만들기**에서 모양을 고르고 꼭짓점을 끌어 3D에 적용하세요. 벽 분할, 개방부, 40 cm 기둥 최대 4개를 지원합니다. 이 버전의 음향 추정은 직사각형 기준입니다.

### V18 · First reflections / 반사 경로 분석

Custom floors use finite wall segments, specular post faces, line-of-sight checks and absorbing openings. Listen in stereo or headphones and turn on rays in Plan. Sabine uses the drawn area. Axial modes use the bounding box. No diffraction, adjoining-room return or late tail is modelled here. Wall finishes follow the closest axis.

자유형 방에서는 평면의 반사선을 켜고 스테레오나 헤드폰으로 들어 보세요. 벽 길이, 기둥, 개방부와 가림을 반영합니다. 재질은 가장 가까운 축 방향을 따릅니다. 사빈식은 그린 면적 기준이고 축 모드는 외곽 치수 기준입니다. 회절, 옆방에서 돌아오는 소리와 후기 잔향은 제외합니다.

### V19 · Trace a floor plan / 도면으로 방 만들기

Use a cropped overhead drawing or a straight-on photo of a printed plan. Tap the corners in order, enter the first edge length in metres and check the rounded dimensions before applying. The browser decodes the image locally and drops it after tracing. Perspective distortion and tap precision affect the scale.

평면도나 도면을 정면에서 찍은 사진을 준비하세요. 모서리를 차례로 누르고 첫 벽 길이(m)를 입력한 뒤 반올림된 치수를 확인하세요. 사진은 기기에서만 처리합니다. 원근 왜곡과 터치 위치가 축척에 영향을 줍니다. 일반 실내 사진에서 3D 구조를 자동 복원하지 않습니다.

### V20 · Seat diagnosis / 내 자리 진단

**Measure → Stereo pair → Start measurement** with external stereo speakers. Keep the phone at ear height. Compare raw and fitted residuals, pin a channel’s largest gap, change one thing and retest. Clearing readings clears pins. The first two relative responses supply a three-band smoothed offset capped at ±4 dB. The third checks mean absolute error over 21 bands. Fitted views require high repeatability and ≥0.2 dB lower error. This is a same-seat check, with no physical material inference, playback EQ or independent accuracy claim.

**측정 → 외부 스피커 → 측정 시작** 전에 외부 스테레오 스피커를 연결하고 휴대폰을 귀 높이에 고정하세요. 채널별 최대 차이 대역을 저장하고 한 가지만 바꿔 재측정하세요. 측정 기록을 지우면 기준도 초기화됩니다. 처음 두 번의 상대 응답으로 인접 3대역을 평활화해 ±4 dB 안에서 보정합니다. 신뢰도가 높고 3회차 21대역 평균 절대 오차가 0.2 dB 이상 줄 때만 보정 비교가 열립니다. 같은 자리에서 예측을 점검하는 기능입니다. 벽 재질 추정이나 재생 EQ에는 적용되지 않습니다.

### V21 · Phone only / 휴대폰 간편 측정

Measure → Phone only. Disconnect other outputs, start low and keep the phone still. Three to seven sweeps compare mean power at 80–240 ms with 20–80 ms after the dominant peak, subtracting a 400–520 ms floor estimate. Weak or inconsistent tails (no qualifying majority within 1.5 dB) are rejected. This experimental indicator includes device processing and is unsuitable for SPL, bass or absolute RT60. Use Stereo pair for external speakers.

측정 → 휴대폰만에서 외부 출력을 분리하고 낮은 음량으로 시작하세요. 3~7회 측정해 주 피크 뒤 20–80 ms 대비 80–240 ms 구간의 평균 에너지를 비교합니다. 신호가 약하거나 1.5 dB 범위의 과반이 없으면 판정을 보류합니다. 기기 처리 영향이 포함된 실험 지표이며 절대 음압·저역·잔향 시간 측정에는 부적합합니다.

### V22 · Compare a change / 개선 전후 비교

Pin one result, change a single condition and retest. The bars show relative amplitude. The direction is highlighted only beyond both observed spreads and 1 dB. This is an app heuristic. Check speech by ear.

현재 기준 저장 → 커튼 등 한 가지만 변경 → 다시 측정 순서로 확인하세요. 막대는 상대 진폭입니다. 두 측정의 편차와 1 dB를 모두 넘는 변화만 구분합니다. 앱 내부 기준이며 말소리의 명료도는 직접 확인하세요.

### V23 · Position map / 여러 자리 비교

Select up to nine points on your current floor and run a phone check at each one. Positions are entered manually. Only recorded locations appear. Keep orientation and volume fixed. Changing room geometry resets this temporary map on reopening Measure.

측정 → 휴대폰만 → 여러 자리 비교에서 평면의 실제 위치를 눌러 최대 9곳을 비교하세요. 자동 위치 추적이나 미측정 영역의 보간은 없습니다. 방 모양이나 치수를 수정하면 측정 창을 다시 열 때 임시 지도가 초기화됩니다.

### V24 · Detect outlines / 도면 윤곽 자동 찾기

Build my room → Trace a floor plan → Detect outline. Tap inside one bright room with dark closed walls. Confirm the outline and enter the length of edge ①–②. Check ceiling height separately. The local pixel tracer ignores interior holes. Open doors, text and shadows can cause errors. Manual tracing remains available.

내 방 만들기 → 평면도 사진으로 그리기 → 윤곽 자동 찾기에서 어두운 벽으로 닫힌 밝은 바닥을 누르세요. 윤곽을 확인하고 ①–② 길이와 천장 높이를 입력하세요. 기둥은 별도로 추가하세요. 열린 문·글자·그림자 때문에 인식이 어려우면 직접 그릴 수 있습니다.

### V25 · Decay calibration / 감쇠 모델 보정

Phone results → Compare with my room. A single exponential decay model maps the Sabine estimate to the two time windows. Fit an effective loss multiplier (0.70–1.30) on two sweeps. Offer the reversible design estimate only when sweep 3 error is ≤2 dB and improves by at least the larger of 0.5 dB or repeat spread. Spread above 1.5 dB or reported active processing blocks fitting. Unknown processing can still bias the result. Playback is unchanged.

휴대폰 측정 결과의 내 방 모델과 비교에서 확인하세요. 단일 지수 감쇠 가정으로 사빈식 추정치에 보정 계수를 적용합니다. 3회차 오차가 2 dB 이하이고 개선 폭이 0.5 dB 및 반복 편차 이상일 때만 설계에 적용할 수 있습니다. 편차가 1.5 dB를 넘거나 기기 처리가 켜져 있다고 보고되면 보류합니다. 미보고 처리의 영향은 남을 수 있습니다. 실측 RT60이나 재질 판별이 아니며 재생음은 유지됩니다.

### V26 · Layout optimizer / 배치 최적화

Find a layout → Balanced, Less moving or Less reflection. Search shifted 60° stereo triangles, excluding blocked direct paths and collisions. Compare the current and the suggested layout, check the total move and try an absorber on a clear axis-aligned wall. Undo restores the previous rig. The weighted search is a heuristic, not a global optimum. Panel effects use wall-average absorption.

배치 추천에서 균형·최소 이동·약한 반사 중 하나를 선택하세요. 중심을 옮긴 60° 삼각형 후보에서 가림과 충돌을 제외하고, 이동 거리와 초기 반사를 가중 비교합니다. 가능한 벽에 흡음 패널을 제안하며 적용 후 되돌릴 수 있습니다. 후보 안에서의 비교로, 실제 설치 전 창문과 통로를 확인하세요.

## [Compare room noise](https://acoustic.atrn.ai/rooms/?scale=campus&role=desk)

Compare modeled noise across towers and search for C48. These estimates are separate from the single-room acoustic solver.

This interactive example uses simulated operations. It sends no commands to building equipment. · 공간별 소음 비교

[![Compare room noise](docs/campus.jpg)](https://acoustic.atrn.ai/rooms/?scale=campus&role=desk)

### [Voice from a meeting room to the hallway · 회의실에서 복도까지, 목소리의 울림](experiments/room-decay/README.md)

[![Share of echo measured at five spots from the meeting room to the hallway](experiments/room-decay/comparison.png)](https://labs.atrn.ai/demo/acoustic/room-decay/replay.html)

Hear one voice with the echo measured at five spots along a path through an open door. The share of echo grows from 14% in the room to 29% just outside the door. The echo comes from a public record. The voice was added by calculation.

문을 연 회의실에서 복도까지 다섯 자리에서 잰 울림을 같은 목소리에 입혀 들려줍니다. 울림의 비율은 회의실 안 14%에서 문 바로 밖 29%로 늘어납니다. 울림은 공개 측정 기록이고 목소리는 계산으로 더했습니다.

会議室から開いたドアを通って廊下まで、5か所で測った響きを同じ声に重ねて聴けます。響きの割合は会議室の中の14%からドアのすぐ外では29%に増えます。響きは公開された測定記録で、声は計算で加えました。

## Three ways to start · 시작하기

| Start | English | 한국어 |
|---|---|---|
| 01 | **Build my room**. Enter dimensions with the sliders. Add a desk, sofa, bed, window or curtain. Drag in Plan. | **내 방 만들기**에서 치수와 재질을 맞추고 가구를 추가하세요. 평면에서 끌고 가구 목록에서 회전하거나 삭제합니다. |
| 02 | **Find a layout**. Read the signed moves in centimetres and audition A and B. Positive X goes right and positive Y goes down in Plan. | **배치 추천**에서 A와 B를 눌러 원래 자리와 제안을 비교하세요. 평면에서 X는 오른쪽, Y는 아래쪽이 양수입니다. |
| 03 | **Listen in 3D**. Select My view and drag horizontally to turn your head. | **헤드폰 체험**에서 내 시점을 선택하고 좌우로 끌어 고개를 돌려 보세요. |

| Headphone view · 청취자 시점 | Mono lab · 모노 분석 |
|:--:|:--:|
| ![View from the listening chair](listener-v10.jpg) | ![Mono reflection tour](docs/tour.gif) |

### What the recommendation means · 추천 기준

[Layout search](design.js) tests symmetric horizontal 60° triangles facing +X, with the cabinets at 10, 16, 22 or 28% of room width and spacing in 10 cm increments. It excludes desk, bed and sofa footprints with a 16 cm margin around each point. Among valid candidates it minimises total movement in metres plus 0.12 times the absolute first-reflection imbalance in dB plus 0.15 times the reflected/direct energy ratio in dB. These are heuristic weights. A and B display both benefits and trade-offs. Desk, sofa, bed, window and decorative trim are visual only. Use surface controls to change absorption.

가로축을 따라 좌우 대칭인 60° 삼각형을 탐색합니다. 책상·침대·소파와 겹치는 후보를 제외하고 이동 거리와 1차 반사량, 반사 좌우차를 기준으로 한 가지 배치를 제안합니다. 가구끼리의 충돌, 통로, 창문과 장식물의 실제 음향 효과는 계산하지 않습니다. 모든 방에서 더 좋은 소리를 보장하지 않습니다.

### Read the estimates · 분석 읽기

- **RT60** uses the broadband [Sabine estimate](https://www.mathworks.com/help/audio/ref/rt60.html) 0.161 V / Σ(Sᵢ αᵢ). The diffuse-field assumption can be inaccurate in small or highly treated rooms.
- **Axial modes** list n × 343 / (2L) through 200 Hz for each dimension. Select a frequency to inspect the separate direct plus first-reflection pressure map at ear height. Its display scale is −24 to +6 dB relative to unit amplitude before output processing. It excludes modal buildup, diffraction and HRTF.
- **SBIR** reports the first opposite-phase frequency 343 / (2 Δdistance) for the strongest first reflection. Its depth depends on amplitude and other paths. Open the reflection row for all twelve bounce coordinates. L − R is a direct-level cue at head centre, not a perceptual localisation model.

잔향은 사빈식 추정치이며 축 모드는 200 Hz 이하의 이상적인 직육면체 공진 후보입니다. 주파수 지도는 직접음과 1차 반사음의 위상 합으로 계산한 상대 음압입니다. 정상파를 재현하는 저역 해석이나 실측 SPL이 아닙니다. SBIR은 가장 강한 반사가 직접음과 처음 역위상이 되는 주파수이며 실제 딥의 깊이를 보장하지 않습니다.

[Three.js r160](https://github.com/mrdoob/three.js/tree/r160) ships locally with its MIT notice in [three.min.js](three.min.js). WebGL2 enables shadows and first-person view. Canvas fallback retains plan editing and analysis. No external assets are fetched at runtime.

## Mono lab · One room, two seats

In the default **6 × 4 × 2.8 m** room, moving between these two seats changes the first-reflection energy ratio by **9.11 dB**. The difference is in the balance of reflected and direct energy. Playback levels are matched by RMS.

| Default experiment | A · Near the corner | B · Near the speaker |
|:--|--:|--:|
| Seat coordinates (x, y) | 5.6, 3.6 m | 2.0, 2.0 m |
| First reflection after direct sound | 1.13 ms | 4.47 ms |
| First-order reflected / direct energy | +4.62 dB | −4.49 dB |

| **Room editor** · Light | **Reflection analysis** · Dark |
|:--:|:--:|
| [![Light editor showing the wood lounge and its six surface settings](docs/light.png)](docs/light.png) | [![Dark view showing the default room map, frequency responses and ordered reflection paths](docs/studio.png)](docs/studio.png) |
| Change the dimensions, surface finishes and source position. | Compare two seats, inspect arrival times and export IR WAV or CSV. |

## [Try it in your browser · 웹에서 체험하기](https://acoustic.atrn.ai/)

| Mode · 모드 | What changes · 듣는 방법 |
|---|---|
| Dry · 원음 | Source without simulated reflections. 공간 효과 없이 원음을 듣습니다. |
| Stereo · 스테레오 | L and R feed separate channels, each with direct sound and six first reflections. 스피커마다 직접음과 여섯 면의 1차 반사를 계산합니다. |
| Headphones · 헤드폰 3D | The browser’s [HRTF](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode/panningModel) renders each path to both ears. 고개 방향을 바꾸면 양쪽 귀에 들리는 소리가 바뀝니다. |
| Mono lab · 모노 분석 | Single speaker S, seats A/B, sixth-order audio, IR WAV and CSV. 한 대의 스피커로 두 좌석을 비교하고 분석 자료를 저장합니다. |

### Listening tracks · 테스트 음원

- **Chopin · Canon in F minor, B. 129a** — [Aya Higuchi, piano · Musopen, public domain](https://commons.wikimedia.org/wiki/File:Chopin_-_Canon_in_F_minor,_B._129a_(Aya_Higuchi).flac). The page starts with a clap and loads this recording only when it is chosen. The [stereo FLAC](canon.flac) preserves the complete 24-bit, 48 kHz recording with tags removed. Dry retains the original recording ambience. The room simulation adds reflections. The MIT license covers the project code.
  처음에는 박수 소리가 나오고 이 녹음은 고를 때 불러옵니다. 히구치 아야가 연주한 쇼팽 카논 바단조의 공개 도메인 녹음입니다. 약 43초 전곡으로 원음에도 녹음 공간의 울림이 남아 있습니다. 실제 출력 사양은 기기에 따라 달라집니다.
| Live recordings · 실연 발췌 | Source and rights · 출처 및 이용 조건 | Segment · 구간 (s) | FLAC |
|---|---|---:|---|
| [Jazz · 알토 색소폰 듀오](jazz.flac) | [Buenas noches Blues, Dúo de saxos, hr067](https://archive.org/details/hr067) · Pelayo F. Arrizabalaga & Agustí Martínez · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 174–198 | 16 bit / 44.1 kHz stereo |
| [Voice · 무반주 여성 보컬](voice.flac) | [Better Days, Courtney Odom](https://archive.org/details/femaleacapellavocals) · [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 1.8–16.8 | 16 bit / 44.1 kHz mono |
| [Strings · 현악 사중주](strings.flac) | [Haydn Op. 64 No. 5, The Lark, I. Allegro moderato](https://commons.wikimedia.org/wiki/File:Haydn_-_String_Quartet,_Op._64_No._5_in_D_major_'The_Lark'_-_I._Allegro_moderato_(Musopen_String_Quartet).flac) · Musopen String Quartet · Public domain | 0–24 | 24 bit / 48 kHz stereo |
| [Percussion · 스네어](snare.flac) | [2004 San Antonio Regional Band Percussion Tryouts – Snare](https://archive.org/details/2004SanAntonioRegionalBandPercussionTryouts-Snare) · performer uncredited · [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | 3–31 | 16 bit / 44.1 kHz stereo |

These excerpts use original WAV (jazz, voice) or FLAC (strings, snare) sources. Edits consist of trimming, 20 ms fade-in, 180 ms fade-out and stripping tags. The original rates and channel counts are preserved. The recordings retain their own terms. Match recordings applies a constant gain per source targeting −24 LUFS before room processing, based on FFmpeg ebur128. Disable it for the original level. Browser playback may resample.

네 발췌본은 원래 채널 수와 샘플레이트를 유지하고 시작과 끝에 짧은 페이드를 적용했습니다. 실연 음량 맞춤은 다섯 녹음의 입력 음량을 −24 LUFS로 맞춥니다. 공간 처리 이후의 출력 음량은 달라질 수 있습니다. 모노 보컬은 두 스피커에 같은 신호를 보내 중앙 음상을 비교합니다.

#### Synthetic probes · 합성 테스트

- **Jazz trio · 재즈 트리오** — 20 s of original synthesised keys, bass and brushes. Listen for the centre bass and separated upper voices. 가운데 베이스와 좌우 악기 분리감을 비교하세요.
- **Glass bells · 유리 종** — 12 s of left, centre and right probes. Start in Dry to check channel order, then switch to Headphones to hear reflections. 원음에서 좌우 순서를 확인하고 헤드폰 모드에서 반사를 비교하세요.

[Trio and bells](listening.js) are generated locally as 48 kHz stereo floating-point PCM, with no lossy codec. Output may be resampled by the browser or audio device. These are synthetic listening examples, not calibrated test signals or live recordings. Mono lab keeps the original 24 kHz guitar and clap for reproducible comparisons.

트리오와 유리 종은 브라우저에서 48 kHz 스테레오로 합성합니다. 실제 출력 사양은 기기에 따라 달라집니다. 모노 분석은 기존 24 kHz 기타와 박수를 유지합니다.

**Touch controls** · Drag the near edge with one finger. Use Invert horizontal drag to reverse it. Pinch or pan with two. Tap the floor to choose your seat. In Plan, drag L, R or the head. Open Edit room to adjust dimensions, surfaces and speaker toe-in.

**모바일 조작** · 한 손가락으로 방 앞쪽을 끌어 회전합니다. 가로 회전 반전으로 방향을 바꿀 수 있습니다. 두 손가락으로 확대하거나 이동합니다. 바닥을 누르면 청취 위치가 바뀝니다. 평면에서 L, R 또는 머리를 끌어 보세요. 방 편집에서 크기와 재질, 스피커 각도를 조절합니다.

**Model limits** · [Stereo engine](spatial.js) routes stereo channels to separate speakers and feeds mono signals to both cabinets. Each path uses a 343 m/s delay, inverse-distance gain capped inside 0.35 m, illustrative directional gain (0.72 + 0.28 cos θ), and broadband reflection loss. The stereo bus uses shared gain and compression. HRTFs depend on the browser and are not personalised. The equal-distance marker projects the listener onto the perpendicular bisector in the room. It equalises direct arrival times at head centre, without optimising level, bass or listener preference.

**해석 범위** · 스테레오는 좌우 신호를 따로 보내고, 모노는 두 스피커에 같은 신호를 보냅니다. 헤드폰 모드는 브라우저의 일반 HRTF를 사용하며 개인별 귀 모양을 반영하지 않습니다. 추천 위치는 머리 중심까지 직접음 거리가 같은 지점입니다. 좌우 음량, 저역, 청취 취향까지 최적화하지 않습니다.

<a id="offline"></a>

## Offline / 오프라인 실행

**[Acoustic-Studio.html](Acoustic-Studio.html)** — On GitHub select **Download raw file**, then open the saved HTML in desktop Chrome. No server or package installation is required. Open the saved file in a full browser. File previews can block Web Workers. Choose the language at the top right. The file includes synthesized sound and a local Web Worker for sixth-order image sources, frequency analysis and convolution.

위 파일을 GitHub에서 **Download raw file**로 저장한 뒤 데스크톱 Chrome에서 여세요. 파일 미리보기에서는 음향 계산이 차단될 수 있습니다. 인터넷 연결과 Python 설치 없이 방을 편집하고 소리를 재생할 수 있습니다. 언어는 오른쪽 위에서 고릅니다.

The Python implementation below is the numerical reference for Mono lab. The browser uses its own fractional-delay implementation, so small differences are expected. To rebuild the single file, run `.venv/bin/python portable.py` after simulation and copy `output/Acoustic-Studio.html` to the repository root.

## Quick start

Local setup for macOS or Linux with Git and [uv](https://github.com/astral-sh/uv). The first run generates the example audio and response data in `output/`. Keep the server running while listening.

```sh
git clone https://github.com/aetherion-dt/acoustic-studio.git
cd acoustic-studio
uv venv --python 3.12
uv pip install -r requirements.txt
.venv/bin/python simulate.py
.venv/bin/python serve.py
```

Open [Acoustic Studio on localhost](http://127.0.0.1:8742/). Choose Korean, English or Japanese at the top right. All simulations run locally.

For the original experiment, press **Open the full tool** and choose **Mono lab**.

1. **Listen** — Select **Guitar** or **Clap**, press **Play** and switch between A and B.
2. **Explore** — Drag to orbit, scroll to zoom and drag **S** to move the speaker. Click the floor to choose a seat. Toggle **Map** to inspect the floor. Use **Spin** for automatic rotation or **Focus** for a larger view.
3. **Compare rooms** — Press **Store room**, change one wall from plaster to an absorber, then press **Swap rooms**. Keep the seat fixed and compare the numeric dB values because each map has its own color scale.

## 한국어

위 명령어를 순서대로 실행하고 [로컬 스튜디오](http://127.0.0.1:8742/)를 여세요. 처음 실행할 때 기본 방의 383개 좌석에 대한 합성음과 임펄스 응답을 생성합니다.

기존 실험은 **전체 도구 열기**를 누르고 **모노 분석**에서 진행합니다.

1. **좌석 비교** — 기타를 재생하고 A와 B를 번갈아 누르세요. 기본 방에서 A는 첫 반사음이 직접음보다 1.13ms 늦게, B는 4.47ms 늦게 도착합니다.
2. **공간 편집** — 드래그로 방을 돌리고 휠로 확대하세요. S를 끌면 스피커가 이동하고 바닥을 누르면 청취 위치가 바뀝니다. 분포를 끄면 바닥 마감이 보입니다. **회전**으로 자동 회전하고 **집중**으로 화면을 넓힐 수 있습니다.
3. **재질 비교** — 현재 방을 기억한 뒤 벽 한 면만 석고에서 흡음 패널로 변경하세요. 이전 방과 교체하면서 같은 자리에서 들어 보세요. 방마다 색상 범위가 달라지므로 수치도 함께 비교하세요.

기본 방의 반사 에너지 비율은 두 좌석에서 **9.11dB** 차이가 납니다. 재생 음량의 차이나 좌석 선호도를 나타내는 값은 아닙니다. 재질별 흡음률은 실험용 예시이며 저역 방 모드와 개인별 청감은 모델에 포함되지 않습니다.

## Reproduce the experiment

| Resource | What it covers |
|:--|:--|
| [실험 안내서 · Guide](docs/guide.md) | Controls, model assumptions, validation results, exports and dependency licenses |
| [Simulation](simulate.py) · [Live preview](live.py) | Seeded synthesis, image sources, impulse responses and level matching |
| [Pro workspace](pro.js) · [Touch tests](verify_pro.py) | File playback, loop editing, crossover, synthetic decay, treatment bypass, REW, virtual audio sweep and PDF |
| [Browser checks](verify.py) · [Offline checks](verify_portable.py) | Stereo routing, headphone channel energy, seat alignment, camera controls and downloads |
| [Demo capture](tour.py) · [Short film](render.py) | Recreate the editor tour and vertical listening comparison locally |

## Six rooms / 여섯 가지 공간

Try the listening room, treated studio, open gallery, wood lounge, meeting room and vocal booth. Switch off the heatmap to see the flooring. The six room presets use the same synthetic sources.

리스닝 룸, 흡음 스튜디오, 오픈 갤러리, 우드 라운지, 회의실, 보컬 부스를 비교해 보세요. 유리와 목재, 커튼, 흡음 패널의 외형은 재질을 구분하기 위한 표현입니다.

## Verification / 검증

[GitHub Actions](.github/workflows/verify.yml) runs the simulation and Chrome checks on pushes and pull requests to main. The same checks can be started manually in the Actions tab. Only verified pushes to main deploy the lightweight web edition with on-demand FLAC to GitHub Pages.

메인 브랜치에 변경을 푸시하거나 풀 리퀘스트를 열면 시뮬레이션과 브라우저 검증이 실행됩니다. 메인 브랜치에 푸시한 버전은 검증을 통과하면 GitHub Pages에 자동 배포됩니다.

With Python dependencies and Chrome installed, run `.venv/bin/python check.py` from the project root. It regenerates the default data, rebuilds the portable file, checks that it matches the committed copy and runs both browser suites. Use a clean checkout with the original room configuration.

| Default room · 383 seats × 181 frequencies | Absolute difference |
|:--|--:|
| Mean | 0.005 dB |
| 99th percentile | 0.016 dB |
| Maximum | 0.049 dB |

These figures compare the offline engine with the Python model. They do not measure agreement with a physical room. The offline checks cover playback, six presets, controls in Korean, English and Japanese, exports, restricted browser storage and five viewport widths in desktop Chrome.

기본 방에서 오프라인 엔진과 Python 모델의 주파수 응답 69,323개를 비교했습니다. 이 값은 두 계산 방식 사이의 차이입니다. 실제 공간에서의 측정 오차는 별도 검증이 필요합니다.

## License

[MIT](LICENSE) · Copyright © 2026 Aetherion. See the [guide](docs/guide.md) for third-party software licenses.

### V27 · Phone input check

첫 회차부터 전후 배경 대비 10 dB 미만 또는 피크 0.995 이상이면 보류합니다. dBFS는 절대 음압이 아닙니다.

Each sweep checks pre/post background and clipping. Motion rejection needs sensor events. Verify output routing manually. Unknown processing is marked ?.

各回の前後の背景音と入力飽和を確認。出力先は手動で確認してください。

### V28 · Adaptive phone sweeps

3~7회 중 과반이면서 최소 3회가 1.5 dB 범위 안에 모여야 합니다. 추가 측정 시 모델 보정을 보류합니다.

The median rejects isolated tails. Hz labels indicate correlated sweep segments above background, not calibrated bands. Timing follows the regularized sweep correlation peak. Synthetic cable tests do not establish iPhone accuracy.

3〜7回の過半数かつ3回以上で一致を確認。Hz 表示は信号の目安です。

### V29 · Mobile measurement

[측정 바로가기](https://acoustic.atrn.ai/#measure) · Safari 공유 메뉴에서 홈 화면에 추가하세요. 화면 유지 기능은 지원 환경에서만 동작합니다.

Launch directly into measurement. The installed web shortcut requires a connection. Each sweep shows remaining time. The phone panel has its own button for the page language.

測定ガイドの言語ボタンで日本語に切り替えます。詳細ツールは韓国語・英語です。

### V30 · Room report

음악·영화·녹음·회의·생활 중 목적을 고르고 한 가지씩 시험하세요. 원형 막대는 후반/초반 전력비입니다.

The ring shows late/early mean power. Consistent requires three attempts, ≤1 dB spread, ≥20 dB minimum margin and processing reported off. Suggestions are experiments, not diagnoses. Different sample rates or processing settings suppress direction.

音楽・映画・録音・会議・日常から選択。円は後期と初期の平均パワー比です。

#### V30 · Synthetic reference

At 44.1 and 48 kHz, the automated test places the direct sweep at 400 ms and adds two echoes at +40 and +120 ms with gains 0.35 and 0.12. The expected power ratio is `10 log10((0.12² / 160) / (0.35² / 60)) ≈ −13.56 dB`. The test allows 0.05 dB numerical error and one sample of timing error.

합성 신호로 계산을 검사합니다. 실제 아이폰의 측정 오차는 별도 검증이 필요합니다.

合成信号による計算テストです。実機の測定精度は別途検証が必要です。

### V31 · Guided position maps

3·5·9개 지점 또는 직접 선택. 점선은 후보이고, 측정한 지점만 3D에 표시합니다. Δ는 반복 편차(dB)입니다.

Select a route, then tap the actual location. Only sampled points receive labels. The model estimates a single room-wide value, not a prediction per seat. Reset clears the overlay.

3・5・9地点のガイドと自由配置。実測地点だけを3Dに表示します。

### V32 · Compare a change on your phone

현재 기준 저장은 이번 세션에 적용합니다. 기록 저장은 평면과 수치만 기기에 최대 24건 보관합니다. 기록에서 같은 방의 기준을 다시 선택하세요. PDF는 브라우저 인쇄 기능을 사용합니다.

Pin applies to this session. Save stores up to 24 local readings with floor geometry, date, intervention and input settings. Audio is never stored. Select a saved reference only in the same room with unchanged orientation and volume. Use PDF to print the comparison. Clear saved entries individually. Clearing browser data removes history.

基準はセッション内で有効。保存すると間取りと測定値を端末に最大24件保持。音声は保存されません。PDFは印刷機能を使います。
