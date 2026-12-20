// node runtime/test_people_browser.cjs [output directory] [2 or 100] [--live]
// Local keyboard test. The observer only reads the game's own snapshots.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const args=process.argv.slice(2),live=args.includes('--live'),id=Number(args[1]||2);
const dir=path.resolve(args[0]||path.join(__dirname,'../../Aftershock-QA/people-'+Date.now()));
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
 const q=await p.evaluate(()=>({...window.__colossus.status(),fps:+document.querySelector('#stFps').textContent,
   render:window.__colossus.renderStats(),peaks:{...window.peopleQA.high},peopleLabel:document.getElementById('streetStatus').textContent}));
 report.shots[name]=q;emit();await p.screenshot({path:path.join(dir,name+'.png')});
 return q;
};
const dur=async(key,sec)=>hold(key,at=>__colossus.status().time>=at,(await get()).time+sec);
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
 await p.evaluate(async()=>{
  const {state:s}=await import('../aftershock-src/state.js');
  const high={air:0,down:0,run:0,near:0,visible:0,ticks:0,errors:0,frames:0,seenAir:0};
  let tick=-1,base=null,moved=0;
  const sample=()=>{
   const q=__colossus.status(),c=q.physics?.crowd,w=s.status?.streetPeople,r=__colossus.renderStats().people;
   if(w&&c){
     high.frames++;
     if(tick!==w.tick){
       high.ticks++;tick=w.tick;
       if(!base)base=w.data.slice();
       let d=0;
       for(let j=0;j<w.data.length;j+=16){
        if(!Number.isFinite(w.data[j]+w.data[j+1]+w.data[j+2]+w.data[j+3]))high.errors++;
        if(Math.hypot(w.data[j]-base[j],w.data[j+2]-base[j+2])>.64)d++;
       }
       moved=Math.max(moved,d);
     }
     high.air=Math.max(high.air,c.states[4]);high.down=Math.max(high.down,c.states[5]);
     high.run=Math.max(high.run,r.running);high.near=Math.max(high.near,r.near);
     high.visible=Math.max(high.visible,r.visible);high.seenAir=Math.max(high.seenAir,r.flying);
   }
   requestAnimationFrame(sample);
  };
  window.peopleQA={high,read:()=>({tick,moved,first:Array.from(s.status.streetPeople.data.slice(0,5))})};sample();
 });
 const total=id===2?288:192;
 const one=await snap('01-sidewalk');
 check('Spawn in all districts',one.physics.crowd.total===total&&one.physics.crowd.initial.every(v=>v>=20),one.physics.crowd.initial);
 const hud=await p.evaluate(()=>{const a=document.getElementById('cityChart').getBoundingClientRect();
  return ['districtDiagram','districtData','streetStatus'].every(id=>{
    const r=document.getElementById(id).getBoundingClientRect();return r.width>0&&r.left>=a.left&&r.right<=a.right&&r.bottom<a.bottom;
  })});
 check('District diagram and counts fit their panel',hud,{label:one.peopleLabel});
 await wait(n=>window.peopleQA.read().moved>n,total*.65);
 const street=await snap('02-alive');
 check('Near and distant outfits are drawn',street.peaks.near>=2&&street.peaks.visible>=6&&street.physics.crowd.affected===0,street.peaks);
 await tap('Escape');await wait(()=>__colossus.status().paused);
 await p.waitForTimeout(450);
 const before=await p.evaluate(()=>peopleQA.read());
 await p.waitForTimeout(520);
 const after=await p.evaluate(()=>peopleQA.read());
 check('Pause keeps pedestrians in place',before.tick===after.tick&&before.first.join(',')===after.first.join(','),{before,after});
 await tap('Escape');await wait(()=>!__colossus.status().paused);
 await tap('i');await wait(()=>__colossus.status().time>.95);
 const charge=await snap('03-escape');
 check('Nearby crowd sees the warning before the blast',charge.physics.crowd.warned===1&&charge.physics.crowd.fleeing>10&&!charge.physics.transforms&&charge.peaks.run>0,
  {fleeing:charge.physics.crowd.fleeing,drawn:charge.peaks.run});
 await wait(()=>__colossus.status().physics.crowd.hits.wave>0);
 await snap('04-flash');await wait(()=>__colossus.status().time>3.28);
 const stage=await snap('05-pressure');
 check('Volumetric pass ran for the burst',stage.render.plume.count>1&&stage.render.plume.shown&&
   stage.render.plume.w<=704&&stage.render.plume.h<=480,stage.render.plume);
 await wait(()=>__colossus.status().time>4.48);
 const emerging=await snap('06-emergence');
 check('Knees bend as the giant emerges',emerging.pose.unfold>0&&emerging.growth>.35&&emerging.pose.unfold<=1,
   {kneeBend:emerging.pose.unfold,height:emerging.growth*emerging.height});
 await wait(()=>{const q=__colossus.status();return q.phase==='active'&&q.physics.wave===1080});
 const q=await snap('07-active');
 check('Wave reaches the pedestrians and damages all wards',q.physics.crowd.hits.wave>12&&q.physics.sectorHits.every(v=>v>0)&&q.peaks.air>5&&q.peaks.down>5,q.peaks);
 await tap('c');await hold('ArrowDown',()=>__colossus.status().look[1]<-1.455);
 const foot=await snap('08-eyes');
 check('First person can look down at the feet',foot.first&&foot.look[1]<-1.45&&foot.feet.length===2&&foot.height===60);
 await tap('c');await tap('Home');await dur('q',1.826);await snap('09-front');
 await p.mouse.move(600,386);
 for(let j=0;j<12;j++)await p.mouse.wheel(0,-168);
 await p.waitForTimeout(380);await snap('10-close');
 await tap('Home');await dur('a',1.5);
 const side=await snap('11-strafe');
 const dist=Math.hypot(...side.feet[0].center.map((v,i)=>v-side.feet[1].center[i]));
 check('Strafing takes a real step with separate feet',dist>5.7&&side.physics.steps>0,{separation:dist,stamps:side.physics.steps});
 await p.waitForTimeout(1120);
 const settled=await get();await dur('ArrowLeft',.87);await p.waitForTimeout(760);
 const turned=await get();
 check('Turn plants feet without moving the centre',Math.hypot(turned.pose.x-settled.pose.x,turned.pose.z-settled.pose.z)<.1&&
   turned.physics.steps>settled.physics.steps,{before:settled.physics.steps,after:turned.physics.steps});
 await p.keyboard.down('Space');
 await wait(()=>Math.abs(__colossus.status().pose.stomp)>.96);
 const raised=await snap('12-lift');await p.keyboard.up('Space');
 const footID=raised.pose.stomp>0?1:0;
 await wait(()=>__colossus.status().physics.heavy>0);
 const land=await snap('13-stomp');
 const hit=land.physics.lastFoot;
 const miss=Math.hypot(hit[0]-raised.feet[footID].center[0],hit[2]-raised.feet[footID].center[2]);
 check('Lifted foot lands near its projected target',miss<1.65&&land.physics.heavy===1,{miss,hit});
 await p.waitForTimeout(740);
 await p.keyboard.down('Shift');try{await dur('w',3.85)}finally{await p.keyboard.up('Shift')}
 const run=await snap('14-charge');
 check('Steam and impact particles respect the frame budget',run.render.wave.dropped===0&&run.render.wave.max>750&&
   run.render.wave.max<2304&&!run.render.plume.shown&&run.pose.unfold===0,
   {volume:run.render.plume,particles:run.render.wave,contacts:run.render.effects});
 check('Heavy step, walking and running preserve volume',run.physics.steps>land.physics.steps+2&&run.stats.diff===0&&
   run.physics.crowd.recovered>0&&run.peaks.errors===0,{steps:run.physics.steps,people:run.physics.crowd.hits,diff:run.stats.diff});
 await tap('i');await wait(()=>__colossus.status().phase==='human');
 const leave=await snap('15-street');
 check('Returning to human mode preserves the crowd',leave.physics.crowd.hits.wave===run.physics.crowd.hits.wave);
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms);
 await p.waitForTimeout(620);const clean=await snap('16-reset');
 check('City reset restores all residents',!clean.physics.crowd.affected&&!clean.physics.crowd.warned&&clean.physics.crowd.present===total);
 const bad=(await p.locator('#log').textContent()).split('\n').filter(l=>/fatal|gpu error|step error|worker error|device lost/i.test(l));
 check('No worker, shader or page errors',!report.errors.length&&!bad.length,{bad,errors:report.errors});
}
test().catch(async e=>{
 console.error(e);report.errors.push(e.message);
 await snap('failure').catch(()=>{});process.exitCode=1;
}).finally(async()=>{emit();await b?.close();srv?.close()});
