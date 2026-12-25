"""Touch checks for custom floor plans."""
import base64
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    wk = bool(os.getenv("USE_WEBKIT"))
    browser = pw.webkit.launch() if wk else pw.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=browser.new_page(**pw.devices['iPhone 13'],locale='ko-KR')
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path('Acoustic-Studio.html').resolve().as_uri()+'#tools')
    p.wait_for_function('stage.view.length===3')
    assert p.evaluate("""()=>{
      const c=document.createElement('canvas');c.width=400;c.height=310;
      const g=c.getContext('2d');g.fillStyle='white';g.fillRect(0,0,400,310);
      g.lineWidth=6;g.beginPath();
      for(const q of [[40,40],[340,40],[340,130],[220,130],[220,240],[40,240]])g.lineTo(...q);
      g.closePath();g.stroke();
      window.examplePlan=c.toDataURL().split(",")[1];
      const l=detectFloor(c,[160,180]);
      if(!l||l.length!==6||detectFloor(c,[8,8]))return false;
      g.fillRect(70,30,24,20);
      return !detectFloor(c,[160,180]);
    }""")
    p.tap('#theme')
    p.evaluate("""()=>{
      const write=CanvasRenderingContext2D.prototype.fillText;window.lengths=[];
      CanvasRenderingContext2D.prototype.fillText=function(text,x,y){
        if(this.canvas.id==='floorPad'&&/ m$/.test(text))lengths.push([text,x,this.measureText(text).width/2]);
        return write.apply(this,arguments);
      };
    }""")
    p.tap('#task01')
    p.wait_for_timeout(300)
    # The length of every wall is written whole inside the sheet.
    sides=p.evaluate("lengths")
    assert len(sides)>=4 and all(x-half>=0 and x+half<=800 for _,x,half in sides),sides
    assert not errors
    p.tap('#browsePlans')
    assert p.locator('[data-template]').count()==10
    assert p.evaluate("floorTemplates().every(([,,dims,points,open=[],posts=[]])=>validPlan(planGeometry({points,open,posts},dims)))")
    p.screenshot(path="output/templates.png",scale="css")
    p.tap('[data-template="9"]')
    assert p.input_value('#dimension0')=='8.4'
    p.tap('#undoPlan')
    assert p.input_value('#dimension0')=='6'
    p.tap('[data-shape="1"]')
    p.screenshot(path='output/floor.png',scale='css')
    p.tap('#applyPlan')
    p.wait_for_timeout(300)
    assert not errors
    assert p.evaluate("design.plan.points.length===6 && validPlan(planGeometry())")
    assert p.evaluate("""()=>{
      const old=design.plan;
      design.plan=emptyPlan();
      const room={pair:[[1,2,1]],p:[5,2,1]};
      const rays=()=>polygonPaths(room,0,0);
      const top=rays()[1];
      if(top.blocked||Math.abs(top.bounce[0]-3)>1e-6)return false;
      design.plan.open=[0];
      if(rays()[1].amp!==0)return false;
      design.plan.posts=[[.5,.5]];
      const blocked=rays()[0].blocked;
      design.plan=old;
      return blocked&&modelIR(0).every(Number.isFinite);
    }""")
    p.tap('#task01')
    p.set_input_files('#mapFile',dict(name='outline.png',mimeType='image/png',buffer=base64.b64decode(p.evaluate('examplePlan'))))
    p.tap('#detectPlan')
    p.tap('#floorPad')
    assert p.is_enabled('#useTrace'),p.inner_text('#traceError')
    p.fill('#scaleM','6')
    p.screenshot(path='output/outline.png',scale='css')
    p.tap('#useTrace')
    assert p.input_value('#dimension0')=='6'
    p.tap('#undoPlan')
    png=p.locator('#floorPad').screenshot()
    p.set_input_files('#mapFile',dict(name='plan.png',mimeType='image/png',buffer=png))
    p.fill('#scaleM','5')
    p.locator('#floorPad').scroll_into_view_if_needed()
    box=p.locator('#floorPad').bounding_box()
    for x,y in [(0.1,0.1),(0.9,0.1),(0.9,0.9),(0.1,0.9)]:
        p.touchscreen.tap(box['x']+x*box['width'],box['y']+y*box['height'])
    p.screenshot(path='output/trace.png',scale='css')
    p.tap('#useTrace')
    assert p.input_value('#dimension0')=='5',p.inner_text('#traceError')
    p.tap('#applyPlan')
    p.wait_for_function('data.cfg.size[0]===5')
    p.tap('#theme')
    p.tap('[data-tab="4"]')
    p.tap('#externalMode')
    p.evaluate("""()=>{
      const base=relativeBands(curveFromIR(modelIR(0),24000));
      const make=(gain)=>({channel:0,rows:repeatHz.map((hz,j)=>[hz,base[j]+(j<6?gain:0)])});
      window.syntheticRuns=gain=>[make(gain),make(gain),make(gain)];
      installRuns(syntheticRuns(6));
    }""")
    p.tap('#fitGap')
    assert p.locator('#fitGap').evaluate('el=>el.classList.contains("active")')
    p.tap('#saveBaseline')
    p.evaluate('installRuns(syntheticRuns(3))')
    assert '-3.0 dB' in p.inner_text('#repeatResults')
    p.locator('#repeatResults').evaluate("el=>{const d=document.querySelector('#lab');d.scrollTop+=el.getBoundingClientRect().top-document.querySelector('#labTop').getBoundingClientRect().bottom-6}")
    p.wait_for_timeout(350)
    p.screenshot(path='output/diagnosis.png',scale='css')
    p.evaluate('installRuns(syntheticRuns(0))')
    assert not p.locator('#fitGap').count()
    assert p.evaluate("""()=>{
      const runs=syntheticRuns(6);
      runs[2]=syntheticRuns(-6)[0];
      installRuns(runs);
      return lab.reading.grade===0&&!document.querySelector('#fitGap');
    }""")
    assert not errors
    p.tap('#labClose')
    for i in range(10):
        p.tap('#task01')
        p.tap('#browsePlans')
        p.tap(f'[data-template="{i}"]')
        p.tap('#applyPlan')
        p.wait_for_timeout(150)
        assert p.evaluate("""i=>{
          const {pair,p}=layout();
          return JSON.stringify(data.cfg.size)===JSON.stringify(floorTemplates()[i][2])&&
            [...pair,p].every(q=>inRoom(q))&&
            stagePaths().every(t=>Number.isFinite(t.amp)&&Number.isFinite(t.d))&&
            [0,1].every(j=>modelIR(j).every(Number.isFinite));
        }""",i),i
    assert not errors
    browser.close()
