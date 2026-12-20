// North gardens back onto South Market. The stoops face the public walk
// between the old street trees and the Winter Garden. Local +z is north.
import {pen,stock,gauges,letters} from './kit.js';
import {merge,S,U} from './runs.js';
import {cosine,sine} from './scalar.js';
import {slateProfile} from './slate.js';
import {venetianBlinds} from './windowKit.js';
import {sequence} from './matter.js';

const west=-28.75,front=70.125,W=9,D=6,grade=.15,parlor=1.2;
const stairNear=3.95,stairFar=5.55,foot=2.125,tread=.275,steps=18,head=foot+steps*tread;
const houses=[
 {brick:26,stone:51,paint:35,sash:41,cloth:46,roof:11.55,cap:35},
 {brick:51,stone:28,paint:33,sash:40,cloth:39,roof:11.325,cap:29},
 {brick:7,stone:25,paint:40,sash:41,cloth:48,roof:11.725,cap:26},
 {brick:25,stone:28,paint:35,sash:29,cloth:46,roof:11.45,cap:35}
];
// Effective masonry strengths in MPa, in pairs facing the street and
// garden. The wide stair bay loads the door end more heavily. At the
// roof the chimney and parapet instead concentrate load at the middle.
const bearing=[
 [[5.1,4.8],[4.5,4.25],[4.125,3.75]],
 [[2.95,2.6],[2.7,2.45],[2.325,2]],
 [[.7,.45],[1.1,.7],[.5,.3]]
];
// Depth of the masonry band above each opening, including the floor
// edge. The roof sits directly on the top course of the wall.
const spandrel=[.6,.5,.25];
// Each half of a shared party wall stops three cells short of the lot
// line. Keep the two decks independent behind the slate joint covers.
const joint=.0375;

// Alternate handed pairs. All dimensions, including reveals and room
// fittings, use the same reflection. Number plates are lettered in world space.
function plan(x,y,flip){
 const p=pen(x+W,y,front,2);
 if(flip)return p;
 const d=(a,b,c,A,B,C,m)=>p(W-A,b,c,W-a,B,C,m);
 d.take=p.take;d.send=p.send;return d;
}
function joined(s,d,kind,f,l,bay,tag){
 return s.add(kind,stock(gauges(d.take(),kind)),f,l,{bay,tag});
}
// Fit sloping faces to the first and last physical courses after the
// pen has mirrored and snapped them. A cut interrupts only that band.
function profiled(h,d,l,bay,tag,sections){
 const plain=d.take(),runs=[],bands=[];
 const edge=(a,k)=>[a[0]*S,a[k]*S,a[2]*S,a[3]*S,a[5]*S];
 for(const [low,high,n,m] of sections){
  const first=runs.length,dy=(high[1]-low[1])/n;
  for(let j=0;j<n;j++){
   const [x,,z,X,Z]=low.map((v,i)=>v+(high[i]-v)*j/(n-1));
   d(x,low[1]+dy*j,z,X,low[1]+dy*(j+1),Z,m);
  }
  runs.push(...d.take());
  bands.push({first,end:runs.length,low:edge(runs[first],1),high:edge(runs[runs.length-1],4)});
 }
 // The rake of a handrail owns the joint with each picket.
 gauges(runs,'trim');
 runs.push(...stock(gauges(plain,'trim'),runs));
 const part=h.s.add('trim',runs,h.f,l,{bay,tag});
 part.surface=slateProfile(part,{bands});part.stock=true;
}
function ground(s){
 // The market paving ends at 64. Southgate, installed after district(),
 // supplies asphalt, a cell of road paint and the public walk from 71.
 // Seat a private apron on two footings clear of the crossing markings.
 const d=pen(),end=west+houses.length*W;
 const market=s.nodes.some(n=>n.paving&&n.bounds[0]<=west*U&&n.bounds[3]>=end*U&&n.bounds[5]===64*U);
 if(!market){
  d(west,-.25,62,end,0,74.75,5);
  d(west,0,62,end,grade,64,21);
  d(west,0,71,end,grade,74.75,21);
 }
 d(west,0,64,end,grade,64.25,20);
 d(west,.0125,64.25,end,grade,70.875,21);
 d(west,0,70.875,end,grade,71,20);
 d.send(s,'road',null,0,-1,{pinned:true,tag:'Brownstone apron'}).paving=true;
}

