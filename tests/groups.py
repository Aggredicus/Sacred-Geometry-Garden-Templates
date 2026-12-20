"""Multi-guild identity, site-scale transfer and manual contours."""
import os,json
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]/'dist/premium'
def read(p,button):
    with p.expect_download() as ev:p.click(button)
    return json.loads(ev.value.path().read_bytes())
def upload(p,obj):
    p.set_input_files('#lpImportFile',dict(name='layout.json',mimeType='application/json',buffer=json.dumps(obj).encode()))
def entries(m):
    return {s['specimen']['id']:s['specimen'] for t in m['tiles'] for s in t.get('slots') or [t] if s and s.get('specimen')}
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    ctx=b.new_context(offline=True,accept_downloads=True)
    pages=[ctx.new_page(),ctx.new_page()]
    errors=[]
    for page,file in zip(pages,['index.html','Hex-Editor.html']):
        page.set_default_timeout(8000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:d.accept() if d.type=='confirm' else (errors.append(d.message),d.dismiss()))
        page.goto((root/file).as_uri()+'#garden')
    p,h=pages
    h.fill('#physicalRadius','1.5');h.press('#physicalRadius','Tab')
    h.fill('#mcpCommand','paint plant 19 radius 0 at 2,1');h.click('#mcpRun')
    m=read(h,'#export')
    assert m['planting']['cellRadiusM']==1.5
    p.click('#adaptiveOpen');p.click('[data-lp=files]');upload(p,m)
    p.wait_for_function("document.querySelector('#lpStatus').textContent.includes('loaded and locked')")
    plant=list(entries(read(p,'#lpExport')).values())[0]
    assert plant['yM']==2.25 and abs(plant['xM']-6.49519)<.001
    print('PASS native Hex physically scaled map')
    p.click('[data-lp=site]');p.click('#lpSample');p.click('#lpPlan')
    p.click('[data-lp=files]');first=entries(read(p,'#lpExport'))
    p.click('[data-lp=plants]');p.click('#lpNext')
    p.locator('#lpCanvas').click(position={'x':100,'y':100})
    p.select_option('#lpGuild','1');p.click('#lpOptimize');p.click('[data-lp=files]')
    second=entries(read(p,'#lpExport'))
    assert len(second)>len(first)>0 and set(first).issubset(second)
    assert all(second[k]['xM']==v['xM'] and second[k]['yM']==v['yM'] for k,v in first.items())
    print('PASS combined design, two guilds, stable IDs',len(first),len(second))
    p.click('[data-lp=water]');p.select_option('#lpMode','base');p.click('#lpTrace')
    p.locator('#lpCanvas').click(position={'x':100,'y':50})
    assert 'Level swale' in p.inner_text('#lpStatus'),p.inner_text('#lpStatus')
    p.click('#lpStream');p.locator('#lpCanvas').click(position={'x':160,'y':50})
    assert 'Downhill path' in p.inner_text('#lpStatus')
    p.set_input_files('#lpSoilFile',dict(name='soil.csv',mimeType='text/csv',buffer=('\n'.join([','.join(['0']*32+['20']*32)]*64)).encode()))
    p.wait_for_function("document.querySelector('#lpSoilText').textContent.includes('overrides')")
    assert not errors,errors
    print('PASS connected contour, downhill path and spatial intake')
    b.close()
