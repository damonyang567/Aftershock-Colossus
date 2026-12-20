// node runtime/test_atlas_browser.cjs [output directory] [2 or 100] [--live]
// Replay actual input in a fresh browser without altering the game modules.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/atlas-'+Date.now()));
fs.mkdirSync(dir,{recursive:true});
let srv,b,p;
const report={live,id,checks:[],errors:[],shots:{}};
const emit=()=>fs.writeFileSync(path.join(dir,'check.json'),JSON.stringify(report,null,2));
const wait=(fn,arg,timeout=50000)=>p.waitForFunction(fn,arg,{timeout,polling:36});
const tap=k=>p.keyboard.press(k);
const hold=async(k,fn,arg)=>{await p.keyboard.down(k);try{await wait(fn,arg)}finally{await p.keyboard.up(k)}};
const get=()=>p.evaluate(()=>window.__colossus.status());
const check=(name,value,detail={})=>{
 console.log(name,!!value,JSON.stringify(detail));report.checks.push({name,ok:!!value,detail});emit();assert.ok(value,name)
};

const snap=async name=>{
 const q=await get();
 const info=await p.evaluate(()=>{
   const rect=id=>{const r=document.getElementById(id).getBoundingClientRect();return [r.x,r.y,r.width,r.height];};
   return {sheet:rect('atlasSheet'),view:rect('atlasCanvas'),nav:rect('navChip'),district:rect('cityChart'),
     overlay:document.getElementById('atlasPanel').hidden,
     name:document.getElementById('atlasName').textContent,
     focus:document.activeElement.id,
     legend:[...document.querySelectorAll('#atlasList button')].map(el=>el.innerText),
     label:document.getElementById('navDistance').textContent,
     radar:document.getElementById('districtData').textContent};
 });
 report.shots[name]={q,info};emit();
 await p.screenshot({path:path.join(dir,name+'.png')});
 return {q,info};
};
const click=sel=>p.locator(sel).click({timeout:6500});
const opened=()=>wait(()=>__colossus.status().guide.open);
const closed=()=>wait(()=>!__colossus.status().guide.open);
const settle=()=>p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r()))));
const fit=(r,w,h)=>r[0]>=0&&r[1]>=0&&r[2]>0&&r[3]>0&&r[0]+r[2]<=w+.51&&r[1]+r[3]<=h+.51;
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
 p=await b.newPage({viewport:{width:1440,height:900}});
 p.on('console',m=>{if(['warning','error'].includes(m.type()))report.errors.push(m.text().slice(0,420))});
 p.on('pageerror',e=>report.errors.push(e.message));p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())});
 const response=await p.goto('http://127.0.0.1:'+port+'/runtime/index.html?map='+id);
 assert.equal(response.headers()['x-aftershock-edition'],'colossus-60m');
 await wait(()=>window.__colossus?.status().ready&&__colossus.renderStats().people?.visible);

 await settle();const base=await snap('01-start');
 check('Supported map and clickable diagram',base.q.map===id&&base.q.guide?.pin===null&&base.info.overlay&&!base.q.paused&&fit(base.info.district,1440,900));
 await click('#districtDiagram');await opened();
 const first=await snap('02-guide');
 check('Nine unique populated destinations',!first.info.overlay&&first.info.focus==='atlasPanel'&&first.info.legend.length===9&&new Set(first.info.legend).size===9&&first.info.legend.every(s=>/\d+ 人/.test(s)));
 await tap('Enter');await tap('Tab');
 const keys=await get();
 check('Tab and Enter reserved for the open map',keys.guide.open&&(await p.evaluate(()=>document.activeElement.id==='atlasClose'))&&
   keys.stats.removed===0&&keys.stats.burnt===0&&keys.stats.fallen===0&&Math.abs(keys.stats.kg)<1e-6);
 await tap('Tab');await tap('Enter');await closed();
 check('Keyboard chooses a destination without firing',(await get()).guide.pin?.zone===0&&(await get()).physics.transforms===0);
 await click('#atlasToggle');await opened();
 await p.locator('#atlasList button').nth(2).click({timeout:5000});await closed();
 const pin=await snap('03-heading');
 check('Marker points to the selected district',pin.q.guide.pin?.zone===2&&pin.q.guide.pin?.name==='棱镜大厦'&&pin.info.label.includes('A3')&&
   pin.info.nav[1]>pin.info.district[1]+pin.info.district[3]&&fit(pin.info.nav,1440,900),{nav:pin.info.nav,label:pin.info.label});
 await tap('F2');await opened();await snap('04-route');
 await click('#atlasHere');await settle();
 const zoomed=await snap('04a-street');
 check('Recentering shows the actual street without moving the player',zoomed.q.guide.zoom>=3&&
   Math.abs(zoomed.q.guide.x-zoomed.q.cam[0])<.3&&Math.abs(zoomed.q.guide.z-zoomed.q.cam[2])<.3);
 const r=await p.locator('#atlasCanvas').boundingBox();
 // Chromium wheel events are delivered at integer client coordinates even
 // when the canvas sits at a fractional CSS pixel.
 const u=Math.round(r.x+r.width/2+22),v=Math.round(r.y+r.height/2+38);
 await p.mouse.move(u,v);await p.mouse.wheel(0,-150);
 await wait(()=>__colossus.status().guide.zoom>4);
 const z=(await get()).guide;
 const anchor=f=>[f.x+(u-r.x-r.width/2)/f.scale,f.z+(v-r.y-r.height/2-1)/f.scale];
 check('Wheel keeps the street under the pointer',anchor(z).every((n,j)=>Math.abs(n-anchor(zoomed.q.guide)[j])<.001),
    {before:anchor(zoomed.q.guide),after:anchor(z)});
 await p.mouse.down();await p.mouse.move(u-45,v-32,{steps:6});await p.mouse.up();await settle();
 const drag=(await get()).guide;
 check('Dragging pans without creating another marker',drag.open&&drag.pin.zone===2&&drag.x>z.x+3&&drag.z>z.z+2);
 await tap('0');await settle();
 check('Digit zero restores overview',Math.abs((await get()).guide.zoom-1)<1e-5);
 await click('#atlasReport');await settle();await p.waitForTimeout(144);
 const before=await snap('04b-city');
 check('Street report starts clean',before.q.guide.report&&await p.locator('#atlasLatest').isDisabled()&&
   +(await p.locator('#atlasTotal').textContent())===before.q.physics.crowd.total);
 await click('#atlasLandmarks');
 await tap('Backspace');check('Clear without closing',!(await get()).guide.pin&&(await get()).guide.open);
 const cr=await p.locator('#atlasCanvas').boundingBox();
 await p.mouse.click(cr.x+cr.width*.5-16,cr.y+cr.height*.5+53);await closed();
 check('Clicking an unoccupied point creates a map pin',(await get()).guide.pin?.index===-1,(await get()).guide);
 await tap('F2');await opened();await click('#unpinCity');await tap('Escape');await closed();
 check('Escape closes only the guide',!(await get()).guide.pin&&!(await get()).paused);
 await tap('F2');await opened();await tap('9');await closed();
 check('1 to 9 selection',(await get()).guide.pin?.zone===8);
 await tap('F2');await opened();
 for(const [width,height] of [[1024,650],[390,844],[1440,900]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(285);
   const a=await snap('05-'+width);
   check('Map fits '+width+' x '+height,fit(a.info.sheet,width,height)&&fit(a.info.view,width,height)&&a.info.view[2]>120&&a.info.view[3]>150&&a.q.guide.pin?.zone===8,{rect:a.info.sheet,view:a.info.view});
 }
 const at=(await get()).cam;
 await hold('w',v=>Math.hypot(__colossus.status().cam[0]-v[0],__colossus.status().cam[2]-v[2])>1.25,at);
 check('Movement closes map and resumes play',!(await get()).guide.open&&!(await get()).paused);
 await tap('i');await wait(()=>__colossus.status().phase==='charge');
 await tap('F2');await opened();
 await wait(()=>__colossus.status().physics.wave>92);
 const wave=await snap('06-pressure');
 check('Time stays live with a visible shock front',wave.q.guide.open&&wave.q.physics.transforms===1&&wave.q.physics.crowd.affected>0,{wave:wave.q.physics.wave});
 await wait(()=>__colossus.status().phase==='active'&&__colossus.status().physics.wave===1080,null,80000);
 await p.waitForTimeout(550);
 const down=await snap('07-damage');
 check('Overhead view reports actual damage',down.info.legend.some(t=>/受损|已坍塌/.test(t))&&down.q.physics.damage.every(d=>d>0)&&down.q.stats.diff===0,{loss:down.q.physics.damage});
 await click('#atlasReport');await p.waitForTimeout(320);await snap('07a-events');
 const reportCount=await p.locator('#atlasCauses b').allTextContents();
 check('Impact report counts the worker events',+reportCount[0]===(await get()).physics.crowd.hits.wave&&+reportCount[0]>0);
 await click('#atlasLatest');await settle();
 const here=await snap('07b-event');
 check('Event location retains the previous waypoint',here.q.guide.zoom===4.5&&here.q.guide.pin.zone===8);
 await click('#atlasHere');await tap('Escape');await closed();await tap('Space');
 await wait(()=>__colossus.status().physics.heavy===1);
 await tap('F2');await opened();await p.waitForTimeout(370);
 const footprint=await snap('07c-sole');
 check('Deformed road depth reaches the live map in metres',footprint.q.guide.deepest>=13.7&&footprint.q.guide.deepest<=17.7,
    {depth:footprint.q.guide.deepest});
 const fp=await p.locator('#atlasCanvas').boundingBox();
 await p.mouse.move(fp.x+fp.width/2,fp.y+fp.height/2+1);await p.waitForTimeout(200);
 check('Pointing at the crater shows its height',/标高/.test(await p.locator('#atlasPlace').textContent()));
 const widths=await p.locator('#atlasCauses > div').evaluateAll(els=>els.map(el=>[Number(el.querySelector('b').textContent),el.querySelector('em').getBoundingClientRect().width]));
 check('Zero event bars stay empty',widths.some(a=>a[0]===0)&&widths.every(([n,w])=>n>0?w>0:w===0),widths);
 await tap('0');await p.waitForTimeout(180);await snap('07d-overview');
 check('Actual heavy step appears on the map',footprint.q.guide.prints>=1&&footprint.q.guide.report);
 await tap('c');await closed();await settle();
 check('The camera shortcut dismisses the overlay and keeps the pin',(await get()).first&&(await get()).guide.pin?.zone===8);
 await tap('c');await tap('x');
 await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms);
 await settle();
 const restore=await snap('08-clean');
 check('Reset clears trails, report and elevations',!restore.q.guide.deepest&&!restore.q.guide.prints&&!restore.q.guide.report&&restore.q.guide.zoom===1);
 check('X clears pin and restores all blocks',!restore.q.guide.pin&&restore.q.physics.damage.every(d=>d===0)&&restore.q.physics.crowd.affected===0);
 await tap('F2');await opened();await tap('1');await closed();
 const other=id===2?100:2;
 await p.locator('#mapSelect').selectOption(String(other));
 await wait(id=>__colossus.status().map===id&&__colossus.status().ready&&!__colossus.status().pose,other);
 await settle();await tap('F2');await opened();
 const switched=await snap('09-switch');
 check('Changing maps rebuilds the nine destinations',switched.info.name===(other===100?'TWIN SPIRES':'MERIDIAN')&&!switched.q.guide.pin&&switched.info.legend[4].includes(other===100?'中央北塔':'子午线酒店'));
 await click('#atlasClose');await closed();await tap('Escape');await wait(()=>__colossus.status().paused);
 check('Pause still works after mapping',(await get()).paused);
 await tap('Escape');
 const bad=(await p.locator('#log').textContent()).split('\n').filter(l=>/fatal|gpu error|step error|worker error|device lost/i.test(l));
 check('No worker, shader or page errors',!report.errors.length&&!bad.length,{bad,errors:report.errors});
}
test().catch(async e=>{
 console.error(e);report.errors.push(e.message);
 await snap('failure').catch(()=>{});process.exitCode=1;
}).finally(async()=>{emit();await b?.close();srv?.close()});
