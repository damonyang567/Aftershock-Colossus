// All the curb furniture lives on the cutting grid. A burst of gunfire
// can take out one lamp, pull a bench loose or shear a water main.
import {pen,stock,gauges,cylinder} from '../solid/kit.js';
import {cell,merge} from '../solid/runs.js';
import {mountTitle} from '../solid/clockwork.js';
import {valve} from '../solid/reservoir.js';
import {hydrant} from '../solid/streetworks.js';
import {type} from './craft.js';
import {floweringSprig} from './botanical.js';
import {streets as crossings} from './plan.js';

const curb=(x,z,facing=0)=>pen(x,.15,z,facing);
function cast(s,d,tag,kind='prop',extra){
 const raw=gauges(d.take(),kind);
 if(extra)raw.push(...gauges(extra,kind));
 // A filled envelope for dents and cuts but the weight of the casting.
 for(const a of raw){
  const m=a[6];
  if(m===18||m===50||m===52||m===53)a[8]=.047;
  else if(m===35||m===55||m===29||m===56||m===33||m===31||m===32)a[8]=.104;
  else if(m===34||m===62)a[8]=.18;
 }
 return s.add(kind,merge(stock(raw)),null,0,{tag});
}
// Revolve a measured profile about the post. Positions, metal and
// normals share adjacent rings. End plates have flat normals of their
// own so the shade stays closed when a shot takes off the cap.
function spun(n,levels){
 const points=[],faces=[];
 let first,last;
 for(const [y,r,tilt,m] of levels){
  const row=[],out=Math.sqrt(1-tilt*tilt);
  for(let i=0;i<n;i++){
   const t=(i+.5)*Math.PI*2/n,a=Math.cos(t),b=-Math.sin(t);
   row.push(points.length);
   points.push([r*a,y,r*b,Math.round(127*out*a),Math.round(127*tilt),Math.round(127*out*b)]);
  }
  if(last)for(let i=0;i<n;i++){
   const j=(i+1)%n;
   faces.push([last[i],last[j],row[j],row[i],m]);
  }
  else first=row;
  last=row;
 }
 for(const [row,sign,m] of [[first,-1,levels[0][3]],[last,1,levels[levels.length-1][3]]]){
  const edge=row.map(i=>{
   const [x,y,z]=points[i];
   return points.push([x,y,z,0,127*sign,0])-1;
  });
  if(sign<0)edge.reverse();
  for(let i=1;i<n-2;i+=2)faces.push([edge[0],edge[i],edge[i+1],edge[i+2],m]);
 }
 return {points,faces};
}
// The same spun profiles fit every span of Ocean Drive. Each piece
// reverts to its exact surviving cells independently after damage.
// Each complete lantern fits a single 256-entry surface page.
const stem=spun(8,[[.0625,.086,.13,36],[.55,.04,.086,36],
 [3.275,.027,.01,54],[3.475,.044,-.12,55]]);
const refractor=spun(10,[[3.475,.042,-.84,55],[3.525,.113,-.68,55],
 [3.5625,.141,-.42,34],[3.7375,.203,-.24,18]]);
