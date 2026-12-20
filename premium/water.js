// Metric cell-centred terrain. x east, y south. All edge cells are open outlets.
const Watershed=(()=>{
  const n=64,N=n*n,arr=()=>new Float64Array(N),ids=Array.from({length:N},(_,i)=>i);
  const x=i=>i%n,y=i=>Math.floor(i/n),edge=i=>!x(i)||!y(i)||x(i)===n-1||y(i)===n-1;
  const dirs=[-n,1,n,-1,-n-1,-n+1,n-1,n+1];
  const adj=ids.map(i=>dirs.map(d=>d+i).filter(j=>j>=0&&j<N&&Math.abs(x(i)-x(j))<=1));
  const faces=adj.map((a,i)=>a.filter(j=>Math.abs(j-i)===1||Math.abs(j-i)===n));
  const sum=a=>a.reduce((s,v)=>s+v,0),dist=(i,j)=>Math.hypot(x(i)-x(j),y(i)-y(j));
  function example(){
    return ids.map(i=>{
      const a=x(i)-31-3*Math.sin(y(i)/10),b=y(i);
      return 219-0.26*Math.min(b,23)-.057*Math.max(0,b-23)
        +a*a*(.005+.037*Math.exp(-(((b-44)/4)**2)))+.055*Math.sin(a*.6+b*.22);
    });
  }
  function analyze(z,w){
    if(z.length!==N||!z.every(v=>Number.isFinite(v)&&Math.abs(v)<10000)||!(w>=10&&w<=1000))throw Error('Expected 64 × 64 valid terrain heights in metres and a 10–1000 m width.');
    const step=w/n,dx=arr(),dy=arr(),acc=arr().fill(step*step),to=arr().fill(-1),ridge=arr(),frost=arr(),slope=arr();
    // Unfilled depressions are retained. Accumulation stops at local sinks.
    for(const i of ids){
      const a=x(i),b=y(i),u=a?i-1:i,v=a<n-1?i+1:i,r=b?i-n:i,s=b<n-1?i+n:i;
      dx[i]=(z[u]-z[v])/((v-u)*step);dy[i]=(z[r]-z[s])/((s-r)/n*step);
      slope[i]=Math.hypot(dx[i],dy[i]);
      ridge[i]=(4*z[i]-z[u]-z[v]-z[r]-z[s])/step;
      if(edge(i))continue;
      let max=1e-8;
      for(const j of adj[i]){
        const d=(z[i]-z[j])/dist(i,j);
        if(d>max){max=d;to[i]=j}
      }
      frost[i]=Math.max(0,-ridge[i])/(.03+slope[i])+(to[i]<0?1:0);
    }
    const order=ids.slice().sort((a,b)=>z[b]-z[a]),up=arr().fill(-1),basin=arr();
    for(const i of order){
      const j=to[i];if(j<0)continue;
      acc[j]+=acc[i];if(up[j]<0||acc[up[j]]<acc[i])up[j]=i;
    }
    for(const i of order.reverse())basin[i]=to[i]<0?i:basin[to[i]];
    const valleys=order.filter(i=>!edge(i)&&acc[i]>step*step*14&&to[i]>=0);
    const keys=[];
    for(const i of valleys){
      let a=i,b=i;
      for(let k=0;k<5;k++){if(a>=0)a=up[a];if(b>=0)b=to[b]}
      if(a<0||b<0)continue;
      const rise=(z[a]-z[i])/(step*dist(i,a)),fall=(z[i]-z[b])/(step*dist(i,b));
      // Favor valley floors over breaks on isolated planar shoulders.
      const reach=3,across=Math.abs(to[i]-i)>=n-1?1:n;
      const l=i-reach*across,r=i+reach*across;
      if(l<0||r>=N||dist(l,i)>reach||dist(i,r)>reach)continue;
      const relief=Math.min(z[l],z[r])-z[i];
      if(relief>.001*step&&rise<.45&&slope[i]<.32&&rise>fall*1.45&&rise-fall>.025)
        keys.push({i,score:(rise-fall)*Math.sqrt(acc[i]/step**2)*(1+relief/step),rise,fall});
    }
    keys.sort((a,b)=>b.score-a.score);
    return {z,step,w,dx,dy,acc,to,up,ridge,slope,frost,basin,valleys,keys:keys.filter((p,j)=>!keys.slice(0,j).some(q=>dist(p.i,q.i)<10)).slice(0,5)};
  }
  // Metric bilinear interpolation. Grid ordinates are cell centers.
  function elevation(t,[east,south]){
    const u=east/t.step+n/2-.5,v=south/t.step+n/2-.5;
    if(u<0||v<0||u>n-1||v>n-1)return NaN;
    const a=Math.min(n-2,Math.floor(u)),b=Math.min(n-2,Math.floor(v)),i=a+b*n;
    const f=u-a,g=v-b,z=t.z;
    return (1-g)*((1-f)*z[i]+f*z[i+1])+g*((1-f)*z[i+n]+f*z[i+n+1]);
  }
  function pattern(t,spacing,maxSlope,number=0){
    const {z,to,step,slope}=t,key=t.keys[number];
    const i=key?.i??t.valleys.filter(j=>slope[j]<=maxSlope).at(-1)??2080;
    const d=to[i]>=0?to[i]-i:n,across=Math.abs(d)>=n-1?1:n,along=across===1?n:1;
    const point=j=>[(x(j)+.5-n/2)*step,(y(j)+.5-n/2)*step];
    const nearest=([a,b])=>Math.floor(a/step+n/2)+n*Math.floor(b/step+n/2);
    const guide=[i],points=[point(i)],rows=[];
    if(slope[i]>maxSlope||slope[i]<1e-7)return {key,guide:[],points:[],rows};
    for(const sign of [-1,1]){
      let cur=i;
      for(let k=1;k<23;k++){
        let best=-1,err=Infinity,hit;
        for(let l=-4;l<=3;l++){
          const j=cur+sign*across+l*along,q=j+along;
          if(j<0||q>=N||edge(j)||edge(q)||dist(cur,j)>4.2||dist(cur,q)>4.2)continue;
          if((z[j]-z[i])*(z[q]-z[i])>0||z[j]===z[q])continue;
          const f=(z[i]-z[j])/(z[q]-z[j]),error=Math.abs(l+f);
          if(error>=err||error>3)continue;
          best=f<.5?j:q;err=error;
          const p=point(j);p[along===1?0:1]+=f*step;hit=p;
        }
        if(best<0||slope[best]>maxSlope)break;
        if(sign>0){guide.push(best);points.push(hit)}else{guide.unshift(best);points.unshift(hit)}
        cur=best;
      }
    }
    for(let a=-5;a<=5;a++){
      if(!a||points.length<3)continue;
      const offset=points.map(p=>p.map((v,k)=>k===(along===1?0:1)?v+a*spacing:v));
      const path=offset.map(nearest),levels=offset.map(p=>elevation(t,p));
      if(levels.some(v=>!Number.isFinite(v))||path.some(j=>edge(j)||slope[j]>maxSlope))continue;
      const c=guide.indexOf(i);
      const grades=levels.slice(1).map((v,k)=>(v-levels[k])*(k<c?-1:1)/Math.hypot(offset[k+1][0]-offset[k][0],offset[k+1][1]-offset[k][1]));
      const reverseGrade=Math.max(0,...grades);
      rows.push({path,points:offset,reversal:reverseGrade>.005,reverseGrade});
    }
    return {key,guide,points,rows};
  }
  // Close a cross-section up to a hypothetical pool elevation. Reject edge leaks.
  function pool(t,i,depth){
    const {step,z,to,up}=t;
    if(up[i]<0||to[i]<0)return;
    const level=z[i]+depth,axis=Math.abs(to[i]-i)>=n-1?1:n;
    const wall=[i];
    for(const sign of [-1,1]){
      let j=i;
      while(z[j]<level){
        if(edge(j)||wall.length>36)return;
        j+=axis*sign;
        if(sign>0)wall.push(j);else wall.unshift(j);
      }
    }
    const blocked=new Set(wall),start=up[i];
    if(blocked.has(start)||z[start]>=level)return;
    const wet=[start],seen=new Set(wet);
    let spill=-1,volume=0;
    for(const j of wet){
      if(edge(j)||j===to[i])return;
      volume+=(level-z[j])*step**2;
      for(const k of adj[j]){
        if(blocked.has(k)||seen.has(k))continue;
        if(z[k]>=level){if(spill<0||z[k]<z[spill])spill=k;continue}
        wet.push(k);seen.add(k);
      }
    }
    if(wet.length<5)return;
    // Comparative prism proxy only: sum of squared closures along the section.
    const proxy=sum(wall.map(j=>Math.max(0,level-z[j])**2*step));
    const contributing=new Set(wet.concat(wall));
    const queue=[...contributing];
    for(const k of queue)for(const j of adj[k])if(to[j]===k&&!contributing.has(j)){contributing.add(j);queue.push(j)}
    return {i,wall,wet,spill,level,volume,catchment:contributing.size*step*step,area:wet.length*step*step,depth,proxy,score:volume/Math.max(.01,proxy)};
  }
  function ponds(t,depth,forbidden=new Set()){
    const results=[];
    for(const i of t.valleys.slice().sort((a,b)=>t.acc[b]-t.acc[a]).slice(0,500)){
      const p=pool(t,i,depth);
      if(p&&![...p.wall,...p.wet].some(j=>forbidden.has(j)))results.push(p);
    }
    results.sort((a,b)=>b.score-a.score);
    return results.filter((p,j)=>!results.slice(0,j).some(q=>dist(p.i,q.i)<5)).slice(0,6);
  }
  function storm(t,{rate=35,hours=2,infil=8,saturation=.25,rough=.12,impervious=new Set(),pond,swale=[],intakeGrid=null,changes=null,spillOpen=false}={}){
    const z=Float64Array.from(t.z),step=t.step,area=step**2,h=arr(),soaked=arr(),vx=arr(),vy=arr(),peak=arr(),residence=arr();
    let rain=0,out=0,minutes=0;
    const faceRates=new Float64Array(N*4),net=arr();
    if(changes)for(const i of ids)z[i]+=changes[i];
    for(const j of swale)z[j]-=.15;
    if(pond)for(const j of pond.wall)z[j]=Math.max(z[j],pond.level);
    if(pond&&spillOpen)z[pond.i]=t.z[pond.i];
    const delta=arr(),weights=new Float64Array(4);
    function advance(){
      // A bounded diffusive routing approximation, 4 conservative transfers per minute.
      for(let k=0;k<4;k++){
        const add=minutes<hours*60?rate/240000:0;rain+=N*area*add;
        delta.fill(0);faceRates.fill(0);net.fill(0);vx.fill(0);vy.fill(0);
        for(let i=0;i<N;i++){
          h[i]+=add;
          const take=impervious.has(i)?0:Math.min(h[i],(intakeGrid?.[i]??infil)*(1-saturation)/240000);
          h[i]-=take;soaked[i]+=take;
          if(h[i]>1e-5)residence[i]+=.25;
          peak[i]=Math.max(peak[i],h[i]);
        }
        for(let i=0;i<N;i++){
          if(h[i]<1e-9)continue;
          if(edge(i)){out+=h[i]*area;delta[i]-=h[i];continue}
          let total=0,largest=0;
          for(let b=0;b<4;b++){
            const j=faces[i][b],drop=Math.max(0,z[i]+h[i]-z[j]-h[j]);
            weights[b]=Math.sqrt(drop/step);total+=weights[b];largest=Math.max(largest,drop);
          }
          if(!total)continue;
          const flux=Math.min(.9*h[i],largest*.24,15*h[i]**(5/3)*total/(step*rough));
          delta[i]-=flux;
          for(let b=0;b<4;b++){
            const j=faces[i][b],f=flux*weights[b]/total;
            faceRates[i*4+b]=f*area/15;net[i]+=faceRates[i*4+b];net[j]-=faceRates[i*4+b];
            delta[j]+=f;vx[i]+=f*(x(j)-x(i))*step/15;vy[i]+=f*(y(j)-y(i))*step/15;
          }
        }
        for(let i=0;i<N;i++)h[i]+=delta[i];
      }
      minutes++;
    }
    function balance(){
      const storage=sum(h)*area,intake=sum(soaked)*area;
      return {minutes,rain,storage,intake,out,error:rain-out-storage-intake};
    }
    return {advance,balance,faces:faceRates,net,h,soaked,vx,vy,peak,residence,z};
  }
  return {n,N,ids,x,y,dist,adj,faces,example,analyze,elevation,pattern,pool,ponds,storm};
})();
