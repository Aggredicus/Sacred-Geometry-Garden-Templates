// One renderer for the probe, PNG and movie. Screen +y is south.
// The dry view uses the gradient of the selected bed. During a storm use
// modeled cell outflow, including zero-flow cells, never slope as a fallback.
function showFlow(){
  el('View').value='25';panel('water');
  say(source+' · '+value('Side')+' · '+fmt(t.w,0)+' m across. Site changes the terrain.');
}
for(const k of ['Flow','FlowFiles','FlowSite'])on(k,showFlow);
function flowVector(s,i,dry){
  if(!dry)return [s.vx[i],s.vy[i]];
  if(!x(i)||!y(i)||x(i)===n-1||y(i)===n-1||!W.adj[i].some(j=>s.z[j]<s.z[i]))return [0,0];
  return [(s.z[i-1]-s.z[i+1])/(2*t.step),(s.z[i-n]-s.z[i+n])/(2*t.step)];
}
const depthInk=['#d9f1f0','#81d9df','#30a9c0','#1677a1','#154776'];
const colorAt=mm=>depthInk[mm<1?0:mm<5?1:mm<15?2:mm<50?3:4];
function flowMap(c,s,phase,exporting,movie=false){
  const b=s.balance(),dry=!b.minutes&&!movie,rainEnd=Math.ceil(num('Hours')*60);
  const raining=!dry&&b.minutes<=rainEnd&&num('Rain')>0;
  const step=num('Density')||4,lo=Math.min(...s.z),hi=Math.max(...s.z);
  const title=dry?'Downhill directions':'Rainfall & runoff';
  const text=(str,u,v,size,ink='#153c39',bold=500,align='left',max=990)=>{
    c.fillStyle=ink;c.font=bold+' '+size+'px system-ui,sans-serif';c.textAlign=align;c.fillText(str,u,v,max);
  };
  c.save();
  if(exporting){
    c.fillStyle='#f5f6ec';c.fillRect(0,0,1080,1320);
    text('LIVING GEOMETRY     /     '+source.toUpperCase(),42,42,21,'#387360',700);
    text(title,40,105,48,'#133f3c',700);
    text(value('Side')+'  ·  '+fmt(t.w,0)+' m square',1040,50,23,'#163f39',600,'right');
    text(dry?'Terrain gradient':(raining?'Rain':'Drainage')+'   /   '+b.minutes+' min',1040,100,30,'#156388',700,'right');
    c.translate(40,135);c.scale(1000/960,1000/960);
  }
  c.save();c.beginPath();c.rect(0,0,960,960);c.clip();
  for(const i of ids){
    const u=x(i)*15,v=y(i)*15,f=(s.z[i]-lo)/(hi-lo||1),shade=clamp(13*(t.dx[i]+t.dy[i]),-14,12);
    c.fillStyle=impervious.has(i)?'#8d8995':'hsl('+(145-105*f)+' 26% '+(56+30*f+shade)+'%)';
    c.fillRect(u,v,15.2,15.2);
    const mm=s.h[i]*1000;
    if(mm>.001){
      c.globalAlpha=.28+.67*Math.min(1,Math.sqrt(mm/8));c.fillStyle=colorAt(mm);c.fillRect(u,v,15.2,15.2);c.globalAlpha=1;
    }
  }
  c.lineJoin='round';c.lineCap='round';c.strokeStyle='#16362a38';c.lineWidth=1.4;c.beginPath();
  const interval=(hi-lo)/16||1;
  for(const i of ids){
    if(x(i)>=63||y(i)>=63)continue;
    const a=s.z[i],b=s.z[i+1],d=s.z[i+n],e=s.z[i+n+1],h=Math.max(a,b,d,e);
    for(let j=Math.floor((Math.min(a,b,d,e)-lo)/interval)+1;j<16&&lo+j*interval<=h;j++){
      contourSegments(a,b,e,d,lo+j*interval,(x1,y1,x2,y2)=>{
        c.moveTo((x(i)+.5+x1)*15,(y(i)+.5+y1)*15);c.lineTo((x(i)+.5+x2)*15,(y(i)+.5+y2)*15);
      });
    }
  }
  c.stroke();
  const lot=project.parcel&&!source.startsWith('Sample');
  if(lot){
    c.beginPath();
    for(const poly of lotPlane(project.parcel,project.origin))for(const ring of poly){
      ring.forEach((p,i)=>i?c.lineTo(...screenPt(p)):c.moveTo(...screenPt(p)));c.closePath();
    }
    c.strokeStyle='#4b361c';c.lineWidth=6;c.stroke();c.strokeStyle='#ffcf63';c.lineWidth=4;
    c.setLineDash([10,5]);c.stroke();c.setLineDash([]);
  }
  if(outline.length>=3){
    c.beginPath();outline.forEach(p=>c.lineTo(...screenPt(p)));c.closePath();c.strokeStyle='#16352a';c.lineWidth=5;c.stroke();
    c.setLineDash([12,7]);c.strokeStyle='#fff';c.lineWidth=3;c.stroke();c.setLineDash([]);
  }
  if(raining&&(movie||!exporting)){
    c.beginPath();c.strokeStyle='#ffffff99';c.lineWidth=1.8;
    for(let j=0;j<Math.min(260,50+num('Rain')*2);j++){
      const u=(j*341.7+phase*2)%967,v=(j*j*13.4+phase*22)%974;
      c.moveTo(u,v-10);c.lineTo(u+1,v);
    }c.stroke();
  }
  // One representative cell per block. Preserve concentrated channels.
  const marks=[];let peak=0;
  for(let row=0;row<n;row+=step)for(let col=0;col<n;col+=step){
    let best=0,mark;
    for(let r=row;r<Math.min(n,row+step);r++)for(let j=col;j<Math.min(n,col+step);j++){
      const i=r*n+j,[a,d]=flowVector(s,i,dry),q=Math.hypot(a,d);
      const weight=q/(1+.35*((j-col-step/2)**2+(r-row-step/2)**2));
      if(q>1e-12&&weight>best){best=weight;mark={i,a,d,q}}
    }
    if(mark){marks.push(mark);peak=Math.max(peak,mark.q)}
  }
  for(const {i,a,d,q} of marks){
    const [u,v]=pixel(i),len=step*(3+7*Math.pow(q/peak,.32)),end=len*.5;
    c.save();c.translate(u,v);c.rotate(Math.atan2(d,a));
    c.beginPath();c.moveTo(-end,0);c.lineTo(end,0);c.moveTo(end-7,-5);c.lineTo(end,0);c.lineTo(end-7,5);
    c.strokeStyle='#ffffffd9';c.lineWidth=6;c.stroke();c.strokeStyle=dry?'#173e36':'#073963';c.lineWidth=3;c.stroke();
    if(!dry&&(movie||!exporting)){
      c.fillStyle='#ecfcff';c.beginPath();c.arc(-end+len*((phase+i*7)%14)/14,0,3.4,0,TAU);c.fill();
    }c.restore();
  }
  if(!exporting){
    c.fillStyle='#103530e6';c.fillRect(15,16,425,55);
    text((source.startsWith('Sample')?'SAMPLE · ':'')+(dry?'Downhill':(raining?'Rain':'Drainage')+' · '+b.minutes+' min'),31,53,28,'white',650,'left',395);
    const [u,v]=pixel(selected);c.strokeStyle='white';c.lineWidth=3;c.beginPath();c.arc(u,v,10,0,TAU);c.stroke();
  }
  c.fillStyle='#102e30df';c.fillRect(865,16,79,58);c.fillRect(16,878,235,65);
  text('↑ N',879,55,27,'white',700);text(fmt(t.w/5)+' m',33,910,24,'white',600);
  c.fillStyle='#fff';c.fillRect(33,923,192,4);
  c.restore();c.restore();
  if(!exporting)return;
  if(dry){
    text('Arrows follow the downhill gradient. Longer arrows show steeper ground.',40,1190,25);
    text('Elevation   '+fmt(lo)+' – '+fmt(hi)+' m     /     Contours every '+fmt(interval,2)+' m',40,1241,24);
  }else{
    text('Depth (mm)',40,1182,23,'#153c39',700);
    ['<1','1–5','5–15','15–50','50+'].forEach((v,i)=>{
      c.fillStyle=depthInk[i];c.fillRect(216+163*i,1160,34,25);text(v,260+163*i,1182,22);
    });
    text(num('Rain')+' mm/h for '+num('Hours')+' h    /    Infiltrated '+fmt(b.intake)+' m³    /    Stored '+fmt(b.storage)+' m³    /    Outflow '+fmt(b.out)+' m³',40,1232,24,'#153c39',600,'left',998);
    c.fillStyle='#c7dad3';c.fillRect(40,1135,1000,6);c.fillStyle='#157e9b';c.fillRect(40,1135,1000*b.minutes/(rainEnd+30),6);
  }
  text((dry?'Terrain only':marks.length?'Arrows show relative runoff within this frame':'No routed surface flow')+(lot?'   ·   Gold = tax parcel':'')+'    ·    Screening model    ·    64 × 64 grid',40,1286,21,'#44645b',500,'left',998);
}
function sheet(){
  const a=document.createElement('canvas');a.width=1080;a.height=1320;return a;
}
on('Arrow',async()=>{
  stop();showFlow();const a=sheet(),s=current();flowMap(a.getContext('2d'),s,0,true);
  const blob=await new Promise(resolve=>a.toBlob(resolve,'image/png'));
  if(!blob)throw Error('PNG encoding failed.');
  download('flow-'+value('Side')+'-'+s.balance().minutes+'min.png',blob,'image/png');
  say('Arrow map saved · '+source+' · '+value('Side'));
});

