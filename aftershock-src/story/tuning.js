// DEAD AIR • call while the story is visible. Take one immutable snapshot
// at launch. A refresh never moves a goal, changes a line or takes seconds
// off a clock that is already running.
import {dress,write} from '../games/kept.js';

const base=Object.freeze({rev:0,time:1,hint:1,route:0,script:0});
const int=(n,lo,hi)=>Number.isInteger(n)&&n>=lo&&n<=hi;
const mission=id=>int(id,1,96);
const latest=id=>values[id]||base;
const equal=(a,b)=>a.time===b.time&&a.hint===b.hint&&a.route===b.route&&a.script===b.script;
let values=[],previous=[],owner,build,permit=0,read=null,saving=null,check=null,next=0,last=0;
let panel=null,draft=null,review=false,message='',tap=null;
let identified=false,pairing=null;

function unpack(raw){
 if(typeof raw!=='string'||raw.length>6000)return null;
 const rows=JSON.parse(raw);
 if(!Array.isArray(rows)||rows.length>96)return null;
 const result=[];
 for(const row of rows){
  if(!Array.isArray(row)||row.length!==6)return null;
  const [id,rev,seconds,hint,route,script]=row;
  if(!mission(id)||result[id]||!int(rev,1,2147483647)||!int(seconds,65,200)||
    !int(hint,25,200)||!int(route,0,1)||!int(script,0,1))return null;
  result[id]=Object.freeze({rev,time:seconds/100,hint:hint/100,route,script});
 }
 return result;
}
function release(task){try{if(task?.thing)destroy(task.thing);}catch{}}
function hide(){
 release(pairing?.task);pairing=null;
 if(panel){try{destroy(panel.root);}catch{}panel=null;}
 draft=null;review=false;tap=null;message='';
}
function reset(who,dev){
 release(read);release(saving);hide();
 owner=who;build=dev;read=null;saving=null;check=null;next=0;last=0;permit=0;identified=false;values=[];previous=[];
}
function edit(id,value=latest(id)){
 draft={id,...value,rev:latest(id).rev};review=false;message='';
}
function receive(job){
 const fresh=unpack(job.packed),prior=unpack(job.prior);
 if(!fresh||!prior)return false;
 for(let id=1;id<=96;id++){
  // Ignore a delayed/incomplete response. Undo is always a newer row.
  if(values[id]&&(!fresh[id]||fresh[id].rev<values[id].rev||
    fresh[id].rev===values[id].rev&&!equal(fresh[id],values[id])))return false;
  if(prior[id]&&(!fresh[id]||prior[id].rev>=fresh[id].rev))return false;
 }
 values=fresh;previous=prior;
 const role=int(job.permit,1,2)?job.permit:0;
 if(permit!==role&&!pairing)hide();
 identified=true;permit=role;
 if(pairing){
  pairing.refresh=false;
  if(permit){release(pairing.task);pairing.task=null;pairing.code='';}
 }
 if(draft&&draft.rev!==latest(draft.id).rev){
  edit(draft.id);
  message='Settings changed online. Review the new values.';
 }
 if(check){
  if(draft&&draft.id===check.id){
   const current=latest(check.id);
   if(current.rev>check.rev&&equal(current,check)){
    edit(check.id);message='Verified • revision '+current.rev+' applies on the next start.';
   }else if(current.rev===check.rev)message='No change verified. Review before trying again.';
  }
  check=null;
 }
 return true;
}
function service(wall){
 const who=typeof me==='undefined'?null:me;
 const dev=typeof room!=='undefined'&&!!room.build;
 if(owner!==who||build!==dev)reset(who,dev);
 if(!who||typeof spawn!=='function'||typeof time==='undefined'||!Number.isFinite(wall))return;
 if(wall<last){next=0;release(read);read=null;}
 last=wall;
 // Time stops in the real pause menu. Spawn cannot service a background
 // refresh there. Suspend its timeout too. When the owner actively opens
 // the editor the read resumes and every write is checked on the server.
 if(time.scale===0&&!draft&&!pairing&&!saving&&!check){
  if(read&&!read.thing.storyTuneRead?.done)read.at=wall;
  if(identified)return;
 }
 if(saving){
  let job;
  try{job=saving.thing.storyTuneSave;}catch{}
  if(!job?.done&&wall>=saving.at&&wall-saving.at<12000)return;
  // A timeout can also mean only the acknowledgement was lost. Do not
  // retry a write. Verify by reading in a separate transaction instead.
  check=saving.value;
  release(saving);saving=null;next=0;
 }
 if(read){
  let job;
  try{job=read.thing.storyTuneRead;}catch{}
  if(!job?.done&&wall>=read.at&&wall-read.at<12000)return;
  let ok=false;
  try{ok=!!(job?.done&&!job.error&&receive(job));}catch{}
  release(read);read=null;next=wall+(ok?20000:6000);
  if(!ok){
   // Keep last good gameplay values, but never enable writes on a failed read.
   identified=false;permit=0;hide();
  }
 }
 if(!read&&wall>=next){
  next=wall+6000;
  try{read={thing:spawn({storyTuneRead:{},player:who,ends:time.now+30}),at:wall};}
  catch{identified=false;permit=0;hide();}
 }
}
function save(wall){
 if(!permit||!draft||saving||check||draft.rev!==latest(draft.id).rev)return;
 const d=draft;
 review=false;
 release(read);read=null;
 try{
  const task={mission:d.id,expected:d.rev,secondsPct:Math.round(100*d.time),
   hintPct:Math.round(100*d.hint),route:d.route,script:d.script};
  saving={thing:spawn({storyTuneSave:task,player:owner,ends:time.now+30}),at:wall,value:{...d}};
  message='';
 }catch{message='Could not send. Review before trying again.';next=0;}
}
export function storyTuning(id,wall=Date.now()){
 try{service(wall);}catch{}
 return mission(id)?latest(id):base;
}
// Begin the first read in parallel with the room and save. A quick local
// restore must not outrun the editor's verified changes. Never block play
// on a lost connection, or wait during a routine background refresh.
export function tuningReady(wall){
 return identified||!read||wall<read.at||wall-read.at>=1050;
}
// Keep whole percentages until the final division. For example, the
// floating-point product 180 * 1.10 can otherwise round up to 199.
export function storyTimeLimit(seconds,scale,assist=false){
 return Math.ceil(seconds*Math.round(scale*100)*(assist?165:100)/10000);
}

