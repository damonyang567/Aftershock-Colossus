import {rail} from '../games/rounds.js';
import {keyLabel} from '../games/bindings.js';
import {activeLine,lineNotice} from './lineSignal.js';
import {glyph} from '../games/pad.js';
import {shortName} from './teamSignals.js';
import {bleedSteps,voters} from './crewReady.js';
import {rescueTarget} from './rescue.js';
import {helping} from './touchpoint.js';
import {bearing} from './chartInk.js';
import {bloater,guard,ammo,vesper,restock} from './teamCallouts.js';
const hues=['#71e2c6','#ffc078','#8bc7ff','#f4a8d8','#e0e799','#cbb3ff','#ff9a88','#7ee0ee','#fae494','#bbdbff'];
const hue=mark=>hues[Math.round(Math.log2(mark||1))]||'#f4edda';
const base='pointer-events:none;box-sizing:border-box;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;';
const absolute=base+'position:absolute;',off='display:none;pointer-events:none;';
const text=base+'font:800 12px/1.1 sans-serif;color:#fff5df;text-shadow:0 1px 3px #091016;';
const label=text+'unicode-bidi:isolate;min-width:0;flex:1;';
const panel='background:linear-gradient(96deg,#091820ed,#0b1721be 75%,#0c172201);';
const mint='#91ffda',coral='#ff9278',gold='#ffd17c',lilac='#efafff';
const track=base+'grid-column:1/-1;height:3px;background-color:#060b0ee6;background-repeat:no-repeat;transform:skew(-14deg);';
const clamp=(a,lo,hi)=>Math.max(lo,Math.min(hi,a));
const dress=(box,css)=>{if(box.style!==css)box.style=css;};
const write=(box,txt)=>{if(box.text!==txt)box.text=txt;};
const block=(style=off,children=null)=>spawn(children?{style,children}:{style,text:' '});
function teamRow(){
 const who=block(),badge=block(),bar=block(),card=block(off,[who,badge,bar]);
 return {who,badge,bar,card};
}
function message(){
 const who=block(),body=block();
 return {who,body,box:block(off,[who,body])};
}
function make(){
 // Paint each health fill on its track. Reuse the nine saved boxes for
 // the rescue marker and isolated caller names. Still 52 boxes total.
 const page=spawn({style:off,press:{},text:'PING'}),rows=Array.from({length:9},teamRow),lines=Array.from({length:3},message);
 const roster=block(off,rows.map(r=>r.card)),messages=block(off,lines.map(m=>m.box));
 const ring=block(),tag=block(),beacon=block(off,[ring,tag]);
 const root=block(off,[roster,messages,beacon,page]);
 return {made:make,root,page,rows,roster,lines,messages,ring,tag,beacon,feed:[]};
}
const pulse='@media (prefers-reduced-motion:no-preference){animation:bwMedic 1.28s ease-out infinite;}'+
 '@keyframes bwMedic{0%,33%{box-shadow:0 0 0 1px #ff705ad9;}28%,82%,100%{box-shadow:0 0 0 10px #ff705a00;}}';
