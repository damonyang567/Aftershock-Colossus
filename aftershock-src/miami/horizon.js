import {pen,cylinder} from '../solid/kit.js';
import {hash,sequence} from '../solid/matter.js';
import {sine} from '../solid/scalar.js';

// Outside the navigable water. The long view from the beach cuts across
// three waterways before meeting the inland towers. Keep the Atlantic open.
// Heights are in floors, measured on the distant window atlas's own grid.
// A negative height marks an office with an illuminated sculpted crown.
const banks=[
 [290,0,3,204,35,[[4,8,11,4,6],[10,8,16,14,5],[14,19,-26,11,7]]],
 [289,0,3,-386,34,[[6,9,4,7,9],[17,10,12,15,11],[16,19,22,-31,12]]]
];
const level=n=>.15+3.328*n;

// Waterfront terraces. The forward lip rolls further out towards one end
// of each floor. As it changes direction the glass stays on its own grid.
function condominium(d,x,z,a,b,start,floors,glass,front,r){
 const course=front?1:floors>20?3:2;
 const wing=r()<.5?-1:1,sweep=.28+.7*r(),roll=.31+.57*r();
 let y=level(start)+.20;
 for(let j=start;j<floors;j+=course){
  const k=Math.min(j+course,floors),top=level(k);
  const t=(j-start)/(floors-start),lift=t>.79?1.24:t>.62?.49:0;
  const recess=lift+sweep*t,half=a-recess,depth=b-.83*lift;
  const u=x+wing*recess*.67,l=u-half,h=u+half,v=z-depth,w=z+depth;
  const arc=roll*sine(4.13*t+.52),shelf=w+1.36+arc*.78;
  d(l,y,v,h,top-.27,w,glass);
  // Coped end steps belong to the slab. None of the narrow ledges
  // shares a horizontal surface with its neighbours.
  d(l-.56,top-.27,v-.58,h+.56,top+.20,w+.58,34);
  d(l-.16,top-.27,w+.58,h+.16,top+.20,shelf,34);
  const side=wing*(.5+arc);
  d(l+1.54+side,top-.27,shelf,h-1.54+side,top+.20,shelf+.49,34);
  y=top+.20;
 }
 return y;
}

// Three independent curtain walls meet at the lift core. The narrower
// wing stops early at a mechanical terrace, exposing the fluted return.
function office(d,x,z,a,b,start,n,glass,tall,r){
 const l=x-a,h=x+a,v=z-b,w=z+b;
 const floor=level(start)+.20;
 const low=n-Math.max(1,Math.round((n-start)*(.21+.22*r())));
 const mid=n-Math.max(1,Math.round((n-start)*.1));
 const left=x-a*(.4+.13*r()),right=x+a*(.41+.12*r());
 const trim=tall?34:r()<.49?54:28;
 const section=(lo,hi,base,front,end,material,flutes)=>{
  const t=level(end);
  d(lo,floor,base,hi,t-.29,front,material);
  d(lo,t-.29,base-.26,hi,t+.20,front+.42,trim);
  if(flutes){
   const count=Math.max(2,Math.round((hi-lo)/4.4));
   for(let i=0;i<=count;i++){
    const p=lo+.18+(hi-lo-.36)*i/count;
    d(p-.16,floor,front,p+.16,t-.29,front+.31,trim);
   }
  }
 };
 const reverse=r()<.5,side=glass===75?72:75;
 section(l,left,v+.92,w-1.1,reverse?low:mid,side,tall);
 section(left,right,v,w,n,glass,true);
 section(right,h,v+1.24,w-1.83,reverse?mid:low,side,tall);
 const sign=reverse?-1:1;
 const deck=level(low)+.2;
 const edge=x+sign*a*.73;
 d(edge-1.21,deck,z-2.81,edge+1.21,deck+1.37,z+1.6,79);
 d(edge-1.32,deck+1.37,z-2.93,edge+1.32,deck+1.54,z+1.72,77);
 return level(n)+.20;
}

