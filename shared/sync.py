"""Embed a pinned offline copy. Pass --finder PATH for Property Finder."""
from pathlib import Path
import argparse
parser=argparse.ArgumentParser()
parser.add_argument('--finder',type=Path)
parser.add_argument('--check',action='store_true')
args=parser.parse_args()
here=Path(__file__).resolve().parent
code=''.join((here/file).read_text() for file in ['parcel.js','parcel-ui.js'])
start='// BEGIN shared parcel-1\n'
end='// END shared parcel-1'
targets=[here.parent/'index.html']
if args.finder:targets.append(args.finder/'assets/atlas.js')
for target in targets:
    text=target.read_text()
    assert text.count(start)==text.count(end)==1
    new=text.split(start)[0]+start+code+end+text.split(end)[1]
    if args.check:assert new==text, f'Stale copy in {target}'
    else:target.write_text(new)
