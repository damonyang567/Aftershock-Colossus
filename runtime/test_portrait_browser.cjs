const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// node runtime/test_portrait_browser.cjs [output-directory] [2|100]
// Real keyboard and pointer inputs in an isolated browser profile, no audio capture.
const {once}=require('node:events');
const {createServer}=require('node:net');
function loadPlaywright(){
 try{return require('playwright')}catch{
  return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
 }
}
const {chromium}=loadPlaywright();
const dir=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../../Aftershock-QA','portrait-'+Date.now());
fs.mkdirSync(dir,{recursive:true});
const mapId=Number(process.argv[3]||2);
const report={mapId,cases:[],errors:[],shots:{},layout:[]};let b,p;
let srv;
const get=()=>p.evaluate(()=>__colossus.status());
const wait=(fn,arg,timeout=30000)=>p.waitForFunction(fn,arg,{polling:75,timeout});
const tap=k=>p.keyboard.press(k);
const hold=async(k,duration)=>{await p.keyboard.down(k);await p.waitForTimeout(duration);await p.keyboard.up(k)};
const screen=label=>p.screenshot({path:path.join(dir,label+'.png')});
const check=(label,ok,info={})=>{console.log(label,ok,info);report.cases.push({label,ok,info});assert.ok(ok,label)};