function plinth(h){
 const {s,f,at,stone,brick}=h,d=at(grade);
 d(0,0,0,W,.225,D,20);
 d(0,.225,0,W,.925,D,brick);
 d(0,.925,0,W,1.0125,D,stone);
 d(0,1.0125,0,2.7875,1.05,2.425,45);
 d(0,1.0125,2.425,2.7875,1.05,D-.4,9);
 d(0,1.0125,D-.4,5.5,1.05,D,stone);
 d(2.7875,1.0125,0,5.5,1.05,.4,stone);
 d(2.7875,1.0125,.4,5.5,1.05,D-.4,9);
 d(5.5,1.0125,0,W,1.05,D,45);
 d(3.025,.925,-.125,W,1.05,0,stone);
 for(const c of [4.3,7.1]){
  d(c-.5125,.275,-.05,c+.5125,.7125,0,29);
  for(let i=-2;i<=2;i++)d(c+i*.175-.016,.275,-.0875,c+i*.175+.016,.7125,-.05,11);
  for(const y of [.2125,.7125])d(c-.575,y,-.125,c+.575,y+.0625,0,stone);
 }
 d.send(s,'slab',f,0,0,{tag:'Brownstone water table'});
}
function structure(h,l){
 const {s,f,at,levels,brick,stone,index}=h,d=at(levels[l]),H=levels[l+1]-levels[l],top=H-.25;
 const seat=H-spandrel[l];
 // The two masonry bearing lines are wholly outside the stair and hall.
 for(const [i,x] of [joint+.2,5.5,h.end-.2].entries())for(const [j,z] of [.2,D-.2].entries()){
  d(x-.2,0,z-.2,x+.2,seat,z+.2,brick);
  d.send(s,'post',f,l,x<5?0:1,{strength:bearing[l][i][j]*1e6,tag:'Brownstone bearing pier'});
 }
 for(let i=0;i<2;i++){
  const a=i?5.5:joint,A=i?h.end:5.5;
  function panel(x,z,X,Z){
   d(x,top,z,X,top+.025,Z,12);
   d(x,top+.025,z,X,H-.0375,Z,8);
   d(x,H-.0375,z,X,H,Z,l===2?43:9);
  }
  if(l===2)panel(a,0,A,D);
  else{
   // Stop the oak at the two bearing lines. Fire can consume the floor
   // without burning a seat out from beneath an intact masonry pier.
   for(const z of [0,D-.4])d(a,seat,z,A,H,z+.4,brick);
   panel(a,.4,A,stairNear);panel(a,stairFar,A,D-.4);
   if(i)panel(head,stairNear,A,stairFar);
   else panel(a,stairNear,foot,stairFar);
  }
  const deck=d.send(s,'slab',f,l+1,i,{tag:l===2?'Slate roof deck':'Trimmed stair opening'});
  if(l<2)deck.girder=spandrel[l];
 }
 for(const x of [0,W-.4]){
  const inside=x?W-.425:.4,skirt=x?W-.45:.425;
  if(x&&(index===0||index===3)){
   // A narrow end light over each landing. The stool is flush with the
   // plaster, so the walk off the last tread retains its full width.
   const a=4.175,b=5.325,low=.975,high=top-.4;
   d(W-.425,0,.4,W,top,a,brick);d(W-.425,0,b,W,top,D-.4,brick);
   d(W-.425,0,a,W,low,b,brick);d(W-.425,high,a,W,top,b,brick);
   d(W,low-.1125,a-.1,W+.15,low,b+.1,stone);
   d(W,high,a-.125,W+.125,high+.1875,b+.125,stone);
   d(W,top+.0625,0,W+.0625,H,D,brick);
   d(W,top,0,W+.125,top+.0625,D,stone);
   const p=at(levels[l]);
   for(const z of [a,4.725,b-.0625])p(W-.2875,low,z,W-.15,high,z+.0625,h.sash);
   for(const [z,Z] of [[a+.0625,4.725],[4.7875,b-.0625]]){
    p(W-.25,low,z,W-.225,high,Z,10);
    p(W-.225,high-.6125,z,W-.15,high-.55,Z,h.sash);
   }
   const blind=p(W-.3625,high-.5375,a,W-.3375,high,b,46);
   blind[8]=.075;blind[10]=6;
   p(W-.375,high-.575,a,W-.325,high-.5375,b,41);
   p.send(s,'sash',f,l,1,{tag:'Landing light'});
  }else{
   d(x||joint,0,.4,x?h.end:.4,top,D-.4,brick);
   for(const z of [0,D-.425])d(x?h.end:0,0,z,x?W:joint,H,z+.425,43);
   d(inside,0,.4,inside+.025,top,D-.4,12);
  }
  d(skirt,0,.4,skirt+.025,.1625,D-.4,40);
  d(skirt,top-.125,.4,skirt+.025,top,D-.4,41);
  d.send(s,'wall',f,l,x?1:0,{tag:'Plastered party wall'});
 }
 if(l<2){
  d(0,top,-.075,W,H,0,brick);
  d(0,top,-.1375,W,top+.0625,-.075,stone);
 }
 d(0,top,D,W,H,D+.075,brick);
 d(0,H-.075,D+.075,W,H,D+.1375,stone);
 d.send(s,'trim',f,l+1,0,{tag:'Stringcourse'});
}

// A straight flight and an independent return passage. The hall rail
// stands outside the cut. No post enters either 1.4 m deep landing.
function stairs(h,l){
 const {s,f,at,levels,flip}=h,d=at(levels[l]),z=stairNear,Z=stairFar;
 if(l<2){
  const rise=(levels[l+1]-levels[l])/steps;
  for(let k=0;k<steps;k++){
   const x=foot+k*tread,X=x+tread,y=(k+1)*rise;
   d(x,Math.max(0,y-rise-.0625),z,X,y-.05,Z,8);
   d(x,y-.05,z,X,y,Z,9);
   if(!l&&k)d(x,0,z,X,y-rise-.0625,z+.0875,40);
   // Cast iron profiles 5 and 6 slope along world X. Flip their pitch
   // too, so the handrail meets the next segment in both plans.
   const u=z+.075;
   const rail=d(x,y+.825,u-.0375,X,y+.9+rise,u+.0375,29);
   rail[10]=flip?6:5;rail[8]=.094;
   d(x+.1125,y,u-.0625,x+.15,y+.9625,u-.0375,29)[8]=.38;
  }
  d.send(s,'stair',f,l,0,{tag:'Oak hall stair'});
 }
 if(!l)return;
 for(let i=0;i<=18;i++){
  const x=foot+.05+i*(head-foot-.1)/18,w=i%9?.01875:.0375;
  d(x-w,0,z-.05-w,x+w,.95,z-.05+w,29);
 }
 d(foot,0,z-.0125,head,.1375,z,40);
 d(foot,.95,z-.1,head,1.025,z,40);
 if(l===2){
  for(let i=0;i<9;i++){
   const u=z+.1+i*.175;
   d(foot-.075,0,u-.01875,foot-.0375,.95,u+.01875,29);
  }
  d(foot-.1,.95,z-.1,foot,1.025,Z,40);
 }
 d.send(s,'trim',f,l,0,{tag:'Landing balustrade'});
}

// The stone block sits behind the splayed key. On No. 16 the individual
// buff soldiers stand on a recessed bed of mortar instead of a stone face.
function windowHead(h,p,d,l,bay,c,r,high){
 const {index,stone,brick}=h,x=c-r,X=c+r;
 const key=[28,51,28,51][index],hood=index===1||index===2;
 const courses=[],ledge=hood?.275:.2125;
 if(index===2){
  d(x-.125,high,0,X+.125,high+.175,.0625,16);
  for(const k of [-1,1]){
   const pitch=r/6;
   for(let j=0;j<6;j++){
    const u=c+k*(.125+(j+.5)*pitch);
    d(u-pitch*.5+.00625,high,.0625,u+pitch*.5-.00625,high+.175,.1125,j===4?7:25);
   }
  }
  d(c-.125,high,.0625,c+.125,high+.175,.1125,26);
 }else{
  d(x-.125,high,0,X+.125,high+.175,.1125,stone);
  for(const k of [-1,1]){
   const u=c+k*(r+.0125);
   d(u-.1125,high-(index===3?.0875:0),.1125,u+.1125,high+.175,.1625,stone);
   if(index===0)d(u-.05,high+.0375,.1625,u+.05,high+.1375,.1875,28);
  }
 }
 // The drip projects farther than the jambs. The weathered top edge
 // and the tapered key keep their true inclines on both handed plans.
 courses.push([[c-.0875,high-.0625,-.1875,c+.0875,-.1125],
               [c-.15,high+.175,-ledge,c+.15,-.1125],4,key],
              [[x-.1875,high+.175,-ledge,X+.1875,0],
               [x-.15,high+.2375,-ledge+.0625,X+.15,0],3,stone]);
 if(index===1&&l===1){
  courses.push([[x-.075,high+.2375,-.2,X+.075,0],
                [c-.1125,high+.35,-.2,c+.1125,0],9,brick]);
 }else if(index===2&&l===1){
  d(x,high+.2375,0,X,high+.3,.15,26);
  d(c-.3625,high+.3,0,c+.3625,high+.35,.15,stone);
 }
 if(index===3)d(x+.125,high+.125,.1125,X-.125,high+.15,.1375,55);
 profiled(h,p,l,bay,'Carved window surround',courses);
}

