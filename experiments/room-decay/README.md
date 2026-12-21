# Room decay · 회의실에서 복도까지

How much longer does sound linger across a doorway? Compare five recorded impulse responses along a 5 m path. The Korean-language viewer runs locally without a microphone or network connection.

![Measured decay at 3.75 m compared with the starting position](comparison.png)

## Screen positions by T20 and C50 · 목표 시간 비교

Open **잔향 시간과 명료도 목표로 위치 찾기** and enter your upper limit in seconds. At 0.8 s, the full sensitivity range at 0 m is within the limit. The 1.25 m range crosses it, the 2.5 m fit is withheld, and the two remaining ranges exceed it. Select a row to inspect its curve.

- **목표 이내** means the upper endpoint is at or below the limit.
- **경계** means the lower endpoint meets the limit but the upper endpoint exceeds it.
- **초과** means the entire range exceeds the limit.
- **적합도 보류** takes precedence when R² is below 0.98.

Optionally set **C50 하한** to require a minimum clarity value. With T20 ≤ 1.4 s and C50 ≥ 6 dB, only 0 m and 1.25 m meet both criteria. The comparison uses the stored three-decimal C50 value shown in each row. **C50 미달** flags insufficient clarity even when the decay range passes. A low-fit T20 remains withheld regardless of clarity. Clear the second field to screen by T20 alone.

C50 하한은 선택 사항입니다. 예를 들어 T20 상한 1.4초와 C50 하한 6 dB를 함께 적용하면 0 m와 1.25 m 두 위치가 남습니다. C50은 위치별 행에 표시한 소수점 세 자리 값으로 비교합니다.

입력한 목표는 사용자가 정한 비교 조건입니다. 회귀 구간에 따른 민감도를 비교하며, 법정 기준 충족이나 실제 공간의 적합성을 판정하지 않습니다.

### Does the fitting window change the decision? · 추정 범위별 후보 수

The viewer counts positions using the upper endpoint, the default T20 and the lower endpoint of each position’s fitting-window range. Low-fit readings and positions below the optional C50 minimum stay excluded throughout. The upper-endpoint count still drives the threshold suggestions. The two endpoint scenarios combine individual extrema, which may come from different windows. They do not estimate probabilities or confidence bounds.

T20 상한 0.8초, C50 하한 6 dB, 필요 위치 2곳을 입력해 보세요. 기본값으로는 2곳이 통과하지만 범위 상단에서는 1곳만 남습니다. 1.25 m 위치가 경계에 있으므로 조건을 바꾸기 전에 이 지점의 기록을 확인할 수 있습니다.

### Simulate an outage · 장애 영향과 복구 판단

After entering a T20 limit and required count, open **장애 모의**. Toggle unavailable locations to compare the original, remaining and fully restored candidate counts. Only locations that passed the original screen can restore capacity. The viewer lists those positions and the minimum number needed, or the remaining shortfall after full recovery. Other reports keep the original baseline.

T20 상한 1.4초, C50 하한 6 dB, 필요 수 2곳에서 0 m와 1.25 m를 제외하면 두 곳 모두 복구해야 합니다. 보류 위치를 복구해도 충족 수는 늘지 않습니다. 실제 장애 감지나 장비 제어 없이 저장된 측정값이 그대로 유지된다고 가정합니다.

### Prioritize adjacent transitions · 인접 구간 점검 순서

Enter a T20 limit and optionally a C50 minimum. Open **인접 구간 점검 순서** to compare adjacent positions from the meeting room toward the hallway. This screening rule lists a newly missed target first, then consecutive misses, pairs with a borderline or withheld fit, and finally recovery or continued compliance. Within each category, larger absolute changes in the −20 dB crossing time come first. Select a pair to inspect both curves and the highlighted threshold. The ranking excludes simulated outages and does not diagnose a physical fault.

T20 상한 1.4초와 C50 하한 7 dB를 입력하면 0 m에서 1.25 m로 이동할 때 명료도 목표를 벗어납니다. 이 구간의 −20 dB 도달 시간 차이는 +27.5 ms입니다. 보류된 측정이 포함된 구간은 변화량이 더 커도 측정 확인 대상으로 표시합니다.

### Compare inspection priorities before and after changing targets · 점검 순서 전후 비교

In the adjacent transitions panel, select **현재 목표와 점검 순서 고정** and change either acoustic threshold. Each row compares the same pair of locations with its pinned classification and position in the list. The summary counts classification changes and rank movements separately. These counts can overlap. Releasing the comparison keeps the current targets. Reloading clears the snapshot.

T20 상한 1.4초와 C50 하한 6 dB에서 점검 순서를 고정한 뒤 C50 하한을 7 dB로 높이면 0–1.25 m 구간이 4순위에서 1순위로 바뀝니다. 동일한 실측 기록에 다른 기준을 적용한 결과이며 시공 전후 측정 비교는 아닙니다.

### Compare two outage scenarios · 장애 조합 비교

Select unavailable locations, then press **현재 조합을 비교 기준으로 고정**. Change the current selection to compare the remaining count and the margin or shortfall against your required count. Only the unavailable locations are pinned. Both scenarios use the current acoustic targets, and refreshing clears the comparison. These are hypothetical outages, not a live availability feed.

T20 상한 1.4초, C50 하한 6 dB, 필요 수 2곳에서 2.5 m 위치만 제외하고 조합을 고정하세요. 현재 장애를 해제한 뒤 0 m만 제외하면 같은 한 곳의 장애라도 남은 후보가 2곳에서 1곳으로 줄어듭니다. 비교 기준을 해제하면 현재 조합만 남습니다.