async function test(){
 const probe=createServer();
 probe.listen(0,'127.0.0.1');await once(probe,'listening');
 const port=probe.address().port;await new Promise(resolve=>probe.close(resolve));
 process.env.PORT=String(port);
 srv=(await import('./server.mjs')).server;
 if(!srv.listening)await once(srv,'listening');
 const executablePath=process.env.TEST_BROWSER||['C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
 b=await chromium.launch({executablePath,headless:true,chromiumSandbox:true,ignoreDefaultArgs:['--disable-gpu','--no-sandbox']});
 p=await b.newPage({viewport:{width:1280,height:800}});
 p.on('console',m=>{if(m.type()==='error'||m.type()==='warning')report.errors.push(m.text().slice(0,480))});
 p.on('pageerror',e=>{console.log('exception',e.message);report.errors.push(e.stack)});
 p.on('response',r=>{if(r.status()>=400)report.errors.push(r.status()+' '+r.url())});
 const response=await p.goto('http://127.0.0.1:'+port+'/runtime/index.html?map='+mapId);
 assert.equal(response.headers()['x-aftershock-edition'],'colossus-60m');
 await wait(()=>window.__colossus?.status().ready);
 await p.waitForTimeout(1050);

 const picture=async key=>{await p.waitForTimeout(195);const q=await get();report.shots[key]=q;await screen(key);return q};
 const toggle=async on=>{
   await tap('PageUp');
   await wait(on=>__colossus.status().portrait===on,on);
 };
 const button=p.locator('#portraitColossus');
 check('Hidden on foot',!await button.isVisible());
 await tap('i');await tap('PageUp');
 await wait(()=>__colossus.status().phase==='emerge');
 check('Cannot switch early',!await button.isVisible()&&!(await get()).portrait);
 await wait(()=>__colossus.status().phase==='active');
 await wait(()=>__colossus.status().physics.wave===1080);
 await hold('q',320);
 const original=await picture('00-follow');
 await toggle(true);
 const close=await picture('01-face');
 check('Face ahead of player',close.portrait&&!close.street&&!close.first&&close.zoom<12&&
    await button.getAttribute('aria-pressed')==='true'&&Math.abs(close.orbit)>2.5);
 const blocked=async()=>{
    return p.evaluate(()=>{
     const q=__colossus.status(),v=q.cam.map((t,i)=>q.eye[i]-t);
     return {dist:Math.hypot(...v),eye:q.eye,cam:q.cam,zoom:q.zoom};
    })
 };
 const initial=await blocked();
 check('Camera outside the face',initial.dist>6&&initial.dist<15,initial);
 await hold('e',260);
 const moved=await picture('02-side');
 check('Orbit independent of actor',Math.abs(moved.orbit-close.orbit)>.23&&Math.abs(moved.pose.yaw-close.pose.yaw)<.008);
 await p.mouse.move(604,355);await p.mouse.wheel(0,-140);
 await wait(()=>__colossus.status().zoom<11);
 const near=await picture('03-detail');
 check('Fine zoom stays outside the skull',near.zoom>=8.6&&(await blocked()).dist>4);
 await tap('Escape');await wait(()=>__colossus.status().paused);await tap('PageUp');
 check('Pause holds the lens',(await get()).portrait);
 await tap('Escape');await wait(()=>!__colossus.status().paused);
 await toggle(false);
 const back=await get();
 check('Previous orbit and distance restored',Math.abs(back.orbit-original.orbit)<.002&&Math.abs(back.zoom-original.zoom)<.001);
 await button.click();await wait(()=>__colossus.status().portrait);
 await p.keyboard.down('Space');
 await wait(()=>Math.abs(__colossus.status().pose.stomp)>.95);
 const stomp=await picture('04-brace');
 await p.keyboard.up('Space');
 await wait(()=>__colossus.status().physics.heavy>0);
 check('Held foot and head remain coupled',stomp.portrait&&Math.abs(stomp.pose.stomp)>.85&&(await get()).physics.heavy===1);
 await p.waitForTimeout(1130);
 await p.keyboard.down('Shift');await p.keyboard.down('w');
 await wait(()=>__colossus.status().pose.sprint>.78);
 const run=await picture('05-run');
 await p.keyboard.up('w');await p.keyboard.up('Shift');
 check('Running holds a front view',run.portrait&&Math.abs(run.orbit)>2.5&&Math.hypot(stomp.pose.x-run.pose.x,stomp.pose.z-run.pose.z)>1);
 await p.waitForTimeout(1100);
 await tap('c');await wait(()=>__colossus.status().first);
 const eye=await picture('06-first');
 check('First person clears the close view',!eye.portrait&&!eye.street&&eye.first);
 await toggle(true);await toggle(false);check('Return to eyes',(await get()).first);
 await tap('End');await wait(()=>!!__colossus.status().street);
 await toggle(true);await toggle(false);
 check('Return to street',!!(await get()).street);
 await toggle(true);await tap('Home');
 await wait(()=>!__colossus.status().portrait);
 const home=await picture('07-home');
 check('Home recovers a clean chase camera',!home.first&&!home.street&&home.zoom===81&&!home.orbit);
 await tap('n');await p.waitForTimeout(2250);
 await toggle(true);await picture('08-moon');
 for(const width of [1440,1100,1024,900,820,640,550,430,390,360,320]){
   await p.setViewportSize({width,height:width<720?804:812});
   await p.waitForTimeout(160);
   const d=await p.evaluate(()=>{
     const deck=document.querySelector('#shiftDeck'),r=deck.getBoundingClientRect();
     const buttons=[...document.querySelectorAll('#shiftActions button')].map(q=>q.getBoundingClientRect()).filter(q=>q.width>0);
     const left=Math.min(r.left,...buttons.map(b=>b.left)),right=Math.max(r.right,...buttons.map(b=>b.right));
     return {width:innerWidth,buttons:buttons.length,left,right,fit:deck.scrollWidth<=deck.clientWidth+1};
   });
   report.layout.push(d);
   if([1440,900,390,320].includes(width))await screen('deck-'+width);
 }
 check('Actions fit all viewports',report.layout.every(d=>d.buttons===4&&d.left>=0&&d.right<=d.width&&d.fit),report.layout.filter(d=>d.buttons!==4||d.left<0||d.right>d.width||!d.fit));
 await p.setViewportSize({width:1280,height:800});
 await button.click();await wait(()=>!__colossus.status().portrait);await button.click();
 await wait(()=>__colossus.status().portrait);
 await tap('i');await wait(()=>__colossus.status().phase==='human');
 const human=await get();
 check('Exit clears close mode and retains damage',!human.portrait&&!await button.isVisible()&&human.physics.heavy===1&&human.stats.diff===0);
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms);
 const restored=await get();check('Reset clears previous scene',!restored.portrait&&!restored.physics.heavy&&restored.zoom===81);
 check('No GPU or simulation failures',report.errors.length===0&&!(await p.locator('#log').textContent()).match(/FATAL|worker error|gpu error|step error|gpu lost/i),report.errors.slice());
}
test().catch(async e=>{console.error(e);report.errors.push(e.message);process.exitCode=1;
 if(p){report.failure=await get().catch(()=>null);report.log=await p.locator('#log').textContent().catch(()=>null);
 await screen('99-failure').catch(()=>{}); console.log(report.failure?.physics,report.failure?.cam,report.errors)}
}).finally(async()=>{fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(report,null,2));await b?.close();srv?.close()});