// The brackets wrap the projecting stone sill. The zinc liner, soil
// and trailing ivy belong to this window, independently of the glass.
function windowBox(h,p,d,l,bay,c,r,low){
 const {s,f,index}=h,w=r-.1,t=low+.15;
 const finish=[35,33,24,35][index],petals=[38,39,23,38][index];
 for(const k of [-1,1]){
  const u=c+k*(w-.1625);
  d(u-.0375,low-.2,0,u+.0375,low-.15,.325,29);
  d(u-.0375,low-.15,.2375,u+.0375,low,.3,29);
 }
 d(c-w,low,.025,c+w,low+.025,.35,36)[8]=.075;
 d(c-w+.025,low+.025,.05,c+w-.025,t,.3,2);
 d(c-w+.025,low+.025,.025,c+w-.025,t,.05,36)[8]=.075;
 d(c-w+.025,low+.025,.3,c+w-.025,t-.025,.35,finish)[8]=.052;
 d(c-w-.025,t-.025,.3,c+w+.025,t,.375,finish)[8]=.075;
 for(const k of [-1,1]){
  const u=c+k*(w-.0125),v=c+k*(w-.1625);
  d(u-.0125,low+.025,.025,u+.0125,t,.35,36)[8]=.075;
  d(v-.025,low+.025,.35,v+.025,t-.025,.3625,55);
 }
 const n=5+bay;
 for(let j=0;j<n;j++){
  const u=c+(j-(n-1)*.5)*(2*w-.05)/n;
  const v=(j+index)%2?.1375:.2625,y=t+.1125+.0375*((j*3+l+index)%4);
  const m=(j+l+index)%3?petals:petals===39?38:39;
  d(u-.1,t,v-.0875,u+.1,y,v+.0875,j%3?14:58);
  if((j+l)%3===0){
   const bend=j%2?.05:-.05;
   d(u-.0625,t-.15,.375,u+.05,t+.0625,.45,42);
   d(u+bend-.05,t-.25,.45,u+bend+.05,t-.1,.5125,14);
  }
  // Four lobes face the street. The pollen stands proud of the petals.
  d(u-.0375,y,v-.025,u+.0375,y+.0375,v+.0375,m)[8]=.035;
  d(u-.075,y+.0375,v-.0375,u+.075,y+.0875,v+.05,m)[8]=.035;
  d(u-.0375,y+.0875,v-.025,u+.0375,y+.125,v+.0375,m)[8]=.035;
  d(u-.025,y+.0375,v+.05,u+.025,y+.0875,v+.075,m===23?40:23)[8]=.04;
 }
 joined(s,p,'trim',f,l,bay,'Geraniums and trailing ivy');
}

// Local +v faces out, so the check rails, glass and blind ladders keep
// their order on both elevations. The room-side stool projects past plaster.
function opening(h,l,rear,c,r,low,high,bay){
 const {s,f,at,levels,stone,sash,paint,index}=h,p=at(levels[l]);
 const d=(a,b,v,A,B,V,m)=>rear?p(a,b,D+v,A,B,D+V,m):p(a,b,-V,A,B,-v,m);
 const x=c-r,X=c+r,a=x+.075,b=X-.075,mid=low+(high-low)*.5;
 if(!rear)d(x-.1125,low-.15,0,X+.1125,low-.05,.125,stone);
 d(x-.15,low-(rear?.1125:.05),0,X+.15,low,.2125,stone);
 d(x,low-.0875,-.45,X,low,-.4,41);
 if(rear){
  d(x-.125,high,0,X+.125,high+.175,.1125,stone);
  p.send(s,'trim',f,l,bay,{tag:'Carved window surround'});
 }else{
  if(index===0&&l===1)for(const u of [x,X-.15])d(u,low-.325,0,u+.15,low-.15,.1,stone);
  for(const u of [x-.075,X])d(u,low,0,u+.075,high,.05,stone);
  if(l&&c===1.75&&(index===0||index===3)){
   // Hinged shutters stand flat against the masonry beside the sash.
   for(const u of [x-.525,X+.1]){
    d(u,low,0,u+.425,high,.075,paint)[8]=.21;
    for(const y of [low,mid])d(u+.05,y+.0625,.075,u+.375,y+(high-low)*.5-.0625,.1,60)[8]=.16;
    for(const y of [low+.125,high-.15])d(u,y,.1,u+.425,y+.025,.125,29);
   }
  }
  windowHead(h,p,d,l,bay,c,r,high);
  if((!l&&(!bay||index===2))||(l===1&&bay===index%2)||(l===2&&bay&&index===1))
   windowBox(h,p,d,l,bay,c,r,low);
 }
 // Two-over-one sash. The upper panes bear on a common meeting rail
 // in front of the lower light. Glass never continues behind a stile.
 for(const u of [x,b])d(u,low,-.2875,u+.075,high,-.125,sash);
 d(a,low,-.275,b,low+.075,-.15,sash);
 d(a,mid-.0375,-.275,b,mid+.0375,-.125,sash);
 d(a,high-.0625,-.275,b,high,-.15,sash);
 d(c-.025,mid+.0375,-.225,c+.025,high-.0625,-.15,sash);
 d(a,low+.075,-.25,b,mid-.0375,-.225,10);
 d(a,mid+.0375,-.2,c-.025,high-.0625,-.175,10);
 d(c+.025,mid+.0375,-.2,b,high-.0625,-.175,10);
 if(!rear)d(c-.0625,mid-.025,-.3,c+.0625,mid+.025,-.275,55);
 p.send(s,'sash',f,l,bay,{tag:'Double-hung sash'});
 const key=(index*3+l*5+(c<2?0:c<5?2:4)+Number(rear))%7;
 if(!l&&!rear){
  d(x,high-.075,-.4,X,high,-.3,55);
  for(const side of [0,1])for(let k=0;k<4;k++){
   const u=side?X-(k+1)*.0625:x+k*.0625,z=k%2?-.3625:-.3875;
   const fold=d(u,low+.05,-.4+(k%2)*.025,u+.0625,high-.075,z+.0125,h.cloth===48?46:39);
   fold[8]=.064;fold[10]=7;
  }
  p.send(s,'trim',f,l,bay,{tag:'Pleated parlor linen'});
 }else{
  // Open blades in the bedrooms. The closer weave in the stair hall
  // uses the renderer's Venetian finish and a weighted hem.
  if(!rear){
   const lift=[.43,.74,.59,.87,.67,.36,.81][key],tilt=[0,.38,-.48,0,.62,0,-.35][key];
   venetianBlinds(d,x+.025,low+.05,X-.025,high,-.3125,.0625,{lift,tilt},
    key===1||key===5?9:41,index%2?39:46);
  }else{
   const hem=Math.max(low+.15,high-.35-key*.15);
   d(x,high-.0625,-.4,X,high,-.3125,40);
   const shade=d(a,hem,-.3625,b,high-.0625,-.3375,46);
   shade[8]=.075;shade[10]=6;
   d(a,hem-.0375,-.375,b,hem,-.325,41);
  }
  p.send(s,'trim',f,l,bay,{tag:'Venetian blind'});
 }
}