### Would rechecking a withheld fit change the decision? · 재측정 우선순위

When the requested count is not met, the viewer holds all other readings and C50 values fixed. It adds only withheld positions that meet the optional C50 minimum to a hypothetical upper bound. Select a candidate to inspect its archived curve. No sensor is activated and the current count stays unchanged.

T20 상한 1.4초로 5곳이 필요하면 현재 4곳만 통과합니다. 2.5 m 위치를 다시 측정해 T20이 통과할 경우에만 5곳이 될 수 있습니다. C50 하한을 6 dB로 설정하면 이 위치는 명료도도 미달하므로 T20만 다시 확인할 후보에서 제외됩니다. 이 상한은 재측정 결과를 예측하지 않습니다.

### How many measured positions do you need? · 필요한 위치 수

Choose **필요한 측정 위치 수** to see the shortfall. The viewer holds one criterion fixed and finds the smallest relaxation of the other that would include the requested number of positions. It ranks eligible upper T20 endpoints in ascending order or C50 values in descending order. Low-fit positions stay excluded. The inputs never change automatically.

예를 들어 3곳이 필요하고 T20 상한이 1.4초, C50 하한이 6 dB이면 C50 하한을 5.964 dB로 바꾸는 경우에 3곳이 포함됩니다. T20만 변경해서는 부족합니다. 이 계산은 저장된 측정 위치에만 적용하며 실제 좌석 수나 예약 가능 여부를 뜻하지 않습니다.

### Which requirement limits the choices? · 조건별 후보 수

Enter both limits to compare the number of candidates under each requirement alone. Both counts use the same positions with usable T20 fits. At 1.4 s and 6 dB, four pass the T20 limit, two pass the C50 limit and two pass both. The remaining two eligible positions miss only the clarity target. The fifth position is withheld from both counts.

두 조건을 입력하면 T20만 경계·초과인 곳, C50만 미달인 곳, 두 조건을 모두 충족하지 못한 곳을 중복 없이 집계합니다. 적합도 보류 위치는 비교 대상에서 별도로 제외합니다. 입력한 목표를 자동으로 변경하지 않습니다.

### How far is a position from the targets? · 목표와의 차이

Each flagged position shows the amount by which the upper T20 estimate exceeds your limit and any C50 shortfall. At 5 m, limits of 0.8 s and 6 dB give a T20 range endpoint 0.5198 s over target and a C50 shortfall of 0.036 dB. A withheld fit has no T20 gap. Differences smaller than the displayed precision use a less-than sign.

T20은 추정 범위 상단을 기준으로 초과량을 계산합니다. 적합도가 낮으면 초과량은 보류하고 C50 부족량만 확인합니다. 이 숫자는 목표와 저장된 추정값의 차이이며 시공 효과나 측정 정확도를 나타내지 않습니다.

## Decay milestones · 감쇠 단계별 도달 시간

Open **감쇠 단계별 비교 · 가장 큰 변화로 이동** to compare the first stored sample at or below −10, −20 and −30 dB after each peak. Positive differences mean a later crossing at the current position. Equal sample times have 2.5 ms resolution. If either decay never reaches the threshold in the 500 ms window, the viewer withholds the difference. These sample times do not depend on the T20 fit or playback speed.

0 m를 기준으로 3.75 m를 선택하면 −10 dB에 55 ms, −20 dB에 162.5 ms 늦게 도달합니다. −30 dB는 현재 위치에서 500 ms 안에 도달하지 않아 차이를 표시하지 않습니다.

### Jump to the largest change · 우선 확인할 구간

Choose a shortcut to pause playback, set the preceding location as reference and highlight the matching threshold. The viewer ranks absolute crossing-time changes between adjacent saved positions across all three levels. It retains ties and lists transitions into or out of the 500 ms window separately.

2.5 m에서 3.75 m로 이동하면 −20 dB 도달 시점이 232.5 ms에서 332.5 ms로 늦어집니다. 같은 구간의 −30 dB 미도달 전환은 시간 차이 순위에서 제외합니다. 저장 위치 사이의 비교이며 시간 경과에 따른 건물 상태 변화는 아닙니다.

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

### Incomplete recordings · 기록 누락 검사

Before playback, the viewer checks the five expected positions in order and all 201 decay samples per position (0–500 ms in 2.5 ms steps). A missing position or invalid sample stops the comparison. The message identifies the first affected position and, for a sample, its time. Reopen the complete saved dataset to retry.

위치나 샘플이 빠진 경우 누락값을 보간하거나 남은 위치만으로 후보 수를 계산하지 않습니다. 오류에 표시된 첫 위치와 시간을 확인하고 전체 저장본을 다시 여세요.

## Reproduce

Run from this directory with Python 3, Playwright, WebKit and Chrome installed.

```sh
python3 verify_replay.py
```

Optional regeneration with NumPy and curl requires network access. Run `python3 extract_rir.py` to replace the derived records from the published WAV ZIP using HTTP byte ranges. The script selects five of 101 positions from Meeting Room to Hallway, Source in Room 1, With Line of Sight. The viewer needs no original audio files.

## Credit and licensing

Thomas McKenzie, Sebastian Schlecht and Ville Pulkki (2021), [A dataset of measured room impulse responses for the transition between coupled rooms](https://doi.org/10.5281/zenodo.4506379), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The curves, estimates and their depiction in the screenshot are adapted from this dataset. Retain attribution and identify changes when reusing them. The experiment code uses the repository’s [MIT license](../../LICENSE).
