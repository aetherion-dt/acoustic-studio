"""Check the staged site or the published Acoustic Studio pages."""
from pathlib import Path
from urllib.parse import urlsplit
import argparse
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--live", action="store_true")
live = parser.parse_args().live
domain = "https://acoustic.atrn.ai"
root = Path("_site").resolve()
icon_files = ("favicon.ico", "favicon.svg", "apple-touch-icon.png")

def local_asset(route):
    parts = urlsplit(route.request.url)
    path = (root / parts.path.lstrip("/")).resolve()
    if parts.hostname != "acoustic.atrn.ai" or not path.is_relative_to(root):
        route.abort()
        return
    if path.is_dir():
        path /= "index.html"
    if path.is_file():
        route.fulfill(path=path)
    else:
        route.abort()

with sync_playwright() as pw:
    for width in (390, 1440, 820, 320):
        mobile = width < 1000
        browser = pw.webkit.launch() if mobile else pw.chromium.launch(channel="chrome")
        page = browser.new_page(viewport=dict(width=width,height=844),is_mobile=mobile,has_touch=mobile)
        page.set_default_timeout(5000)
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        if not live:
            page.route("**/*",local_asset)
        click=page.tap if mobile else page.click

        def check(link):
            assert page.goto(domain+link).ok
            page.locator("#studioGuide").wait_for()
            assert page.get_attribute("#studioGuide a","href")=="https://labs.atrn.ai/"
            assert page.get_attribute("#studioGuide a:nth-child(2)","href")=="https://atrn.ai/"
            icons=page.eval_on_selector_all("link[rel=icon],link[rel=apple-touch-icon]","all=>all.map(e=>e.href)")
            assert icons==[domain+"/"+name for name in icon_files],(link,icons)
            assert page.inner_text("#guideStep")
            assert page.evaluate("""[...document.querySelectorAll('#studioGuide a,#guideStep')].every(e=>{
              const r=e.getClientRects()[0];
              return r.left>=0 && r.right<=innerWidth+1 && r.top>=0 && r.bottom<=innerHeight &&
                e.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
            })"""),(width,link)
            assert page.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),(width,link,'overflow')
            assert not errors,errors

        for name in icon_files:
            assert page.request.get(domain+"/"+name).ok if live else (root/name).stat().st_size
        check("/")
        click("#seatB" if width<=800 else "#align")
        assert page.evaluate("Math.abs(stagePaths().filter(x=>x.wall===-1).map(x=>x.d).reduce((a,b)=>a-b))<1e-6")
        click("#lang")
        assert "ms" in page.inner_text("#guideStep") and "좌우" not in page.inner_text("#guideStep")
        click("#lang")
        click("#studioPeer")
        page.wait_for_url("**/rooms/?scale=campus&role=desk")
        click("#pointAction")
        click("#matches button:nth-child(2)")
        assert "기준" in page.inner_text("#point")
        check("/rooms/")
        click("#rooms button:nth-child(2)")
        assert page.get_attribute("#rooms button:nth-child(2)","aria-pressed")=="true"
        click("#visitor")
        assert "dBA" in page.inner_text("#guideStep")
        click("#lang")
        assert "quieter" in page.inner_text("#guideStep")
        click("#lang")
        click("#studioPeer")
        page.wait_for_url(domain+"/")
        for code,name in (("ko","에테리온 오픈소스"),("en","Aetherion Open Source"),("ja","エテリオンのオープンソース")):
            for link in ("/","/rooms/"):
                page.goto(domain+link+"?lang="+code)
                assert page.inner_text("#studioGuide a")=="← "+name,(link,code)
        for role in ("desk","owner","field","staff","guest"):
            check("/rooms/?scale=campus&role="+role)
        page.goto(domain+"/#measure")
        page.locator("#phoneGuide").wait_for()
        assert "음량" in page.inner_text("#phoneGuide")
        click("#phoneLang")
        assert "volume" in page.inner_text("#phoneGuide")
        click("#phoneLang")
        assert "秒数" in page.inner_text("#phoneGuide")
        assert page.get_attribute("#phoneGuide a","href")=="https://labs.atrn.ai/"
        click("#phoneGuide a:nth-child(2)")
        page.wait_for_url(domain+"/")
        page.locator("#lab").wait_for(state="hidden")
        assert not errors,errors
        browser.close()
        print(width,"passed",flush=True)