const cross='linear-gradient(#fff7e9 0 0) center/44% 13% no-repeat,linear-gradient(#fff7e9 0 0) center/13% 44% no-repeat,';
// chartInk's camera basis, including pitch and ship roll. Project above
// the body when in view. Behind the camera, keep the bearing on its side
// of the safe area. Never put the marker on the weapon's optical dot.
function placeBeacon(v,w,p,q,near,layout){
 const {small,x,y,width,height,folded,band,buttonY,phone,tiny,banner}=layout;
 const cx=canvas.width*.5,cy=canvas.height*.5,short=height<525,span=small?116:154;
 const side=short||small&&height<640;
 let px=cx,py=cy-(small?78:91);
 const cam=typeof mainCamera!=='undefined'&&mainCamera,r=cam?.rotation,eye=cam?.at;
 if(tiny&&(folded||!band)){
  px=x+width*.55;py=y+85;
 }else if(folded){
  // A held roster already has the names and timers. Keep just the
  // ring, either beside PING or in the lane to the left of the sight.
  px=band?cx-48:x+101;py=band?cy:y+buttonY+(phone?19:12);
 }else if(banner){
  // Park beside the sight for the wave print. Keep the distance and
  // bearing visible even when the full title lands over the teammate.
  px=phone?x+span*.5+10:cx+span*.5+35;py=cy-(phone?39:10);
 }else if(side&&!phone&&width>=520){
  px=cx-90;py=cy-8;
 }else if(side){
  // On short phones the order and the right thumb own the other side.
  px=x+span*.5+10;py=band?Math.max(y+150,cy-30):cy-36;
 }else if(!near){
  const angle=Math.atan2(q.x-p.x,p.z-q.z)+(w.yaw||0);
  px=cx+Math.sin(angle)*width*.37;
  if(r&&eye&&cam.camera>0&&cam.camera<Math.PI){
   const dx=q.x-eye.x,dy=q.y+1.35-eye.y,dz=q.z-eye.z;
   const sy=Math.sin(r.y),cyaw=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x);
   const sr=Math.sin(r.z||0),cr=Math.cos(r.z||0);
   const ahead=-sy*dx-cyaw*dz,depth=ahead*cp+dy*sp;
   if(depth>.05){
    const u=cyaw*dx-sy*dz,b=dy*cp-ahead*sp,k=cy/(depth*Math.tan(cam.camera*.5));
    px=cx+(u*cr+b*sr)*k;py=cy-(b*cr-u*sr)*k-36;
   }
  }
  const left=small?8:Math.min(273,width*.26)+Math.max(18,width*.036)+8;
  const right=small?8:Math.min(208,width*.21);
  px=clamp(px,x+left+span*.5,x+width-right-span*.5);
  const ceiling=small&&width<480&&height<710?cy-42:y+height*.6-42;
  py=clamp(py,y+(small?232:139),ceiling);
  if(Math.abs(px-cx)<span*.5+25&&Math.abs(py-cy)<87)py=cy-(small?78:91);
 }
 dress(v.beacon,absolute+'overflow:visible;display:flex;align-items:center;flex-direction:column;gap:5px;left:'+
  Math.round(px-span*.5)+'px;top:'+Math.round(py-(small?16:20))+'px;width:'+span+'px;');
}
function rescue(v,t,w,self,nav,layout){
 const {small,reduced,folded}=layout;
 const local=nav?.interaction?.player===self?nav.interaction:null,p=local?.point||self;
 let q=null,range=Infinity,near=false;
 if(self.hp<=0){
  if(bleedSteps(w,self)){q=self;near=true;}
 }else{
  for(const u of w.players){
   if(!bleedSteps(w,u))continue;
   const d=Math.hypot(p.x-u.x,p.y-u.y,p.z-u.z);
   if(d<range){q=u;range=d;}
  }
  if(range<2.6){
   // The interaction prompt uses the guest's interpolated feet and a
   // clearance test. A downed ally behind a wall cannot claim the hold.
   const target=rescueTarget(w,p,nav);
   if(target&&bleedSteps(w,target)){q=target;near=true;}
  }
 }
 if(!q){dress(v.beacon,off);v.target=null;return;}
 const mine=q===self,left=bleedSteps(w,q),sec=Math.ceil(left/20);
 let progress=q.revive||0;
 if(local&&near&&!mine)progress=helping(local,q)||(q.rescuer===p.id?0:progress);
 const saving=progress>0,size=small?32:40;
 const color=saving?mint:left<=100?'#ff5946':coral;
 const arc=clamp(Math.round(saving?360*progress:left),0,360);
 const fill=saving?'#0b2727':'#471c21';
 placeBeacon(v,w,p,q,near,layout);
 dress(v.ring,base+'display:grid;place-items:center;border-radius:50%;border:2px solid #111820;outline:1px solid '+color+
  ';width:'+size+'px;height:'+size+'px;font:900 '+(small?10:12)+'px/1 monospace;color:'+mint+';background:'+
  (saving?'':cross)+'radial-gradient(circle closest-side,'+fill+' 73%,#101920 75% 79%,transparent 81%),conic-gradient('+
  color+' '+arc+'deg,#33404b 0);'+(saving||reduced?'':pulse+(left<=100?'animation-duration:.82s;':'')));
 write(v.ring,saving?Math.min(99,Math.floor(progress*100))+'%':' ');
 if(folded||layout.tiny&&!layout.band){dress(v.tag,off);v.target=q.id;return;}
 const dir=near?'':bearing(p,q,w.yaw||0,v.target===q.id?v.dir:'');
 v.dir=dir;v.target=q.id;
 const level=near||Math.abs(q.y-p.y)<2?'':q.y>p.y?' ABOVE':' BELOW';
 const helper=saving&&q.rescuer&&w.players.find(u=>u.id===q.rescuer&&!u.away&&!u.flightOwner);
 const task=mine?saving?small?'REVIVING YOU':'BEING REVIVED':'BLEED OUT':!saving?'REVIVE':helper&&helper.id!==self.id?'COVER':'REVIVING';
 const tag=near?task:dir+' '+Math.round(range)+'m'+level;
 const title=mine?helper?shortName(t,helper)+'\n':'':shortName(t,q)+'\n';
 dress(v.tag,text+'color:'+color+';background:#07131bee;border-bottom:2px solid '+color+';max-width:100%;text-align:center;'+
  'white-space:pre;unicode-bidi:plaintext;padding:3px 6px;line-height:1.23;font-size:'+(small?10:12)+'px;font-variant-numeric:tabular-nums;');
 write(v.tag,title+tag+(small?' · ':'  ·  ')+sec+'s');
}
const importance=m=>m.code===4?2:m.code===5||m.kind==='rescue'?1:0;
function fillFeed(feed,t,limit){
 feed.length=0;
 if(!limit)return 0;
 // A rescue always survives the cut. Otherwise give the newest report
 // the phone's single line, with human calls winning ties.
 for(const m of t.lines)feed.push(m);
 for(const a of t.calls||[])if(!t.lines.some(m=>m.text===a.text||a.hazard&&a.hazard===m.code))feed.push(a);
 feed.sort((a,b)=>importance(a)-importance(b)||a.at-b.at||Number(!!b.kind)-Number(!!a.kind));
 if(feed.length>limit)feed.splice(0,feed.length-limit);
 if(t.status&&feed.length<limit)feed.unshift({text:t.status});
 return feed.length;
}
function feedLine(line,msg,small){
 if(!msg){dress(line.box,off);return;}
 const {code,kind}=msg,owner=hue(msg.mark);
 const warn=kind==='danger'||code===1||code===4||code>=bloater&&code<=guard;
 const color=warn?coral:code===vesper||kind==='print'?lilac:code===ammo||code===restock||kind==='drop'||kind==='stock'?gold:
  kind||code===5?mint:msg.name?'#fff5df':gold;
 const font='font-size:'+(small?11:12)+'px;';
 dress(line.box,base+'display:flex;gap:7px;align-items:baseline;height:21px;padding:4px 7px;margin-bottom:2px;'+
  'border-left:3px solid '+(msg.mark?owner:color)+';'+panel);
 dress(line.who,msg.name?text+font+'min-width:0;max-width:39%;unicode-bidi:isolate;color:'+(msg.mark?owner:color)+';':off);
 write(line.who,msg.name||'');
 dress(line.body,text+font+'color:'+color+';flex:0 0 auto;max-width:'+(msg.name?'82%':'100%')+';');
 write(line.body,msg.text);
}
let panelView;
export function renderTeam(s,ready,phone){
 const t=s.zTeam,w=s.outbreak;
 if(!t||!ready||!w||s.zExit||s.syncing||s.pendingReset||s.hidden||s.loading||w.phase==='lost'||w.seed!==t.seed||w.localId!==t.id){
  if(t)t.touchPress=false;
  if(panelView){destroy(panelView.root);panelView=null;}
  return;
 }
 if(panelView&&(panelView.made!==make||!panelView.beacon||!panelView.page?.press)){
  try{destroy(panelView.root);}catch{}
  panelView=null;
 }
 const v=panelView||(panelView=make());
 const [x,y,safeWidth,height]=canvas.safeArea,right=Math.max(rail(),canvas.width-x-safeWidth);
 const width=canvas.width-x-right;
 const small=phone||height<525||width<690;
 const f=v.page.press,now=time.now,reduced=!!me?.reduceMotion;
 const self=w.players.find(p=>p.id===w.localId);
 if(!self||self.away||self.flightOwner||s.zChartHeld||s.zMapTap){
  t.touchPress=false;v.pressedAt=undefined;v.next=0;dress(v.root,off);return;
 }
 if(v.team!==t||v.phone!==phone||now<v.last)v.pressedAt=undefined;
 const alarm=small&&!!(activeLine(w,self)||lineNotice(w,self));
 if(f.pressed)v.pressedAt=now;
 // The HUD can draw twice between reads of the walking controls.
 if(!phone&&f.pressed)t.touchPress=true;
 if(v.pressedAt!==undefined&&!f.held){
  if(phone&&now-v.pressedAt<.32)t.touchPress=true;
  v.pressedAt=undefined;
 }
 const held=!!(t.held||f.held&&now-v.pressedAt>=.32);
 const edge=small?8:Math.max(18,Math.min(96,Math.round(width*.036)));
 const tiny=phone&&width<410&&height<480;
 const band=phone&&(width>=535||width>=410&&height<560||tiny&&width>=370);
 const compactKeys=small&&!phone&&width>=520;
 const cy=compactKeys?Math.min(119,Math.floor(height*.24)):small?Math.min(height<615?141:166,height-57):Math.max(161,Math.min(215,Math.round(height*.18)));
 const buttonY=band?edge:cy;
 // waveMeters stamps a 2.4s title on each clear and each new wave.
 // A mid-wave join skips that print, as does the shortest glass.
 const first=v.team!==t||w.time<v.waveTime;
 if(first||v.wave!==w.wave||v.phase!==w.phase)v.printEnd=first&&w.time>1?0:w.time+2.4;
 v.wave=w.wave;v.phase=w.phase;v.waveTime=w.time;
 const banner=w.time<v.printEnd&&self.hp>0&&height>=(phone||width<520?650:430);
 if(v.x!==x||v.y!==y||v.width!==width||v.height!==height||v.phone!==phone||v.held!==held||v.reduced!==reduced||v.banner!==banner)
  v.layout={small,reduced,x,y,width,height,phone,folded:held&&small,band,buttonY,tiny,banner};
 rescue(v,t,w,self,s.outbreakNav,v.layout);
 // Re-measure only on a geometry change or a new batch of network data.
 // The PING button itself still gets every contact.
 if(v.reduced===reduced&&v.alarm===alarm&&v.banner===banner&&v.seed===w.seed&&v.team===t&&v.held===held&&v.phone===phone&&
    v.x===x&&v.y===y&&v.width===width&&v.height===height&&v.next>now&&v.last<=now&&
    v.call===t.calls?.at(-1)&&v.calls===t.calls?.length&&v.line===t.lines.at(-1)&&v.count===t.lines.length&&v.status===t.status&&v.members===t.members?.size)return;
 v.status=t.status;v.members=t.members?.size;v.banner=banner;
 v.call=t.calls?.at(-1);v.calls=t.calls?.length;
 v.reduced=reduced;v.alarm=alarm;v.seed=w.seed;v.team=t;v.next=now+.08;v.last=now;v.held=held;v.phone=phone;
 v.x=x;v.y=y;v.width=width;v.height=height;v.line=t.lines.at(-1);v.count=t.lines.length;
 const peers=w.players.filter(p=>!p.away&&!p.flightOwner&&p.id!==t.id);
 if(!peers.length&&!t.status){dress(v.root,off);return;}
 // Keep the same colors and row order during host transfers. Downed and
 // low-health friends take priority only when rows have to be omitted.
 peers.sort((a,b)=>a.mark-b.mark);
 const roomy=!small||held;
 let rowHeight=small?22:height>820?30:26;
 const buttonX=band?Math.max(158,Math.floor(width*.5)-102):edge;
 const bw=band&&width>=490?Math.min(66,Math.floor(width*.5)-buttonX-31):small?66:Math.max(147,Math.min(200,Math.floor(width*.16)));
 const bh=small&&!compactKeys?38:25;
 const code=s.zPad?glyph('Left'):keyLabel('other');
 dress(v.root,absolute+'inset:0;z-index:3501;');
 if(!peers.length){dress(v.page,off);t.touchPress=false;v.pressedAt=undefined;}
 else{
  const size=bw<66?9:small?10:11;
  dress(v.page,absolute+'pointer-events:auto;cursor:pointer;display:flex;align-items:center;justify-content:center;left:'+(x+buttonX)+'px;top:'+(y+buttonY)+'px;width:'+bw+'px;height:'+bh+'px;text-align:center;white-space:pre;letter-spacing:.15px;font:800 '+size+'px/1.25 monospace;border-radius:4px;border:1px solid #ffffff36;background:'+(held?'#ffb462':'#091820c9')+';color:'+(held?'#0b1421':'#fff5df')+';&:hover{border-color:#ffcf79;}');
  const seats=w.phase==='break'&&w.readyVotes>0?voters(w):0;
  const vote=!seats?'':seats===w.readyVotes?'ALL READY':(bw<66?'RDY ':'READY ')+w.readyVotes+'/'+seats;
  const down=bleedSteps(w,self),action=self.hp>0||down?'PING':'TEAM';
  const key=code+' '+action,detail=down?'HELP':vote||'CREW '+(peers.length+1);
  const caption=key+' · '+detail;
  write(v.page,phone?action+'\n'+(down?'FOR HELP':vote||'HOLD TEAM'):caption.length*7<bw?caption:key);
 }
 const mw=small?Math.min(153,width*.47):Math.min(213,width*.21);
 const left=x+edge,top=y+cy+bh+5;
 const maxH=height-cy-bh-125;
 // A timed dodge or a boss order gets the only free line on phones.
 // Keep the call history and restore any current call after the alert.
 const urgent=small&&(alarm||w.guardPrize>0&&w.guardUntil>w.time||w.enemies.some(e=>
  e.kind===6||e.action>=1&&e.action<=3||e.crawl&&e.windup>w.time&&e.target===w.localId));
 // Use spare space only. Status never displaces a rescue ping, sends
 // a signal or adds a location to the radar.
 const lineCount=fillFeed(v.feed,t,urgent?0:small?1:3);
 const fit=Math.max(1,Math.floor((maxH-lineCount*23)/rowHeight));
 const count=roomy?Math.min(peers.length,held?9:fit):0;
 if(count&&count<peers.length){
  const rank=p=>bleedSteps(w,p)?-1:p.hp>0?p.hp:Infinity;
  peers.sort((a,b)=>rank(a)-rank(b)||a.mark-b.mark);
 }
 const full=held&&(small||fit<peers.length);
 // The held touch roster must clear the sight, the warning, Ping
 // and the right thumb. Short portraits have room for a shallow grid.
 const side=full&&small;
 const aboveSight=canvas.height*.5-20-top;
 const besidePrint=banner&&side&&phone;
 const columns=besidePrint?1:side&&(tiny||compactKeys&&height<475)?2:
  side&&!band&&!compactKeys&&height<710?(aboveSight<85?3:2):1;
 const rows=Math.ceil(count/columns);
 if(side&&rows){
  const room=tiny?canvas.height*.5-y-104:compactKeys?height-top+y-118:columns>1?aboveSight:height-150;
  rowHeight=besidePrint&&height<780?17:clamp(Math.floor(room/rows),tiny?15:17,22);
 }else if(full&&rows)rowHeight=Math.max(18,Math.min(rowHeight,Math.floor(maxH/rows)));
 const afterPrint=banner&&compactKeys?y+height*.23+76:0;
 const tierTop=tiny?y+127:side?Math.min(Math.max(top,afterPrint),y+height-rowHeight*rows-8):top;
 const span=besidePrint?Math.min(mw,Math.floor(width*.235)):tiny?154:columns>1?(compactKeys?Math.floor(canvas.width*.5)-left-24:width-2*edge):
  side?Math.min(mw,Math.floor(canvas.width*.5)-left-(band?72:20)):mw;
 const grid=columns>1?'display:grid;grid-template-columns:repeat('+columns+',minmax(0,1fr));':'';
 dress(v.roster,count?absolute+'left:'+left+'px;top:'+tierTop+'px;width:'+span+'px;'+grid+(full?'background:#0a131fee;border-radius:5px;':''):off);
 for(let j=0;j<v.rows.length;j++){
  const row=v.rows[j];
  if(j>=count){dress(row.card,off);continue;}
  const p=peers[j],color=hue(p.mark),hp=Math.max(0,Math.ceil(p.hp)),steps=bleedSteps(w,p);
  const saving=steps&&p.revive>0,low=hp>0&&hp<35,out=!steps&&!hp;
  const fraction=clamp(saving?p.revive:steps?steps/360:hp/(p.maxHp||100),0,1);
  const amount=Math.round(fraction*100),ink=saving?mint:steps?coral:low?'#ff7748':color;
  const tight=columns>1||rowHeight<21||span<115;
  const tint=saving?'#103d36ee':steps?'#471e18f2':null;
  dress(row.card,base+'position:relative;display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:1px 5px;padding:'+(tiny?'0 2px':tight?'1px 3px':'2px 7px 2px 8px')+';height:'+rowHeight+'px;border-left:3px solid '+color+';'+(tint?'background:linear-gradient(100deg,'+tint+',#0c171ed9);':panel));
  dress(row.who,label+'color:'+(out?'#a1a9ad':color)+';font-size:'+(small?10:12)+'px;');
  write(row.who,shortName(t,p));
  dress(row.badge,text+'font-variant-numeric:tabular-nums;font-size:'+(small?10:11)+'px;color:'+
   (saving?mint:steps||low?coral:out?'#a1a9ad':'#fff5df')+';');
  write(row.badge,steps?(saving&&!tiny?'+'+amount+'% ':tight?'+ ':'DOWN ')+Math.ceil(steps/20)+'s':hp?hp+(tight?'':' HP'):'OUT');
  dress(row.bar,track+'background-image:linear-gradient('+ink+','+ink+');background-size:'+amount+'% 100%;'+
   (reduced||steps||out||row.id!==p.id?'':'transition:background-size .12s linear;'));
  row.id=p.id;
 }
 const messageX=band?x+Math.max(158,Math.round((width-252)*.5)):small&&!compactKeys?x+buttonX+bw+6:left;
 const messageY=band?y+(height<=360||width<=780?61:54):small&&!compactKeys?y+buttonY+8:top+count*rowHeight+4;
 const messageW=band?Math.min(252,x+width-messageX-88):compactKeys?Math.min(226,width*.37):
  small?Math.min(256,width-2*edge-bw-6):Math.min(273,width*.26);
 dress(v.messages,lineCount&&!full?absolute+'left:'+messageX+'px;top:'+messageY+'px;width:'+messageW+'px;':off);
 for(let i=0;i<3;i++)feedLine(v.lines[i],v.feed[i],small);
}
