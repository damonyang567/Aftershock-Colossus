const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// node runtime/test_grid_browser.cjs [output-directory] [2|100]
// Real keyboard and pointer inputs in an isolated browser profile, no audio capture.
const {once}=require('node:events');
const {createServer}=require('node:net');
function loadPlaywright(){
 try{return require('playwright')}catch{
  return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
 }
}
const {chromium}=loadPlaywright();
const dir=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../../Aftershock-QA','grid-'+Date.now());
fs.mkdirSync(dir,{recursive:true});
const mapId=Number(process.argv[3]||2);
const report={mapId,cases:[],errors:[],visits:[]};let b,p;
let srv;
const get=()=>p.evaluate(()=>__colossus.status());
const wait=(fn,arg,timeout=30000)=>p.waitForFunction(fn,arg,{polling:75,timeout});
const tap=k=>p.keyboard.press(k);
const hold=async(k,duration)=>{await p.keyboard.down(k);await p.waitForTimeout(duration);await p.keyboard.up(k)};
const screen=label=>p.screenshot({path:path.join(dir,label+'.png')});
const check=(label,ok,info={})=>{console.log(label,ok,info);report.cases.push({label,ok,info});assert.ok(ok,label)};
const height=(x,z)=>p.evaluate(([x,z])=>__colossus.ground(x,z),[x,z]);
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
 const plan=mapId===2?{width:492,depth:795,W:164,Z:265,lane:224}:{width:384,depth:384,W:128,Z:128,lane:128};
 const {width,depth,W,Z,lane}=plan;
 let q=await get();
 check('Playable footprint increased exactly ninefold',q.world.width===width&&q.world.depth===depth&&
   q.world.width*q.world.depth===9*W*Z,q.world);
 check('All districts have real building frames',q.physics.sectorFrames.length===9&&q.physics.sectorFrames.every(k=>k>=4),q.physics.sectorFrames);
 check('GPU visibility pass active',(await p.locator('#log').textContent()).includes('District visibility / indirect draws enabled'));
 const drive=async(key,fn,args,delay=22000)=>{
   await p.keyboard.down(key);try{await wait(fn,args,delay)}finally{await p.keyboard.up(key)}
 };
 async function move(x,z){
   for(let t=0;t<8;t++){
     const st=await get();
     const [u,,v]=st.cam,yaw=st.look[0],si=Math.sin(yaw),co=Math.cos(yaw);
     const dx=x-u,dz=z-v,forward=dx*si+dz*co,right=-dx*co+dz*si;
     if(Math.hypot(dx,dz)<2.8)return;
     const f=Math.abs(forward)>Math.abs(right);
     const along=f?forward:right,sign=Math.sign(along),a=sign*(f?si:-co),b=sign*(f?co:si);
     const fast=Math.abs(along)>15;
     if(fast)await p.keyboard.down('Shift');
     try{
       await drive(f?(sign>0?'w':'s'):(sign>0?'d':'a'),
         ([x,z,a,b,e])=>{const pos=__colossus.status().cam;return (x-pos[0])*a+(z-pos[2])*b<e},
         [x,z,a,b,fast?3.4:1.05]);
     }finally{if(fast)await p.keyboard.up('Shift');}
   }
 }
 async function visit(mark){
   const st=await get();
   const tag=await p.locator('#districtId').textContent();
   const pos=[...st.cam],x=pos[0],z=pos[2];
   const ground=await height(x,z);
   console.log(mark,tag,pos.map(x=>x.toFixed(1)),ground);
   report.visits.push({mark,tag,pos,ground,sector:st.world.sector});
   assert.equal(tag,mark);
   assert.ok(Number.isFinite(ground)&&ground> -1);
 }
 await visit('B2');
 await tap('f');await wait(()=>__colossus.status().fly);
 await p.keyboard.down('Shift');
 try{await drive('Space',()=>__colossus.status().cam[1]>79);}finally{await p.keyboard.up('Shift')}
 const route=[['B1',-lane,0],['C1',-lane,Z],['C2',0,Z],['C3',lane,Z],['B3',lane,0],
    ['A3',lane,-Z],['A2',0,-Z],['A1',-lane,mapId===2?-308:-128]];
 for(const [label,x,z] of route){
   await move(x,z);
   await visit(label);
   if(['C3','A1','B1'].includes(label)){
     await drive('ArrowDown',()=>__colossus.status().look[1]<-.59);
     await screen(label+'-sky');
     await drive('ArrowUp',()=>__colossus.status().look[1]>-.012);
   }
 }
 check('Reached every sector with standard flight controls',new Set(report.visits.map(v=>v.sector)).size===9);
 const before=await get();
 await tap('f');await wait(()=>!__colossus.status().fly);await p.waitForTimeout(250);
 const site=await get();
 check('End flight in the outer district without teleporting',site.world.sector===0&&site.cam[1]<3&&Math.hypot(before.cam[0]-site.cam[0],before.cam[2]-site.cam[2])<.01,{cam:site.cam});
 await screen('A1-landed');
 await tap('i');await wait(()=>__colossus.status().phase==='emerge');
 await wait(()=>__colossus.status().time>3.1);await screen('A1-detonation');
 await wait(()=>__colossus.status().phase==='active'&&__colossus.status().physics.wave===1080,null,60000);
 const ash=await get(),event=ash.physics;
 report.detonation=ash;
 const centre=await height(site.cam[0],site.cam[2]);
 check('Blast at actual outer district position',Math.hypot(event.lastBlast[0]-site.cam[0],event.lastBlast[2]-site.cam[2])<.1&&centre<-13,{centre,blast:event.lastBlast});
 check('Blast crossed every sector',ash.radius===1080&&event.sectorHits.every(v=>v>0)&&event.structuralReach>(mapId===2?770:315),
   {hits:event.sectorHits,reach:event.structuralReach,frames:event.structures,posts:event.postLosses,thrown:event.blastPushed});
 check('All nine districts lost real structural volume',event.damage.length===9&&event.damage.every(v=>v>0&&v<=100),event.damage);
 check('Passing shock front launches parked cars',event.carsThrown>0&&event.blastPushed>=event.carsThrown,{cars:event.carsThrown,pushed:event.blastPushed});
 check('Slow motion and one music playback survived extension',ash.music.ready&&ash.music.playing&&ash.music.starts===1&&ash.music.rate===1&&ash.wallTime>=9.09&&ash.wallTime<9.7,{music:ash.music.position,time:ash.wallTime});
 await screen('A1-giant');
 await drive('ArrowLeft',()=>__colossus.status().pose.yaw>6.28);
 await p.keyboard.down('Shift');
 try{await drive('w',z=>__colossus.status().pose.z>z,-Z/2+16,50000)}finally{await p.keyboard.up('Shift')}
 await p.waitForTimeout(640);
 q=await get();
 check('Giant crossed a seam on foot',q.world.sector>=3&&q.physics.steps>2&&q.physics.groundCells>event.groundCells,
   {x:q.pose.x,z:q.pose.z,steps:q.physics.steps,body:q.physics.bodyStructure,sector:q.world.sector});
 await screen('B-crossing');
 // The larger blast can clear the whole road beyond a sector seam.
 // Aim at a real standing building, selected from the live collision grid.
 if(!q.physics.bodyStructure){
   const goal=await p.evaluate(()=>{
     const c=__colossus.status(),g=c.pose;
     let chosen=null,nearest=Infinity;
     const span=c.map===2?208:176;
     for(let x=-span;x<=span;x+=32)for(let z=-176;z<=176;z+=32){
       if(Math.abs(x)<64&&Math.abs(z)<64)continue;
       const d=Math.hypot(x-g.x,z-g.z);
       if(d<14||d>=nearest)continue;
       const roof=__colossus.ground(x,z,112);
       if(roof>6){chosen={x,z,roof,d};nearest=d;}
     }
     return chosen;
   });
   assert.ok(goal,'No surviving outer structure was found');
   const dx=goal.x-q.pose.x,dz=goal.z-q.pose.z;
   const yaw=Math.atan2(dx,dz),delta=Math.atan2(Math.sin(yaw-q.pose.yaw),Math.cos(yaw-q.pose.yaw));
   if(Math.abs(delta)>.12){
     const sign=Math.sign(delta);
     await drive(sign>0?'ArrowLeft':'ArrowRight',([heading,sign])=>sign*(__colossus.status().pose.yaw-heading)>=-.1,[q.pose.yaw+delta,sign]);
   }
   await p.keyboard.down('Shift');
   try{await drive('w',([x,z,u,v])=>{
     const s=__colossus.status();
     return s.physics.bodyStructure>0 || (x-s.pose.x)*u+(z-s.pose.z)*v< -4;
   },[goal.x,goal.z,dx/goal.d,dz/goal.d],27000)}finally{await p.keyboard.up('Shift')}
   await p.waitForTimeout(1000);
   report.target=goal;
   console.log('Live collision target',goal);
   await screen('B-body');
 }
 await tap('Space');await wait(()=>__colossus.status().physics.heavy>=1);
 await p.waitForTimeout(600);q=await get();
 const [fx,fy,fz]=q.physics.lastFoot,low=await height(fx,fz);
 check('Outer district stomp lowered collision surface',low<fy-.75,{fx,fy,fz,low});
 check('Outer buildings damaged by charge and body',q.physics.bodyStructure>0,{hits:q.physics.bodyStructure,ram:q.physics.ramHits});
 await screen('B-stomp');
 await tap('c');await wait(()=>__colossus.status().first);
 await drive('ArrowDown',()=>__colossus.status().look[1]<-1.47);
 await screen('B-look-down');
 await tap('i');await wait(()=>__colossus.status().phase==='human');
 const human=await get();report.after=human;
 check('Exit remains in current sector and preserves terrain',human.world.sector===q.world.sector&&human.stats.diff===0&&human.physics.transforms===1&&human.physics.heavy===1,{diff:human.stats.diff,pos:human.cam});
 await tap('x');await wait(()=>__colossus.status().ready&&!__colossus.status().physics.transforms);
 const restored=await get();
 check('Full reset restores all districts',restored.world.sector===4&&restored.physics.sectorHits.every(n=>!n)&&restored.physics.damage.every(n=>!n)&&!(restored.physics.groundCells)&&Math.abs(await height(site.cam[0],site.cam[2]))<.3);
 check('No GPU or simulation failures',report.errors.length===0&&!(await p.locator('#log').textContent()).match(/FATAL|worker error|gpu error|step error|gpu lost/i),report.errors.slice());
}
test().catch(async e=>{console.error(e);report.errors.push(e.message);process.exitCode=1;
 if(p){report.failure=await get().catch(()=>null);report.log=await p.locator('#log').textContent().catch(()=>null);
 await screen('99-failure').catch(()=>{}); console.log(report.failure?.physics,report.failure?.cam,report.errors)}
}).finally(async()=>{fs.writeFileSync(path.join(dir,'result.json'),JSON.stringify(report,null,2));await b?.close();srv?.close()});