// The dark tower beside the river has a full-height, uninterrupted
// concrete frame. Its diagonal members follow the skin in skyline.js,
// avoiding a stack of one-metre stair steps in the distant highlights.
function crossed(d,x,z,a,b,start,n){
 const v=z-b,w=z+b,y=level(start)+.20,top=level(n);
 d(x-a,y,v,x+a,top-.44,w,73);
 for(const e of [-1,1]){
  const u=x+e*(a-.31);
  d(u-.31,y,w,u+.31,top-.44,w+.3125,34);
  d(u-.31,y,v-.3125,u+.31,top-.44,v,34);
  const b0=z+e*(b-.94);
  const side=x+e*(a+.24);
  d(side-.24,y,b0-.74,side+.24,top-.44,b0+.74,34);
 }
 d(x-a-.58,top-.44,v-.42,x+a+.58,top+.2,w+.42,34);
 // Two return walls enclose an open observation terrace under the fin.
 for(const e of [-1,1]){
  const u=x+e*(a-1.22);
  d(u-.33,top+.2,v+.69,u+.33,top+4.76,w-.69,34);
 }
 d(x-a+.58,top+4.76,v+.32,x+a-.58,top+5.22,w-.32,34);
 return top+5.22;
}

// The atrium sits high above a narrow plinth, with several stepped
// shoulders. A deep re-entrant corner is legible from across the bay.
function terraces(d,x,z,a,b,start,n,glass,mirror){
 const y=level(start)+.2,cap=level(n)+.2;
 const t=x+mirror*1.52;
 for(const side of [-1,1]){
  const l=side<0?x-a:t,h=side<0?t:x+a;
  const step=side===mirror?4:3,front=z+b-(side===mirror?1.8:0.);
  let base=y;
  for(let j=0;j<step;j++){
   const top=cap-(step-j-1)*(side===mirror?9.984:13.312);
   const lo=l+(side<0?j*1.67:0.),hi=h-(side>0?j*1.67:0.);
   const w=front-j*1.22,v=z-b+j*.49;
   d(lo,base,v,hi,top-.39,w,j===0&&side===mirror?75:glass);
   d(lo,top-.39,v-.18,hi,top,w+.63,34);
   const pier=side>0?hi-.57:lo+.57;
   d(pier-.29,base,w,pier+.29,top-.39,w+.3,34);
   if(j!==step-1)d(lo+.41,top,w-.92,hi-.41,top+.36,w+.18,35);
   base=top;
  }
 }
 return cap;
}

// Broad hotel shoulders take two steps up to a high central fin. Low
// hotels along the inlets get a continuous blade of lit opal at night.
function hotel(d,x,z,a,b,start,n,glass,r){
 const y=level(start)+.2;
 const cut=n>6?2:1;
 const high=level(n),low=level(n-cut);
 const stone=r()<.48?68:70,paint=r()<.48?27:51;
 const v=z-b,w=z+b;
 const half=a*(.36+.18*r());
 for(const side of [-1,1]){
  const l=side>0?x+half:x-a,h=side>0?x+a:x-half;
  d(l,y,v+.65,h,low-.37,w-.45,stone);
  d(l,low-.37,v+.31,h,low+.04,w+.11,34);
  d(l,low+.04,v+.49,h,low+.22,w-.12,paint);
  const edge=side>0?h-.48:l+.48;
  d(edge-.22,y,w-.45,edge+.22,low-.37,w-.05,34);
  if(side===1&&n>=5&&b>=10){
   // The pool deck is on the lower shoulder, clear of the glass fin.
   const u=l+.62,U=h-.74,p=low+.22;
   d(u,p,z-5.4,U,p+.31,z+5.4,28);
   d(u+.23,p+.31,z-5.17,U-.23,p+.38,z+5.17,62);
   for(let i=0;i<3;i++){
    const x=u+.23+.8*i;
    d(x,p,z+6.2,x+.62,p+.29,z+8.2,i===1?38:34);
   }
  }
 }
 d(x-half,y,v,x+half,high-.25,w,glass);
 d(x-half,high-.25,v-.22,x+half,high+.20,w+.27,34);
 const wings=n%3===0?1:0;
 const offset=wings?0:n%2?.63*half:-.61*half;
 for(let i=-wings;i<=wings;i++){
  const u=x+offset+i*.84;
  const end=high+2.03-Math.abs(i)*.71;
  d(u-.27,y,w+.27,u+.27,end,w+.71,paint);
  d(u-.27,y,w,u+.27,high-.25,w+.27,paint);
  d(u-.11,y+.62,w+.71,u+.11,end-.32,w+.83,i?34:18);
 }
 return high+.20;
}

