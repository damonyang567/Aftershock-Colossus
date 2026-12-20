// The yacht club on Biscayne Bay. The quay runs north to south, with
// open transoms facing Ocean Drive and the bows aimed at the port.
import {docks} from '../solid/marinaDocks.js';
import {yachts} from '../solid/marinaYachts.js';
import {sails} from '../solid/marinaSails.js';
import {tender} from '../solid/marinaTender.js';
import {pen,gauges,stock,cylinder,letters} from '../solid/kit.js';
import {cell,dims,S} from '../solid/runs.js';
import {seams} from '../solid/seams.js';
import {type,marineLoft,bunting,rail} from './craft.js';
import {mountTitle} from '../solid/clockwork.js';
import {raised} from '../solid/signmaker.js';
import {lowTide} from './card.js';

const tide=cell(1.2+lowTide),both=[-1,1];
const overlaps=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];
// Trim the fittings to the structure they meet. A mooring eye should
// end where the gunwale begins, even after a shot peels the paint off.
export function shipwright(site){
 const parts=[];
 return {frame:name=>site.frame(name),sign:(node,side,letters)=>sign(site,node,side,letters),add(kind,runs,f,seat,opt){
  const cut=opt.tag.indexOf(' '),name=opt.tag.slice(0,cut),boat=slips[name],part=opt.tag.slice(cut+1);
  let plate;
  if(boat&&part==='transom'){plate=stern(boat,name);runs=plate.runs;}
  if(boat&&part==='coachroof')runs=hardtop(boat);
  const bounds=dims(runs),cutters=[];
  for(const prior of parts)if(overlaps(bounds,prior.bounds)){
   for(const a of prior.stock)if(overlaps(bounds,a))cutters.push(a);
  }
  if(cutters.length)runs=stock(runs,cutters);
  if(!runs.length)return;
  if(runs.length>30&&!runs.some(a=>a[6]===10||a[6]===47))runs=seams(runs);
  parts.push({bounds,stock:runs});
  const node=site.add(kind,runs,f,seat,opt);
  if(node&&opt.tag==='Life ring')buoy(site,node);
  else if(node&&opt.tag==='Braided mooring line')hawser(site,node);
  else if(node&&opt.tag==='Bathing ladder')hands(site,node,true);
  else if(node&&opt.tag==='Brass boarding steps')hands(site,node,false);
  else if(node&&opt.tag==='Biscayne sunrise')sunrise(site,node);
  else if(node&&plate)sign(site,node,1,plate.title);
  else if(node&&boat)dress(site,node,boat,part);
  return node;
 }};
}
// Rotate the actual stock, including the thin skins and cockpit glazing.
// A boat and its damage are in the same coordinates as a player on deck.
function berth(site,x,z,turn=false,rise=tide,west=false){
 const X=cell(x),Z=cell(z);
 return {add(kind,runs,frame,seat,opt){
  const rope=opt.tag==='Braided mooring line';
  for(const a of runs){
   let dy=rise;
   if(rope){
    // The walkway remains at pavement height. Raise the outboard eye
    // of every line with the ship, leaving the cleat on the pier.
    const u=(a[0]+a[3])*.5*S;
    const c=u<36?29.5:42.5,beam=c===29.5&&u<c?3.04:c===42.5&&u>c?2.94:3.47;
    dy=Math.round(tide*Math.min(1,Math.max(0,(Math.abs(c-u)-.988)/(6.58-beam-.988))));
   }
   if(turn){
    const l=a[0],r=a[3];
    a[0]=X-a[5];a[3]=X-a[2];a[2]=Z+l;a[5]=Z+r;
   }else if(west){
    const l=a[0],u=a[2];
    a[0]=X-a[3];a[3]=X-l;a[2]=Z-a[5];a[5]=Z-u;
   }else{
    a[0]+=X;a[3]+=X;a[2]+=Z;a[5]+=Z;
   }
   a[1]+=dy;a[4]+=dy;
   if(west){
    const m=a[6];
    if(m===31||m===62||m===38)a[6]=m===31?62:m===62?38:31;
   }
  }
  return site.add(kind,runs,frame,seat,opt);
 }};
}

