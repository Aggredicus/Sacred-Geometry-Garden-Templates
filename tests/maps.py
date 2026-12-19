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
fail=0
held=[]
def is_detail(url):
    if 'exportImage' in url:
        nums=list(map(float,url.split('bbox=')[1].split('&')[0].split(',')))
        return nums[2]-nums[0]<200
    return '/tile/19/' in url or '/tile/18/' in url

def serve(route):
    url=route.request.url
    if 'unpkg.com' in url:
        ext=url.split('.')[-1]
        return route.fulfill(body=assets[ext],content_type='text/css' if ext=='css' else 'application/javascript',headers={'Access-Control-Allow-Origin':'*'})
    requests.append(url)
    if fail==3 or (fail==1 and is_detail(url)):return route.abort()
    if fail==2 and is_detail(url):
        held.append(route)
        return
    route.fulfill(body=green,content_type='image/png',headers={'Access-Control-Allow-Origin':'*'})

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
    # Unique fixture URLs prevent decoded browser images from masking simulated failures.
    page.evaluate('''() => {
        const original=imageryPlan;
        window.fixture=0;
        imageryPlan=(c,style)=>original(c,style).map(item=>({...item,url:item.url+(item.url.includes('?')?'&':'?')+'fixture='+window.fixture}));
    }''')
    results={}
    for layer in ['satellite','terrain']:
        page.click('#'+layer)
        results[layer]=coverage()
    print('Viewport covered by successful tiles (%)',results,flush=True)
    assert min(results.values())>99.9
    for name in ['satellite','terrain']:
        page.click('#'+name)
        for zoom in [17,15.25,18.5,20,22,16.75]:
            page.evaluate('z=>map.setZoom(z,{animate:false})',zoom)
            assert coverage()>99.9,(name,zoom)
        page.evaluate('map.panBy([315,-144],{animate:false})')
        assert coverage()>99.9
        for w,h in [(828,390),(1320,880),(360,740)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_timeout(380)
            assert coverage()>99.9,(name,w,h)
        page.evaluate('map.setZoom(19,{animate:false})')
        assert coverage()>99.9
        page.evaluate('window.fixture++')
        fail=1
        requests.clear()
        page.click('#'+name)
        assert coverage()>99.9
        assert len(requests)==len(set(requests)), 'duplicate image requests'
        assert page.evaluate("Array.from(document.querySelectorAll('#map canvas.leaflet-tile')).every(t=>Number(t.dataset.level)<=17)")
        print('PASS zoom, pan, resize and unavailable detail',name,len(requests),flush=True)
        page.evaluate('window.fixture++')
        fail=2
        page.click('#'+name)
        assert coverage()>99.9
        assert held
        fail=0
        while held:held.pop().fulfill(body=green,content_type='image/png')
        page.wait_for_function("Array.from(document.querySelectorAll('#map canvas.leaflet-tile')).every(t=>Number(t.dataset.level)>=18)")
        fail=0
        page.evaluate("map.setZoom(20,{animate:false})")
        assert coverage()>99.9
        requests.clear()
        page.evaluate("map.setZoom(22,{animate:false})")
        assert coverage()>99.9
        assert not requests,'overzoom should reuse native tiles'
    # Load an entire four-child footprint and zoom back to its parent with
    # requests blocked. The center must come from a local four-way mosaic.
    page.set_viewport_size(dict(width=1366,height=960))
    page.wait_for_timeout(400)
    page.click('#satellite')
    page.evaluate('''() => {
        const center=map.project(map.getCenter(),17).divideBy(256).floor().add([0.5,0.5]).multiplyBy(256);
        map.setView(map.unproject(center,17),18,{animate:false});
    }''')
    assert coverage()>99.9
    page.wait_for_timeout(600)
    fail=3
    page.evaluate('map.setZoom(17,{animate:false})')
    page.wait_for_selector('canvas[data-mosaic=true]')
    fail=0
    page.evaluate('''() => {
      for(let i=0;i<5;i++){
        map.setZoom(15+i,{animate:false});
        setBaseMode(i%2?'terrain':'satellite');
      }
    }''')
    assert coverage()>99.9
    page.evaluate('window.fixture++')
    fail=3
    page.click('#terrain')
    page.wait_for_function("!baseTiles.isLoading()")
    assert page.is_visible('#toast')
    fail=0
    page.click('#terrain')
    assert coverage()>99.9
    print('PASS full outage, retry, switching, preview, refinement and overzoom')
    assert not errors,errors
    b.close()
