import {readFileSync as read} from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';
const [W,F]=vm.runInThisContext(['water','forest'].map(f=>read('premium/'+f+'.js','utf8')).join('\n')+';[Watershed,Forest]');
const t=W.analyze(W.example(),96),slope=W.analyze(W.ids.map(i=>200-W.y(i)/10),64);
assert.equal(slope.dy[1024+5].toFixed(2),'0.10');
assert.equal(slope.to[1024+5],1024+5+64);
assert.equal(W.ponds(slope,1).length,0);
assert.equal(slope.keys.length,0);
assert.throws(()=>W.analyze(Array(4096).fill(NaN),96));
const pond=W.ponds(t,1)[0];assert.ok(pond.volume>0);
assert.ok(pond.wet.every(i=>t.z[i]<pond.level&&!pond.wall.includes(i)));
assert.ok(t.keys.length&&W.pattern(t,4,.32).guide.length>5);
for(const opts of [{},{pond},{infil:999,rate:2,saturation:0},{rate:0},{rate:60,saturation:1,swale:[821,822]}]){
  const storm=W.storm(t,opts);
  for(let i=0;i<150;i++)storm.advance();
  const b=storm.balance();
  assert.ok(Math.abs(b.error)<1e-7&&Math.min(...storm.h)>=0);
  if(opts.rate===0)assert.equal(b.out+b.storage,0);
  if(opts.infil===999)assert.ok(b.storage===0&&b.out===0);
  if(opts.saturation===1)assert.equal(b.intake,0);
}
const flat=W.analyze(W.ids.map(()=>0),64);
const p={xM:0,yM:0,heightM:.15},q={xM:0,yM:3,heightM:12,diameterM:8};
const sun=F.rays(43,[115]);
assert.ok(F.light(flat,p,[p,q],20,sun)<F.light(flat,p,[p],20,sun));
assert.ok(F.path(flat,300,500,new Set([350]),.15).length);
console.log('PASS slope, no false pond, wet extent, Keyline, five conservation cases, shade and path');
const lib=read('index.html','utf8'),segment=lib.slice(lib.indexOf('function contourSegments('),lib.indexOf('// Join index segments'));
const [G,trace]=vm.runInNewContext(read('premium/fields.js','utf8')+';'+segment+';[FieldGeometry,contourSegments]',{Watershed:W});
const ctr=32*64+32;
for(const [a,b,c,label] of [[1,0,1,'Bowl-like'],[-1,0,-1,'Dome-like'],[1,.3,-1,'Saddle-like']]){
  const z=W.ids.map(i=>{const e=W.x(i)-32,m=32-W.y(i);return a*e*e/2+b*e*m+c*m*m/2});
  const f=G.sample(W.analyze(z,64),{vx:W.ids.map(i=>W.y(i)-32),vy:W.ids.map(i=>32-W.x(i))},ctr);
  assert.ok(Math.abs(f.b-b)<1e-12);
  assert.equal(f.form,label);assert.equal(f.lap,a+c);assert.equal(f.div,0);assert.equal(f.curl,2);assert.equal(f.detJ,1);
}
const flow=W.storm(t,{pond});
for(let j=0;j<20;j++)flow.advance();
const balance=G.boundary(t,flow,i=>W.dist(i,ctr)<10);
assert.ok(Math.abs(balance.residual)<1e-10);
assert.ok(G.contour(slope,ctr,trace).length===64);
console.log('PASS Hessian signs, mixed partials, rotating field, divergence theorem and contour');

const plan=W.pattern(t,3.75,.32);
assert.ok(plan.points.every(pt=>Math.abs(W.elevation(t,pt)-t.z[plan.key.i])<1e-8));
assert.equal(W.pattern(flat,3,.32).points.length,0);
const soil=W.storm(t,{intakeGrid:W.ids.map(i=>W.x(i)<32?0:100),saturation:0});
soil.advance();
assert.equal(soil.soaked[65],0);
assert.ok(soil.soaked[100]>0);
console.log('PASS interpolated level guide, flat terrain and spatial soil grid');
