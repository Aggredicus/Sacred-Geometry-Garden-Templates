"""Browser regression and art pack generator. Requires playwright, Pillow and Chromium."""
import base64
import io
import json
import math
import os
import re
from pathlib import Path
from xml.etree import ElementTree as ET
from PIL import Image
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
source = Path(os.getenv('STUDIO', root / 'index.html')).resolve()
out = Path(os.environ['ART_PACK']) if 'ART_PACK' in os.environ else None
if out:
    out.mkdir(exist_ok=True, parents=True)

def get_file(button='#stDownload'):
    if page.evaluate('!!window.captureExport'):
        page.evaluate('window.exported=null')
        page.click(button)
        page.wait_for_function('window.exported !== null')
        return base64.b64decode(page.evaluate('window.exported.split(",")[1]'))

    with page.expect_download() as event:
        page.click(button)
    return event.value.path().read_bytes()

def mode(which):
    page.locator('#stModes button',has_text=which).click()

def fmt(which):
    page.locator('#stFormats button',has_text=which).click()

def check_svg(data):
    doc = ET.fromstring(data)
    assert doc.tag.endswith('svg') and b'NaN' not in data and b'Infinity' not in data
    assert doc.attrib['width'].endswith('mm') and doc.attrib['height'].endswith('mm')
    assert doc.findall('.//{*}path') or doc.findall('.//{*}circle')
    return doc

def check_dxf(data,w,h):
    pairs = data.decode().splitlines()
    pairs = list(zip(pairs[::2],pairs[1::2]))
    assert pairs[-1] == ('0','EOF') and ('70','4') in pairs
    for key,value in pairs:
        if key in ['10','20']:
            assert -.000001 <= float(value) <= (w if key=='10' else h)+.000001
    assert ('70','0') in pairs, 'Tile must contain open arcs at trim'

