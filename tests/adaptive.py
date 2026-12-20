"""Run after building both offline editions. Requires Playwright and Chromium."""
import json,os,struct,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
app=root/'dist/premium/index.html'
editor=app.with_name('Hex-Editor.html')
with zipfile.ZipFile(root/'dist/Living-Geometry-demo.zip') as z:
    assert set(z.namelist())=={'SHA256SUMS','index.html','LICENSE'}
    assert not any(marker in z.read('index.html') for marker in [b'lpCanvas',b'plantingLedger',b'const Watershed'])
def download(p,selector):
    with p.expect_download(timeout=3500) as e:p.click(selector)
    return e.value.path().read_bytes()
def upload(p,selector,obj):
    p.set_input_files(selector,dict(name='transfer.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
def plants(m):
    return {s['specimen']['id']:s['specimen'] for t in m['tiles'] for s in t.get('slots') or [t] if s and s.get('specimen')}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    ctx=b.new_context(accept_downloads=True)
    errors=[]
    def page(app):
        p=ctx.new_page()
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('dialog',lambda d:d.accept() if d.type=='confirm' else (errors.append(d.message),d.dismiss()))
        p.set_default_timeout(5000)
        p.route('https://**/*',lambda r:r.abort())
        p.goto(app.as_uri()+'#garden')
        return p
    p=page(app);h=page(editor)
    p.click('#adaptiveOpen');p.click('#lpBoth')
    assert 'reservoir candidates' in p.inner_text('#lpStatus')
    p.click('#lpEnd');p.wait_for_function("document.querySelector('#lpStatus').textContent.includes('Storm complete')")
    print('PASS comparison',p.inner_text('#lpResults')[:202],flush=True)
    for i in range(25):p.select_option('#lpView',str(i))
    p.select_option('#lpView','0')
    p.click('[data-lp=plants]');p.click('#lpOptimize')
    assert '7/7' in p.inner_text('#lpFit')
    p.click('#lpLock');p.click('#lpOptimize')
    p.fill('#lpYear','25');p.click('[data-lp=files]')
    m=json.loads(download(p,'#lpExport'))
    assert len(plants(m))==14
    assert len(download(p,'#lpVectors').decode().splitlines())==4097
    assert b'Landscape study' in download(p,'#lpReport')
    assert b'plantId' in download(p,'#lpBuy')
    state=json.loads(download(p,'#lpSave'))
    upload(p,'#lpRestoreFile',state);p.wait_for_function("document.querySelector('#lpStatus').textContent.includes('restored')")
    assert plants(json.loads(download(p,'#lpExport')))==plants(m)
    p.click('#lpApply');assert not p.locator('#landscape').is_visible()
    p.click('#export')
    placed=json.loads(download(p,'[data-export=hex]'))
    assert plants(placed)==plants(m)
    p.click('#closeExport')
    upload(h,'#importFile',m);h.click('#importBtn')
    h.wait_for_timeout(180)
    back=json.loads(download(h,'#export'))
    assert plants(back)==plants(m) and back['planting']==m['planting']
    p.click('[data-pane=library]');p.click('#adaptiveOpen');p.click('[data-lp=files]')
    upload(p,'#lpImportFile',back);p.wait_for_function("document.querySelector('#lpStatus').textContent.includes('loaded and locked')")
    assert plants(json.loads(download(p,'#lpExport')))==plants(m)
    print('PASS Garden → Hex → Garden, analysis save, layer placement and exports',flush=True)
    slots=[dict(type='plant',value=v['plantId'],specimen=v) for v in plants(m).values()][:8]
    m['tiles']=[dict(q=0,r=0,type='multi',slots=slots)]
    upload(h,'#importFile',m);h.click('#importBtn');h.wait_for_timeout(160)
    assert plants(json.loads(download(h,'#export')))==plants(m)
    h.fill('#mcpCommand',json.dumps({'tool':'select_hexes','args':{'mode':'set','hexes':[{'q':0,'r':0}]}}));h.click('#mcpRun')
    h.click('#records summary');h.select_option('#recordSlot','6')
    h.fill('#recordFields [name=cultivar]','Field trial')
    h.click('#recordEditor button')
    out=json.loads(download(h,'#export'))
    assert out['tiles'][0]['slots'][6]['specimen']['cultivar']=='Field trial'
    h.click('#undoBtn')
    assert plants(json.loads(download(h,'#export')))==plants(m)
    h.click('#redoBtn')
    assert plants(json.loads(download(h,'#export')))==plants(out)
    h.locator('summary',has_text='Planting schedule').click()
    assert len(download(h,'#ledgerCsv').decode().splitlines())==9
    print('PASS 8 entries, editable seventh slot, undo, redo and ledger',flush=True)
    p.click('#lpClose')
    p.evaluate('()=>{project=fresh();project.origin.confirmed=true;sync()}')
    p.route('https://elevation.nationalmap.gov/**',lambda r:r.fulfill(body=struct.pack('<4096f',*[210-i/4096 for i in range(4096)]),headers={'Access-Control-Allow-Origin':'*'}))
    p.click('#adaptiveOpen');p.click('#lpLoad')
    p.wait_for_function("document.querySelector('#lpSource').textContent.includes('USGS')")
    p.click('[data-lp=files]')
    assert len(json.loads(download(p,'#lpGeo'))['features'])>100
    print('PASS mock elevation and geographic flow export',flush=True)
    for w,hgt in [(360,780),(393,852),(844,390),(1280,840)]:
        p.set_viewport_size(dict(width=w,height=hgt));p.click('[data-lp=plants]')
        assert p.evaluate('''() => {const d=document.querySelector('#landscape'),c=document.querySelector('#lpCanvas').getBoundingClientRect();return d.scrollWidth<=innerWidth+1&&c.width>130&&c.bottom<=innerHeight}''')
    assert not errors,errors
    print('PASS 4 viewports and package separation')
    b.close()