// VP8 in a single WebM cluster. Video is capped at 30 s so the signed
// 16-bit relative block timestamps always fit at millisecond resolution.
function webm(chunks,w,h,fps){
  const bytes=(...v)=>new Uint8Array(v);
  const uint=v=>{const a=[];do{a.unshift(v%256);v=Math.floor(v/256)}while(v);return bytes(...a)};
  function tag(id,...body){
    const data=new Blob(body),size=data.size;
    if(size>=0xfffffff)throw Error('Choose a shorter movie.');
    return new Blob([uint(id),bytes(16|(size>>24),size>>16,size>>8,size),data]);
  }
  const number=(id,n)=>tag(id,uint(n));
  const header=tag(0x1a45dfa3,number(0x4286,1),number(0x42f7,1),number(0x42f2,4),number(0x42f3,8),
    tag(0x4282,'webm'),number(0x4287,2),number(0x4285,2));
  const duration=new DataView(new ArrayBuffer(8));duration.setFloat64(0,1000*chunks.length/fps);
  const info=tag(0x1549a966,number(0x2ad7b1,1000000),tag(0x4d80,'Living Geometry'),tag(0x5741,'Living Geometry'),tag(0x4489,duration));
  const tracks=tag(0x1654ae6b,tag(0xae,number(0xd7,1),number(0x73c5,1),number(0x83,1),tag(0x86,'V_VP8'),
    number(0x23e383,Math.round(1e9/fps)),tag(0xe0,number(0xb0,w),number(0xba,h))));
  const blocks=chunks.map(({data,key,ms})=>tag(0xa3,bytes(129,ms>>8,ms,key?128:0),data));
  return new Blob([header,tag(0x18538067,info,tracks,tag(0x1f43b675,number(0xe7,0),...blocks))],{type:'video/webm'});
}
const delay=ms=>new Promise(r=>setTimeout(r,ms));
let recording=null;
function cancelMovie(){if(recording)recording.aborted=true}
el('Abort').onclick=cancelMovie;
el('Progress').oncancel=e=>{e.preventDefault();cancelMovie()};
async function encodeFrames(a,total,fps,draw,check){
  const chunks=[],config={codec:'vp8',width:a.width,height:a.height,bitrate:5000000,framerate:fps,latencyMode:'realtime'};
  if(window.VideoEncoder&&window.VideoFrame&&(await VideoEncoder.isConfigSupported(config).catch(()=>null))?.supported){
    let failure;
    const encoder=new VideoEncoder({error:e=>failure=e,output:chunk=>{
      const data=new Uint8Array(chunk.byteLength);chunk.copyTo(data);
      chunks.push({data,key:chunk.type==='key',ms:Math.round(chunk.timestamp/1000)});
    }});
    try{
      encoder.configure(config);
      for(let i=0;i<total;i++){
        check();if(failure)throw failure;
        draw(i);
        const vf=new VideoFrame(a,{timestamp:Math.round(1e6*i/fps)});
        try{encoder.encode(vf,{keyFrame:i%(fps*2)===0})}finally{vf.close()}
        if(encoder.encodeQueueSize>4)await encoder.flush();
        if(!(i%3))await delay(0);
      }
      await encoder.flush();check();
      if(failure||chunks.length!==total)throw failure||Error('Incomplete video. Try a shorter duration.');
      return webm(chunks,a.width,a.height,fps);
    }finally{if(encoder.state!=='closed')encoder.close()}
  }
  // Some browsers expose canvas recording without per-frame encoding.
  const mimeType=window.MediaRecorder&&['video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m));
  if(!mimeType||!a.captureStream)throw Error('Video export requires a browser with canvas recording. Try current Chrome or Edge. PNG is available.');
  const stream=a.captureStream(fps);
  let recorder,failure;
  try{
    recorder=new MediaRecorder(stream,{mimeType,videoBitsPerSecond:5000000});
    const done=new Promise(resolve=>recorder.onstop=resolve);
    recorder.onerror=e=>failure=e.error||Error('Recording failed.');
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
    recorder.start();const start=performance.now();
    for(let i=0;i<total;i++){
      check();if(failure)throw failure;
      if(document.hidden)throw Error('Keep this tab visible while recording.');
      draw(i);await delay(Math.max(8,start+1000*(i+1)/fps-performance.now()));
    }
    recorder.stop();await done;check();
    if(failure||!chunks.length)throw failure||Error('No video frames recorded.');
    return new Blob(chunks,{type:mimeType.split(';')[0]});
  }finally{
    if(recorder?.state==='recording')recorder.stop();
    stream.getTracks().forEach(track=>track.stop());
  }
}
on('Movie',async()=>{
  if(recording)return;
  if(!num('Rain'))throw Error('Set rainfall above zero before exporting a storm.');
  stop();showFlow();
  const fps=15,total=fps*num('Length'),minutes=Math.ceil(num('Hours')*60)+30;
  lockToken++;
  const s=W.storm(t,stormInputs()[el('Side').selectedIndex?0:1]),a=sheet(),c=a.getContext('2d');
  const task=recording={aborted:false},progress=el('Progress');let m=0;
  const check=()=>{if(task.aborted)throw Error('Video cancelled. No file saved.')};
  const draw=i=>{
    const target=Math.round(minutes*i/(total-1));
    while(m<target){s.advance();m++}
    flowMap(c,s,i,true,true);
    const pct=Math.floor((i+1)*100/total);
    el('Percent').value=pct;el('Encoding').textContent=pct+'% · '+m+' of '+minutes+' simulated minutes. Keep this tab open.';
  };
  try{
    el('Percent').value=0;el('Encoding').textContent='Preparing frames…';progress.showModal();
    const blob=await encodeFrames(a,total,fps,draw,check);check();
    download('rainfall-'+value('Side')+'.'+(blob.type==='video/mp4'?'mp4':'webm'),blob,blob.type);
    say('Rainfall video saved · '+source+' · '+value('Side')+' · '+minutes+' simulated minutes');
  }finally{progress.close();recording=null}
});
