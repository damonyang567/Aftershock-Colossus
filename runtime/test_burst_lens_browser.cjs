// node runtime/test_burst_lens_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/birth-lens-'+Date.now()));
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



 const checks=results.checks=[];
 function ok(label,v,detail={}){
   checks.push({label,ok:!!v,detail});emit();assert.ok(v,label+' '+JSON.stringify(detail));
 }
 if(args.includes('--night')){await tap('n');await page.waitForTimeout(1010);}
 if(args.includes('--air')){
   await tap('f');await wait(()=>__colossus.status().fly);
   await page.keyboard.down('e');await page.keyboard.down('Shift');
   try{await wait(()=>__colossus.status().cam[1]>=83);}
   finally{await page.keyboard.up('e');await page.keyboard.up('Shift');}
 }
 const start=await snap('01-entry');
 await tap('i');await wait(()=>__colossus.status().phase==='charge');
 const defaultShot=await status();
 ok('Default remains the player view',!defaultShot.curb&&!defaultShot.street&&!defaultShot.physics.transforms);
 await page.locator('#streetColossus').click({timeout:1650});
 await wait(()=>__colossus.status().curb,2000);
 const entered=await snap('02-curb');
 ok('Button selects a real curb',entered.curb&&entered.street.anchor&&entered.street.cuts===1&&
    Math.abs(entered.street.anchor[1]-entered.street.level-1.81)<.001&&
    Math.hypot(entered.cam[0]-entered.origin[0],entered.cam[2]-entered.origin[2])>80,entered.street);
 await tap('End');await wait(()=>!__colossus.status().street,1600);
 const back=await status();
 ok('Turning the observer off returns to the original eye',back.phase==='charge'&&!back.curb&&
  back.cam.every((x,i)=>Math.abs(x-start.cam[i])<.05)&&back.look.every((x,i)=>Math.abs(x-start.look[i])<.005),
    {start:start.cam,back:back.cam});
 await tap('End');await wait(()=>__colossus.status().curb,1300);
 await page.evaluate(()=>{
   const r=window.captureFront=[];
   function shot(){
     const v=__colossus.status(),f=__colossus.renderStats();
     r.push([v.time,v.wallTime,v.rate,v.physics.wave,...v.cam,v.street?.passage,v.street?.cuts,v.curb,v.music.position,
       v.physics.transforms,f.wave.radius,v.paused,v.music.starts,v.physics.crowd.fleeing,v.music.serial]);
     if(!window.stopFront)requestAnimationFrame(shot);
   }
   requestAnimationFrame(shot);
 });
 await wait(()=>__colossus.status().time>1.37);
 await tap('Escape');await wait(()=>__colossus.status().paused);
 const pause=await status();await page.waitForTimeout(430);
 const stopped=await status();
 ok('Pause freezes the shot and playback',pause.time===stopped.time&&
     pause.cam.every((v,i)=>v===stopped.cam[i])&&Math.abs(stopped.music.position-pause.music.position)<.07,
     {stopped:stopped.music.position,pause:pause.music.position});
 await tap('Escape');await wait(()=>!__colossus.status().paused);
 await wait(()=>__colossus.status().time>2.18);await snap('03-warning');
 // Pausing disposes the audio node. Resume creates a fresh node at the
 // saved offset. The logical playback serial must never increment here.
 const resumed=await status();
 ok('Same cue resumes from its offset',resumed.music.serial===pause.music.serial&&
   resumed.music.starts===pause.music.starts+1&&resumed.music.position>pause.music.position&&
   Math.abs(resumed.wallTime-resumed.music.position)<.09,{serial:resumed.music.serial,starts:resumed.music.starts});
 await wait(()=>__colossus.status().phase==='emerge');
 const blast=await snap('04-lightning');
 await wait(()=>__colossus.status().street?.passage!=null,9000);
 const hit=await snap('05-arrival');
 ok('Jolt only after the confirmed wave reaches the observer',hit.street.passage>0&&hit.physics.wave>=
   Math.hypot(...hit.street.anchor.map((v,i)=>v-hit.origin[i]))-.01,{wave:hit.physics.wave,passage:hit.street.passage});
 await wait(()=>__colossus.status().time>3.79);await snap('06-fire');
 await tap('Home');await wait(()=>!__colossus.status().street,2000);
 const wide=await snap('07-return');
 ok('Home restores the wide shot while the blast is still advancing',!wide.curb&&!wide.street&&wide.phase==='emerge'&&wide.cam[1]>20,wide.cam);
 await tap('End');await wait(()=>__colossus.status().curb,2100);
 const late=await snap('08-late');
 ok('Late entry does not cause another explosion or pulse',late.music.starts===resumed.music.starts&&late.physics.transforms===1&&late.street.passage<0,late.street);
 await wait(()=>__colossus.status().phase==='active',25000);
 await page.waitForTimeout(450);const active=await snap('09-active');
 const frames=results.frames=await page.evaluate(()=>{window.stopFront=true;return window.captureFront});
 const affected=frames.filter(v=>v[9]===true&&v[11]===1&&v[3]>0&&v[3]<1080);
 ok('Clock stays in sync during the shot',affected.length>30&&affected.every(v=>v[14]===resumed.music.starts&&v[16]===1&&Math.abs(v[1]-v[10])<.09),
  {samples:affected.length,drift:Math.max(...affected.map(v=>Math.abs(v[1]-v[10])))});
 ok('Birth location and final radius are unchanged',active.physics.wave===1080&&active.physics.transforms===1&&
   active.physics.lastBlast.every((v,i)=>Math.abs(v-defaultShot.origin[i])<.02)&&
   active.music.serial===1&&active.music.starts===resumed.music.starts&&active.music.rate===1&&!active.curb&&active.street?.anchor,active.street);
 ok('Crowd and city respond normally',active.physics.crowd.affected>0&&active.physics.blastParts>0&&!active.stats.diff&&
   active.render.wave.dropped===0&&active.music.playing);
 await tap('c');await wait(()=>__colossus.status().first,2000);
 const eyes=await snap('10-eyes');
 ok('First person clears the street anchor',!eyes.street&&eyes.first&&!eyes.curb);
 await tap('c');await tap('End');await wait(()=>!!__colossus.status().street);
 await tap('i');await wait(()=>__colossus.status().phase==='human');
 const person=await snap('11-person');
 ok('Back on foot without remote controls',!person.street&&!person.first&&!person.curb&&person.physics.transforms===1&&!person.music.playing);
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms,50000);
 const cleared=await snap('12-reset');
 ok('Reset starts clean',!cleared.street&&!cleared.curb&&!cleared.stats.diff&&!cleared.physics.crowd.affected);
 ok('No exceptions or dropped buffers',!errors.length&&Object.values(results.shots).every(q=>!q.log.length));
 console.log('PASS corner birth',checks.length,'checks');

}
test().then(()=>{if(errors.length)process.exitCode=1}).catch(async e=>{errors.push(e.message);console.error(e);
 if(page){console.log(await page.evaluate(()=>document.getElementById('log')?.textContent).catch(()=>''));await snap('failure').catch(()=>{})}
 process.exitCode=1}).finally(async()=>{emit();await browser?.close();srv?.close()})