// The panel is made only after the server recognizes this account. This
// display guard is for convenience. storyTuneSave independently authorizes
// every single write, including the revision it is allowed to replace.
const off='display:none;pointer-events:none;';
const btn='display:flex;align-items:center;justify-content:center;pointer-events:auto;cursor:pointer;'+
 'font:800 14px/1.1 Arial,sans-serif;color:#f4ebdc;background:#22343d;border:1px solid #49606a;'+
 'height:48px;border-radius:4px;white-space:nowrap;&:hover{border-color:#f6ad68;}&:active{background:#516574;}';
const gold='background:#ffad62;color:#171b1e;border-color:#ffad62;&:active{background:#ffd19b;color:#171b1e;}';
const control='display:flex;align-items:center;gap:6px;flex:none;';
const textStyle='font:700 14px/1.3 Arial,sans-serif;color:#f3ecde;pointer-events:none;';
function makePanel(){
 const buttons=[];
 function button(text,css='flex:1;'){
  const t=spawn({style:btn+css,press:{},text});buttons.push(t);return t;
 }
 const line=(text,css='')=>spawn({text,style:textStyle+css});
 const group=(children,css='')=>spawn({children,style:control+css});
 const open=button('TUNE',off);
 const heading=line('','color:#ffb36c;letter-spacing:.5px;');
 const missionName=line('');
 const headings=spawn({style:'display:flex;flex-direction:column;gap:2px;min-width:0;flex:1;',children:[heading,missionName]});
 const close=button('Close','width:66px;');
 const title=group([headings,close]);
 function stepper(title){
  const name=line(title,'flex:1;min-width:0;white-space:normal;overflow-wrap:anywhere;'),minus=button('−','width:48px;font-size:22px;');
  const value=line('','text-align:center;width:52px;font-variant-numeric:tabular-nums;');
  const plus=button('+','width:48px;font-size:22px;');
  return {name,minus,value,plus,row:group([name,minus,value,plus])};
 }
 const pick=stepper('Mission'),seconds=stepper('Time limit'),hint=stepper('Hint delay');
 const route=button(''),script=button('');
 const undo=button('Undo last'),defaults=button('Defaults');
 const notice=line('','min-height:38px;color:#d0dfe5;white-space:normal;');
 const commit=button('','width:100%;');
 const stack='display:flex;flex-direction:column;gap:9px;min-width:0;flex:none;';
 const numbers=spawn({style:stack,children:[pick.row,seconds.row,hint.row]});
 const actions=spawn({style:stack,children:[group([route,script]),group([undo,defaults]),notice,commit]});
 const body=spawn({style:stack,children:[numbers,actions]});
 const card=spawn({style:off,children:[title,body]});
 const frame=spawn({scroll:{},style:off,children:[card]});
 const shade=spawn({style:off,press:{},children:[frame]});
 const root=spawn({style:'position:absolute;inset:0;z-index:9800;pointer-events:none;',children:[open,shade]});
 return {root,open,heading,missionName,close,pick,seconds,hint,route,script,undo,defaults,notice,commit,buttons,shade,frame,body,card};
}
function selection(p){
 for(const b of p.buttons)if(b.press.pressed){
  if(b.press.released===undefined)return b;
  tap={b,y:p.frame.scroll.y,x:pointer.x,py:pointer.y};break;
 }
 if(!tap)return null;
 if(Math.abs(p.frame.scroll.y-tap.y)>4||(pointer.x-tap.x)**2+(pointer.y-tap.py)**2>144){tap=null;return null;}
 if(tap.b.press.released){const b=tap.b;tap=null;return b;}
 return null;
}
function move(n,lo,hi){return Math.max(lo,Math.min(hi,n));}
function pairPanel(){
 const open=spawn({text:'PAIR',style:off,press:{}});
 const close=spawn({text:'Close',style:btn+'width:66px;',press:{}});
 const heading=spawn({text:'PAIR  /  '+(build?'BUILD':'LIVE'),style:textStyle+'flex:1;color:#ffb36c;letter-spacing:1px;'});
 const header=spawn({style:control,children:[heading,close]});
 const code=spawn({text:'',style:'font:800 19px/1.3 monospace;color:#fff0d5;text-align:center;letter-spacing:1px;'+
  'background:#061117;border-radius:4px;padding:10px 0;white-space:nowrap;pointer-events:none;'});
 const notice=spawn({text:'',style:textStyle+'color:#d0dfe5;white-space:normal;'});
 const action=spawn({text:'',style:btn+gold+'width:100%;',press:{}});
 const card=spawn({style:'flex:none;display:flex;flex-direction:column;gap:10px;width:100%;max-width:390px;'+
  'margin:auto;background:#0d1a21;border:1px solid #43565d;border-top:3px solid #ffad62;border-radius:5px;padding:12px;',
  children:[header,code,notice,action]});
 const frame=spawn({scroll:{},style:off,children:[card]});
 const shade=spawn({style:off,press:{},children:[frame]});
 const root=spawn({style:'position:absolute;inset:0;z-index:9800;pointer-events:none;',children:[open,shade]});
 return {root,open,close,code,notice,action,shade,frame,buttons:[open,close,action]};
}
function askPair(wall){
 // Only a deliberate press here can request a code. A passive refresh
 // checks the grant through storyTuneRead and never creates a challenge.
 if(permit||!identified||!owner?.builds||owner?.guest||pairing?.task)return;
 pairing={task:null,at:wall,code:'',until:0,refresh:false};
 try{pairing.task={thing:spawn({storyPair:{},player:owner,ends:time.now+30})};}catch{}
}
function drawPair(id,wall,lookup){
 if(!panel)panel=pairPanel();
 const p=panel,[x,y,w,h]=canvas.safeArea,key=selection(p);
 if(!pairing&&key===p.open)askPair(wall);
 else if(pairing&&key===p.close){hide();return true;}
 else if(pairing&&key===p.action&&!pairing.task){
  if(permit){
   hide();edit(id);
   return draw(id,wall,lookup);
  }
  if(!pairing.code||wall>=pairing.until)askPair(wall);
  else if(!pairing.refresh){
   pairing.refresh=true;release(read);read=null;next=0;
  }
 }
 const box=pairing;
 dress(p.open,box?off:btn+'position:absolute;left:'+(x+8)+'px;top:'+(y+8)+'px;width:68px;letter-spacing:1px;');
 dress(p.shade,box?'position:absolute;inset:0;background:#061017ed;pointer-events:auto;':off);
 if(!box)return false;
 if(box.task){
  let job;
  try{job=box.task.thing.storyPair;}catch{}
  if(job?.done||wall<box.at||wall-box.at>=12000){
   if(job?.done&&!job.error&&typeof job.code==='string'&&/^[A-F0-9]{16}$/.test(job.code)&&int(job.remaining,1,1800)){
    box.code=job.code;box.until=box.at+job.remaining*1000;
   }else next=0;
   release(box.task);box.task=null;
  }
 }
 const left=Math.max(0,Math.ceil((box.until-wall)/1000));
 const live=box.code&&left>0&&wall>=box.at;
 const duration=Math.floor(left/60)+':'+String(left%60).padStart(2,'0');
 dress(p.frame,'position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+
  'display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto;padding:8px;');
 write(p.code,permit?'Access verified':box.task?'Requesting…':live?box.code:box.code?'Code expired':'No code received');
 write(p.notice,permit?'This account can now change mission settings.':box.task?'Waiting for Spawn to issue a private pairing code.':
  live?'Share only with the game owner. Approval is separate. Code expires in '+duration+'.':
  box.code?'Request a fresh code for approval.':'Check your connection and try again.');
 write(p.action,permit?'Open tuning':box.task?'Please wait…':!live?'Request code':box.refresh?'Checking access…':'Refresh access');
 return true;
}
function draw(id,wall,lookup){
 if(!panel)panel=makePanel();
 const p=panel,[x,y,w,h]=canvas.safeArea;
 const key=selection(p);
 const was=!!draft;
 if(!draft&&key===p.open)edit(id);
 else if(draft&&key===p.close){draft=null;review=false;message='';}
 else if(draft&&key&&!saving&&!check){
  const d=draft;
  if(key===p.commit){
   if(review)save(wall);
   else if(!equal(d,latest(d.id)))review=true;
  }else{
   message='';review=false;
   if(key===p.pick.minus||key===p.pick.plus)edit(move(d.id+(key===p.pick.plus?1:-1),1,96));
   if(key===p.seconds.minus||key===p.seconds.plus)d.time=move(Math.round(d.time*100)+(key===p.seconds.plus?5:-5),65,200)/100;
   if(key===p.hint.minus||key===p.hint.plus)d.hint=move(Math.round(d.hint*100)+(key===p.hint.plus?5:-5),25,200)/100;
   if(key===p.route&&(!lookup||lookup(d.id)?.alt?.length))d.route=1-d.route;
   if(key===p.script)d.script=1-d.script;
   if(key===p.undo)edit(d.id,previous[d.id]||base);
   if(key===p.defaults)edit(d.id,base);
  }
 }
 dress(p.open,draft?off:btn+'position:absolute;left:'+(x+8)+'px;top:'+(y+8)+'px;width:68px;letter-spacing:1px;');
 dress(p.shade,draft?'position:absolute;inset:0;background:#061017ed;pointer-events:auto;':off);
 if(!draft)return was;
 dress(p.frame,'position:absolute;left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;'+
  'display:flex;flex-direction:column;overflow-y:auto;overscroll-behavior:contain;touch-action:pan-y;pointer-events:auto;padding:8px;');
 const wide=w>=576&&h<504;
 dress(p.card,'flex:none;display:flex;flex-direction:column;gap:9px;width:100%;margin:auto;'+
  'background:#0d1a21;border:1px solid #43565d;border-top:3px solid #ffad62;border-radius:5px;'+
  (wide?'max-width:780px;padding:8px 12px;':'max-width:420px;padding:15px;'));
 dress(p.body,wide?'display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:18px;align-items:start;':
  'display:flex;flex-direction:column;gap:9px;flex:none;');
 const d=draft,level=lookup?.(d.id),alternate=!lookup||!!level?.alt?.length;
 const environment=build?'BUILD':'LIVE',changed=!equal(d,latest(d.id)),busy=saving||check;
 write(p.heading,'DEAD AIR  /  '+environment+'  ·  r'+d.rev);
 write(p.missionName,level?.title||'');
 dress(p.missionName,level?.title?textStyle+'white-space:normal;':off);
 write(p.pick.value,String(d.id).padStart(2,'0'));
 write(p.seconds.name,level?.seconds?'Limit · '+storyTimeLimit(level.seconds,d.time)+' s':'Time limit');
 write(p.seconds.value,Math.round(100*d.time)+'%');
 write(p.hint.value,Math.round(100*d.hint)+'%');
 write(p.route,alternate?(d.route?'Route B':'Story route'):'One route');
 dress(p.route,btn+'flex:1;'+(alternate?'':'opacity:.6;cursor:default;'));
 write(p.script,'Opening '+(d.script?'B':'A'));
 write(p.notice,busy?'Verifying the latest settings…':review?'Change mission '+d.id+' for all '+(build?'testers':'players')+' on their next start?':
  message||(permit===2?'Authorized editor':'Owner')+' · New attempts only. Shorter delays give help sooner.');
 write(p.commit,busy?'Verifying…':review?'Confirm '+environment+' change':changed?'Review '+environment+' change':'No changes');
 dress(p.commit,btn+'width:100%;'+(!busy&&changed?gold:'opacity:.6;'));
 return true;
}
export function updateStoryDirector(id,wall=Date.now(),visible=false,lookup){
 const was=!!draft||!!pairing;
 try{
  service(wall);
  if(!visible||!identified||!owner?.builds||owner?.guest||!mission(id)){
   if(panel)hide();
   return was&&visible;
  }
  if(!permit||pairing)return drawPair(id,wall,lookup);
  return draw(id,wall,lookup);
 }catch{hide();return was;}
}
