# Room decay · 회의실에서 복도까지

How much longer does sound linger across a doorway? Compare five recorded impulse responses along a 5 m path. The Korean-language viewer runs locally without a microphone or network connection.

![Measured decay at 3.75 m compared with the starting position](comparison.png)

## Energy by arrival time · 도달 시간별 에너지

Expand the energy comparison to see what fraction of each recording arrives before 50 ms, from 50 to 100 ms, and after 100 ms. Differences are percentage points relative to the selected reference. The shares come from the stored decay curves and do not measure absolute loudness.

두 위치의 에너지를 각각 100%로 놓고 세 시간대의 비중을 비교합니다. 기준점을 바꾸면 후기음 차이가 가장 큰 구간도 다시 계산합니다.

## Try it offline · 실행 방법

Download this directory and open [replay.html](replay.html) with [rir-records.js](rir-records.js) beside it. Choose a reference under **비교 기준**, then select a distance or press **기록 재생**. The dashed curve stays fixed. The solid curve changes every two seconds. With reduced motion enabled, select positions manually.

두 파일을 같은 폴더에 두고 HTML을 브라우저로 여세요. 비교 기준을 0 m로 설정하고 3.75 m를 누르면 추정 잔향 시간이 약 0.616초 더 길게 나타납니다. 2.5 m에서는 적합도가 낮아 비교를 보류합니다. 재생 간격은 실제 이동 시간과 무관합니다.

### Check clarity even when a decay fit is withheld

The C50 difference compares the current position with the reference. A positive difference means a larger share of energy arrives in the first 50 ms. This is independent of the T20 regression and does not establish speech intelligibility.

Before playback the viewer checks each 50 ms decay sample against the residual level implied by C50, using −10 log₁₀(1 + 10^(C50/10)). The 0.001 dB tolerance accounts for rounding both stored values. A mismatch stops playback and identifies the position. This checks internal consistency only, not calibration or file authenticity.

T20 비교가 보류돼도 기준 위치와의 C50 차이는 확인할 수 있습니다. 저장된 C50과 50 ms 감쇠값이 맞지 않으면 해당 위치를 표시하고 재생을 중단합니다.

## How to read the plot

- The first WAV channel is aligned to its largest absolute sample. Reverse integration of squared samples gives the normalized energy decay. The plot covers 500 ms at 2.5 ms intervals, with horizontal lines every 15 dB down to −60 dB.
- T20 extrapolates the −5 to −25 dB slope to a 60 dB decay. A comparison is withheld if either fit has R² below 0.98, a demonstration threshold. C50 compares energy in the first 50 ms after the peak with the remaining energy.
- The sensitivity range includes estimates from −5 to −20 and −10 to −25 dB. The percentage is the range width divided by the full-window estimate. It describes window dependence, not statistical confidence. No noise correction or octave filtering is applied.
- These are archived measurements with derived broadband estimates. The viewer does not measure the current room.

## Reproduce

Run from this directory with Python 3, Playwright, WebKit and Chrome installed.

```sh
python3 verify_replay.py
```

Optional regeneration with NumPy and curl requires network access. Run `python3 extract_rir.py` to replace the derived records from the published WAV ZIP using HTTP byte ranges. The script selects five of 101 positions from Meeting Room to Hallway, Source in Room 1, With Line of Sight. The viewer needs no original audio files.

## Credit and licensing

Thomas McKenzie, Sebastian Schlecht and Ville Pulkki (2021), [A dataset of measured room impulse responses for the transition between coupled rooms](https://doi.org/10.5281/zenodo.4506379), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The curves, estimates and their depiction in the screenshot are adapted from this dataset. Retain attribution and identify changes when reusing them. The experiment code uses the repository’s [MIT license](../../LICENSE).
