// Last Ride Out 2, instruments.contacts and chartPlot. Project in the
// original 400px compass space, then batch the dots into a single layer.
// Keep concealed arrivals out of both views until their entry is over.
import {dress,write} from '../games/kept.js';
import {commas as money} from '../games/rounds.js';
const hide='display:none;pointer-events:none;';
const at='position:absolute;pointer-events:none;box-sizing:border-box;';
const directions=['↑','↗','→','↘','↓','↙','←','↖'];
// Scope this sheet to the expanded radar. Keep the surveyed positions,
// the 1 px map border, the scrolling surface and all press boxes intact.
function chartInk(v,size){
 if(!v.root||!v.list||!v.pins||!v.steps)return;
 if(!v.inkSheet){
  for(const row of v.list){
   row.box.class='chart-row';row.number.class='chart-number';row.name.class='chart-name';
   row.cost.class='chart-cost';row.range.class='chart-range';
  }
  for(const pin of v.pins){
   pin.face.class='chart-pin';pin.stem.class='chart-leader';pin.level.class='chart-deck';
  }
  for(const step of v.steps)step.class='chart-route';
  v.spot.class='chart-turn';v.clue.class=v.tally.class='chart-status';
  v.arrow.class='chart-player';v.ticks.class='chart-origin';v.north.class='chart-north';
  v.face.class='chart-plan';v.cover.class='chart-case';v.shelf.class='chart-shelf';
  v.title.class='chart-title';v.note.class='chart-note';v.footer.class='chart-keys';
  v.help.class='chart-release';v.close.class='chart-close';v.inkSheet=true;
 }
 // The row follows the same live goal as the compass, even before a
 // manual pin. A removed case can change the row without changing the goal.
 const focus=v.goalKey?v.sites.findIndex(a=>a.kind===v.goalKey):-1;
 if(focus!==v.inkFocus){
  if(v.list[v.inkFocus])v.list[v.inkFocus].box.class='chart-row';
  if(v.list[focus])v.list[focus].box.class='chart-row chart-focus';
  v.inkFocus=focus;
 }
 // radarStep owns the base declarations. Keep one scoped sheet through
 // scans, including the first scan when the same chart is opened again.
 const base=v.root.style;
 if(base!==v.inkRoot)v.inkBase=base;
 const small=size<9,portrait=small&&v.W<506&&v.H>=v.W;
 const split=v.phone&&small&&!portrait;
 const layout=(small?1:0)|(portrait?2:0)|(v.phone?4:0)|(v.deck?8:0);
 if(v.inkLayout===layout&&v.inkSource===v.inkBase){
  if(base!==v.inkRoot)v.root.style=v.inkRoot;
  return;
 }
 v.inkLayout=layout;v.inkSource=v.inkBase;
 const font=small?(portrait?13:11.5):14;
 const stripe=small&&v.deck?'':'content:"";display:inline-block;width:1.32em;height:.79em;margin:0 .56em 0 .14em;transform:skew(-16deg);background:repeating-linear-gradient(90deg,#ff874c 0 20%,transparent 20% 40%);';
 const header=!small&&!v.deck?'&::after{content:"DISTRICT MAP";margin-left:1.25em;font:800 10px/1 Arial;letter-spacing:.14em;color:#a6c0c8;vertical-align:2px;}':'';
 const stacked=split?`
 .chart-name,.chart-cost,.chart-range{position:absolute;line-height:14px!important;}
 .chart-name{top:4px;left:29px;right:3px;}
 .chart-cost{bottom:4px;left:29px;max-width:calc(100% - 80px);overflow:hidden;text-overflow:ellipsis;}
 .chart-range{bottom:4px;right:4px;}`:'';
 v.root.style=v.inkRoot=v.inkBase+`
 .chart-case{border-radius:2px!important;border-color:#9ab3b763!important;border-top:2px solid #ff8951!important;background:linear-gradient(115deg,#101e26fc,#08131afc 76%)!important;}
 .chart-title{font-size:${small?12:17}px!important;font-weight:900!important;max-width:43%!important;letter-spacing:.055em!important;&::before{${stripe}}${header}}
 .chart-note{font-size:${small?11:14}px!important;max-width:calc(56% - ${v.phone?42:0}px)!important;font-weight:800!important;}
 .chart-status{font-size:${small?10:12}px!important;line-height:1.1!important;letter-spacing:.01em;}
 .chart-plan{border-color:#91babc75!important;background-color:#10242d!important;background-image:linear-gradient(#96cbc00a 1px,transparent 1px),linear-gradient(90deg,#96cbc00a 1px,transparent 1px)!important;background-size:24px 24px!important;background-position:center!important;}
 .chart-north{color:#fff8dd!important;font-weight:900!important;z-index:3;&::before,&::after{content:"";position:absolute;top:50%;height:1px;width:14px;background:#fff4d88c;}&::before{right:140%;}&::after{left:140%;}}
 .chart-route{opacity:1!important;background:#07191d;outline:1px solid #07191d;}
 .chart-turn{outline:1px solid #07191d;}
 .chart-pin{z-index:2;font-size:${small?10:12}px!important;font-weight:900!important;box-shadow:0 0 0 1px #07191d!important;}
 .chart-leader{background:#f7e8c3d9!important;outline:1px solid #07191d;}
 .chart-player{z-index:5;background:#fff9e1!important;}
 .chart-origin{display:block!important;position:absolute;left:50%;top:50%;margin:-8px 0 0 -8px;width:18px;height:18px;border-radius:50%;z-index:4;background:#06161e;box-shadow:0 0 0 1px #fff4d7ad;}
 .chart-deck{z-index:3;font-size:10px!important;background:#07191d;border-radius:2px;}
 .chart-shelf{scrollbar-color:#7698a4 #0c1b24;}
 .chart-row{padding:0 ${small?4:7}px!important;border-top-color:#bbd1d51c!important;}
 .chart-focus{background:linear-gradient(90deg,#446067a3,#27404766)!important;box-shadow:inset 3px 0 #ffe3a6!important;}
 .chart-focus .chart-range{color:#fff5db!important;}
 .chart-number{width:${small?16:18}px!important;font-size:${small?10:11}px!important;font-weight:900!important;}
 .chart-name{font-size:${font}px!important;${v.phone&&!split?'white-space:normal!important;max-height:2.4em;':''}}
 .chart-cost{font-size:${font-1}px!important;flex:none;}
 .chart-range{width:${small&&!portrait?41:51}px!important;font-size:${font-1}px!important;flex:none;}
 .chart-keys,.chart-release{font-size:${small?10:11}px!important;bottom:${small?3:6}px!important;letter-spacing:.035em!important;}
 .chart-release{font-weight:900!important;}
 .chart-close{border-radius:2px!important;border:1px solid #c3d1cc54;}
 ${stacked}`;
}
// The plan clamps distant badges to a circle, but the walk ends at the
// surveyed position. Join the two with a fine leader, reusing the next
// spare segment. Do not draw a continuation through a floor or stair.
function chartLeader(v,p,unit,cx,cy,open,size){
 const n=v.stepCount,old=v.leaderIndex;
 // A longer path has already reclaimed the old leader as a route leg.
 if(old>n)dress(v.steps[old],hide);
 if(open&&n&&n<v.steps.length&&v.goalKey){
  const a=v.sites[v.inkFocus];
  if(a&&Math.abs(a.y-p.y)<2.4){
   const x=(a.x-p.x)*unit,y=(a.z-p.z)*unit,d=Math.hypot(x,y);
   const radius=Math.min(cx,cy)*.88-size*.84;
   if(d>radius+3&&Math.abs(x)<cx-3&&Math.abs(y)<cy-3){
    v.leaderIndex=n;
    dress(v.steps[n],at+'left:'+(cx+x)+'px;top:'+(cy+y)+'px;width:'+(d-radius)+'px;height:1px;background:#fff3cd;transform-origin:0 0;transform:rotate('+Math.atan2(-y,-x)+'rad);'+
     '&::before{content:"";position:absolute;left:-2px;top:-2px;width:5px;height:5px;border-radius:50%;background:#fff3cd;outline:1px solid #07191d;}');
    return;
   }
  }
 }
 if(old!=null&&old===n)dress(v.steps[old],hide);
 v.leaderIndex=null;
}
// Use the idle flank box for a measured range ring and the closest
// exposed contact on this level. Like Outbreak's plot, the plan is
// north-up. Cardinal directions here stay fixed when the player turns.
const compass=['N','NE','E','SE','S','SW','W','NW'];
const cardinal=(x,z)=>compass[Math.round(Math.atan2(x,-z)*4/Math.PI)&7];
function nextTurn(v,p,cx){
 const a=v.legTurn;
 if(!a||!v.stepCount||cx<145||v.legSite!==v.sites[v.inkFocus])return '';
 const x=a.x-p.x,y=a.y-p.y,z=a.z-p.z;
 const distance=Math.hypot(x,y,z);
 if(!(distance>=1))return '';
 return 'NEXT TURN\n'+(Math.abs(y)>2.4?(y>0?'▲ ':'▼ '):'')+
  Math.round(distance)+' m  '+(x||z?cardinal(x,z):'');
}
function scaleBar(v,p,unit,cx,cy,near,dx,dz){
 const turn=nextTurn(v,p,cx);
 if(turn!==v.barTurn){write(v.flank,turn);v.barTurn=turn;}
 const span=Math.min(62,cx*.4)/unit;
 const metres=span>=50?50:span>=20?20:span>=10?10:span>=5?5:span>=2?2:1;
 const width=Math.round(metres*unit),points=v.W<490?p.points||0:null;
 const hp=points==null?0:Math.ceil(p.hp||0);
 const range=near<Infinity?Math.ceil(Math.sqrt(near)):-1;
 const heading=range>0?cardinal(dx,dz):'';
 if(v.barWidth===width&&v.barMetres===metres&&v.barPoints===points&&v.barHp===hp&&
    v.barRange===range&&v.barHeading===heading&&v.barCx===cx&&v.barCy===cy)return;
 v.barWidth=width;v.barMetres=metres;v.barPoints=points;v.barHp=hp;
 v.barRange=range;v.barHeading=heading;v.barCx=cx;v.barCy=cy;
 const ink=range<=5?'#ff967a':'#ffb29e';
 const cue=near===Infinity?'':(cx>=148?'INFECTED   ':'')+(range||'<1')+' m '+heading;
 const label=points===null?'':money(points)+' pts   '+hp+' HP\\A ';
 const ring=width*2<Math.min(cx,cy)-22?width*2:width;
 dress(v.flank,at+'inset:0;width:'+2*cx+'px;height:'+2*cy+'px;padding:8px 10px;font:800 11px/15px Arial,sans-serif;font-variant-numeric:tabular-nums;color:#f0f3e5;white-space:pre-line;text-shadow:0 1px 2px #061016;'+
  'background:radial-gradient(circle,transparent '+(ring-1)+'px,#c7ede138 '+(ring-1)+'px '+ring+'px,transparent '+ring+'px);'+
  '&::first-line{color:#ffcf80;letter-spacing:.09em;font-size:10px;}'+
  '&::before{content:"'+label+metres+' m";position:absolute;left:9px;bottom:9px;white-space:pre;width:'+width+'px;padding-bottom:2px;text-shadow:0 1px 2px #061016,0 0 3px #061016;border-bottom:2px solid currentColor;}'+
  (cue?'&::after{content:"'+cue+'";position:absolute;right:9px;bottom:9px;padding:2px 6px;letter-spacing:.045em;color:'+ink+';background:#09161eee;border-left:2px solid #ff6547;}':''));
}
// simulation.bearing. Keep an arrow steady on a sector boundary.
export function bearing(p,t,yaw,previous){
 const sector=4*(Math.atan2(t.x-p.x,p.z-t.z)+yaw)/Math.PI,nearest=Math.round(sector);
 const index=(nearest%8+8)%8;
 if(previous&&Math.abs(sector-nearest)>.46&&previous===directions[(index+(sector>nearest?1:7))%8])return previous;
 return directions[index];
}
export function contacts(v,q,p,nav,unit,cx,cy,open,size){
 if(open)chartInk(v,size);
 if(open||v.leaderIndex!=null)chartLeader(v,p,unit,cx,cy,open,size);
 let closestSide=Infinity,sideX=0,sideY=0,reaching=false,shadows='',close=0;
 const scale=cx/200,fx=open?0:-Math.sin(q.yaw||0),fz=open?0:-Math.cos(q.yaw||0);
 const rim=size*1.55,ink=open?'px #ff6547':'px #ff3b28';
 // Every dot uses one of two sizes. Format the shadow suffix once per
 // size, instead of converting a float to text for every infected.
 const suffix=r=>'px 0 '+(Math.max(r,1.75)-1).toFixed(1)+ink;
 let large,small;
 function dot(x,y,big){
  if(shadows)shadows+=',';
  shadows+=Math.round(x)+'px '+Math.round(y)+(big?(large??=suffix(open?7*size/12:7*scale)):(small??=suffix(open?4*size/12:5*scale)));
 }
 for(const a of q.enemies||[]){
  if(a.dead||!(a.hp>0)||!Number.isFinite(a.x+a.z+a.y)||a.entry||a.action===10||a.action===11||a.action===12||a.falling===2)continue;
  const dx=a.x-p.x,dz=a.z-p.z;
  if(open){
   const x=dx*unit,y=dz*unit;
   if(Math.abs(x)>cx+size||Math.abs(y)>cy+size)continue;
   const distance=dx*dx+dz*dz;
   if(distance<closestSide&&Math.abs(a.y-p.y)<2.4){closestSide=distance;sideX=dx;sideY=dz;}
   if(x*x+y*y<rim*rim)close|=1<<((Math.round(Math.atan2(y,x)*6/Math.PI)+12)%12);
   else dot(x,y,a.kind===6);
   continue;
  }
  const length=Math.sqrt(dx*dx+dz*dz),k=length>44?176/length:4;
  let u=dx*k,w=dz*k;
  const r=length*k;
  const flank=r>1e-3&&r<28&&u*fx+w*fz<.47*r;
  const windup=flank&&a.windup>q.time&&a.target===p.id&&a.kind!==6&&!(a.iceTicks>0||a.frozenUntil>q.time);
  if(flank&&(windup||r<8)&&(windup&&!reaching||windup===reaching&&r<closestSide)&&
     Math.abs(p.y-a.y)<2.4&&(!nav?.clear||nav.clear(p,a))){
   closestSide=r;sideX=u;sideY=w;reaching=windup;
  }
  if(r<25){u=r?25*u/r:0;w=r?25*w/r:25;}
  dot(u*scale,w*scale,length<=44);
 }
 for(let i=0;close&&i<12;i++)if(close&(1<<i)){
  const t=i*Math.PI/6;
  dot(1.57*size*Math.cos(t),1.57*size*Math.sin(t),false);
 }
 dress(v.contacts,shadows?at+'left:'+(cx-1)+'px;top:'+(cy-1)+'px;width:2px;height:2px;border-radius:50%;box-shadow:'+shadows+';':hide);
 if(open){
  if(v.root&&cx>=86&&cy>=72&&unit>0)scaleBar(v,p,unit,cx,cy,closestSide,sideX,sideY);
  else{v.barWidth=0;dress(v.flank,hide);}
  return;
 }
 if(v.barTurn){write(v.flank,'');v.barTurn='';}
 if(v.barWidth)v.barWidth=0;
 if(closestSide===Infinity){dress(v.flank,hide);return;}
 const angle=Math.atan2(sideY,sideX),spread=reaching?.48:.31;
 const r=Math.max(36*scale,7),thick=Math.max(1.5,(reaching?8:5)*scale);
 const tip=50*Math.tan(spread);
 dress(v.flank,at+'left:'+(cx-r)+'px;top:'+(cy-r)+'px;width:'+2*r+'px;height:'+2*r+'px;border-radius:50%;border:'+thick+'px solid '+(reaching?'#ffdf7a':'#ffb99a')+';box-shadow:inset 0 0 0 1px #260c12;clip-path:polygon(50% 50%,100% '+(50-tip)+'%,100% '+(50+tip)+'%);transform:rotate('+angle+'rad);');
}
// guidance.js. The active turn floats over the walking surface, not the
// final room on another deck. Use the live camera, including ship roll.
// This part follows each frame. No collision queries during camera motion.
export function projectGuide(v,q,p,phone){
 const goal=v.guide,cam=typeof mainCamera!=='undefined'&&mainCamera;
 const eye=cam?.at,r=cam?.rotation,fov=cam?.camera;
 if(!goal||!eye||!r||!(fov>0&&fov<Math.PI)||p.gear.ads>.12||p.hp<=0||p.away||
    p.hurtAt>0&&q.time-p.hurtAt<.48||q.phase==='lost'||v.open){
  dress(v.beacon,hide,true);return;
 }
 const {point:a,signal,via,ink,width:w,height:h,x0,y0}=goal;
 const x=a.x-eye.x,z=a.z-eye.z,d=Math.hypot(x,z);
 if(d<2.7||d>90){dress(v.beacon,hide,true);return;}
 const lift=via?Math.max(.5,1.72-.24*d):2.45;
 const y=a.y+lift+Math.min(1.6,d*.034)-eye.y;
 const sy=Math.sin(r.y),cy=Math.cos(r.y),sp=Math.sin(r.x),cp=Math.cos(r.x);
 const sr=Math.sin(r.z||0),cr=Math.cos(r.z||0);
 const horizontal=-sy*x-cy*z,depth=horizontal*cp+y*sp;
 const side=cy*x-sy*z,up=y*cp-horizontal*sp,top=depth*Math.tan(fov*.5);
 const u=(side*cr+up*sr)/top*h/w,b=(up*cr-side*sr)/top;
 const underNote=u>.32&&(1-b)*h*.5<.0475*h+Math.max(104,Math.min(188,.13*w,.20*h))+70;
 const away=!(depth>.05)||!Number.isFinite(u+b)||Math.abs(u)>.91||underNote;
 const turn=away&&signal>q.time;
 if(!turn&&(away||Math.abs(b)>.78||Math.abs(u)<.052&&Math.abs(b)<.105)){
  dress(v.beacon,hide,true);return;
 }
 const right=Math.sin(Math.atan2(x,-z)+(q.yaw||0))>=0;
 const px=turn?w*(right?.939:.061):w*.5*(1+u),py=turn?h*.465:h*.5*(1-b);
 const shape=turn?'turn':'diamond';
 if(v.shape!==shape){
  const part=at+'color:inherit;';
  const arrow=part+'width:15px;height:15px;top:-7px;border:solid currentColor;border-width:3px 3px 0 0;transform:rotate(45deg);';
  dress(v.cell,turn?arrow+'left:-7px;':part+'width:15px;height:15px;left:-7.5px;top:-7.5px;transform:rotate(45deg);border:2px solid;box-shadow:0 0 0 1px #19232cee,inset 0 0 0 1px #19232cee;');
  dress(v.stem,turn?arrow+'left:-18px;opacity:.58;':part+'left:-1px;top:11px;width:2px;height:12px;background:linear-gradient(currentColor,transparent);');
  v.shape=shape;
 }
 dress(v.beacon,at+'width:0;height:0;left:0;top:0;color:'+ink+';'+(phone?'':'filter:drop-shadow(0 1px 2px #101114) drop-shadow(0 0 4px #101114);')+
  'transform:translate3d('+Math.round(px+x0-v.dx)+'px,'+Math.round(py+y0-v.dy)+'px,0)'+(turn&&!right?' scaleX(-1)':'')+';',true);
}
// instruments.windfallMarker: the next catch takes the place of the
// collected drop. Pull it off the player arrow and clamp to the dial.
export function windfallMark(node,p,a,unit,cx,cy,angle,tint){
 if(!a){dress(node,hide);return;}
 const dx=(a.x-p.x)*unit,dz=(a.z-p.z)*unit,len=Math.hypot(dx,dz);
 const scale=cx/200,radius=Math.max(5,14*scale);
 const ring=Math.min(172*scale,Math.max(len,30*scale,8));
 const x=cx+(len?dx*ring/len:0),y=cy+(len?dz*ring/len:ring);
 const paint=tint?'border:'+Math.max(1.5,5*scale)+'px solid '+tint+';background:#102027;':
  'transform:rotate('+angle+'rad);border:1px solid #102027;background:radial-gradient(circle,#fff5d5 14%,transparent 16%),conic-gradient(#ff7064 0deg 42deg,#102027 43deg 72deg,#ffcf53 73deg 114deg,#102027 115deg 144deg,#69ffe1 145deg 186deg,#102027 187deg 216deg,#46c3ff 217deg 258deg,#102027 259deg 288deg,#ef77ff 289deg 330deg,#102027 331deg);';
 dress(node,at+'left:'+(x-radius)+'px;top:'+(y-radius)+'px;width:'+2*radius+'px;height:'+2*radius+'px;border-radius:50%;color:#fff5d5;display:grid;place-items:center;font:bold '+Math.max(6,1.1*radius)+'px/1 Arial;'+paint);
}