function plantRoom(d,x,z,a,b,y,crown,r){
 const half=Math.min(.323*a,3.36),deep=b*(.25+.14*r());
 const h=y+(crown?5.18:1.42+1.73*r());
 d(x-half,y,z-deep,x+half,h,z+deep,79);
 d(x-half-.15,h,z-deep-.15,x+half+.15,h+.21,z+deep+.15,77);
 d(x-half*.76,y+.27,z+deep,x+half*.76,h-.2,z+deep+.115,80);
 if(crown===38){
  // One beacon, the seamark looking back from the islands.
  let foot=h+.21;
  for(let j=0;j<4;j++){
   const reach=Math.min(half,deep)*(1.-.164*j);
   const rise=j===0?3.25:1.18;
   d(x-reach,foot,z-reach,x+reach,foot+rise,z+reach,j===0?80:j===1?50:34);
   foot+=rise;
  }
  d(x-.39,foot,z-.39,x+.39,foot+3.02,z+.39,54);
  d(x-.16,foot+3.02,z-.16,x+.16,foot+9.38,z+.16,36);
  d(x-.24,foot+9.38,z-.24,x+.24,foot+9.88,z+.24,52);
 }else if(crown){
  // A short mechanical lantern cut through by a warm narrow strip.
  const k=half*.85,f=deep*.87;
  d(x-k,h+.21,z-f,x+k,h+.44,z+f,50);
  d(x-k,h+.44,z-f,x+k,h+1.46,z+f,54);
 }else if(r()<.26){
  const u=x+half*.49;
  d(u-.115,h+.21,z-.115,u+.115,h+4.61,z+.115,36);
  d(u-.63,h+4.61,z-.082,u+.63,h+4.78,z+.082,54);
 }
}

