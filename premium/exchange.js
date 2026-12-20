// One export path for both Garden layers and adaptive previews.
function strip(points,width){
  if(points.length===1){
    const [a,b]=points[0];return [[a-width,b-width],[a+width,b-width],[a+width,b+width],[a-width,b+width]];
  }
  const sides=[[],[]];
  points.forEach(([a,b],i)=>{
    const [u,v]=points[Math.max(0,i-1)],[q,r]=points[Math.min(points.length-1,i+1)],len=Math.hypot(r-v,q-u)||1;
    for(const j of [0,1]){
      const d=(j?1:-1)*width/2;
      sides[j].push([a+(r-v)*d/len,b-(q-u)*d/len]);
    }
  });
  return sides[0].concat(sides[1].reverse());
}
function shape(name,category,code,rings,specimen=null){
  const [a,b,c,d]=bounds(rings),size=Math.max(.5,c-a,d-b);
  const x=specimen?.xM??(a+c)/2,y=specimen?.yM??(b+d)/2;
  const s={kind:'custom',name,category,id:crypto.randomUUID(),adaptive:true,code,x,y,size,angle:0,
    rings:rings.map(r=>r.map(([u,v])=>[(u-x)/size,(v-y)/size]))};
  if(specimen)s.specimen=structuredClone(specimen);
  if(!validScene(s)||size>500)throw Error('Shape exceeds Garden limits. Reduce the area or number of vertices.');
  return s;
}
function layers(){
  const list=[];
  if(pool){
    const wet=new Set(pool.wet),rings=[];
    for(const i of pool.wet){
      if(wet.has(i-1))continue;
      let j=i;while(wet.has(j+1))j++;
      const [u,v]=localPoint(i),[q]=localPoint(j),r=t.step/2;
      rings.push([[u-r,v-r],[q+r,v-r],[q+r,v+r],[u-r,v+r]]);
    }
    list.push(shape('Potential pool','water',3,rings),shape('Closure · review','path',4,[strip(pool.wall.map(localPoint),t.step)]));
  }
  if(pattern?.guide.length>1&&!pattern.conflict){
    list.push(shape(pattern.key?'Keyline candidate':'General guide','path',el('Swale').checked?3:null,[strip(pattern.points,.55)]));
    const rows=pattern.rows.filter(r=>!r.reversal);
    if(rows.length)list.push(shape('Cultivation passes','path',null,rows.map(r=>strip(r.points,.3))));
  }
  for(const f of features){
    const [name,cat,code,kind]=types[f.kind];
    if(name==='Exclusion')continue;
    const rings=[];
    if(kind==='area')rings.push(f.points);
    else for(let i=0;i<Math.max(1,f.points.length-1);i+=89)rings.push(strip(f.points.slice(i,i+90),1));
    list.push(shape(name,cat,code,rings));
  }
  for(const p of plants){
    const r=Math.max(.15,(p.diameterM||.5)/2);
    list.push(shape((p.commonName||'Plant').slice(0,80),'plant',p.plantId,[poly(24,r,0).map(([a,b])=>[a+p.xM,b+p.yM])],p));
  }
  return list;
}
function exchange(list,cell=project.cell){
  const data=new Map(),seen=new Set();
  function append(q,r,s){
    const k=q+','+r,prev=data.get(k);
    const mapped={type:s.type,value:s.value,specimen:s.specimen,...(s.designFeature?{designFeature:true}:{})};
    if(!prev)data.set(k,{q,r,...mapped,slots:null,colorOverride:null,notes:s.notes||''});
    else{
      const slots=prev.slots||[{type:prev.type,value:prev.value,specimen:prev.specimen,designFeature:prev.designFeature}];
      slots.push(mapped);data.set(k,{q,r,slots,type:'multi',value:null,colorOverride:null,notes:prev.notes});
    }
  }
  for(const s of list){
    if(s.specimen){
      const p={...s.specimen,xM:s.x,yM:s.y};
      delete p.lon;delete p.lat;
      if(seen.has(p.id))p.id=s.id;
      seen.add(p.id);
      const [q,r]=hexRound(s.x,s.y,cell);
      append(q,r,{type:'plant',value:p.plantId,specimen:p,notes:s.name});
    }else{
      const result=cellize([s],cell,s.adaptive&&s.code===3&&s.category==='water'?'fill':project.hexMode,500000);
      if(result.limited)throw Error('Increase the Garden hex radius to finish this layout.');
      for(const c of result.cells)append(c.q,c.r,{...c,value:s.code??c.value,designFeature:s.adaptive&&s.category==='plant'});
      if(!result.cells.length&&s.adaptive)append(...hexRound(s.x,s.y,cell),{type:s.category,value:s.code,notes:s.name,designFeature:s.category==='plant'});
    }
  }
  const map=permaMap([...data.values()],{cellRadiusMeters:cell,conversion:project.hexMode});
  map.planting={version:'planting-v1',cellRadiusM:cell};
  return PermaPlants.validate(map);
}
const originalHex=gardenHexMap;
gardenHexMap=()=>project.stencils.some(s=>s.adaptive)?exchange(project.stencils):originalHex();
on('Apply',()=>{
  if(source.startsWith('Sample')&&project.origin.confirmed)throw Error('Sample water must stay separate from a real site. Load terrain for your property first.');
  const added=layers(),stencils=project.stencils.filter(s=>!s.adaptive).concat(added);
  if(!added.length||!valid({...project,stencils}))throw Error('No layers or more than 100 stencils. Reduce the design.');
  if(project.stencils.some(s=>s.adaptive)&&!confirm('Replace previously placed adaptive layers? Garden Undo can restore them.'))return;
  checkpoint();project.stencils=stencils;resetDraft();previewHidden=true;save();dlg.close();sync();gardenPane('layers');fit();
  toast(added.length+' adaptive layers placed. Check the design before export.');
});
on('Export',()=>{
  const map=exchange(project.stencils.filter(s=>!s.adaptive).concat(layers()));
  if(source.startsWith('Sample'))map.planting.source='Synthetic sample';
  download('permaculture-plan.json',JSON.stringify(map),'application/json');
});
file('Import',text=>{
  const map=PermaPlants.validate(JSON.parse(text));
  if(map.version!=='permahex-map-v2'||map.layout?.orientation!=='pointy')throw Error('Choose pointy PermaHex v2 JSON.');
  const cell=map.planting?.cellRadiusM??map.geometryMetadata?.cellRadiusMeters;
  if(!Number.isFinite(cell)||cell<=0)throw Error('Set the ground radius per hex in Hex Editor and export again.');
  const next=[];
  for(const tile of map.tiles)for(const s of tile.slots||[tile]){
    if(s?.type!=='plant'||!s.value||s.designFeature)continue;
    const [u,v]=hexCenter(tile.q,tile.r,cell),p={...catalog[s.value],...s.specimen,plantId:s.value};
    p.id??=crypto.randomUUID();p.xM??=u;p.yM??=v;
    PermaPlants.check(p,s.value);
    if(Math.max(Math.abs(p.xM),Math.abs(p.yM))>=t.w/2)throw Error('A plant lies outside this study. Load a larger area.');
    if(!p.commonName)p.commonName='Plant '+p.plantId;
    next.push(p);
  }
  if(!next.length||next.length>250)throw Error('Import 1–250 plant records per study.');
  if(plants.length&&!confirm('Replace current plant records? Water and access features stay unchanged.'))return;
  plants=next;group=1+Math.max(0,...next.map(p=>Number.isSafeInteger(p.group)?p.group:0));choices=[];locks=new Set(plants.map(p=>p.id));plantList();
  say(next.length+' plants loaded and locked. Non-plant tiles were not imported.');
});
function csv(rows){
  return rows.map(row=>row.map(v=>{
    const s=String(v??'');
    return '"'+(typeof v==='string'&&/^[\s]*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"';
  }).join(',')).join('\r\n');
}
const fields=['id','group','plantId','commonName','scientificName','cultivar','rootstock','guild','layer','xM','yM','quantity','unitCost','currency','plantYear','plantingWindow','harvestWindow','heightM','diameterM','minSunH','sunH','pollination','support','maintenance','succession'];
on('Buy',()=>download('plant-schedule.csv',csv([fields,...plants.map(p=>fields.map(k=>p[k]))]),'text/csv'));
on('Vectors',()=>{
  const s=current();
  const columns='ge gn te tn a b c low high lap detH ee en ne nn detJ div curl form'.split(' ');
  download('water-field.csv',csv([['east_m','south_m','elevation_m','downhill_east','downhill_south','catchment_m2','depth_mm','infiltrated_mm','flux_east_m2_s','flux_south_m2_s','wet_min','elapsed_min','source','scenario','net_convergence_m_s','grad_e','grad_n','tangent_e','tangent_n','H_ee','H_en','H_nn','lambda_low','lambda_high','laplacian','det_H','J_ee','J_en','J_ne','J_nn','det_J','flux_div','flux_curl','shape'],
    ...ids.map(i=>{const op=FieldGeometry.sample(t,s,i);return [...localPoint(i),t.z[i],t.dx[i],t.dy[i],t.acc[i],s.h[i]*1000,s.soaked[i]*1000,s.vx[i],s.vy[i],s.residence[i],s.balance().minutes,source,value('Side'),-s.net[i]/t.step**2,...columns.map(k=>op?.[k])]})]),'text/csv');
});
on('Geo',()=>{
  if(source.startsWith('Sample')||!project.origin.confirmed)throw Error('Confirm an origin and use real terrain for geographic coordinates.');
  const pt=i=>geo(...localPoint(i)),flows=ids.filter(i=>t.to[i]>=0).map(i=>({type:'Feature',geometry:{type:'LineString',coordinates:[pt(i),pt(t.to[i])]},properties:{area_m2:t.acc[i],slope:t.slope[i],depth_m:current().h[i]}}));
  const dots=plants.map(p=>({type:'Feature',geometry:{type:'Point',coordinates:geo(p.xM,p.yM)},properties:p}));
  download('water-and-plants.geojson',JSON.stringify({type:'FeatureCollection',features:flows.concat(dots,geographicFeatures(layers().filter(s=>!s.specimen)))}),'application/geo+json');
});
on('Png',()=>canvas.toBlob(b=>download('analysis.png',b,'image/png')));
on('Report',()=>{
  const rows=plants.map(p=>'<tr>'+[p.commonName,p.plantId,p.layer,fmt(p.xM),fmt(p.yM),fmt(p.sunH),p.minSunH,p.quantity||1,p.pollination||p.support||''].map(v=>'<td>'+esc(String(v??''))+'</td>').join('')+'</tr>').join('');
  forecast();
  const html='<!doctype html><meta charset="utf-8"><title>Landscape study</title><style>body{font:15px/1.45 system-ui;color:#183e34;max-width:900px;margin:5% auto}img{float:right;width:49%}table{border-collapse:collapse}td,th{padding:6px;border-bottom:1px solid #ccc;text-align:left}h1,h2{font-family:Georgia}h1{clear:both}tr{break-inside:avoid}</style><h1>Landscape study</h1><p>'+esc(source)+' · '+t.w+' m square · '+num('Rain')+' mm/h for '+num('Hours')+' h · '+num('Infil')+' mm/h intake · '+num('Sat')+'% saturation</p><img alt="Analysis map" src="'+canvas.toDataURL()+'">'+el('Results').innerHTML+'<h1>Planting schedule</h1><table><tr><th>Plant</th><th>ID</th><th>Layer</th><th>East m</th><th>South m</th><th>Sun h</th><th>Goal</th><th>Qty</th><th>Check</th></tr>'+rows+'</table><p>'+esc(el('Succession').textContent)+'</p><h2>Field observations</h2><p>'+esc(value('Notes'))+'</p><p>Site screening only. Confirm survey levels, saturated soils, upstream inflow, utilities, access, permitting, plant traits and downstream safety before design or construction. No hydraulic certification.</p>';
  download('landscape-study.html',html,'text/html');
});
const controls=[...dlg.querySelectorAll('input:not([type=file]),select')].filter(e=>e.id!=='lpPlant');
on('Save',()=>{
  const inputs=Object.fromEntries(controls.map(e=>[e.id,e.type==='checkbox'?e.checked:e.value]));
  const data={version:'landscape-1',group,soil,notes:value('Notes'),project,z:Array.from(t.z),width:t.w,source,inputs,plants,outline,features,cx,cy,home,locks:[...locks],minutes:after.balance().minutes};
  download('landscape.json',JSON.stringify(data),'application/json');
});
file('Restore',text=>{
  const d=JSON.parse(text),point=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isFinite(v)&&Math.abs(v)<=d.width/2);
  if(d.version!=='landscape-1'||!valid(d.project)||!Array.isArray(d.z)||!Number.isFinite(d.width)||!['Imported terrain','USGS 3DEP','Sample valley'].includes(d.source)||
    !Array.isArray(d.outline)||d.outline.length>500||!d.outline.every(point)||!point([d.cx,d.cy])||!Number.isInteger(d.home)||d.home<0||d.home>=N||
    !Array.isArray(d.features)||d.features.length>250||!d.features.every(f=>Number.isInteger(f.kind)&&types[f.kind]&&Array.isArray(f.points)&&f.points.length>0&&f.points.length<=N&&f.points.every(point))||
    !Array.isArray(d.plants)||d.plants.length>250||!Array.isArray(d.locks)||!d.inputs||!Number.isInteger(d.minutes)||d.minutes<0||d.minutes>1470)throw Error('Invalid landscape file.');
  const seen=new Set();
  for(const p of d.plants){PermaPlants.check(p,p.plantId,seen);if(!point([p.xM,p.yM]))throw Error('Specimen outside study.')}
  if(d.soil!=null&&(!Array.isArray(d.soil)||d.soil.length!==N||!d.soil.every(v=>Number.isFinite(v)&&v>=0&&v<=1000)))throw Error('Invalid intake grid.');
  W.analyze(d.z,d.width);
  if(!confirm('Restore study and replace the current Garden project? Save your current work first.'))return;
  adopt(d.project);loadSite(d.z,d.width,d.source);
  for(const e of controls){
    const v=d.inputs[e.id];if(v===undefined)continue;
    if(e.type==='checkbox')e.checked=v===true;
    else if(e.tagName!=='SELECT'||[...e.options].some(o=>o.value===v))e.value=v;
  }
  group=Number.isSafeInteger(d.group)&&d.group>=1?d.group:1;soil=d.soil||null;el('Notes').value=String(d.notes||'').slice(0,4000);if(soil)el('SoilText').textContent='Local intake grid active.';
  ({plants,features,outline,cx,cy,home}=d);locks=new Set(d.locks);
  rebuild();
  for(const k of ['Pond','Key'])if(el(k).options[d.inputs['lp'+k]])el(k).value=d.inputs['lp'+k];
  rebuild();
  for(let j=0;j<d.minutes;j++){base.advance();after.advance()}
  render();say('Study restored. Check the source and selected scenario.');
});
