"""Run with built editions, Chromium, ffprobe and local Leaflet assets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, json, subprocess, tempfile
root=Path(__file__).resolve().parents[1]
assets=Path(os.environ.get('LEAFLET_DIR',root.parent/'leaflet'))
out=Path(os.getenv('FLOW_OUTPUT') or tempfile.mkdtemp())
assert 'lpMovie' not in (root/'dist/demo/index.html').read_text()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 p=b.new_page(viewport={'width':393,'height':852},accept_downloads=True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('https://**/*',lambda r:r.fulfill(path=assets/r.request.url.split('/')[-1],headers={'Access-Control-Allow-Origin':'*'}) if 'unpkg.com' in r.request.url else r.abort())
 p.set_default_timeout(5000)
 p.goto((root/'dist/premium/index.html').as_uri()+'#garden')
 def save(selector,name):
  with p.expect_download(timeout=90000) as d:p.click(selector)
  d.value.save_as(out/name)
  return d.value.suggested_filename
 p.click('#mapMode');p.click('#waterOpen')
 assert p.input_value('#lpView')=='25'
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 p.select_option('#lpLength','8')
 p.click('#lpPlay');p.wait_for_function("document.getElementById('lpResults').innerText.includes(' min') && parseInt(document.getElementById('lpResults').querySelector('p').textContent)>18")
 p.click('#lpPlay')
 p.screenshot(path=out/'controls.png')
 assert p.input_value('#lpView')=='25'
 name=save('#lpArrow','flow.png')
 assert 'Existing' in name
 before=p.inner_text('#lpResults')
 p.click('#lpMovie');p.click('#lpAbort');p.wait_for_selector('#lpProgress',state='hidden')
 assert 'cancelled' in p.inner_text('#lpStatus')
 v=save('#lpMovie','storm.webm')
 assert before==p.inner_text('#lpResults') and v.endswith('.webm')
 info=json.loads(subprocess.check_output(['ffprobe','-loglevel','error','-count_frames','-show_streams','-show_format','-of','json',str(out/'storm.webm')]))
 s=info['streams'][0]
 assert (s['width'],s['height'])==(1080,1320) and int(s['nb_read_frames'])==120 and float(info['format']['duration'])==8
 p.click('#lpReset');p.select_option('#lpSide','Proposed')
 assert 'Proposed-0min.png' in save('#lpArrow','dry.png')
 p.fill('#lpRain','0');p.click('#lpMovie');assert 'above zero' in p.inner_text('#lpStatus')
 assert not errors,errors
 print('PASS dry/wet maps, cancellation, 120 decoded frames, unchanged study, zero rain')
 b.close()
