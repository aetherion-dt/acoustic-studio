"use strict";
// Page language and header, shared by every view. index.html picks the language before the first paint.
const Words=(()=>{
  const page=document.documentElement,el=id=>document.getElementById(id);
  // Japanese by its English text. Phrases whose Japanese depends on the place are given where they are used.
  const ja={
    // Meeting rooms
    "Attendees":"参加人数","people":"人","Lounge level":"ラウンジの騒音","Each adjacent room":"隣室の騒音 · 1室ごと","Voice at 1 m":"1 mでの話し声",
    "Open door area":"ドアの開き","Added treatment":"追加する吸音材","Lounge · door and wall":"ラウンジ · ドアと壁","Adjacent rooms · walls":"隣の会議室 · 壁",
    "Ventilation":"換気設備","Too small":"定員超過","Low speech margin":"声の余裕不足","Long decay":"残響が長い","Pass":"条件クリア",
    "Import a plan":"図面を読み込む","Synthetic acoustics, not measurements":"合成の音響モデル · 実測値ではありません","Which room lets you hear speech best?":"どの部屋なら話し声がよく聞こえるでしょう？",
    "Press a room. A larger speech margin means voices stand out more from the background.":"部屋を押してください。話し声の余裕が大きいほど、背景の音より声がはっきりします。",
    "Meeting setup":"会議の条件","Reset":"リセット","Export CSV":"CSVを保存","Noise energy share":"背景騒音の内訳","Speech margin by octave · dB":"帯域ごとの話し声の余裕 · dB",
    "Assumptions and octave data":"計算の前提と帯域ごとの数値",
    "Each room has one assumed lounge entrance. Imported geometry defines dimensions and adjacency, not actual doors or finishes. Direct paths and optional flanking are summed. RT averages Sabine estimates at 500 Hz and 1 kHz. Speech margin compares the direct voice at a seat with background. These are synthetic estimates, not measurements or certification.":
      "どの部屋にも共用ラウンジへの出入口が1つあると仮定しています。図面で決まるのは寸法と隣り合う関係だけで、ドアと材料は仮定の値です。直接接する壁と、選んだ回り込みの音を合計します。残響時間は500 Hzと1 kHzのセイビン式の平均、話し声の余裕は席に直接届く声と背景騒音の差です。実測、明瞭度の試験、防音の認証ではありません。",
    "Adjust with 3D":"3Dを見ながら調整","Team sync":"チーム会議","Rush hour":"混雑時","Workshop":"研修","Loud neighbors":"隣が会議中",
    "Compare representative seats · speech margin":"代表席の比較 · 帯域ごとの話し声の余裕","Two rooms required.":"会議室が2つ以上必要です。","No shared bands":"比べられる帯域がありません",
    "Largest gap ":"最大の差 ","No difference at displayed precision":"表示の桁では差がありません"," · Missing bands excluded":" · 値のない帯域は除外"," · Positive favors the selected room":" · プラスなら選んだ部屋が有利",
    "Comparison room":"比べる部屋","Room layout":"会議室の配置","Background noise":"背景騒音","Transmission":"音の伝わり方","Speech exposure":"室外への声の漏れ","TX source":"TX 話す部屋",
    "Amber lounge · Blue adjacent":"橙 ラウンジ · 青 隣室","Cards · speech margin":"カードの数値 · 話し声の余裕"," seats":"人用","Try ":"おすすめ ","Speech margin ":"話し声の余裕 ","No match":"おすすめなし",
    "No room meets every target.":"すべての条件を満たす部屋はありません。","Targets · enough seats, margin ≥10 dB and RT ≤0.8 s":"基準 · 定員以内、話し声の余裕10 dB以上、残響0.8秒以下",
    "Noise analysis":"騒音の分析","Talker distance ":"話す人まで ","Speech margin":"話し声の余裕","Background":"背景騒音","Speech at seat":"席での話し声","Estimated RT":"残響時間の推定",
    "Display range −20 to 30 dB, line at 10 dB, frequencies in Hz":"表示範囲 −20〜30 dB、基準線 10 dB、周波数 Hz","Voice":"話し声","Noise":"騒音","Unpin":"基準を解除","Pin setup":"基準にする",
    "Margin change in this room ":"同じ部屋の基準からの変化 ","Close the door":"ドアを閉める","Quiet adjacent rooms":"隣室の騒音を下げる","Quiet the lounge":"ラウンジの騒音を下げる","Add treatment":"吸音材を足す",
    "Main source":"主な騒音源"," adjoining room(s)":"室が隣接","Choose a room with more seats.":"人数に合う広い部屋を選んでください。","Margin +":"余裕 +","Try change":"適用して比べる",
    "No further adjustments in this range.":"この調整範囲では、ほかの提案はありません。",
    // Seats and roles
    "Admin · Compare":"管理者 · 部屋を比較","Guest · Quiet seat":"利用者 · 静かな席","Compare seats by band ↓":"席を帯域ごとに比較 ↓","Find a quiet seat":"静かな席を探す",
    "Synthetic estimates · One seat per room, lowest background noise first. Local selection only, no sensors or booking.":"合成の予測 · 部屋ごとの代表席を背景騒音の低い順に並べています。センサーや予約とはつながっておらず、選択はこの画面だけのものです。",
    "Synthetic · Quietest first · No booking or access rights.":"合成の予測 · 静かな順 · 選ぶだけで、予約はされません。","Choose seat":"この席を選ぶ","Undo":"取り消す",
    "No noise estimates. Check the admin floor plan.":"比べる騒音の値がありません。管理者の画面で図面を確認してください。","Quietest":"最も静か","Preview · ":"候補 · ","Selected · ":"選択中 · "," · Choose":"を選ぶ",
    "Storage unavailable · Session only.":"端末に保存できません · この画面だけの選択です。","Staff · Bookmark after choosing. The link includes the room code.":"スタッフ · 選んだあと、このアドレスをブックマークしてください。部屋コードが入ります。",
    "Staff · Saved in this link · ":"スタッフ · このアドレスに保存済み · ","Staff · Saved in this browser until cleared.":"スタッフ · 選択をこのブラウザーに保存します。取り消すと消えます。","Staff · Saved seat ":"スタッフ · 保存した席 ",
    "Owner · Read only":"オーナー · 閲覧のみ","Desk · Noise trend":"管理室 · 騒音の推移","Highest room background by time":"時間帯ごとに最も騒がしい部屋の背景騒音","Current settings · Example open issues ":"今の設定 · 未対応の例 ",
    "Synthetic dBA scenarios. Open items use current settings above an illustrative 40 dBA, separate from the trend. No tickets, sensors or access enforcement.":"合成の予測（dBA） · 推移とは別に、今の設定で40 dBAを超える部屋を示します。40 dBAは例として置いた基準で、実際の問い合わせ・センサー・権限とはつながっていません。",
    "No rooms above threshold":"基準を超える部屋はありません","Field · Single check":"現場 · 1か所の点検","Select a room":"点検する部屋を選ぶ",
    "Synthetic · Review against 40 dBA. Local demo only, no action or authorization.":"合成の予測 · 40 dBAを超えるか確認してください。模擬点検の記録はこの画面だけに残り、実際の作業や権限とは関係ありません。",
    "Choose one room.":"1か所選んでください。"," · Above threshold":" · 基準を超過"," · Within threshold":" · 基準以内"," · Demo checked":" · 模擬点検済み","Cancel":"取り消す","Undo check":"点検を取り消す","Confirm check":"点検を確定",
    // Buildings
    "Floor seat means":"階ごとの執務席平均","Zones":"区画","Meeting rooms":"会議室","Desks":"執務席","Synthetic · No sensors, booking or access control":"合成の予測 · 実際のセンサー・予約・権限とは未接続",
    "Compare two spaces":"2つの場所の騒音を比べる","Loudest floors":"騒音の大きい階","Check one zone":"1区画を点検","3 buildings · 100 floors · 12,000 seats":"3棟 · 100フロア · 12,000席",
    "Compare":"比べる対象","Building":"棟","All":"すべて","Floor":"階","Search code":"コード検索",
    "Ranges vary activity by ±3 dB. They are not measurement errors or confidence intervals.":"範囲は活動音を±3 dB変えたときの予測です。測定誤差や信頼区間ではありません。",
    "Highest first":"高い順","Lowest first":"低い順","Show more":"もっと見る","No matches. Check building, floor or code.":"該当なし · 棟、階、コードを確認してください。","Clear filters":"検索を消す","Range ":"予測の範囲 ",
    "Energy mean of 120 seats · meeting rooms excluded":"執務席120席のエネルギー平均 · 会議室を除く","Pinned · Select another space.":"基準に固定しました · 別の場所を選んでください。","Reference ":"基準 ","(from unrounded levels)":"（丸める前の値）",
    "Ranges overlap · ranking uncertain":"範囲が重なる · 順位は不確か","Ranges do not overlap":"範囲は重ならない","Clear comparison":"比較を消す","Pin reference":"比較の基準にする","Mark demo check":"模擬点検を記録",
    "Demo checked":"模擬点検済み","Selected · No booking":"選択中 · 予約ではありません","Bookmarks include the seat code":"ブックマークのアドレスに席コードが入ります","Level and uncertainty":"比較値と誤差を入力",
    "Example level (dBA)":"比較値の例 (dBA)","Assumed error ± (dB)":"仮定する誤差 ± (dB)","Enter level 0–140 and error 0–20.":"値0–140と誤差0–20を両方入力してください。","Overlaps prediction":"予測と重なる","Outside · recheck conditions":"範囲外 · 条件を再確認",
    // Construction
    "Default":"標準","Light partition":"軽量壁","Double stud":"二重壁","Concrete":"コンクリート","Glass":"単板ガラス","Laminated glass":"合わせガラス","Hollow":"軽量ドア","Solid":"木製ドア","Acoustic door":"防音ドア",
    "Carpet":"カーペット","Acoustic tile":"吸音天井","Duct":"ダクト経由","Plenum":"天井裏経由","Lounge wall":"ラウンジの壁","Door":"ドア","Shared walls":"隣室との壁","Door gap":"ドア下のすき間","Ceiling":"天井","Flanking in":"回り込む音",
    "Construction":"防音の設計","Noise vs default ":"標準の構成との差 ",
    "Shared walls affect both sides. Treatment area and door opening are global. Synthetic material curves.":"隣室との壁を変えると両側の部屋に反映されます。吸音材とドアの開きは全室共通です。材料の数値は合成の例です。",
    "Speech":"会話","Typing":"キーボード","Call":"オンライン会議","Plant":"空調","Event":"イベント","Day scenarios":"1日の場面","Custom":"自分で設定"," as a source":"から出る騒音",
    "This changes the noise received next door, not this room’s own reading.":"この部屋を騒音源にすると隣室に反映されます。この部屋自身の値は変わりません。","Activity":"騒音の種類","Level":"大きさ","Use common level":"共通の値を使う",
    // Layers
    "Rooms":"部屋","Paths":"経路","Privacy":"漏れ","Room mean · ":"部屋の平均 · ","Door leaf":"ドア本体","Opening":"開口・すき間","Flanking":"回り込み","HVAC":"換気","Received by path":"経路ごとに届く騒音","Listen":"騒音を聞く","Before":"基準",
    "Uniform room estimates. Arrow width tracks received level. Start at low volume. Two seconds of synthetic noise, no playback calibration.":"部屋の中は一様とみなした推定です。矢印の太さは届く大きさを表します。小さい音量から始めてください。2秒間の合成音で、絶対音量は校正していません。",
    "Stop":"停止","Unavailable":"再生できません","Lower":"低め","Check":"注意","Higher":"高め","Wall":"壁","Shared wall":"隣室との壁","Close door":"ドアを閉める","Seal gap":"すき間をふさぐ","Double partition":"二重壁",
    "Upgrade shared walls":"隣室との壁を強化","Seal flanking path":"回り込みを止める","Outbound speech minus local noise (dB)":"外に届く声 − 届く先の背景騒音 (dB)","Direct paths only":"直接の経路のみ","Lounge":"ラウンジ","Worst exposure change ":"最大の漏れの変化 ",
    "Higher ≥0 dB, lower below −10 dB. A dash means unmodeled. This cannot establish confidentiality or intelligibility.":"0 dB以上は高め、−10 dB未満は低めです。— は計算していません。秘密が守られることや、会話が聞き取れるかどうかは分かりません。",
    // Plan import
    "Build from plan":"図面から部屋を作る","PNG · JPEG · SVG · DXF lines · IFC rectangular spaces · PDF page 1 on supported browsers. Plans stay in this window.":"PNG · JPG · SVG · DXF（線） · IFC（長方形の空間） · PDF（対応ブラウザーで1ページ目）。図面はこの画面のメモリー内だけで処理します。",
    "Synthetic plan":"合成の例","Default rooms":"標準の部屋に戻す","Scale":"縮尺","Detect inside":"部屋の中を押す","Two corners":"2つの角","Build 3D":"3Dに反映",
    "Width/depth 2–50 m, height 2.2–8 m, up to 12 rooms. Facing edges within 35 cm count as adjoining. Applying clears the baseline and comparisons.":"幅と奥行き2〜50 m、高さ2.2〜8 m、最大12室。向かい合う辺の間隔が35 cm以下なら隣室とみなします。適用すると、固定した基準と比較の記録は消えます。",
    "Check dimensions, names and overlaps · ":"寸法、名前、重なりを確認してください · ","Enter a length and tap its endpoints. Sample top left room is 5 m deep.":"実際の長さを入力し、図面でその線の両端を押してください。例では左上の部屋の縦が5 mです。",
    "Tap opposite corners of a rectangle.":"長方形の部屋の対角を順に押してください。","Tap a blank area in an enclosed rectangle. Use two corners for broken outlines.":"閉じた長方形の部屋の中を押してください。壁が途切れているときは2つの角で指定します。",
    "Review IFC space dimensions and seat counts.":"IFC空間の寸法と定員を確認してください。","Only single-floor rectangular IfcSpace solids are supported.":"1フロアの長方形IfcSpaceだけに対応しています。",
    "This browser could not read the PDF. Try Safari or export a PNG.":"このブラウザーではPDFを読めませんでした。Safariで開くか、PNGに書き出してください。","Import failed. Use an image up to 16 MB or a DXF with LINE entities.":"読み込めませんでした · 16 MB以下の画像か、LINEで描かれたDXFを使ってください。",
    "Check length and use a longer reference.":"もっと長い基準線を指定し、長さを確認してください。","No closed outline. Use two corners.":"輪郭が見つかりません。2つの角で指定してください。","Check the size and room limit.":"部屋の寸法と数の上限を確認してください。",
    // Readings
    "Compare readings":"入力値と比較","Synthetic":"合成","User":"ユーザー","Matches a previous CSV import · ":"前に読み込んだCSVと重複 · ","Check quoting and field count.":"引用符と列の数を確認してください。","Missing required columns · ":"必須の列がありません · ",
    "Duplicate or unknown header. Optional columns are timestamp and unit.":"重複した列か未対応の列です。任意の列はtimestampとunitです。","Empty fields · ":"空の値 · ","Check date and time. Example 2026-01-01T09:00:00+09:00":"日時の形式を確認してください。例 2026-01-01T09:00:00+09:00",
    "Duplicate time for this room, metric and source.":"同じ部屋・指標・出所で時刻が重複しています。","Time runs backwards. Use ascending times after the last import.":"時刻が逆順です。前の記録より後の時刻から、早い順に入力してください。",
    "Duplicate undated record. Include timestamp to distinguish repeats.":"時刻のない同じ記録です。繰り返しの測定はtimestamp列で区別してください。","Wrong unit · ":"単位の誤り · ","expected ":"必要な単位 ","Use a number in value and a separate unit column · ":"valueには数値だけ、単位はunit列に入力してください · ",
    "Use user or synthetic for source.":"sourceはuserかsyntheticです。","Enter a number without units.":"単位を付けずに数値を入力してください。","Value outside the allowed range.":"この指標で入力できる範囲を確認してください。","Room name does not match this layout.":"今の図面の部屋名と一致しません。",
    "Use tail_db, background_dba or rt_s.":"指標はtail_db、background_dba、rt_sのいずれかです。","No data rows.":"データの行がありません。","Limit: 128 KiB, 100 entries total.":"最大128 KiB、記録は合計100件までです。","Check your UTF-8 CSV file.":"UTF-8のCSVファイルか確認してください。",
    "Comparisons":"比較の記録","No entries. Enter a reading or try a synthetic example.":"まだ入力がありません。値を入力するか、合成の例で試してください。","User supplied":"ユーザー入力","Demo":"例","Manual":"手入力","Remove":"削除","Model":"予測","Entry":"入力","Current model":"今の予測",
    "Enter the late/early power ratio from a phone check. The model assumes exponential decay.":"スマホの簡易測定に出た、後半と前半のエネルギー比を入力してください。予測は残響時間から一定の減り方を仮定した推定です。",
    "Enter mean RT at 500 Hz and 1 kHz in seconds. Do not enter a phone ratio.":"500 Hzと1 kHzの残響時間の平均を秒で入力してください。簡易測定のdBとは別の値です。",
    "Use A-weighted background noise with the talker silent. Do not enter dBFS or relative dB.":"誰も話していないときの、A特性の背景騒音だけを入力してください。dBFSや相対値は使えません。",
    "Compare with model":"予測と入力値を比べる","Close":"閉じる","Local only · No microphone · Reloading or applying a plan clears entries":"この端末だけで処理 · マイクは使いません · 再読み込みや図面の適用で記録は消えます","Room":"部屋","Metric":"指標","Manual entry":"値を入力","Reading":"入力値",
    "Add":"追加","Load CSV":"CSVを読み込む","Synthetic demo":"合成の例","CSV format and limits":"CSVの形式と範囲",
    "Optional timestamp and unit. Use increasing times per room, metric and source across imports. Example 2026-01-01T00:00:00Z. Match units exactly.":"任意の列 · timestamp、unit。同じ部屋・指標・出所の記録は、前のCSVに続けて時刻の順に入力してください。時刻の例 2026-01-01T09:00:00+09:00。単位は下の表記と一致させてください。",
    "Match room names exactly. Use user or synthetic as source.":"今の部屋名と正確に一致させてください。出所はuserかsyntheticです。","Save synthetic CSV":"合成の例をCSVで保存","Clear all":"すべて消す",
    "Difference = entry − current model. Center is zero, ends are ±10 dB or ±0.5 s. Values update with settings. Entries are unverified.":"差 = 入力 − 今の予測。棒の中央が0、両端が±10 dBまたは±0.5秒です。設定を変えると計算し直します。入力値は検証していません。","Clear all comparisons?":"比較の記録をすべて消しますか？",
    " · File not imported":" · ファイルは読み込んでいません","Phone · late/early":"スマホ測定 · 後半/前半","Mid-band RT":"中音域の残響時間",
    // Drawing
    "Plan":"平面","Seat":"席から","Drag to pan · Pinch to zoom":"ドラッグで移動 · 2本指で拡大","Drag to look around":"ドラッグで見回す","Drag · Pinch to zoom":"1本指で回転 · 2本指で移動と拡大",
    // Guide
    "Noise summary":"騒音のまとめ","Select a building. Louder floors appear first.":"棟を選んでください。上にある階ほど平均の騒音が大きくなります。","Compare the bars. Taller bars mean louder peak rooms.":"時間ごとの棒を比べてください。高いほど、その時間に最も騒がしい部屋の騒音が大きくなります。",
    "Demo check":"模擬点検","Select a zone to see the range. Higher dBA means louder.":"区画を押すと予測の範囲が出ます。dBAが高いほど騒がしくなります。","Choose a location and check it against the example 40 dBA limit.":"1か所を選び、例の基準40 dBAを超えるか確認してください。",
    "Select a candidate. Lower dBA means quieter.":"一覧から候補を押してください。dBAが低いほど静かです。","Compare floor noise":"階ごとの騒音を比べる","Pin a reference and select another floor. Positive means louder.":"基準を固定して別の階を押してください。差がプラスなら、その階のほうが騒がしくなります。",
    "Choose a meeting room":"会議室を選ぶ","Switch to dark":"ダーク表示にする","Switch to light":"ライト表示にする"
  };
  const japanese=en=>Array.isArray(en)?en.map(japanese):ja[en]??en;
  const pick=(ko,en,jp)=>page.lang==="ko"?ko:page.lang==="ja"?jp??japanese(en):en;
  const store={get:key=>{try{return localStorage.getItem(key)}catch{return null}},set:(key,value)=>{try{localStorage.setItem(key,value)}catch{}}};
  let redraw=()=>{};

  // What to do in the view that is open.
  function guideText(){
    const params=new URLSearchParams(location.search),role=params.get("role"),campus=params.get("scale")==="campus";
    if(role==="owner")return [pick("소음 요약","Noise summary"),campus?pick("동을 선택하세요. 목록 위쪽일수록 평균 소음이 큽니다.","Select a building. Louder floors appear first."):
      pick("시간별 막대를 비교하세요. 높을수록 그 시간에 가장 시끄러운 방의 소음이 큽니다.","Compare the bars. Taller bars mean louder peak rooms.")];
    if(role==="field")return [pick("모의 점검","Demo check"),campus?pick("구역을 누르면 예측 범위가 나옵니다. dBA가 높을수록 시끄럽습니다.","Select a zone to see the range. Higher dBA means louder."):
      pick("한 곳을 선택하고 40 dBA 예시 기준을 넘는지 확인하세요.","Choose a location and check it against the example 40 dBA limit.")];
    if(role==="staff"||role==="guest"||(!campus&&document.body.classList.contains("guest")))
      return [pick("조용한 자리 찾기","Find a quiet seat"),pick("목록에서 후보를 누르세요. dBA가 낮을수록 조용합니다.","Select a candidate. Lower dBA means quieter.")];
    if(campus)return [pick("층별 소음 비교","Compare floor noise"),pick("기준을 고정하고 다른 층을 누르세요. 차이가 양수면 그 층이 더 시끄럽습니다.","Pin a reference and select another floor. Positive means louder.")];
    return [pick("회의실 고르기","Choose a meeting room"),pick("방을 누르세요. 말소리 여유가 클수록 배경 소음보다 목소리가 또렷합니다.","Press a room. A larger speech margin means voices stand out more from the background.")];
  }
  function guide(open){
    if(open)[el("guideGoal").textContent,el("guideStep").textContent]=guideText();
    el("guidePanel").hidden=!open;
    el("guide").setAttribute("aria-expanded",String(open));
  }
  function header(){
    const light=document.body.classList.contains("light");
    el("lang").value=page.lang;
    el("theme").textContent=light?"☾":"☀";
    el("theme").setAttribute("aria-label",light?pick("어두운 화면으로","Switch to dark"):pick("밝은 화면으로","Switch to light"));
    for(const link of document.querySelectorAll("#back,#toStudio")){
      const url=new URL(link.href);
      url.searchParams.set("lang",page.lang);
      link.href=url;
    }
    guide(!el("guidePanel").hidden);
  }
  el("lang").onchange=()=>{
    page.lang=el("lang").value;
    store.set("language",page.lang);
    const url=new URL(location.href);
    if(url.searchParams.has("lang")){
      url.searchParams.set("lang",page.lang);
      history.replaceState(null,"",url);
    }
    header();redraw();
  };
  el("theme").onclick=()=>{
    store.set("mode",document.body.classList.toggle("light")?"light":"dark");
    header();
  };
  el("guide").onclick=()=>guide(el("guidePanel").hidden);
  document.addEventListener("click",e=>{if(!e.target.closest("#guidePanel,#guide"))guide(false)});
  document.addEventListener("keydown",e=>{
    if(e.key==="Escape"&&!el("guidePanel").hidden){guide(false);el("guide").focus()}
  });
  document.body.classList.toggle("light",store.get("mode")!=="dark");
  header();
  return {pick,guideText,onchange:f=>redraw=f,get code(){return page.lang}};
})();
