// Bound to Garden in the premium single-file build.
const W=Watershed,F=Forest,{ids,n,N,x,y}=W;
const el=k=>document.getElementById('lp'+k),dlg=$('landscape'),canvas=el('Canvas'),g=canvas.getContext('2d');
const value=k=>el(k).value,num=k=>{const e=el(k);return clamp(Number(e.value)||0,Number(e.min||0),Number(e.max||1e7))};
const say=text=>el('Status').textContent=text,fmt=(v,d=1)=>Number(v).toFixed(d);
const fill=(k,a)=>el(k).replaceChildren(...a.map((v,i)=>new Option(v,i)));
const fail=e=>{stop();say(e.message||String(e))};
const on=(k,f,event='onclick')=>el(k)[event]=async ev=>{try{await f(ev)}catch(e){fail(e)}};
const views=['Landform','Flow vectors','Catchment area','Drainage basins','Ridges & valleys','Depth','Infiltration','Runoff flux','Erosion proxy','Wet minutes','Ponding peak','Moisture','Frost pockets','Sun hours','Slope','Aspect','Gravity head','Zones','Laplacian','Hessian shape','Flux divergence','Flux curl','Jacobian determinant','Intake capacity','Flow convergence','Water flow'];
const types=[
 ['Grade-limited trail','path',1,'route'],['Swale','path',3],['Berm','path',4],['Rain garden','water',null,'point'],
 ['Cistern','water',4,'point'],['Rain barrel','water',2,'point'],['Storm drain','water',7,'point'],['Orchard row','plant',19],
 ['Windbreak','plant',8],['Wildlife corridor','plant',null],['Riparian buffer','plant',41],['Fence','structure',null],
 ['Diversion line','path',null],['Terrace','path',null],['Gravity irrigation','water',null],['Greenhouse','structure',null,'point'],
 ['Exclusion','structure',null,'area'],['Woodland tree','plant',4,'point'],['Excavated pool','water',3,'area'],['Wetland garden','water',null,'area'],
 ['Market bed','plant',null,'area'],['Pollinator strip','plant',52],['Silvopasture','plant',20,'area'],['Alley cropping','plant',null,'area']
];
fill('View',views);fill('Feature',types.map(t=>t[0]));fill('Guild',Object.keys(F.guilds));
const catalog=plantProfiles,options=Object.values(catalog).filter(p=>p.status==='scenario');
el('Species').replaceChildren(...options.map(p=>new Option(p.commonName,p.plantId)));
let t,source,originKey,selected=2080,home=2080,outline=[],features=[],draftLine=[],action='',cx=0,cy=0;
let base,after,ponds=[],pool,pattern,moist,roofs,blocked,impervious,existing=[],plants=[],locks=new Set(),choices=[],lightGrid,tab='site',raf=0;
let frame=0,lockToken=0,group=1,soil=null,stream=[],particles=[];
const current=()=>el('Side').selectedIndex?base:after;
const localPoint=i=>F.xy(t,i),at=(a,b)=>F.cell(t,a,b);
const within=(a,b)=>outline.length<3||inside(a,b,outline);
const coords=i=>localPoint(i).map(v=>fmt(v)).join(', ');
const polyPath=pts=>{const out=new Set();pts.forEach(([a,b],j)=>{
  const [c,d]=pts[j-1]||[a,b],steps=Math.ceil(Math.hypot(a-c,b-d)/t.step*2)||1;
  for(let k=0;k<=steps;k++)out.add(at(a+(c-a)*k/steps,b+(d-b)*k/steps));
});return [...out]};
function panel(name){
  tab=name;action='';draftLine=[];
  dlg.querySelectorAll('[data-panel]').forEach(p=>p.hidden=p.dataset.panel!==name);
  dlg.querySelectorAll('[data-lp]').forEach(p=>p.setAttribute('aria-pressed',p.dataset.lp===name));
  el('Controls').scrollTop=0;if(t)render();
}
dlg.querySelectorAll('[data-lp]').forEach(b=>b.onclick=()=>panel(b.dataset.lp));
function stop(){
  cancelAnimationFrame(raf);raf=0;
  el('Run').textContent='Play storm';el('Play').textContent='▶ Rain';
}
function loadSite(z,width,label){
  const next=W.analyze(z,width);
  stop();group=1;soil=null;stream=[];lockToken++;el('Notes').value='';el('SoilText').textContent='Uniform soil. Optional 64 × 64 intake rates in mm/h.';t=next;source=label;originKey=JSON.stringify(project.origin);
  features=[];outline=[];plants=[];choices=[];locks.clear();cx=cy=0;selected=home=2080;draftLine=[];action='';
  el('Width').value=width;el('Diameter').value=Math.min(width*.65,38);
  el('Source').textContent=label+' · '+fmt(width,0)+' m square · '+fmt(t.step,2)+' m cells. '+(label.startsWith('Sample')?'Synthetic heights, no real location.':'Local grid centered at Garden origin.');
  el('Pond').replaceChildren();el('Key').replaceChildren();rebuild();
  say(label+' • tap any cell to inspect it. North is up.');
}
function masks(){
  blocked=new Set();impervious=new Set();roofs=new Float64Array(N);existing=[];lightGrid=null;
  const hard=(source.startsWith('Sample')?[]:project.stencils).filter(s=>['structure','path','water'].includes(s.category)&&!s.adaptive).map(s=>[s,polygons(s)]);
  for(const i of ids){
    const [a,b]=localPoint(i);
    if(!within(a,b))blocked.add(i);
    for(const [s,rings] of hard)if(rings.some(r=>inside(a,b,r))){
      blocked.add(i);if(s.category==='structure'){roofs[i]=num('Roof');impervious.add(i)}
    }
  }
  for(const f of features){
    const [name,category,,kind]=types[f.kind];
    if(name==='Woodland tree')existing.push({...catalog[4],xM:f.points[0][0],yM:f.points[0][1],plantYear:-40});
    const cells=kind==='area'?ids.filter(i=>inside(...localPoint(i),f.points)):polyPath(f.points);
    for(const j of cells){
      blocked.add(j);
      if(name==='Greenhouse'){roofs[j]=num('Roof');impervious.add(j)}
    }
  }
}
function rebuild(){
  stop();masks();choices=[];
  const a=el('Pond').selectedIndex,b=el('Key').selectedIndex,previous=ponds[a]?.i;
  ponds=W.ponds(t,num('Depth'),blocked);
  fill('Pond',ponds.length?ponds.map((p,j)=>'#'+(j+1)+' · '+fmt(p.volume,0)+' m³'):['None']);
  fill('Key',t.keys.length?t.keys.map((p,j)=>'#'+(j+1)+' · '+fmt(p.rise*100,0)+'%'):['General']);
  el('Pond').selectedIndex=Math.max(0,ponds.findIndex(p=>p.i===previous));
  el('Key').selectedIndex=clamp(b,0,Math.max(0,t.keys.length-1));
  pool=['both','pond'].includes(value('Mode'))?ponds[num('Pond')]:null;
  if(pool){
    const stages=[.25,.5,.75,1].map(k=>{
      const p=W.pool(t,pool.i,k*num('Depth'));
      const ok=p&&![...p.wet,...p.wall].some(i=>blocked.has(i));
      return '<tr><td>'+fmt(t.z[pool.i]+k*num('Depth'),2)+'</td><td>'+(ok?fmt(p.area):'—')+'</td><td>'+(ok?fmt(p.volume):'—')+'</td></tr>';
    });
    el('Stages').innerHTML='<table><tr><th>Level m</th><th>Area m²</th><th>Storage m³</th></tr>'+stages.join('')+'</table>';
  }else el('Stages').textContent='No pool selected.';
  if(pool)for(const i of [...pool.wet,...pool.wall])blocked.add(i);
  const makePattern=index=>W.pattern(t,num('Spacing'),num('Grade')/100,index);
  if(b<0&&t.keys.length){
    const choices=t.keys.map((k,j)=>{
      const plan=makePattern(j),cells=polyPath(plan.points);
      const clear=cells.length>2&&!cells.some(i=>blocked.has(i));
      const usable=plan.rows.filter(r=>!r.reversal&&!polyPath(r.points).some(i=>blocked.has(i))).length;
      return {j,score:(clear?100:0)+usable*2+k.score};
    });
    el('Key').selectedIndex=choices.sort((a,b)=>b.score-a.score)[0].j;
  }
  pattern=['both','key'].includes(value('Mode'))?makePattern(num('Key')):null;
  if(pattern){
    pattern.guide=polyPath(pattern.points);
    for(const row of pattern.rows)row.path=polyPath(row.points);
    pattern.rows=pattern.rows.filter(r=>!r.path.some(i=>blocked.has(i)));
    pattern.conflict=pattern.guide.some(i=>blocked.has(i));
    if(el('Swale').checked&&!pattern.conflict)for(const i of pattern.guide)blocked.add(i);
    if(pattern.points.length<2)pattern=null;
  }
  moist=Float64Array.from(ids,i=>clamp(1.6+Math.log10(t.acc[i]/t.step**2)*.88+num('Sat')/100-t.slope[i]*1.2,1,5));
  el('PoolInfo').textContent=(pool?'Pool '+fmt(pool.area)+' m² · '+fmt(pool.volume)+' m³ · section '+fmt((pool.wall.length-1)*t.step)+' m · upstream '+fmt(pool.catchment)+' m². Relative storage index '+fmt(pool.score)+'. ':'No closed pool selected. ')+
    (pattern?(pattern.key?'Candidate slope break '+fmt(pattern.key.rise*100)+'% → '+fmt(pattern.key.fall*100)+'%. ':'No clear break. General guide only. ')+pattern.rows.length+' passes · '+pattern.rows.filter(r=>r.reversal).length+' with reversals. Axis offset '+fmt(num('Spacing'))+' m.'+(pattern.conflict?' Guide intersects an exclusion.':''):'');
  resetStorm();plantList();
}
function stormInputs(){
  const inputs={intakeGrid:soil,rate:num('Rain'),hours:num('Hours'),infil:num('Infil'),saturation:num('Sat')/100,rough:num('Rough'),impervious};
  const swale=features.filter(f=>f.kind===1).flatMap(f=>polyPath(f.points));
  if(el('Swale').checked&&pattern&&!pattern.conflict)swale.push(...pattern.guide);
  const changes=new Float64Array(N);
  for(const f of features){
    const [name,,,kind]=types[f.kind];
    if(name==='Berm')for(const i of polyPath(f.points))changes[i]+=.15;
    if(name==='Rain garden')changes[at(...f.points[0])]-=.1;
    if(name==='Excavated pool'||name==='Wetland garden')for(const i of ids)if(inside(...localPoint(i),f.points))changes[i]-=name==='Excavated pool'?num('Depth'):.12;
  }
  return [inputs,{...inputs,pond:pool,swale,changes}];
}
function resetStorm(){
  stop();particles=[];frame=0;
  const [before,proposed]=stormInputs();
  base=W.storm(t,before);after=W.storm(t,proposed);render();
}
function tick(end=false){
  const limit=Math.ceil(num('Hours')*60)+30;
  for(let k=0;k<(end?14:num('Speed'))&&after.balance().minutes<limit;k++){base.advance();after.advance()}
  render();
  if(after.balance().minutes>=limit){stop();say('Storm complete • compare existing and proposed water volumes.');return}
  const start=performance.now();
  const next=now=>{if(!end&&now-start<55){raf=requestAnimationFrame(next);return}tick(end)};
  raf=requestAnimationFrame(next);
}
function run(end=false){
  if(raf){stop();if(!end){render();return}}
  if(after.balance().minutes>=Math.ceil(num('Hours')*60)+30)resetStorm();
  if(![5,6,7,8,9,10,25].includes(num('View')))el('View').value='25';
  el('Run').textContent='Pause';el('Play').textContent='Pause';tick(end);
}
function light(){
  const sun=F.rays(project.origin.lat,num('Season')?[num('Season')]:undefined);
  const all=plants.concat(existing);
  for(const p of plants)p.sunH=F.light(t,p,all,num('Year'),sun,roofs);
  lightGrid=null;return sun;
}
function plantList(){
  el('Succession').textContent='Run the forecast after editing the layout or costs.';
  const prev=value('Plant');light();
  el('Plant').replaceChildren(...plants.map((p,i)=>new Option((locks.has(p.id)?'◆ ':'')+(i+1)+' · '+p.commonName,p.id)));
  if(plants.some(p=>p.id===prev))el('Plant').value=prev;
  el('Fit').textContent=plants.length+' plants · '+new Set(plants.map(p=>p.layer).filter(Boolean)).size+'/7 layers · '+plants.filter(p=>p.sunH<p.minSunH).length+' below light target · '+plants.filter(p=>blocked.has(at(p.xM,p.yM))).length+' in exclusions. Year '+num('Year')+'.';
  el('YearText').textContent=num('Year');details();render();
}
const plant=()=>plants.find(p=>p.id===value('Plant'));
function details(){
  const p=plant();
  el('Details').textContent=p?[p.scientificName||p.commonName,PermaPlants.layers[p.layer-1],fmt(p.sunH)+' h sun / '+(p.minSunH??'?')+' h target',fmt(F.crown(p,num('Year')).r*2)+' m crown',p.pollination,p.support,p.soilNote].filter(Boolean).join(' · '):'Choose a guild and optimize, or place a specimen manually.';
  el('Lock').textContent=locks.has(p?.id)?'Unlock':'Lock';
  for(const k of ['Lock','Move','Remove'])el(k).disabled=!p;
}
function optimize(){
  const guild=Object.keys(F.guilds)[num('Guild')],radius=num('Diameter')/2,anchors=[];
  const count=F.guilds[guild].length;
  if(value('Shape')==='Garden motif'){
    const m=polygons({...draft,x:0,y:0,size:radius*1.6}).flat();
    for(let i=0;i<count;i++){const [a,b]=m[Math.floor(m.length*i/count)];anchors.push([cx+a,cy+b])}
  }
  if(value('Shape')==='Rows')for(let i=0;i<count;i++)anchors.push([cx+(i%4-1.5)*radius*.46,cy+(Math.floor(i/4)-1.5)*radius*.46]);
  if(value('Shape')==='Hex rings')for(let i=0;i<count;i++){
    const a=i*Math.PI/3,r=i===0?0:i<=6?radius*.45:radius*.88;
    anchors.push([cx+r*Math.cos(a),cy+r*Math.sin(a)]);
  }
  if(locks.size+count>250)throw Error('Split larger studies into groups of up to 250 plants.');
  choices=F.optimize(t,catalog,{guild,group,cx,cy,radius,blocked,roofs,lat:project.origin.lat,moist,seed:num('Seed'),locks:plants.filter(p=>locks.has(p.id)),fidelity:num('Fidelity')/100,mask:within,anchors,existing});
  choose();say('Compared 50 layouts • '+plants.length+' total, including '+locks.size+' locked. Check crowding and light at maturity.');
}
function choose(){
  if(!choices.length){say('Optimize first to compare alternatives for this design.');return}
  plants=structuredClone(choices[el('Choice').selectedIndex].plants);
  el('Side').selectedIndex=0;plantList();
}
function results(){
  const a=base.balance(),b=after.balance(),s=current(),i=selected,p=localPoint(i);
  const op=FieldGeometry.sample(t,s,i),flux=FieldGeometry.boundary(t,s,j=>outline.length>=3?within(...localPoint(j)):x(j)>0&&x(j)<n-1&&y(j)>0&&y(j)<n-1);
  const sci=v=>v.toExponential(2);
  const math=op?'<h3>Vector probe · E / N</h3><p>'+op.form+'<br>∇z ('+fmt(op.ge,3)+', '+fmt(op.gn,3)+')<br>∇²z '+sci(op.lap)+' m⁻¹<br>H eigenvalues '+sci(op.low)+', '+sci(op.high)+' m⁻¹<br>∇·q '+sci(op.div)+' m/s<br>Curl q '+sci(op.curl)+' m/s<br>det J(q) '+sci(op.detJ)+' m²/s²</p>':'<p>Move one cell inward for central differences.</p>';
  const check='<h3>Flux balance</h3><p>'+fmt(flux.area)+' m² · '+(outline.length?'boundary':'interior grid')+'<br>Net outward '+sci(flux.outward)+' m³/s<br>Discrete divergence residual '+sci(flux.residual)+' m³/s</p>';
  const html='<h2>Water balance</h2><p>'+b.minutes+' min · cubic metres</p><table><tr><th>Volume</th><th>Before</th><th>After</th></tr>'+
    [['Rain','rain'],['Infiltrated','intake'],['Stored','storage'],['Runoff','out'],['Residual','error']].map(([label,k])=>'<tr><td>'+label+'</td><td>'+fmt(a[k],3)+'</td><td>'+fmt(b[k],3)+'</td></tr>').join('')+'</table>'+
    '<div class="lp-card"><b>'+fmt(Math.abs(a.out-b.out)*1000,0)+' L</b> '+(b.out>a.out?'more':'less')+' outflow so far<br>'+fmt((b.storage-a.storage)*1000,0)+' L change in storage</div>'+
    '<h3>Probe · '+coords(i)+' m</h3><p>Elevation '+fmt(t.z[i],2)+' m<br>Grade '+fmt(100*t.slope[i])+'% · '+fmt(aspect(i),0)+'°<br>Contributing area '+fmt(t.acc[i])+' m²<br>Surface water '+fmt(s.h[i]*1000,2)+' mm<br>Infiltrated '+fmt(s.soaked[i]*1000,2)+' mm<br>Moisture index '+fmt(moist[i])+'/5'+(pool?'<br>Full pool head '+fmt(pool.level-t.z[i])+' m':'')+(lightGrid?'<br>Sun '+fmt(lightGrid[i])+' h':'')+'</p>'+
    math+check+'<h3>Design</h3><p>'+esc(el('PoolInfo').textContent)+'</p><p>'+esc(el('Fit').textContent)+'</p><p class="lp-warning">'+esc(source)+' · screening model. Check terrain and soils on site.</p>';
  el('Results').innerHTML=html;el('Compact').innerHTML=html;
}
function aspect(i){return (Math.atan2(t.dx[i],-t.dy[i])/RAD+360)%360}
const pixel=i=>[(x(i)+.5)*15,(y(i)+.5)*15],screenPt=([a,b])=>[480+a*960/t.w,480+b*960/t.w];
function line(pts,color,width=3,dash=[],fillColor=null){
  if(!pts.length)return;
  g.save();g.beginPath();g.moveTo(...pts[0]);for(const p of pts.slice(1))g.lineTo(...p);
  g.lineJoin='round';g.lineCap='round';g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;
  if(fillColor){g.closePath();g.fillStyle=fillColor;g.fill()}g.stroke();g.restore();
}
function dot(pt,r,col,stroke='#ffffffaa',text=''){
  g.beginPath();g.arc(...pt,r,0,TAU);g.fillStyle=col;g.fill();g.lineWidth=2.5;g.strokeStyle=stroke;g.stroke();
  if(text){g.font='bold 17px system-ui';g.fillStyle='#fff';g.textAlign='center';g.fillText(text,pt[0],pt[1]+6)}
}
function zone(i){return Math.min(5,Math.floor(W.dist(home,i)/n*7*(1+t.slope[i])))}
function render(){
  if(!t||!base)return;
  const view=num('View'),s=current(),proposed=s===after,lo=Math.min(...t.z),hi=Math.max(...t.z);
  for(const item of dlg.querySelectorAll('.lp-key span:not(#lpLegend)'))item.hidden=view===25;
  const elapsed=s.balance().minutes;
  el('FlowNote').textContent=(source.startsWith('Sample')?'Sample valley · use Site for your terrain. ':source+' · ')+(elapsed?'Runoff at minute '+elapsed+'. Longer arrows indicate stronger flow. Blue shows water depth.':'Dry terrain · downhill arrows. Press Rain for modeled runoff.');
  if(view===25){
    flowMap(g,s,frame++,false);
    el('Legend').textContent=elapsed?'Arrows · runoff   /   Blue · depth (0–50+ mm)':'Arrows · downhill terrain';
    results();return;
  }
  if(view===13&&!lightGrid){
    const rays=light(),all=proposed?plants.concat(existing):existing;
    lightGrid=Float64Array.from(ids,i=>{const [xM,yM]=localPoint(i);return F.light(t,{xM,yM,heightM:.1},all,num('Year'),rays,roofs)});
  }
  const flux=i=>Math.hypot(s.vx[i],s.vy[i]),peak=arr=>Math.max(.00001,...arr);
  const op=view>=18?ids.map(i=>FieldGeometry.sample(t,s,i)):null;
  const fields=[null,null,i=>Math.log(1+t.acc[i]),i=>t.basin[i],i=>t.ridge[i],i=>s.h[i]*1000,i=>s.soaked[i]*1000,flux,i=>flux(i)*t.slope[i],i=>s.residence[i],i=>s.peak[i]*1000,i=>moist[i],i=>t.frost[i],i=>lightGrid[i],i=>t.slope[i]*100,aspect,i=>pool?Math.max(0,pool.level-t.z[i]):0,zone,i=>op[i]?.lap||0,i=>op[i]?.detH||0,i=>op[i]?.div||0,i=>op[i]?.curl||0,i=>op[i]?.detJ||0,i=>impervious.has(i)?0:soil?.[i]??num('Infil'),i=>-s.net[i]/t.step**2];
  const vals=fields[view]?ids.map(fields[view]):null,max=vals?peak(vals):hi,min=vals?Math.min(...vals):lo;
  const units=['m','m','ln(1 + m²)','ID','index','mm','mm','m²/s','index','min','mm','index','index','h','%','°','m','zone','m⁻¹','m⁻²','m/s','m/s','m²/s²','mm/h','m/s'];
  el('Legend').textContent=(view===19?'Blue bowl · amber dome · purple saddle':view>=18&&view!==23?'Blue − / amber + · ±'+Math.max(Math.abs(min),Math.abs(max)).toExponential(1)+' '+units[view]:fmt(min,2)+' – '+fmt(max,2)+' '+units[view])+' · '+(source.startsWith('Sample')?'Sample':'Site');
  g.clearRect(0,0,960,960);
  for(const i of ids){
    const a=x(i)*15,b=y(i)*15,h=(t.z[i]-lo)/(hi-lo||1),shade=clamp(12*(t.dx[i]+t.dy[i]),-17,15);
    let color='hsl('+(153-116*h)+' 26% '+(40+41*h+shade)+'%)';
    if(vals){
      let f=(vals[i]-min)/(max-min||1);
      if(view===19)color=!op[i]?'#adb9b3':op[i].low>1e-8?'#397ca4':op[i].high< -1e-8?'#d19f4a':op[i].detH< -1e-16?'#886aa1':'#d0d3c1';
      else if(view>=18&&view!==23)color=!op[i]?'#adb9b3':'hsl('+(vals[i]<0?202:32)+' 60% '+(94-58*Math.pow(Math.abs(vals[i])/Math.max(1e-12,Math.abs(min),Math.abs(max)),.4))+'%)';
      else if(view===3||view===15)color='hsl('+(view===3?(vals[i]*137)%360:vals[i])+' 40% 62%)';
      else if(view===4)color='hsl('+(vals[i]<0?202:32)+' 58% '+(88-Math.min(53,Math.abs(vals[i])*430))+'%)';
      else if(view===13)color='hsl('+(193-149*f)+' 71% '+(24+51*f)+'%)';
      else color='hsl('+(170+43*f)+' 53% '+(93-64*Math.sqrt(f))+'%)';
    }
    g.fillStyle=color;g.fillRect(a,b,15,15);
    if(view<2&&(x(i)&&Math.floor(t.z[i])!==Math.floor(t.z[i-1])||y(i)&&Math.floor(t.z[i])!==Math.floor(t.z[i-n]))){
      g.fillStyle='#193d3026';g.fillRect(a,b,15,2);
    }
    if(impervious.has(i)){g.fillStyle='#403954';g.fillRect(a,b,15,15)}
  }
  if(proposed&&pool&&view<5){
    g.fillStyle='#3e9ac5ac';for(const i of pool.wet)g.fillRect(x(i)*15,y(i)*15,15,15);
    line(pool.wall.map(pixel),'#f3e2bf',12);line(pool.wall.map(pixel),'#955426',7);
    if(pool.spill>=0)dot(pixel(pool.spill),8,'#ec882d');
  }
  if(proposed&&pattern&&view<5){
    for(const row of pattern.rows)line(row.points.map(screenPt),row.reversal?'#a34327':'#286054',3,[8,6]);
    line(pattern.points.map(screenPt),pattern.conflict?'#d45828':'#9ff9b0',6);
    if(pattern.key)dot(pixel(pattern.key.i),10,'#113e32');
  }
  if([0,1,2,5,7].includes(view)){
    for(const i of ids){
      const dynamic=view===5||view===7;
      if(x(i)%3||y(i)%3||(!dynamic&&t.to[i]<0))continue;
      const vx=dynamic?s.vx[i]:t.dx[i],vy=dynamic?s.vy[i]:t.dy[i];
      if(Math.hypot(vx,vy)<1e-10)continue;
      const [u,v]=pixel(i),a=Math.atan2(vy,vx),len=12+Math.min(19,Math.log(t.acc[i]+1)*2.8);
      const end=[u+len*Math.cos(a),v+len*Math.sin(a)];
      const arrow=th=>[end[0]-7*Math.cos(a+th),end[1]-7*Math.sin(a+th)];
      line([[u,v],end,arrow(-.5),end,arrow(.5)],dynamic?'#053d67c9':'#153c3eb3',view===0?1.6:2.6);
      if(raf||dynamic)dot([u+Math.cos(a)*len*((frame+i)%17)/17,v+Math.sin(a)*len*((frame+i)%17)/17],3,'white','#ffffff99');
    }
  }
  if(view===19){
    for(const i of ids)if(op[i]&&x(i)%4===0&&y(i)%4===0){
      const [a,b]=pixel(i),d=op[i].angle;
      line([[a-14*Math.cos(d),b+14*Math.sin(d)],[a+14*Math.cos(d),b-14*Math.sin(d)]],'#fff9',2);
    }
  }
  if(raf&&[5,7].includes(view)){
    for(let j=0;j<16;j++)particles.push([Math.random()*n,Math.random()*n,0]);
    particles=particles.filter(p=>{
      const i=Math.floor(p[1])*n+Math.floor(p[0]);
      if(!s.h[i]||p[2]++>75)return false;
      const speed=Math.hypot(s.vx[i],s.vy[i]);if(speed<1e-12)return false;
      const factor=Math.min(.7/speed,15/(s.h[i]*t.step));
      const a=p[0],b=p[1];p[0]+=s.vx[i]*factor;p[1]+=s.vy[i]*factor;
      line([[a*15,b*15],[p[0]*15,p[1]*15]],'#fffc',3);
      return p[0]>0&&p[1]>0&&p[0]<n&&p[1]<n;
    });
  }
  if(stream.length)line(stream.map(pixel),'#fff5af',5);
  if(outline.length)line(outline.map(screenPt),'#fffefa',4,[12,6],'#ffffff08');
  if(proposed)for(const f of features){
    const pts=f.points.map(screenPt),[name,category,,kind]=types[f.kind];
    if(kind==='point')dot(pts[0],11,palette[category],'white',name[0]);else line(pts,palette[category],7,[],kind==='area'?palette[category]+'60':null);
  }
  if(draftLine.length){line(draftLine.map(screenPt),'#ffdc6a',4);for(const p of draftLine)dot(screenPt(p),6,'#183d33')}
  if(tab==='plants')dot(screenPt([cx,cy]),num('Diameter')*480/t.w,'#ffffff08','#fff');
  if(proposed){
    const ordered=plants.slice().sort((a,b)=>b.diameterM-a.diameterM);
    for(const p of ordered){
      const r=F.crown(p,num('Year')).r*960/t.w,pt=screenPt([p.xM,p.yM]);
      dot(pt,Math.max(5,r),'#24663a66',p.sunH<p.minSunH?'#ffae6f':'#c2efc6');
    }
    for(const p of plants)dot(screenPt([p.xM,p.yM]),p===plant()?17:12,locks.has(p.id)?'#683f80':'#143d32',p===plant()?'#ffda88':'white',String(p.plantId));
  }
  const [u,v]=pixel(selected);line([[u-12,v],[u+12,v]],'#fff',3);line([[u,v-12],[u,v+12]],'#fff',3);
  g.fillStyle='#0b322ed9';g.fillRect(16,16,242,48);g.fillRect(16,891,230,52);
  g.fillStyle='white';g.font='600 20px system-ui';g.textAlign='left';
  g.fillText('↑ N    '+views[view],28,47);g.fillText(fmt(t.w/5)+' m',28,918);
  line([[28,930],[220,930]],'white',4);
  g.fillStyle='#10342cce';g.fillRect(646,893,296,50);g.fillStyle='white';
  g.fillText((source.startsWith('Sample')?'SAMPLE  ·  ':'')+value('Side')+'  ·  '+s.balance().minutes+' min',659,925);
  frame++;results();
}
function setAction(a,msg){action=a;draftLine=[];say(msg);render()}
function finish(){
  if(!['outline','feature'].includes(action))return;
  const f=num('Feature'),area=action==='outline'||types[f][3]==='area';
  if(draftLine.length<(area?3:2))throw Error('Add more points on the map.');
  if(action==='outline'){
    if(!ids.some(i=>inside(...localPoint(i),draftLine)))throw Error('The boundary contains no cell centers. Draw a wider polygon.');
    outline=draftLine;
  }
  else if(action==='feature')features.push({kind:f,points:draftLine});
  draftLine=[];action='';rebuild();say('Updated design. Storm comparison reset.');
}
on('Canvas',ev=>{
  const r=canvas.getBoundingClientRect(),a=((ev.clientX-r.left)/r.width-.5)*t.w,b=((ev.clientY-r.top)/r.height-.5)*t.w;
  selected=at(a,b);
  if(action==='trace'){
    const points=FieldGeometry.contour(t,selected,contourSegments);action='';
    if(points.length<2)throw Error('No connected level trace. Try another point.');
    if(polyPath(points).some(i=>blocked.has(i)))throw Error('Contour touches an exclusion or pool. Try a different point or choose Existing under Water.');
    features.push({kind:1,points});rebuild();say('Level swale scenario at '+fmt(t.z[selected],2)+' m. Verify the line in the field.');return;
  }
  if(action==='stream'){
    action='';stream=[selected];while(t.to[stream.at(-1)]>=0)stream.push(t.to[stream.at(-1)]);
    render();say('Downhill path • '+stream.length+' terrain cells to a sink or grid edge.');return;
  }
  if(action==='outline'||action==='feature'){
    draftLine.push([a,b]);
    if(action==='feature'){
      const k=num('Feature'),kind=types[k][3];
      if(kind==='point'){features.push({kind:k,points:draftLine});draftLine=[];action='';rebuild()}
      else if(kind==='route'&&draftLine.length===2){
        const route=F.path(t,at(...draftLine[0]),selected,blocked,num('PathGrade')/100);draftLine=[];action='';
        if(!route.length)throw Error('No route within the selected grade and exclusions.');
        features.push({kind:k,points:route.map(localPoint)});rebuild();
        el('Route').textContent='Trail length '+fmt(route.slice(1).reduce((s,i,j)=>s+W.dist(i,route[j])*t.step,0))+' m';
      }
    }
    render();return;
  }
  if(action==='center'){cx=a;cy=b;action='';choices=[]}
  else if(action==='home'){home=selected;el('View').value='17';action=''}
  else if(['move','add'].includes(action)){
    if(blocked.has(selected)||!within(a,b))throw Error('Excluded location. Choose another spot.');
    const p=action==='move'?plant():{...catalog[value('Species')],id:crypto.randomUUID(),guild:'Manual',quantity:1};
    if(!p)throw Error('Select a plant first.');
    if(action==='add'){if(plants.length>=250)throw Error('Study limit reached.');plants.push(p)}
    p.xM=a;p.yM=b;locks.add(p.id);action='';choices=[];plantList();el('Plant').value=p.id;details();
  }else if(tab==='plants'&&plants.length){
    const closest=plants.slice().sort((p,q)=>Math.hypot(p.xM-a,p.yM-b)-Math.hypot(q.xM-a,q.yM-b))[0];
    el('Plant').value=closest.id;details();
  }
  say('Probe '+coords(selected)+' m • ground '+fmt(t.z[selected],2)+' m • water '+fmt(current().h[selected]*1000,2)+' mm • '+fmt(t.acc[selected])+' m² contributing');render();
});
on('Close',()=>dlg.close());
dlg.onclose=()=>{stop();lockToken++;cancelMovie()};
$('adaptiveOpen').onclick=()=>{
  dlg.showModal();panel('site');el('LotWidth').hidden=!project.parcel;
  if(!t||originKey!==JSON.stringify(project.origin))loadSite(W.example(),96,'Sample valley');
  else rebuild();
};
$('waterOpen').onclick=()=>{
  const fresh=!t||originKey!==JSON.stringify(project.origin);
  if(fresh)el('Side').selectedIndex=1;
  $('adaptiveOpen').click();showFlow();
};
on('LotWidth',()=>{
  if(!project.parcel)return;
  const extent=lotPlane(project.parcel,project.origin).flat(2).reduce((m,[a,b])=>Math.max(m,Math.abs(a),Math.abs(b)),0);
  const width=Math.max(10,Math.ceil(extent*2.4));
  el('Width').value=Math.min(1000,width);
  say(width>1000?'Parcel and buffer exceed the 1 km limit. Review coverage before loading terrain.':'Width set to '+width+' m. Load USGS site terrain to apply.');
});
on('Sample',()=>loadSite(W.example(),96,'Sample valley'));
on('Load',async()=>{
  if(!project.origin.confirmed)throw Error('Confirm the property origin in Garden → Site first. No data changed.');
  const token=++lockToken,w=num('Width'),{lat,lon}=project.origin;
  const mx=lon*20037508.342789244/180,my=6378137*Math.log(Math.tan(Math.PI/4+lat*RAD/2)),r=w/2/Math.cos(lat*RAD);
  const params=new URLSearchParams({bbox:[mx-r,my-r,mx+r,my+r].join(','),bboxSR:'3857',imageSR:'3857',size:n+','+n,format:'bsq',f:'image',renderingRule:'{"rasterFunction":"None"}',pixelType:'F32',interpolation:'RSP_BilinearInterpolation'});
  say('Requesting elevation grid…');
  const result=await fetch(demService+'?'+params,{referrerPolicy:'no-referrer',signal:AbortSignal.timeout(22000)});
  if(!result.ok)throw Error('Elevation unavailable. Import local heights or retry.');
  const z=Array.from(decodeHeights(await result.arrayBuffer(),N),v=>v*.3048);
  if(token===lockToken)loadSite(z,w,'USGS 3DEP');
});
function file(k,handle){
  on(k,()=>el(k+'File').click());
  on(k+'File',async ev=>{
    const f=ev.target.files[0];ev.target.value='';if(!f)return;
    if(f.size>16e6)throw Error('File exceeds 16 MB.');
    await handle(await f.text());
  },'onchange');
}
file('Soil',text=>{
  const rows=text.trim().split(/\r?\n/).map(l=>l.split(','));
  if(rows.length!==n||rows.some(r=>r.length!==n||r.some(v=>!v.trim()||!Number.isFinite(+v)||+v<0||+v>1000)))throw Error('Use 64 rows of 64 rates in mm/h (0–1000).');
  soil=rows.flat().map(Number);el('SoilText').textContent='Local intake grid overrides uniform capacity.';el('View').value='23';rebuild();
});
on('Uniform',()=>{soil=null;el('SoilText').textContent='Uniform intake.';rebuild()});
on('Trace',()=>setAction('trace','Tap terrain to follow a connected contour.'));
on('Stream',()=>setAction('stream','Tap the start of a downhill path.'));
file('Csv',text=>{
  const rows=text.trim().split(/\r?\n/).map(l=>l.split(','));
  if(rows.length!==n||rows.some(r=>r.length!==n||r.some(v=>!v.trim())))throw Error('Expected 64 rows of 64 numeric heights.');
  loadSite(rows.flat().map(Number),num('Width'),'Imported terrain');
});
on('Outline',()=>setAction('outline','Tap polygon corners, then Finish.'));
on('Finish',finish);on('Done',finish);on('Clear',()=>{outline=[];action='';draftLine=[];rebuild()});
on('Both',()=>{el('Key').replaceChildren();el('Mode').value='both';el('View').value='0';el('Side').selectedIndex=0;panel('water');rebuild();say(ponds.length+' reservoir candidates • '+t.keys.length+' slope breaks. Review grades before placement.')});
for(const k of ['Roof','Depth','Mode','Spacing','Grade','Pond','Key','Sat','Swale'])on(k,rebuild,'onchange');
for(const k of ['Rain','Hours','Infil','Rough'])on(k,resetStorm,'onchange');
on('Weather',()=>{
  const preset=[[35,2,8,25],[75,1,6,60],[4,10,3,80],[12,3,0,100]][el('Weather').selectedIndex];
  ['Rain','Hours','Infil','Sat'].forEach((k,i)=>el(k).value=preset[i]);rebuild();
},'onchange');
for(const k of ['Run','Play'])on(k,()=>run());
on('End',()=>run(true));on('Reset',resetStorm);
for(const k of ['View','Side','Diameter','Density'])on(k,()=>{lightGrid=null;render()},'onchange');
on('Year',plantList,'oninput');on('Season',plantList,'onchange');
on('Optimize',optimize);on('Choice',choose,'onchange');
on('Plant',()=>{details();render()},'onchange');
on('Next',()=>{
  if(!plants.length)throw Error('Place a guild first.');
  locks=new Set(plants.map(p=>p.id));group++;choices=[];plantList();
  setAction('center','Existing plants locked. Tap a new center, choose a guild and optimize.');
});
on('Guild',()=>{choices=[]},'onchange');
on('SetCenter',()=>setAction('center','Tap the center of the planting circle.'));
on('Lock',()=>{const p=plant();if(!p)return;locks.has(p.id)?locks.delete(p.id):locks.add(p.id);choices=[];plantList()});
on('Move',()=>setAction('move','Tap a new position. Moved plants will be locked.'));
on('Add',()=>setAction('add','Tap to plant the selected species.'));
on('Remove',()=>{locks.delete(value('Plant'));plants=plants.filter(p=>p.id!==value('Plant'));choices=[];plantList()});
on('Feature',()=>{action='';draftLine=[];render()},'onchange');
on('Draw',()=>setAction('feature','Tap to place a feature. Finish drawn lines and polygons.'));
on('Pop',()=>{if(draftLine.length)draftLine.pop();else features.pop();rebuild()});
on('Zones',()=>setAction('home','Tap a home or hub to map access zones.'));
on('Break',()=>{
  const a=num('Wind')*RAD,pts=[];
  for(let j=-12;j<=12;j++){
    const p=[(.38*Math.sin(a)+j*.024*Math.cos(a))*t.w,(-.38*Math.cos(a)+j*.024*Math.sin(a))*t.w];
    if(blocked.has(at(...p)))throw Error('Candidate intersects a reserved area. Draw a shorter hedge manually.');
    pts.push(p);
  }
  features.push({kind:8,points:pts});rebuild();say('Windward hedge added. Check summer shadows and winter winds.');
});
on('House',()=>{
  const rays=F.rays(project.origin.lat,[355]);
  let best=-1,score=-Infinity;
  for(const i of ids){
    if(blocked.has(i)||t.slope[i]>.18||W.adj[i].length<8||W.adj[i].some(j=>blocked.has(j)))continue;
    const [xM,yM]=localPoint(i),v=F.light(t,{xM,yM},plants.concat(existing),20,rays,roofs)-8*t.slope[i]-moist[i]*.1;
    if(v>score){best=i;score=v}
  }
  if(best<0)throw Error('No candidate with the required slope and clearance.');
  features.push({kind:15,points:[localPoint(best)]});rebuild();say('Winter sun candidate at '+coords(best)+' m. Verify clearances.');
});
function forecast(){
  const sun=F.rays(project.origin.lat),all=plants.concat(existing),first=new Map(),counts=[];
  const months=new Set(),totals=new Map();let unpriced=0;
  for(const p of plants){
    if(p.bloomMonth)months.add(p.bloomMonth);
    if(p.unitCost==null)unpriced+=p.quantity||1;
    else totals.set(p.currency||'unspecified',(totals.get(p.currency||'unspecified')||0)+p.unitCost*(p.quantity||1));
  }
  for(const year of [1,5,10,25,50]){
    let count=0;
    for(const p of plants)if((p.plantYear||0)<=year&&p.minSunH&&F.light(t,p,all,year,sun,roofs)<p.minSunH){
      count++;if(!first.has(p.id))first.set(p.id,year);
    }
    counts.push(year+'y → '+count);
  }
  const mulch=Math.PI*(num('Diameter')/2)**2*num('Mulch')/100;
  const review=plants.filter(p=>first.has(p.id)).map(p=>p.commonName+' ('+first.get(p.id)+'y)').join(', ');
  const costs=[...totals].map(([k,v])=>k+' '+fmt(v,2)).join(', ');
  el('Succession').textContent='Below seasonal light target, '+counts.join(' · ')+'. '+(review?'Review thinning, relocation or succession for '+review+'. ':'')+
    'Bloom months '+([...months].sort((a,b)=>a-b).join(', ')||'unknown')+'. Full-circle mulch '+fmt(mulch,2)+' m³. '+(costs?'Priced totals '+costs+'. ':'')+unpriced+' unpriced units at the planning allowance of $'+num('Cost')+' each = $'+fmt(unpriced*num('Cost'),2)+'.';
}
on('Forecast',forecast);
on('Plan',()=>{
  el('Key').replaceChildren();el('Mode').value='both';el('Side').selectedIndex=0;el('View').value='0';rebuild();
  const radius=num('Diameter')/2;
  let best=-Infinity,center=-1;
  for(const i of ids){
    const [a,b]=localPoint(i);
    if(blocked.has(i)||Math.max(Math.abs(a),Math.abs(b))+radius>t.w/2)continue;
    let score=0;
    for(let k=0;k<28;k++){
      const r=radius*Math.sqrt((k+.5)/28);
      const j=at(a+r*Math.cos(k*2.4),b+r*Math.sin(k*2.4));
      score+=blocked.has(j)?-3:1-t.slope[j]-Math.abs(2.4-moist[j])*.13;
    }
    if(score>best){best=score;center=i}
  }
  if(center<0)throw Error('No room for this circle. Reduce the guild diameter.');
  [cx,cy]=localPoint(center);
  const entry=ids.filter(i=>!blocked.has(i)).sort((a,b)=>W.dist(a,home)-W.dist(b,home))[0];
  const route=F.path(t,entry,center,blocked,num('PathGrade')/100);
  if(route.length>1){features.push({kind:0,points:route.map(localPoint)});el('Key').replaceChildren();rebuild()}
  panel('plants');optimize();
  say(plants.length+' plants • '+(pool?'candidate pool':'no closed pool')+' • '+(route.length>1?'access route added':'no feasible route from hub')+'. Review in Access and Water.');
});