// The two long parcels on the mainland accommodate a hotel courtyard
// over the arcade. Their deep loggias face opposite ends of the quay.
// Keep the continuous, narrower corner of glass visible between them.
function bayHotel(d,x,z,a,b,start,n,glass){
 const turn=n===19?1:-1;
 const v=z-b,w=z+b,roof=level(n)+.2;
 const left=x-a,right=x+a;
 const edge=x+turn*a*.31;
 const pier=turn>0?right-.53:left+.53;
 const wing=turn>0?left:right;
 const ground=level(start)+.2;
 const end=level(n-(n===19?4:2))+.2;
 const light=glass===75?72:75;
 // A set-back window wall on the shorter wing exposes the return.
 const l=Math.min(wing,edge),h=Math.max(wing,edge);
 const outer=turn>0?edge:left,inner=turn>0?right:edge;
 d(outer,ground,v,inner,roof-.46,w,light);
 d(pier-.365,ground,w,pier+.365,roof-.46,w+.7,34);
 d(outer,roof-.46,v-.27,inner,roof,w+.93,34);
 let y=ground;
 for(let i=start+2;i<n;i+=2){
  const t=Math.min(end,level(i)+.2);
  const step=(t-ground)/(end-ground);
  const side=turn*step*step*3.22;
  const a0=l+Math.max(0,side),a1=h+Math.min(0,side);
  const f=w-2.25+1.27*sine(4.32*step);
  d(a0,y,v+.71,a1,t-.38,f,glass);
  d(a0,t-.38,v+.47,a1,t,f+1.26,34);
  d(a0+.68,t-.38,f+1.26,a1-.68,t,f+1.87,34);
  if(t===end)break;
  y=t;
 }
 const k=edge-turn*3.44;
 d(k-2.27,end,z-4.19,k+2.27,end+3.22,z+3.57,74);
 d(k-2.41,end+3.22,z-4.31,k+2.41,end+3.73,z+4.02,34);
 const fin=pier-turn*1.88;
 d(fin-.23,ground,w,fin+.23,roof-.46,w+.51,34);
 d(fin-.23,roof,w-.54,fin+.23,roof+3.86,w+.51,34);
 d(Math.min(pier,fin)-.43,roof+3.86,w-.76,Math.max(pier,fin)+.43,roof+4.27,w+.87,34);
 return roof;
}
// The hotel at the inlet has an exposed slot between the pale service
// spine and its glazed crown. The lower wing steps away from the water
// at each garden deck, leaving deep returns behind the ivory slab ends.
function inlet(d,x,z,a,b,start,n){
 const base=level(start)+.2,roof=level(n)+.2;
 const l=x-a,v=z-b,w=z+b,mid=x+a*.06;
 const shoulder=level(n-3)+.2;
 d(l,base,v,mid,shoulder-.36,w-1.45,72);
 d(l-.21,shoulder-.36,v-.27,mid,shoulder,w-.59,34);
 d(l+.16,base,w-1.45,l+.85,shoulder-.36,w-.77,69);
 d(mid-1.17,base,w-1.45,mid-.49,shoulder-.36,w-.77,69);
 d(l+.16,shoulder,w-1.83,l+.85,roof+1.27,w-.77,69);
 d(l+2.86,shoulder,v+1.14,mid,roof-.54,w-2.87,75);
 d(l+2.41,roof-.54,v+.73,mid+.39,roof,w-2.33,34);
 let low=base;
 for(let i=0;i<4;i++){
  const top=level(n-12+i*3)+.2,h=x+a-1.91*i;
  const face=w+.32-1.09*i;
  d(mid,low,v+1.43,h,top-.42,face,74);
  d(mid,top-.42,v+1.06,h+.47,top,face+.81,34);
  d(h-.67,low,face,h-.18,top-.42,face+.43,69);
  low=top;
 }
 return roof;
}
function building(d,x,z,a,b,storeys,front,r,quay){
 const n=Math.abs(storeys),spire=storeys<0;
 const start=n<7?1:n<16?2:3;
 const bottom=level(start);
 // An arcade forms a shared base. No transparent panels or separate
 // interior objects go into the skyline packet.
 d(x-a-.62,.15,z-b-.62,x+a+.62,bottom-.35,z+b+.62,front?68:74);
 d(x-a-.87,bottom-.35,z-b-.87,x+a+.87,bottom+.20,z+b+.87,34);
 if(front){
  // The nearest faces are visible from the last playable quay.
  const w=z+b+.62;
  d(x-a*.67,2.56,w,x+a*.67,2.86,w+1.33,34);
  d(x-a*.63,2.47,w+1.14,x+a*.63,2.56,w+1.29,18);
  for(const side of [-1,1]){
   const u=x+side*a*.57;
   d(u-.114,.15,w+.76,u+.114,2.56,w+1.01,55);
  }
 }
 const glass=[72,75,74,75,73][Math.floor(r()*5)];
 // Reserve the full-height bronze module for the crossed frame.
 const skin=glass===73&&n>20?72:glass;
 const hotelBay=quay&&front&&(n===19||n===15);
 const point=!quay&&n===23;
 const top=hotelBay?bayHotel(d,x,z,a,b,start,n,skin):
  point?inlet(d,x,z,a,b,start,n):
  n===32?crossed(d,x,z,a,b,start,n):
  n===29||n===26&&!spire||n===27?terraces(d,x,z,a,b,start,n,skin,n===29?-1:1):
  n<7||n<11&&r()<.42?hotel(d,x,z,a,b,start,n,skin,r):
  !spire&&n<32&&r()<(front?.77:.28)?condominium(d,x,z,a,b,start,n,skin,front,r):
  office(d,x,z,a,b,start,n,skin,spire,r);
 if(hotelBay)plantRoom(d,x+(n===19?1:-1)*a*.65,z,a*.67,b,top,0,r);
 else if(point)plantRoom(d,x-a*.37,z,a*.66,b,top,0,r);
 else plantRoom(d,x,z,a,b,top,spire&&n!==32?n:0,r);
 // A folded roof catches the light from either side of the channel.
 // A second, low wind screen keeps a different profile in silhouette.
 if(n===44||n===35){
  const high=n===44,span=a*.387,count=high?16:11;
  for(let i=0;i<count;i++){
   const u=x-span+span*2*i/count,U=x-span+span*2*(i+1)/count;
   const t=high?i/(count-1):1-i/(count-1);
   for(const hand of [-1,1]){
    const v=z+hand*(b-.54);
    const rise=top+1.5+(hand>0?t:1.-t)*(high?10.6:5.8);
    d(u,top,v-.45,U,rise,v+.45,hand>0?75:72);
    d(u,rise,v-.45,U,rise+.54,v+.45,high?34:50);
   }
  }
 }
}