function elevation(h,l,rear){
 const {s,f,at,levels,brick}=h,d=at(levels[l]),H=levels[l+1]-levels[l],top=H-.25,seat=H-spandrel[l];
 const z=rear?D-.4:0,Z=z+.4;
 for(let i=0;i<2;i++){
  const a=i?5.7:joint+.4,b=i?h.end-.4:5.3,high=top-.375;
  let u=a;
  const windows=rear?(i?[7.85]:[1.25,3.8125]):(i?[7.1]:[1.75,4.3]);
  for(const c of windows){
   const door=!i&&!l&&c<2;
   const r=door?(rear?.8125:1.0125):rear?.625:l?.6875:.775;
   const low=rear&&c===3.8125?1.9125:l?.8:i&&!rear?1.0125:.625;
   const x=c-r,X=c+r;
   d(u,0,z,x,seat,Z,brick);
   if(door)d(x,rear?2.75:2.975,z,X,seat,Z,brick);
   else{
    d(x,0,z,X,low,Z,brick);
    d(x,high,z,X,seat,Z,brick);
    opening(h,l,rear,c,r,low,high,i);
   }
   u=X;
  }
  d(u,0,z,b,seat,Z,brick);
  if(rear&&!i&&l<2){
   // Centre a stair light on the masonry beyond the high window.
   // Its face stops at the edge of the stair well, clear of the player.
   const y=seat-.5375;
   d(4.65,y,z-.025,5,y+.475,z,55)[8]=.084;
   d(4.7,y+.05,stairFar,4.95,y+.425,z-.025,18)[10]=4;
  }
  const v=rear?D-.4:.4,A=i?a:.45,B=i?W-.45:b;
  if(l||i)d(A,0,rear?v-.0375:v,B,.15,rear?v:v+.0375,40);
  d(A,top-.1125,rear?v-.05:v,B,top,rear?v:v+.05,41);
  d.send(s,'wall',f,l,i,{tag:rear?'Garden elevation':'Mews elevation'});
 }
}

function doorway(h,rear){
 const {s,f,at,stone,paint,index}=h,d=at(parlor),c=rear?1.25:1.75;
 const r=rear?.8125:1.0125,x=c-r,X=c+r,top=rear?2.75:2.975,bay=0;
 const out=(a,b,k,A,B,K,m)=>rear?d(a,b,D+k,A,B,D+K,m):d(a,b,-K,A,B,-k,m);
 for(const u of [x,X-.0875])out(u,0,-.4,u+.0875,top,-.2125,40);
 out(x+.0875,2.4125,-.4,X-.0875,2.5,-.2125,paint);
 for(let j=0;j<3;j++){
  const a=x+.0875+(2*r-.175)*j/3,b=x+.0875+(2*r-.175)*(j+1)/3;
  out(a,2.5,-.3125,b-(j===2?0:.0375),top,-.2875,10);
  if(j<2)out(b-.0375,2.5,-.3625,b,top,-.25,55);
 }
 if(rear){
  out(x-.0875,top,0,X+.0875,top+.125,.1375,stone);
  d.send(s,'sash',f,0,bay,{tag:'Garden transom'});return;
 }
 // Both leaves are open into the vestibule. Raised panels and pulls
 // are on the inside faces, leaving 1.50 m between the handles.
 for(const side of [-1,1]){
  const u=c+side*.8875;
  d(u-.0375,.025,.3625,u+.0375,2.4,1.275,40);
  const face=(v,y,z,V,Y,Z,m)=>side<0?d(u+v,y,z,u+V,Y,Z,m):d(u-V,y,z,u-v,Y,Z,m);
  for(const [y,Y] of [[.175,.75],[.8875,1.3125],[1.4625,2.2625]]){
   face(.0375,y,.45,.0625,Y,1.1875,paint)[8]=.22;
   face(.0625,y+.0625,.5125,.075,Y-.0625,1.125,8);
  }
  face(.0375,.915,1.2,.0625,1.18,1.2625,55);
  face(.0625,1.0125,1.2,.1375,1.0875,1.2625,55);
 }
 joined(s,d,'sash',f,0,0,'Open paneled double doors');
 // Fluted stone pilasters, impost blocks and a deep hood on corbels.
 for(const side of [-1,1]){
  const u=c+side*1.1625;
  out(u-.2,0,0,u+.2,.2875,.2875,stone);
  out(u-.1625,.2875,0,u+.1625,2.6125,.1625,stone);
  for(const k of [-.0875,0,.0875])out(u+k-.025,.325,.1625,u+k+.025,2.5875,.2,stone);
  out(u-.2,2.6125,0,u+.2,2.725,.2875,stone);
  out(u-.15,2.725,0,u+.15,2.975,.3625,stone);
  out(u-.1125,1.5625,.2,u+.1125,2.1125,.25,29);
  for(const y of [1.575,2.025])out(u-.1375,y,.25,u+.1375,y+.075,.4875,29);
  out(u-.1,1.65,.25,u+.1,2.025,.45,18)[8]=.055;
  out(u-.0125,1.65,.45,u+.0125,2.025,.475,55);
 }
 out(.3375,2.975,0,3.1625,3.1625,.425,stone);
 out(.2375,3.1625,0,3.2625,3.25,.5625,stone);
 out(.2125,3.25,0,3.2875,3.3,.5875,h.cap);
 out(1.4,2.95,.425,2.1,3.1875,.4625,paint);
 joined(s,d,'trim',f,0,0,'Carved hood and carriage lamps');
 const n=pen(f.x+(h.flip?1:-1)*(W*.5-c),parlor,front);
 letters(n,String(12+2*index),0,2.98125,.4625,.025,55,1,.025);
 s.add('trim',gauges(merge(n.take()),'trim'),f,0,{bay:0,tag:'Brass house number'});
}

