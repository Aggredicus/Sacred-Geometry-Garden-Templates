// Parcel exchange 1.0. Source lives in Sacred-Geometry-Garden-Templates/shared.
// County tax GIS for screening. No inference of surveyed lines or use permissions.
const ParcelEngine=(()=>{
  const version='parcel-1',provider='US-MI-081',endpoint='https://gis.kentcountymi.gov/agisprod/rest/services/ParcelsPublicView/FeatureServer/0/query';
  const links=id=>({
    'Parcel Mapper':'https://gis.kentcountymi.gov/public/publicviewerjs/'+(id?'index.html?ppn='+format(id):''),
    'Property Search':'https://app.kentcountymi.gov/PropertySearch/appStart',
    'Recorded deeds':'https://www.kentcountymi.gov/1892/Online-Deeds-Search'
  });
  const format=id=>id.replace(/^(..)(..)(..)(...)(...)$/,'$1-$2-$3-$4-$5');
  const parts=g=>g?.type==='Polygon'?[g.coordinates]:g?.type==='MultiPolygon'?g.coordinates:[];
  function geometryOK(g){
    let count=0;
    const polys=parts(g);
    return Array.isArray(polys)&&polys.length>0&&polys.every(poly=>Array.isArray(poly)&&poly.length>0&&poly.every(r=>{
      if(!Array.isArray(r)||r.length<4||(count+=r.length)>12000||
         !r.every(p=>Array.isArray(p)&&p.length===2&&p.every(Number.isFinite)&&p[0]>-86.2&&p[0]<-85&&p[1]>42.6&&p[1]<43.5))return false;
      const [x,y]=r[0];
      return x===r.at(-1)[0]&&y===r.at(-1)[1]&&Math.abs(r.slice(1).reduce((sum,[a,b],i)=>sum+(a-x)*(r[i][1]-y)-(b-y)*(r[i][0]-x),0))>1e-14;
    }));
  }
  function valid(f){
    const a=f?.properties;
    return f?.type==='Feature'&&a?.schema===version&&a.provider===provider&&a.source===endpoint&&a.crs==='EPSG:4326'&&
      typeof a.parcelId==='string'&&/^41\d{10}$/.test(a.parcelId)&&f.id===provider+'-'+a.parcelId&&
      [a.street,a.city].every(x=>typeof x==='string'&&x.length<=110)&&[true,false,null].includes(a.condo)&&
      (a.acres===null||Number.isFinite(a.acres)&&a.acres>=0)&&typeof a.retrieved==='string'&&Number.isFinite(Date.parse(a.retrieved))&&geometryOK(f.geometry);
  }
  function normalize(raw,when=new Date().toISOString()){
    const a=raw.properties||{},clean=v=>String(v??'').trim(),parcelId=clean(a.PPN_TEXT);
    const f={type:'Feature',id:provider+'-'+parcelId,geometry:raw.geometry,properties:{
      schema:version,provider,parcelId,street:clean(a.PROPERTYADDRESS),city:clean(a.PROPADDRESSCITY),
      acres:a.ACREAGE??null,condo:({yes:true,no:false})[clean(a.CONDO_FLAG).toLowerCase()]??null,
      crs:'EPSG:4326',source:endpoint,retrieved:when,precision:'tax map',rights:'Check county terms before redistribution',records:links(parcelId)
    }};
    if(!valid(f))throw Error('Invalid county feature. Check Parcel Mapper.');
    return f;
  }
  function where(q){
    const id=q.replace(/[ -]/g,'');
    if(/^41\d{10}$/.test(id))return "PPN_TEXT = '"+id+"'";
    const names={STREET:'ST',AVENUE:'AVE',BOULEVARD:'BLVD',ROAD:'RD',LANE:'LN',DRIVE:'DR',COURT:'CT',CIRCLE:'CIR',PARKWAY:'PKWY',PLACE:'PL',NORTH:'N',EAST:'E',SOUTH:'S',WEST:'W',NORTHEAST:'NE',SOUTHEAST:'SE',NORTHWEST:'NW',SOUTHWEST:'SW'};
    const w=q.trim().split(',')[0].toUpperCase().replaceAll('.','').split(/\s+/).map(v=>names[v]||v);
    if(!/^\d{1,6}[A-Z]?$/.test(w[0])||!w[1]||w.length>16||!w.every(v=>/^[A-Z0-9-]{1,36}$/.test(v)))throw Error('Enter a numbered street or a 12-digit Kent County parcel ID.');
    const i=w.findIndex((v,j)=>j>1&&['NE','NW','SE','SW','MI','MICHIGAN'].includes(v));
    return "PROPERTYADDRESS LIKE '"+w.slice(0,i<0?w.length:i+Number(!w[i].startsWith('MI'))).join(' ')+"%'";
  }
  async function query(q,signal){
    const params=new URLSearchParams({where:where(q),outFields:'PPN_TEXT,PROPERTYADDRESS,PROPADDRESSCITY,ACREAGE,CONDO_FLAG',outSR:4326,returnGeometry:true,f:'geojson',resultRecordCount:12});
    const response=await fetch(endpoint+'?'+params,{signal,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!response.ok)throw Error('County service unavailable. Try Parcel Mapper.');
    const data=await response.json();
    if(!Array.isArray(data.features)||data.error)throw Error('County service returned no usable response.');
    return data.features.slice(0,12).map(f=>normalize(f));
  }
  function inside([x,y],r){
    let yes=false;
    for(let i=0,j=r.length-1;i<r.length;j=i++){
      const [a,b]=r[i],[c,d]=r[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)yes=!yes;
    }
    return yes;
  }
  // Single-ring footprint vs a parcel in the same coordinate system. Test edges
  // and enclosed holes in addition to corners, including touching segments.
  function relation(r,polys){
    const side=([x,y],[u,v],[a,b])=>(u-x)*(b-y)-(v-y)*(a-x);
    const hit=(a,b,c,d)=>Math.max(a[0],b[0])>=Math.min(c[0],d[0])&&Math.max(c[0],d[0])>=Math.min(a[0],b[0])&&Math.max(a[1],b[1])>=Math.min(c[1],d[1])&&Math.max(c[1],d[1])>=Math.min(a[1],b[1])&&side(a,b,c)*side(a,b,d)<=0&&side(c,d,a)*side(c,d,b)<=0;
    for(const poly of polys)for(const ring of poly){
      if(inside(ring[0],r))return 'Check edge';
      for(let j=0;j<ring.length;j++)for(let i=0;i<r.length;i++)if(hit(r[i],r[(i+1)%r.length],ring[j],ring[(j+1)%ring.length]))return 'Check edge';
    }
    return polys.some(poly=>inside(r[0],poly[0])&&!poly.slice(1).some(h=>inside(r[0],h)))?'Inside':'Outside';
  }
  const label=f=>[f.properties.street,f.properties.city].filter(Boolean).join(', ')||'Unaddressed parcel';
  const detail=f=>{const a=f.properties;return format(a.parcelId)+(a.acres===null?'':' · '+a.acres.toFixed(3)+' ac')+(a.condo?' · Condo':'')};
  return Object.freeze({version,provider,endpoint,links,format,parts,valid,normalize,where,query,relation,label,detail});
})();
