// One local draw for the fixed timber, fastened boards and loose pieces.
// The authoritative window records also drive collision and repairs.
import {state as s} from '../../state.js';
import {boardRoom} from '../boards.js';
import {repairMark} from '../boardSave.js';
import {boardHeight,boardSlope,plankGrip,plankStrain,plankRelease} from '../boardMotion.js';
import {boardCue,quietBoards} from '../boardSound.js';
import {Vector3,Quaternion,Euler,Matrix4} from '../cast/joints.js';
import {paintTimber} from './graphBoardGrain.js';
import {frameBoards,placeBoards,plankBytes,plankPoses as poses,looseBoard,windowLimit} from './graphBoardMotion.js';
import {placement} from './placement.js';

let room,display,rows,owner,stamp,clock,at,moving=false;
let completion;
function dismissCompletion(){
 if(completion.box.style!==undefined)destroy(completion.box);
 completion=null;
}
// The score tape owns the amount. Consume each local repair notice after
// the hammer cue and before boardPrompt can repeat that amount on 3/3.
function repairNotice(w,nav,r,p,now){
 const paid=p?.mark&&p.mark===r.paid&&r.notice>w.time;
 if(!paid&&!completion)return;
 const site=paid?r.repaired:completion.site,until=paid?r.notice:completion.until;
 if(paid)r.notice=0;
 const here=nav.interaction&&nav.interaction.player===p?nav.interaction.point:p;
 if(!site?.mounted||site.boards!==3||until<=w.time||!(p?.hp>0)||p.away||w.phase==='lost'||
    s.hidden||s.syncing||s.loading||s.pendingReset||s.playing||s.zExit||s.zGuide||s.zChartLock||s.zChartHeld||s.zMapTap||
    nav.soloPaused||Math.abs(here.y-site.y)>.55||Math.hypot(here.x-site.x,here.z-site.z)>=2.8){
  if(completion)dismissCompletion();
  return;
 }
 if(!paid||typeof spawn!=='function')return;
 if(completion)dismissCompletion();
 // Mirror the score tape across the sight, clear of the next Use prompt.
 const box=spawn({text:'Barricade complete · 3/3',ends:now+(until-w.time),
  style:'position:absolute;pointer-events:none;z-index:3501;right:calc(50% + 28px);top:50%;transform:translateY(-50%);'+
   'width:max-content;max-width:calc(50% - 36px);text-align:center;text-wrap:balance;'+
   'font:900 clamp(11px,1.4vw,18px)/1.2 Arial,sans-serif;color:#7affc5;padding:4px 6px;'+
   'text-shadow:0 1px 3px #03070af2,0 2px 8px #03070ac9;background:radial-gradient(ellipse,#0a1219ba,transparent 73%);'});
 completion={box,site,until};
}
// Last Ride Out drawRange, restricted to the prefix used this frame.
// Compare exact words to skip repeat snapshots and the static supports.
const words=new Uint32Array(plankBytes.buffer),saved=new Uint32Array(words.length);
const stride=20,capacity=poses.length/stride;
let known=0;
function publish(count){
 let first=0,last=count*stride;
 const through=Math.min(known,last);
 while(first<through&&words[first]===saved[first])first++;
 if(last<=known)while(last>first&&words[last-1]===saved[last-1])last--;
 if(first<last){
  gpu.writeBuffer(plankBytes,first*4,(last-first)*4);
  saved.set(words.subarray(first,last),first);
 }
 known=count*stride;
}
function remove(){
 if(placement(display))destroy(display);
 display=null;known=0;
}
export function clearBoards(){
 if(completion)dismissCompletion();
 remove();quietBoards();room=rows=owner=clock=stamp=at=null;moving=false;
}
function snapshot(site){
 return {mounted:site.mounted,boards:site.boards,falls:[],hit:-Infinity,mark:0,pull:-1};
}
function reset(r,w,p,now){
 clearBoards();
 room=r;owner=p?.id;at=clock=w.time;stamp=now;
 rows=r.windows.map(snapshot);
}
function rip(row,site,now){
 // The rig's ground includes a 13 cm foot offset. Solve Outbreak's
 // ballistic drop to the actual deck, including the unused part of a tick.
 const deck={...site,ground:site.y},e=site.actor?.entry;
 for(let i=row.boards-1;i>=site.boards;i--){
  const elapsed=e?.row===i?Math.max(0,e.time-plankRelease):0;
  const b=looseBoard(deck,i,now-elapsed),index=row.falls.findIndex(v=>v.row===i);
  if(index<0)row.falls.push(b);else row.falls[index]=b;
 }
}