function hall(h,l){
 const {s,f,at,levels}=h,d=at(levels[l]),ceiling=levels[l+1]-levels[l]-.25;
 // Pocket-door lintel over the through hall. Its far jamb stops
 // outside the stair guard. The 1.525 m passage works in both directions.
 d(5.4,0,.4,5.6,ceiling,2.25,49);
 for(const x of [5.35,5.6]){
  d(x,0,.4,x+.05,.15,2.25,40);
  d(x,ceiling-.125,.4,x+.05,ceiling,2.25,41);
 }
 d(5.35,0,2.25,5.65,2.4,2.325,40);
 d(5.35,2.4,2.25,5.65,2.5,3.85,40);
 d(5.4,2.5,2.25,5.6,ceiling,3.85,49);
 d.send(s,'wall',f,l,1,{tag:'Cased hall opening'});
 if(!l){
  for(const z of [.5,2.25])d(.5375,0,z,2.625,.0125,z+.075,43);
  for(const x of [.5375,2.55])d(x,0,.575,x+.075,.0125,2.25,43);
  d(2.725,0,.45,2.8125,ceiling,2.3,40);
  d(2.6375,0,2.3,2.825,ceiling,2.375,8);
  d(2.6375,2.475,2.375,2.9,2.5625,3.85,40);
  d(2.725,2.5625,2.375,2.8125,ceiling,3.85,49);
  d.send(s,'wall',f,0,0,{tag:'Slate inlay and vestibule screen'});
  // The cupboard closes the high, otherwise accessible end of the flight.
  d(head-.0875,0,stairNear+.0875,head,3.3375,stairFar,40);
  for(const z of [4.1375,4.825]){
   d(head,.125,z,head+.0375,2.3,z+.6125,8);
   d(head+.0375,.2,z+.0625,head+.0625,2.2125,z+.55,40);
   const v=z<4.5?4.6375:4.9;
   d(head+.0625,.9375,v,head+.1,1.1125,v+.05,55);
  }
  d.send(s,'trim',f,0,1,{tag:'Under-stair cupboard'});
 }
 for(const [x,z,bay] of [[1.6,1.375,0],[4.05,1.925,0],[6.8125,1.6875,1]]){
  const y=ceiling-(x>3&&!l?.625:.3875);
  d(x-.125,ceiling-.0625,z-.125,x+.125,ceiling,z+.125,41);
  d(x-.025,y+.25,z-.025,x+.025,ceiling-.0625,z+.025,55);
  d(x-.2125,y+.2,z-.2125,x+.2125,y+.25,z+.2125,55);
  d(x-.175,y+.0375,z-.175,x+.175,y+.2,z+.175,18)[10]=4;
  d(x-.125,y,z-.125,x+.125,y+.0375,z+.125,55);
  d.send(s,'fixture',f,l+1,bay,{tag:'Opal pendant'});
 }
}

function living(h){
 const {s,f,at,stone,cloth,paint}=h,d=at(parlor);
 // Chimney breast, inset fireback and log basket. Keep the marble
 // shelf and hearth back from the cased opening to the dining room.
 d(4.6625,0,1.075,5.35,.075,2.25,43);
 d(5.25,.075,1.1125,5.35,1.1125,2.2125,19);
 for(const z of [1.1125,2.0125]){
  d(4.9,.075,z,5.25,.9625,z+.2,stone);
  d(4.8375,.075,z,4.9,.25,z+.2,28);
  d(4.85,.25,z+.0375,4.9,.9125,z+.1625,28);
 }
 d(4.8625,.9625,1.1125,5.25,1.1125,2.2125,stone);
 d(4.8,1.1125,1.0625,5.35,1.2125,2.25,28);
 d(4.7375,1.2125,1.0375,5.35,1.275,2.25,40);
 d(5.075,1.275,1.1125,5.35,3.35,2.2125,12);
 d(5.025,1.525,1.2,5.075,2.75,2.125,55);
 d(5,1.6,1.275,5.025,2.675,2.05,47);
 for(const x of [4.975,5.125])d(x,.075,1.3875,x+.1125,.225,1.9375,15);
 for(const z of [1.325,1.9625])d(4.8625,.075,z,4.9125,.4125,z+.0375,55);
 d(4.8625,.4125,1.325,4.9125,.4625,2,29);
 for(let j=0;j<4;j++)d(4.875,.075,1.4125+j*.1375,4.9,.4125,1.45+j*.1375,29);
 d.send(s,'wall',f,0,0,{tag:'Fireplace and mantel mirror'});

 // Fitted bookcase in the narrow recess beside the breast.
 d(5.3,0,.4875,5.35,2.25,1.025,40);
 for(const z of [.4875,.975])d(4.9875,0,z,5.3,2.25,z+.05,40);
 const covers=[35,40,33,57,8,26,63];
 for(let k=0;k<5;k++){
  const y=.125+k*.4125;
  d(4.975,y-.05,.5375,5.3,y,.975,9);
  for(let j=0;j<3;j++){
   const z=.5625+.125*j,n=(j*3+k+h.index)%7;
   d(5.025,y,z,5.2875,y+.2125+n*.01875,z+.1125,covers[n])[8]=.28;
  }
 }
 d(4.95,2.25,.475,5.35,2.325,1.025,40);
 d.send(s,'furniture',f,0,0,{tag:'Walnut library'});

 for(const x of [2.925,3.5375])for(const z of [.6375,2.15])d(x,0,z,x+.0875,.15,z+.0875,40);
 d(2.8375,.15,.55,3.7125,.325,2.325,40);
 d(2.8375,.325,.55,3.0125,.925,2.325,cloth);
 for(const z of [.55,2.175])d(3.0125,.325,z,3.7125,.7,z+.15,cloth);
 for(const z of [.7,1.4375]){
  d(3.175,.325,z,3.7125,.5125,z+.725,cloth);
  d(3.0125,.325,z,3.175,.95,z+.725,cloth);
 }
 for(const z of [.7375,1.8125])d(3.175,.5125,z,3.3375,.85,z+.3125,paint)[8]=.037;
 d.send(s,'furniture',f,0,0,{tag:'Parlor settee'});

 d(3.75,0,.7,4.6375,.0125,2.975,48);
 for(const z of [.775,2.8625])d(3.8125,.0125,z,4.575,.025,z+.0375,39);
 for(const x of [3.8125,4.5375])d(x,.0125,.8125,x+.0375,.025,2.8625,39);
 d.send(s,'furniture',f,0,0,{tag:'Bound parlor rug'});
 d(2.8125,1.325,.725,2.875,2.425,2.125,40);
 d(2.875,1.4,.8,2.9,2.35,2.05,39);
 d(2.9,1.5,.9,2.9125,2.25,1.95,33)[8]=.04;
 d(2.9125,1.5,.9,2.925,1.825,1.95,35)[8]=.04;
 d(2.9125,1.95,1.625,2.925,2.1625,1.8375,63)[8]=.04;
 d.send(s,'trim',f,0,0,{tag:'Framed harbor print'});

 // A bronze standard on the rug, visible through the lower light.
 // Each three-cell course uses the same tapered silk as the suites.
 const u=h.index%2?4.3125:4.1,v=1.0625,neck=1.275+.05*(h.index%3);
 const ring=(y,Y,w,m)=>d(u-w,y,v-w,u+w,Y,v+w,m);
 ring(.0125,.0625,.1625,55);
 ring(.0625,.1125,.1125,40);
 ring(.1125,.2,.0625,55);
 ring(.2,neck-.1,.025,55);
 ring(neck-.1,neck,.0625,40);
 ring(neck,neck+.025,.2,55);
 for(let j=0;j<8;j++){
  const y=neck+.025+j*3*S,a=ring(y,y+3*S,(15-j)*S,18);
  a[8]=.057;a[10]=2048+28+32*(j+8*(a[1]%3));
 }
 ring(neck+.325,neck+.35,.1,55);
 ring(neck+.35,neck+.4125,.0375,55);
 d(u+.1125,neck-.2,v-.0125,u+.125,neck,v,55);
 d(u+.1,neck-.2375,v-.025,u+.1375,neck-.2,v+.0125,40);
 d.send(s,'fixture',f,0,0,{tag:'Brass standard and silk shade'});
}

