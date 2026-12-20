// Outbreak hud.js and hud.css, north-up street radar. The winged Gale, Vesper
// bolt, supply bars and survivor arrow keep the original proportions.
// The ship chart follows your current deck. The right-hand figures on
// the expanded chart measure the actual 3D distance to each destination.
import {dress,write} from '../games/kept.js';
import {keyLabel} from '../games/bindings.js';
import {glyph} from '../games/pad.js';
import {survey,courtSurvey,paints,lanes} from './survey.js';
import {zombieName} from '../games/entry.js';
import {stopOrder,refreshSites,choosePin,pinnedSite,arrived} from './wayfinding.js';
import {currentCourse} from './course.js';
import {keepsakes,rewards} from './visual/rewards.js';
import {bearing,contacts,projectGuide,windfallMark} from './chartInk.js';
import {extraStops,needsStock,quote,retryPin} from './chartStops.js';
import {chartRoute,lightGuide} from './chartPath.js';
import {breakSeconds} from './waveInk.js';
const hide='display:none;pointer-events:none;';
const at='position:absolute;pointer-events:none;box-sizing:border-box;';
const fill=at+'inset:0;';
const text='font:700 11px/1.2 Arial,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums;color:#f5eedb;';
const shadow='text-shadow:0 1px 2px #061016,0 0 6px #061016;';
const clip='overflow:hidden;text-overflow:ellipsis;';
const brass='#ffd079',cream='#f5eedb',accent='#68ffb2',sea='#7fe1ed';
const names=['Meridian','Lower machinery','Marina','Garage','Casino','Promenade','Bridge','Suites','Pool deck','Slide tower'];
const palette=['#0c2535','#233746','#617071','#7f8983','#353f4a','#347f91','#d0a461'];
const streets=['#142533','#7c898a','#525e64','#485357','#303a43'];
const yards=['#142533','#818b90','#37584e','#687d75','#25313f','#475059','#233d37'];
const shapes={
 glowN:'circle(46%)',glowS:'circle(46%)',glowE:'circle(46%)',
 light:'polygon(50% 0,66% 32%,100% 36%,76% 60%,82% 95%,50% 78%,18% 95%,24% 60%,0 36%,34% 32%)',
 northCut:'polygon(0 100%,0 12%,100% 12%,100% 100%,77% 100%,77% 31%,23% 31%,23% 100%)',
 southCut:'polygon(0 100%,0 12%,100% 12%,100% 100%,77% 100%,77% 31%,23% 31%,23% 100%)',
 paper:'polygon(0 14%,100% 14%,50% 56%,0 14%,0 28%,50% 71%,100% 28%,100% 86%,0 86%)',
 call:'polygon(0 12%,22% 0,43% 27%,32% 40%,61% 69%,74% 58%,100% 78%,88% 100%,65% 95%,34% 69%,7% 35%)',
 verge:'polygon(0 26%,24% 26%,29% 8%,50% 30%,71% 8%,76% 26%,100% 26%,50% 96%)',
 rain:'polygon(0 16%,100% 16%,100% 36%,88% 50%,100% 64%,100% 84%,0 84%,0 64%,12% 50%,0 36%)',
 gale:'polygon(0 24%,35% 29%,50% 0,65% 29%,100% 24%,84% 55%,65% 63%,50% 100%,35% 63%,16% 55%)',
 vesper:'polygon(57% 0,10% 58%,43% 58%,36% 100%,93% 34%,61% 34%)',
 player:'polygon(50% 0,100% 100%,50% 81%,0 100%)',
 ammo:'polygon(0 16%,21% 16%,21% 86%,39% 86%,39% 16%,61% 16%,61% 86%,79% 86%,79% 16%,100% 16%,100% 92%,0 92%)',
 armor:'polygon(50% 0,92% 15%,85% 63%,70% 83%,50% 100%,30% 83%,15% 63%,8% 15%)',
 aid:'polygon(35% 0,65% 0,65% 35%,100% 35%,100% 65%,65% 65%,65% 100%,35% 100%,35% 65%,0 65%,0 35%,35% 35%)',
 gift:'polygon(50% 0,100% 50%,50% 100%,0 50%)',
 lastStand:'polygon(12% 0,90% 0,74% 25%,90% 50%,28% 50%,28% 100%,12% 100%)',
 power:'polygon(55% 0,12% 60%,43% 60%,39% 100%,90% 33%,59% 33%)',
 garage:'polygon(0 30%,50% 0,100% 30%,100% 100%,77% 100%,77% 47%,23% 47%,23% 100%,0 100%)',
 wall:'inset(9% round 14%)',peer:'circle(47%)'
};
const colors={glowN:'#ffbf59',glowS:'#ffbf59',glowE:'#ffbf59',light:'#ffd077',northCut:'#ffc550',southCut:'#ffc550',paper:'#ff9ed1',call:'#68fff3',verge:'#95f5a0',garageAmmo:'#ffba65',rain:'#9ff3ff',streetAmmo:'#75ffc7',lastStand:'#ff867d',power:'#ffde63',garage:'#ffae53',gale:accent,vesper:'#eb9bff',armor:'#8acbff',ammo:brass,aid:'#ff725a',player:cream,wall:'#ffab63',gift:'#ffdb72',foe:'#ff5638'};
const party=['#71e2c6','#ffc078','#8bc7ff','#f4a8d8','#d6dc81','#84d6ea','#d9b1fa'];
const money=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,',');
const clamp=(n,l,h)=>Math.max(l,Math.min(n,h));
const dist=(p,a)=>Math.hypot(a.x-p.x,a.z-p.z,a.y-p.y);
const meters=(p,a,route)=>Math.round(route?.length??dist(p,a))+'m';
function vertical(a,p){return a.y-p.y>2.4?'▲':p.y-a.y>2.4?'▼':'';}
export function sheetFor(map,y){
 if(map!==5)return 0;
 return y>52?9:y>=40.5?8:y>=33.25?7:y>=26.75?6:y>=20?5:y>=10?4:y>=2.8?3:y>=-1.65?2:1;
}
export function radarSize(phone,w,h){
 return Math.round(phone?clamp(Math.min(w*.18,h*.205),60,82):
   w<=760||h<=540?clamp(w*.16,76,101):clamp(Math.min(w*.13,h*.2),104,171));
}
function node(style=hide,children,live=false){
 const p={style};if(children)p.children=children;else p.text=' ';
 if(live)p.press={};
 return spawn(p);
}
function marker(){
 const face=node(),level=node(),stem=node();
 return {face,level,stem,box:node(hide,[stem,face,level])};
}
function ticket(){
 const number=node(),name=node(),cost=node(),range=node();
 return {number,name,cost,range,box:node(hide,[number,name,cost,range],true)};
}
export function makeRadar(){
 const chart=node(),north=node(),arrow=node(),caption=node(),key=node(),cover=node(hide,null,true),title=node(),note=node(),footer=node(),help=node(),tap=node(hide,null,true);
 const pins=Array.from({length:35},marker),list=Array.from({length:stopOrder.length},ticket);
 const dots=node(),flank=node(),windfall=node(),tally=node(),clue=node(),cell=node(),stem=node(),beacon=node(hide,[cell,stem]);
 const steps=Array.from({length:24},()=>node()),spot=node(),pick=node(hide,null,true),close=node(hide,null,true),level=node();
 const ticks=node();
 const face=node(hide,[chart,ticks,...steps,spot,...pins.map(i=>i.box),dots,flank,windfall,arrow,north,pick]);
 const shelf=spawn({style:hide,scroll:{},children:list.map(a=>a.box)});
 const root=node(hide,[beacon,cover,face,title,note,tally,clue,shelf,footer,help,caption,level,key,tap,close]);
 return {shelf,ticks,windfall,contacts:dots,flank,tally,clue,cell,stem,beacon,steps,spot,pick,close,level,hits:[],root,chart,face,arrow,north,caption,key,cover,title,note,footer,help,tap,pins,list,sites:[],old:0,rows:0,deck:-1,next:-1,last:-1};
}
// Upload just one static image per floor. Turns update only the survivor
// pointer. A borrowed HUD surface never retains an obsolete async result.
const sheets=new Map();
function imageFor(deck,now,sheet){
 let a=sheets.get(sheet);
 if(a&&(a.url||a.busy||a.next>now&&a.next-now<5))return a.url;
 if(typeof OffscreenCanvas!=='function'||typeof URL==='undefined'||typeof URL.createObjectURL!=='function')return '';
 if(!a){a={url:'',busy:false,next:0};sheets.set(sheet,a);}
 const failed=()=>{a.busy=false;a.next=now+4;};
 try{
  const [,x0,z0,w,h,code]=sheet,scale=typeof detail==="number"&&detail<.82?2:4;
  const page=new OffscreenCanvas(w*scale,h*scale),ctx=page.getContext('2d');
  if(!ctx||!page.convertToBlob){failed();return '';}
  const ink=deck?palette:sheet===courtSurvey?yards:streets;
  const image=ctx.createImageData(w*scale,h*scale);
  const bytes=new Uint32Array(image.data.buffer);
  const tint=ink.map(rgb=>0xff000000+parseInt(rgb.slice(5),16)*65536+parseInt(rgb.slice(3,5),16)*256+parseInt(rgb.slice(1,3),16));
  let cell=0;
  for(let j=0;j<code.length;j+=2){
   const run=64*paints.indexOf(code[j])+paints.indexOf(code[j+1]);
   const color=tint[run>>9];
   const end=cell+(run&511)+1;
   while(cell<end){
    const y=Math.floor(cell/w),line=Math.min(end,(1+y)*w),start=scale*(cell+(scale-1)*y*w),limit=start+scale*(line-cell);
    for(let k=0;k<scale;k++)bytes.fill(color,start+k*w*scale,limit+k*w*scale);
    cell=line;
   }
  }
  ctx.putImageData(image,0,0);
  ctx.fillStyle='#f4ecda0c';
  for(let i=0;i<w*scale;i+=10*scale)ctx.fillRect(i,0,1,h*scale);
  for(let j=0;j<h*scale;j+=10*scale)ctx.fillRect(0,j,w*scale,1);
  if(deck){
   // Follow the same landings as the gold, teal and blue wayfinding
   // plaques on the ship. Each segment stops at the next deck change.
   ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([1.5*scale,1.6*scale]);
   const tones=['#ffbf5c','#79f9dd','#88ccff'];
   for(let j=lanes[deck].length-1;j>=0;j--){
    const path=lanes[deck][j];
    ctx.strokeStyle=tones[path[0]];ctx.lineWidth=.55*scale;ctx.beginPath();
    for(let i=1;i<path.length-1;i+=2)ctx.lineTo((path[i]-x0)*scale,(path[i+1]-z0)*scale);
    ctx.stroke();
   }
  }
  a.busy=true;
  page.convertToBlob({type:'image/png'}).then(blob=>{
   if(!blob?.size||ctx.isContextLost?.())return failed();
   a.url=URL.createObjectURL(blob);a.busy=false;
  }).catch(failed);
 }catch{failed();}
 return '';
}
const services={gale:['Gale Post',500],vesper:['Vesper',1000],armor:['Armor',1750],ammo:['Ammo',100]};
function aimPoint(q,p,sites,chosen,nav){
 let nearest=null,best=Infinity;
 for(const o of q.players){
  if(o.away||o.id===p.id||o.hp>0||o.downUntil<=q.time)continue;
  const d=dist(p,o);
  if(d<best){nearest=o;best=d;}
 }
 if(nearest)return {site:nearest,label:'Revive',color:colors.aid};
 if(chosen?.kind==='parade')return {site:chosen,label:chosen.name,color:chosen.costInk};
 if(chosen)return {site:chosen,label:quote(chosen.kind,p,q,chosen,nav).name,color:chosen.costInk||colors[chosen.kind]||brass};
 const g=p.gear,j=g.slot;
 const target=g.post===2?'gale':q.phase==='break'&&!g['r'+j]&&g['a'+j]<=5&&g['g'+j]!==12?'ammo':
  q.phase==='break'&&j!==2?((g['t'+j]||0)<5&&p.points>=((g['t'+j]||0)+1)*1000?'vesper':(p.points>=500||p.treat===2&&p.treatTicks>0)?'gale':''):'';
 if(target)for(const a of sites)if(a.kind===target)return {site:a,label:services[target][0],color:colors[target]};
 return null;
}
// The source raster reserves the player arrow first, then moves colliding
// landmarks out along their bearing. A short leader retains their true point.
function layout(used,x,y,cx,cy,r,limit,priority){
 const dx=x-cx,dy=y-cy,d=Math.hypot(dx,dy);
 const angle=Math.atan2(dy,dx);
 let angleAt=angle,radius=Math.min(limit,d);
 // Keep the small dial truthful. A shop that cannot fit along its
 // bearing yields to the active pin. The numbered chart can use leaders.
 for(let n=0;n<(priority?24:1);n++){
  const rot=n===0?0:((n&1?1:-1)*Math.ceil(n/2)*.33);
  const u=Math.cos(angle+rot),v=Math.sin(angle+rot);
  // A distant objective can land directly under N. Slide it inward
  // before trying a leader at a different angle on a crowded dial.
  let t;
  for(let sign=1;sign>=(priority&&!n?-1:1);sign-=2){
   t=Math.min(d,limit);
   // Each push can run into a landmark already visited on this ray.
   for(let pass=0;pass<used.length&&t>=0&&t<=limit+.001;pass++){
    const start=t;
    for(const a of used){
     const px=a.x-cx,py=a.y-cy;
     const across=px*v-py*u,along=px*u+py*v;
     const space=(r+a.r+1)**2-across*across;
     if(space>0&&(t-along)**2<space-.001)t=along+sign*Math.sqrt(space);
    }
    if(start===t)break;
   }
   if(t>=0&&t<=limit+.001)break;
  }
  if(t>=0&&t<=limit+.001){angleAt=angle+rot;radius=t;break;}
  if(!priority)return null;
  if(n===23){
   // Many off-deck sites can project to one point on the rim. Try
   // inner rings as well before giving up the numbered touch target.
   let best=Infinity;
   for(let radial=limit;radial>r;radial-=1.6*r){
    const slices=Math.max(8,Math.floor(3*radial/r));
    for(let j=0;j<slices;j++){
     const bearing=angle+j*Math.PI*2/slices;
     const xx=cx+Math.cos(bearing)*radial,yy=cy+Math.sin(bearing)*radial;
     const cost=(xx-x)**2+(yy-y)**2;
     if(cost>=best||used.some(a=>(xx-a.x)**2+(yy-a.y)**2<(r+a.r+1)**2))continue;
     best=cost;angleAt=bearing;radius=radial;
    }
    if(best<Infinity)break;
   }
   if(best===Infinity)return null;
  }
 }
 // Reserve the actual painted centre. Rounding only in decorate can
 // move two neighbours into each other and offset a tap on their seam.
 const ox=Math.round(cx+Math.cos(angleAt)*radius),oy=Math.round(cy+Math.sin(angleAt)*radius);
 used.push({x:ox,y:oy,r});
 return [ox,oy];
}
function decorate(v,kind,color,vertical,x,y,sz,stamp,originX,originY,mark){
 const u=Math.round(x),t=Math.round(y),r=sz*.5;
 dress(v.box,at+'left:'+u+'px;top:'+t+'px;width:0;height:0;');
 dress(v.face,at+'left:-'+r+'px;top:-'+r+'px;width:'+sz+'px;height:'+sz+'px;display:flex;align-items:center;justify-content:center;background:'+color+';color:#112431;font:bold '+Math.max(9,sz*.61)+'px/1 Arial;'+
  (mark?'outline:2px solid #fff;outline-offset:1px;':'')+(stamp?'border:1px solid #0c1e2a;border-radius:50%;box-shadow:0 0 4px #0009;':'clip-path:'+(shapes[kind]||shapes.peer)+';'));
 write(v.face,stamp||'');
 dress(v.level,vertical?at+text+shadow+'left:'+Math.round(r*.67)+'px;top:'+(vertical==='▲'?-r-6:r-3)+'px;color:'+color+';font-size:8px;':hide);
 if(vertical)write(v.level,vertical);
 const d=Math.hypot(originX-u,originY-t);
 dress(v.stem,d>r+2?at+'width:'+Math.round(d)+'px;height:1px;background:#f8ecce96;transform-origin:0 0;transform:rotate('+Math.atan2(originY-t,originX-u)+'rad);':hide);
}
function ticketRow(v,index,y,h,offer,range,color,small,mark,touch){
 const {name:label,price,affordable,muted}=offer;
 dress(v.box,at+'right:0;top:'+y+'px;height:'+h+'px;width:100%;display:flex;align-items:center;gap:'+(small?4:7)+'px;border-top:1px solid #ececd01b;'+
  (touch?'pointer-events:auto;touch-action:pan-y;':'')+(mark?'background:linear-gradient(90deg,'+color+'34,transparent);box-shadow:-3px 0 '+color+';padding-left:4px;':''));
 const font=small?10:13;
 dress(v.number,text+'color:#0c1c28;font-size:'+(small?9:11)+'px;background:'+color+';border-radius:50%;width:'+(small?14:18)+'px;aspect-ratio:1;text-align:center;display:grid;place-items:center;flex:none;'+(mark?'outline:2px solid #fff;outline-offset:1px;':''));
 write(v.number,index);
 dress(v.name,text+clip+'color:'+(mark?color:affordable?'#afffdb':muted?'#a0b0b5':'#f4edda')+';font-size:'+font+'px;flex:1;min-width:0;'+
  (!mark&&muted?'font-weight:400;':'')+(affordable?'&::before{content:"✓ ";color:#85ffca;}':''));write(v.name,label);
 dress(v.cost,text+'color:'+(muted?'#a0b0b5':brass)+';font-size:'+font+'px;text-align:right;');write(v.cost,price);
 dress(v.range,text+'color:#a9c4c9;font-size:'+font+'px;width:'+(small?40:56)+'px;text-align:right;');write(v.range,range);
}
// Touch hit testing uses the displaced dots from the last visible frame.
// A disappearing rack must not select the next row under the finger.
function touchPin(v){
 // chart.js touchInput: wait for release. A finger scrolling the list
 // must not repeatedly switch objectives under the moving fingertip.
 const scroll=v.shelf.scroll?.y||0;
 const record=(box,key,center)=>{
  const ammo=key==='streetAmmo'?v.sites.find(s=>s.kind===key)?.id:null;
  const request={key,center,ammo};
  if(box.press.released===undefined)return request;
  v.pending={box,request,x:pointer.x,y:pointer.y,scroll};
  return null;
 };
 for(let i=0;i<v.rows;i++){
  const row=v.list[i];
  if(row.box.press?.pressed){
   const early=record(row.box,row.kind,false);
   if(early)return early;
  }
 }
 if(v.pick.press?.pressed){
  let win=null,best=21;
  for(const hit of v.hits){
   const d=Math.hypot(pointer.x-hit.x,pointer.y-hit.y);
   if(d<best){best=d;win=hit;}
  }
  if(win){
   const early=record(v.pick,win.key,true);
   if(early)return early;
  }
 }
 const tap=v.pending;
 if(!tap)return null;
 if(Math.abs(scroll-tap.scroll)>5||Math.hypot(pointer.x-tap.x,pointer.y-tap.y)>12)v.pending=null;
 else if(tap.box.press?.released){v.pending=null;return tap.request;}
 return null;
}
function chartList(v,legend,top,height,rowH,sites,pinned,phone,request,wasOpen){
 const scroll=v.shelf.scroll;
 dress(v.shelf,at+'right:0;top:'+top+'px;width:'+legend+'px;height:'+height+'px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;overscroll-behavior:contain;'+
  (phone?'pointer-events:auto;touch-action:pan-y;':''));
 const index=pinned?sites.indexOf(pinned):-1;
 if(scroll&&(!wasOpen||!phone&&v.idx!==index||request?.center)){
  const y=scroll.y||0,offset=Math.max(0,index)*rowH;
  if(index<0)scroll.y=0;
  else if(!wasOpen||request?.center||offset<y||offset+rowH>y+height){
   const centre=(height-rowH)*.5;
   scroll.y=clamp(offset-(phone?Math.round(centre/rowH)*rowH:centre),0,Math.max(0,sites.length*rowH-height));
  }
 }
 v.idx=index;
}
function traceRoute(v,p,site,route,unit,cx,cy,deck,ink){
 let n=0,u=cx,t=cy;
 if(site){
  const line=route?.line||[site];
  for(let i=route?.at||0;i<line.length&&n<v.steps.length;i++){
   const a=line[i],x=cx+(a.x-p.x)*unit,y=cy+(a.z-p.z)*unit;
   const dx=x-u,dy=y-t,len=Math.hypot(dx,dy);
   if(len>1){
    dress(v.steps[n++],at+'top:'+Math.round(t)+'px;left:'+Math.round(u)+'px;width:'+Math.round(len)+'px;height:0;border-top:2px dashed '+ink+';opacity:.91;transform-origin:0 0;transform:rotate('+Math.atan2(dy,dx)+'rad);');
    u=x;t=y;
   }
   if(deck&&sheetFor(5,a.y)!==deck)break;
  }
 }
 for(let i=n;i<(v.stepCount||0);i++)dress(v.steps[i],hide);
 v.stepCount=n;
 const point=route?.line[route.at];
 dress(v.spot,point?at+'left:'+(cx+(point.x-p.x)*unit-4)+'px;top:'+(cy+(point.z-p.z)*unit-4)+'px;width:8px;height:8px;border:2px solid #fff;background:'+ink+';transform:rotate(45deg);':hide);
}
function shortcuts(sites){
 const parts=[];
 let first=0;
 for(let i=1;i<=10;i++){
  const present=sites.some(a=>a.kind===stopOrder[i-1]);
  if(i<10&&present){if(!first)first=i;continue;}
  if(first){parts.push(first===i-1?String(first):first+'–'+(i-1));first=0;}
  if(i===10&&present)parts.push('0');
 }
 if(sites.some(a=>a.kind==='lastStand'))parts.push(keyLabel('tower'));
 return parts.length?parts.join(' / ')+', ':'';
}
const wp=(s)=>'hold '+(s.zPad?glyph('Back'):keyLabel('train'))+' / map';
const mast=at+text+'font-size:14px;letter-spacing:1px;color:'+cream+';';
const titleInk=at+text+'color:#b2cbd1;letter-spacing:.6px;';
export function radarStep(v,s,q,p,phone,x,y,right,bottom,w,h,warningBottom=0,warningRight=0){
 if(w<190||h<185){
  // A transiently tiny safe area must not leave an invisible touch
  // chart locking the controls, or reuse its hidden root on resize.
  v.open=false;v.pending=null;v.next=-1;s.zMapTap=false;
  dress(v.root,hide);return;
 }
 if(!v.close)return;
 const changedRun=v.seed!==undefined&&(v.seed!==q.seed||v.game!==s.game||v.id!==p.id);
 if(changedRun){v.pending=null;v.casePin=null;v.turn=null;v.guide=null;v.signal=0;v.bearing=null;s.zPin=null;s.zMapTap=false;v.notice='';v.departed=0;}
 if(!phone||p.hp<=0)s.zMapTap=false;
 else if(v.open&&v.close.press.pressed){s.zMapTap=false;s.zChartHeld=false;}
 else if(!v.open&&v.tap.press.pressed)s.zMapTap=true;
 const open=!!(p.hp>0&&(phone?s.zMapTap||v.tap.press.held:s.zChartHeld));
 const request=!changedRun&&open?(phone&&v.open?touchPin(v):s.zChartPick):null;
 s.zChartPick=null;
 const d=radarSize(phone,w,h),margin=phone?8:18;
 const deck=sheetFor(s.game,p.y);
 const yaw=q.yaw||0;
 const now=typeof time!=='undefined'?time.now:q.time;
 const tiny=w<700||h<440,por=w<530&&h>=w;
 const analog=open&&tiny;
 const heldWidth=Math.min(800,w-(tiny?24:78)),heldHeight=Math.min(540,h-(tiny?24:60));
 const W=open?Math.round(heldWidth):d,H=open?Math.round(heldHeight):d;
 const legend=open?(por?W:Math.min(tiny?209:294,Math.round(W*.45))):0;
 const gutter=open?(tiny?9:16):0;
 const head=open?(tiny?(phone?40:35):43):0,foot=open?(tiny?23:33):0;
 const tickets=por&&open?Math.min(10*35,Math.floor((H-head-foot)*.58)):0;
 const fw=open?W-(por?0:legend+gutter):W,fh=open?H-head-foot-tickets:H;
 const cx=fw/2,cy=fh/2;
 const dx=open?Math.round(x+(w-W)/2):Math.round(x+w-d-margin);
 const dy=open?Math.round(y+(h-H)/2):Math.round(y+margin);
 const wasOpen=v.open;
 const countdown=q.phase==='break'?breakSeconds(q.nextWave,q.time):-1;
 const realTime=!!request||changedRun||now<v.last||now>=v.next||v.deck!==deck||v.open!==open||v.seed!==q.seed||v.W!==W||v.H!==H||v.phone!==phone||v.dx!==dx||v.dy!==dy||v.zPad!==s.zPad||
  v.warningBottom!==warningBottom||v.warningRight!==warningRight||v.countdown!==countdown;
 const self=open?15:phone?9:Math.max(10,Math.min(15,fw*.091)),dot=self*.5;
 const rounded=Math.round(yaw*240)/240;
 dress(v.arrow,at+'width:'+self+'px;height:'+self+'px;left:'+(cx-dot)+'px;top:'+(cy-dot)+'px;background:'+cream+';clip-path:'+shapes.player+';transform:rotate('+(-rounded)+'rad);');
 // Match Outbreak's 65 ms threat scan without re-running pathfinding,
 // checking shop support or rebuilding the map legend at that cadence.
 const size=open?analog?15:19:phone?8:clamp(d*.077,9,13);
 if(!realTime){
  if(!open&&now>=v.nextContact){
   contacts(v,q,p,s.outbreakNav,fw/100,cx,cy,false,size*.5);
   v.nextContact=now+.065;
  }
  projectGuide(v,q,p,phone);return;
 }
 const switched=changedRun||v.seed!==q.seed||v.deck!==deck||now<v.last||v.survey!==s.outbreakNav;
 v.survey=s.outbreakNav;
 v.game=s.game;v.id=p.id;v.W=W;v.H=H;v.phone=phone;v.open=open;v.seed=q.seed;v.deck=deck;v.last=now;v.dx=dx;v.dy=dy;v.zPad=s.zPad;
 v.warningBottom=warningBottom;v.warningRight=warningRight;v.noteFoot=0;v.countdown=countdown;
 v.next=now+(open?.095:.13);
 dress(v.root,at+'left:'+dx+'px;top:'+dy+'px;width:'+W+'px;height:'+H+'px;z-index:'+(open?7:1)+';');
 dress(v.tap,phone&&!open&&p.hp>0?at+'pointer-events:auto;left:'+(Math.round(x+w-d-margin)-dx)+'px;top:'+(Math.round(y+margin)-dy)+'px;width:'+d+'px;height:'+d+'px;border-radius:50%;':hide);
 const nav=s.outbreakNav;
 const sites=v.sites,hadStops=sites.length&&!changedRun&&wasOpen;
 const wasCase=s.zPin==='streetAmmo';
 if(hadStops)choosePin(s,request,sites);
 if(s.zPin==='streetAmmo'&&!wasCase)v.casePin=request?.ammo??sites.find(a=>a.kind==='streetAmmo')?.id;
 refreshSites(v,nav,q,now,switched||!!request);
 extraStops(v,s,q,p,nav,open,wasCase);
 if(!hadStops)choosePin(s,request,sites);
 if(s.zPin==='streetAmmo'&&v.casePin==null)v.casePin=sites.find(a=>a.kind==='streetAmmo')?.id;
 // The power switch opens a route to the Coil. Continue that errand
 // once only. A manually selected destination always wins.
 if(changedRun||request){v.signal=v.followUntil=v.suggestUntil=0;}
 else if(v.powered===false&&q.powerOn){
  if(s.zPin==='power')v.followUntil=now+2;
  else if(!s.zPin){v.suggestUntil=now+14;v.signal=q.time+3.6;}
 }
 v.powered=!!q.powerOn;
 const garage=sites.find(a=>a.kind==='garage');
 if(v.followUntil>now&&s.zPin==='power'&&garage){s.zPin='garage';v.followUntil=0;}
 retryPin(v,s,q,p,nav,request);
 // simulation.resolveGoal: a timed route or live reply owns the
 // compass. A preview or optional vote never discards a manual pin.
 const light=nav?.lightGoal&&sites.find(a=>a.kind==='light');
 const call=q.powerOn&&sites.find(a=>a.kind==='call'),lap=q.rain?.left&&sites.find(a=>a.kind==='rain');
 const live=lap||light?.active&&light||q.lastCall?.stage==='record'&&call;
 if(live&&s.zPin&&s.zPin!==live.kind){s.zPin=null;v.notice='';v.retry=null;}
 // The paid Lantern Parade outranks an earlier pin. A stop selected
 // during this race still wins, and an older pin returns at the finish.
 const arch=nav?.solo&&q.phase!=='lost'&&nav.paradeGoal;
 const archKey=arch?.p&&Number.isFinite(arch.p.x+arch.p.y+arch.p.z)?arch.p:null;
 if(!archKey||changedRun||v.arch?.x!==archKey.x||v.arch?.z!==archKey.z)v.racePin=false;
 v.arch=archKey;
 if(archKey&&request)v.racePin=!!s.zPin;
 const race=archKey&&!live&&!(s.zPin&&v.racePin)?
  {...arch.p,kind:'parade',name:arch.text,costInk:arch.color||brass}:null;
 const pinned=race?null:pinnedSite(v,s,q,now,request);
 let target=aimPoint(q,p,sites,pinned||live||race,nav);
 const firstSwitch=!q.powerOn&&!p.gear.cycle&&p.hp>0&&q.phase==='playing'&&sites.find(a=>a.kind==='power');
 const story=light||call||firstSwitch||(v.suggestUntil>now&&garage?.price!=='TAKEN'?garage:null);
 const selected=pinned||live||race||(!s.zPin&&!target&&!(v.notice&&v.noticeUntil>now)?story:null);
 if(selected&&!target)target={site:selected,label:selected.kind==='power'?'Restore power':selected.name||'Amber Coil',color:selected.costInk||colors[selected.kind]};
 const guiding=!!selected&&target?.site===selected;
 const here=guiding&&arrived(nav,p,selected);
 const shared=guiding&&!here&&selected.kind==='light'&&nav?lightGuide(q,p,selected,nav):null;
 const walk=shared?shared.route:target?.site?.kind&&!here?chartRoute(v,p,q,target.site,nav,s.game,now):null;
 const blocked=walk?.blocked,route=blocked?null:walk;
 const waypoint=route?.line[route.at]||target?.site;
 const level=guiding&&deck&&sheetFor(5,selected.y)!==deck?vertical(selected,p)+' '+names[sheetFor(5,selected.y)]:'';
 const notice=v.notice&&v.noticeUntil>now?v.notice:'';
 const prefix=guiding&&pinned?'◆ ':'';
 const direction=shared?shared.direction:target&&!blocked?bearing(p,waypoint,yaw,v.goalKey===target.site.kind?v.bearing:null):'';
 v.goalKey=target?.site?.kind;v.bearing=direction;
 // The source beacon follows the next actual turn, never a lower deck.
 let look=waypoint;
 if(route&&!route.checked)for(let i=route.at; i<route.line.length;i++){
  const a=route.line[i];
  if(Math.abs(a.y-p.y)>2.4)break;
  look=a;
  if(Math.hypot(a.x-p.x,a.z-p.z)>=2.7)break;
 }
 v.guide=guiding&&!open&&!here&&!blocked&&Math.abs(look.y-p.y)<=2.4&&q.lastCall?.stage!=='record'&&(selected.kind==='light'||!q.enemies?.some(a=>a.kind===6&&a.hp>0))?
  {point:look,via:look!==selected,signal:!pinned&&(selected===garage||selected===call)?v.signal:0,ink:target.color,width:w,height:h,x0:x,y0:y}:null;
 projectGuide(v,q,p,phone);
 const goal=target?prefix+(guiding&&(selected.kind==='rain'||selected.kind==='paper'||selected.kind==='light')&&selected.hint?selected.hint:target.label)+'  '+(here?'HERE':blocked?'No clear path':direction+' '+(route?'≈':'')+meters(p,target.site,route)+(level?'':' '+vertical(target.site,p))):'';
 const summary=notice||goal;
 v.hits.length=0;
 const dims=s.game===101?courtSurvey:survey[deck];
 const chartUrl=imageFor(deck,now,dims);
 let reach=open?22:50;
 if(open){
  for(const a of sites)reach=Math.max(reach,Math.abs(a.x-p.x)+3,Math.abs(a.z-p.z)+3);
  reach=clamp(reach,25,Math.max(55,Math.min(fw,fh)*.63));
 }
 const unit=(open?Math.min(fw,fh)-35:fw)/(2*reach);
 const round=open?'border:1px solid #e2eed54a;':'border-radius:50%;box-shadow:0 3px 24px #09111355,0 0 0 1px #ffefd4b8,0 0 0 5px #0a171a55;';
 dress(v.face,at+'left:0;top:'+head+'px;width:'+fw+'px;height:'+fh+'px;overflow:hidden;background:'+(deck?'#102a38ef':'#26323bf4')+';'+round);
 dress(v.ticks,!open&&d>=92?at+'inset:2px;border-radius:50%;background:repeating-conic-gradient(#fff4dca8 0deg 1deg,transparent 1deg 15deg);mask:radial-gradient(circle closest-side,transparent 94%,black 95%);':hide);
 dress(v.chart,fill+'opacity:.78;background-image:'+(chartUrl?'url("'+chartUrl+'")':'none')+';background-repeat:no-repeat;background-size:'+(unit*dims[3]).toFixed(2)+'px '+(unit*dims[4]).toFixed(2)+'px;background-position:'+
  (cx+(dims[1]-p.x)*unit).toFixed(2)+'px '+(cy+(dims[2]-p.z)*unit).toFixed(2)+'px;');
 dress(v.north,at+text+shadow+'top:'+(open?6:phone?3:5)+'px;left:50%;transform:translateX(-50%);font-size:'+(phone&&!open?8:11)+'px;');write(v.north,'N');
 traceRoute(v,p,guiding&&!here&&!blocked?selected:null,guiding?route:null,unit,cx,cy,deck,target?.color);
 dress(v.pick,open&&phone?fill+'pointer-events:auto;touch-action:none;':hide);
 const radius=(open?Math.min(fw,fh):fw)*.44;
 contacts(v,q,p,nav,unit,cx,cy,open,size*.5);
 v.nextContact=now+.065;
 const badge=a=>{
  if(a.kind==='parade')return '⚑';
  const i=stopOrder.indexOf(a.kind);
  return String(phone||s.zPad||i>10?i+1:a.kind==='lastStand'?keyLabel('tower'):(i+1)%10);
 };
 const occupied=[{x:cx,y:cy,r:dot+1},{x:cx,y:open?11:phone?6:10,r:phone&&!open?4:8}];
 let count=0,rows=0;
 const stack=por?tickets:fh;
 // Fit complete touch rows above the footer, keeping each at least 40px.
 const rowH=phone?stack/Math.max(1,Math.floor(stack/40)):Math.max(24,stack/Math.max(8,sites.length));
 if(open)chartList(v,legend,head+(por?fh:0),stack,rowH,sites,pinned,phone,request,wasOpen);
 else{dress(v.shelf,hide);v.pending=null;}
 function pin(a,k,tint,sz,tag,keep=false,place=false,mark=false){
  const xx=(a.x-p.x)*unit,zz=(a.z-p.z)*unit;
  // The highlighted pin has a 2px outline and a 1px offset. Reserve
  // the whole ring against the player arrow and neighbouring markers.
  const rim=mark?3:0;
  const limit=radius-sz*.42-rim;
  const l=Math.hypot(xx,zz);
  if(!keep&&l>limit)return;
  const r=Math.min(1,limit/(l||1)),u=cx+xx*r,t=cy+zz*r;
  const priority=open||mark||k==='aid'||k==='peer'||a===recent;
  const xy=place?layout(occupied,u,t,cx,cy,sz*.5+rim,limit,priority):[u,t];
  if(!xy||count>=v.pins.length)return;
  const [ox,oy]=xy;
  decorate(v.pins[count++],k,tint,vertical(a,p),ox,oy,sz,tag,u,t,mark);
  // The expanded face has a one-pixel border around its content.
  if(open&&tag&&phone)v.hits.push({key:a.kind,x:dx+1+ox,y:dy+head+1+oy});
 }
 if(open){
  dress(v.cover,at+'inset:-8px;background:'+(phone?'#0c1824':'#0c1824f2')+';border-radius:7px;box-shadow:0 6px 28px #02060bc2;border:1px solid #d8dbc46b;'+(phone?'pointer-events:auto;touch-action:none;':''));
  const title=deck?((!por||!tiny)?'CAPSIZE   /   ':'')+names[deck].toUpperCase():zombieName(s.game);
  const read=W<350&&guiding?'◆ '+badge(selected)+'   '+(here?'HERE':blocked?'No clear path':direction+' '+meters(p,selected,route)):summary||money(p.points||0)+' PTS';
  const space=phone?42:0;
  const wait=q.phase==='break',shown=Math.max(1,(q.wave||1)-Number(wait)),seconds=countdown;
  const left=(q.left||0)+(q.lastStand?.fighting?q.lastStand.pending||0:0)+(q.enemies||[]).reduce((n,a)=>n+Number(a.hp>0&&!a.dead),0);
  const status=wait?'Next in '+seconds+'s':q.lastStand?.armed&&!q.lastStand.done&&!q.lastStand.fighting&&!left?'Last Stand':'Live · '+left+' left';
  const tally='R'+shown+'  /  '+status+(W<470?'':'  /  '+(p.kills||0)+(p.kills===1?' kill':' kills'))+'  /  '+money(p.points||0)+' pts  /  '+Math.ceil(p.hp)+' HP';
  const tip=pinned?quote(pinned.kind,p,q,pinned,nav).hint:live?.hint||'▲  You     ●  Infected     ✓  Can buy';
  const two=W>=490,compact=W<360;
  const line=at+text+clip+'top:'+(head-(tiny?13:16))+'px;font-size:'+(tiny?9:11)+'px;';
  const critical=wait&&seconds<=3||p.hp<35;
  dress(v.tally,two||!pinned?line+'left:0;max-width:'+(two?'53%':'calc(100% - '+space+'px)')+';color:'+(critical?'#ff977f':'#bdd3da')+';':hide);
  write(v.tally,compact?'R'+shown+' · '+status+' · '+Math.ceil(p.hp)+' HP':tally);
  dress(v.clue,two||pinned?line+(two?'right:'+space+'px;text-align:right;':'left:0;')+'max-width:calc('+(two?'46%':'100%')+' - '+space+'px);color:'+(pinned?colors[pinned.kind]||brass:'#afffdb')+';':hide);
  write(v.clue,tip);
  dress(v.title,mast+'left:0;top:5px;max-width:48%;font-size:'+(tiny?11:16)+'px;'+clip);write(v.title,title);
  dress(v.note,titleInk+'right:'+space+'px;top:6px;color:'+(guiding?target.color:brass)+';max-width:calc(51% - '+space+'px);font-size:'+(tiny?10:12)+'px;'+clip);write(v.note,read);
  dress(v.close,phone?at+text+'pointer-events:auto;touch-action:none;top:-6px;right:-6px;display:grid;place-items:center;width:44px;height:44px;font-size:22px;color:'+cream+';border-radius:5px;background:#ffffff14;':hide);write(v.close,'×');
  const keys=phone||s.zPad?'':shortcuts(sites);
  const hint=phone?(W<450?'Scroll · Tap to pin or clear':'Scroll · Tap a dot or name to pin · Tap again to clear'):s.zPad?'D-pad ↑ ↓ to pin':keys+'↑ ↓ or wheel to pin';
  const release=phone?'':(tiny?'Release ':'RELEASE ')+(s.zPad?glyph('Back'):keyLabel('train'))+(tiny?'':' TO CLOSE');
  const next=level?'    ·    '+level:deck?'    ·    ▲ Above   ▼ Below':'';
  dress(v.footer,titleInk+'left:0;bottom:2px;font-size:'+(tiny?9:11)+'px;max-width:'+(phone?'100%':'74%')+';'+clip);
  write(v.footer,hint+(!tiny||W>480||level&&W>265?next:''));
  dress(v.help,phone?hide:titleInk+'right:0;bottom:2px;text-align:right;color:'+brass+';font-size:'+(tiny?9:11)+'px;');write(v.help,release);
  dress(v.caption,hide);dress(v.level,hide);dress(v.key,hide);
 }else{
  for(const a of [v.cover,v.title,v.note,v.tally,v.clue,v.footer,v.help,v.close])dress(a,hide);
  const small=phone||w<520,show=!phone&&h>490&&w>575;
  const label=summary||(!phone&&deck?names[deck].toUpperCase():'');
  const portrait=small&&w<490,base=d+(portrait?91:8);
  // A live order owns its row. On tall glass stack the objective beneath
  // it. In landscape keep the objective inside the remaining right margin.
  const beside=warningBottom>dy+base&&!portrait;
  const span=Math.min(245,portrait?w-178:w*.49,beside?dx+d-warningRight-6:Infinity);
  const top=portrait?Math.max(base,warningBottom-dy+4):base;
  const visible=span>=74&&(show||guiding||notice)&&label;
  const info=at+text+shadow+'right:0;background:linear-gradient(90deg,transparent,#0c191edb 12px);padding:3px 5px 3px 13px;font-size:'+(small?10:11)+'px;'+clip+'max-width:'+span+'px;';
  dress(v.caption,visible?info+'top:'+top+'px;color:'+(notice?brass:target?.color||brass)+';':hide);
  write(v.caption,label);
  dress(v.level,visible&&level?info+'top:'+(top+20)+'px;color:'+cream+';':hide);write(v.level,level?(route?'Stairs   ':'')+level:'');
  v.noteFoot=visible?dy+top+(level?42:22):dy+d+5;
  dress(v.key,show?at+text+shadow+'right:0;top:'+(d+(label?29:9)+(level?18:0))+'px;font-size:10px;letter-spacing:.8px;':hide);write(v.key,wp(s).toUpperCase());
 }
 // Reserve the active pin before pushing unselected landmarks away.
 const recent=q.pings?.[q.pings.length-1];
 if(race)pin(race,'light',race.costInk,size+3,'',true,true,true);
 if(pinned){
  const k=pinned.kind;
  pin(selected,k,selected.costInk||colors[k]||brass,open?size+2:size+3,badge(selected),true,true,true);
 }
 // Automatic route markers have the same priority as a manual pin.
 const focus=!open&&!pinned&&!race&&target?.site;
 if(focus&&sites.includes(focus))pin(focus,focus.kind,target.color,size+1,'',true,true,true);
 // Reserve crew positions ahead of optional shops on the small dial.
 function crew(){
  for(const a of q.players){
   if(a.id===p.id||a.away||a.hp<=0&&!(a.downUntil>q.time))continue;
   pin(a,a.hp>0?'peer':'aid',a.hp>0?party[(a.id>>>0)%party.length]:colors.aid,a.hp>0?size*.76:size*1.22,'',true,true);
  }
 }
 if(!open)crew();
 for(const a of sites){
  const k=colors[a.kind]?a.kind:'wall',color=a.costInk||colors[k];
  if(open&&rows<v.list.length){
   const label=quote(a.kind,p,q,a,nav);
   if(a.kind==='lastStand'&&analog&&label.price==='Lyric Theatre')label.price='Lyric';
   const range=blocked&&a===selected?'—':vertical(a,p)+' '+meters(p,a,a===selected?route:null);
   const row=v.list[rows];row.kind=a.kind;
   ticketRow(row,badge(a),rows*rowH,rowH,label,range,color,analog,a===pinned,phone);
   if(a!==pinned)pin(a,k,color,size,badge(a),true,true);
   rows++;
  }else if(!open&&a!==pinned&&a!==focus){
   // Keep the compact combat radar focused on zombies and core stations;
   // all secondary landmarks remain visible when holding the full map key.
   const core=a.kind==='gale'||a.kind==='vesper'||a.kind==='ammo'||a.kind==='armor'||a.kind==='power'&&!q.powerOn;
   if(target?.site!==a&&(!core||Math.abs(a.y-p.y)>2.4||dist(p,a)>32))continue;
   pin(a,k==='garageAmmo'?'ammo':k,color,size*.68,'',target?.site===a,true);
  }
 }
 if(open)crew();
 const chase=!open&&currentCourse(q),next=chase&&chase.leg<3&&chase.points[chase.leg+1];
 let prize=null,ink='';
 for(const a of q.pickups||[]){
  if(a.until&&a.until<=q.time||Math.abs(a.y-p.y)>=3.4)continue;
  const tint=a.until-q.time<5?'#ff894b':keepsakes[rewards[a.kind]]?.tint||colors.gift;
  if(!open&&!next&&!prize&&a.kind>=4){prize=a;ink=tint;}
  else pin(a,'gift',tint,size*.58,'');
 }
 windfallMark(v.windfall,p,next||prize,unit,cx,cy,q.time*2.5,ink);
 write(v.windfall,prize?'✦':'');
 if(nav?.streetAmmo&&needsStock(p)){
  const marked=sites.find(a=>a.kind==='streetAmmo');
  const ink=p.stockFrame>q.frame?'#83a39b':'#75ffc7';
  for(const a of nav.streetAmmo)if(a!==marked&&Math.abs(a.y-p.y)<3.4&&(a.x-p.x)**2+(a.z-p.z)**2<=48**2)pin(a,'ammo',ink,Math.max(7,size*.76),'',false,true);
 }
 if(recent&&now>=recent.at&&now-recent.at<4&&Number.isFinite(recent.x+recent.z))pin(recent,'gift',sea,size,'',true,true);
 for(let i=count;i<v.old;i++)dress(v.pins[i].box,hide);v.old=count;
 for(let i=rows;i<v.rows;i++)dress(v.list[i].box,hide);v.rows=rows;
}