// The shared yacht kit makes the same cuttable boat used by the other
// harbours. Fair the hull through its measured stations here, in the
// boat's local axes. One intact panel can still be fitted after another
// has gone overboard. Only physically present, unbroken stock qualifies.
const slips={
 ALBA:{z:30,beam:3.04,bow:9.8,trim:33},
 SOLSTICE:{z:43,beam:3.47,bow:10.9,trim:56},
 LIDO:{z:56,beam:2.94,bow:8.95,trim:35}
};
const round=v=>cell(v)*S;
const beamAt=(w,b,z)=>w*(1-.98*Math.max(0,(z-1.2)/(b-1.2))**2-.0065*Math.max(0,-z-4.5)**2);
function bowAt({beam,bow,trim},z,aft){
 const w=beamAt(beam,bow,z),rise=Math.max(0,(z-3)/(bow-3))**2,edge=.31*rise;
 const chine=Math.max(.027,w-.26*rise),foot=Math.max(.016,w-.61*rise)*.96;
 // The long smoked portlights sit below the rub rail. The S-section
 // of the satin strike and the slim chrome strip catch separate glints.
 const i=Math.floor((z+9.19)/.305),port=i>=6&&i<40&&i%7<4;
 const profile=[
  [Math.max(.012,w-.92*rise)*.91,-1.15,trim],
  [Math.max(.012,w-.92*rise)*.91,-1.035,trim],
  [foot,-1.018,34],[foot,-.635,34],
  [chine,aft?-.574:-.6125,port?33:34],[chine,-.28,34],
  [chine,.2375+edge,34],[w+.032,.26+edge,trim],
  [w+.038,.304+edge,54],[w+.033,.329+edge,trim],
  [w,.344+edge,41],[w,.4975+edge,41],
  [Math.max(.038,w-.221-.076*rise),.54+edge]
 ];
 if(!aft)profile.splice(5,1);
 return profile;
}
function fairBottom(boat,rows){
 const {z,trim}=boat,mid=cell(z);
 // The rigging, boarding lights, keels and railing uprights remain
 // individual physical fittings. Only the transverse courses span midships.
 const source=rows.filter(a=>a[2]<mid&&a[5]>mid&&a[1]>=tide-92);
 if(!source.length)return [];
 const bounds=dims(source),l=round(-73-bounds[3]*S),r=round(-73-bounds[0]*S);
 // The waterline and the chine end before the deck. Measure the
 // actual bow cutbacks so the fine prow never closes the gap below.
 const ends=[l,l,l];
 for(const row of source){
  const a=row[1]-tide,j=a===-92?0:a===-82?1:a===-50?2:-1;
  if(j>=0)ends[j]=Math.max(ends[j],round(-73-row[0]*S));
 }
 const marine={points:[],faces:[]};
 let start=l;
 for(let k=0;k<4;k++){
  const end=k===3?r:ends[k];if(end<=start)continue;
  const u=round(start),v=round(end),steps=Math.max(1,Math.ceil((v-u)/.776));
  const stations=[];
  if(l<2.99){
   // Sample the fleet's smoked belt at the original breaks between
   // scuttles. The nearly straight sides need only a few stations.
   const ticks=l< -4?[0,3,7,11,14,18,20]:[0,1,5,8,12,15,19,20];
   for(const i of ticks)stations.push(round(l+i*.305));
  }else for(let i=0;i<=steps;i++)stations.push(u+(v-u)*(i/steps));
  // The stepped cutback at the stem is one laminate. Close just the
  // newly exposed shoulder, never two whole overlapping end plates.
  const cut=2*k;
  let next=k+1;
  while(next<3&&ends[next]<=end)next++;
  const cap=end>=r?Infinity:2*next-cut;
  const span=marineLoft(stations,x=>bowAt(boat,x,l<2.99).slice(cut),9,k===0||k===3?trim:34,
   start===l?Infinity:-1,cap);
  // Rake the top and foot of each dark portlight with the sheer.
  // Use the existing stations so the glass needs no decal or new pass.
  if(l<2.99)for(const p of span.points){
   if(p[2]===u||p[2]===v||p[1]!==-.574&&p[1]!==-.28)continue;
   const bay=Math.round((p[2]+9.2)/.305);
   if(bay<7||bay%7!==0&&bay%7!==4)continue;
   const left=bay%7===0;
   p[2]+=p[1]===-.574?(left?.21:-.034):(left?.02:-.225);
   p[0]=Math.sign(p[0])*beamAt(boat.beam,boat.bow,p[2]);
  }
  const base=marine.points.length;
  for(const q of span.points)marine.points.push(q);
  for(const q of span.faces)marine.faces.push([base+q[0],base+q[1],base+q[2],base+q[3],q[4]]);
  start=end;
 }
 return [{stock:source,x:-73,y:tide*S,z,marine}];
}

// A swept hardtop with a black shadow gap, a bright trim forward of
// the letters and a compound corner sweeping into the wheelhouse.
function coaming(beam,z){
 return beam-.66-.97*Math.max(0,(z-1.23)/2.4)**2-.48*Math.max(0,(-4.53-z)/1.44)**2;
}
function fairRoof({z,beam,trim},rows){
 const roof=u=>{
  const w=coaming(beam,u);
  return [[w-.147,2.7875,9],[w-.061,2.81,56],[w-.012,2.8525,34],
          [w-.005,2.914,54],[w-.014,2.941,trim],
          [w-.084,3.004,41],[w-.131,3.075]];
 };
 const stations=[-5.975,-5.61,-5.25,-4.89,-4.53,1.23,1.71,2.19,2.67,3.15,3.625];
 return [{stock:rows,x:-73,y:tide*S,z,marine:marineLoft(stations,roof,41,9)}];
}
// Read the cloth after the staff and sockets have been clipped out.
// These are separate fittings, so taking out a flag leaves its staff.
function pennant({z,trim},rows,mast){
 const stock=rows.filter(a=>mast?
  a[1]>=tide+cell(5.92)&&a[0]>=cell(-70.57)&&a[3]<=cell(-68.9)&&a[6]!==54:
  a[1]>=tide+cell(2.3)&&a[0]>=cell(-63.5)&&(a[6]===41||a[6]===33||a[6]===38||a[6]===62));
 if(!stock.length)return [];
 let marine;
 if(mast){
  const fly=z===56?5.02:5.1,canvas=z===30?62:z===43?38:63;
  marine=bunting([0,1.5,3,5,6.5,8,10,12],t=>{
   const h=.371-.0293*t;
   return {x:-.057*t+.13*Math.sin(t*.5),y:fly+1.31+.016*Math.sin(.45*t),z:-2.465-.135*t,bands:[-h,h]};
  },t=>t<3?canvas:t<5?41:trim);
 }else{
  const field=z===30?38:z===43?33:62;
  marine=bunting([0,1.5,3.5,5,7,8.5,10,12,14,15.5,17.5,19],t=>{
   const g=.065+.032*Math.max(0,t-14);
   return {x:1.77+.105*Math.sin(t*.47)+.026*t,y:2.753+.048*Math.sin((t-.5)*.36),
    z:-9.56-.069*t,bands:[-.382,-g,g,.382]};
  },(t,i)=>i===1&&t>=14?0:i===1||t>=5&&t<7?41:field);
 }
 return [{stock,x:-73,y:tide*S,z,marine}];
}