function kitchen(h){
 const {s,f,at,paint}=h,d=at(parlor);
 // Individual drawers and handles share one continuous stone counter.
 d(8,0,1.45,8.55,.125,3.8625,40);
 d(7.925,.125,1.45,8.55,.875,3.8625,8);
 d(7.85,.875,1.425,8.55,.95,3.9,28);
 d(8.4875,.95,1.45,8.55,1.625,3.8625,45);
 d(8.175,1.625,1.45,8.55,2.45,3.8625,40);
 for(let i=0;i<4;i++){
  const z=1.4625+i*.6;
  for(const upper of [false,true]){
   const x=upper?8.175:7.925,y=upper?1.65:.15,t=upper?2.425:.85;
   d(x-.05,y,z,x,t,z+.575,upper?41:paint);
   d(x-.075,y+.075,z+.0625,x-.05,t-.075,z+.5125,upper?49:8);
   const u=z+(i%2?.075:.475),v=upper?y+.1:t-.25;
   d(x-.125,v,u,x-.075,v+.15,u+.0375,55);
  }
 }
 d(7.9125,.95,2.9,8.375,.9875,3.625,34);
 d(7.9625,.9875,2.9625,8.325,1,3.5625,36);
 d(8.375,.95,3.225,8.4375,1.275,3.2875,54);
 d(8.175,1.275,3.225,8.4375,1.325,3.2875,54);
 d(7.8875,.95,1.575,8.45,.9875,2.3625,11);
 for(const z of [1.7,2.025])d(8.0375,.9875,z,8.2875,1.0125,z+.25,29);
 d(8.15,1.5625,1.4625,8.475,1.625,2.5625,54);
 d(8.175,1.525,1.675,8.3,1.5625,2.35,18)[8]=.1;
 d.send(s,'furniture',f,0,1,{tag:'Fitted kitchen'});
 d(7.825,0,.5,8.55,2.05,1.375,54)[8]=.041;
 for(const [y,Y] of [[.0875,1.3875],[1.4125,2.0125]]){
  d(7.75,y,.5125,7.825,Y,1.3625,34)[8]=.085;
  d(7.675,Y-.45,1.2125,7.75,Y-.1,1.2625,54);
 }
 d.send(s,'furniture',f,0,1,{tag:'Icebox'});
 for(const x of [5.7625,6.275])for(const z of [.6375,2.075])d(x,0,z,x+.0875,.725,z+.0875,40);
 d(5.7,.725,.5875,6.425,.8125,2.2,9);
 d(5.875,.8125,.5875,6.25,.8375,2.2,39);
 for(const z of [.8875,1.675])d(5.925,.8375,z,6.2125,.8625,z+.2875,34)[8]=.19;
 d.send(s,'furniture',f,0,1,{tag:'Dining table'});
 for(const z of [1.025,1.8125]){
  for(const x of [6.375,6.7])for(const v of [z-.2,z+.15])d(x,0,v,x+.05,.45,v+.05,40);
  d(6.2625,.45,z-.25,6.7875,.525,z+.25,46);
  for(const v of [z-.225,z+.175])d(6.7,.525,v,6.75,.9875,v+.05,40);
  d(6.7,.8,z-.175,6.75,.9875,z+.175,8);
  d.send(s,'furniture',f,0,1,{tag:'Dining chair'});
 }
}

// Two bedrooms off each landing. The headboards back onto the end walls,
// with the tall chest on the return of the larger room.
function bedroom(h,l,guest){
 const {s,f,at,levels,index}=h,p=at(levels[l]),bay=guest?1:0;
 const d=(x,y,z,X,Y,Z,m)=>guest?p(W-X,y,z,W-x,Y,Z,m):p(x,y,z,X,Y,Z,m);
 const k=(index+bay+2*l)%4,quilt=[46,39,48,39][k],accent=[35,33,63,38][k];
 // Keep the nightstand inside the bedroom line. The old deep cabinet
 // projected into the return from the hall to the foot of the flight.
 const wood=(index+l)%2?40:8,b=guest?1.9:2;
 d(.625,0,.7,2.5625,.275,b-.1,wood);
 d(.6,.275,.6125,2.625,.575,b,39);
 d(.45,0,.55,.6,1.15,b+.0625,wood);
 d(.6,.7,.6875,.6375,1.0625,b-.075,46);
 d(.45,1.15,.525,.6375,1.2125,b+.0875,9);
 if(guest)d(.6875,.575,.8625,1.1375,.7375,1.65,41);
 else for(const z of [.7,1.3375])d(.6875,.575,z,1.1375,.7375,z+.575,41);
 d(1.225,.575,.5875,2.6625,.675,b+.025,quilt);
 d(1.225,.675,.5875,1.4125,.725,b+.025,39);
 d(2.0875,.675,.5625,2.5375,.7125,b+.05,accent)[8]=.026;
 for(const z of [.5625,b+.025])d(2.0875,.325,z,2.5375,.675,z+.025,accent)[8]=.04;
 p.send(s,'furniture',f,l,bay,{tag:'Bed and folded quilt'});
 const z=b+.25;
 d(.5375,0,z-.15,1.1375,.525,z+.1375,wood);
 d(.5,.525,z-.1625,1.175,.6,z+.15,9);
 d(1.1375,.2375,z-.125,1.175,.475,z+.1125,8);
 d(1.175,.325,z-.05,1.2125,.3875,z+.05,55);
 d(.7125,.6,z-.125,.9625,.65,z+.125,55);
 d(.8125,.65,z-.025,.8625,1.0125,z+.025,55);
 for(let i=0;i<4;i++){
  const w=.15-i*.0125,y=1.0125+i*.075;
  const a=d(.8375-w,y,z-w,.8375+w,y+.075,z+w,i===0||i===3?39:18);
  a[8]=.053;a[10]=4;
 }
 d(.8125,1.3125,z-.025,.8625,1.3625,z+.025,55);
 p.send(s,'furniture',f,l,bay,{tag:'Reading lamp and nightstand'});
 if(guest)return;
 d(4.85,0,.7,5.35,.925,2.075,wood);
 d(4.75,.925,.65,5.35,1,2.125,9);
 for(let i=0;i<3;i++){
  const y=.1+i*.275;
  d(4.8,y,.75,4.85,y+.2375,2.025,8);
  for(const v of [.975,1.6375])d(4.7375,y+.1,v,4.8,y+.15,v+.1625,55);
 }
 p.send(s,'furniture',f,l,0,{tag:'Dresser'});
 d(5.325,1.15,.775,5.4,2.25,2.025,wood);
 d(5.3,1.225,.85,5.325,2.175,1.95,47);
 p.send(s,'trim',f,l,0,{tag:'Looking glass'});
 d(3.05,0,.75,4.225,.025,2.75,48);
 for(const u of [.8625,2.6])d(3.05,.025,u,4.225,.0375,u+.0375,39);
 p.send(s,'furniture',f,l,0,{tag:'Bedside runner'});
}

