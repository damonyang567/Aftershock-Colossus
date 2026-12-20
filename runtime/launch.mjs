// Open this copy only. A busy port must never silently start the original game.
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import net from 'node:net';
import { once } from 'node:events';

const quiet=process.argv.includes('--server-only');
const twin=process.argv.includes('--twin');
const campus=process.argv.includes('--sysu');
const local='127.0.0.1';
function canListen(port){
  return new Promise(resolve=>{
    const probe=net.createServer();
    probe.once('error',()=>resolve(false));
    probe.listen(port,local,()=>probe.close(()=>resolve(true)));
  });
}
async function running(port){
  try{
    const res=await fetch('http://'+local+':'+port+'/runtime/index.html',{signal:AbortSignal.timeout(850),redirect:'error'});
    return res.ok && res.headers.get('x-aftershock-edition')==='colossus-60m';
  }catch{return false;}
}
function visit(url){
  if(quiet)return;
  const possible=[
    [process.env.ProgramFiles,'Google/Chrome/Application/chrome.exe'],
    [process.env.LOCALAPPDATA,'Google/Chrome/Application/chrome.exe'],
    [process.env['ProgramFiles(x86)'],'Microsoft/Edge/Application/msedge.exe'],
    [process.env.ProgramFiles,'Microsoft/Edge/Application/msedge.exe']
  ];
  const browser=possible.filter(([dir])=>!!dir).map(([dir,suffix])=>path.join(dir,suffix)).find(file=>fs.existsSync(file));
  const child=spawn(browser||'rundll32.exe',browser?[url]:['url.dll,FileProtocolHandler',url],
    {detached:true,stdio:'ignore',windowsHide:false});
  child.on('error',()=>console.error('Please open in Chrome or Edge: '+url));
  child.unref();
}
let port=8736;
for(;port<=8745;port++){
  const url='http://'+local+':'+port+'/runtime/index.html'+(campus?'?map=103':twin?'?map=100':'');
  if(!(await canListen(port))){
    if(await running(port)){console.log('Already running: '+url);visit(url);break;}
    continue;
  }
  process.env.PORT=String(port);
  const {server}=await import('./server.mjs');
  if(!server.listening)await once(server,'listening');
  console.log('Aftershock Colossus / 60 m  |  I to transform, C to change view, Space to stomp.');
  if(campus)console.log('SYSU South Campus / F3 tour and building search, Shift+I first-person transformation.');
  console.log('Keep the server open while playing. Press Ctrl+C in this window to stop.');
  visit(url);
  break;
}
if(port>8745){console.error('No free local port in 8736-8745.');process.exitCode=1;}