// The shore end stays on its cleat. The other end includes the berth's
// rise above the marina datum, as it does in the physical rope.
function hawser(site,node){
 const stock=node.peek().filter(a=>a[6]===39);
 if(stock.length<2)return;
 const b=dims(stock),x=(b[0]+b[3])*S*.5;
 const sign=stock[0][2]<stock[stock.length-1][2]?1:-1;
 const z=(sign>0?b[2]:b[5])*S,span=sign*(b[5]-b[2])*S;
 const path=[];
 for(let j=0;j<=6;j++){
  const t=j/6;
  path.push([0,.321+(.431+tide*S)*t-.88*t*(1-t),span*t]);
 }
 mountTitle(site,node,0,[],[{stock,x,y:0,z,marine:rail(path,.027,39)}]);
}


// Handrails meet each other at their original sockets. The ladders
// turn over the edge, with a polished return below the waterline.
function hands(site,node,ladder){
 const rows=node.peek(),b=dims(rows),mid=(b[2]+b[5])*.5;
 const fits=[];
 for(const s of both){
  const stock=rows.filter(a=>(a[2]-mid)*s>0&&(ladder?
   a[6]===54&&a[5]-a[2]<cell(.14):
   (a[6]===54||a[6]===9)&&a[1]>=cell(1.14)));
  if(!stock.length)continue;
  const e=dims(stock),x=ladder?-81:-61.64,z=(e[2]+e[5])*S*.5;
  let path;
  if(ladder){
   path=[[.275,.2,0],[.275,.703,0],[.254,.779,0]];
   for(let j=2;j<8;j++)path.push([.31-j*.064,.77+.135*Math.sin(j*Math.PI/9),0]);
   path.push([-.211,.784,0],[-.23,.707,0],[-.23,-2.0875,0]);
  }else path=[[-.0375,1.179,0],[-.386,1.179,0,54],[-.426,1.211,0,54],
   [-.48,1.325,0,54],[-.519,1.355,0],[-.878,1.355,0]];
  fits.push({stock,x,y:0,z,marine:rail(path,ladder?.033:.028,ladder?54:9,4,1,!ladder)});
 }
 if(fits.length)mountTitle(site,node,0,[],fits);
}

// As on the hull, use the yard's beam curve directly. Where the
// midship rail is straight, a single span replaces the little steps.
function gunwales(boat,rows){
 const {beam,bow,z}=boat,b=dims(rows),mid=cell(z);
 const l=round(-73-b[3]*S),r=round(-73-b[0]*S),fits=[];
 if(l>0)return fits;
 const turns=l< -4?[l,-8.4,-7.6,-6.8,-6,-5.2,-4.5,r]:[l,1.2,2.1,r];
 for(const sign of both)for(const h of [.51,.91,1.31]){
  const lip=h===.51,low=tide+cell(h);
  const stock=rows.filter(a=>(a[2]-mid)*sign>0&&a[6]===(lip?34:54)&&
   a[1]===low&&(lip||a[3]-a[0]>cell(.12)));
  if(!stock.length)continue;
  const path=turns.map(v=>{
   // Centre the first oval on the clipped end of the stern.
   const w=beamAt(beam,bow,v)-.08+(v===l&&v< -8?.017:0);
   return [sign*w,h+(lip?.08:.022),v];
  });
  fits.push({stock,x:-73,y:tide*S,z,marine:rail(path,lip?.076:.023,lip?34:54,4,0,lip)});
 }
 if(!fits.length)return [];
 // The two rails share the cap and bolt to the same toe strip. Keep
 // the cage independent of the hull, but retire it as a unit on a cut.
 // A single surviving rail must not repack a fully shattered section.
 const rack=fits[0];
 for(let i=1;i<fits.length;i++){
  const p=fits[i],base=rack.marine.points.length;
  rack.stock.push(...p.stock);
  rack.marine.points.push(...p.marine.points);
  for(const [a,b,c,d,m] of p.marine.faces)rack.marine.faces.push([a+base,b+base,c+base,d+base,m]);
 }
 return [rack];
}

// The white fenders and their navy collars are turned on one axis.
// A dome or a fender that takes a hit reverts to its own cut rows.
function spun(levels,n){
 const points=[],faces=[];
 for(let i=0;i<levels.length;i++){
  const [r,y]=levels[i],top=i===levels.length-1,a=levels[i?i-1:i],b=levels[top?i:i+1];
  const u=b[1]-a[1],v=a[0]-b[0],k=127/Math.hypot(u,v);
  for(let j=0;j<n;j++){
   const phi=j*Math.PI*2/n,x=Math.cos(phi),z=-Math.sin(phi);
   points.push([x*r,y,z*r,Math.round(k*u*x),Math.round(k*v),Math.round(k*u*z)]);
   if(i){
    const p=(i-1)*n,q=i*n,t=(j+1)%n;
    faces.push([p+j,p+t,q+t,q+j,a[2]]);
   }
  }
 }
 for(const bottom of [true,false]){
  const j=bottom?0:(levels.length-1)*n,ring=[];
  const rounded=(bottom?-1:1)*points[j][4]>35;
  for(let i=0;i<n;i++){
   const [x,y,z]=points[j+i];
   ring.push(rounded?j+i:points.push([x,y,z,0,bottom?-127:127,0])-1);
  }
  if(bottom)ring.reverse();
  const paint=levels[bottom?0:levels.length-2][2];
  for(let i=1;i<n-2;i+=2)faces.push([ring[0],ring[i],ring[i+1],ring[i+2],paint]);
 }
 return {points,faces};
}
// The saloon and the radar mast have opposite rakes. Lean a rounded
// section between the actual ends, then correct its normals for the
// elliptical section and shear. Both sockets stay at their cut height.
function pillar({z},rows,arch){
 const fits=[];
 for(const side of both){
  const stock=rows.filter(a=>a[6]===34&&(a[2]-cell(z))*side>0&&
   (arch?a[0]>=cell(-71.6)&&a[3]<=cell(-70.35)&&a[1]>=tide+cell(3.07)&&a[4]<=tide+cell(4.89):
    a[0]>=cell(-67.95)&&a[3]<=cell(-66.5)));
  if(stock.length!==(arch?14:12))continue;
  stock.sort((a,b)=>a[1]-b[1]);
  const a=stock[0],b=stock[stock.length-1],h=(b[4]-a[1])*S;
  const step=(b[0]+b[3]-a[0]-a[3])*.5*S/(stock.length-1);
  const w=(a[5]-a[2])*S*.5,d=(a[3]-a[0])*S*.5-Math.abs(step)*.37;
  const dz=-step*stock.length/h;
  const marine=spun([[1,0,34],[1,h]],8);
  for(const p of marine.points){
   p[0]*=w;p[2]=p[2]*d+dz*p[1];
   if(p[4])continue;
   const nx=p[3]/w,nz=p[5]/d,ny=-dz*nz,k=127/Math.hypot(nx,ny,nz);
   p[3]=Math.round(k*nx);p[4]=Math.round(k*ny);p[5]=Math.round(k*nz);
  }
  fits.push({stock,marine,x:(a[0]+a[3])*S*.5-step*.5,y:a[1]*S,z:(a[2]+a[5])*S*.5});
 }
 return fits;
}

