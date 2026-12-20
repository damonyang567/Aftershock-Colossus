const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
// node runtime/test_sound_browser.cjs [output-directory]
// Real keyboard and pointer inputs in an isolated browser profile, no audio capture.
const {once}=require('node:events');
const {createServer}=require('node:net');
function loadPlaywright(){
 try{return require('playwright')}catch{
  return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
 }
}
const {chromium}=loadPlaywright();
const dir=process.argv[2]?path.resolve(process.argv[2]):path.resolve(__dirname,'../../Aftershock-QA','browser-'+Date.now());
fs.mkdirSync(dir,{recursive:true});
const report={cases:[],errors:[]};let b,p;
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
 // QA-only meters are installed on a parallel branch at each output.
 // Store scalars only. No waveform data leaves the audio context probe.
 await p.addInitScript(()=>{
    window.finalOutputs=[];
    const connect=AudioNode.prototype.connect;
    AudioNode.prototype.connect=function(dest,...rest){
      const out=connect.call(this,dest,...rest);
      if(dest instanceof AudioDestinationNode&&!finalOutputs.some(a=>a.node===this)){
        const meter=this.context.createAnalyser();meter.fftSize=2048;
        connect.call(this,meter);
        finalOutputs.push({node:this,meter});
      }
      return out;
    };
    window.meterTotals=async length=>{
      const start=performance.now(),data=new Float32Array(2048),rows=[];
      do{
        for(const [i,a] of finalOutputs.entries()){
          const ctx=a.node.context;
          const q=rows[i]??={kind:a.node.constructor.name,peak:0,total:0,frames:0,state:ctx.state};
          a.meter.getFloatTimeDomainData(data);
          let sum=0;
          for(const v of data){q.peak=Math.max(q.peak,Math.abs(v));sum+=v*v;}
          q.frames++;q.total+=sum/data.length;
        }
        await new Promise(r=>setTimeout(r,14));
      }while(performance.now()-start<length);
      return rows.map(({kind,frames,state,peak,total})=>({kind,peak,frames,state,rms:Math.sqrt(total/frames)}));
    };
 });
 const response=await p.goto('http://127.0.0.1:'+port+'/runtime/index.html?map=100');
 assert.equal(response.headers()['x-aftershock-edition'],'colossus-60m');
 await wait(()=>window.__colossus?.status().ready);
 await p.waitForTimeout(480);
 const sound=async(name,n=490,after=210)=>{
    await p.waitForTimeout(after);
    const rows=await p.evaluate(ms=>window.meterTotals(ms),n);
    const state=await get();
    const q={rows,phase:state.phase,menu:state.paused,clock:state.wallTime,sound:state.sound,music:state.music,button:await p.locator('#btnAudio').textContent(),gnd:state.physics.groundCells,look:state.look};
    (report.meters??={})[name]=q;
    console.log(name,q.button,q.phase,rows.map(v=>v.kind+' '+v.state+' '+v.peak.toFixed(6)).join(' / '));
    fs.writeFileSync(path.join(dir,'meter.json'),JSON.stringify(report,null,2));
    return q;
 };
 const toggle=async pause=>{await tap('Escape');await wait(v=>window.__colossus.status().paused===v,pause)};
 const flip=()=>p.locator('#btnAudio').click();
 await tap('1');await p.keyboard.down('ArrowDown');await wait(()=>__colossus.status().look[1]<-.475);await p.keyboard.up('ArrowDown');
 await tap('Enter');await wait(()=>__colossus.status().physics.groundCells>0);
 await sound('01-rocket',550,10);
 await toggle(true);await sound('02-rocketPaused');
 await flip();await toggle(false);
 await sound('03-ambientMuted');
 await tap('Enter');await sound('04-rocketMuted',850,25);
 await tap('x');await wait(()=>__colossus.status().ready&&__colossus.status().physics.groundCells===0);
 await tap('i');await wait(()=>__colossus.status().wallTime>.51);
 await sound('05-chargeMuted',370);
 await wait(()=>__colossus.status().wallTime>3.03);
 await sound('06-waveMuted',870,10);
 await toggle(true);await flip();await sound('07-stillPaused');
 await toggle(false);await sound('08-bothPlaying',670);
 await toggle(true);await sound('09-bothPaused',400);
 await screen('settings');
 const split=await p.locator('#setEffectVolume').count();
 if(split)await p.locator('#setEffectVolume').fill('0');
 await toggle(false);await sound('10-musicAlone');
 await toggle(true);
 if(split)await p.locator('#setEffectVolume').fill('62');
 await p.locator('#setCueVolume').fill('0');
 await toggle(false);await sound('11-effectsAlone');
 await toggle(true);await flip();await toggle(false);await sound('12-bothMuted');
 await p.reload();await wait(()=>window.__colossus?.status().ready);
 await tap('1');await p.keyboard.down('ArrowDown');await wait(()=>__colossus.status().look[1]<-.48);await p.keyboard.up('ArrowDown');
 await tap('Enter');await wait(()=>__colossus.status().physics.groundCells>0);
 await sound('13-reloadMuted',860,20);
 if(split){
   await toggle(true);await flip();
   const mix=await p.locator('#setEffectVolume').inputValue(),cue=await p.locator('#setCueVolume').inputValue();
   check('Separate levels survive a reload',mix==='62'&&cue==='0',{mix,cue});
   await p.locator('#setCueVolume').fill('75');await p.locator('#setEffectVolume').fill('100');
   await toggle(false);
   const earlier=(await get()).physics.groundCells;
   const yaw=(await get()).look[0];await p.keyboard.down('ArrowLeft');await wait(a=>Math.abs(__colossus.status().look[0]-a)>.53,yaw);await p.keyboard.up('ArrowLeft');
   await tap('Enter');await wait(v=>__colossus.status().physics.groundCells>v,earlier,10000);
   await sound('14-again',720,10);
 }
 const records=Object.entries(report.meters);
 const audio=(i,type)=>records[i-1][1].rows.filter(q=>q.kind===type).reduce((a,b)=>Math.max(a,b.peak),0);
 const sfx=i=>audio(i,'WaveShaperNode'),cue=i=>audio(i,'AnalyserNode');
 check('Baseline SFX are audible',sfx(1)>.0001);
 {
   for(let i of [2,3,4,5,6,7,9,12,13]){
     const row=records[i-1];check(row[0]+' final outputs silent',row[1].rows.every(q=>q.peak<1e-6),row[1].rows);
   }
   check('Unpause restores effects and Vibe',sfx(8)>.0001&&cue(8)>.0001);
   check('Game effects can be switched off independently',sfx(10)<.000001&&cue(10)>.0001);
   check('The local cue can be switched off independently',sfx(11)>.0001&&cue(11)<.000001);
   check('Re-enable after reload',sfx(14)>.0001);
   check('Muted cue resumes in sync',Math.abs(records[7][1].clock-records[7][1].music.position)<.16);
 }
 check('No page, worker or audio errors',!report.errors.filter(q=>!q.includes('powerPreference')).length,{errors:report.errors});
}
test().catch(e=>{report.errors.push(e.message);console.error(e);process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(path.join(dir,'meter.json'),JSON.stringify(report,null,2));
 await b?.close();srv?.close();console.log(report.cases.length,'checks');
});
