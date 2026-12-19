"""Open real exports with the Permaculture Hex Grid Map Editor's file and Paste controls.
Set HEX_EDITOR to the path of its index.html (tested with v14.9.18).
"""
import json,os
from pathlib import Path
from playwright.sync_api import sync_playwright

app=Path(os.environ.get('STUDIO',Path(__file__).resolve().parents[1]/'index.html')).resolve()
editor=Path(os.environ['HEX_EDITOR']).resolve()
def download(page,selector):
    with page.expect_download() as event:
        page.locator(selector).click()
    return json.loads(event.value.path().read_bytes())

def cells(data):
    return {(t['q'],t['r']):(t['type'],t['notes'],t['colorOverride'].lower(),t['value'],t['slots']) for t in data['tiles']}

def check(data):
    assert data['version']=='permahex-map-v2'
    assert 0<len(cells(data))==len(data['tiles'])
    assert 1<=data['grid']['radius']<=200
    assert not data['background']['dataUrl']
    assert not {'origin','lat','lon'}.intersection(data['geometryMetadata'])
    assert all(max(abs(q),abs(r),abs(q+r))<=data['grid']['radius'] for q,r in cells(data))
    hx.set_input_files('#importFile',dict(name='garden.json',mimeType='application/json',buffer=json.dumps(data).encode()))
    hx.click('#importBtn')
    hx.wait_for_function('n=>Number(document.querySelector("#gridRadius").value)===n',arg=data['grid']['radius'])
    hx.wait_for_timeout(140)
    restored=download(hx,'#export')
    assert restored['layout']==data['layout'] and restored['grid']==data['grid']
    assert cells(restored)==cells(data)
    print('PASS actual editor import and re-export:',len(data['tiles']),'cells, radius',data['grid']['radius'],flush=True)

with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM') or None)
    ctx=b.new_context(offline=True,accept_downloads=True)
    p=ctx.new_page()
    hx=ctx.new_page()
    errors=[]
    for page in (p,hx):
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.on('dialog',lambda d:(errors.append(d.message),d.dismiss()))
        page.set_default_timeout(7000)
    hx.goto(editor.as_uri())
    p.goto(app.as_uri()+'#garden')
    p.evaluate('''() => {
      for(const [i,category] of ['plant','path','water','structure'].entries()){
        draft.category=category;draft.name='Bed '+i;draft.size=8;
        move(i*13-19,2);place();
      }
    }''')
    p.click('#export')
    layout=download(p,'[data-export=hex]')
    assert {t['type'] for t in layout['tiles']}=={'plant','path','water','structure'}
    check(layout)
    p.evaluate("Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:async()=>{throw Error('blocked')}}})")
    fallback=download(p,'[data-export=copy]')
    assert cells(fallback)==cells(layout)
    p.click('#closeExport')
    p.evaluate("""()=>{
        project=fresh();
        for(const id of [1,2]){
          const s=asFootprint([[-4,-3],[4,-3],[4,3],[-4,3]].map(([x,y])=>[x+id*12,y]),null);
          project.stencils.push({...s,structureId:id,id:'sample-'+id,name:'S'+id});
        }
        sync();
    }""")
    p.click('#export')
    numbered=download(p,'[data-export=hex]')
    assert {c['value'] for c in numbered['tiles']}=={1,2}
    check(numbered)
    p.click('#closeExport')
    p.click('#studioHome')
    p.locator('#stFormats button',has_text='Hex').click()
    for i,level in [(0,'72'),(1,'36'),(2,'132')]:
        p.locator('#stCards button').nth(i).click()
        p.select_option('#stDetail',level)
        p.select_option('#stHexUse','path')
        data=download(p,'#stDownload')
        assert all(v['type']=='path' for v in data['tiles'])
        check(data)
    p.evaluate('navigator.clipboard.writeText=async text=>window.clip=text')
    p.click('#stHexCopy')
    clip=p.evaluate('window.clip')
    assert json.loads(clip)['version']=='permahex-clipboard-v1'
    hx.evaluate("text=>Object.defineProperty(navigator,'clipboard',{value:{readText:async()=>text}})",clip)
    empty=dict(data,tiles=[])
    hx.set_input_files('#importFile',dict(name='empty.json',mimeType='application/json',buffer=json.dumps(empty).encode()))
    hx.click('#importBtn')
    assert not download(hx,'#export')['tiles']
    hx.select_option('#tool','select')
    if hx.locator('#hudControls').is_visible():hx.click('#toggleHud')
    hx.locator('#stage').scroll_into_view_if_needed()
    box=hx.locator('#stage').bounding_box()
    hx.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2)
    hx.wait_for_function("document.getElementById('selCount').textContent=='1'")
    hx.click('#toggleHud')
    hx.click('#pasteBtn')
    hx.wait_for_timeout(150)
    pasted=download(hx,'#export')
    assert cells(pasted)==cells(data)
    assert not errors,errors
    print('PASS blocked clipboard fallback, studio clipboard and editor controls')
    b.close()