function topsides({z,trim},rows,dome){
 const fits=[],mid=cell(z),radar=tide+cell(z===56?5.02:5.1);
 const blank=dome?spun([[.31,0,34],[.302,.18,34],[.27,.329,34],[.222,.45,34],[.159,.55,34],[.108,.599]],10):
  spun([[.079,0,trim],[.126,.091,39],[.124,.795,trim],[.075,.8875]],8);
 for(const side of both)for(const v of dome?[-70.61]:[-67,-70,-73.25,-75.9]){
  const q=cell(v);
  const parts=rows.filter(a=>(a[2]-mid)*side>0&&Math.abs(a[0]+a[3]-2*q)<65&&
   (dome?a[6]===34&&a[1]>=radar:(a[6]===39||a[6]===trim)&&a[1]>=20&&a[4]<=91));
  if(!parts.length)continue;
  const b=dims(parts);
  fits.push({stock:parts,x:(b[0]+b[3])*S*.5,y:b[1]*S,z:(b[2]+b[5])*S*.5,marine:blank});
 }
 return fits;
}
function stern({z,trim},name){
 const d=pen(-67.025,tide*S,z,1);
 d(-1.275,2.65,0,1.275,3.075,.075,trim)[8]=.035/.075;
 const title=raised(d,name,0,2.7625,.075,.225,.21);
 for(const g of title)for(const a of g.stock)a[8]=.074;
 return {runs:d.take(),title};
}
function sign(site,node,side,letters){
 mountTitle(site,node,side,letters);
 site.dials.fixed.get(node.id).press=true;
}

// Rolled fibreglass or powder-coated steel with its own moulded
// shoulder and radiused corners. Each course carries the next finish.
function casing(levels){
 const points=[],faces=[];
 for(let i=0;i<levels.length;i++){
  const [y,w,d,r]=levels[i],k=i*8,ny=i?i===levels.length-1?.73:0:-.73;
  const c=Math.sqrt(1-ny*ny);
  for(let j=0;j<8;j++){
   const side=j<4?1:-1,end=j<2||j>5?1:-1;
   const face=j===0||j===3||j===4||j===7;
   points.push([side*(face?w-r:w),y,end*(face?d:d-r),
    Math.round(127*side*c*(face?.269:.963)),Math.round(ny*127),Math.round(127*end*c*(face?.963:.269))]);
   if(i){
    const a=k+j,b=k+(j+1)%8;
    faces.push([a-8,b-8,b,a,levels[i-1][4]]);
   }
  }
 }
 const t=points.length-8,m=levels[levels.length-2][4];
 for(let i=1;i<6;i+=2)faces.push([0,i+2,i+1,i,levels[0][4]],[t,t+i,t+i+1,t+i+2,m]);
 return {points,faces};
}

// Port and starboard lockers rake in at the foot. A black gasket and
// polished strike separate their teak lids from the warm white shell.
function lockers({z},rows){
 const fits=[],mid=cell(z);
 for(const sign of both){
  const stock=rows.filter(a=>(a[2]-mid)*sign>0&&(a[6]===34&&a[1]===tide+cell(.15)||
   a[6]===9&&a[1]===tide+cell(1.14)&&a[4]===tide+cell(1.19)));
  if(stock.length!==2)continue;
  const b=stock.find(a=>a[6]===34);
  if(!b)continue;
  const w=(b[5]-b[2])*S*.5,d=(b[3]-b[0])*S*.5,h=(b[4]-b[1])*S;
  const marine=casing([[0,w-.065,d-.054,.066,54],[.06,w-.019,d,.072,34],
   [h-.088,w,d,.064,56],[h-.042,w-.009,d-.009,.061,54],
   [h-.009,w-.004,d-.004,.062,9],[h+.05,w-.021,d-.007,.042]]);
  fits.push({stock,x:(b[0]+b[3])*S*.5,y:b[1]*S,z:(b[2]+b[5])*S*.5,marine});
 }
 return fits;
}

// A light cantilever over the flybridge. The dark inset behind the
// chrome lip runs all the way round the taper at either end.
function flyingRoof({z},rows){
 if(z===56)return [];
 const mid=cell(z),stock=rows.filter(a=>(a[6]===34||a[6]===41)&&a[2]<mid&&a[5]>mid&&
  a[1]>=tide+cell(4.89)&&a[4]<=tide+cell(5.1));
 if(!stock.length)return [];
 const profile=u=>{
  const tail=Math.max(0,(-3.56-u)/.39),nose=Math.max(0,(u-.34)/.385),roll=tail*tail+nose*nose;
  const w=1.65-.2*Math.max(0,(-2.78-u)/.78)**2-.59*Math.max(0,(u+1.22)/1.56)**2+.15*tail+.186*nose;
  return [[w-.116,4.89+.04*roll,41],[w-.008,4.961,54],[w-.026,4.994,56],
   [w-.093,5.038,34],[w-.138,5.099-.035*roll]];
 };
 const marine=marineLoft([-3.95,-3.56,-2.78,-1.22,-.44,.34,.725],profile,34,9);
 return [{stock,x:-73,y:tide*S,z,marine}];
}

