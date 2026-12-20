/* Mobile first-listen view for the hosted edition. Reuse the stereo solver. */
;(()=>{
 const by=id=>document.getElementById(id)
 const bar=document.createElement('section')
 bar.id='firstListen'
 bar.dataset.local=''
 bar.innerHTML='<div><strong></strong><button id="advancedListen"></button></div><p></p><div id="seatPair"><button id="seatA"></button><button id="seatB"></button></div><output aria-live="polite"></output>'
 by('labDock').before(bar)
 let easy=!location.hash&&!location.search
 function paint(){
  const en=document.documentElement.lang==='en'
  document.body.classList.toggle('simpleListen',easy)
  bar.querySelector('strong').textContent=easy?(en?'Compare two seats':'두 자리에서 들어보기'):(en?'Studio controls':'스튜디오 도구')
  by('advancedListen').textContent=easy?(en?'All controls':'전체 도구'):(en?'Quick listen':'간편 청취')
  bar.querySelector('p').textContent=en?'Use headphones. Tap A, then B to compare when each speaker reaches you.':'헤드폰을 착용하고 A와 B를 눌러 양쪽 소리의 도착 시간 차이를 비교하세요.'
  by('seatA').textContent=en?'A · Left seat':'A · 왼쪽 자리'
  by('seatB').textContent=en?'B · Equal distance':'B · 같은 거리'
  sync()
 }
 function sync(){
  const out=bar.querySelector('output')
  if(out.textContent!==by('finding').textContent)out.textContent=by('finding').textContent
  for(const [to,from] of [['seatA','offset'],['seatB','align']]){
   by(to).disabled=by(from).disabled
   by(to).setAttribute('aria-pressed',by(from).classList.contains('on'))
  }
 }
 by('advancedListen').onclick=()=>{
  easy=!easy
  if(easy)document.querySelector('[data-mode-btn="phones"]').click()
  paint()
 }
 for(const [to,from] of [['seatA','offset'],['seatB','align']])by(to).onclick=()=>by(from).click()
 const observer=new MutationObserver(sync)
 for(const id of ['finding','offset','align'])observer.observe(by(id),{childList:true,subtree:true,attributes:true,attributeFilter:['class','disabled']})
 new MutationObserver(paint).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
 paint()
})()
