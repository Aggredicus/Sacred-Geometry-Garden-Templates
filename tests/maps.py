"""Browser coverage checks. Uses local, integrity-checked Leaflet and synthetic map tiles."""
import base64
import hashlib
import io
import os
from pathlib import Path
from urllib.request import urlopen
from PIL import Image
from playwright.sync_api import sync_playwright

root=Path(__file__).resolve().parents[1]
source=Path(os.getenv('STUDIO',root/'index.html')).resolve()
def leaflet(ext):
    path=Path(os.environ.get('LEAFLET_DIR','.'))/('leaflet.'+ext)
    data=path.read_bytes() if path.is_file() else urlopen('https://unpkg.com/leaflet@1.9.4/dist/leaflet.'+ext,timeout=15).read()
    assert b'sha256-'+base64.b64encode(hashlib.sha256(data).digest()) in source.read_bytes()
    return data

assets={ext:leaflet(ext) for ext in ('js','css')}
def image(color):
    buf=io.BytesIO()
    Image.new('RGB',(256,256),color).save(buf,format='PNG')
    return buf.getvalue()
green=image((27,144,82))
requests=[]
def serve(route):
    url=route.request.url
    if 'unpkg.com' in url:
        ext=url.split('.')[-1]
        return route.fulfill(body=assets[ext],content_type='text/css' if ext=='css' else 'application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    requests.append(url)
    route.fulfill(body=green,content_type='image/png')

def coverage():
    page.wait_for_function("!!baseTiles && !baseTiles.isLoading()")
    page.wait_for_timeout(340)
    dims=page.evaluate('''() => [map.getSize().x,map.getSize().y,map.getContainer().clientWidth,map.getContainer().clientHeight]''')
    assert dims[:2]==dims[2:],dims
    screen=Image.open(io.BytesIO(page.locator('#map').screenshot())).convert('RGB')
    # Element screenshots round fractional layout bounds outward. Exclude the one-pixel page border.
    screen=screen.crop((1,1,screen.width-1,screen.height-1))
    missing=sum(1 for r,g,b in (screen.get_flattened_data() if hasattr(screen,"get_flattened_data") else screen.getdata()) if g-r<40 or g-b<25)
    return round(100-100*missing/(screen.width*screen.height),3)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    page=b.new_page(viewport={'width':412,'height':842},has_touch=True)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.set_default_timeout(6000)
    page.route('https://**/*',serve)
    page.goto(source.as_uri()+'#garden')
    page.click('#mapMode')
    page.wait_for_selector('#map.leaflet-container')
    page.add_style_tag(content='.leaflet-control-container,.leaflet-overlay-pane,.overlay,.board-tools{visibility:hidden!important}.board{border-radius:0!important}')
    results={}
    for layer in ['satellite','terrain']:
        page.click('#'+layer)
        results[layer]=coverage()
    print('Viewport covered by successful tiles (%)',results,flush=True)
    assert min(results.values())>99.9
    assert not errors,errors
    b.close()
