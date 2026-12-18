<div align="center">

# Aetherion · Acoustic Studio

**Move the chair. Hear the room.**<br>
같은 기타 소리를 다른 자리에서 들어 보세요.

**[Open live demo · 웹에서 바로 체험 ↗](https://acoustic.atrn.ai/)**

[Offline / 오프라인](#offline)　·　[MIT](LICENSE)　·　[Quick start](#quick-start)　·　[한국어](#한국어)　·　[Model & validation](docs/guide.md)　·　[Room configuration](room.json)

<a href="https://acoustic.atrn.ai/"><img src="docs/tour.gif" width="800" alt="The room rotates from a furnished listening space to a reflection map. The editor switches from an absorptive studio to a larger gallery."></a>

**3D room editor　·　Level-matched listening　·　Impulse response export**

</div>

Play a synthetic guitar or handclap. Drag the speaker, move the listener or change a wall finish while the loop continues. The map shows where first reflections are strongest relative to direct sound. Listen to the combined effect of reflections through order six.

> **Simulation only.** Materials use illustrative broadband absorption values. The examples below describe a virtual room, not measurements or a ranking of listening quality.

## One room, two seats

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

Press play, then change the wall material while the guitar loops. Listen for how long the sound lingers between notes. Use the language switch for English. No sign-in or download is required.

재생을 누르고 기타가 반복되는 동안 벽 재질을 바꿔 보세요. 음과 음 사이에 잔향이 얼마나 오래 남는지 비교할 수 있습니다. 로그인이나 다운로드 없이 바로 시작할 수 있습니다.

**What you hear** · One speaker (S) and one listening point produce a mono signal. A and B are seats you switch between. The model does not simulate a stereo speaker pair or binaural hearing.

**모바일 조작** · 입체 보기에서 한 손가락으로 회전하고 두 손가락으로 확대하거나 이동합니다. 바닥을 누르면 청취 위치가 바뀝니다. 평면 보기에서 S를 끌면 스피커가 이동합니다. 모노 음원 한 개를 사용하며 A/B는 비교할 두 좌석입니다. 스테레오 스피커나 양쪽 귀의 응답은 계산하지 않습니다.

**Touch controls** · Drag to orbit in 3D. Pinch to zoom or slide two fingers to pan. Tap the floor to listen from a new seat. Switch to Plan and drag S to move the speaker.

<a id="offline"></a>

## Offline / 오프라인 실행

**[Acoustic-Studio.html](Acoustic-Studio.html)** — On GitHub select **Download raw file**, then open the saved HTML in desktop Chrome. No server or package installation is required. Open the saved file in a full browser. File previews can block Web Workers. Use **EN** to switch languages. The file includes synthesized sound and a local Web Worker for sixth-order image sources, frequency analysis and convolution.

위 파일을 GitHub에서 **Download raw file**로 저장한 뒤 데스크톱 Chrome에서 여세요. 파일 미리보기에서는 음향 계산이 차단될 수 있습니다. 인터넷 연결과 Python 설치 없이 방을 편집하고 소리를 재생할 수 있습니다. 언어 버튼으로 한국어와 영어를 전환합니다.

The Python implementation below is the numerical reference. The browser uses its own fractional-delay implementation, so small differences are expected. To rebuild the single file, run `.venv/bin/python portable.py` after simulation and copy `output/Acoustic-Studio.html` to the repository root.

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

1. **Listen** — Select 기타 현 (guitar) or 박수 (clap), press 재생 (play) and switch between A and B.
2. **Explore** — Drag to orbit, scroll to zoom and drag **S** to move the speaker. Click the floor to choose a seat. Toggle 분포 to inspect the floor. Use ↻ for automatic rotation or ⛶ for a larger view.
3. **Compare rooms** — Press 현재 방 기억, change one wall from plaster to an absorber, then use 이전 방과 교체 to swap rooms. Keep the seat fixed and compare the numeric dB values because each map has its own color scale.

## 한국어

위 명령어를 순서대로 실행하고 [로컬 스튜디오](http://127.0.0.1:8742/)를 여세요. 처음 실행할 때 기본 방의 383개 좌석에 대한 합성음과 임펄스 응답을 생성합니다.

1. **좌석 비교** — 기타를 재생하고 A와 B를 번갈아 누르세요. 기본 방에서 A는 첫 반사음이 직접음보다 1.13ms 늦게, B는 4.47ms 늦게 도착합니다.
2. **공간 편집** — 드래그로 방을 돌리고 휠로 확대하세요. S를 끌면 스피커가 이동하고 바닥을 누르면 청취 위치가 바뀝니다. 분포를 끄면 바닥 마감이 보입니다. ↻로 자동 회전하고 ⛶로 화면을 넓힐 수 있습니다.
3. **재질 비교** — 현재 방을 기억한 뒤 벽 한 면만 석고에서 흡음 패널로 변경하세요. 이전 방과 교체하면서 같은 자리에서 들어 보세요. 방마다 색상 범위가 달라지므로 수치도 함께 비교하세요.

기본 방의 반사 에너지 비율은 두 좌석에서 **9.11dB** 차이가 납니다. 재생 음량의 차이나 좌석 선호도를 나타내는 값은 아닙니다. 재질별 흡음률은 실험용 예시이며 저역 방 모드와 개인별 청감은 모델에 포함되지 않습니다.

## Reproduce the experiment

| Resource | What it covers |
|:--|:--|
| [실험 안내서 · Guide](docs/guide.md) | Controls, model assumptions, validation results, exports and dependency licenses |
| [Simulation](simulate.py) · [Live preview](live.py) | Seeded synthesis, image sources, impulse responses and level matching |
| [Browser checks](verify.py) · [Offline checks](verify_portable.py) | Camera controls, room edits, audio updates and download validation |
| [Demo capture](tour.py) · [Short film](render.py) | Recreate the editor tour and vertical listening comparison locally |

## Six rooms / 여섯 가지 공간

Try the listening room, treated studio, open gallery, wood lounge, meeting room and vocal booth. Switch off the heatmap to see the flooring. The six room presets use the same synthetic sources.

리스닝 룸, 흡음 스튜디오, 오픈 갤러리, 우드 라운지, 회의실, 보컬 부스를 비교해 보세요. 유리와 목재, 커튼, 흡음 패널의 외형은 재질을 구분하기 위한 표현입니다.

## Verification / 검증

[GitHub Actions](.github/workflows/verify.yml) runs the simulation and Chrome checks on pushes and pull requests to main. The same checks can be started manually in the Actions tab. The workflow has read-only repository access and no deployment step.

메인 브랜치에 변경을 푸시하거나 풀 리퀘스트를 열면 시뮬레이션과 브라우저 검증이 실행됩니다. 웹 배포나 릴리스 게시 단계는 없습니다.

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
