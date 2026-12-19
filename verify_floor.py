"""Touch checks for custom floor plans."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    wk = bool(os.getenv("USE_WEBKIT"))
    browser = pw.webkit.launch() if wk else pw.chromium.launch(channel='chrome',args=['--disable-gpu'])
    p=browser.new_page(**pw.devices['iPhone 13'])
    p.set_default_timeout(7500)
    errors=[]
    p.on('pageerror',lambda e: errors.append(str(e)))
    p.goto(Path('Acoustic-Studio.html').resolve().as_uri())
    p.wait_for_function('stage.view.length===3')
    p.tap('#task01')
    p.wait_for_timeout(300)
    print(errors)
    p.tap('[data-shape="1"]')
    p.screenshot(path='output/floor.png',scale='css')
    p.tap('#applyPlan')
    p.wait_for_timeout(300)
    print(errors[:2])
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
    assert not errors
    browser.close()