const clamp=x=>Math.max(0,Math.min(1,x));
const origin=new Vector3(),scale=new Vector3(),rot=new Euler(),q=new Quaternion(),matrix=new Matrix4();
// Same YXZ basis and end-for-end wood cuts as windowBoards.js place().
function pose(k,w,i,x,y,z,pitch,yaw,roll,length,height,depth){
 const [nx,nz]=w.n;
 origin.set(w.x+nz*x+nx*z,w.sill+y,w.z-nx*x+nz*z);
 rot.set(pitch,Math.atan2(nx,nz)+yaw,roll,'YXZ');
 scale.set(i?-length:length,i===2?-height:height,i===1?-depth:depth);
 matrix.compose(origin,q.setFromEuler(rot),scale).toArray(poses,k);
}
function fly(k,w,t,camera){
 // Hoist, catch the leading end, then drive the far end home in 160 ms.
 // Never finish a hold by extrapolation. Only the paid tick can seat it.
 const i=w.boards,side=i===1?-1:1,u=clamp(t/.62),lift=1-u*u*(3-2*u);
 const swing=1-clamp((t-.8)/.2)**2,size=clamp(t*5);
 // At arm's length the far tip can swing through the eye. Keep the full
 // lift and roll, but compress travel along the normal near the jamb.
 const d=camera?(camera.x-w.x)*w.n[0]+(camera.z-w.z)*w.n[1]:Infinity;
 const reach=d>0?clamp((d-.28)/.78):1;
 pose(k,w,i,side*(.28*lift-.035*swing),boardHeight(w,i)-.5*lift+.061*Math.sin(Math.PI*t),
  .155+reach*(.31*lift+.22*swing),reach*(.53*lift+.1*swing),reach*side*.18*swing,
  boardSlope(i)+side*(.064*swing-.42*lift),(w.w+.24)*size,size,size);
}
function rattle(k,w,row,age){
 // Outbreak's porch knock travels down the jamb, 44 ms per course.
 for(let i=0;i<w.boards;i++,k+=stride){
  const t=age-.044*(row.course-i),f=clamp(t/.3);
  let z=.027*Math.sin(2*Math.PI*f)*(1-f);
  if(row.nailed&&i===row.course){
   const tap=clamp((t-.143)/.14);
   z+=.013*Math.sin(2*Math.PI*tap)*(1-tap);
  }
  poses[k+12]+=w.n[0]*z;poses[k+14]+=w.n[1]*z;
 }
}
// A short check runs up the grain under the leading hand. Its two legs
// are narrow, dark slivers riding the exact matrix the claws are moving.
const fault=i=>i===2?-.113:.088;
function crack(k,count,w,e){
 const width=w.w+.24,face=e.row===1?-.028:.028;
 for(let n=0;n<2&&count<capacity;n++){
  const f=clamp((e.time-plankStrain-.13*n)/.15);
  if(!f)break;
  const j=count++*stride,dx=n?-.146:.241,dy=.087,len=Math.hypot(dx,dy);
  const x=fault(e.row)*width+(n?0:-dx)+dx*f*.5,y=(n?0:-dy)+dy*f*.5;
  for(let a=0;a<3;a++){
   const X=poses[k+a]/width,Y=poses[k+4+a],Z=poses[k+8+a];
   poses[j+a]=(X*dx+Y*dy)*f;
   poses[j+4+a]=(Y*dx-X*dy)*.053/len;
   poses[j+8+a]=Z*.045;
   poses[j+12+a]=poses[k+12+a]+X*x+Y*y+Z*face;
  }
  poses[j+3]=poses[j+7]=poses[j+11]=0;poses[j+15]=1;
  poses[j+16]=.08;poses[j+17]=.048;poses[j+18]=.025;
 }
 return count;
}
function split(k,j,w,b){
 // Split the original tumbling pose at the check. Each end spins around
 // its own centre, slides apart and comes to rest on its broad face.
 poses.copyWithin(j,k,k+stride);
 const span=w.w+.24,cut=fault(b.row),f=clamp(b.age/b.floor),bounce=clamp((b.age-b.floor)/.24);
 const [nx,nz]=w.n;
 const lateral=(poses[k+12]-w.x)*nz-(poses[k+14]-w.z)*nx;
 const roll=boardSlope(b.row),flip=b.row?-1:1;
 for(let side=-1;side<=1;side+=2){
  const p=side<0?k:j,part=.5-side*cut,centre=cut+side*part*.5;
  const turn=side*((1.19+.21*b.row+.34*side)*f+.18*bounce);
  const c=Math.cos(turn),sn=Math.sin(turn);
  for(let a=0;a<3;a++){
   const x=poses[p+a],y=poses[p+4+a];
   poses[p+a]=(x*c+span*y*sn)*part;
   poses[p+4+a]=y*c-x*sn/span;
  }
  // Launch each centre from its position at release, independent of the
  // spin. The splintered ends fan out to either side of the sightline.
  const along=flip*span*centre,rise=along*Math.sin(roll);
  const drift=along*Math.cos(roll)+flip*side*(.49*f+.1*bounce)-.8*lateral;
  const kick=rise*Math.sin(.26)+side*.24*f;
  poses[p+12]+=nz*drift+nx*kick;poses[p+14]+=nz*kick-nx*drift;
  const low=.5*Math.abs(poses[p+1])+.088*Math.abs(poses[p+5])+.0275*Math.abs(poses[p+9]);
  poses[p+13]=Math.max(w.y+low,poses[p+13]+(rise*Math.cos(.26)+side*.38*f)*(1-f));
 }
}
function splinters(k,count,w,b,budget){
 const t=b.age,i=b.row,cut=(i?-1:1)*fault(i)*(w.w+.24);
 for(let n=0;n<budget;n++){
  const seed=(w.index*7+13*i+17*n)%29/29,side=n%2?-1:1;
  const size=clamp((.43+.19*seed-t)*8);
  if(!size)continue;
  const x=cut+side*(.055+.063*n),vy=n%2?-.68-1.3*seed:1.26+2.25*seed;
  const y=boardHeight(w,i)+boardSlope(i)*x+t*(vy-5*t);
  if(w.sill+y<=w.y+.035)continue;
  const j=count++*stride;
  pose(j,w,0,x+side*t*(1.1+seed),y,.305+t*(.69+.42*n),
   .26+t*(7+11*seed),side*t*(3+n),boardSlope(i)+side*t*(5+15*seed),
   (.09+.16*seed)*size,(.067+.092*seed)*size,.26*size);
  poses[j+16]=poses[k+16]*1.46;poses[j+17]=poses[k+17]*1.14;poses[j+18]=poses[k+18]*.84;
 }
 return count;
}
function finishPoses(sites,count,falling,lead,camera){
 // Walk the donor's dynamic suffix backwards. Every real plank already
 // owns a slot. Share only spare slots among breaks, even on a mass rip.
 let end=count;
 const spare=falling?Math.min(6,Math.floor((capacity-count)/falling)):0;
 let free=capacity-count-spare*falling;
 for(let j=sites.length-1;j>=0;j--){
  const w=sites[j],row=rows[j];
  if(!w.mounted)continue;
  for(let n=row.falls.length-1;n>=0;n--){
   const b=row.falls[n],k=--end*stride;
   if(!spare)continue;
   split(k,count++*stride,w,b);
   if(b.age<.62)count=splinters(k,count,w,b,spare-1);
  }
  if(w.rebuild>0&&w.boards<3)fly(--end*stride,w,Math.min(.985,w.rebuild+lead/.8),camera);
  end-=w.boards;
  if(at-row.hit<.4)rattle(end*stride,w,row,at-row.hit);
  const e=w.actor?.entry;
  if(free>=2&&e&&!e.vault&&e.row>=0&&e.row<w.boards&&e.time>plankStrain){
   count=crack((end+e.row)*stride,count,w,e);
   free-=2;
  }
 }
 return count;
}

