// node runtime/test_lens_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/lens-'+Date.now()));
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
async function hold(k,secs){
 const t=(await status()).time;
 await page.keyboard.down(k);
 try{await wait(goal=>__colossus.status().time>=goal,20000,t+secs)}
 finally{await page.keyboard.up(k)}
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


 if(process.argv.includes('--night')){await tap('n');await page.waitForTimeout(800)}
 await tap('i');await wait(()=>__colossus.status().phase==='active');
 const back=await snap('01-follow');
 await tap('End');await wait(()=>__colossus.status().street!==null);await page.waitForTimeout(430);
 const seat=await snap('02-corner');
 assert.ok(!seat.first&&seat.street.anchor&&seat.street.quality);
 assert.ok(Math.abs(seat.street.anchor[1]-seat.street.level-1.81)<.05);
 assert.ok(Math.hypot(seat.pose.x-back.pose.x,seat.pose.z-back.pose.z)<.005);
 await page.keyboard.down('w');await page.waitForTimeout(1231);await page.keyboard.up('w');
 const approach=await snap('03-approach');
 assert.ok(Math.hypot(approach.pose.x-seat.pose.x,approach.pose.z-seat.pose.z)>5.4);
 await page.waitForTimeout(500);
 await page.keyboard.down('Space');await wait(()=>Math.abs(__colossus.status().pose.stomp)>.9);
 await snap('04-lift');await page.keyboard.up('Space');
 await wait(()=>__colossus.status().physics.heavy>0);await page.waitForTimeout(250);await snap('05-land');
 await hold('q',.77);await snap('06-orbit');
 await page.mouse.move(480,307);await page.mouse.wheel(0,-150);await page.waitForTimeout(255);
 const z=await snap('07-zoom');assert.ok(z.street.distance<seat.street.distance);
 await tap('Escape');await wait(()=>__colossus.status().paused);
 const v=await status();await page.waitForTimeout(262);assert.deepEqual((await status()).cam,v.cam);
 await tap('Escape');await wait(()=>!__colossus.status().paused);
 await tap('Home');await wait(()=>!__colossus.status().street);
 await page.locator('#streetColossus').click();await wait(()=>!!__colossus.status().street);
 await page.evaluate(()=>{
   window.from=performance.now();window.audit=[];
   const next=()=>{const q=__colossus.status(),s=q.street;if(!s||window.done)return;
     const [x,y,z]=q.cam,[a,b]=q.look;
     const py=([u,h,w])=>.5-.5*Math.tan(Math.atan2(h-y,(u-x)*Math.sin(a)+(w-z)*Math.cos(a))-b)/Math.tan(s.fov/2);
     window.audit.push([(performance.now()-from)*.001,q.time,q.pose.x,q.pose.z,...q.cam,s.cuts,s.quality,s.level,...q.look,
       s.quality?py(q.crown):.5,s.quality?Math.max(...q.feet.map(f=>py(f.center))):.5,s.fov]);
     requestAnimationFrame(next)};
   requestAnimationFrame(next);
 });
 await page.keyboard.down('Shift');await page.keyboard.down('w');
 const a=await status();
 for(let j=0;j<7;j++){
   await wait(q=>__colossus.status().time>q,12000,a.time+1.29*(j+1));
   await snap(String(j+8).padStart(2,'0')+'-run');
 }
 await page.keyboard.up('w');await page.keyboard.up('Shift');
 const moves=results.timeline=await page.evaluate(()=>{window.done=true;return window.audit});
 const current=await status();const events=moves.map((a,i)=>i&&a[7]!==moves[i-1][7]?+a[0].toFixed(2):null).filter(Boolean);
 results.movement={frames:moves.length,cuts:events.length,events,miss:moves.filter(v=>v[8]===0).length,
   cleared:moves.filter(v=>v[8]===2).length,street:moves.filter(v=>v[8]>0&&v[5]-v[9]<3).length,
   ground:Math.min(...moves.filter(v=>v[8]>0).map(v=>v[5]-v[9])),steps:current.physics.steps,
   body:current.physics.bodyStructure,dist:Math.hypot(a.pose.x-current.pose.x,a.pose.z-current.pose.z)};
 console.log('RUN',JSON.stringify(results.movement));
 results.framing={high:Math.min(...moves.map(v=>v[12])),feet:Math.max(...moves.map(v=>v[13])),
   outside:moves.filter(v=>v[12]<0||v[13]>1).length};
 console.log('FRAME',results.framing);
 assert.ok(results.framing.outside===0&&results.movement.ground>.65&&results.movement.miss<moves.length*.08);
 await tap('c');await wait(()=>__colossus.status().first);
 assert.ok(!(await status()).street);await tap('c');await wait(()=>!__colossus.status().first);
 await tap('End');await tap('n');await page.waitForTimeout(1176);await snap('15-evening');
 for(const width of [1024,805,390,360,1440]){
   await page.setViewportSize({width,height:width>480?810:844});await page.waitForTimeout(261);
   const r=await page.locator('#shiftDeck').boundingBox();console.log(width,r.x,r.x+r.width);
   if(width<400)await snap('16-'+width);
   assert.ok(r.x>=-.1&&r.x+r.width<=width+.1);
 }
 await tap('i');await wait(()=>__colossus.status().phase==='human');
 const final=await snap('17-leave');
 assert.ok(!final.street&&!final.first&&!final.log.length&&!final.stats.diff);
 assert.ok(moves.every(v=>v.every(a=>a==null||Number.isFinite(a)))&&results.movement.dist>138);
 console.log('PASS street lens',results.movement.cuts,results.movement.miss);
}
test().then(()=>{if(errors.length)process.exitCode=1}).catch(async e=>{errors.push(e.message);console.error(e);
 if(page){console.log(await page.evaluate(()=>document.getElementById('log')?.textContent).catch(()=>''));await snap('failure').catch(()=>{})}
 process.exitCode=1}).finally(async()=>{emit();await browser?.close();srv?.close()})
