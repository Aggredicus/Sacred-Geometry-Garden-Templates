// Local metres relative to site origin. Model canopy crowns as opaque ellipsoids.
const Forest=(()=>{
  const {x,y,n,N,adj,dist}=Watershed;
  const guilds={
    'Seven-layer woodland':[4,7,8,52,36,62,43,8,36,52,36,50,36,14],
    'Apple orchard':[19,19,8,50,36,15,30,60,51,36,36,15],
    'Pawpaw grove':[6,6,7,38,62,36,43,36,52],
    'Oak savanna':[4,8,8,7,51,14,50,36,52,36],
    'Hazelnut hedge':[8,8,8,8,36,14,52,36,51],
    'Elderberry margin':[10,10,38,41,43,52,7],
    'Acid soil berries':[17,17,17,17,17,17],
    'Chestnut pasture':[20,20,8,8,78,78,78,78],
    'Serviceberry garden':[7,7,38,36,36,52,50,60],
    'Prairie pollinators':[7,38,50,51,52,14,51,52,36,36],
    'Riparian buffer':[41,41,10,38,43,7,52],
    'Herb garden':[60,60,14,148,15,50,51,52],
    'Rain garden margin':[41,38,10,52,14,51],
    'Browsing trial':[15,60,14,50,148,52],
    'Low care perennials':[7,8,38,50,36,52],
    'Urban food forest':[19,19,18,60,36,15,66,36,15,15]
  };
  const xy=(t,i)=>[(x(i)+.5-n/2)*t.step,(y(i)+.5-n/2)*t.step];
  const cell=(t,a,b)=>Math.max(0,Math.min(n-1,Math.floor(a/t.step+n/2)))+n*Math.max(0,Math.min(n-1,Math.floor(b/t.step+n/2)));
  const rad=Math.PI/180;
  function rays(lat,days=[115,172,250]){
    const rays=[],p=lat*rad;
    for(const d of days){
      const dec=.4091*Math.sin(2*Math.PI*(d-81)/365);
      for(let h=-11.5;h<12;h++){
        const a=h*15*rad,s=Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(a);
        if(s<=.015)continue;
        const q=Math.sqrt(1-s*s);
        rays.push([-Math.cos(dec)*Math.sin(a)/q,(Math.sin(p)*Math.cos(dec)*Math.cos(a)-Math.cos(p)*Math.sin(dec))/q,s/q,1/days.length]);
      }
    }
    return rays;
  }
  function crown(p,year){
    const age=year-(p.plantYear||0);
    if(age<0)return {h:0,r:0};
    const scale=Math.min(1,.12+.88*age/(p.yearsToSize||1));
    return {h:scale*(p.heightM||.5),r:scale*(p.diameterM||.5)/2};
  }
  function light(t,p,plants,year,sun,roofs){
    const start=cell(t,p.xM,p.yM),e=t.z[start]+crown(p,year).h*.7+.05;
    let hours=0;
    ray:for(const [a,b,s,weight] of sun){
      for(let d=t.step*.65;d<t.w*1.45;d+=t.step*.75){
        const u=p.xM+a*d,v=p.yM+b*d;
        if(Math.max(Math.abs(u),Math.abs(v))>=t.w/2)break;
        const i=cell(t,u,v);
        if(t.z[i]+(roofs?.[i]||0)>e+d*s)continue ray;
      }
      for(const other of plants){
        if(other===p)continue;
        const dx=other.xM-p.xM,dy=other.yM-p.yM,along=dx*a+dy*b;
        const {h,r}=crown(other,year);
        if(!r||along< -r||Math.abs(dx*b-dy*a)>r)continue;
        const vertical=Math.max(.05,h*.42),dz=t.z[cell(t,other.xM,other.yM)]+h-vertical-e;
        const l=Math.max(0,(along/r**2+s*dz/vertical**2)/(1/r**2+s*s/vertical**2));
        if(((dx-l*a)**2+(dy-l*b)**2)/r**2+((dz-l*s)/vertical)**2<1)continue ray;
      }
      hours+=weight;
    }
    return Math.round(hours*100)/100;
  }
  function random(seed){
    let z=seed>>>0;
    return ()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/4294967296);
  }
  const separation=(p,q)=>Math.max(.3,((p.diameterM||.5)+(q.diameterM||.5))*(p.layer===q.layer?.42:.16));
  function optimize(t,catalog,opts){
    const {guild,group=1,cx,cy,radius,blocked,roofs,lat,moist,seed,locks=[],fidelity=0,mask,anchors=[],existing=[]}=opts;
    const rand=random(seed),sun=rays(lat),template=guilds[guild];
    const allowed=(p,list)=>Math.hypot(p.xM-cx,p.yM-cy)<=radius&&
      Math.max(Math.abs(p.xM),Math.abs(p.yM))<t.w/2&&
      !blocked.has(cell(t,p.xM,p.yM))&&(!mask||mask(p.xM,p.yM))&&
      !list.some(q=>p.id!==q.id&&Math.hypot(q.xM-p.xM,q.yM-p.yM)<separation(p,q));
    function target(k){
      if(anchors.length)return anchors[k%anchors.length];
      const theta=k*2.399963,rr=radius*Math.sqrt((k+.5)/template.length);
      return [cx+rr*Math.sin(theta),cy-rr*Math.cos(theta)];
    }
    function place(base,list,k){
      const [u,v]=target(k);
      for(let j=0;j<48;j++){
        const angle=rand()*2*Math.PI,r=radius*Math.sqrt(rand());
        const p={...base,xM:(1-fidelity)*(cx+r*Math.cos(angle))+fidelity*u,yM:(1-fidelity)*(cy+r*Math.sin(angle))+fidelity*v};
        if(allowed(p,list))return p;
      }
    }
    function measure(plants){
      let sunFit=0,water=0,care=0,total=0;
      const all=[...plants,...existing];
      for(const p of plants){
        const i=cell(t,p.xM,p.yM);
        const sunH=Math.min(light(t,p,all,10,sun,roofs),light(t,p,all,35,sun,roofs));
        const target=p.minSunH||6,preferred=p.moisture||2;
        sunFit+=Math.min(1,sunH/target);
        water+=1-Math.abs(moist[i]-preferred)/4;
        care+=Math.min(1,t.slope[i]+Math.hypot(p.xM-cx,p.yM-cy)/radius*.5);
        total+=Math.min(1,sunH/target)*(1-Math.abs(moist[i]-preferred)/4);
      }
      const m=Math.max(template.length,plants.length);
      return {plants,metrics:[total/m,(new Set(plants.map(p=>p.layer)).size/7+water/m)/2,(plants.length-care)/m],sun:sunFit/m};
    }
    const locked=new Set(locks.map(p=>p.id));
    function generate(parent){
      const list=locks.map(p=>({...p}));
      for(const [k,id] of template.entries()){
        const key='g-'+group+'-'+Object.keys(guilds).indexOf(guild)+'-'+k;
        if(locked.has(key))continue;
        const base={...catalog[id],id:key,guild,group,quantity:1,plantYear:0,source:'West Michigan scenario • verify locally'};
        let p=parent?.plants.find(v=>v.id===key);
        if(!p||rand()<.28||!allowed(p,list))p=place(base,list.concat(existing),k);
        if(p)list.push(p);
      }
      return measure(list);
    }
    // Non-dominated selection. Preserve extremes by crowding distance within each front.
    function select(pop){
      const keep=[];
      while(pop.length&&keep.length<10){
        const front=pop.filter(p=>!pop.some(q=>q.metrics.every((v,j)=>v>=p.metrics[j])&&q.metrics.some((v,j)=>v>p.metrics[j])));
        for(const p of front)p.space=0;
        for(let j=0;j<3;j++){
          front.sort((a,b)=>a.metrics[j]-b.metrics[j]);
          const range=front.at(-1).metrics[j]-front[0].metrics[j]||1;
          front[0].space=front.at(-1).space=Infinity;
          for(let k=1;k<front.length-1;k++)front[k].space+=(front[k+1].metrics[j]-front[k-1].metrics[j])/range;
        }
        keep.push(...front.sort((a,b)=>b.space-a.space));
        pop=pop.filter(p=>!front.includes(p));
      }
      return keep.slice(0,10);
    }
    let pop=Array.from({length:10},()=>generate());
    for(let g=0;g<4;g++)pop=select(pop.concat(pop.map(generate)));
    return [0,1,2].map(j=>{
      const best=pop.slice().sort((a,b)=>b.metrics[j]-a.metrics[j]||b.sun-a.sun)[0];
      return {...best,plants:best.plants.map(p=>({...p}))};
    });
  }
  function path(t,start,end,avoid,maxGrade){
    const cost=new Float64Array(N).fill(Infinity),via=new Int32Array(N).fill(-1),open=new Set([start]);cost[start]=0;
    while(open.size){
      let i=null;
      for(const j of open)if(i===null||cost[j]<cost[i])i=j;
      if(i===end)break;open.delete(i);
      for(const j of adj[i]){
        const len=dist(i,j)*t.step,g=Math.abs(t.z[i]-t.z[j])/len;
        if(avoid.has(j)||g>maxGrade)continue;
        if(dist(i,j)>1&&(avoid.has(y(i)*n+x(j))||avoid.has(y(j)*n+x(i))))continue;
        const c=cost[i]+len*(1+8*g);
        if(c<cost[j]){cost[j]=c;via[j]=i;open.add(j)}
      }
    }
    const route=[];
    if(!isFinite(cost[end])||avoid.has(start))return route;
    for(let i=end;i>=0;i=via[i])route.unshift(i);
    return route;
  }
  return {guilds,xy,cell,rays,crown,light,optimize,path};
})();
