// WebGPU verification of the actual near/far visibility kernel.
// No scene, saved game or user browser profile is required.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {once}=require('node:events'),{createServer}=require('node:net');
const {chromium}=(()=>{try{return require('playwright')}catch{
 return require(path.join(require('node:os').homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright'));
}})();
const out=path.resolve(process.argv[2]||path.join(__dirname,'../../Aftershock-QA/rubble-gpu-'+Date.now()));
fs.mkdirSync(out,{recursive:true});
let server,browser;
const report={checks:[],errors:[]};
function check(name,ok,details){
 report.checks.push({name,ok:!!ok,details});console.log(name,ok,JSON.stringify(details));assert.ok(ok,name);
}
async function test(){
 const sock=createServer();sock.listen(0,'127.0.0.1');await once(sock,'listening');const port=sock.address().port;
 await new Promise(resolve=>sock.close(resolve));process.env.PORT=String(port);
 server=(await import('./server.mjs')).server;if(!server.listening)await once(server,'listening');
 const executablePath=process.env.TEST_BROWSER||['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(f=>fs.existsSync(f));
 browser=await chromium.launch({executablePath,headless:true,chromiumSandbox:true,ignoreDefaultArgs:['--disable-gpu','--no-sandbox']});
 const page=await browser.newPage();
 page.on('pageerror',e=>report.errors.push(e.message));
 await page.route('**/runtime/empty.scene',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Rubble checks</title>'}));
 await page.goto('http://127.0.0.1:'+port+'/runtime/empty.scene');
 const result=await page.evaluate(async()=>{
  const {rubbleCull}=await import('./colossus/districtRubble.mjs');
  const {grainY,surfaceY}=await import('./colossus/districtGrains.mjs');
  const adapter=await navigator.gpu.requestAdapter(),device=await adapter.requestDevice();
  device.pushErrorScope('validation');
  const G=GPUBufferUsage;
  const make=(words,usage=G.STORAGE)=>device.createBuffer({size:4*words,usage:usage|G.COPY_DST});
  const store=(data,extra)=>{
    const b=make(data.length,extra);device.queue.writeBuffer(b,0,data);return b;
  };
  const compute=await device.createComputePipelineAsync({layout:'auto',
   compute:{module:device.createShaderModule({code:rubbleCull}),entryPoint:'compact'}});
  const camera=new Float32Array(44);camera.set([191,0,378],0);camera[6]=-1;camera[9]=1;camera[12]=1;
  camera.set([1.25,1.6,.1,740],15);camera.set([1920,1200],22);
  const cam=store(camera,G.UNIFORM);
  const point=(x,y,z,size)=>{
    const X=Math.round((x+512)*256),Z=Math.round((z+512)*256);
    return [(X>>2)|((Z>>2)<<16),grainY(y)|((X&1)<<22)|((Z&1)<<23)|7<<16,
      size|((X&2)<<15)|((Z&2)<<29)];
  };
  const bed=(x,y,z)=>{
    const X=Math.floor((x+512)*4),Z=Math.floor((z+512)*4);
    return [(X>>2)|((Z>>2)<<10)|((X&3)<<26)|((Z&3)<<28)|5<<20,surfaceY(y)|(surfaceY(y+.18)<<16),0];
  };
  async function testTable(loose,dense){
   const cap=loose?65536:524288,rows=loose?cap*2:cap,packed=new Uint32Array(3*rows);
   const ranges=new Uint32Array(1024),expected=new Set();
   // White-box fixtures near the south-east shore. Negative Y samples
   // would be behind the vertical frustum if read as positive saturation.
   const near=loose?point(191.01,-1,373.61,6814):bed(191.5,-1,373.62);
   const far=loose?point(191.2,-17.9,247.54,2196):bed(191.2,-17.9,247.54);
   const off=loose?point(-214,52,371.5,1800):bed(-214,52,371.5);
   const rear=loose?point(191,0,397,4096):bed(191,0,397);
   let count=0;
   if(loose){
    for(let k=0;k<512;k++){
     const start=dense?cap+128*k:256*k;
     const n=dense?128:23+(k%35);
     ranges[count++]=start|(n<<24);
     for(let j=0;j<n;j++){
       const visible=dense||j%4<2;
       const at=start+j;
       packed.set(visible?(j%2?near:far):(j%2?off:rear),at*3);
       if(visible)expected.add(at);
     }
     // Valid-looking stale rows in the free part of the GPU buffer.
     if(!dense)packed.set(near,(start+n+4)*3);
    }
   }else{
    count=dense?cap:137391;
    for(let i=0;i<count;i++){
      const visible=dense||i%4<2;
      packed.set(visible?(i%2?near:far):(i%2?off:rear),i*3);
      if(visible)expected.add(i);
    }
   }
   const job=store(new Uint32Array([29,0,0,0,6,0,0,0,count,cap,+loose,0]),G.STORAGE|G.COPY_SRC);
   const ids=make(2*cap,G.STORAGE|G.COPY_SRC);
   const inputs=[cam,store(packed),store(ranges),ids,job];
   const group=device.createBindGroup({layout:compute.getBindGroupLayout(0),entries:inputs.map((buffer,binding)=>({binding,resource:{buffer}}))});
   const result=device.createBuffer({size:48+ids.size,usage:G.COPY_DST|G.MAP_READ});
   const e=device.createCommandEncoder(),pass=e.beginComputePass();
   pass.setPipeline(compute);pass.setBindGroup(0,group);
   pass.dispatchWorkgroups(loose?count:Math.ceil(count/128));pass.end();
   e.copyBufferToBuffer(job,0,result,0,48);e.copyBufferToBuffer(ids,0,result,48,ids.size);
   device.queue.submit([e.finish()]);await result.mapAsync(GPUMapMode.READ);
   const raw=new Uint32Array(result.getMappedRange()),v={loose,dense,expected:expected.size,near:raw[1],far:raw[5],bad:0,top:-1};
   for(let tier=0;tier<2;tier++){
     for(let j=0;j<raw[1+tier*4];j++){
       const u=raw[12+j+tier*cap],slot=u&0x7fffffff;
       if(u>>>31!==tier||!expected.delete(slot))v.bad++;
       v.top=Math.max(v.top,slot);
     }
   }
   v.missing=expected.size;
   result.unmap();result.destroy();
   for(const b of inputs.slice(1))b.destroy();
   return v;
  }
  const tables=[];
  for(const loose of [true,false])for(const dense of [false,true])tables.push(await testTable(loose,dense));
  const error=(await device.popErrorScope())?.message;
  cam.destroy();device.destroy();
  return {tables,error};
 });
 report.tables=result.tables;report.scope=result.error;
 for(const v of result.tables){
   const n=(v.loose?'Grains':'Bed')+(v.dense?' dense':' sparse');
   check(n+' every expected row exactly once',v.near+v.far===v.expected&&v.near>0&&v.far>0&&v.bad===0&&!v.missing,v);
   if(v.dense)check(n+' last valid row',v.top===(v.loose?131071:524287),v.top);
 }
 check('Clean GPU error scope',!result.error&&!report.errors.length,result.error||'ok');
 console.log('GPU rubble checks passed:',report.checks.length);
}
test().catch(e=>{console.error(e);report.errors.push(e.message);process.exitCode=1;}).finally(async()=>{
 fs.writeFileSync(path.join(out,'check.json'),JSON.stringify(report,null,2));await browser?.close();server?.close();
});
