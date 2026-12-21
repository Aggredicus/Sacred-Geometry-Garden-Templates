// Both applications provide their own map and storage callbacks.
function parcelPanel(host,{get,choose,clear,review=()=>''}){
  const P=ParcelEngine,root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
    :host{display:block;color:#153e38;font:14px/1.45 system-ui;text-align:left}
    input,button{box-sizing:border-box;background:#fff;color:inherit;border:1px solid #afc4bb;border-radius:9px;padding:9px;font:600 14px system-ui;min-height:42px;cursor:pointer}
    input[type=search]{font:16px system-ui;flex:1;min-width:110px;cursor:text}
    .row,nav{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}small{display:block;margin:6px 0}
    a{color:#086659;font-size:13px;font-weight:650}nav{gap:12px}
    #search{background:#136453;color:white}#matches{max-height:31vh;overflow:auto}
    #matches button{display:block;text-align:left;width:100%;margin:4px 0}#msg{color:#82430e}
    #active{background:#e5f1eb;border-radius:12px;padding:12px;margin:12px 0;overflow-wrap:anywhere}
    #title{font-weight:700}#audit{margin-top:6px}
  </style>
  <label for="q">Kent County, MI · street or parcel ID</label>
  <div class="row"><input type="search" id="q" maxlength="180" autocomplete="off" placeholder="4055 Maple St SW"><button id="search">Search</button></div>
  <small>Search sends the street or ID to Kent County GIS. Check the city and parcel number before choosing.</small>
  <div id="msg" role="status"></div><div id="matches"></div>
  <div id="active" hidden><div id="title"></div><div id="detail"></div><small id="source"></small><div id="audit"></div>
  <div class="row"><button id="view">View lot</button><button id="save">GeoJSON ↓</button><button id="remove">Remove</button></div></div>
  <div class="row"><button id="open">Import parcel GeoJSON</button><input hidden id="file" type="file" accept=".json,.geojson"></div>
  <nav></nav>
  <small>Use the parcel number to check the legal description and records. Tax maps support planning only. Verify boundaries and building locations against a survey or as-built plan.</small>`;
  const $=id=>root.getElementById(id),msg=t=>$('msg').textContent=t;
  let request,sequence=0;
  function reset(){sequence++;request?.abort();$('matches').replaceChildren();msg('')}
  function update(q){
    reset();const f=get();$('active').hidden=!f;
    if(q!==undefined)$('q').value=q;
    const nav=root.querySelector('nav');nav.replaceChildren();
    for(const [title,url] of Object.entries(P.links(f?.properties.parcelId))){
      const a=document.createElement('a');a.href=url;a.textContent=title+' ↗';a.target='_blank';a.rel='noopener noreferrer';nav.append(a);
    }
    if(!f)return;
    $('title').textContent=P.label(f);$('detail').textContent=P.detail(f);
    $('source').textContent='Kent County tax map · retrieved '+f.properties.retrieved.slice(0,10)+' · verify imported files independently';
    $('audit').textContent=review(f);
  }
  function select(f){
    try{choose(f);update(P.label(f))}catch(e){msg(e.message)}
  }
  function show(list){
    msg(list.length?'Select the correct lot. Up to 12 candidates shown.':'No match. Try the house number and street name only.');
    for(const f of list){
      const b=document.createElement('button'),d=document.createElement('small');b.textContent=P.label(f);d.textContent=P.detail(f);
      b.append(d);b.onclick=()=>select(f);$('matches').append(b);
    }
  }
  async function search(){
    reset();const token=sequence,ctrl=request=new AbortController(),timer=setTimeout(()=>ctrl.abort(),18000);
    msg('Checking county parcels…');
    try{const list=await P.query($('q').value.trim(),ctrl.signal);if(token===sequence)show(list)}
    catch(e){if(token===sequence)msg(ctrl.signal.aborted?'Search timed out. Try Parcel Mapper.':e.message)}
    finally{clearTimeout(timer)}
  }
  $('q').oninput=reset;$('q').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();search()}};
  $('search').onclick=search;$('view').onclick=()=>select(get());$('remove').onclick=()=>{clear();update('')};
  $('save').onclick=()=>{
    const f=get(),url=URL.createObjectURL(new Blob([JSON.stringify(f)],{type:'application/geo+json'})),a=document.createElement('a');
    a.href=url;a.download=f.id+'.geojson';a.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  };
  $('open').onclick=()=>$('file').click();
  $('file').onchange=async()=>{
    reset();const token=sequence,file=$('file').files[0];$('file').value='';if(!file)return;
    try{
      if(file.size>2e6)throw Error();
      const f=JSON.parse(await file.text());if(token!==sequence)return;
      if(!P.valid(f))throw Error();show([f]);msg('Imported file · check against the county record before selecting.');
    }catch{if(token===sequence)msg('Choose a valid parcel-1 GeoJSON file under 2 MB.')}
  };
  update();return {update,reset,search};
}
