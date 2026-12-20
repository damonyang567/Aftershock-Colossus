// Regression for the floating water planes after the Meridian blast.
// Keyboard-only route in a fresh profile. No game state is written or patched by this test.
// Usage: node runtime/test_sky_browser.cjs output_folder [--live] [--stress] [--large]
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),stress=args.includes('--stress'),live=args.includes('--live'),large=args.includes('--large');
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/sky-'+Date.now()));
fs.mkdirSync(dir,{recursive:true});
let srv,b,p;
const report={live,stress,large,checks:[],errors:[],shots:{}};
const write=()=>fs.writeFileSync(path.join(dir,'check.json'),JSON.stringify(report,null,2));
const wait=(fn,arg,timeout=65000)=>p.waitForFunction(fn,arg,{timeout,polling:45});
const tap=k=>p.keyboard.press(k);
const hold=async(k,fn,arg)=>{await p.keyboard.down(k);try{await wait(fn,arg)}finally{await p.keyboard.up(k)}};
const get=()=>p.evaluate(()=>window.__colossus.status());
const check=(name,value,detail={})=>{console.log(name,!!value,JSON.stringify(detail));report.checks.push({name,ok:!!value,detail});write();assert.ok(value,name)};
const snap=async name=>{
 const q=await p.evaluate(()=>({ ...window.__colossus.status(),fps:+document.querySelector('#stFps').textContent,
   loose:document.querySelector('#stLoose').textContent,render:window.__colossus.renderStats?.(),sample:window.__qa.read()}));
 report.shots[name]=q;write();await p.screenshot({path:path.join(dir,name+'.png')});
 console.log(name,q.fps,q.time.toFixed(1),q.cam.map(q=>q.toFixed(1)),q.loose,q.sample.maxWater);
 return q;
};
const dur=async(key,sec)=>hold(key,at=>__colossus.status().time>at,(await get()).time+sec);
const bearing=async target=>{
 const g=(await get()).pose;
 const delta=Math.atan2(Math.sin(target-g.yaw),Math.cos(target-g.yaw));
 if(Math.abs(delta)<.049)return;
 const side=Math.sign(delta);
 await hold(side>0?'ArrowLeft':'ArrowRight',([sign,target])=>sign*(__colossus.status().pose.yaw-target)>-.058,[side,g.yaw+delta]);
};
const charge=async(x,z)=>{
 const g=(await get()).pose,dx=x-g.x,dz=z-g.z,n=Math.hypot(dx,dz);
 await bearing(Math.atan2(dx,dz));
 await p.keyboard.down('Shift');
 try{await hold('w',([x,z,ux,uz])=>{const v=__colossus.status().pose;return (x-v.x)*ux+(z-v.z)*uz<6;},[x,z,dx/n,dz/n])}
 finally{await p.keyboard.up('Shift')}
 await p.waitForTimeout(780);
 const v=(await get()).pose;
 check('Charge crosses the blast field',Math.hypot(v.x-g.x,v.z-g.z)>n*.84,{x:v.x,z:v.z});
};
const burst=async n=>{
 if(n>1){await tap('i');await wait(()=>__colossus.status().phase==='human');await p.waitForTimeout(320)}
 await tap('i');await wait(n=>{const q=__colossus.status();return q.phase==='active'&&q.physics.transforms===n&&q.physics.wave===1080},n);
};
// Force a real WebGPU growth independently of the number of fragments
// a particular route happens to generate. Read both sides of the old end.
async function probeStorage(){
 const result=await p.evaluate(async()=>{
  const {createLooseStorage}=await import('./colossus/looseStorage.mjs');
  const a=await navigator.gpu.requestAdapter(),d=await a.requestDevice();
  const limit=1048576*16,usage=GPUBufferUsage.STORAGE|GPUBufferUsage.COPY_SRC|GPUBufferUsage.COPY_DST;
  d.pushErrorScope('validation');
  const b=d.createBuffer({size:limit,usage}),list=[undefined,b],map=new Map([['cityFxLoose',b]]);
  const store=createLooseStorage(d,list,map);
  let surface,shadow;store.bind(v=>surface=v);store.bind(v=>shadow=v);
  const f=new Uint32Array([0x01234567,0x89abcdef,0x76543210,0xfedcba98]);
  d.queue.writeBuffer(b,0,f);
  d.queue.writeBuffer(b,limit-16,f);
  const reserve=store.reserve(limit+16);
  const last=new Uint32Array([1001,1002,1003,1004]);
  d.queue.writeBuffer(reserve,limit,last);
  const out=d.createBuffer({size:48,usage:GPUBufferUsage.MAP_READ|GPUBufferUsage.COPY_DST});
  const command=d.createCommandEncoder();
  command.copyBufferToBuffer(reserve,0,out,0,16);
  command.copyBufferToBuffer(reserve,limit-16,out,16,32);
  d.queue.submit([command.finish()]);
  await out.mapAsync(GPUMapMode.READ);
  const read=new Uint32Array(out.getMappedRange());
  const ok=read.every((v,i)=>v===(i<8?f[i%4]:last[i-8]));
  out.unmap();
  const v=await d.popErrorScope(),stats=store.stats(1048577);
  const bound=reserve===list[1]&&reserve===map.get('cityFxLoose')&&surface===reserve&&shadow===reserve;
  out.destroy();reserve.destroy();d.destroy();
  return {...stats,ok,bound,error:v?.message||''};
 });
 check('Real GPU transfer retains rows 0, 1048575 and 1048576 after rebind',
  result.ok&&result.grows===1&&result.bound&&!result.error&&!result.truncated&&result.capacity>=1048577,result);
}
async function test(){
 let port=8736;
 if(!live){
  const sock=createServer();sock.listen(0,'127.0.0.1');await once(sock,'listening');port=sock.address().port;await new Promise(r=>sock.close(r));
  process.env.PORT=String(port);
  srv=(await import('./server.mjs')).server;
  if(!srv.listening)await once(srv,'listening');
 }
 const executablePath=process.env.TEST_BROWSER||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
 b=await chromium.launch({executablePath,headless:true,ignoreDefaultArgs:['--disable-gpu','--no-sandbox'],chromiumSandbox:true});
 p=await b.newPage(large?{viewport:{width:2048,height:1120},deviceScaleFactor:1.25}:{viewport:{width:1280,height:704}});
 p.on('console',m=>{if(['warning','error'].includes(m.type()))report.errors.push(m.text().slice(0,420))});
 p.on('pageerror',e=>report.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())});
 const pageUrl='http://127.0.0.1:'+port+'/runtime/index.html?map=2';
 const response=await p.goto(pageUrl);assert.equal(response.headers()['x-aftershock-edition'],'colossus-60m');
 await wait(()=>window.__colossus?.status().ready);
 await p.evaluate(async()=>{
  const {state:s}=await import('../aftershock-src/state.js'),{TILES}=await import('../aftershock-src/solid/wire.js');
  const a={maxWater:0,maxDrops:0,overflowFrames:0,total:0,cap:TILES,maxLoose:0,slowFrames:0,peakBehind:0,callbacks:0,
    rubbleFrames:0,badRubble:0,peakGrains:0,peakAddress:0,peakBeds:0};
  let previous;
  const sample=()=>{
    const st=window.__colossus.renderStats?.();
    a.callbacks++;
    if(st?.frame!=null&&previous===st.frame){requestAnimationFrame(sample);return;}
    previous=st?.frame;
    const pools=(s.pools?.length||0)/8,flow=(s.water?.length||0)/8;
    a.maxWater=Math.max(a.maxWater,pools);a.maxDrops=Math.max(a.maxDrops,flow);
    a.peakBehind=Math.max(a.peakBehind,s.stats?.behind||0);
    a.total++;if(pools>TILES)a.overflowFrames++;
    if(st){a.maxLoose=Math.max(a.maxLoose,st.rows);if(st.rows>st.capacity)a.slowFrames++;}
    const r=st?.rubble;
    if(r){
      a.rubbleFrames++;
      if(!r.valid||r.active>r.grainCapacity||r.high>r.grainCapacity*2||r.beds>r.bedCapacity)a.badRubble++;
      a.peakGrains=Math.max(a.peakGrains,r.active);
      a.peakAddress=Math.max(a.peakAddress,r.high);
      a.peakBeds=Math.max(a.peakBeds,r.beds);
    }
    requestAnimationFrame(sample);
  };
  window.__qa={read:()=>({...a,pools:(s.pools?.length||0)/8,water:(s.water?.length||0)/8})};sample();
 });
 await p.waitForTimeout(1000);
 await p.keyboard.down('Shift');
 try{
  await hold('w',()=>__colossus.status().cam[2]<-17.75);
  await hold('d',()=>__colossus.status().cam[0]>16.5);
 }finally{await p.keyboard.up('Shift')}
 await burst(1);const center=await snap('01-center');
 check('Meridian centre blast stays at street coordinates',center.world.sector===4&&Math.hypot(center.origin[0]-17,center.origin[2]+20)<4,{at:center.origin});
 await bearing(.83);await dur('w',3.13);await bearing(-.5);await dur('ArrowUp',.82);await p.waitForTimeout(500);
 const up=await snap('02-up');
 await tap('c');await wait(()=>__colossus.status().first);
 await hold('ArrowUp',()=>__colossus.status().look[1]>1.2);
 await snap('03-look-above');
 await tap('c');await tap('Home');
 await charge(173,95);await burst(2);const east=await snap('04-east');
 check('Second shift in B3',east.physics.transforms===2&&east.world.sector===5&&east.physics.damage.every(v=>v>0),{at:east.origin});
 await bearing(-.72);await dur('w',3.5);await bearing(-1.78);await dur('ArrowUp',.8);await p.waitForTimeout(420);
 const b3=await snap('05-up');
 await p.keyboard.down('w');let motion;
 try{motion=await p.evaluate(()=>new Promise((resolve,reject)=>{
  const start=performance.now(),head=__colossus.status(),x=head.pose.x,z=head.pose.z;
  let last=start,prev=0,still=0,min=1000,max=0,lastId,callbacks=0,repeated=0;const intervals=[];
  function sample(now){
   const id=__colossus.renderStats?.()?.frame;
   // A browser can call rAF several times while the same submitted frame
   // is queued. Time and compare independent game frames, count both.
   callbacks++;
   if(id!=null&&id===lastId){
    repeated++;
    if(now-start>8000)return reject(Error('No new rendered frames during movement'));
    return requestAnimationFrame(sample);
   }
   lastId=id;
   const s=__colossus.status(),t=now-start,dist=Math.hypot(s.pose.x-x,s.pose.z-z);
   if(t>415){intervals.push(now-last);if(Math.abs(dist-prev)<.001)still++;min=Math.min(min,s.cam[1]);max=Math.max(max,s.cam[1]);}
   prev=dist;last=now;
   if(t<3600)return requestAnimationFrame(sample);
   intervals.sort((a,b)=>a-b);const fps=1000*intervals.length/intervals.reduce((a,b)=>a+b,0);
   resolve({metres:dist,time:t/1000,sim:s.time-head.time,fps,p95Ms:intervals[Math.floor(.95*intervals.length)],samples:intervals.length,still,min,max,repeated,callbacks});
  }
  requestAnimationFrame(sample);
 }))}finally{await p.keyboard.up('w')}
 check('Walk while looking toward the blue-layer location',motion.metres>14&&motion.still<=1&&motion.samples>12,motion);
 await tap('Home');await tap('Space');await wait(()=>__colossus.status().physics.heavy>0);
 await snap('06-step');
 if(stress){
   await charge(-142,190);await burst(3);await snap('07-south');
   await charge(-137,-89);await burst(4);await snap('08-north');
   await charge(55,-180);await p.waitForTimeout(980);await dur('ArrowUp',.7);
   await snap('09-after');
 }
 const end=await snap('10-finish'),sample=end.sample;
 check('No water tile reads past the neighbour bank',sample.maxWater>9000&&sample.maxDrops>500&&sample.overflowFrames===0,sample);
 check('No detached volume lost',end.stats.diff===0&&end.physics.groundCells>0,{diff:end.stats.diff});
 if(end.render)check('No span truncation',!sample.slowFrames&&!end.render.truncated&&sample.maxLoose<=end.render.capacity&&
   (sample.maxLoose<=1048576||end.render.grows>0)&&sample.rubbleFrames===sample.total&&
   !sample.badRubble&&sample.peakGrains>0&&sample.peakBeds>0,{render:end.render,sample});
 if(stress)await probeStorage();
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms);await p.waitForTimeout(600);
 const reset=await snap('11-reset');
 check('Rebuild returns a clean district',reset.phase==='human'&&reset.physics.transforms===0&&reset.physics.steps===0);
 report.log=await p.locator('#log').textContent();
 check('No GPU or simulation exceptions',report.errors.length===0&&!/FATAL|gpu error|worker error|step error|gpu lost/i.test(report.log),report.errors);
}
test().catch(async e=>{console.error(e.message);report.errors.push(e.message);process.exitCode=1;
 if(p){report.log=await p.locator('#log').textContent().catch(()=>null);await snap('99-failure').catch(()=>{})}
}).finally(async()=>{write();await b?.close();srv?.close()});
