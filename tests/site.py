"""Headless address, footprint, grid and terrain export regressions with known geography."""
import base64,hashlib,io,json,os,struct,zipfile
from urllib.parse import urlparse,parse_qs
from urllib.request import urlopen
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

source=Path(os.getenv('STUDIO',Path(__file__).resolve().parents[1]/'index.html')).resolve()
def leaflet(ext):
    path=Path(os.environ.get('LEAFLET_DIR','.'))/('leaflet.'+ext)
    data=path.read_bytes() if path.is_file() else urlopen('https://unpkg.com/leaflet@1.9.4/dist/leaflet.'+ext,timeout=15).read()
    assert b'sha256-'+base64.b64encode(hashlib.sha256(data).digest()) in source.read_bytes()
    return data
assets={ext:leaflet(ext) for ext in ('js','css')}
errors=[]
def serve(route):
    url=route.request.url
    cors={'Access-Control-Allow-Origin':'*'}
    if 'unpkg.com' in url:
        ext=url.split('.')[-1]
        return route.fulfill(body=assets[ext],content_type='text/css' if ext=='css' else 'application/javascript',headers=cors)
    params=parse_qs(urlparse(url).query)
    if 'photon.' in url:
        return route.fulfill(json={'features':[{'properties':{'street':'Demo Street'},'geometry':{'coordinates':[-86,43]}}]},headers=cors)
    if 'geo.census.gov' in url:
        rec={'matchedAddress':'123 DEMO ST, TEST CITY, MI','coordinates':{'x':-85.5,'y':43.2}}
        return route.fulfill(body='onMatch('+json.dumps({'result':{'addressMatches':[rec]}})+')',content_type='application/javascript')
    if 'FeatureServer' in url:
        assert params['outFields']==['OBJECTID']
        return route.fulfill(json={'features':fixtures},headers=cors)
    w,h=map(int,params.get('size',['256,256'])[0].split(','))
    if 'format=bsq' in url:
        return route.fulfill(body=struct.pack('<%df'%w,*[(600+x*.1)*.3048 for x in range(w)])*h,content_type='application/octet-stream',headers=cors)
    if 'Slope Map' in str(params):return route.abort()
    buf=io.BytesIO()
    Image.new('RGB',(w,h),(36,165,69)).save(buf,format='PNG')
    route.fulfill(body=buf.getvalue(),content_type='image/png',headers=cors)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    p=b.new_page(viewport={'width':390,'height':820},has_touch=True)
    p.set_default_timeout(8000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.route('https://**/*',serve)
    p.goto(source.as_uri()+'#garden')
    p.click('#mapMode')
    p.wait_for_selector('#map.leaflet-container')
    p.fill('#addressQuery','123 Demo St, Test City, MI')
    p.click('#addressSubmit')
    p.click('#addressResults button:has(small)')
    assert p.evaluate("pendingPin&&!project.origin.confirmed&&map.getCenter().lng===-86")
    p.evaluate('mapClick(43,-86)')
    assert p.evaluate("!pendingPin&&project.origin.confirmed&&siteDot.getLatLng().lng===-86")
    p.fill('#addressQuery','123 Demo St, Test City, MI')
    p.click('#addressSubmit')
    p.click('#tryCensus')
    p.click('#addressResults button:has(small)')
    assert p.evaluate("Math.abs(map.getCenter().lng+85.5)<.000005&&project.origin.lat===43.2")
    p.fill('#addressQuery','43.02, -85.67')
    p.click('#addressSubmit')
    assert p.evaluate("Math.abs(map.getCenter().lng+85.67)<.000005&&project.origin.lat===43.02")
    assert p.evaluate("""rankAddress([{label:'124 Demo St',precision:'address'},{label:'123 Demo St',precision:'address'}],'123 Demo St')[0].label==='123 Demo St'""")
    print('PASS street preview, exact pin, address ranking, Census and coordinate centering')
    fixtures=p.evaluate("""[0,18].map((x,i)=>({attributes:{OBJECTID:i+1},geometry:{rings:[[[-5,-4],[5,-4],[5,4],[-5,4],[-5,-4]].map(([a,b])=>geo(x+a,b))]}}))""")
    p.click('#scanBuildings')
    p.wait_for_selector('#scanList input')
    assert '160 m²' in p.inner_text('#scanArea')
    p.locator('#reviewMap path.leaflet-interactive').first.click()
    assert p.inner_text('#addScanned')=='Add selected (1)'
    assert '80 m²' in p.inner_text('#scanArea')
    p.click('#selectToggle')
    assert p.inner_text('#addScanned')=='Add selected (2)'
    p.click('#addScanned')
    p.wait_for_selector('.structure-id')
    assert p.evaluate('valid(project)&&project.stencils.length===2')
    p.click('#scanBuildings')
    p.wait_for_function("document.querySelector('#scanNote').textContent.includes('No new')")
    p.click('[data-review=rect]')
    p.fill('#rectBearing','30')
    assert '80 m²' in p.inner_text('#rectArea')
    p.locator('#reviewMap').click(position=dict(x=95,y=95))
    assert p.evaluate('Math.abs(rectangleItem().x-survey.x)>1')
    p.click('#rectangleForm button')
    assert p.evaluate("valid(project)&&project.stencils[2].angle===30")
    p.click('#quickUndo')
    assert p.evaluate('project.stencils.length===2')
    p.click('#scanBuildings')
    p.click('[data-review=trace]')
    for x,y in [(78,72),(180,72),(88,143),(195,134)]:
        p.locator('#reviewMap').click(position=dict(x=x,y=y))
    assert p.is_disabled('#addTrace') and 'cross' in p.inner_text('#traceArea')
    p.click('#backPoint')
    assert p.is_enabled('#addTrace')
    p.click('#addTrace')
    assert p.evaluate("valid(project)&&project.stencils.at(-1).traced&&project.stencils.at(-1).structureId===3")
    p.click('#quickUndo')
    assert not p.locator('#reviewMap .leaflet-pane').count()
    cells=p.evaluate('gardenHexMap().tiles')
    assert {c['value'] for c in cells}=={1,2} and all(c['type']=='structure' for c in cells)
    assert any(c['q']==c['r']==0 and c['value']==1 for c in cells)
    assert p.evaluate("geographicFeatures().every(f=>f.geometry.coordinates[0].length===5&&f.properties.structureId)")
    print('PASS numbered footprint fills, straight corners, deduplication, rectangle, undo')
    p.check('#doubleMap')
    with p.expect_download() as dl:p.click('#exportTerrain')
    with zipfile.ZipFile(dl.value.path()) as z:
        assert z.testzip() is None
        manifest=json.loads(z.read('manifest.json'))
        assert manifest['locallyDerived']==['slope'] and not manifest['unavailable']
        assert len({z.read(k) for k in z.namelist() if k.endswith('.pgw')})==1
        for key in ('hillshade','elevation','aspect','slope','contours'):
            im=Image.open(io.BytesIO(z.read(key+'.png')))
            assert im.size==(manifest['width'],manifest['height'])
    assert p.evaluate("terrainGradient(1,0).aspect===270 && terrainGradient(0,1).aspect===0 && Math.abs(terrainGradient(1,0).slope-45)<1e-6")
    p.click('#terrain')
    with p.expect_download() as dl:p.click('#exportMap')
    assert dl.value.suggested_filename=='living-hillshade.png'
    print('PASS aligned five-image ZIP, world files, slope/aspect, fallback and current PNG')
    p.click('#designMode')
    p.wait_for_function("gridJobs.size && [...gridJobs.values()].some(m=>m.img)")
    assert p.is_checked('#gridPhoto')
    p.uncheck('#gridPhoto')
    p.wait_for_function("gridJobs.size===0")
    assert p.is_hidden('#sitePhoto')
    p.click('#mapMode')
    p.click('#designMode')
    assert not p.is_checked('#gridPhoto')
    for w,h in [(320,700),(412,840),(844,390),(1440,900)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.click('#mapMode')
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth+1')
        p.click('#designMode')
    print('PASS satellite switch and responsive map controls')
    assert not errors,errors
    b.close()