const shade=spun(10,[[3.7375,.282,-.39,55],[3.7625,.283,.43,55],[3.80625,.052,.978,36]]);
function promenade(s,x,z,dir){
 const d=curb(x,z,dir);
 const post=(a,b,r,m)=>d(-r,a,-r,r,b,r,m);
 post(0,.0625,.125,29);post(.0625,.525,.075,36);post(.525,.575,.0625,55);
 post(.575,3.275,.0375,54);post(3.275,3.3125,.05,55);post(3.3125,3.475,.0375,36);
 const ring=(y,t,r,m)=>{
  const a=r*.625;
  const low=d(-a,y,-r,a,t,-a,m),mid=d(-r,y,-a,r,t,a,m),high=d(-a,y,a,a,t,r,m);
  if(m===18)low[10]=mid[10]=high[10]=3;
 };
 ring(3.475,3.525,.0875,55);
 ring(3.525,3.5625,.125,34);
 ring(3.5625,3.7375,.175,18);
 ring(3.7375,3.7625,.275,55);
 ring(3.7625,3.8125,.19375,36);
 if(z> -52&&z<85&&x>49&&z!==-15.5){
  const cloth=z>0?60:46;
  d(-.025,2.9625,-.675,.025,3,-.0375,55);
  d(-.0125,2.1875,-.6125,.0125,2.9625,-.125,cloth);
  d(-.0125,2.15,-.6125,.0125,2.1875,-.125,39);
  d(-.0125,2.075,-.6125,.0125,2.15,-.125,cloth);
  d(-.0125,2.05,-.6125,.0125,2.075,-.125,39);
 }
 const part=cast(s,d,'Promenade lantern'),rows=part.peek();
 const fitting=(low,high,marine)=>({
  x:cell(x)/80,y:.15,z:cell(z)/80,marine,
  stock:rows.filter(a=>a[1]>=cell(low+.15)&&a[4]<=cell(high+.15)&&
   a[0]>=cell(x-.3)&&a[3]<=cell(x+.3))
 });
 // The side banner is loose stock. It can tear away without touching
 // the spun aluminium underneath it.
 mountTitle(s,part,0,[],[fitting(.0625,3.475,stem),fitting(3.475,3.7375,refractor),
  fitting(3.7375,3.8125,shade)]);
}
export function streetlamp(s,x,z,dir){
 const d=curb(x,z,dir);
 const post=(a,b,r,m)=>d(-r,a,-r,r,b,r,m);
 post(0,.075,.1625,29);post(.075,.525,.0875,36);post(.525,.575,.1,54);
 // A swaged shaft and socket joint carry a slim sealed roadway lamp.
 post(.575,3.075,.0625,36);post(3.075,5.8125,.05,36);
 post(5.8125,5.9,.0625,54);
 d(-.0625,5.6875,.05,.0625,5.8125,.275,54);
 d(-.05,5.725,.275,.05,5.825,1.825,36);
 d(-.1,5.725,1.825,.1,5.85,2,36);
 d(-.18125,5.725,2,.18125,5.85,2.5375,54);
 d(-.14375,5.75,2.5375,.14375,5.8375,2.65,54);
 d(-.1375,5.6875,2.05,.1375,5.725,2.55,50);
 cast(s,d,'Street lamp');
}
// Each optic has its own glass, rubber seal and spun aluminium hood.
// The circuit number travels on the lens, just like the five original
// courses that take over if the module breaks. Use the same part for
// every junction on the coast.
const beacons=new Map();
function beacon(m,circuit){
 const key=m*8+circuit;
 if(beacons.has(key))return beacons.get(key);
 const {points,faces}=spun(14,[[.151,.153,0,56],[.166,.154,.05,29],
  [.18,.145,.6,29],[.181,.131,.91,56],[.194,.079,.986,m]]);
 for(const p of points){
  const [x,y,z,i,j,k]=p;
  p[0]=x;p[1]=-z;p[2]=y;p[3]=i;p[4]=-k;p[5]=j;
 }
 for(const q of faces)if(q[4]===m)q[5]=circuit<<8;
 // The thin rolled visor is open below the lamp. Run both skins
 // round to the same leading edge to keep the silhouette continuous.
 function rim(r,sign,front){
  const row=[];
  for(let i=0;i<=8;i++){
   const a=.35+(Math.PI-.70)*i/8,u=Math.cos(a),v=Math.sin(a);
   row.push(points.push([r*u,r*v,front?.223+.143*v:.152,
    Math.round(127*u*sign),Math.round(127*v*sign),0])-1);
  }
  return row;
 }
 const outside=rim(.17,1,false),lip=rim(.17,1,true),inner=rim(.158,-1,true),under=rim(.158,-1,false);
 const join=(a,b)=>{for(let i=0;i<8;i++)faces.push([a[i],a[i+1],b[i+1],b[i],29]);};
 join(outside,lip);join(inner,under);
 const edge=row=>row.map(k=>points.push([...points[k].slice(0,3),0,0,127])-1);
 join(edge(lip),edge(inner));
 const shape={points,faces};
 beacons.set(key,shape);
 return shape;
}
export function junction(s,x,z,face,reach,go,name){
 // The mast is always on the far curb. In local coordinates positive
 // X points across the road and positive Z points into oncoming traffic.
 // The longer mast over the wide boulevards has extra headroom.
 // The base, call button and walk signal keep their sidewalk heights.
 const lift=reach>9?.7875:0,d=pen(x,.15+lift,z,face);
 const foot=(l,b,k,r,t,f,m)=>d(l,b-lift,k,r,t-lift,f,m);
 foot(-.225,0,-.225,.225,.0875,.225,29);
 foot(-.1375,.0875,-.1375,.1375,.59,.1375,36);
 foot(-.15,.59,-.15,.15,.65,.15,54);
 d(-.09375,.65-lift,-.09375,.09375,5.875,.09375,36);
 d(-.1125,5.875,-.1125,.1125,5.95,.1125,54);
 d(.09375,5.56,-.0625,reach+.475,5.6975,.0625,36);
 d(.09375,5.4125,-.0875,.275,5.56,.0875,54);
 d(.275,5.5125,-.0625,.6,5.56,.0625,36);
 // The weather clock drives two opposing circuits, with a common
 // all-red clearance interval. A severed head loses power.
 const circuit=go?5:6,spots=[];
 for(const u of reach<5?[reach]:[reach-2.71,reach]){
  // Recess the face in a narrow safety-yellow lip. The reverse side
  // is a dark weatherproof casing with two stainless suspension straps.
  d(u-.6125,4.9375,-.1125,u+.6125,5.375,.1,29);
  for(const e of [-1,1]){
   const v=u+e*.3625;
   d(v-.025,5.025,-.1375,v+.025,5.375,-.1125,36);
   d(v-.025,5.375,-.1375,v+.025,5.56,.025,36);
  }
  d(u-.625,4.925,.1,u+.625,5.3875,.125,31);
  d(u-.6,4.95,.125,u+.6,5.3625,.15,56);
  for(let i=-1;i<=1;i++){
   const a=u+i*.389;
   const m=i<0?52:i>0?53:18;
   spots.push({a,m});
   // A 300 mm lens, with circular shoulders even at the close
   // Collins crossing. Each strip belongs to the same timed circuit.
   const lens=(w,y,t)=>{d(a-w,y,.15,a+w,t,.1875,m)[10]=circuit;};
   lens(.075,5,5.05);lens(.125,5.05,5.1);lens(.15,5.1,5.2);
   lens(.125,5.2,5.25);lens(.075,5.25,5.3);
   d(a-.1625,5.3,.15,a+.1625,5.3375,.3625,29);
   d(a-.1625,5.225,.15,a-.1375,5.3,.275,29);
   d(a+.1375,5.225,.15,a+.1625,5.3,.275,29);
  }
 }
 // Far-side crossing request and a shielded pedestrian signal.
 foot(-.089,1.056,.094,.089,1.29,.164,31);
 foot(-.05,1.122,.164,.05,1.221,.193,54);
 foot(-.212,2.218,.094,.212,2.634,.285,29);
 foot(-.228,2.634,.094,.228,2.684,.514,29);
 foot(-.15,2.352,.285,-.037,2.539,.313,52)[10]=circuit;
 foot(.049,2.479,.285,.126,2.557,.313,50)[10]=circuit;
 foot(.032,2.319,.285,.143,2.448,.313,50)[10]=circuit;
 if(name){
  const u=1.89,w=1.3;
  for(const i of [-1,1]){
   const a=u+.845*i;
   d(a-.043,5.382,-.039,a+.043,5.56,.039,54);
  }
  d(u-w,4.821,-.051,u+w,5.382,.05,34);
  d(u-w+.033,4.854,.05,u+w-.033,5.349,.076,35);
  type(d,name,u,4.972,.076,.261,41,.082);
 }
 const part=cast(s,d,name||'Signal'),rows=part.peek();
 const c=[1,0,-1,0][face],h=[0,1,0,-1][face];
 const fittings=spots.map(({a,m})=>{
  const stock=rows.filter(q=>{
   if(q[1]<cell(5.15+lift)||q[4]>cell(5.49+lift)||q[6]!==m&&q[6]!==29)return false;
   const U=(q[0]+q[3])/160-x,V=(q[2]+q[5])/160-z;
   return Math.abs(c*U-h*V-a)<.18&&h*U+c*V>.149;
  });
  return {stock,x:x+c*a,y:5.3+lift,z:z-h*a,marine:beacon(m,circuit)};
 });
 mountTitle(s,part,face,[],fittings);
}
export function meter(s,x,z,side){
 const d=curb(x,z,side);
 d(-.106,0,-.106,.106,.056,.106,29);
 d(-.036,.056,-.036,.036,1.01,.036,36);
 d(-.102,1.01,-.081,.102,1.175,.081,35);
 d(-.141,1.175,-.088,.141,1.38,.088,36);
 d(-.102,1.38,-.085,.102,1.417,.085,36);
 d(-.114,1.219,.088,.114,1.345,.101,56);
 d(-.084,1.271,.101,-.04,1.305,.114,53);
 d(-.027,1.089,.081,.027,1.113,.097,29);
 cast(s,d,'Parking meter');
}
// Cast iron bonnet, barrel and hose ports. All radii use the same
// seats as the destructible pipe. The spindle, plug and hose nuts
// are separate, so the water valve can be hit through a damaged cap.
const bonnet=spun(10,[[0,.173,0,29],[.063,.175,.06,29],[.079,.19,-.7,32],
 [.108,.19,.17,32],[.131,.131,.77,32],[.575,.127,0,32],[.59,.169,-.59,32],
 [.641,.167,.16,32],[.657,.144,.54,32],[.705,.13,.47,32],
 [.748,.093,.803,32],[.769,.043,.972,32]]);
