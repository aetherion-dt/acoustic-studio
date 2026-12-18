<div align="center">

# Aetherion · Acoustic Studio

**Where do the left and right speakers reach you together?**<br>
좌우 소리가 동시에 도착하는 자리를 찾아보세요.

**[Open live demo · 웹에서 바로 체험 ↗](https://acoustic.atrn.ai/)**

[Offline / 오프라인](#offline)　·　[MIT](LICENSE)　·　[Quick start](#quick-start)　·　[한국어](#한국어)　·　[Model & validation](docs/guide.md)　·　[Room configuration](room.json)

<a href="https://acoustic.atrn.ai/"><img src="docs/tour.gif" width="800" alt="The room rotates from a furnished listening space to a reflection map. The editor switches from an absorptive studio to a larger gallery."></a>

**Stereo placement　·　Headphone HRTF　·　Mono reflection analysis**

</div>

Put on headphones. Press **Hear left seat**, then **Equal distances**. In the default room, the left speaker arrives **1.83 ms earlier**. A **1 m** move makes the direct paths equal. Turn your head, try each speaker on its own, or change the room dimensions to find the equivalent position in your layout.

헤드폰을 쓰고 **왼쪽 자리 듣기 → 같은 거리로 이동**을 눌러 보세요. 기본 방에서는 왼쪽 소리가 **1.83 ms** 먼저 도착합니다. **1 m** 옮기면 두 스피커에서 직접음이 동시에 도착합니다. 고개 방향을 바꾸거나 L과 R을 따로 들어 보세요.

> **Simulation only.** Materials use illustrative broadband absorption values. The examples below describe a virtual room, not measurements or a ranking of listening quality.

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
| Dry · 원음 | Unprocessed synthetic loop. 공간 효과 없이 원음을 듣습니다. |
| Stereo · 스테레오 | L and R feed separate channels, each with direct sound and six first reflections. 스피커마다 직접음과 여섯 면의 1차 반사를 계산합니다. |
| Headphones · 헤드폰 3D | The browser’s [HRTF](https://developer.mozilla.org/en-US/docs/Web/API/PannerNode/panningModel) renders each path to both ears. 고개 방향을 바꾸면 양쪽 귀에 들리는 소리가 바뀝니다. |
| Mono lab · 모노 분석 | Single speaker S, seats A/B, sixth-order audio, IR WAV and CSV. 한 대의 스피커로 두 좌석을 비교하고 분석 자료를 저장합니다. |

**Touch controls** · Rotate with one finger and pinch or pan with two. Tap the floor to choose your seat. In Plan, drag L, R or the head. Open Edit room to adjust dimensions, surfaces and speaker toe-in.

**모바일 조작** · 한 손가락으로 회전하고 두 손가락으로 확대하거나 이동합니다. 바닥을 누르면 청취 위치가 바뀝니다. 평면에서 L, R 또는 머리를 끌어 보세요. 방 편집에서 크기와 재질, 스피커 각도를 조절합니다.

**Model limits** · [Stereo engine](spatial.js) sends the same mono loop to both speakers to isolate placement. Each path uses a 343 m/s delay, inverse-distance gain capped inside 0.35 m, illustrative directional gain (0.72 + 0.28 cos θ), and broadband reflection loss. The stereo bus uses shared gain and compression. HRTFs depend on the browser and are not personalised. The equal-distance marker projects the listener onto the perpendicular bisector in the room. It equalises direct arrival times at head centre, without optimising level, bass or listener preference.

**해석 범위** · 두 스피커에 같은 합성 음원을 보냅니다. 헤드폰 모드는 브라우저의 일반 HRTF를 사용하며 개인별 귀 모양을 반영하지 않습니다. 추천 위치는 머리 중심까지 직접음 거리가 같은 지점입니다. 좌우 음량, 저역, 청취 취향까지 최적화하지 않습니다.

<a id="offline"></a>

## Offline / 오프라인 실행

**[Acoustic-Studio.html](Acoustic-Studio.html)** — On GitHub select **Download raw file**, then open the saved HTML in desktop Chrome. No server or package installation is required. Open the saved file in a full browser. File previews can block Web Workers. Use **EN** to switch languages. The file includes synthesized sound and a local Web Worker for sixth-order image sources, frequency analysis and convolution.

위 파일을 GitHub에서 **Download raw file**로 저장한 뒤 데스크톱 Chrome에서 여세요. 파일 미리보기에서는 음향 계산이 차단될 수 있습니다. 인터넷 연결과 Python 설치 없이 방을 편집하고 소리를 재생할 수 있습니다. 언어 버튼으로 한국어와 영어를 전환합니다.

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

Open [Acoustic Studio on localhost](http://127.0.0.1:8742/). Switch between Korean and English with the language button. All simulations run locally.

For the original experiment, open **Mono lab**.

1. **Listen** — Select 기타 현 (guitar) or 박수 (clap), press 재생 (play) and switch between A and B.
2. **Explore** — Drag to orbit, scroll to zoom and drag **S** to move the speaker. Click the floor to choose a seat. Toggle 분포 to inspect the floor. Use ↻ for automatic rotation or ⛶ for a larger view.
3. **Compare rooms** — Press 현재 방 기억, change one wall from plaster to an absorber, then use 이전 방과 교체 to swap rooms. Keep the seat fixed and compare the numeric dB values because each map has its own color scale.

## 한국어

위 명령어를 순서대로 실행하고 [로컬 스튜디오](http://127.0.0.1:8742/)를 여세요. 처음 실행할 때 기본 방의 383개 좌석에 대한 합성음과 임펄스 응답을 생성합니다.

기존 실험은 **모노 분석**에서 진행합니다.

1. **좌석 비교** — 기타를 재생하고 A와 B를 번갈아 누르세요. 기본 방에서 A는 첫 반사음이 직접음보다 1.13ms 늦게, B는 4.47ms 늦게 도착합니다.
2. **공간 편집** — 드래그로 방을 돌리고 휠로 확대하세요. S를 끌면 스피커가 이동하고 바닥을 누르면 청취 위치가 바뀝니다. 분포를 끄면 바닥 마감이 보입니다. ↻로 자동 회전하고 ⛶로 화면을 넓힐 수 있습니다.
3. **재질 비교** — 현재 방을 기억한 뒤 벽 한 면만 석고에서 흡음 패널로 변경하세요. 이전 방과 교체하면서 같은 자리에서 들어 보세요. 방마다 색상 범위가 달라지므로 수치도 함께 비교하세요.

기본 방의 반사 에너지 비율은 두 좌석에서 **9.11dB** 차이가 납니다. 재생 음량의 차이나 좌석 선호도를 나타내는 값은 아닙니다. 재질별 흡음률은 실험용 예시이며 저역 방 모드와 개인별 청감은 모델에 포함되지 않습니다.

## Reproduce the experiment

| Resource | What it covers |
|:--|:--|
| [실험 안내서 · Guide](docs/guide.md) | Controls, model assumptions, validation results, exports and dependency licenses |
| [Simulation](simulate.py) · [Live preview](live.py) | Seeded synthesis, image sources, impulse responses and level matching |
| [Browser checks](verify.py) · [Offline checks](verify_portable.py) | Stereo routing, headphone channel energy, seat alignment, camera controls and downloads |
| [Demo capture](tour.py) · [Short film](render.py) | Recreate the editor tour and vertical listening comparison locally |

## Six rooms / 여섯 가지 공간

Try the listening room, treated studio, open gallery, wood lounge, meeting room and vocal booth. Switch off the heatmap to see the flooring. The six room presets use the same synthetic sources.

리스닝 룸, 흡음 스튜디오, 오픈 갤러리, 우드 라운지, 회의실, 보컬 부스를 비교해 보세요. 유리와 목재, 커튼, 흡음 패널의 외형은 재질을 구분하기 위한 표현입니다.

## Verification / 검증

[GitHub Actions](.github/workflows/verify.yml) runs the simulation and Chrome checks on pushes and pull requests to main. The same checks can be started manually in the Actions tab. Only verified pushes to main deploy the standalone HTML to GitHub Pages.

메인 브랜치에 변경을 푸시하거나 풀 리퀘스트를 열면 시뮬레이션과 브라우저 검증이 실행됩니다. 메인 브랜치에 푸시한 버전은 검증을 통과하면 GitHub Pages에 자동 배포됩니다.

With Python dependencies and Chrome installed, run `.venv/bin/python check.py` from the project root. It regenerates the default data, rebuilds the portable file, checks that it matches the committed copy and runs both browser suites. Use a clean checkout with the original room configuration.

| Default room · 383 seats × 181 frequencies | Absolute difference |
|:--|--:|
| Mean | 0.005 dB |
| 99th percentile | 0.016 dB |
| Maximum | 0.049 dB |

These figures compare the offline engine with the Python model. They do not measure agreement with a physical room. The offline checks cover playback, six presets, English and Korean controls, exports, restricted browser storage and five viewport widths in desktop Chrome.

기본 방에서 오프라인 엔진과 Python 모델의 주파수 응답 69,323개를 비교했습니다. 이 값은 두 계산 방식 사이의 차이입니다. 실제 공간에서의 측정 오차는 별도 검증이 필요합니다.

## License

[MIT](LICENSE) · Copyright © 2026 Aetherion. See the [guide](docs/guide.md) for third-party software licenses.