// The first-aid locker seats into a stainless saddle instead of
// balancing on the tip of the pale post. Keep the white cross separate.
function firstAid(rows){
 const stock=rows.filter(a=>a[6]===32||a[6]===41&&a[4]-a[1]>cell(1));
 const box=stock.find(a=>a[6]===32);
 if(!box||stock.length!==2)return [];
 const w=(box[5]-box[2])*S*.5,d=(box[3]-box[0])*S*.5,h=(box[4]-box[1])*S;
 const marine=casing([[-1.45,.074,.075,.012,41],[-.142,.074,.075,.012,54],
  [-.014,.082,.086,.014,54],
  [.01,w-.02,d-.018,.019,54],[.038,w,d,.022,32],
  [h-.078,w,d,.022,29],[h-.064,w,d,.023,32],[h,w-.01,d-.009,.023]]);
 return [{stock,x:(box[0]+box[3])*S*.5,y:box[1]*S,z:(box[2]+box[5])*S*.5,marine}];
}

function dress(site,node,boat,part){
 if(part==='helm')return;
 const rows=node.peek();
 let fits;
 if(part==='hull')fits=fairBottom(boat,rows).concat(gunwales(boat,rows));
 else if(part==='coachroof')fits=fairRoof(boat,rows);
 else if(part==='boarding deck')fits=topsides(boat,rows,false).concat(pennant(boat,rows,false),lockers(boat,rows));
 else if(part==='saloon')fits=pillar(boat,rows,false);
 else if(part==='radar arch')fits=topsides(boat,rows,true).concat(pillar(boat,rows,true),pennant(boat,rows,true),flyingRoof(boat,rows));
 else return;
 if(fits.length)mountTitle(site,node,3,[],fits);
}

// Cut the roof into narrower physical stations where the corners turn.
// A broad central span stays single. No collision slab reaches out
// beyond the curved eaves, and a rocket can take off just one corner.
function hardtop({z,beam,trim}){
 const d=pen(-73,tide*S,z,3);
 function plank(l,h){
  const w=coaming(beam,.5*(l+h));
  d(-w,2.7875,l,w,2.95,h,34)[8]=.035/.1625;
  d(.0375-w,2.95,l,w-.0375,3,h,trim)[8]=.7;
  d(.0875-w,3,l,w-.0875,3.075,h,41)[8]=.035/.075;
 }
 for(const [u,v,n] of [[-4.525,-5.975,11],[1.225,3.625,22]]){
  let last=u;
  for(let j=1;j<=n;j++){
   const at=round(u+(v-u)*Math.sqrt(j/n));
   plank(Math.min(last,at),Math.max(last,at));
   last=at;
  }
 }
 plank(-4.525,1.225);
 return d.take();
}
// Form every rescue buoy over its existing ring of stock. All four
// reflective canvas bands follow the curve of the inflated jacket.
function buoy(site,node){
 // The red and ivory jacket sits in front of the stem and sign.
 const stock=node.peek().filter(a=>a[6]===38||a[6]===41&&a[5]-a[2]>5&&a[4]-a[1]<15&&a[4]<cell(1.62));
 const bounds=dims(stock),x=(bounds[0]+bounds[3])*S*.5,y=(bounds[1]+bounds[4])*S*.5,z=(bounds[2]+bounds[5])*S*.5;
 const points=[],faces=[],n=28,k=6;
 for(let i=0;i<n;i++){
  const t=i*Math.PI*2/n,c=Math.cos(t),s=Math.sin(t);
  for(let j=0;j<k;j++){
   const a=j*Math.PI*2/k,u=Math.cos(a),v=Math.sin(a),r=.3425+.0825*u;
   points.push([c*r,s*r,.066*v,Math.round(127*c*u),Math.round(127*s*u),Math.round(127*v)]);
   const j0=i*k,j1=(i+1)%n*k,b=(j+1)%k;
   faces.push([j0+j,j1+j,j1+b,j0+b,(i+1)%(n/4)<2?41:38]);
  }
 }
 mountTitle(site,node,1,[],[{stock,x,y,z,marine:{points,faces}},...firstAid(node.peek())]);
}


// Carry the original painted bands right around the edges of the
// club crest. Its rounded outline belongs only to the gold half-disc.
function sunrise(site,node){
 const stock=node.peek().filter(a=>a[1]>=cell(3.848)&&a[2]+a[5]===2*cell(43));
 if(!stock.length)return;
 const b=dims(stock),rise=b[4]-b[1],half=(b[3]-b[0])*S*.5;
 const course=(t,m)=>[.87*Math.sqrt(Math.max(.00008,1-t*t)),t*rise*S,m];
 const bands=stock.sort((a,b)=>a[1]-b[1]).map(a=>course((a[1]-b[1])/rise,a[6]));
 bands.push(course(.99,18),course(1,18));
 const marine=marineLoft([-half,half],()=>bands,18,35);
 mountTitle(site,node,1,[],[{stock,x:(b[0]+b[3])*S*.5,y:b[1]*S,z:43,marine}]);
}

function fit(s,d,tag,f=null,kind='prop'){
 const runs=gauges(d.take(),kind);
 for(const a of runs){
  if([34,35,33,56,32,55,54,31,18,53,52].includes(a[6]))
   a[8]=Math.min(a[8]??1,.009/(S*Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])));
 }
 return s.add(kind,stock(runs),f,f?1:0,{bay:0,tag});
}