function hose(hand){
 const front=!hand,shape=spun(front?8:6,front?
  [[.079,.096,0,32],[.185,.101,-.12,32],[.2,.114,-.66,29],[.231,.114,.35,29],[.257,.076,.91,32]]:
  [[.08,.068,0,32],[.219,.074,-.15,32],[.232,.088,-.6,29],[.273,.079,.58,29]]);
 shape.points=shape.points.map(([x,y,z,u,v,w])=>front?[x,.415-z,y,u,-w,v]:[hand*y,.416-hand*x,z,hand*v,-hand*u,w]);
 return shape;
}
const outlets=[hose(-1),hose(1),hose(0)];
export function standpipe(s,x,z,dir){
 const d=curb(x,z,dir);
 for(const [y,h,r,m] of [[0,.073,.178,29],[.073,.041,.19,32],[.114,.471,.124,32],
  [.585,.064,.161,32],[.649,.069,.133,32],[.718,.051,.094,32]])
  cylinder(d,0,y,0,r,h,m,6);
 d(-.037,.769,-.037,.037,.825,.037,55);
 for(const e of [-1,1]){
  // Butt the hose socket against the cap. Sinking the socket into
  // the cap splits each face into five strips when the metal is cut.
  const a=e*.1625,b=e*.25;
  d(a-.0625,.35,-.069,a+.0625,.488,.069,32);
  d(b-.025,.335,-.084,b+.025,.503,.084,29);
 }
 d(-.102,.325,.125,.102,.503,.194,32);
 d(-.115,.314,.194,.115,.516,.235,29);
 d(-.083,.34,.235,.083,.49,.257,32);
 d(-.027,.388,.257,.027,.442,.291,55);
 const part=cast(s,d,'Fire hydrant');
 const seats=[[],[],[],[]],sign=dir===1?1:-1;
 for(const a of part.peek()){
  if(a[6]===55)continue;
  const u=sign*(2*cell(z)-a[2]-a[5]),v=sign*(a[0]+a[3]-2*cell(x));
  const port=a[1]>=cell(.45)&&a[4]<=cell(.68);
  seats[port?v>=20?3:u<0?1:2:0].push(a);
 }
 mountTitle(s,part,dir,[],[bonnet,...outlets].map((marine,i)=>({
  stock:seats[i],x:cell(x)/80,y:.15,z:cell(z)/80,marine
 })));
 valve(part,x,.57,z);
}
export function seat(s,x,z,dir){
 const d=curb(x,z,dir);
 for(const sign of [-1,1]){
  const a=sign*.7375;
  for(const j of [-1,1])d(a-.03125,0,j*.1875-.03125,a+.03125,.3875,j*.1875+.03125,29);
  d(a-.04375,.3875,-.275,a+.04375,.425,.2375,29);
  d(a-.025,.425,-.2625,a+.025,.9,-.2125,29);
  d(a-.01875,.4625,.1625,a+.01875,.6,.2,29);
  d(a-.0375,.6,-.175,a+.0375,.6375,.2125,55);
 }
 // Five individual teak staves, a narrow gap between the seat and
 // back, then a shallow crown. The rail carries all three boards.
 for(let j=0;j<5;j++){
  const v=-.2+j*.0875;
  d(-.95,.425,v,.95,.4625,v+.075,8);
 }
 for(let j=0;j<3;j++)d(-.95,.525+.125*j,-.2125,.95,.6375+.125*j,-.175,j===2?9:8);
 d(-.95,.9,-.2625,.95,.9375,-.1625,8);
 cast(s,d,'Teak bench');
}
export function bin(s,x,z,dir){
 const d=curb(x,z,dir);
 d(-.2125,0,-.2125,.2125,.075,.2125,29);
 d(-.2375,.075,-.2375,.2375,.725,.2375,29);
 // Slatted hardwood on both approaches, under a rain hood.
 for(const e of [-1,1]){
  const v=e*.25;
  for(let i=-2;i<=2;i++){
   const a=i*.0875;
   d(a-.0375,.1,v-.0125,a+.0375,.7125,v+.0125,8);
  }
  const u=e*.2125;
  d(u-.01875,.7625,-.1125,u+.01875,.95,.1125,29);
 }
 d(-.25,.725,-.25,.25,.7625,.25,54);
 d(-.2625,.95,-.2625,.2625,.9875,.2625,36);
 cast(s,d,'Litter bin');
}
// Chalky tapered pots sit beside the bistro tables. On the seaward
// side the same twelve plants spread into longer, lower curb beds.
// Raw limestone shows through the ivory slip most strongly around
// the foot, with a thinner ring of wear where the shoulder flares.
const urn=spun(10,[[0,.227,-.05,28],[.11,.253,-.24,28],
 [.51,.346,-.07,28],[.5625,.31,.84,2]]);