function cornice(h){
 const {s,f,at,brick,stone,cap,index}=h,d=at(h.roof),height=.35+index*.075;
 // The modillions return into the soffit. A separate drip, copper
 // collector and leader keep the exposed edge clear of the window heads.
 d(0,0,0,W,height,.275,brick);
 d(0,height,-.0625,W,height+.0875,.3375,stone);
 d(0,0,-.5125,W,.1125,0,cap);
 d(0,.1125,-.5875,W,.2,0,stone);
 d(0,.2,-.6375,W,.25,0,cap);
 d(0,-.25,-.075,W,0,0,brick);
 d(0,-.1375,-.2375,W,0,-.075,cap);
 if(index===1||index===2){
  // Pressed-metal attic with a stepped skyline on the two middle lots.
  const z=height+.0875,steps=index===1?3:2;
  for(let j=0;j<steps;j++){
   const w=(index===1?1.625:1.075)-j*.35;
   d(4.5-w,z+j*.1375,-.05,4.5+w,z+(j+1)*.1375,.2875,cap);
  }
  d(3.8,z+.1375*steps,-.0875,5.2,z+.1375*steps+.0625,.325,stone);
  d(4.175,z+.075,-.0875,4.825,z+.225,-.05,stone);
 }
 const count=[8,10,7,9][index];
 for(let k=0;k<count;k++){
  const x=(k+.5)*W/count;
  d(x-.0875,-.3625,-.225,x+.0875,-.1375,-.075,cap);
  d(x-.1125,-.2875,-.35,x+.1125,-.1375,-.225,cap);
  d(x-.1375,-.1375,-.475,x+.1375,0,-.2375,stone);
 }
 for(const x of [0,W-.2]){
  d(x,0,.275,x+.2,.275,D-.25,brick);
  d(x,.275,.3375,x+.2,.3375,D-.3,stone);
 }
 d(0,0,D-.25,W,.2375,D,brick);
 d(0,.2375,D-.3,W,.3375,D+.1,stone);
 d(0,-.15,D+.075,W,-.075,D+.3,24)[8]=.042;
 d(0,-.075,D+.1375,W,.025,D+.3,24)[8]=.041;
 joined(s,d,'trim',f,3,0,'Bracketed cornice and roof coping');
 const a=at(grade);
 for(const y of [1.8,4.075,7.4875,10.7])a(.175,y,D,.35,y+.0625,D+.1625,29);
 a(.2125,0,D+.1625,.3125,h.roof-grade-.15,D+.2625,24)[8]=.071;
 a.send(s,'trim',f,0,0,{tag:'Copper rain leader'});
 // Flashed stack over the chimney breast, with paired clay pots.
 d(4.8625,0,1.05,5.5,.125,2.25,36);
 d(4.9375,.125,1.1125,5.425,1.275,2.1875,brick);
 d(4.8375,1.275,1.025,5.525,1.3875,2.275,stone);
 for(const z of [1.4,1.9]){
  d(5.075,1.3875,z-.1125,5.3,1.7375,z+.1125,13);
  d(5.05,1.7375,z-.1375,5.325,1.825,z+.1375,26);
 }
 d.send(s,'trim',f,3,1,{tag:'Twin chimney pots'});
}

function stoop(h){
 const {s,f,at,stone}=h,d=at(grade);
 // Five going stones, then the sixth rise onto a full-depth porch.
 // The exposed nosings are part of the tread, not extra risers.
 for(let k=0;k<=5;k++){
  const y=(k+1)*.175,z=-2.75+k*.3,Z=k===5?0:z+.3;
  d(.5,0,z,3,y-.0625,Z,stone);
  d(.475,y-.0625,z,3.025,y,Z,28);
 }
 d.send(s,'stair',f,0,0,{tag:'Front stoop'});
 for(const x of [.6125,2.8875]){
  // A flared shoe, turned collars and a spearhead cast in two dies.
  // The newels sit on the first stone, outside the 2 m walking line.
  const post=(y,w)=>[x-w,y,-2.6-w,x+w,-2.6+w];
  for(const [y,Y,w,m] of [[.175,.35,.1,29],[.35,.4,.0875,55],[.4,1.025,.0625,29],
   [1.025,1.075,.0875,55],[1.075,1.2375,.075,29],[1.2375,1.3,.1,29],
   [1.3,1.3375,.075,55],[1.3375,1.3875,.0375,29],[1.475,1.5,.0875,55]]){
   d(x-w,y,-2.6-w,x+w,Y,-2.6+w,m);
  }
  d(x-.05,1.925,-1.25,x+.05,2,-.2875,29);
  for(let k=1;k<=5;k++){
   const y=(k+1)*.175,z=-2.75+k*.3,n=k===5?5:2;
   for(let j=0;j<n;j++){
    const u=z+(j+.5)*(k===5?.1875:.15),top=k===5?1.925:1.15+.8875*(u+2.45)/1.2;
    const picket=(b,t,w,m)=>d(x-w,b,u-w,x+w,t,u+w,m);
    if(j%2)picket(y,top,.01875,29);
    else{
     picket(y,y+.35,.01875,29);
     picket(y+.35,y+.3875,.0375,55);
     picket(y+.3875,y+.5,.05,29);
     picket(y+.5,y+.5375,.0375,55);
     picket(y+.5375,top,.01875,29);
    }
   }
  }
  profiled(h,d,0,0,'Stoop ironwork',[
   [post(1.3875,.0375),post(1.475,.0875),4,29],
   [post(1.5,.0875),post(1.65,.0125),5,29],
   [[x-.05,1.1125,-2.5625,x+.05,-2.45],[x-.05,2,-1.3625,x+.05,-1.25],17,29]
  ]);
 }
}