function gangway(s,z){
 const d=pen(-62.5,.15,z,3);
 const h=tide*S;
 // Two broad steps join the limestone to the teak swimming platform.
 // The second tread is precisely flush with the yacht's boarding height.
 for(let j=0;j<2;j++){
  const a=-.86+j*.43,y=h*(j+1)/2;
  d(-.879,0,a,.879,y-.083,a+.43,40);
  d(-.91,y-.083,a,.91,y-.031,a+.43,9);
  d(-.91,y-.031,a,.91,y,a+.047,55);
  for(let k=0;k<4;k++)
   d(-.91,y-.031,a+.047+k*.095,.91,y,a+.134+k*.095,9);
  for(const sign of both){
   const q=sign*.834;
   d(q-.033,y,a+.088,q+.033,y+.815,a+.155,54);
   d(q-.047,y+.815,a+.033,q+.047,y+.879,a+.43,9);
   d(q-.043,y+.815,a+.43,q+.043,y+(j?.9:1.012),a+.468,54);
  }
 }
 fit(s,d,'Brass boarding steps');
 // Spare cans at either end of the transom. The red tank is the fuel,
 // including the sides visible through the hold-down straps.
 for(const sign of both){
  const c=pen(-62.923,.15+h,z+sign*1.569,1);
  c(-.186,0,-.139,.186,.042,.139,29);
  c(-.16,.042,-.116,.16,.379,.116,17);
  c(-.126,.379,-.089,.126,.405,.089,17);
  c(-.125,.405,-.043,-.077,.479,.043,32);
  c(.053,.405,-.043,.101,.479,.043,32);
  c(-.125,.479,-.043,.101,.518,.043,32);
  for(const a of [-.115,.115])c(a-.019,.042,.116,a+.019,.386,.132,54);
  c(-.073,.149,.116,.073,.273,.129,39);
  c(-.017,.168,.129,.017,.187,.143,56);
  c(-.017,.206,.129,.017,.253,.143,56);
  fit(s,c,'Tender petrol');
 }
}

// A freestanding Streamline Moderne gate. The two fluted sandstone
// towers, return wings and lantern sit on four independent uprights.
function club(s){
 const f=s.frame('Biscayne Yacht Club'),x=-58.2,z=43;
 const d=pen(x,.15,z,1);
 for(const sign of both){
  const u=sign*3.3;
  for(const v of [-.185,.185]){
   d(u-.139,0,v-.13,u+.139,2.768,v+.13,28);
   d.send(s,'post',f,0,0,{tag:'Club pier',strength:9.4e6});
  }
 }
 d(-3.68,2.768,-.41,3.68,2.912,.41,8);
 d.send(s,'slab',f,1,0,{tag:'Marina gate header'});
 for(const sign of both){
  const u=sign*3.3;
  d(u-.137,0,-.055,u+.137,2.768,.055,35);
  for(const face of both){
   for(let i=-1;i<=1;i++){
    const q=u+i*.105;
    d(q-.034,.28,.335*face-.02,q+.034,2.615,.335*face+.02,55);
   }
   for(let i=0;i<4;i++){
    const y=.335+i*.544;
    d(u-.20,y,.185*face-.179,u+.20,y+.042,.185*face+.179,35);
   }
  }
  for(const [y,h,w,m] of [[0,.215,.26,28],[.215,.055,.245,55],[2.64,.128,.25,55],[2.912,.721,.20,28],[3.633,.19,.22,55],[3.823,.185,.175,18],[4.008,.04,.205,55]]){
   d(u-w,y,-.372,u+w,y+h,.372,m);
  }
 }
 d(-3.088,2.912,-.123,3.088,3.654,.123,35);
 d(-3.671,3.654,-.149,3.671,3.698,.149,55);
 // Three cantilevered gunwales, with a narrow ribbon of warm light.
 for(let i=0;i<3;i++){
  const a=4.31-i*.233,y=2.912+.214*i;
  for(const e of both){
   const u=e*3.114,v=e*a;
   d(Math.min(u,v),y,-.39,Math.max(u,v),y+.086,.39,41);
   d(Math.min(u,v),y+.086,.31,Math.max(u,v),y+.12,.372,18);
  }
 }
 for(const sign of both){
  const e=pen(x,.15,z,sign>0?1:3);
  const title=raised(e,sign>0?'BISCAYNE':'YACHT CLUB',0,3.051,.123,.454,.18);
  for(const g of title)for(const a of g.stock){a[6]=18;a[8]=.085;}
  d(sign*2.68-.338,3.097,.123,sign*2.68+.338,3.157,.173,55);
  d(sign*2.68-.243,3.209,.123,sign*2.68+.243,3.269,.173,55);
  d(sign*2.68-.15,3.321,.123,sign*2.68+.15,3.381,.173,55);
  const node=fit(s,e,'Raised bronze lettering',f,'trim');
  s.sign(node,sign>0?1:3,title);
 }
 // Half-disc sunrise, pierced by sky-blue horizontal bands.
 for(let i=0;i<24;i++){
  const h=(i+.5)/24,w=.87*Math.sqrt(1-h*h);
  const y=3.698+i*.035;
  d(-w,y,-.067,w,y+.035,.067,i%4===0?35:i>12?18:31);
 }
 fit(s,d,'Biscayne sunrise',f,'trim');
 for(const sign of both){
  const start=z+sign*3.3,end=sign<0?25.95:62;
  const c=pen(x,0,start);
  c(-.041,4.198,-.045,.041,5.635,.045,55);
  // Leave a sliver of daylight between neighbouring flags. Each
  // triangular linen burgee folds twice along a sagging bronze cord.
  const h=t=>5.55+.61*t-3.27*t*(1-t),span=end-start;
  for(let i=0;i<32;i++){
   const a=i/32,b=(i+1)/32,l=span*a,r=span*b;
   c(-1.7*b-.015,Math.min(h(a),h(b))-.014,Math.min(l,r),
     -1.7*a+.015,Math.max(h(a),h(b))+.014,Math.max(l,r),39);
  }
  for(let i=0;i<12;i++){
   const paint=[35,39,38,39,56,62][(i+(sign>0?1:0))%6];
   const middle=(i+.52)/12,drop=.532+.064*Math.sin(i*1.37);
   for(let k=0;k<4;k++){
    const t=k/4,y=h(middle),half=.029*(1-.915*t);
    const sway=Math.sin(2.5*i+3.7*t)*.049*t,lean=-1.7*middle-.103*t;
    const a=(middle-half)*span,b=(middle+half)*span;
    c(lean-.04+sway,y-drop*(k+1)/4,Math.min(a,b),lean+.04+sway,y-drop*k/4,Math.max(a,b),paint);
   }
  }

  fit(s,c,'Club pennants',f,'trim');
 }
}