def check_seams(doc):
    # For every trimming-edge circle with positive area on both sides,
    # a congruent circle exists one artboard width or height away.
    _,_,w,h=map(float,doc.attrib['viewBox'].split())
    circles=[tuple(float(e.attrib[k]) for k in ('cx','cy','r')) for e in doc.findall('.//{*}circle')]
    assert len(circles)>10
    for x,y,r in circles:
        for a,b in [(w,0),(-w,0),(0,h),(0,-h)]:
            if -r+1e-5<x+a<w+r-1e-5 and -r+1e-5<y+b<h+r-1e-5:
                assert any(abs(i-x-a)+abs(j-y-b)+abs(k-r)<.00001 for i,j,k in circles)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    page = b.new_page(viewport={'width':1366,'height':860},offline=True,accept_downloads=True)
    errors=[]
    page.set_default_timeout(10000)
    page.on('pageerror',lambda e: errors.append(str(e)))
    page.goto(source.as_uri()+'#studio')
    page.wait_for_selector('#stCards button')
    assert len(page.locator('#stCards button').all())==20
    page.click('#stProof')
    assert page.locator('#stProof').get_attribute('aria-pressed')=='true'
    fmt('SVG')
    art=get_file()
    doc=check_svg(art)
    check_seams(doc)
    assert doc.find('{*}rect') is not None
    page.check('#stClear')
    clean=get_file()
    assert check_svg(clean).find('{*}rect') is None
    fmt('PNG')
    page.select_option('#stRes','4096')
    im=Image.open(io.BytesIO(get_file()))
    assert im.size==(4096,3547) and im.getextrema()[-1]==(0,255)
    page.uncheck('#stClear')
    im=Image.open(io.BytesIO(get_file())).convert('RGBA')
    assert im.getextrema()[-1]==(255,255)
    fmt('DXF')
    check_dxf(get_file(),180,90*math.sqrt(3))
    mode('Grow')
    fmt('SVG')
    assert len(check_svg(get_file()).findall('.//{*}circle'))==37
    mode('Single')
    assert len(check_svg(get_file()).findall('.//{*}path'))==19
    # Read the same download blobs in memory for the bulk checks so a browser
    # download rate limit cannot silently drop the tenth file.
    page.evaluate('''() => {
      window.captureExport=true;
      HTMLAnchorElement.prototype.click=async function(){
        const blob=await fetch(this.href).then(r=>r.blob());
        const reader=new FileReader();
        reader.onload=()=>window.exported=reader.result;
        reader.readAsDataURL(blob);
      };
    }''')
    page.click('#stReset')
    page.click('#stKinds button:first-child')
    for idx,count in enumerate([20,12,20]):
        page.locator('#stKinds button').nth(idx).click()
        items=page.locator('#stCards button')
        assert items.count()==count
        for i in range(count):
            item=items.nth(i)
            item.click()
            if idx==0:
                project=get_file('#stSave')
                original=json.loads(project)
                assert original['version']=='living-pattern-1'
            svg=get_file()
            check_svg(svg)
            if idx==0 and out:
                key=f'{i+1:02}-'+re.sub(r'[^a-z]+','-',item.inner_text().lower()).strip('-')
                (out/(key+'.json')).write_bytes(project)
                (out/(key+'.svg')).write_bytes(svg)
                fmt('PNG')
                png=get_file()
                Image.open(io.BytesIO(png)).verify()
                (out/(key+'.png')).write_bytes(png)
                fmt('SVG')
            if idx>0:
                mode('Tile')
                check_svg(get_file())
    page.set_input_files('#stFile',{'name':'restored.json','mimeType':'application/json','buffer':project})
    assert json.loads(get_file('#stSave'))==original
    page.fill('#stSearch','Milk Hill Galaxy')
    page.locator('#stCards button').last.click()
    page.click('#stSend')
    assert page.locator('.template[aria-pressed=true]').get_attribute('data-kind')=='galaxy01'
    page.click('#placeMobile')
    # An explicit tab is accessible at desktop and phone widths.
    assert page.locator('#stQuick').inner_text()=='Export'
    page.click('#stQuick')
    assert page.locator('#stQuick').get_attribute('aria-pressed')=='true'
    assert page.is_visible('#studio')
    assert page.is_checked('#stClear') and 'Galaxy' in page.inner_text('#stName')
    assert check_svg(get_file()).find('{*}rect') is None
    for width,height in [(390,810),(740,360),(320,640)]:
        page.set_viewport_size(dict(width=width,height=height))
        for tab in ['Library','Edit','Export']:
            page.locator('#stMobile button',has_text=tab).click()
            assert page.eval_on_selector('#studio','el=>el.scrollWidth<=el.clientWidth')
        fmt('PNG')
        assert Image.open(io.BytesIO(get_file())).getextrema()[-1]==(0,255)
        page.click('#stClose')
        assert page.is_visible('#stQuick')
        page.click('#stQuick')
        assert page.is_visible('#stDownload') and page.is_checked('#stClear')
        assert page.locator('#studio').get_attribute('data-tab')=='2'
    # Conceptual projects use the public demo location; explicitly confirmed
    # customer projects retain their selected site.
    page.click('#stClose')
    assert page.evaluate('project.origin.lat===DEMO_SITE.lat && project.origin.lon===DEMO_SITE.lon')
    page.evaluate('''() => {
        const p=fresh();p.origin={lat:1,lon:2,confirmed:false,label:'Sample concept'};
        localStorage.setItem('living-geometry-v1',JSON.stringify(p));
    }''')
    page.reload()
    page.wait_for_function('project.origin.lat===DEMO_SITE.lat')
    assert page.locator('#siteChip').inner_text().endswith('Riverside Park')
    assert page.evaluate("JSON.parse(localStorage.getItem('living-geometry-v1')).origin.lon===DEMO_SITE.lon")
    page.evaluate('''() => {
        const p=fresh();p.origin={lat:1,lon:2,confirmed:true,label:'Sample site'};
        localStorage.setItem('living-geometry-v1',JSON.stringify(p));
    }''')
    page.reload()
    page.wait_for_function('project.origin.confirmed && project.origin.lat===1 && project.origin.lon===2')
    assert page.locator('#siteChip').inner_text()=='Sample site'
    assert not errors,errors
    print('PASS: 20 examples, 32 stencils in single and tile, flower periodicity and counts, SVG/PNG/DXF, project round trip, garden bridge, public demo origin migration, confirmed project preservation and phone layouts.')
    b.close()