export function showBoards(w,nav,camera,p){
 const r=w&&nav&&boardRoom(w,nav),sites=r?.windows;
 if(!sites?.length||sites.length>windowLimit){
  if(room)clearBoards();
  return;
 }
 const now=typeof time==='undefined'?w.time:time.now;
 const fresh=r!==room||owner!==p?.id||rows?.length!==sites.length||w.time<clock||w.time-clock>.65;
 if(fresh)reset(r,w,p,now);
 if(clock!==w.time||now<stamp){clock=w.time;stamp=now;}
 const sound=!!(camera&&p?.hp>0&&!p.away&&s.sound&&!s.hidden&&!s.syncing&&!s.loading&&!s.playing&&
  !s.pendingReset&&!s.zExit&&!nav.soloPaused&&w.phase!=='lost');
 if(!sound)quietBoards();
 // Interpolate cosmetic motion within one 20 Hz sample. Freeze in place
 // on pause so a floor crossing cannot be replayed when play resumes.
 if(!nav.soloPaused)at=Math.max(at,w.time+Math.min(.049,Math.max(0,now-stamp)));
 let fixed=fresh,dirty=moving,animate=false,falling=0;
 for(let j=0;j<sites.length;j++){
  const site=sites[j],e=site.actor?.entry;
  if(rows[j].mounted!==site.mounted){
   fixed=true;rows[j]=snapshot(site);
  }
  if(!site.mounted)continue;
  const row=rows[j],falls=row.falls;
  if(row.boards!==site.boards){
   const torn=site.boards<row.boards;
   row.hit=at;row.course=torn?site.boards:site.boards-1;row.nailed=!torn;
   if(torn)rip(row,site,at);
   if(sound){
    // Guests see the survivor mark on the last partial repair. The host
    // also has the exact payout receipt. Only that survivor hears points.
    const paid=!torn&&(nav.solo||!!p.mark&&
     (r.repaired===site&&r.notice>w.time?r.paid:row.mark)===p.mark);
    boardCue(camera,w.yaw||0,site,torn?'rip':site.boards===3?'reply':'nail',row.course,paid);
   }
   row.boards=site.boards;dirty=true;
  }
  row.mark=repairMark(w.boards?.[j]??3);
  // Only real crossings of the same pull can sound. A joining, frozen
  // or repeated checkpoint never generates a phantom knock or creak.
  if(e&&!e.vault&&e.row===site.boards-1&&e.time<plankRelease){
   if(sound&&row.pull===e.row){
    if(row.time<plankStrain&&e.time>=plankStrain)boardCue(camera,w.yaw||0,site,'strain',e.row);
    else if(row.time<plankGrip&&e.time>=plankGrip)boardCue(camera,w.yaw||0,site,'knock',e.row);
   }
   row.pull=e.row;row.time=e.time;
  }else row.pull=-1;
  let landed=-1;
  for(let k=falls.length-1;k>=0;k--){
   const b=falls[k],age=Math.max(0,at-b.start);
   if(b.age<b.floor&&age>=b.floor)landed=b.row;
   b.age=age;
   if(age>=2.6)falls.splice(k,1);
  }
  if(sound&&landed>=0)boardCue(camera,w.yaw||0,site,'land',landed);
  falling+=falls.length;
  if(falls.length||site.rebuild||at-row.hit<.4||e&&!e.vault)animate=true;
 }
 if(completion||r.notice>w.time)repairNotice(w,nav,r,p,now);
 moving=animate;
 if(typeof gpu==='undefined'||!gpu?.writeBuffer||typeof spawn!=='function'){
  if(display)remove();
  return;
 }
 paintTimber?.();
 const create=!placement(display);
 if(!create&&!animate&&!fixed&&!dirty)return;
 if(fixed||create)frameBoards(sites);
 let count=placeBoards(sites,rows);
 if(!count){remove();return;}
 if(animate&&!(typeof me!=='undefined'&&me?.reduceMotion))
  count=finishPoses(sites,count,falling,at-w.time,camera);
 if(create){
  known=0;
  display=spawn({at:[1,0,0,0],size:[384,128,384],obBoards:{count}});
 }else if(display.obBoards.count!==count)display.obBoards.count=count;
 publish(count);
}
