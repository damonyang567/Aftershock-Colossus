// node runtime/test_impact_sound_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/impact-audio-'+Date.now()));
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


 // Keep numeric timing and counters only. No audio samples are saved.
 await page.evaluate(()=>{
   const seen=window.__seen={trace:[],flag:false,peaks:0,err:[]};
   const watch=()=>{
     if(seen.flag)return;
     const q=__colossus.status();
     const e=q.sound.contacts,last=e.last;
     if(e.error&&!seen.err.includes(e.error))seen.err.push(e.error);
     seen.peaks=Math.max(seen.peaks,e.live);
     const entry=[q.time,q.street?.passage??null,q.physics.wave,e.counts.front,last?.at??null,e.counts.walk,e.counts.run,e.counts.stomp];
     const prev=seen.trace.at(-1);
     if(!prev||entry.slice(1).some((v,i)=>prev[i+1]!==v))seen.trace.push(entry);
     requestAnimationFrame(watch);
   };
   watch();
 });
 await tap('i');await wait(()=>__colossus.status().phase==='charge');
 await tap('End');await wait(()=>__colossus.status().curb,2500);
 const pre=await snap('01-before');
 ok('No pressure noise before arrival',pre.sound.contacts.counts.front===0&&pre.street.passage===null);
 await wait(()=>__colossus.status().sound.contacts.counts.front>0,13000);
 const hit=await snap('02-front');
 const a=hit.sound.contacts;
 const d=Math.hypot(...hit.origin.map((v,i)=>v-hit.street.anchor[i]));
 ok('The observed pressure front and local air rush agree',a.counts.front===1&&a.last.name==='front'&&
   Math.abs(hit.street.passage-a.last.at)<.00001&&hit.physics.wave>=d-.2&&Math.abs(a.last.distance-d)<.23,
   {distance:d,wave:hit.physics.wave,age:a.last.at,arrival:hit.street.passage});
 await tap('Escape');await wait(()=>__colossus.status().paused);
 await page.waitForTimeout(175);
 const off=await snap('03-pause',false);
 ok('Pause stops all short effects',off.sound.contacts.live===0&&off.sound.level===0);
 await tap('Escape');await wait(()=>!__colossus.status().paused);
 await tap('Home');await tap('End');await page.waitForTimeout(490);
 const repeat=await status();
 ok('Revisiting the same camera does not play the wave twice',repeat.sound.contacts.counts.front===1);
 await wait(()=>__colossus.status().phase==='active',25000);await tap('Home');
 await hold('w',2.17);
 await page.keyboard.down('Shift');try{await hold('w',2.13);}finally{await page.keyboard.up('Shift');}
 await page.waitForTimeout(420);
 const run=await snap('04-run');
 ok('Normal and running steps have separate contacts',run.sound.contacts.counts.walk>0&&run.sound.contacts.counts.run>0,run.sound.contacts.counts);
 await tap('c');await tap('Space');await wait(()=>__colossus.status().physics.heavy>0,6500);
 const heavy=await snap('05-heavy');
 const end=heavy.sound.contacts;
 ok('Single heavy step at the same coordinates as the physical impact',end.counts.stomp===1&&end.last.name==='stomp'&&
   Math.hypot(...heavy.physics.lastFoot.map((v,i)=>v-[end.last.x,end.last.y,end.last.z][i]))<.1,{last:end.last,worker:heavy.physics.lastFoot});
 await page.waitForTimeout(830);
 const settled=await status();
 const count=Object.values(settled.sound.contacts.counts).reduce((a,b)=>a+b,0)-1;
 ok('No repeated contact from a held snapshot',count===settled.physics.steps,{count,steps:settled.physics.steps});
 results.summary=await page.evaluate(()=>{__seen.flag=true;return __seen;});
 ok('No premature cue or unbounded sound nodes',
   !results.summary.trace.some(v=>v[3]&&v[0]<2.67)&&results.summary.peaks>1&&results.summary.peaks<=14&&
   !results.summary.err.length&&!settled.sound.error,{peak:results.summary.peaks,err:results.summary.err});
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().pose);
 const fresh=await status();
 ok('Full reset clears every timed event',!Object.values(fresh.sound.contacts.counts).some(Boolean)&&fresh.sound.contacts.live===0);
 ok('No page or graphics errors',!errors.length&&!fresh.stats.diff&&!fresh.log.length,{errors});
 console.log('PASS contact sound',checks.length,'checks');emit();
}
test().then(()=>{if(errors.length)process.exitCode=1}).catch(async e=>{errors.push(e.message);console.error(e);
 if(page){console.log(await page.evaluate(()=>document.getElementById('log')?.textContent).catch(()=>''));await snap('failure').catch(()=>{})}
 process.exitCode=1}).finally(async()=>{emit();await browser?.close();srv?.close()})
