// Within-device tail comparison. Exclude the dominant direct pulse.
function tailSample(ir,fs){
  function power(a,b){
    let sum=0;
    const start=Math.round(a*fs),end=Math.round(b*fs);
    for(let i=start;i<end;i++)sum+=ir[i]**2;
    return sum/(end-start);
  }
  const floor=Math.max(1e-20,power(.4,.52));
  const early=power(.02,.08),late=power(.08,.24);
  if(!(early>floor*10&&late>floor*2&&early>late&&early>ir[0]**2*1e-10))return null;
  return 10*Math.log10((late-floor)/(early-floor));
}
function phoneSummary(runs){
  const values=runs.map(r=>r.tail);
  if(values.length!==3||!values.every(Number.isFinite))return null;
  const spread=Math.max(...values)-Math.min(...values);
  if(spread>3)return null;
  return {value:middle(values),spread,processing:runs[0].processing};
}
function phoneSetup(){
  const root=$("labBody");
  root.insertAdjacentHTML("afterbegin",`<div id="phonePanel">
    <div class="line"><button class="active" id="quickMode">${W("휴대폰만","Phone only")}</button>
    <button id="externalMode">${W("외부 스피커","Stereo pair")}</button></div>
    <section id="phoneCard" class="card">
    <small>QUICK CHECK　 /　 15 s</small>
    <h2>${W("내 방, 얼마나 울릴까?","How long does sound linger?")}</h2>
    <svg viewBox="0 0 320 70" width="100%" aria-hidden="true">${Array.from({length:65},(_,i)=>{
      const h=3+60*Math.abs(Math.sin(i*.55))*Math.exp(-Math.abs(i-14)/20);
      return `<rect x="${i*4.9}" y="${35-h/2}" width="3" height="${h}" rx="1.5" fill="${i>30?"#db974d":"#38bca6"}"/>`;
    }).join("")}</svg>
    <p>${W("이어폰과 Bluetooth를 분리하고 음량을 낮추세요. 마이크와 스피커를 가리지 않게 귀 높이에 고정하세요.","Disconnect headphones and Bluetooth. Start at low volume. Keep the phone still at ear height with both ports clear.")}</p>
    <button class="active" id="quickStart">◎　${W("간편 측정 시작","Start phone check")}</button>
    <p>${W("마이크 허용 후 소리가 3번 납니다. 녹음은 기기 안에서만 처리합니다.","Allow microphone access for three sweeps. Audio stays on this device.")}</p>
    <div id="phoneResult" role="status"></div></section></div>`);
  function choose(on){
    root.classList.toggle("phoneOnly",on);
    $("quickMode").classList.toggle("active",on);
    $("externalMode").classList.toggle("active",!on);
    $("phoneCard").hidden=!on;
  }
  $("quickMode").onclick=()=>choose(true);
  $("externalMode").onclick=()=>choose(false);
  $("quickStart").onclick=()=>{
    $("phoneResult").replaceChildren();
    measureSweep("phone");
  };
  choose(true);
  if(lab.phone)phoneReport(lab.phone);
}
function phoneReport(result){
  $("phoneResult").innerHTML=result?`<h3>${W("후반 울림","Late energy")}　${fixed(result.value,1)} dB</h3>
    <p>${W("3회 편차","Spread")} ${fixed(result.spread,1)} dB · ${result.processing}</p>
    <p>${W("같은 기기에서 위치나 커튼 변경 전후를 비교하세요. 절대 잔향 시간이 아닙니다.","Compare positions or curtains on this device. This is a relative indicator, not RT60.")}</p>`:
    W("울림을 분리하지 못했습니다. 조용한 곳에서 휴대폰을 고정하고 다시 시도하세요.","No stable decay detected. Retry in quiet conditions with a steady phone.");
}
document.head.insertAdjacentHTML("beforeend",`<style>
#labBody.phoneOnly>:not(#phonePanel):not(#autoPanel),#labBody.phoneOnly #autoPanel>:not(#micStatus):not(#abortSweep):not(#runProgress){display:none!important}
#lab #phoneCard[hidden],#lab #phonePanel[hidden]{display:none!important}
#lab #phoneCard{margin-top:12px;background:linear-gradient(145deg,#42cab217,transparent)}
#lab #phoneCard small{color:var(--mint);font-weight:700;letter-spacing:2px}
#lab #phoneCard h2{font-size:21px;letter-spacing:-.6px;margin:6px 0}
#lab #quickStart{width:100%;font-size:16px;min-height:50px}
#lab #phoneResult:not(:empty){margin-top:12px;border-top:1px solid #809abb55;padding-top:10px}
#labBody.phoneOnly #runProgress{display:none}
</style>`);