// Stagger the seawall segments into shallow coves. The light aggregate
// beach and the tidal toe both end under the ocean plane. A single far
// foliage record shades a whole tree crown in the engine's canopy pass.
function shore(d,start,pitch,count,seed,r){
 // Wider coves on the industrial mainland. Their taller clumps free
 // individual crowns for the densely planted eastern point.
 const per=seed===-271||seed===231?4:5;
 for(let i=0;i<count*per;i++){
  const l=start+pitch*i/per,h=start+pitch*(i+1)/per;
  const edge=.13+3.78*sine(i*.31+seed)+1.59*sine(i*.62-seed);
  d(l,-2.1,-8,h,.15,edge,3);
  d(l,-2.1,edge,h,.17,edge+.44,28);
  d(l,-2.1,edge+.44,h,-.31,edge+1.44,44);
  d(l,-2.1,edge+1.44,h,-.66,edge+2.41,44);
  d(l,-2.1,edge+2.41,h,-1.09,edge+3.19,16);
  const u=(l+h)*.5+(r()-.5)*1.36,v=(edge-8)*.5;
  if(i%3===1){
   const k=l+.44;
   d(k-.112,.15,-7.66,k+.112,4.13,-7.435,35);
   d(k-.31,4.13,-7.86,k+.31,4.26,-7.24,54);
   d(k-.21,4.26,-7.76,k+.21,4.73,-7.34,18);
   d(k-.31,4.73,-7.86,k+.31,4.88,-7.24,35);
  }
  if(i%11===5){
   d(u-1.11,.17,edge+.02,u+1.11,.37,edge+5.12,8);
   for(const side of [-1,1]){
    const p=u+side*.95;
    d(p-.14,-1.68,edge+4.72,p+.14,.17,edge+5.02,40);
    d(p-.14,.37,edge+4.72,p+.14,.82,edge+5.02,40);
   }
  }else{
   const palm=i%4===1||i%9===0,top=palm?6+4*r():2.56+4*r();
   const width=(palm?2.84:2.34+r()*1.04)*(per===4?1.26:1);
   const foot=top-(palm?2.23:top*.82);
   d(u-.168,.15,v-.168,u+.168,foot+.39,v+.168,15);
   d(u-width,foot,v-width,u+width,top,v+width,14);
  }
 }
}