const deck=-.175,channel=-20;
function pier(s,x,length,width,number){
 const f=s.frame('Fuel wharf '+number),d=pen(x,deck,channel);
 const a=length/2,b=width/2;
 for(const sign of both)for(const e of both){
  const u=sign*(a-.567),v=e*(b-.36);
  d(u-.182,-3.6375,v-.182,u+.182,-.28,v+.182,40);
  d.send(s,'post',f,0,0,{tag:'Guide piling',strength:10e6});
 }
 d(-a,-.28,-b,a,-.102,b,8);
 d(-a,-.102,-b,a,-.063,b,40);
 const count=Math.ceil(length/.189),pitch=length/count;
 for(let i=0;i<count;i++){
  const u=i*pitch-a;
  d(u,-.063,-b+.103,u+pitch-.0125,0,b-.103,(i+number*5)%11?9:8);
 }
 for(const e of both){
  const v=e*(b-.0515);
  d(-a,-.063,v-.0515,a,0,v+.0515,55);
 }
 const slab=d.send(s,'slab',f,1,0,{tag:'Fuel wharf deck'});slab.girder=1.1;
 for(const e of both){
  const v=e*(b+.074);
  d(-a,-.27,v-.074,a,-.087,v+.074,37);
  for(let j=0;j<3;j++){
   const q=(j-1)*(a-.81);
   d(q-.251,-.905,v-.12,q+.251,-.27,v+.12,56);
   d(q-.251,-.573,v-.128,q+.251,-.473,v+.128,31);
   d(q-.10,0,v-e*.33-.103,q+.10,.125,v-e*.33+.103,54);
   d(q-.218,.125,v-e*.33-.07,q+.218,.202,v-e*.33+.07,54);
  }
  for(let j=0;j<5;j++){
   const q=(j-2)*(a-.365)/2;
   d(q-.051,0,v-e*.218-.048,q+.051,.623,v-e*.218+.048,35);
   d(q-.077,.623,v-e*.218-.073,q+.077,.721,v-e*.218+.073,18);
   d(q-.083,.721,v-e*.218-.078,q+.083,.765,v-e*.218+.078,55);
   if(width>3||j===4)continue;
   for(let i=0;i<12;i++){
    const l=i/12,r=(i+1)/12,h=.63-.56*l*(1-l),t=.63-.56*r*(1-r);
    d(q+l*(a-.365)/2,Math.min(h,t)-.018,v-e*.218-.02,q+r*(a-.365)/2,Math.max(h,t)+.018,v-e*.218+.02,39);
   }
  }
 }
 fit(s,d,'Wharf fairleads and rope lights',f,'trim');
 return f;
}
function pump(s,x,z,side,f,colour,grade){
 const d=pen(x,deck,z,side);
 d(-.537,0,-.336,.537,.119,.336,56);
 d(-.452,.119,-.218,.452,.21,.218,54);
 d(-.397,.21,-.169,.397,.875,.169,17);
 for(const e of both){
  const u=e*.421;
  d(u-.024,.21,-.204,u+.024,.875,.204,colour);
  d(-.397,.21,e*.188-.019,.397,.875,e*.188+.019,colour);
 }
 d(-.501,.875,-.264,.501,1.482,.264,41);
 d(-.462,1.482,-.236,.462,1.566,.236,colour);
 d(-.385,.994,.264,.385,1.356,.286,56);
 letters(d,grade,-.08,1.081,.286,.026,53,1,.025);
 d(.206,1.156,.286,.303,1.261,.31,18);
 d(-.27,.565,.207,.27,.63,.23,41);
 d(-.245,.48,.207,.245,.516,.23,41);
 // A rubber hose loops down from a brass gland and up to the nozzle.
 for(let j=0;j<29;j++){
  const a=j/29,b=(j+1)/29;
  const u=t=>.49+.344*Math.sin(Math.PI*t)+.123*t;
  const v=t=>1.368-.987*Math.sin(Math.PI*t)-.495*t;
  d(Math.min(u(a),u(b))-.033,Math.min(v(a),v(b))-.032,-.051,
    Math.max(u(a),u(b))+.033,Math.max(v(a),v(b))+.032,.012,37);
 }
 d(.512,.836,-.078,.689,1.092,.056,colour);
 d(.484,1.061,-.048,.611,1.179,.014,54);
 d(.533,.895,.056,.637,1.047,.083,29);
 d(.496,1.315,-.078,.574,1.421,.04,55);
 fit(s,d,'Marine fuel pump '+grade,f);
}
function bunker(s,x,z,f){
 // Each red drum is a distinct filled vessel. A breach in one really
 // can ignite its neighbour or take the landward end of the deck out.
 const d=pen(x,deck,z);
 for(const [y,h,r,m] of [[0,.052,.321,56],[.052,.227,.303,17],[.279,.04,.319,32],
  [.319,.351,.303,17],[.67,.041,.319,32],[.711,.213,.303,17],[.924,.048,.321,56]])
  cylinder(d,0,y,0,r,h,m,12);
 cylinder(d,.151,.972,.017,.062,.042,55,8);
 d(-.12,.385,.291,.12,.599,.318,39);
 d(-.024,.454,.318,.024,.574,.34,56);
 d(-.024,.412,.318,.024,.441,.34,56);
 fit(s,d,'Marine diesel drum',f);
}
// The river landing uses the same breakable fittings and fuels as
// the yacht club. Leave the land side clear to board from the quay.
export function riverFuel(s,f,x,z){
 pump(s,x,z-1.238,3,f,33,'89');
 for(const u of [-.401,.401])for(const v of [.79,1.625])bunker(s,x+u,z+v,f);
}
function fuelWharf(s){
 // The lower dock sits just above the tide and drops in three separate
 // sections if its piles are shot away. The first tread meets the quay.
 const d=pen(-54,0,channel,3);
 d(-1.32,-.523,0,1.32,-.0125,.54,8);
 d(-1.32,-.523,.54,1.32,-.175,1.08,8);
 for(const e of both){
  const q=e*1.083;
  d(q-.067,-.013,0,q+.067,.721,.14,54);
  d(q-.067,-.175,.947,q+.067,.633,1.08,54);
  d(q-.075,.633,0,q+.075,.721,1.08,9);
 }
 fit(s,d,'Harbour steps');
 pier(s,-58.81,7.46,2.64,1);
 pier(s,-66.27,7.46,2.64,2);
 const f=pier(s,-75.5,11,7.95,3),c=pen(-75.5,deck,channel);
 for(const sign of both)for(const e of both){
  const x=sign*2.554,z=e*1.734;
  c(x-.171,0,z-.175,x+.171,.315,z+.175,56);
  c(x-.12,.315,z-.126,x+.12,3.12,z+.126,34);
  c(x-.143,2.515,z-.151,x+.143,2.655,z+.151,35);
  c(x-.161,2.979,z-.168,x+.161,3.12,z+.168,55);
 }
 for(let j=0;j<39;j++){
  const x=-3.9+j*.2,w=2.578-.777*Math.max(0,Math.abs((j-19)/19)-.747)**2*15;
  const y=3.12+.229*(1-((j-19)/19)**2);
  c(x,3.12,-w,x+.2,y+.071,w,j%2?41:62);
  c(x,y+.071,-w,x+.2,y+.124,w,35);
 }
 for(const e of both){
  const v=e*2.451;
  c(-2.91,2.708,v-.067,2.91,3.12,v+.067,35);
  c(-2.935,2.653,v-.104,2.935,2.708,v+.104,55);
  c(-2.853,2.602,v-.045,2.853,2.653,v+.045,18);
  const g=pen(-75.5,deck,channel+v,e===1?0:2);
  type(g,'FUEL',0,2.751,.067,.319,18,.18);
  for(const h of both){
   const u=h*1.852;
   for(let j=-1;j<=1;j++)
    g(u-.708,2.89+j*.088,.067,u+.708,2.944+j*.088,.1,62);
  }
  fit(s,g,'Fuel marquee',f,'trim');
 }
 fit(s,c,'Marine filling station',f,'trim');
 pump(s,-74.06,-18.32,0,f,32,'93');
 pump(s,-76.94,-21.68,2,f,35,'87');
 for(const x of [-79.58,-78.843])for(const z of [-18.35,-17.61])bunker(s,x,z,f);
 // Mooring cleat and painter to the dinghy on the northern flank.
 tender(berth(s,-118,-157.96));
 const p=pen(-78.15,deck,-23.975);
 p(-.14,0,.312,.14,.161,.433,54);
 p(-.25,.161,.331,.25,.221,.415,54);
 for(let i=0;i<16;i++){
  const a=i/16,b=(i+1)/16;
  const y=t=>.194-.213*t-.451*t*(1-t);
  p(-.022,Math.min(y(a),y(b))-.018,.37-1.173*b,.022,Math.max(y(a),y(b))+.018,.37-1.173*a,39);
 }
 fit(s,p,'Dinghy line',f);
}
// Lighted red and green channel markers bracket the fairway. The
// submerged spindle and the bell inside the open cage are both solid.
function beacon(s,x,z,red){
 const d=pen(x,lowTide,z),m=red?32:35;
 d(-.033,-2.97,-.035,.033,-.33,.035,29);
 for(const [y,r,h,paint] of [[-.33,.433,.412,56],[.082,.478,.084,37],
  [.166,.419,.242,m],[.408,.411,.092,41],[.5,.354,.091,m]]){
  cylinder(d,0,y,0,r,h,paint,9);
 }
 for(const q of both)for(const u of both){
  const a=q*.187,b=u*.187;
  d(a-.026,.591,b-.026,a+.026,1.351,b+.026,m);
 }
 d(-.254,1.351,-.254,.254,1.435,.254,m);
 d(-.039,1.19,-.033,.039,1.351,.033,54);
 cylinder(d,0,1.02,0,.108,.17,55,6);
 cylinder(d,0,.947,0,.147,.073,55,8);
 cylinder(d,0,1.435,0,.116,.231,red?52:53,8);
 cylinder(d,0,1.666,0,.146,.048,56,8);
 fit(s,d,'Channel bell');
}
export function marina(site){
 const s=shipwright(site);
 docks(berth(s,34,7,true,0));
 yachts(berth(s,34,7,true));
 for(const z of [30,43,56])gangway(s,z);
 club(s);
 fuelWharf(s);
 sails(berth(s,-33,-239));
 sails(berth(s,-184,53,false,tide,true));
 for(const [x,z] of [[-84.8,-29],[-80.7,-2],[-76.1,105],[-147.45,-107]]){
  beacon(s,x-4.12,z,true);beacon(s,x+4.12,z,false);
 }
}
