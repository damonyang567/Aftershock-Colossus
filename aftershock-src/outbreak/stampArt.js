// Native box adaptation of Last Ride Out bwmenu.js drawSeals, recordMark,
// homecoming and runSummary. Only the immutable donor paths become URLs.
import {write,dress} from '../games/kept.js';
import {glyph,pad} from '../games/pad.js';
import {stampGuides,stampProgress} from './stampBook.js';
const off='display:none;pointer-events:none;';
const row='display:flex;align-items:center;justify-content:center;';
const column='display:flex;flex-direction:column;align-items:stretch;';
const font=(size,color,weight=800)=>'font:'+weight+' '+size+'px/1.25 Arial,sans-serif;color:'+color+';';
export function makeAlbum(box){
 const label=()=>box(' '),seals=Array.from({length:8},()=>box(' ',off,null,true));
 const name=label(),tally=label(),notes=label(),retry=box(' ',off,null,true);
 const shelf=box('',off,[name,tally,...seals]);
 const badges=Array.from({length:2},()=>{
  const icon=box(),text=label();
  return {icon,text,wrap:box('',off,[icon,text])};
 });
 const badgeRow=box('',off,badges.map(b=>b.wrap));
 const root=box('',off,[shelf,badgeRow,notes,retry]);
 const head=label(),quote=label(),title=label(),hint=label();
 const home=box('',off,[head,title,quote,hint],true);
 return {name,tally,seals,shelf,badges,badgeRow,root,notes,retry,head,title,quote,hint,home};
}
const sealUrls=[];
function releaseSeals(){
 for(const url of sealUrls)URL.revokeObjectURL(url);
 sealUrls.length=0;
}
const reduced=()=>typeof me!=='undefined'&&(me?.reduceMotion||me?.reduceFlashing);
function stamp(items,n,fresh,progress){
  const [kind,gilt,path]=items[n],solid=kind==="earned"||kind==="new";
  const ink=kind==="new"?"#ffc071":kind==="earned"?"#88dec5":kind==="next"?"#ffcc87":"#94a2a6";
  const stroke=gilt==="currentColor"?ink:gilt;
  const dash=solid?"none":kind==="next"?"7 3":"3 3";
  // Put the meter inside the original 40 px seal. The unfilled part
  // stays dashed so a partial goal can never look like a paid stamp.
  const arc=progress?'<circle cx="20" cy="20" r="18" fill="none" stroke="'+(kind==='next'?ink:'#8edccc')+
   '" stroke-width="3" pathLength="100" stroke-dasharray="'+Math.round(progress.fraction*100)+' 100" transform="rotate(-90 20 20)"/>':'';
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">'+
   '<circle cx="20" cy="20" r="18" fill="'+(solid?ink:"#0a161bd9")+'" stroke="'+stroke+'" stroke-width="2" stroke-opacity="'+(progress?0.4:1)+'" stroke-dasharray="'+dash+'"/>'+arc+
   '<path d="'+path+'" fill="'+(solid?"#122329":ink)+'" fill-rule="evenodd"/></svg>';
  const url=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
  sealUrls.push(url);
  let style="background:url("+url+") center / contain no-repeat;";
  // Stagger just this run's ink. Empty slots never delay the first hit.
  if(kind==="new"&&!reduced())style+="transform:rotate("+(n%2?6:-7)+"deg);@media (prefers-reduced-motion:no-preference){animation:bwStampInk .29s "+(180+55*fresh)+"ms ease-out backwards;}@keyframes bwStampInk{from{opacity:0;scale:1.55}70%{opacity:1;scale:.91}}";
  return style;
}
// Like the stamp artwork, both record icons belong to this recap only.
function recordMark(art,ink){
 let svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+art.view+'" fill="'+ink+'" color="'+ink+'">';
 for(const [d,fill,stroke,width] of art.paths){
  svg+='<path d="'+d+'"'+(fill?' fill="'+fill+'"':'')+(stroke?' stroke="'+stroke+'" stroke-width="'+width+'"':'')+'/>';
 }
 const url=URL.createObjectURL(new Blob([svg+"</svg>"],{type:"image/svg+xml"}));
 sealUrls.push(url);
 return url;
}
let awardUrl="";
function bestMark(){
 if(!awardUrl){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 24" fill="#ffcd84"><path d="m16 1 3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z"/><path d="m1 5 5 6-1 3-3-3zm30 0-5 6 1 3 3-3zM2 14l6 3 1 4-5-3zm28 0-6 3-1 4 5-3z"/></svg>';
  awardUrl=URL.createObjectURL(new Blob([svg],{type:"image/svg+xml"}));
 }
 return awardUrl;
}
export function awardStyle(){
 try{return '&::before{content:"";display:inline-block;width:1.5em;height:1.15em;vertical-align:-.16em;margin-right:.45em;background:url('+bestMark()+') center / contain no-repeat;}';}
 catch{return '';}
}
const replies={
 "First Light":"You left a light on for me. I left one on for you.",
 "Last Lantern":"I see it in your window. Welcome home.",
 "Block Party":"I asked you to leave one light on. You lit the whole block.",
 "Home Together":"I counted the footsteps. You all made it home."
};
const status={new:'New',earned:'Earned',next:'Next',locked:'Locked'};
// Keep one set of URLs. A frozen loss can be drawn hundreds of times, and
// resizing or rotating the display should never re-ink a newly earned seal.
let shown;
function prepare(a,d){
 if(shown===a&&a.data===d)return;
 shown=a;a.data=d;
 a.selected=-1;a.span=0;a.step=0;a.pressed=-1;a.tap=null;
 releaseSeals();
 const guide=d.album==='Co-op stamps'?stampGuides.team:stampGuides.solo;
 const summary=a.summaryFor===d?a.summary:null;
 a.summaryFor=a.summary=null;
 let fresh=0,next='';
 a.details=[];
 a.marks=d.seals.map(([kind],i)=>{
  const [id,name,goal]=guide[i];
  const progress=(kind==='next'||kind==='locked')&&stampProgress(id,summary,d);
  if(kind==='next'&&progress)next=name+'  ·  '+progress.label+'  —  '+(progress.hint||goal);
  a.details.push(name+'  ·  '+status[kind]+(progress?'  ·  '+progress.label:'')+'  —  '+(progress?.hint||goal));
  try{return stamp(d.seals,i,kind==='new'?fresh++:0,progress);}catch{return '';}
 });
 const records=d.goals.filter(g=>g.lantern);
 for(let i=0;i<a.badges.length;i++){
  const b=a.badges[i],goal=records[i];
  b.goal=goal;b.url='';
  if(!goal)continue;
  b.ink=goal.lantern.block?'#8df8db':'#ffd886';
  try{b.url=recordMark(goal.lantern,b.ink);}catch{}
  write(b.text,[goal.label,goal.value].filter(Boolean).join(' '));
 }
 a.nRecords=records.length;
 a.note=d.goals.filter(g=>!g.action&&!g.lantern).map(g=>
  [g.label,g.label==='Next'&&next||g.value].filter(Boolean).join('  ')).join('    ·    ');
 a.action=d.goals.find(g=>g.action);
}
// A scroll may start on a seal. Match the chart's release gesture and
// discard it if the finger, scroll position or layout has moved.
function pick(a,span,h,touch){
 let i=-1;
 for(let j=0;j<a.data.seals.length;j++)if(a.seals[j].press?.pressed){i=j;break;}
 const fresh=i>=0&&i!==a.pressed;
 a.pressed=i;
 if(!touch){a.tap=null;return fresh?i:-1;}
 if(!fresh&&!a.tap)return -1;
 const scroll=a.scroller?.scroll?.y||0;
 if(fresh){
  if(a.seals[i].press.released===undefined){a.tap=null;return i;}
  a.tap={i,scroll,x:pointer.x,y:pointer.y,span,h};
 }
 const t=a.tap;
 if(!t)return -1;
 const press=a.seals[t.i].press;
 if(t.span!==span||t.h!==h||Math.abs(t.scroll-scroll)>5||(t.x-pointer.x)**2+(t.y-pointer.y)**2>144)a.tap=null;
 else if(press?.released){a.tap=null;return t.i;}
 else if(!press?.pressed&&press?.held===false)a.tap=null;
 return -1;
}
export function displayAlbum(a,d,span,h,retryKey){
 if(!d?.seals?.length){
  if(shown===a){releaseSeals();shown=null;}
  a.action=a.data=a.tap=a.summary=a.summaryFor=null;a.span=0;
  dress(a.root,off);return;
 }
 prepare(a,d);
 // Keep the original eight boxes and the existing notes line. A tap
 // inspects one seal, a second tap returns to the suggested next run.
 let selected=a.selected;
 // The D-pad includes the summary as a stop. Leave confirm, exit and
 // the guided retry on their original buttons, even during inspection.
 const gamepad=pad.active,step=gamepad?Number(!!pad.Right?.pressed)-Number(!!pad.Left?.pressed):0;
 if(step&&step!==a.step){
  const stops=d.seals.length+1;
  selected=(selected+1+step+stops)%stops-1;
 }
 a.step=step;
 const touch=typeof pointer!=='undefined'&&pointer.touch;
 const tapped=pick(a,span,h,touch);
 if(tapped>=0)selected=selected===tapped?-1:tapped;
 if(a.span===span&&a.height===h&&a.key===retryKey&&a.selected===selected&&a.pad===gamepad&&a.touch===touch)return;
 a.span=span;a.height=h;a.key=retryKey;a.selected=selected;a.pad=gamepad;a.touch=touch;
 const short=h<435,mini=h<330,small=span<504;
 const gap=mini?2:short||small?4:7,em=mini?10:short||small?11:13;
 const cols=span<(touch?356:292)?4:8;
 dress(a.root,column+'flex-shrink:0;gap:'+gap+'px;');
 const grid='display:grid;align-items:center;grid-template-columns:'+(small?'':'auto auto ')+
  'repeat('+cols+',minmax(0,1fr));';
 dress(a.shelf,grid+'gap:'+gap+'px;border-top:1px solid #fff1c835;padding-top:'+gap+'px;');
 const hint=gamepad?'← →  Browse':selected<0?(touch?'Tap a stamp':'Select a stamp'):(touch?'Tap again to close':'Select to close');
 write(a.name,d.album.toUpperCase()+(small?'   ·   ':'\n')+hint);
 dress(a.name,font(small||short?10:11,'#f4edda',800)+'text-align:left;white-space:pre-line;'+
  (small?'grid-column:span '+(cols-1)+';':'width:108px;'));
 write(a.tally,d.tally);dress(a.tally,font(em+1,'#ffcd84',900)+'white-space:nowrap;font-variant-numeric:tabular-nums;');
 const size=short?23:small?29:39;
 const cellStyle=row+'height:'+(mini?30:short?34:40)+'px;min-width:0;cursor:pointer;pointer-events:auto;touch-action:pan-y;'+
  'border-radius:5px;&:hover{background-color:#fff1c815;}&:active{background-color:#ffcf7340;}';
 for(let i=0;i<a.seals.length;i++){
  const cell=a.seals[i],mark=a.marks[i],state=d.seals[i]?.[0];
  if(!state){dress(cell,off);continue;}
  write(cell,mark?'':state==='new'?'★':state==='earned'?'✓':state==='next'?'›':'·');
  dress(cell,cellStyle+(mark?mark+'background-size:min(100%, '+size+'px) auto;':
   font(em+3,'#ffcc87')+'border:1px solid #94a2a6;')+
   (i===selected?'outline:2px solid #ffdc9a;outline-offset:-1px;background-color:#ffce721f;':''));
 }
 dress(a.badgeRow,a.nRecords?row+'flex-wrap:wrap;gap:4px 14px;':off);
 for(const b of a.badges){
  if(!b.goal){dress(b.wrap,off);continue;}
  dress(b.wrap,row+'gap:5px;');
  dress(b.icon,b.url?'width:'+em*(b.goal.lantern.block?1.8:1.2)+'px;height:'+em*1.4+'px;background:url('+b.url+') center / contain no-repeat;':off);
  dress(b.text,font(em,b.ink));
 }
 const note=selected<0?a.note:a.details[selected];
 write(a.notes,note);dress(a.notes,note?font(em,selected<0?'#f4edda':'#ffdc9a',700)+'text-wrap:balance;':off);
 if(!a.action){dress(a.retry,off);return;}
 write(a.retry,(retryKey?retryKey+'    ':'')+a.action.label+'   '+a.action.value);
 dress(a.retry,row+font(em,'#bcecff')+'pointer-events:auto;cursor:pointer;min-height:'+(mini?32:short?36:44)+'px;padding:2px 7px;box-sizing:border-box;border:1px solid #60d4ff85;border-radius:4px;background:#143340ad;&:hover{background:#19516a;}&:active{background:#256985;border-color:#bcecff;}');
}
const replyEntry=timing=>'@media (prefers-reduced-motion:no-preference){animation:bwReply '+timing+' ease-out backwards;}@keyframes bwReply{from{opacity:0;translate:0 1.5vh}}';
const entry=replyEntry('.7s .2s'),answer=replyEntry('.6s .75s');
export function homecoming(v,s,d,width,h){
 const a=v.report.art,r=s.survivalReport,now=typeof time==='undefined'?NaN:time.now;
 // Transfer only this recap's extra counters, once. A restored album
 // can also be drawn directly with just the formatted scorecard.
 if(d&&d!==a.data&&r?.result===d){a.summaryFor=d;a.summary=r.summary;}
 a.scroller=v.report.root;
 if(!r||!d||!replies[d.title]||!Number.isFinite(now)){dress(a.home,off);return false;}
 if(r.replyUntil==null)r.replyUntil=now+4.4;
 if(a.home.press.pressed)r.replyUntil=0;
 if(r.replyUntil<=now){dress(a.home,off);return false;}
 a.span=0;
 const narrow=h<=440;
 for(const b of [v.map,v.title,v.summary,v.primary,v.invite,v.back,v.report.bar,v.report.figures,v.report.credit,v.report.tip,a.root])dress(b,off);
 dress(v.dialog,'position:absolute;inset:0;pointer-events:none;');
 dress(v.reportFrame,'position:absolute;inset:0;pointer-events:none;');
 dress(v.report.root,'position:absolute;inset:0;pointer-events:none;');
 dress(a.home,'position:absolute;inset:0;pointer-events:auto;cursor:pointer;'+column+
  'justify-content:flex-end;gap:1.6vh;padding:0 4vw 5vh;box-sizing:border-box;text-align:center;text-shadow:0 2px 14px #091017cf;background:linear-gradient(0deg,#060e14f5,#091318b8 24%,#09131855 41%,transparent 58%);');
 const intro=reduced()?'':entry;
 write(a.head,'VICTORY');dress(a.head,font(narrow?11:15,'#ffdc9a')+'letter-spacing:.45em;'+intro);
 write(a.title,d.title.toUpperCase());dress(a.title,font(Math.floor(Math.min(width*.096,h*.108,128)),'#ffe2a2',1000)+'letter-spacing:-.012em;word-spacing:.035em;transform:skew(-4deg);'+intro);
 write(a.quote,'East Block    “'+replies[d.title]+'”');
 dress(a.quote,'font:italic 500 '+(narrow?'clamp(13px,3.1vh,16px)':'clamp(16px,2.7vh,33px)')+'/1.3 Georgia,serif;text-wrap:balance;color:#f4edda;'+(intro?answer:''));
 write(a.hint,s.zPad?glyph('A')+'   CONTINUE':typeof pointer!=='undefined'&&pointer.touch?'TAP TO CONTINUE':'CLICK TO CONTINUE');
 dress(a.hint,font(narrow?10:12,'#f4edda')+'padding-top:3vh;letter-spacing:.14em;');
 return true;
}
