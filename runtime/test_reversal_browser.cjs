// node runtime/test_reversal_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/gait-'+Date.now()));
fs.mkdirSync(dir,{recursive:true});
let browser,page,srv;
const errors=[],results={id,errors,shots:{}};
const status=()=>page.evaluate(()=>{const q=window.__colossus?.status();if(!q)return null;const x=q.pose?.x??q.cam[0],z=q.pose?.z??q.cam[2];
 return {...q,render:window.__colossus.renderStats(),terrain:__colossus.ground(x,z),fps:+document.querySelector('#stFps').textContent,log:document.querySelector('#log').textContent.split('\n').filter(t=>/error|fatal|lost/i.test(t)&&!t.includes('0 errors'))}});
const emit=()=>fs.writeFileSync(path.join(dir,'report.json'),JSON.stringify(results,null,2));
async function snap(name,save=true){
 let q=await status(); results.shots[name]=q;emit();
 console.log(name,'phase',q?.phase,'at',q?.time.toFixed(1),'fps',q?.fps,'grid',q?.grid,'z',q?.pose?.z.toFixed(2),'elev',q?.terrain?.toFixed(2),'physics',q?.physics?.wave,q?.physics?.steps,q?.physics?.bodyStructure,q?.physics?.stompStructure,'diff',q?.stats?.diff,'errors',q?.log);
 if(save)await page.screenshot({path:path.join(dir,name+'.png'),timeout:15000});
 return q
}
const wait=(fn,timeout=45000,arg=null)=>page.waitForFunction(fn,arg,{timeout,polling:60});
const tap=k=>page.keyboard.press(k);
async function test(){
 let port=8736;
 if(!live){
  const sock=createServer();sock.listen(0,'127.0.0.1');await once(sock,'listening');port=sock.address().port;await new Promise(r=>sock.close(r));
  process.env.PORT=String(port);
  srv=(await import('./server.mjs')).server;
  if(!srv.listening)await once(srv,'listening');
 }
 const executablePath=process.env.TEST_BROWSER||['C:/Program Files/Google/Chrome/Application/chrome.exe','C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
 browser=await chromium.launch({executablePath,headless:true,ignoreDefaultArgs:['--disable-gpu','--no-sandbox'],chromiumSandbox:true,args:['--no-first-run','--no-default-browser-check']});
 page=await browser.newPage({viewport:{width:1280,height:800}});
 page.on('pageerror',e=>{console.log('EXCEPTION',e.message);errors.push(e.stack)});
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())});
 page.on('console',m=>{if(m.type()==='error'||(m.type()==='warning'&&!m.text().includes('powerPreference'))){console.log(m.type(),m.text().slice(0,510));errors.push(m.text().slice(0,510))}});
 await page.goto('http://127.0.0.1:'+port+'/runtime/index.html?map='+id+(process.argv.includes('--full')?'&fullDraw=1':''));
 await wait(()=>window.__colossus?.status().ready || /FATAL|worker error|gpu error|Plume shader/.test(document.querySelector('#log').textContent));
 if(!(await status())?.ready)throw Error('Boot failed');
 results.gpu=await page.evaluate(async()=>{const a=await navigator.gpu.requestAdapter();return [a.info.vendor,a.info.architecture]});
 results.draw=(await page.locator('#log').textContent()).split('\n').filter(line=>line.includes('District visibility'));
 console.log('Draw method',results.draw);
 await page.waitForTimeout(850);



 const checks=results.checks=[];
 function ok(label,v,detail={}){
   checks.push({label,ok:!!v,detail});emit();assert.ok(v,label+' '+JSON.stringify(detail));
 }
 if(args.includes('--night')){await tap('n');await page.waitForTimeout(1010);}
 const down=k=>page.keyboard.down(k),up=k=>page.keyboard.up(k);
 const footprint=async()=>page.evaluate(()=>{
   const q=__colossus.status().physics;
   // lastFoot[1] was the camera grid height before this stamp. Query
   // the same horizontal point after the worker's cut was delivered.
   const [x,before,z]=q.lastFoot,after=__colossus.ground(x,z);
   return {x,z,before,after,depth:before-after,steps:q.steps,heavy:q.heavy};
 });
 await tap('i');await wait(()=>__colossus.status().phase==='active');
 await snap('01-ready');
 await page.evaluate(async()=>{
   const {makeRig}=await import('./colossus/rig.mjs');
   const a=window.__route=[];
   let prior=-1;
   function observe(){
     const q=__colossus.status(),g=q.pose;
     if(q.phase!=='active')return;
     if(q.time!==prior){
       prior=q.time;
       const rig=makeRig(g);
       a.push({at:q.time,x:g.x,z:g.z,y:g.y,yaw:g.yaw,drive:g.drive,side:g.stompSide,
         stomp:g.stomp,time:g.stompClock,phase:g.phase,pace:g.pace,forward:g.forward,
         feet:q.feet.map((f,i)=>[...f.center,g.feet[i]]),
         hands:rig.contacts.filter(o=>o.id.startsWith('hand')).map(o=>o.b),
         eye:rig.eye,steps:q.physics.steps,heavy:q.physics.heavy,worker:q.physics.poses});
     }
     requestAnimationFrame(observe);
   }
   observe();
 });
 await down('Shift');await down('w');
 await page.waitForTimeout(2000);
 const onset=await status();
 await up('w');await down('s');
 await page.waitForTimeout(273);
 await snap('02-brake');
 await page.waitForTimeout(990);
 const reverse=await snap('03-reverse');
 await up('s');await down('d');await page.waitForTimeout(1070);
 await up('d');await down('a');await page.waitForTimeout(740);
 await down('ArrowRight');await page.waitForTimeout(200);
 await down('Space');
 await wait(()=>Math.abs(__colossus.status().pose.stomp)>.92,2300);
 const held=await snap('04-brace');
 await up('ArrowRight');await up('a');await up('Shift');await up('Space');
 await wait(()=>__colossus.status().physics.heavy>=1,6200);
 const landed=await snap('05-hit');
 const firstDepth=await footprint();
 await page.waitForTimeout(1050);
 await down('w');await down('Shift');await page.waitForTimeout(1390);
 await up('w');await down('s');await page.waitForTimeout(155);
 await tap('Space');await up('s');await up('Shift');
 await wait(()=>__colossus.status().physics.heavy>=2,7000);
 await page.waitForTimeout(960);
 const final=await snap('06-second');
 const secondDepth=await footprint();
 const frames=await page.evaluate(()=>window.__route);
 fs.writeFileSync(path.join(dir,'frames.json'),JSON.stringify(frames));
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
 let eye=0,hand=0,leg=0,delay=0,gap=99,driveGap=0,downFrames=0,blend=0,miss=0,flips=0;
 let lastSign=1;
 for(const [j,f] of frames.entries()){
  const prev=frames[j-1];
  gap=Math.min(gap,dist(...f.feet));
  if(f.drive<.99&&f.drive>-.99)blend++;
  if(f.time>.18&&f.time<.745){
    downFrames++;
    const foot=f.feet[f.side<0?1:0];
    miss=Math.max(miss,Math.abs(foot[1]-f.y-foot[3]));
  }
  if(f.forward*lastSign<0){flips++;lastSign=-lastSign;}
  if(!prev||f.pace<=.075||prev.pace<=.075)continue;
  const dt=f.at-prev.at;
  if(dt<.0003)continue;
  driveGap=Math.max(driveGap,Math.abs(prev.drive-f.drive)/dt);
  hand=Math.max(hand,...f.hands.map((v,i)=>dist(v,prev.hands[i])/dt));
  leg=Math.max(leg,...f.feet.map((v,i)=>dist(v,prev.feet[i])/dt));
  eye=Math.max(eye,dist(f.eye,prev.eye)/dt);delay=Math.max(delay,dt);
 }
 const detail=results.summary={eye,hand,leg,driveGap,delay,gap,miss,downFrames,blend,flips,n:frames.length};
 ok('Sprinting crosses into reverse continuously',onset.pose.forward>0&&reverse.pose.forward<0&&blend>6&&flips>=2&&
   driveGap<=3.501&&frames.length>75,detail);
 ok('Both left and right weight transfers preserve foot clearance',gap>6&&Number.isFinite(hand+leg+eye),detail);
 ok('A braced running stomp has one supported leg',Math.abs(held.pose.stomp)>.9&&miss<.012&&downFrames>=5,detail);
 ok('Worker receives exactly two heavy strikes after rapid direction changes',
    landed.physics.heavy===1&&final.physics.heavy===2&&final.physics.poses>35&&
    firstDepth.steps===held.physics.steps+1&&secondDepth.steps>firstDepth.steps,
    {steps:final.physics.steps,poses:final.physics.poses,heavy:final.physics.heavy});
 ok('The street drops at each pressure centre',[firstDepth,secondDepth].every(p=>p.depth>.2)&&
    landed.physics.groundCells>held.physics.groundCells&&final.physics.groundCells>landed.physics.groundCells,
    {firstDepth,secondDepth});
 ok('No delayed events or volume mismatch',final.stats.late===0&&final.stats.diff===0,{late:final.stats.late,diff:final.stats.diff});
 await tap('c');await wait(()=>__colossus.status().first);await holdView();
 async function holdView(){await page.keyboard.down('ArrowDown');await page.waitForTimeout(650);await page.keyboard.up('ArrowDown');}
 const view=await snap('07-sole');
 ok('The first-person eye still follows the head',view.first&&view.look[1]<-.8);
 await tap('c');await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms,50000);
 const cleared=await snap('08-reset');
 ok('No residual motion on reset',!cleared.pose&&!cleared.physics.steps&&!cleared.stats.diff);
 ok('No graphics or script failures',!errors.length&&Object.values(results.shots).every(q=>!q.log.length));
 console.log('PASS player motion',checks.length,'checks',JSON.stringify(detail));

}
test().then(()=>{if(errors.length)process.exitCode=1}).catch(async e=>{errors.push(e.message);console.error(e);
 if(page){console.log(await page.evaluate(()=>document.getElementById('log')?.textContent).catch(()=>''));await snap('failure').catch(()=>{})}
 process.exitCode=1}).finally(async()=>{emit();await browser?.close();srv?.close()})
