"""Compose explicit offline editions. No network, runtime unlock switch or secrets."""
from pathlib import Path
import argparse, json, hashlib,zipfile
root=Path(__file__).resolve().parent
ap=argparse.ArgumentParser()
ap.add_argument('edition',choices=['demo','premium'])
ap.add_argument('--hex',type=Path,default=root.parent/'hex')
args=ap.parse_args()
out=root/'dist'/args.edition
out.mkdir(parents=True,exist_ok=True)
s=(root/'index.html').read_text()
def part(name):return (root/'premium'/name).read_text()
files={'LICENSE':(root/'LICENSE').read_bytes()}
if args.edition=='premium':
    shared=(args.hex/'data/planting.js').read_text()
    catalog=json.loads((args.hex/'data/plants.json').read_text())
    assert len(catalog)==134 and catalog['19']['commonName']=='Apple'
    hx=(args.hex/'dist/premium/index.html').read_text()
    if shared not in hx or "function plantingLedger()" not in hx or json.dumps(catalog,separators=(',',':')) not in hx:
        raise ValueError('Rebuild the matching premium Hex editor before bundling.')
    code='\n;(()=>{\n'+shared+'\nconst plantProfiles='+json.dumps(catalog)+';\n'+'\n'.join(part(f+'.js') for f in ['water','fields','forest','planner','flow','exchange'])+'\n})();\n'
    s=s.replace('<button id="scanBuildings">','<button id="waterOpen">Water flow</button><button id="scanBuildings">',1)
    s=s.replace('<div id="gardenKinds"', '<button id="adaptiveOpen" class="wide">Adaptive design <span>Water &amp; guilds ↗</span></button><div id="gardenKinds"',1)
    s=s.replace('</script></body></html>','</script>'+part('planner.html')+'<script>'+code+'</script></body></html>')
    s=s.replace('q,r,type,value,notes,colorOverride})=>({dq:q,dr:r,type,value,notes,colorOverride','q,r,type,value,notes,colorOverride,slots,specimen})=>({dq:q,dr:r,type,value,notes,colorOverride,slots,specimen')
    assert s.count('id="landscape"')==1
    files['Hex-Editor.html']=(args.hex/'dist/premium/index.html').read_bytes()
    files['START-HERE.txt']=part('guide.txt').encode()
    files['MODEL-NOTES.md']=part('MODEL-NOTES.md').encode()
    for name in ['MODEL-NOTES.md','guide.txt','planner.html','water.js','fields.js','forest.js','planner.js','flow.js','exchange.js']:
        files['source/premium/'+name]=(root/'premium'/name).read_bytes()
    for name in ['parcel.js','parcel-ui.js','sync.py','README.md']:
        files['source/shared/'+name]=(root/'shared'/name).read_bytes()
    files['source/LICENSE']=files['LICENSE']
    for name in ['build.py','index.html']:files['source/'+name]=(root/name).read_bytes()
    for name in ['index.html','build.py','data/planting.js','data/plants.json','data/README.md','data/specimen.schema.json','premium/ledger.js']:
        files['source/hex/'+name]=(args.hex/name).read_bytes()
else:
    assert all(marker not in s for marker in ['adaptiveOpen','lpOptimize','const Watershed','lpCanvas','lpGuild','const Forest','waterOpen','lpMovie','function flowMap'])
files['index.html']=s.encode()
for key,content in files.items():
    target=out/key;target.parent.mkdir(exist_ok=True,parents=True);target.write_bytes(content)
files['SHA256SUMS']=''.join(hashlib.sha256(v).hexdigest()+'  '+k+'\n' for k,v in sorted(files.items())).encode()
target=out.parent/('Living-Geometry-'+args.edition+'.zip')
with zipfile.ZipFile(target,'w') as z:
    for k,v in sorted(files.items()):z.writestr(zipfile.ZipInfo(k,(2026,12,20,0,0,0)),v,compress_type=zipfile.ZIP_DEFLATED)
print(target)
