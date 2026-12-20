// node runtime/test_observer_map_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/observer-map-'+Date.now()));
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

 await tap('i');await wait(()=>__colossus.status().phase==='charge');
 await tap('End');await wait(()=>__colossus.status().curb,2000);
 await tap('F2');await wait(()=>__colossus.status().guide.open,1500);
 await page.locator('#atlasReport').click();
 const opening=await snap('01-corner');
 const pixels=await page.evaluate(()=>{
   const q=__colossus.status(),a=q.guide,observer=a.observer;
   const m=document.querySelector('#atlasCanvas'),d=document.querySelector('#districtDiagram');
   function count(c,x,y,r){
      const g=c.getContext('2d'),p=g.getImageData(Math.round(x-r),Math.round(y-r),2*r,2*r).data;
      let n=0;for(let i=0;i<p.length;i+=4)if(p[i]>=92&&p[i]<127&&p[i+1]>189&&p[i+2]>243)n++;
      return n;
   }
   const up=m.width/m.getBoundingClientRect().width;
   const large=count(m,m.width/2+(observer[0]-a.x)*a.scale*up,m.height/2+up+(observer[2]-a.z)*a.scale*up,13);
   const small=count(d,d.width*(.5+observer[0]/q.world.width),d.height*(.5+observer[2]/q.world.depth),9);
   return {large,small,visible:!document.querySelector('#atlasObserver').hidden};
 });
 ok('Observer glyphs occupy the projected curb on both maps',pixels.large>=5&&pixels.small>=10&&pixels.visible,pixels);
 ok('Body and observation point remain separate',opening.guide.observer.every((x,i)=>Math.abs(x-opening.cam[i])<.01)&&
   Math.hypot(opening.origin[0]-opening.cam[0],opening.origin[2]-opening.cam[2])>80);
 if(args.includes('--air')){
   await wait(()=>{const q=__colossus.status();return q.phase==='emerge'&&q.physics.wave>0&&q.physics.wave<Math.abs(q.origin[1]);},5000);
   const high=await snap('02-above');
   ok('Elevated sphere does not paint an early street ring',high.guide.ring===0&&high.physics.wave<high.origin[1],
      {wave:high.physics.wave,alt:high.origin[1],ring:high.guide.ring});
 }
 await wait(()=>__colossus.status().guide.ring>106,6500);
 const hit=await snap('03-front');
 ok('Displayed radius follows the intersection with the street',Math.abs(Math.hypot(hit.guide.ring,hit.origin[1])-hit.physics.wave)<.001,
  {radius:hit.physics.wave,altitude:hit.origin[1],flat:hit.guide.ring});
 await wait(()=>__colossus.status().phase==='active',20000);
 await page.waitForTimeout(630);const point=await snap('04-after');
 const note=await page.locator('#atlasNote').textContent();
 ok('Report distinguishes events from people',note.includes('二次受击 '+point.physics.crowd.secondary+' 次')&&note.includes('推迟起身'),{note});
 for(const width of [390,760,1280]){
   await page.setViewportSize({width,height:width===390?844:800});await page.waitForTimeout(360);
   const sizes=await page.evaluate(()=>{
     const bar=document.querySelector('.atlasLegend'),deck=document.getElementById('atlasSheet'),note=document.getElementById('atlasNote');
     return {legend:bar.scrollWidth-bar.clientWidth,deck:deck.scrollWidth-deck.clientWidth,document:document.documentElement.scrollWidth-innerWidth,
       words:note.scrollWidth-note.clientWidth};
   });
   await snap('05-size-'+width);
   ok('No horizontal overflow at '+width,Object.values(sizes).every(v=>v<=1),sizes);
 }
 await tap('End');await wait(()=>!__colossus.status().guide.open&&!__colossus.status().street,3000);
 const off=await snap('06-back');
 ok('Leaving street view clears the remote observer',!off.guide.observer&&off.physics.wave===1080&&off.stats.diff===0);
 await tap('F2');await wait(()=>__colossus.status().guide.open);
 ok('Legend returns to normal after switching back',await page.locator('#atlasObserver').isHidden());
 await tap('F2');await wait(()=>!__colossus.status().guide.open);
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms,50000);
 const reset=await status();
 ok('Reset clears both wave and viewpoint',!reset.guide.observer&&!reset.guide.ring&&!reset.log.length&&!errors.length);
 console.log('PASS map observer',checks.length,'checks');

}
test().then(()=>{if(errors.length)process.exitCode=1}).catch(async e=>{errors.push(e.message);console.error(e);
 if(page){console.log(await page.evaluate(()=>document.getElementById('log')?.textContent).catch(()=>''));await snap('failure').catch(()=>{})}
 process.exitCode=1}).finally(async()=>{emit();await browser?.close();srv?.close()})
