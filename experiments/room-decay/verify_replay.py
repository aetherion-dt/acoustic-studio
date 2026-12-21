from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parent
url=(root/'replay.html').as_uri()
with sync_playwright() as pw:
    for width in (390,820,1440):
        touch=width<1000
        b=pw.webkit.launch() if touch else pw.chromium.launch(channel="chrome")
        p=b.new_page(viewport=dict(width=width,height=844),is_mobile=touch,has_touch=touch)
        p.set_default_timeout(4000)
        errors=[]
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.route('http**/*',lambda r:r.abort())
        p.goto(url)
        click=p.tap if touch else p.click
        assert p.is_visible('#panel') and p.inner_text('#rt')=='0.682 s'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth && play.getBoundingClientRect().bottom<=innerHeight')
        labels=p.locator("#steps button").evaluate_all("buttons=>buttons.map(b=>b.getAttribute('aria-label'))")
        assert [s.split("변동폭 ")[1].split(",")[0] for s in labels]==['18.0%','17.7%','29.0%','15.1%','13.0%']
        assert [s.endswith("보류") for s in labels]==[False,False,True,False,False]
        assert p.locator("#steps button").evaluate_all("bs=>bs.every(b=>b.clientWidth>=44&&b.scrollWidth<=b.clientWidth)")
        click("#crossings summary")
        def differences():
            return p.locator("#crossRows td:last-child").all_text_contents()
        assert differences()==["동일"]*3
        assert p.evaluate("crossingMs([0,-10,-10],-10)")==2.5
        assert p.evaluate("crossingMs([...Array(200).fill(0),-30],-30)")==500
        assert p.locator("#jumps button").count()==2
        assert "최대 변화 +100 ms" in p.inner_text("#jumps")
        assert p.evaluate("findChanges([{curve:[0,-30]},{curve:[0,0,-30]}]).length")==3
        assert p.evaluate("findChanges([{curve:[0]},{curve:[0]}]).length")==0
        assert p.evaluate("findChanges([{curve:[0,0,-10]},{curve:[0,-10]}])[0].text")=="최대 변화 -2.5 ms"
        click("#play")
        click("#jumps button:first-child")
        assert p.input_value("#reference")=="2" and p.inner_text("#pos")=="3.75 m"
        assert p.inner_text("#crossRows .selected th")=="-20 dB"
        assert differences()==["+35","+100","—"] and "정지" in p.inner_text("#status")
        click("#steps button:first-child")
        click("#jumps button:last-child")
        assert p.locator("#jumps [aria-pressed=true]").count()==1
        assert p.inner_text("#crossRows .selected th")=="-30 dB"
        assert differences()[-1]=="—"
        p.select_option("#reference","0")
        click("#steps button:nth-child(4)")
        assert differences()==["+55","+162.5","—"]
        assert p.locator("#crossRows .miss").count()==1
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.select_option("#reference","3")
        assert differences()==["동일","동일","—"]
        click("#steps button:first-child")
        assert differences()==["-55","-162.5","—"]
        p.select_option("#reference","0")
        click("#crossings summary")
        click("#energy summary")
        assert "차이 없음" in p.inner_text("#energyNote")
        click("#steps button:nth-child(4)")
        assert p.locator("#parts td:last-child").all_text_contents()==["-14.7%p","+6.1%p","+8.6%p"]
        assert p.inner_text("#parts .largest th")=="100 ms 이후"
        assert "100 ms 이후 8.6%p 증가" in p.inner_text("#energyNote")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.select_option("#reference","3")
        click("#steps button:first-child")
        assert p.locator("#parts td:last-child").all_text_contents()==["+14.7%p","-6.1%p","-8.6%p"]
        assert "감소" in p.inner_text("#energyNote")
        assert p.evaluate("rows.every(r=>Math.abs(energyShares(r).reduce((a,b)=>a+b)-100)<1e-9)")
        p.select_option("#reference","0")
        click("#energy summary")
        initial=p.get_attribute('#curve','points')
        click('#play')
        p.wait_for_function("document.querySelector('#pos').textContent==='1.25 m'")
        click('#play')
        assert p.get_attribute('#curve','points')!=initial
        assert "-1.1 dB" in p.inner_text("#clarityChange")
        assert differences()==["+10","+27.5","+62.5"]
        reference=p.get_attribute('#curve','points')
        p.select_option('#reference','1')
        assert p.inner_text("#clarityChange")=="C50 기준 위치"
        assert p.get_attribute('#baseline','points')==reference and '현재 위치가 비교 기준' in p.inner_text('#readout')
        click('#steps button:first-child')
        assert "+1.1 dB" in p.inner_text("#clarityChange")
        assert '-0.076 s'  in p.inner_text('#readout')
        click('#steps button:last-child')
        assert '+0.492 s' in p.inner_text('#readout')
        p.select_option('#reference','2')
        assert "+0.5 dB" in p.inner_text("#clarityChange")
        assert '기준 위치 적합도 낮음'  in p.inner_text('#readout')
        assert p.inner_text('#rt')=='1.250 s'
        p.select_option('#reference','0')
        assert p.get_attribute('#baseline','points')==initial
        click('#steps button:nth-child(3)')
        assert p.inner_text('#rt')=='보류' and '낮은 적합도' in p.inner_text('#quality')
        assert '기준 대비' not in p.inner_text('#readout')
        assert "-2.3 dB · 초기음 비중 감소" in p.inner_text("#clarityChange")
        assert p.evaluate("play.getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth")
        assert p.get_attribute('#fitLine','x1') and p.inner_text('#clarity')=='5.5 dB'
        click('#steps button:nth-child(4)')
        assert '기준 대비' in p.inner_text('#readout') and '신뢰구간 아님' in p.inner_text('#quality')
        assert '낮은 적합도' not in p.inner_text('#quality')
        click('#play')
        p.wait_for_function("document.querySelector('#next').disabled")
        assert '정지' in p.inner_text('#status') and p.inner_text('#rt')=='1.250 s'
        p.emulate_media(reduced_motion='reduce')
        p.locator('#play').wait_for(state='hidden')
        click('#prev')
        assert p.inner_text('#clarity')=='3.9 dB'
        for score,blocked in [(0.9799,True),(0.98,False)]:
            p.evaluate("x=>window.rirRecords[0].r2=x",score)
            click('#steps button:first-child')
            assert (p.inner_text('#rt')=='보류')==blocked
            assert p.get_attribute('#steps [aria-pressed=true]','aria-label').endswith("보류" if blocked else "통과")
            click('#steps button:last-child')
            assert ('기준 대비' not in p.inner_text('#readout'))==blocked
        assert not errors,errors
        click("#targetBox summary")
        p.fill("#target","0.8")
        assert p.locator("#targetList b").all_text_contents()==["목표 이내","경계","적합도 보류","초과","초과"]
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        for limit,expected in [("0.7259","목표 이내"),("0.6034","경계"),("0.6033","초과")]:
            p.fill("#target",limit)
            assert p.locator("#targetList b").first.inner_text()==expected
        assert "0 / 5" in p.inner_text("#targetSummary")
        for invalid in ["-1","0",""]:
            p.fill("#target",invalid)
            assert p.locator("#targetList button").count()==0
        p.fill("#target","1.4")
        assert "4 / 5" in p.inner_text("#targetSummary")
        p.fill("#minClarity","6")
        click("#priority summary")
        assert "연속 미달 · 3.75 m → 5 m" in p.inner_text("#pairs button:first-child")
        click("#pinPriority")
        assert "분류 변경 0구간 · 순위 변경 0구간" in p.inner_text("#priorityDiff")
        p.fill("#minClarity","5")
        assert "분류 변경 1구간 · 순위 변경 4구간" in p.inner_text("#priorityDiff")
        assert "측정 확인 · 2.5 m → 3.75 m" in p.inner_text("#pairs button:first-child")
        p.fill("#minClarity","7")
        assert "목표 이탈 · 0 m → 1.25 m" in p.inner_text("#pairs button:first-child")
        assert "+27.5 ms" in p.inner_text("#pairs button:first-child")
        assert "4순위 → 1순위 · 목표 회복·유지 → 목표 이탈" in p.inner_text("#pairs button:first-child .shift")
        assert "고정 T20 ≤ 1.4초 · C50 ≥ 6 dB" in p.inner_text("#priorityDiff")
        click("#pinPriority")
        assert not p.text_content("#priorityDiff") and not p.locator(".shift").count()
        assert p.input_value("#minClarity")=="7"
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        click("#pairs button:first-child")
        assert p.input_value("#reference")=="0" and p.inner_text("#pos")=="1.25 m"
        assert p.inner_text("#crossRows .selected th")=="-20 dB"
        p.fill("#target","0.8")
        assert "경계" in p.inner_text("#pairs") and "목표 이탈" not in p.inner_text("#pairs")
        p.fill("#target","")
        assert p.is_hidden("#priority") and not p.text_content("#pairs")
        p.fill("#target","1.4")
        p.fill("#minClarity","6")
        click("#priority summary")
        p.select_option("#need","3")
        assert "5.964 dB" in p.inner_text("#options") and "T20만 변경해도 부족" in p.inner_text("#options")
        assert p.input_value("#target")=="1.4" and p.input_value("#minClarity")=="6"
        p.select_option("#need","2")
        assert "변경 불필요" in p.inner_text("#options")
        click("#outage summary")
        assert "목표 유지" in p.inner_text("#recovery")
        click("#offline button:nth-child(3)")
        assert "현재 2" in p.inner_text("#recovery")
        click("#pinOutage")
        assert "충족 위치 수 동일" in p.inner_text("#risk")
        click("#offline button:nth-child(3)")
        click("#offline button:first-child")
        assert "현재 후보 1곳 감소" in p.inner_text("#risk")
        assert p.locator("#risk tbody tr:first-child td").all_text_contents()==["2.5 m","0 m"]
        assert p.locator("#risk tbody tr:last-child td").all_text_contents()==["목표 일치","1곳 부족"]
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        click("#offline button:nth-child(3)")
        click("#offline button:first-child")
        click("#offline button:first-child")
        click("#offline button:nth-child(2)")
        assert "최소 2곳" in p.inner_text("#recovery") and "2.5 m" not in p.inner_text("#recovery")
        assert "두 조건 충족 2 / 5" in p.inner_text("#targetSummary")
        click("#offline button:first-child")
        assert "최소 1곳" in p.inner_text("#recovery")
        p.select_option("#need","3")
        assert "전체 복구 후에도 1곳 부족" in p.inner_text("#recovery")
        assert p.locator("#risk tbody tr:last-child td").all_text_contents()==["1곳 부족","2곳 부족"]
        p.fill("#minClarity","0")
        assert "목표 유지" in p.inner_text("#recovery")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.fill("#target","")
        assert not p.text_content("#risk")
        assert p.is_hidden("#outage") and not p.text_content("#recovery")
        p.fill("#target","1.4")
        p.fill("#minClarity","6")
        click("#restore")
        assert "충족 위치 수 동일" in p.inner_text("#risk")
        click("#pinOutage")
        assert not p.text_content("#risk")
        assert p.is_disabled("#restore") and "현재 2" in p.inner_text("#recovery")
        click("#outage summary")
        p.select_option("#need","5")
        assert "확보 불가" in p.inner_text("#options")
        assert "3곳 이상 부족" in p.inner_text("#recheck")
        assert "제외: 2.5 m" in p.inner_text("#recheck")
        assert not p.locator("#recheck button").count()
        p.fill("#minClarity","5.481")
        assert "상한 4곳" in p.inner_text("#recheck")
        p.fill("#minClarity","0")
        assert "상한 5곳" in p.inner_text("#recheck")
        assert "4 / 5" in p.inner_text("#targetSummary")
        click("#recheck button")
        assert p.inner_text("#pos")=="2.5 m" and p.inner_text("#rt")=="보류"
        assert p.input_value("#target")=="1.4" and p.input_value("#need")=="5"
        p.select_option("#need","4")
        assert not p.inner_text("#recheck")
        p.fill("#minClarity","6")
        p.select_option("#need","3")
        assert "두 조건 충족 2 / 5" in p.inner_text("#targetSummary")
        assert p.inner_text("#impact b")=="T20만 적용 4곳 · C50만 적용 2곳"
        assert "C50 하한만 미달 2곳" in p.inner_text("#impact")
        assert "적합도 보류 1곳 제외" in p.inner_text("#impact")
        assert p.locator("#targetList b").all_text_contents()==["목표 이내","목표 이내","적합도 보류","C50 미달","C50 미달"]
        assert "5.964 dB · 미달" in p.inner_text("#targetList")
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        assert "C50 0.036 dB 부족" in p.inner_text("#targetList button:last-child")
        p.fill("#target","0.8")
        assert p.inner_text("#options").count("변경해도 부족")==2
        p.select_option("#need","2")
        assert "0.8066초" in p.inner_text("#options")
        def counts():
            return p.locator("#uncertainty strong").all_text_contents()
        assert counts()==["1곳","2곳","2곳"]
        assert "경계 위치 확인 필요" in p.inner_text("#uncertainty")
        assert "1.25 m" in p.inner_text("#uncertainty small")
        p.fill("#minClarity","7")
        assert counts()==["1곳","1곳","1곳"]
        assert "하단에서도 1곳 부족" in p.inner_text("#uncertainty")
        p.fill("#minClarity","0")
        p.fill("#target","1.2")
        assert counts()==["2곳","2곳","4곳"]
        assert "상단에서도" in p.inner_text("#uncertainty")
        assert "2.5 m" not in p.inner_text("#uncertainty small")
        p.fill("#target","0.6724")
        assert counts()==["0곳","0곳","2곳"]
        p.fill("#target","0.8066")
        assert counts()==["2곳","2곳","2곳"]
        p.fill("#target","0.8")
        p.fill("#minClarity","6")
        assert "T20만 경계·초과 1곳" in p.inner_text("#impact")
        assert "두 조건 모두 미충족 2곳" in p.inner_text("#impact")
        assert "하한만 미달" not in p.inner_text("#impact")
        assert p.locator("#targetList button:first-child .gap").count()==0
        assert p.inner_text("#targetList button:nth-child(2) .gap")=="T20 상단 0.0066초 초과"
        assert p.inner_text("#targetList button:nth-child(3) .gap")=="T20 재검토 · 초과량 보류 / C50 0.519 dB 부족"
        assert p.inner_text("#targetList button:last-child .gap")=="T20 상단 0.5198초 초과 / C50 0.036 dB 부족"
        assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
        p.fill("#target","1.31979")
        p.fill("#minClarity","5.9641")
        assert "<0.0001초" in p.inner_text("#targetList button:last-child .gap")
        assert "<0.001 dB" in p.inner_text("#targetList button:last-child .gap")
        p.fill("#target","1.3198")
        p.fill("#minClarity","5.964")
        assert p.locator("#targetList button:last-child .gap").count()==0
        p.fill("#target","1.4")
        for threshold,n in [("5.964",3),("5.965",2),("0",4),("-1",4),("8",0)]:
            p.fill("#minClarity",threshold)
            assert f"두 조건 충족 {n} / 5" in p.inner_text("#targetSummary")
        p.fill("#minClarity","")
        assert "목표 이내 4 / 5" in p.inner_text("#targetSummary")
        assert not p.locator(".criterion").count()
        p.fill("#target","0.8")
        assert "0.8066초" in p.inner_text("#options") and "C50" not in p.inner_text("#options")
        p.fill("#target","")
        assert not p.inner_text("#options") and not p.inner_text("#uncertainty") and not p.inner_text("#recheck")
        p.fill("#target","1.4")
        p.select_option("#need","0")
        assert not p.inner_text("#options")
        assert p.inner_text("#impact")==""
        p.fill("#minClarity","0")
        assert "전부 두 조건 충족" in p.inner_text("#impact")
        p.fill("#target","0")
        assert p.inner_text("#impact")==""
        p.fill("#target","1.4")
        p.fill("#minClarity","")
        click("#targetList button:nth-child(4)")
        assert p.inner_text("#pos")=="3.75 m" and p.inner_text("#rt")=="1.298 s"
        assert p.locator("#targetList [aria-pressed=true]").inner_text().startswith("3.75 m")
        # A plausible number from the wrong location passes basic type checks.
        original=(root/'rir-records.js').read_text()
        for edit,reason in [
            ("delete window.rirRecords[2]", "2.5 m 위치 기록"),
            ("delete r.curve[200]", "500 ms"),
            ("r.curve.length=40", "100 ms"),
            ("delete r.curve[20]", "50 ms"),
            ("r.curve[1]=null", "2.5 ms"),
        ]:
            payload=original+"\n{const r=window.rirRecords[2];"+edit+";}"
            p.route('**/rir-records.js',lambda route:route.fulfill(body=payload,content_type="application/javascript"))
            p.reload()
            assert p.is_hidden("#panel") and p.inner_text("#status")=="기록 불완전"
            assert reason in p.inner_text("#error") and "2.5 m" in p.inner_text("#error")
            assert not p.locator("#targetList button").count()
            p.unroute('**/rir-records.js')
        for edit in ("r.c50=window.rirRecords[1].c50", "r.curve[20]+=0.01"):
            payload=original+"\n{const r=window.rirRecords[2];"+edit+";}"
            p.route('**/rir-records.js',lambda route:route.fulfill(body=payload,content_type="application/javascript"))
            p.reload()
            assert p.is_hidden('#panel') and '불일치' in p.inner_text('#status')
            assert '2.5 m' in p.inner_text('#error') and '50 ms' in p.inner_text('#error')
            p.unroute('**/rir-records.js')
        p.reload()
        assert p.is_visible('#panel') and not errors,errors
        p.route('**/rir-records.js',lambda r:r.abort())
        p.reload()
        assert p.is_hidden('#panel') and '실패' in p.inner_text('#status')
        print(width,'passed',flush=True)
        b.close()