for(let k=0;k<20;k++)urn.points[k][6]=(28^51)|(k<10?64:192);

// Three paper bracts curl up around a small ivory throat. The two
// faces of each share a rim, so the windward and lee sides stay thin.
// Each flowering tip keeps its own physical stem and break point.
function blossom(phase){
 const points=[[0,0,0,0,127,0,65]],faces=[];
 for(let j=0;j<3;j++){
  const t=phase+j*2.0944,c=Math.cos(t),s=Math.sin(t),k=points.length;
  const rise=.65+.16*Math.sin(t*3.5);
  const point=(a,b,w)=>{
   points.push([a*c-b*s,a*rise,a*s+b*c,Math.round(-67*c),108,Math.round(-67*s),w]);
  };
  point(.059,.056,0);point(.123,0,193);point(.061,-.053,193);
  faces.push([0,k,k+1,k+2,38],[0,k+2,k+1,k,38]);
 }
 for(const [u,v] of [[-.008,.008],[.012,.012],[.008,-.008],[-.012,-.012]])points.push([u,.021+v*.4,v,0,118,-47]);
 faces.push([10,11,12,13,39],[10,13,12,11,39]);
 // Carry each flower down into the spreading crown of leaves.
 for(const u of [-.007,.007])points.push([u,-.245,-u,90,0,90]);
 faces.push([14,15,12,10,8],[14,10,12,15,8]);
 floweringSprig({points,faces},phase);
 return {points,faces};
}
const blooms=Array.from({length:7},(_,j)=>blossom(j*2.4));
function bougainvillea(s,x,z,i){
 const d=curb(x,z),pot=x<38,bed=x<51&&!pot,stone=i%3===0?51:28;
 const base=pot?.5625:bed?.35:.525,tips=[];
 if(pot){
  d(-.2375,0,-.2375,.2375,.075,.2375,20);
  d(-.2875,.075,-.2875,.2875,.375,.2875,28);
  d(-.325,.375,-.325,.325,.55,.325,28);
  d(-.3,.55,-.3,.3,.5625,.3,2);
 }else{
  const e=bed?.675:0;
  d(-.275,0,-.275-e,.275,.0625,.275+e,20);
  d(-.325,.0625,-.325-e,.325,base-.0875,.325+e,stone);
  d(-.3375,base-.0875,-.3375-e,.3375,base-.025,.3375+e,stone);
  d(-.3125,base-.025,-.3125-e,.3125,base,.3125+e,2);
 }
 // Each shoot gets a separate patch of soil. Grow outwards from the
 // centre so the leaves drape over the rim without splitting stems.
 for(let j=0;j<(bed?12:16);j++){
  const a=bed?j%2-.5:j%4-1.5,b=bed?(j>>1)-2.5:(j>>2)-1.5,r=a*a+b*b;
  if(!bed&&r>4)continue;
  const w=bed?.30:pot?.15625:.175,v=b*w,u=a*w,phase=i*4.36+j*2.4;
  const h=(bed?.95-.018*r:pot?1.519-.142*r+.064*Math.cos(i+a*2-b):1.085-r*.096)+.103*Math.sin(phase);
  const f=d(u-w*.5,base,v-w*.5,u+w*.5,h,v+w*.5,r<1?42:(i+j)%3?14:58);
  const angle=Math.atan2(b,bed?a*4:a);
  const leaf=Math.round(angle*5.093)&30;
  f[10]=2048+leaf+32*(r<1?6:3)+256*((j+i)%3);
  f[8]=.22;
  if(Math.cos(phase)<(pot ? -.48 : bed ? -.09 : -.3))continue;
  const m=!pot&&(i+j)%6===0?39:38;
  if(pot)tips.push({x:cell(x+u)/80,y:cell(.15+h)/80,z:cell(z+v)/80,marine:blooms[(i+j)%7]});
  d(u-.046,h,v-.025,u+.046,h+.0375,v+.025,m);
  d(u-.023,h+.0375,v-.031,u+.026,h+.0625,v+.031,m);
 }
 const n=cast(s,d,'Bougainvillea');
 if(pot){
  const rows=n.peek(),stock=rows.filter(a=>a[4]<=cell(base+.15));
  for(const t of tips)t.stock=rows.filter(a=>a[6]===38&&a[0]<=t.x*80&&a[3]>t.x*80&&a[2]<=t.z*80&&a[5]>t.z*80);
  mountTitle(s,n,0,[],[{stock,x:cell(x)/80,y:.15,z:cell(z)/80,marine:urn},...tips]);
 }
}
// Rattan-framed terrace seats face the quieter gardens on Collins.
// Sending each chair and its table separately matters for the glove.
function cafe(s,x,z,dir,i){
 const d=curb(x,z,dir),setting=(i+(z>0?1:0))%3;
 // A marble bistro top with a narrow cast pedestal and a cross foot.
 d(-.2425,0,-.0375,.2425,.0375,.0375,29);
 for(const e of [-1,1])d(-.0375,0,e*.1375-.1,.0375,.0375,e*.1375+.1,29);
 d(-.075,.0375,-.075,.075,.1125,.075,55);
 d(-.03125,.1125,-.03125,.03125,.6625,.03125,29);
 d(-.1375,.6625,-.1375,.1375,.7,.1375,55);
 cylinder(d,0,.7,0,.4,.0375,setting===1?45:34,10);
 for(const e of [-1,1]){
  const u=e*(.2+.0125*setting),v=-.0625+.025*e;
  d(u-.08125,.7375,v-.08125,u+.08125,.75,v+.08125,34);
  d(u-.04375,.75,v-.04375,u+.04375,.825,v+.04375,34);
  d(u-.03125,.825,v-.03125,u+.03125,.8375,v+.03125,40);
  d(u+e*.0625-.01875,.775,v-.0125,u+e*.0625+.01875,.8,v+.0125,34);
 }
 if(setting===1){
  // A standing menu and its bronze holder.
  d(-.1,.7375,.175,.1,.7625,.2625,55);
  d(-.0875,.7625,.2,.0875,.9875,.225,57);
  d(-.0625,.925,.225,.0625,.95,.2375,40);
  d(-.05,.8875,.225,.05,.9,.2375,40);
 }else{
  d(-.04375,.7375,.14375,.04375,.8625,.23125,47);
  d(-.025,.8625,.1625,.025,.9125,.2125,47);
  d(-.0125,.9125,.175,.0125,1.025,.2,42);
  d(-.0375,1.025,.15,.0375,1.0875,.225,setting===0?38:39);
 }
 cast(s,d,'Cafe table','furniture');
 for(const e of [-1,1]){
  const c=e*(.6375+.025*((i+e+3)%3)),v=.1*Math.sin(2.41*i+e+z);
  const back=c+e*.1875,wood=setting===1?8:40;
  // Slim bentwood, cream cane seat and an open spindle back. The chair
  // feet are pulled out by different amounts without leaving the bay.
  for(const j of [-1,1]){
   const u=c+j*.1875;
   for(const b of [v-.1875,v+.1875]){
    d(u-.01875,0,b-.01875,u+.01875,.4125,b+.01875,wood);
    if(j===e)d(u-.01875,.45,b-.01875,u+.01875,.875,b+.01875,wood);
   }
   d(u-.0125,.1875,v-.16875,u+.0125,.2125,v+.16875,wood);
  }
  d(c-.2125,.4125,v-.2125,c+.2125,.45,v+.2125,wood);
  d(c-.19375,.45,v-.1625,c+.19375,.475,v+.1625,39);
  d(back-.01875,.6,v-.16875,back+.01875,.6375,v+.16875,wood);
  for(let k=-2;k<=2;k++){
   const b=v+k*.0625;
   d(back-.0125,.6375,b-.0125,back+.0125,.875,b+.0125,9);
  }
  d(back-.025,.875,v-.20625,back+.025,.925,v+.20625,wood);
  d(back-.025,.925,v-.1375,back+.025,.95,v+.1375,wood);
  cast(s,d,'Cafe chair','furniture');
 }
}
// A little glass-sided trolley stop with a lit route map. The riders
// have a separate bench, and there is an open path along the curb.
export function shelter(s,x,z,dir,colour){
 const d=curb(x,z,dir);
 for(const e of [-1,1]){
  const a=e*2.44;
  d(a-.062,0,-.452,a+.062,2.47,-.352,36);
  d(a-.037,.29,-.352,a+.037,2.318,.61,10);
  d(a-.05,2.318,-.352,a+.05,2.47,.716,36);
  d(a-.05,.21,-.352,a+.05,.29,.671,55);
  d(a-.0375,.29,.61,a+.0375,2.318,.671,36);
  d(a-.05,1.16,-.352,a+.05,1.212,.61,colour);
 }
 d(-2.378,.31,-.437,2.378,2.283,-.39,10);
 d(-2.378,.245,-.476,2.378,.31,-.35,35);
 d(-2.378,2.283,-.476,2.378,2.47,-.35,35);
 d(-2.634,2.47,-.68,2.634,2.5575,.966,34);
 d(-2.68,2.5575,-.728,2.68,2.6,1.012,colour);
 d(-2.63,2.6,-.699,2.63,2.65,.978,54);
 d(-1.41,2.421,.235,1.41,2.47,.348,18);
 d(-1.96,2.282,.64,1.96,2.47,.844,35);
 type(d,'BEACH TROLLEY',0,2.31,.844,.1375,41);
 // Route panel, loop and station markers. No glass is drawn over
 // the printed surface, so a near grazing view stays clean.
 d(1.076,.471,-.39,2.292,2.179,-.29,35);
 d(1.123,.53,-.29,2.243,2.119,-.261,41);
 d(1.123,1.816,-.261,2.243,2.119,-.24,colour);
 type(d,'LOOP',1.68,1.892,-.24,.151,34);
 for(const [u,v] of [[1.386,1.742],[1.911,1.388]]){
  d(u-.022,.768,-.261,u+.022,v,-.238,35);
  for(let j=0;j<4;j++){
   const y=.768+(v-.768)*j/3;
   d(u-.053,y-.045,-.238,u+.053,y+.045,-.209,38);
   d(u+.075,y-.022,-.261,u+.246,y+.004,-.239,43);
  }
 }
 d(1.407,.747,-.261,1.889,.79,-.238,35);
 cast(s,d,'Trolley shelter');
 seat(s,x+(dir===3?-.024:.024),z+(dir===3?-.695:.695),dir);
}
export function feature(s,x,z,title,subtitle,dir){
 // A low, fluted Art Deco civic marker. The asymmetric stepped fins
 // frame the raised, backlit lettering without obscuring the beach.
 const d=curb(x,z,dir);
 d(-3.28,0,-.53,3.28,.193,.53,28);
 d(-3.08,.193,-.432,3.08,.34,.432,51);
 d(-2.89,.34,-.326,2.89,1.977,.326,34);
 d(-2.82,.525,.326,2.82,1.824,.363,35);
 d(-2.92,1.977,-.36,2.92,2.075,.36,55);
 d(-2.81,2.075,-.32,2.81,2.15,.32,34);
 for(let i=0;i<3;i++){
  const a=-2.82+i*.198;
  d(a, .34,.363,a+.134,2.486+i*.312,.49,27);
  d(a+.034,.582,.49,a+.1,2.365+i*.312,.529,18);
 }
 const h=Math.min(.71,4.31/(title.length*.928));
 type(d,title,.286,1.738-h,.363,h,50,.146);
 type(d,subtitle,.286,.626,.363,.279,52,.256);
 for(const e of [-1,1])for(let j=0;j<3;j++){
  const a=e===1?1.574:-2.042,b=e===1?2.532:-1.006;
  d(a,.686+j*.079,.363,b,.72+j*.079,.403,55);
 }
 cast(s,d,'Deco district sign');
}
function newsstand(s,x,z,dir,m){
 const d=curb(x,z,dir);
 d(-.2,0,-.1625,.2,.05,.1625,29);
 d(-.1375,.05,-.1125,.1375,.4875,.1125,m);
 d(-.28125,.4875,-.21875,.28125,1.1,.21875,m);
 // The front page sits behind the glass door. All printed strokes
 // are on the paper side, with a metal handle on the outer frame.
 d(-.25625,.525,.21875,.25625,.9875,.2375,36);
 d(-.2125,.575,.2375,.2125,.95,.25,57);
 d(-.18125,.875,.25,.18125,.925,.2625,33);
 d(-.18125,.6875,.25,-.0125,.8375,.2625,43);
 for(let j=0;j<3;j++)d(.0125,.725+j*.05,.25,.175,.7375+j*.05,.2625,43);
 d(-.2125,.575,.2625,.2125,.95,.275,10);
 d(-.10625,.525,.2375,.10625,.5625,.3,29);
 d(.09375,1.0125,.21875,.2375,1.075,.25,54);
 d(.125,1.0375,.25,.2,1.05,.2625,29);
 d(-.29375,1.1,-.23125,.29375,1.1375,.25,m);
 cast(s,d,'Newspaper box');
}
function boardwalk(s){
 // White lane markings follow the terracotta bikeway up to the gap
 // where the east Sail tower meets it.
 const d=pen(57.2,.2,0);
 for(const [from,to] of [[-166,-82],[-50,146]]){
  for(let i=from;i<to;i+=14){
   const end=Math.min(i+14,to);
   for(const e of [-1,1]){
    const a=e*1.035;
    d(a-.03125,0,i,a+.03125,.0125,end,22);
   }
   for(let j=i+.875;j<end-.8125;j+=3.5)d(-.0375,0,j,.0375,.0125,j+.9,22);
   s.add('road',d.take(),null,0,{pinned:true,tag:'Bikeway'});
  }
 }
 for(const z of [-151,-115,-90,-26,5,32,62,93,121,140]){
  for(const e of [-1,1]){
   const k=pen(57.2+e*.534,.2,z,e===1?0:2);
   // Two short sweeps cut into the shoulders of each stencilled
   // arrow. The shaft and the barbs meet at the same painted tip.
   k(-.05,0,-.3125,.05,.0125,.5,22);
   for(const side of [-1,1]){
    const a=.175*side,b=.125*side;
    k(a-.05,0,-.225,a+.05,.0125,-.1375,22);
    k(b-.05,0,-.3125,b+.05,.0125,-.225,22);
   }
   for(let j=0;j<3;j++){
    const a=.1375-j*.05;
    k(-a,0,-.4-j*.0875,a,.0125,-.3125-j*.0875,22);
   }
   s.add('road',k.take(),null,0,{pinned:true,tag:'Cycle arrow'});
  }
 }
}
// Recessed grates lie inside the white edge stripe. The dark slots
// show between transverse ribs and two bright worn side rails.
function drain(s,x,z){
 const d=pen(x,0,z);
 d(-.075,0,-.4125,.075,.0125,.4125,56);
 for(const e of [-1,1]){
  const a=e*.0625;
  d(a-.0125,.0125,-.4125,a+.0125,.025,.4125,36);
 }
 for(let i=-4;i<=4;i++)d(-.05,.0125,i*.1-.0125,.05,.025,i*.1+.0125,11);
 s.add('road',d.take(),null,0,{pinned:true,tag:'Storm drain'});
}
export function streets(s){
 // An intersection has one pair of mast arms on opposite corners.
 // A second set at Collins guards the wider east-west causeway links.
 for(const [i,z] of crossings.entries()){
  for(const [x,h,name] of [[44,6,'OCEAN DR'],[11,5,'COLLINS'],[-28,5,'BAY AVE'],[-197,5,'BRICKELL'],[-122,3,'PORT']]){
   if(z===-100&&x< -50)continue;
   const offset=h+.47,open=(i%2===0)===(x>0);
   // The named blade faces traffic arriving from the hotel row.
   const hotel=x===44&&z===16;
   junction(s,x-offset,z-6.57,0,h*1.58,open,hotel?null:name);
   if(x!==-122)junction(s,x+offset,z+6.57,2,h*1.58,open,hotel?name:null);
   if(x===11){
    junction(s,x-h-.47,z+6.57,1,9.46,!open);
    junction(s,x+h+.47,z-6.57,3,9.46,!open);
   }
  }
 }
 for(const z of [-160,-148,-124,-110,-92,-80,-58,-31,-12.75,28,49,62,88,108,128,139])
  promenade(s,37.55,z,1);
 for(const z of [-158,-142,-125,-112,-89,-71,-54,-26,-15.5,32,54.5,64,88,110,125,140])
  promenade(s,50.47,z,3);
 for(const [x,dir] of [[5.53,1],[16.47,3],[-22.53,3],[-33.47,1],[-191.53,3],[-202.47,1],[-118.53,3],[-229.53,3]]){
  for(const z of (dir===1?[-146,-119,-88,-64,-32,2,39,63,100,121,141]:[-156,-131,-110,-81,-53,-11,27,54,87,110,136])){
   if(x===-118.53&&(z< -121||z>121))continue;
   streetlamp(s,x,z,dir);
  }
 }
 for(const z of [-138,-61,-16,31,57,99,119])meter(s,37.55,z,1);
 for(const z of [-142,-81,-29,5,30,60,91,115])meter(s,5.53,z,1);
 for(const [x,z] of [[37.55,23.65],[50.47,-11.625]]){
  hydrant(s,x,z);
  s.nodes[s.nodes.length-1].tag='Fire hydrant';
 }
 for(const [x,dir,sites] of [
  [37.55,1,[-144,-89,-53,-27,4.34,52,91,130]],
  [50.47,3,[-116,-34,28,101]],
  [5.53,1,[-131,-70,-18,24.95,55,110]],
  [-22.53,3,[-88,-22,6,46,104]],
  [-191.53,3,[-128,-62,-27,31,98]],
  [-118.53,3,[-66,-24,56,111]]
 ])for(const z of sites)standpipe(s,x,z,dir);
 for(const z of [-140,-108,-87,-50,-8,8,24,37,61,83,105,132]){
  drain(s,38.09,z);drain(s,49.91,z+1.43);
 }
 for(const z of [-152,-117,-89,-26,3,37,59,91,118,137]){
  seat(s,61.75,z,1);bin(s,61.75,z+1.69,1);
  seat(s,54,z-1,3);
 }
 for(const [x,z,d] of [[17.18,-67,1],[17.18,-19,1],[17.18,53,1],[17.18,114,1],
  [-52.88,-83,3],[-52.88,-22,3],[-52.88,2,3],[-52.88,109,3],[-166.02,-133,1],
  [-166.02,-69,1],[-166.02,34,1],[-166.02,105,1],[-96.88,97,1]]){
  seat(s,x,z,d);bin(s,x,z-1.62,d);
 }
 // Keep the curb clear across the hotel doors and the sand access
 // lanes. Alternate the garden-side pots with longer Ocean Drive beds.
 const gardens=[[35.875,6.375],[50.725,-16.875],[35.875,-6.825],[50.725,-29],
  [35.95,-11.65],[50.725,-6.9375],
  // Paired tubs frame the Solana entrance. Two more mark the street
  // corner and side entrance to Nina, clear of the open doors.
  [36.65,-.55],[36.65,-5.45],[-37.225,-199.65],[-38.65,-205.4]];
 for(const [j,z] of [-146,-120,-94,-31,-12,33,56,88,111,141.8].entries()){
  const east=j===7||j===9;
  bougainvillea(s,east?61.75:54,east?z-2.25:z,j);
  const [u,v]=gardens[j];
  bougainvillea(s,u,v,j+1);
 }
 // The buildings own the sidewalk seating by their front doors.
 // These independent terraces look onto Collins, across the gardens.
 for(const [i,z] of [-115.5,-24,-3,55,93,114].entries()){
  for(const e of [-1,1])cafe(s,19.34,z+e*5.1,3,i);
 }
 for(const [x,z,dir,m] of [[37.48,-20.9,1,33],[37.48,-20.07,1,35],[37.48,25.9,1,32],
  [5.53,-8.74,1,32],[5.53,37.53,1,35],[-22.53,24.62,3,33],[-191.53,-17,3,35]]){
  newsstand(s,x,z,dir,m);
 }
 boardwalk(s);
 feature(s,54,10.3375,'MIAMI','BEACH',3);
 feature(s,54,-109.85,'SOUTH','BEACH',3);
 shelter(s,54,-16.5,3,62);shelter(s,54,83,3,38);
 shelter(s,17.79,29.5,3,62);
 clock(s,54,26.5);
 rental(s,61.65,24,5);
 rental(s,54,121,4);
}

