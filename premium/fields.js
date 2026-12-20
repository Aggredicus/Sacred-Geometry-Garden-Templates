// Cartesian output uses east and NORTH. Raster rows increase south.
// All derivatives are in physical metres. Do not infer terrain from the flux Jacobian.
const FieldGeometry=(()=>{
  const {n,N,x,y,ids}=Watershed;
  const interior=i=>x(i)>0&&x(i)<n-1&&y(i)>0&&y(i)<n-1;
  function sample(t,s,i){
    if(!interior(i))return null;
    const {z,step:d}=t,{vx:u,vy:v}=s;
    const a=(z[i-1]+z[i+1]-2*z[i])/(d*d),c=(z[i-n]+z[i+n]-2*z[i])/(d*d);
    const b=(z[i+1-n]-z[i-1-n]-z[i+1+n]+z[i-1+n])/(4*d*d);
    const mid=(a+c)/2,delta=Math.hypot((a-c)/2,b),low=mid-delta,high=mid+delta;
    const ee=(u[i+1]-u[i-1])/(2*d),en=(u[i-n]-u[i+n])/(2*d);
    const ne=(v[i-1]-v[i+1])/(2*d),nn=(v[i+n]-v[i-n])/(2*d);
    const ge=-t.dx[i],gn=t.dy[i];
    return {ge,gn,te:-gn,tn:ge,a,b,c,low,high,lap:a+c,detH:a*c-b*b,
      angle:.5*Math.atan2(2*b,a-c),ee,en,ne,nn,detJ:ee*nn-en*ne,div:ee+nn,curl:ne-en,
      form:low>1e-8?'Bowl-like':high< -1e-8?'Dome-like':low< -1e-8&&high>1e-8?'Saddle-like':'Weak or one-axis curvature'};
  }
  // Use the same face transfers as the simulation for a discrete divergence theorem.
  function boundary(t,s,mask){
    let inside=0,outward=0,area=0;
    for(const i of ids){
      if(!mask(i))continue;
      area+=t.step**2;inside+=s.net[i];
      for(let k=0;k<Watershed.faces[i].length;k++){
        const j=Watershed.faces[i][k];
        if(!mask(j))outward+=s.faces[i*4+k]-s.faces[j*4+Watershed.faces[j].indexOf(i)];
      }
    }
    return {area,inside,outward,residual:inside-outward};
  }
  // March one level, use the asymptotic saddle decider, keep the connected trace at the tap.
  function contour(t,seed,segment){
    const level=t.z[seed],edges=[],nodes=new Map();
    const key=p=>p.map(a=>a.toFixed(7)).join(',');
    function add(p,j){
      const k=key(p);if(!nodes.has(k))nodes.set(k,[]);
      nodes.get(k).push(j);
    }
    let first=-1,min=1.01;
    for(let row=0;row<n-1;row++)for(let col=0;col<n-1;col++){
      const i=row*n+col,z=t.z;
      segment(z[i],z[i+1],z[i+n+1],z[i+n],level,(a,b,c,d)=>{
        const p=[col+a,row+b],q=[col+c,row+d];
        if(key(p)===key(q))return;
        const j=edges.length;edges.push([p,q]);add(p,j);add(q,j);
        const dist=Math.min(...[p,q].map(([u,v])=>Math.hypot(u-x(seed),v-y(seed))));
        if(dist<min){first=j;min=dist}
      });
    }
    if(first<0||min>1e-5)return [];
    const used=new Set([first]),points=edges[first].slice();
    function extend(){
      while(used.size<=edges.length){
        const k=key(points.at(-1)),next=nodes.get(k).find(j=>!used.has(j));
        if(next==null)break;
        used.add(next);points.push(edges[next].find(p=>key(p)!==k));
      }
    }
    extend();points.reverse();extend();
    return points.map(p=>p.map(v=>(v+.5-n/2)*t.step));
  }
  return {sample,contour,boundary};
})();
