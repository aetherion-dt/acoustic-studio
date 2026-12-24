"""Capture the local editor without recording any other windows."""
import subprocess
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", args=["--disable-gpu"])
    page = browser.new_page(viewport={'width':1280, 'height':750})
    page.goto('http://127.0.0.1:8742/?lang=ko#tools')
    page.click('#mono')
    page.wait_for_selector('#a.on')
    page.click('#theme')
    page.click('#heat')
    page.click('#rays')
    page.select_option('#preset','1')
    page.wait_for_function('preview!==null')
    proc = subprocess.Popen(
        # A palette made from the frames keeps flat colours flat.
        ['ffmpeg', '-loglevel', 'error', '-y', '-framerate', '10', '-f', 'image2pipe', '-i', '-', '-filter_complex',
         'scale=800:-2,split[a][b];[a]palettegen=max_colors=128[p];[b][p]paletteuse=dither=none', '-threads', '1', 'output/tour.gif'],
        stdin=subprocess.PIPE)
    for frame in range(72):
        if frame == 22:
            page.click('#rays')
        if frame == 32:
            page.click('#heat')
        if frame == 42:
            page.click('#theme')
        if frame == 52:
            page.select_option('#preset','2')
            page.wait_for_function('preview!==null')
        page.evaluate('''f=>{
          az=-1.2+f*.04;tilt=.51+.16*Math.sin(f*.1)
          mapView(f>=22?(f-22)%24*1.3:-1)
        }''',frame)
        proc.stdin.write(page.screenshot(type='jpeg',quality=93))
    proc.stdin.close()
    assert proc.wait()==0
    browser.close()
