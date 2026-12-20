// A double-faced theatre sign over the Wynwood gallery walk. The steel
// cabinet and sunset stand on two feet outside the driving lanes. Each
// letter and each loop of neon has the stock of the actual stroke.
import {pen,stock,gauges} from '../solid/kit.js';
import {raised} from '../solid/signmaker.js';
import {mountTitle} from '../solid/clockwork.js';
import {rail} from './craft.js';

const x=-331,z=-99.75,side=[-1,1],post=6.125;
const gold=55,teal=35,neon=52,ice=53,opal=18,stone=28,bronze=54;
function footing(s,frame,e){
 const d=pen(x+e*post,0,z);
 d(-.58,.15,-.604,.58,.392,.604,stone);
 d(-.496,.392,-.534,.496,.507,.534,gold);
 d(-.44,.507,-.484,.44,1.06,.484,teal);
 d(-.405,1.06,-.439,.405,1.136,.439,gold);
 d(-.357,1.136,-.363,.357,5.25,.363,stone);
 for(const k of side){
  d(-.247,1.136,k<0?-.443:.363,.247,5.25,k<0?-.363:.443,teal);
  for(let i=-1;i<=1;i++)d(i*.132-.03,1.21,k<0?-.49:.443,i*.132+.03,5.171,k<0?-.443:.49,i?gold:ice);
 }
 for(let j=0;j<3;j++){
  const r=.457+.073*j;
  d(-r,5.25+.15*j,-r,r,5.4+.15*j,r,j===1?gold:stone);
 }
 d.send(s,'post',frame,0,0,{strength:8.5e6,tag:'Wynwood pedestal'});
}
function lettering(s,frame,face){
 const d=pen(x,0,z,face);
 const words=raised(d,'WYNWOOD',0,6.205,.292,1.252,.191);
 for(const w of words)for(const a of w.stock){a[6]=opal;a[8]=.075;}
 const n=d.send(s,'fixture',frame,1,0,{tag:'Wynwood lettering'});
 mountTitle(s,n,face,words,[]);
}
function marquee(s,frame){
 const d=pen(x,0,z);
 // Depth changes at each reveal. Neither side shares a face with a
 // fitting. The cabinet continues between the feet as one girder.
 d(-6.87,5.7,-.626,6.87,5.81,.626,gold);
 d(-6.771,5.81,-.477,6.771,5.936,.477,teal);
 d(-6.63,5.936,-.38,6.63,6.042,.38,ice);
 d(-6.55,6.042,-.292,6.55,7.608,.292,teal);
 d(-6.673,7.608,-.384,6.673,7.718,.384,gold);
 d(-6.52,7.718,-.333,6.52,7.815,.333,neon);
 d(-6.375,7.815,-.301,6.375,7.929,.301,teal);
 for(const e of side){
  // Art Deco wings and the little convex lamp bezels at the ends.
  for(let j=0;j<3;j++){
   const r=6.01-j*.139;
   const n=1.15-j*.217;
   const ox=e*r;
   d(ox-.049,7.929,-.194,ox+.049,7.929+n,.194,gold);
  }
  for(const face of side){
   for(let j=0;j<3;j++){
    const l=4.98+j*.193,r=6.295;
    d(e<0?-r:l,6.498+j*.281,face<0?-.366:.292,e<0?-l:r,6.576+j*.281,face<0?-.292:.366,j===1?ice:gold);
   }
  }
  for(let k=1;k<13;k++){
   const u=.431*k*e;
   d(u-.064,5.631,-.077,u+.064,5.7,.077,opal);
  }
 }
 const slab=s.add('slab',stock(gauges(d.take(),'trim')),frame,1,{bay:0,tag:'Wynwood marquee'});
 slab.girder=1.17;
 lettering(s,frame,0);lettering(s,frame,2);
}
// Rasterize the physical tube along its dominant axis. A fitted jacket
// follows the curved centreline until a cut actually reaches that loop.
function bent(s,frame,path,r,mat,depth,tag){
 const d=pen(x,0,z);
 for(let i=1;i<path.length;i++){
  const [a,b]=path[i-1],[u,v]=path[i],dx=u-a,dy=v-b;
  const count=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy))/.09);
  for(let j=0;j<count;j++){
   const m=a+dx*(j+.5)/count,n=b+dy*(j+.5)/count;
   const w=Math.abs(dx)>Math.abs(dy)?Math.abs(dx)*.5/count:r;
   const h=Math.abs(dx)>Math.abs(dy)?r:Math.abs(dy)*.5/count;
   const row=d(m-w,n-h,depth-r,m+w,n+h,depth+r,mat);
   if(row)row[8]=.091;
  }
 }
 const bars=stock(d.take());
 const n=s.add('trim',bars,frame,1,{bay:0,tag});
 const tube=rail(path.map(([a,b])=>[a,b,depth]),r,mat,8,1);
 mountTitle(s,n,0,[],[{stock:n.peek(),x,y:0,z,marine:tube}]);
}
function flamingo(s,frame){
 const d=pen(x,0,z);
 // Sunset of open brass louvers held by two stanchions. The lower
 // returns are deeper so the disc also has a silhouette from the side.
 for(const e of side){
  const u=.64*e;
  d(u-.04,7.929,-.164,u+.04,11.603,-.089,bronze);
 }
 for(let i=0;i<17;i++){
  const y=7.99+i*.226,w=Math.sqrt(2.06**2-(y-9.79)**2);
  d(-w,y,-.089,w,y+.097+i*.005,.018,i<5?neon:i<10?gold:18);
 }
 for(const e of side)for(let i=0;i<3;i++){
  const a=1.88+i*.167,b=5.04-i*.826;
  d(e===1?a:-b,8.024+.19*i,-.024,e===1?b:-a,8.098+.19*i,.069,i===1?18:gold);
 }
 // Individual mounting clips put the neon in front of the louvers.
 for(const [u,y,end] of [[-.77,9.85,.29],[.93,9.85,.29],[.05,11.446,.29],[.722,11.66,.29],
    [.04,9.36,.29],[-.501,9.85,.513],[-.88,8.70,.641]]){
  d(u-.037,y-.034,.018,u+.037,y+.034,end,bronze);
 }
 for(const e of side){
  const t=2.676*e;
  d(t-.056,7.929,-.13,t+.056,8.47,-.024,bronze);
 }
 const r=d.take();
 for(const a of r)a[8]=.068;
 s.add('trim',r,frame,1,{bay:0,tag:'Wynwood sunset'});
 // Connected coral tube, with a return at the tip of the bill.
 bent(s,frame,[[-1.62,10.05],[-1.21,10.08],[-.87,10.23],[-.42,10.34],[-.08,10.32],[.19,10.2],
  [.42,10.02],[.59,10.01],[.69,10.13],[.63,10.33],[.31,10.64],[.07,10.89],[-.06,11.19],
  [-.06,11.51],[.08,11.81],[.35,11.98],[.67,11.99],[.931,11.82],[1.08,11.64],[1.417,11.585],
  [1.593,11.43],[1.69,11.11],[1.448,11.26],[1.095,11.252],[.826,11.184],[.625,11.26],
  [.47,11.43],[.34,11.392],[.34,11.235],[.52,11.012],[.91,10.674],[1.112,10.316],
  [1.116,9.988],[.974,9.688],[.699,9.425],[.145,9.26],[-.379,9.291],[-.978,9.496],
  [-1.368,9.733],[-1.62,10.05]],.083,neon,.38,'Flamingo');
 bent(s,frame,[[-1.04,9.9],[-.71,10.012],[-.366,10.064],[-.082,10.011],[.159,9.846],
  [.235,9.681],[-.132,9.596],[-.554,9.669],[-.914,9.824]],.061,opal,.578,'Flamingo wing');
 bent(s,frame,[[.07,9.265],[-.078,8.695],[-.187,7.9875],[.193,7.9875]],.06,neon,.171,'Flamingo foot');
 bent(s,frame,[[.421,9.26],[.429,8.922],[-.946,8.615],[-.496,8.221]],.061,neon,.711,'Flamingo knee');
 bent(s,frame,[[.734,11.673],[.808,11.673]],.058,opal,.591,'Flamingo eye');
}
export function galleryWalk(s){
 const frame=s.frame('Wynwood Arts');
 for(const e of side)footing(s,frame,e);
 marquee(s,frame);flamingo(s,frame);
}