// The clock is readable from both walks. The metal bezels, dial and
// hands are cuttable pieces, so a passing shot can knock out one face.
function clock(s,x,z){
 const d=curb(x,z);
 for(const [y,h,a,b,m] of [[0,.144,.63,.48,28],[.144,.108,.58,.431,35],[.252,.595,.439,.34,35],
  [.847,.076,.494,.394,55],[.923,.174,.412,.291,35],[1.097,2.367,.24,.189,35],[3.464,.119,.343,.28,55],
  [3.583,.111,.54,.314,35],[3.694,.134,.74,.336,35],[3.828,1.876,.942,.265,35],
  [5.704,.091,1.02,.32,55],[5.795,.105,.942,.284,35],[5.9,.086,.82,.253,35]])
  d(-a,y,-b,a,y+h,b,m);
 for(const e of [-1,1]){
  const a=e*.269;
  d(a-.029,1.096,-.084,a+.029,3.464,.084,55);
  for(let j=0;j<3;j++){
   const X=e*(.9825+j*.081);
   d(X-.045,3.95+.13*j,-.19,X+.045,5.63-.13*j,.19,j%2?55:35);
  }
 }
 for(let i=-4;i<=4;i++){
  const h=6.593-Math.abs(i)*.118;
  d(i*.117-.058,5.986,-.162,i*.117+.058,h,.162,35);
  d(i*.117-.058,h,-.162,i*.117+.058,h+.064,.162,55);
 }
 const y=4.763,dials=[];
 for(const face of [0,2]){
  const p=curb(x,z,face);
  p(-.036,1.23,.189,.036,3.267,.224,18);
  // Reflect the hands about the tower axis for the reverse dial.
  for(let j=0;j<36;j++){
   const t=(j+.5)/18-1;
   for(const [a,b,r,m] of [[.265,.321,.907,55],[.321,.347,.858,35],[.347,.373,.794,18]]){
    const w=Math.sqrt(1-t*t)*r;
    p(-w,y+r*j/18-r,a,w,y+r*(j+1)/18-r,b,m);
   }
  }
  for(let j=0;j<12;j++){
   const a=j*Math.PI/6,u=.692*Math.sin(a),v=y+.692*Math.cos(a);
   const w=j%3?.032:.057;
   p(u-w,v-.052,.373,u+w,v+.052,.412,35);
  }
  for(const e of [-1,1]){
   const n=e===-1?12:17;
   for(let j=0;j<n;j++){
    const u=.027*e*j,v=y+.017*j;
    p(u-.032,v-.031,.373,u+.032,v+.031,.423,29);
   }
  }
  p(-.055,y-.055,.423,.055,y+.055,.462,55);
  dials.push(...p.take());
 }
 cast(s,d,'Promenade clock','prop',dials);
}
function cruiser(s,x,z,paint){
 const d=curb(x,z);
 for(const c of [-.531,.531]){
  // A pair of balloon beach tyres. The openings really are open.
  for(let j=0;j<16;j++){
   const k=(j+.5)/8-1;
   const r=.35*Math.sqrt(1-k*k),u=.35*Math.sqrt(Math.max(0,.733-k*k));
   const y=j*.04375;
   if(u===0)d(c-r,y,-.034,c+r,y+.04375,.034,37);
   else for(const e of [-1,1]){
    const a=e>0?c+u:c-r,b=e>0?c+r:c-u;
    d(a,y,-.034,b,y+.04375,.034,37);
   }
  }
  d(c-.013,.047,-.011,c+.013,.654,.011,54);
  d(c-.31,.34,-.01,c+.31,.36,.01,54);
  d(c-.048,.303,-.071,c+.048,.397,.071,29);
 }
 const rod=(x0,y,x1,Y,n,m)=>{
  for(let k=0;k<n;k++){
   const t=k/(n-1),u=x0+(x1-x0)*t,v=y+(Y-y)*t;
   d(u-.034,v-.034,-.036,u+.034,v+.034,.036,m);
  }
 };
 rod(-.531,.35,-.14,.721,9,paint);
 rod(-.12,.299,-.172,.85,11,paint);
 rod(-.106,.31,.413,.779,12,paint);
 rod(.531,.35,.397,.95,13,paint);
 d(-.545,.308,.036,-.079,.408,.084,54);
 d(-.281,.845,-.099,-.05,.907,.099,40);
 d(.328,.942,-.026,.419,1.042,.026,54);
 d(.339,1.01,-.275,.39,1.058,.275,54);
 d(.42,.726,-.155,.735,.764,.155,55);
 for(const e of [-1,1]){
  const a=e*.146;
  d(.422,.764,a-.012,.729,.923,a+.012,55);
  d(.299,.989,e*.243-.036,.393,1.074,e*.243+.036,40);
 }
 d(.709,.764,-.134,.731,.923,.134,55);
 d(.514,.835,.158,.616,.907,.177,50);
 cast(s,d,'Beach cruiser');
}
export function rental(s,x,z,count){
 const d=curb(x,z);
 for(let i=0;i<count;i++){
  const u=i*.746;
  d(.897,0,u-.251,.975,.082,u+.251,36);
  for(const e of [-1,1]){
   const v=u+e*.104;
   d(.6,0,v-.042,.897,.082,v+.042,36);
   d(.703,.082,v-.023,.871,.49,v+.023,35);
   d(.715,.49,v-.021,.862,.538,v+.021,62);
  }
  if(i!==2)cruiser(s,x,z+u,[62,31,38,62,32][i]);
  cast(s,d,'Cycle dock');
 }
 d(-.307,0,-1.171,.307,.077,-.789,29);
 d(-.255,.077,-1.123,.255,1.857,-.837,35);
 d(-.243,1.236,-1.143,.243,1.714,-1.123,56);
 d(-.192,1.312,-1.164,.192,1.641,-1.143,62);
 d(-.159,1.106,-1.152,.068,1.151,-1.123,54);
 d(-.312,1.857,-1.187,.312,1.93,-.773,62);
 d(-.301,1.93,-1.178,.301,1.965,-.782,34);
 cast(s,d,'Cycle kiosk');
}