function gardenSteps(h){
 const {s,f,at,stone,flip}=h,d=at(grade);
 // Match the oak stair going. Leave a full 90 cm at the foot before
 // the nearest vent or cylinder in the two furnished end gardens.
 for(let k=0;k<=5;k++){
  const a=k?1.95+(k-1)*tread:.35,b=k?a+tread:1.95,y=(6-k)*.175;
  d(a,0,D,b,y-.0625,D+1.4875,20);
  d(a,y-.0625,D,b,y,D+1.4875,stone);
  const n=k?1:9;
  for(let j=0;j<n;j++){
   const x=a+(j+.5)*(b-a)/n;
   d(x-.01875,y,D+1.375,x+.01875,y+.95,D+1.4125,29)[8]=.4;
  }
  const rail=d(a,y+.875,D+1.4125,b,y+.95+(k?.175:0),D+1.4875,29);
  rail[8]=.14;if(k)rail[10]=flip?5:6;
 }
 for(let j=0;j<6;j++){
  const z=D+.2+j*.2125;
  d(.3875,1.05,z,.425,1.925,z+.0375,29);
 }
 d(.3625,1.925,D+.15,.45,1.9875,D+1.35,29);
 d.send(s,'stair',f,0,0,{tag:'Garden stoop'});
}

function fence(s,x,z,length,side){
 const d=pen(x,grade,z,side),bays=Math.round(length/2);
 for(let j=0;j<=bays;j++){
  const a=j*length/bays;
  d(a-.05,0,-.05,a+.05,1.3125,.05,29);
  d(a-.075,1.3125,-.075,a+.075,1.375,.075,29);
  d(a-.0375,1.375,-.0375,a+.0375,1.475,.0375,55);
  if(j===bays)break;
  const b=(j+1)*length/bays,n=Math.ceil((b-a)/.205);
  for(let k=1;k<n;k++){
   const u=a+k*(b-a)/n;
   d(u-.01875,.05,-.0125,u+.01875,1.225,.0125,29);
  }
  for(const y of [.175,1.075])d(a+.05,y,.0125,b-.05,y+.05,.05,29);
 }
 s.add('prop',gauges(d.take(),'trim'),null,0,{tag:'Garden ironwork'});
}
function planter(h,x,z,length){
 const {s,at,index,stone}=h,d=at(grade),b=x+length;
 d(x,0,z,b,.325,z+.5625,stone);
 d(x-.0375,.325,z-.0375,b+.0375,.4,z+.6,13);
 d(x+.0375,.4,z+.0375,b-.0375,.425,z+.525,2);
 const bloom=[38,39,63,38][index],n=Math.floor(length/.3);
 for(let j=0;j<n;j++){
  const u=x+length*(j+.5)/n,v=z+(j%2?.225:.3375),y=.6375+.075*((j*5+index)%3);
  d(u-.15,.425,v-.175,u+.15,y,v+.175,j%3?14:58);
  d(u-.075,y,v-.075,u+.05,y+.0875,v+.0625,bloom)[8]=.06;
  if(j%3===0)d(u+.05,y,v+.0625,u+.0875,y+.05,v+.125,39)[8]=.046;
 }
 d.send(s,'prop',null,0,-1,{tag:'Flower trough'});
}
function orchard(h){
 const {s,f,index,flip}=h,r=sequence(547+23*index);
 const inset=index===1?.975:1.275,w=index===1?.475:.875;
 const d=pen(f.x+(flip?-1:1)*(W*.5-inset),grade,63.0625);
 d(-w,0,-.7875,w,.0375,.7875,3);
 for(const x of [-w-.05,w])d(x,0,-.8375,x+.05,.0875,.8375,13);
 for(const z of [-.8375,.7875])d(-w,0,z,w,.0875,z+.05,13);
 d.send(s,'prop',null,0,-1,{tag:'Edged garden bed'});
 const y=2.3+r()*.25,phase=r()*6.28;
 const upright=2048+256+136; // vertical bark with no lateral offset
 d(-.125,.0375,-.125,.125,.3,.125,15)[10]=upright;
 d(-.0875,.3,-.0875,.0875,y,.0875,15)[10]=upright;
 d(-.05,y,-.05,.05,y+1.575,.05,15)[10]=upright;
 // Short pruned leaders. Encode the transverse offsets in the bark
 // profile used by the street trees, leaving each branch cuttable.
 for(let j=0;j<6;j++){
  const a=phase+j*2.4,dx=cosine(a),dz=sine(a),low=y+j*.175;
  for(let k=0;k<7;k++){
   const u=k*.0875,v=u+.0875,w=.05-.003*k;
   const b=d(Math.min(u*dx,v*dx)-w,low+k*.15,Math.min(u*dz,v*dz)-w,
    Math.max(u*dx,v*dx)+w,low+(k+1)*.15,Math.max(u*dz,v*dz)+w,15);
   b[10]=upright+Math.round(dz*7)+16*Math.round(dx*7);
  }
 }
 const wood=stock(d.take());
 // Each tuft seeds a fan of leaves. Thin them at the edges of the crown
 // and leave the wood whole rather than subdividing it at every leaf.
 for(let j=0;j<5;j++)for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++){
  const x=i*.375,z=k*.3375,v=(j-2)*.3875;
  if(x*x+z*z+v*v*.75>.88-.32*r())continue;
  const t=y+1.3875+v;
  d(x-.1625,t-.15,z-.15,x+.1625,t+.15,z+.15,r()+.12*j>1.02?58:j<2?42:14);
 }
 const leaves=d.take().filter(a=>!wood.some(b=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2]));
 s.add('tree',wood.concat(leaves),null,0,{tag:'Garden crabapple'});
}

export function southBrownstones(s){
 ground(s);
 for(let i=0;i<houses.length;i++){
  const x=west+i*W,flip=i<2,f=s.frame('South Brownstone '+(12+2*i));
  f.x=x+W*.5;f.z=front-D*.5;f.fitted=true;
  const end=i===1||i===2?W-joint:W;
  const h={...houses[i],s,f,index:i,flip,end,at:y=>plan(x,y,flip),
   levels:[parlor,4.8,8.175,houses[i].roof]};
  plinth(h);
  for(let l=0;l<3;l++){
   structure(h,l);stairs(h,l);hall(h,l);
   for(const rear of [false,true])elevation(h,l,rear);
   if(l){bedroom(h,l,false);bedroom(h,l,true);}
   else{doorway(h,false);doorway(h,true);}
  }
  living(h);kitchen(h);cornice(h);stoop(h);gardenSteps(h);
  planter(h,3.45,-1.0125,3.25);
  if(i===1)planter(h,4.9375,D+.0875,.9375);
  else planter(h,5.125,D+.3375,1.5);
  orchard(h);
  // Open the two middle gardens directly onto the aisles between the
  // market stalls. The stone steps turn before reaching either gate.
  const gate=i===1?-17.5:i===2?-6.5:null;
  if(gate===null)fence(s,x+.1625,62.125,W-.325,0);
  else{
   fence(s,x+.1625,62.125,gate-.8125-(x+.1625),0);
   fence(s,gate+.8125,62.125,x+W-.1625-(gate+.8125),0);
  }
 }
 for(let j=0;j<=houses.length;j++)fence(s,west+j*W,62.125,1.875,3);
}
