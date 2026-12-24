# Voice from a meeting room to the hallway · 회의실에서 복도까지, 목소리의 울림

How much does a voice echo as you walk out of a meeting room? Hear one voice with the echo that was measured at five spots along a 5 m path through an open door.

![Five spots from the meeting room to the hallway with the share of echo at each](comparison.png)

[Open the page](https://labs.atrn.ai/demo/acoustic/room-decay/replay.html?lang=en) · [한국어](#한국어) · [日本語](#日本語)

## Use it

Press **Listen**, then choose another spot. The sound keeps its place and only the echo changes. **Clap** makes the echo easiest to hear. The bars show the same result without sound.

| Spot | Share of echo | Time to fade (T20) | Clarity (C50) |
| --- | ---: | ---: | ---: |
| In the room, 2.5 m from the door | 14% | 0.68 s | 7.8 dB |
| In the room, 1.25 m from the door | 18% | 0.76 s | 6.7 dB |
| In the doorway | 22% | held back | 5.5 dB |
| In the hallway, 1.25 m from the door | 29% | 1.30 s | 3.9 dB |
| In the hallway, 2.5 m from the door | 20% | 1.25 s | 6.0 dB |

**See the detailed analysis** shows the fall of the sound against another spot, all values in a table, and which spots stay within a limit you enter for T20 or C50.

To use it offline, download this folder and open `replay.html`. It needs `rir-records.js` and `voice-clip.js` beside it. The language follows the browser and can be set with `?lang=ko`, `?lang=en` or `?lang=ja`.

## What is measured and what is not

- **Measured:** how sound from a loudspeaker in the room dies away. The published record has 101 spots at 5 cm intervals. Five of them are used here, with a line of sight to the loudspeaker. It is one building and one loudspeaker position.
- **Added by calculation:** the voice and the clap. Nobody sang there. The echo is noise that has the recorded energy in every 2.5 ms, so it carries the recorded speed of fading and no direction or tone colour of the real reflections.
- **Unknown:** how much quieter the sound is at each spot. The saved record starts every curve at 0 dB, so all five spots play equally loud. The page says nothing about how far speech carries or whether a room meets a standard. The shapes of the room and the hallway are a sketch.

## How it is calculated

- The first WAV channel is aligned to its largest sample. Backward integration of the squared samples gives the curve, saved every 2.5 ms up to 0.5 s.
- Share of echo = 1 / (1 + 10^(C50 / 10)). This is the energy that arrives more than 50 ms after the first sound.
- T20 extends the fall between −5 and −25 dB to 60 dB. It is held back where a straight line fits with R² below 0.98. The range in the table comes from fitting −5 to −20 dB and −10 to −25 dB. It is not a confidence interval. Frequencies are not separated and background noise is not corrected.
- For listening, each curve becomes a response: one impulse with the energy of the first 2.5 ms, then seeded noise scaled to the curve, continued at the T20 slope after 0.5 s. The page convolves the clip with all five responses at once and plays them in step.
- If the record is incomplete, or C50 and the curve disagree at 50 ms, the page shows a message instead of a result.

## Check it

```sh
python3 verify_replay.py            # Chromium and WebKit through Playwright
python3 verify_replay.py webkit     # one engine
```

The test integrates the response that is played and compares it with the published values: C50 within 0.02 dB, every saved point of the curve within 0.1 dB, and T20 within 4%. It also checks that nothing moves while the sound plays, the keys, phone, tablet and desktop widths, and the three languages.

`python3 extract_rir.py` rebuilds the records from the published WAV archive. It needs NumPy, curl and a network connection, and downloads only the selected records from the 5.5 GB file.

## 한국어

회의실에서 복도로 걸어 나가면 목소리가 얼마나 울릴까요? 문을 연 5 m 경로의 다섯 자리에서 실제로 잰 울림을 같은 목소리에 입혀 들려줍니다.

**들어 보기**를 누르고 자리를 바꿔 보세요. 소리는 이어지고 울림만 달라집니다. **박수**로 바꾸면 차이가 가장 잘 들립니다. 소리를 끄고도 막대에서 같은 결과를 볼 수 있습니다. 울림의 비율은 회의실 안 14%에서 문 바로 밖 29%로 늘었다가, 2.5 m 밖에서는 20%로 줄어듭니다.

- **측정한 것:** 회의실에 둔 스피커 소리가 사라지는 과정입니다. 5 cm 간격으로 잰 101곳 가운데 다섯 곳을 썼습니다. 건물 한 곳, 스피커 한 자리의 기록입니다.
- **계산으로 더한 것:** 노래와 박수입니다. 그 자리에서 녹음한 목소리가 아닙니다. 2.5 ms마다 기록된 에너지에 맞춘 잡음으로 울림을 만들었으며, 실제 반사음의 방향과 음색은 들어 있지 않습니다.
- **알 수 없는 것:** 자리마다 소리가 얼마나 작아지는지입니다. 저장된 곡선은 모두 0 dB에서 시작하므로 다섯 곳을 같은 크기로 들려줍니다. 말이 어디까지 들리는지, 기준을 만족하는지는 판단하지 않습니다. 방과 복도의 모양은 개략도입니다.

**자세한 분석 보기**에서 다른 자리와 감쇠 곡선을 비교하고, T20 상한이나 C50 하한을 넣어 맞는 자리를 확인할 수 있습니다. 문이 있는 자리는 곡선이 직선에 잘 맞지 않아 T20을 보류합니다. 오프라인에서 쓰려면 이 폴더를 받아 `replay.html`을 여세요.

## 日本語

会議室から廊下へ出ると、声はどれくらい響くでしょうか。開いたドアを通る5 mの経路の5か所で実際に測った響きを、同じ声に重ねて聴けます。

**聴く**を押して場所を変えてください。音は途切れず、響きだけが変わります。**拍手**にすると違いが最もわかりやすくなります。音を出さなくても、棒で同じ結果を確認できます。響きの割合は会議室の中の14%からドアのすぐ外では29%に増え、2.5 m外では20%に下がります。

- **測ったもの:** 会議室に置いたスピーカーの音が消える様子です。5 cm間隔で測った101か所のうち5か所を使っています。建物1か所、スピーカー1か所の記録です。
- **計算で加えたもの:** 歌と拍手です。その場で録音した声ではありません。響きは2.5 msごとに記録のエネルギーに合わせた雑音で、実際の反射音の方向や音色は含みません。
- **わからないこと:** 場所ごとに音がどれだけ小さくなるかです。保存した曲線はすべて0 dBから始まるため、5か所とも同じ大きさで再生します。声がどこまで届くか、基準を満たすかは判断しません。部屋と廊下の形は略図です。

**詳しい分析を見る**では、別の場所と減衰曲線を比べたり、T20の上限やC50の下限を入れて合う場所を確かめたりできます。ドアの位置は直線に合いにくいため、T20を保留します。オフラインで使うには、このフォルダをダウンロードして `replay.html` を開いてください。

## Credit and licensing

- Record: Thomas McKenzie, Sebastian Schlecht and Ville Pulkki (2021), [A dataset of measured room impulse responses for the transition between coupled rooms](https://doi.org/10.5281/zenodo.4506379), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Curves, estimates and the picture above are adapted from it. Keep the attribution and name your changes when you reuse them.
- Song: [Better Days, Courtney Odom](https://archive.org/details/femaleacapellavocals), [CC0](https://creativecommons.org/publicdomain/zero/1.0/). `voice-clip.js` holds four seconds of [voice.flac](../../voice.flac) as mono MP3.
- Code: the [MIT license](../../LICENSE) of this repository.
