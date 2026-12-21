"""Cross-app browser exchange. Requires sibling finder checkout and Leaflet assets.
Set PARCEL_RESPONSE to replay a public Kent County service response locally."""
import json,os,struct
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[2]
assets=Path(os.getenv('LEAFLET_DIR',base/'leaflet'))
def box(a,b,w,h):
 return [[a,b],[a+w,b],[a+w,b+h],[a,b+h],[a,b]]
lot={'type':'FeatureCollection','features':[{'type':'Feature','geometry':{'type':'Polygon','coordinates':[box(-85.76525,42.9077,.00085,.0007)]},'properties':{'PPN_TEXT':'410000000001','PROPERTYADDRESS':'1 EXAMPLE ST','PROPADDRESSCITY':'TEST','ACREAGE':None}}]}
if os.getenv('PARCEL_RESPONSE'):lot=json.load(open(os.getenv('PARCEL_RESPONSE')))
def footprints():
 rings=[box(-85.765,42.90799,.0001,.00008),box(-85.7653,42.90799,.00012,.00008),box(-85.76538,42.90799,.00003,.00008)]
 return {'features':[{'geometry':{'rings':[r]},'attributes':{'OBJECTID':i+1}} for i,r in enumerate(rings)]}
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'))
 issues=[];calls=[]
 def route(r):
  url=r.request.url
  headers={'Access-Control-Allow-Origin':'*'}
  if 'unpkg.com' in url:return r.fulfill(path=assets/url.split('/')[-1],headers=headers)
  if 'ParcelsPublicView' in url:
   calls.append(url)
   return r.fulfill(json=lot,headers=headers)
  if 'USA_Structures' in url:return r.fulfill(json=footprints(),headers=headers)
  if url.startswith('file:'):return r.continue_()
  return r.abort()
 def page(path):
  p=b.new_page(viewport={'width':393,'height':852})
  p.on('pageerror',lambda e:issues.append(str(e)))
  p.route('**/*',route);p.set_default_timeout(5000)
  p.goto((base/path).as_uri());return p
 def export(p):
  with p.expect_download() as download:p.click('#parcelHost #save')
  return json.load(open(download.value.path()))
 p=page('garden/dist/premium/index.html')
 p.click('#mapMode');p.wait_for_function("provider==='leaf'")
 p.fill('#addressQuery','Maple Street');p.click('#parcelOpen')
 assert 'numbered' in p.inner_text('#parcelHost #msg') and not calls
 p.fill('#parcelHost #q','4055 Maple Street Southwest, Grandville, MI' if os.getenv('PARCEL_RESPONSE') else '1 Example St')
 p.click('#parcelHost #search');p.click('#parcelHost #matches button')
 assert len(calls)==1 and 'outSR=4326' in calls[0]
 p.click('#scanBuildings');p.wait_for_selector('#scanList input')
 print(p.inner_text('#scanList'))
 assert p.locator('#scanList input:checked').count()==1 and 'Check edge' in p.inner_text('#scanList')
 # Move a crossing shape onto the lot. Review flags change, selection stays manual.
 row=p.locator('#scanList .roofRow').filter(has_text='Check edge').first
 row.locator('.boundaryButton').click()
 p.evaluate('()=>{boundaryStep();survey.edit.points=polygons(survey.items[0])[0];drawReview()}')
 assert 'Inside' in p.inner_text('#boundaryArea')
 p.click('#boundarySave')
 assert p.locator('#scanList input:checked').count()==1
 assert 'Inside' in p.locator('#scanList .roofRow').filter(has_text='Edited').inner_text()
 p.click('#addScanned');p.reload();p.click('#mapMode')
 p.wait_for_function("!!parcelLayer && map.hasLayer(parcelLayer)")
 p.click('#parcelOpen');f=export(p)
 assert f['geometry']==lot['features'][0]['geometry'] and '1 fully inside' in p.inner_text('#parcelHost #audit')
 p.click('#parcelClose')
 p.route('https://elevation.nationalmap.gov/**',lambda r:r.fulfill(body=struct.pack('<4096f',*[240-i/2048 for i in range(4096)]),headers={'Access-Control-Allow-Origin':'*'}))
 p.click('#waterOpen');p.click('[data-lp=site]');p.click('#lpLotWidth')
 assert float(p.input_value('#lpWidth'))>60
 p.click('#lpLoad');p.wait_for_function("document.getElementById('lpSource').textContent.includes('USGS')")
 p.click('#lpFlowSite')
 assert p.evaluate("()=>{let d=document.getElementById('lpCanvas').getContext('2d').getImageData(0,0,960,960).data;for(let i=0;i<d.length;i+=4)if(d[i]===255&&d[i+1]===207&&d[i+2]===99)return true;return false}")
 other=page('finder/index.html')
 other.locator('summary',has_text='Parcel search').click()
 other.set_input_files('#parcelHost #file',dict(name='property.geojson',mimeType='application/geo+json',buffer=json.dumps(f).encode()))
 other.click('#parcelHost #matches button')
 other.click('#load-map');other.wait_for_function('!!reviewLayer && map.hasLayer(reviewLayer)')
 assert export(other)==f
 other.fill('#parcelHost #q',f['properties']['parcelId']);other.click('#parcelHost #search')
 other.click('#parcelHost #matches button')
 assert len(calls)==2 and export(other)['geometry']==f['geometry']
 other.click('#parcelHost #remove');assert other.evaluate('!reviewLot && !reviewLayer')
 assert not issues,issues
 print('PASS browser exchange, structure filtering, save/reload, county ID and removal')
 b.close()