// The mid-rise residential fabric behind the promenade. Alternate
// shadowed notches and offset penthouses instead of giving every
// inland hotel a symmetrical shoulder, an antenna and a pool.
function gallery(d,x,z,a,b,n,r){
 const wing=r()>.5?1:-1;
 const tone=r()>.5?72:75,low=level(Math.max(2,n-2)),top=level(n);
 const l=x-a,h=x+a,v=z-b,w=z+b;
 const left=wing>0?l:x-a*.47,right=wing>0?x+a*.47:h;
 const pier=wing>0?l+.34:h-.34;
 const base=level(1);
 d(l-.6,.15,v-.4,h+.6,base,w+.4,68);
 d(l-.81,base,v-.6,h+.81,base+.24,w+.78,34);
 d(left,base+.24,v,right,top,w,tone);
 d(left-.31,top,v-.28,right+.31,top+.45,w+.64,34);
 d(pier-.28,base+.24,w,pier+.28,top,w+.54,34);
 const u=wing>0?right:l,U=wing>0?h:left;
 d(u,base+.24,v+2.32,U,low,w-1.35,74);
 d(u,low,v+2.07,U,low+.42,w-.71,34);
 const cap=x-wing*(.19+.23*r())*a;
 d(cap-2.76,top+.45,z-3.12,cap+2.76,top+1.93+r()*2.33,z+3.12,79);
}
function bank(s,x,z,side,start,pitch,rows,frontage){
 const d=pen(x,0,z,side),r=sequence(50371+x*17+z*113);
 const count=rows[0].length,end=start+pitch*count;
 shore(d,start,pitch,count,x+z,r);
 for(let j=0;j<rows.length;j++){
  const front=-8-37*j,back=front-37;
  d(start,-2.10,front-6,end,.04,front,4);
  d(start,-2.10,back,end,.15,front-6,21);
  let boundary=start;
  for(let i=0;i<count;i++){
   const mid=start+pitch*(i+.5);
   const lot=sequence(273247+x*61+z*139+start*907+j*35117+i*7937);
   // Broad resort plinths on the beach, slimmer through-apartments
   // inland. The long street face keeps its full width on both.
   let a=pitch*(.286+.098*lot()),b=(8.83+2.91*lot())*(j===0?1:.866);
   const space=pitch*.5-a-1.12;
   let u=mid+space*(.47*(j===1?1:-1)+.98*(lot()-.5));
   let v=front-21.5+3.36*(lot()-.5);
   if(frontage){
    // Long and short leases do not line up across the next avenue.
    // Independent setbacks keep the shafts in different sun planes.
    const width=frontage[j][i],key=x+z*17+j;
    a=Math.max(9.46,width*(.337+.092*hash(key,i,31)));
    b=9.53+3.61*hash(key,i,82);
    u=boundary+a+1.01+(width-2*a-2.02)*hash(key,i,51);
    v=back+b+1.12+(27.21-2*b)*hash(key,i,73);
    boundary+=width;
   }
   const n=rows[j][i];
   if(j>0&&n>0&&n<20&&(n<10||(i+j)%3===0))gallery(d,u,v,a,b,n,lot);
   else building(d,u,v,a,b,n,j===0,lot,side===1);
  }
 }
 s.far.push(...d.take());
}

function lightStation(s){
 const d=pen(352,0,111);
 for(let i=-14;i<14;i++){
  const middle=.5*(2*i+1)/14;
  const radius=Math.sqrt(1-middle*middle)*(20.3+2.71*sine(i*.63));
  const u=4.91*middle,z=i*2;
  d(u-radius,-2.1,z,u+radius,.6,z+2,3);
  for(const side of [-1,1]){
   const edge=u+side*radius;
   d(edge-1.94+side*1.94,-2.1,z,edge+1.94+side*1.94,.17,z+2,44);
   const low=edge+side*4.77;
   d(low-.89,-2.1,z,low+.89,-.48,z+2,44);
   if(i%4===1){
    d(edge-2.66,.42,z-1.1,edge+2.66,2.2+1.25*side*sine(i*7.31),z+3.6,14);
   }
  }
 }
 cylinder(d,0,.6,0,5.72,.62,28,15);
 cylinder(d,0,1.22,0,4.58,3.16,68,15);
 cylinder(d,0,4.38,0,4.72,.33,28,15);
 let y=4.71;
 for(let i=0;i<20;i++){
  const radius=4.33-i*.109;
  cylinder(d,0,y,0,radius,1.18,34,13);
  if(i%4===1){
   d(-.259,y+.21,-radius-.103,.259,y+.98,-radius,29);
   d(-.35,y+.10,-radius-.161,.35,y+.21,-radius,28);
  }
  y+=1.18;
 }
 cylinder(d,0,y,0,2.75,.35,29,15);
 cylinder(d,0,y+.35,0,3.24,.31,29,17);
 cylinder(d,0,y+.66,0,1.72,.77,29,13);
 cylinder(d,0,y+1.43,0,1.68,1.98,18,13);
 for(const k of [-1,1])for(const h of [-1,1]){
  const u=k*1.35,v=h*1.35;
  d(u-.1,y+.66,v-.1,u+.1,y+3.41,v+.1,29);
 }
 cylinder(d,0,y+3.41,0,2.11,.32,29,13);
 for(let i=0;i<5;i++)cylinder(d,0,y+3.73+i*.24,0,1.87-i*.344,.24,29,11);
 d(-.102,y+4.93,-.102,.102,y+6.61,.102,55);
 s.far.push(...d.take());
}
export function horizon(s){
 s.far=[];
 for(const data of banks)bank(s,...data);
 lightStation(s);
}
