"""Synthetic USGS BSQ and actual Leaflet. Reuses the offline map test assets."""
import base64, hashlib, io, os, struct
from pathlib import Path
from urllib.request import urlopen
from urllib.parse import urlparse,parse_qs
from PIL import Image
from playwright.sync_api import sync_playwright

source=Path(os.getenv('STUDIO',Path(__file__).resolve().parents[1]/'index.html')).resolve()
def leaflet(ext):
    path=Path(os.environ.get('LEAFLET_DIR','.'))/('leaflet.'+ext)
    data=path.read_bytes() if path.is_file() else urlopen('https://unpkg.com/leaflet@1.9.4/dist/leaflet.'+ext,timeout=15).read()
    assert b'sha256-'+base64.b64encode(hashlib.sha256(data).digest()) in source.read_bytes()
    return data
assets={ext:leaflet(ext) for ext in ('js','css')}
requests=[]
fixture='ramp'
def serve(route):
    url=route.request.url
    cors={'Access-Control-Allow-Origin':'*'}
    if 'unpkg.com' in url:
        ext=url.split('.')[-1]
        return route.fulfill(body=assets[ext],content_type='text/css' if ext=='css' else 'application/javascript',headers=cors)
    assert 'Contour%20Interval' not in url
    if 'format=bsq' not in url:
        buf=io.BytesIO()
        Image.new('RGB',(256,256),'green').save(buf,format='PNG')
        return route.fulfill(body=buf.getvalue(),content_type='image/png')
    requests.append(url)
    query=parse_qs(urlparse(url).query)
    assert query['pixelType']==['F32'] and query['renderingRule']==['{"rasterFunction":"None"}']
    w,h=map(int,query['size'][0].split(','))
    left,bottom,right,top=map(float,query['bbox'][0].split(','))
    assert abs((right-left)/w-(top-bottom)/h)<1e-6 and w%8==0 and h%8==0
    if fixture=='fail':return route.abort()
    row=[(0.25+({'flat':0,'dense':5000}.get(fixture,20))*x/(w-1))*.3048 for x in range(w)]
    data=struct.pack('<%df'%w,*row)*h
    if fixture=='empty':data+=bytes(w*h//8)
    elif fixture=='partial':data+=bytes([255])*(w*h//16)+bytes(w*h//16)
    elif fixture=='bad':data=b'{"error":true}'
    else:data+=bytes([255])*(w*h//8)
    route.fulfill(body=data,content_type='application/octet-stream',headers=cors)
def ready(text):
    p.wait_for_function("s=>document.querySelector('#contourStatus').textContent.includes(s)",arg=text)
    p.wait_for_timeout(250)
def lines():
    url=p.locator('#map .leaflet-image-layer').get_attribute('src')
    im=Image.open(io.BytesIO(base64.b64decode(url.split(',')[1]))).convert('RGBA')
    row=[im.getpixel((x,im.height//2))[3]>0 for x in range(im.width)]
    return sum(v and not row[i-1] for i,v in enumerate(row))
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    p=b.new_page(viewport={'width':412,'height':845},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(5000)
    p.route('https://**/*',serve)
    p.goto(source.as_uri()+'#garden')
    p.click('#mapMode')
    p.wait_for_selector('#map.leaflet-container')
    p.click('#terrain')
    assert not p.is_visible('#contourFeet')
    p.select_option('#terrainSource','contours')
    ready('Bold every 10 ft')
    assert lines()==10
    labels=p.locator('#map .contour-label span')
    assert '10 ft' in labels.all_text_contents(),labels.all_text_contents()
    assert p.is_visible('#contourReference')
    assert labels.first.evaluate("el=>el.getAttribute('aria-label').includes('above sea level')")
    assert labels.first.evaluate("el=>getComputedStyle(el).pointerEvents==='none'")
    assert p.evaluate("""()=>{
      const segments=(...v)=>{const out=[];contourSegments(...v,(...line)=>out.push(line));return out};
      return JSON.stringify(segments(-2,2,2,-2,0))==='[[0.5,0,0.5,1]]' &&
        segments(3,-1,3,-1,0)[0][2]===1 && segments(1,-3,1,-3,0)[0][2]===0 &&
        segments(1,1,1,1,1).length===0;
    }""")
    total=len(requests)
    for feet,n in [('1',20),('2.5',8),('5',4),('0.5',40),('2',10)]:
        p.fill('#contourFeet',feet)
        p.locator('#contourFeet').blur()
        assert lines()==n,(feet,lines())
        if feet=='2.5':assert '12.5 ft' in labels.all_text_contents()
        if feet=='5':assert not labels.count()
        if feet=='0.5':
            assert labels.count()>=2
            boxes=[el.bounding_box() for el in labels.all()]
            for i,a in enumerate(boxes):
                for b2 in boxes[:i]:
                    assert any(a[k]+a[d]<=b2[k] or b2[k]+b2[d]<=a[k] for k,d in [('x','width'),('y','height')])
    assert len(requests)==total
    for invalid in ['0','-1','1001','']:
        p.fill('#contourFeet',invalid)
        p.locator('#contourFeet').blur()
        assert p.input_value('#contourFeet')=='2'
    print('PASS exact contour counts, interpolation, saddles, feet, range and local redraw',flush=True)
    for z in [13,16.5,19,22]:
        p.evaluate('z=>map.setZoom(z,{animate:false})',z)
        p.wait_for_timeout(450)
        ready('Bold every 10 ft')
        assert lines()==10,(z,lines(),requests[-1])
    for w,h in [(320,670),(815,390),(1366,865)]:
        p.set_viewport_size(dict(width=w,height=h))
        p.wait_for_timeout(650)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.is_visible('#contourFeet')
        assert p.evaluate("""()=>{
           const r=document.querySelector('#map').getBoundingClientRect();
           const a=document.querySelector('#map .leaflet-image-layer').getBoundingClientRect();
           return a.left<=r.left && a.top<=r.top && a.right>=r.right && a.bottom>=r.bottom;
        }""")
    for fixture,msg in [('dense','Showing'),('flat','No line'),('partial','Partial'),('bad','retry'),('empty','retry'),('fail','retry'),('ramp','Bold every')]:
        p.click('#terrain')
        ready(msg)
        if msg=='retry':assert not p.locator('#map .leaflet-image-layer').count()
    p.click('#street')
    assert not labels.count()
    assert not p.is_visible('#contourFeet') and not p.locator('.contour-paper').count()
    p.click('#terrain')
    ready('Bold every')
    p.select_option('#terrainSource','hillshade')
    assert not p.is_visible('#contourFeet') and not p.locator('#map .leaflet-image-layer').count()
    assert not errors,errors
    print('PASS zoom, responsive layout, dense and level terrain, missing data, retry and layer switching')
    b.close()
