// Sweet Hollow Country Club. Local +Z faces the arrival walk. The terrace
// leads east to the grandstand, looking north down the length of the court.
import {pen,stock,gauges,cylinder,letters,bench} from '../../solid/kit.js';
import {cell,S,dims,merge} from '../../solid/runs.js';
import {doubleHungWindow,venetianBlinds} from '../../solid/windowKit.js';
import {pitchedRoof} from './pitchedRoof.js';
import {coastalPrint,houseplant,coffeeTable,coffeeCup} from './interiorDetails.js';

const signs=[-1,1],floor=[.6,4.8,8.8],soffit=[4.45,8.5];
// Twin columns flank each side of the arrival stair. Their girders run
// back to the service aisle, leaving the middle of the lounge open.
const porch=[-13.65,-5,-2.8,2.8,5,13.65],upper=[-11.075,-8,-1.6,1.6,8,11.075];
const rows=[[-9.3,-4.125,9.3],[-6.675,-1.3,6.675]];
const well=1.45,foot=3.6,tread=.3,rise=.175;
const courtX=21.75,courtZ=-2.5,standZ=15;
// Effective compressive strength at the joint (MPa), sized once for the
// furnished building's plate reactions. Rows run north to south, values
// from the outside in. They stay fixed as a breach redistributes load.
const bearings=[
 [[.7,.73,.75],[1.2,1.85,1.88],[1.25,1.29,1.33]],
 [[.58,1.12,1.91],[1.36,2.17,2.80],[.86,1.55,2.41]]
];
const meets=(a,b)=>a[0]<b[3]&&a[3]>b[0]&&a[1]<b[4]&&a[4]>b[1]&&a[2]<b[5]&&a[5]>b[2];

// The same socket grid numbers the diaphragms, their windows and the
// objects that fall with each bay. Trim returns against earlier stock,
// including the timber behind the clapboards and the stair trimmers.
function site(s,name,x,z,stand=false){
 const f=s.frame(name);
 f.x=cell(x)*S;f.z=cell(z)*S;f.fitted=true;
 const at=(u=0,y=0,v=0,side=0)=>pen(f.x+u,y,f.z+v,side);
 function bay(x,z,l){
  if(stand)return x< -1.65?0:x<1.65?1:2;
  const xs=l?upper:porch;
  let i=0;
  while(i<4&&x>=xs[i+1])i++;
  return i+(z>=rows[l][1]?5:0);
 }
 function fit(d,kind,l,tag){
  const runs=gauges(d.take(),kind);
  if(!runs.length)return;
  const b=dims(runs),cuts=[];
  for(const n of f.nodes)if(meets(n.bounds,b)){
   // peek() returns borrowed rows. Only the six bounds cut a mitre.
   for(const a of n.peek())if(meets(a,b))cuts.push(a.slice(0,6));
  }
  const id=bay((b[0]+b[3])*S/2-f.x,(b[2]+b[5])*S/2-f.z,Math.min(1,l));
  return s.add(kind,merge(stock(runs,cuts)),f,l,{tag,bay:id});
 }
 return {s,f,at,bay,fit};
}

function grounds({s,at}){
 const d=at(),existing=[];
 // The court's original turf stops part-way across this lot. Leave the
 // existing grade in place and close the gap south to the estate lawn.
 const pad=d(-18.5,-1.875,-17,29,.15,33,3);
 d.take();
 for(const n of s.nodes)if(n.kind==='road'&&meets(n.bounds,pad)){
  for(const a of n.peek())if(meets(a,pad))existing.push(a.slice(0,6));
 }
 function pave(runs,tag){
  if(runs.length)s.add('road',merge(runs),null,0,{pinned:true,tag}).paving=true;
 }
 for(const [x,z,X,Z] of [[-18.5,-17,5,2],[5,-17,29,2],[-18.5,2,5,22],[5,2,29,22],[-10,22,11,33]]){
  d(x,-1.875,z,X,-1.5375,Z,1);
  d(x,-1.5375,z,X,-.0875,Z,2);
  d(x,-.0875,z,X,.15,Z,3);
  pave(stock(d.take(),existing),'Club lawn');
 }
 d(-2,.15,18,2,.2,33,44);
 for(const k of signs)d(2*k-.0875,.15,18,2*k+.0875,.225,33,20);
 d(-18.5,.15,19,25,.2,21,44);
 d(19.75,.15,17.5,23.75,.2,19,21);
 pave(stock(d.take()),'Gravel arrival walk');
 // Stone perimeter, thin brick string and staggered limestone flags.
 d(-13.5,.15,9.9,13.5,.25,18,5);
 d(-13.5,.25,9.9,13.5,.3,18,28);
 for(const x of [-13.5,13.3])d(x,.3,9.9,x+.2,.325,18,26);
 for(const z of [10,17.675])d(-13.3,.3,z,13.3,.325,z+.2,26);
 for(let j=0;j<8;j++){
  const z=10.2+j*.925;
  for(let x=-13.3;x<13.29;){
   const X=Math.min(13.3,x+(x===-13.3&&j%2?.95:1.9));
   d(x,.3,z,X-.0125,.325,z+.9125,(j+Math.round(x))%5?21:28);x=X;
  }
 }
 pave(d.take(),'Flagstone dining terrace');
}

function steps({at,fit},side,x,z,r,base,top,n){
 const d=at(x,base,z,side);
 for(let j=0;j<n;j++){
  const h=(top-base)*(1-j/n),v=j*.375,w=r+j*.1625;
  d(-w,0,v,w,h-.05,v+.375,51);
  d(-w,h-.05,v,w,h,v+.375,28);
 }
 fit(d,'stair',0,'Limestone veranda steps');
}

// Turned, load-bearing drums. The plinth and abacus meet real slab
// stock. The minimum cross-section is in the neck below the capital.
function column(d,h,r,portico=false){
 const block=(u,b,t,m)=>d(-u,b,-u,u,t,u,m);
 // Expose real brick and heartwood if a shot strips the white casing.
 block(r,0,.35,7);block(r*.55,.35,h-.2,8);
 block(r+.1625,0,.1375,28);
 if(portico){
  block(r+.1375,.1375,.2,51);block(r+.1125,.2,.35,28);
 }else block(r+.1125,.1375,.35,41);
 block(r+.1375,.35,.4125,28);
 // Turn successive sections from one profile. The beads replace the
 // casing at that height, so there is no hidden second skin to fracture.
 const turn=(b,t,extra,m)=>cylinder(d,0,b,0,r+extra,t-b,m,16);
 if(portico)turn(.4125,.4625,.1,51);
 turn(portico?.4625:.4125,.5,.0625,41);
 turn(.5,.5625,.025,28);
 turn(.5625,portico?h-.55:h-.475,0,41);
 if(portico){
  turn(h-.55,h-.5125,.025,28);
  turn(h-.5125,h-.475,0,41);
 }
 turn(h-.475,h-.4,.0375,28);
 turn(h-.4,h-.325,0,41);
 turn(h-.325,portico?h-.2625:h-.2,.0875,41);
 if(portico)turn(h-.2625,h-.2,.1125,28);
 block(r+.1125,h-.2,h-.125,28);
 if(portico){
  block(r+.1375,h-.125,h-.0875,51);block(r+.1875,h-.0875,h,28);
 }else block(r+.1625,h-.125,h,41);
}

function structure({s,f,at,bay},l){
 const xs=l?upper:porch,zs=rows[l],y=floor[l],h=soffit[l]-y;
 for(let j=0;j<3;j++)for(let i=0;i<6;i++){
  const x=xs[i],z=zs[j],d=at(x,y,z);
  const outside=i===0||i===5||j!==1;
  if(!l&&outside)column(d,h,.2625,j===2);
  else{
   const r=l?.125:.1875;
   // The two long counter girders bear on boxed steel sections.
   if(!l&&Math.abs(x)===5){
    d(-.1125,0,-.125,.1125,h,-.1,11);d(-.1125,0,.1,.1125,h,.125,11);
    d(-.0125,0,-.1,.0125,h,.1,11);
   }
   if(l)d(-.1,0,-.1,.1,h,.1,8);
   d(-r,0,-r,r,h,r,l?41:8);
   if(!outside)for(const [a,b,w,m] of [[0,.2,r+.0625,40],[.2,.275,r+.0875,9],
    [h-.25,h-.125,r+.05,9],[h-.125,h,r+.1125,40]])
    d(-w,a,-w,w,b,w,m);
  }
  const strength=bearings[l][j][Math.min(i,5-i)]*1e6;
  s.add('post',merge(stock(d.take())),f,l,{bay:bay(x,z,l),strength,
   tag:!l&&outside?'Veranda column':l?'Banquet hall timber post':'Club room oak pier'});
 }
 const span=l?11.875:14.25,depth=l?7.375:9.9;
 for(let j=0;j<2;j++)for(let i=0;i<5;i++){
  const x=i?xs[i]:-span,X=i===4?span:xs[i+1],z=j?zs[1]:-depth,Z=j?depth:zs[1];
  const id=5*j+i,d=at();
  if(!l){
   d(x,.15,z,X,.525,Z,20)[8]=.38;
   d(x,.525,z,X,.6,Z,9);
   d.send(s,'slab',f,0,id,{tag:'Granite footings and oak boards'});
  }
  const a=soffit[l],b=floor[l+1];
  function deck(u,v,U,V){
   if(u>=U||v>=V)return;
   d(u,a,v,U,a+.025,V,12);
   d(u,a+.025,v,U,b-.05,V,8)[8]=.36;
   d(u,b-.05,v,U,b,V,l?8:9);
  }
  if(!l&&i===2){
   deck(x,z,-well,Z);deck(well,z,X,Z);
   deck(-well,z,well,Math.min(Z,-foot));deck(-well,Math.max(z,foot),well,Z);
  }else deck(x,z,X,Z);
  const slab=d.send(s,'slab',f,l+1,id,{tag:l?'Attic ties and soffit':i===2?'Open stairwell':'Banquet floor and veranda'});
  // Count the timber web below the deck, excluding the applied casing.
  slab.girder=l?.45:.5;
 }
}

function ceiling({at,fit},l){
 const xs=l?upper:porch,zs=rows[l],y=soffit[l];
 for(const x of xs){
  const d=at(x,y,0),r=l?.1:.15;
  for(let j=0;j<2;j++){
   const z=zs[j],Z=zs[j+1];
   d(-r,-.15,z,r,0,Z,8);
   if(!l)d(-.0875,-.25,z,.0875,-.15,Z,11)[8]=.125;
   d(-r-.025,l?-.15:-.25,z,r+.025,-.1,Z,41);
   fit(d,'beam',l+1,'Cased carrying girder');
  }
 }
 for(const z of zs)for(let i=0;i<5;i++){
  const d=at(0,y,z);
  if(!l&&z===zs[1]&&i===2)continue;
  d(xs[i],-.15,-.1125,xs[i+1],0,.1125,41);
  d(xs[i],-.175,-.1375,xs[i+1],-.15,.1375,9);
  fit(d,'beam',l+1,'Oak ceiling coffer');
 }
}

// Raised panels frame a clear opening. The glazed transom and each pair
// of folded leaves stop outside the walking line, even at the handles.
function entry(d,r){
 for(const k of signs){
  const u=k*r;
  d(u-.075,0,-.2625,u+.075,2.85,.0875,41);
  d(u-.1375,0,-.275,u+.1375,.225,.1,28);
  d(u-.15,2.55,-.2875,u+.15,2.675,.125,28);
  const leaf=(x,b,z,X,t,Z,m)=>k<0?d(-X,b,z,-x,t,Z,m):d(x,b,z,X,t,Z,m);
  leaf(r-.15,0,-1.25,r-.075,2.5125,-.125,35);
  for(let j=0;j<3;j++){
   const y=.125+j*.8;
   leaf(r-.175,y,-1.15,r-.15,y+.65,-.325,40);
   leaf(r-.1875,y+.05,-1.1,r-.175,y+.6,-.375,60);
  }
  leaf(r-.2625,.975,-1.1875,r-.15,1.0625,-1.1,55);
 }
 d(-r,2.5125,-.25,r,2.625,.1,41);
 d(-r,2.625,-.1125,r,2.95,-.0875,10);
 for(let j=-2;j<=2;j++)d(j*.4-.025,2.625,-.0875,j*.4+.025,2.95,.0125,41);
 venetianBlinds(d,.075-r,2.625,r-.075,2.95,-.1125,.075,{lift:.45,tilt:.1},41,35);
 d(-r-.1625,2.95,-.275,r+.1625,3.05,.15,41);
 d(-r-.225,3.05,-.3,r+.225,3.125,.2,28);
}

function facade({at,fit},l,side){
 const long=side%2===0,k=side<2?1:-1,n=long?3:2;
 const w=long?3.2:2.625,h=soffit[l]-floor[l];
 for(let i=-n;i<=n;i++){
  const x=long?i*w:k*11.2,z=long?k*6.8:i*w,d=at(x,floor[l],z,side);
  const door=!i&&(long||!l),r=door?1.275:.775,low=door?0:.7,top=door?3.05:2.975;
  const half=w/2;
  function panel(a,b,A,B){
   if(a>=A||b>=B)return;
   d(a,b,-.25,A,B,-.225,l?12:40);
   d(a,b,-.225,A,B,-.0375,8)[8]=.28;
   d(a,b,-.0375,A,B,0,41);
   // Each exposed butt casts a slim shadow on the white lap below.
   for(let j=1;j*.1875<B;j++){
    const y=j*.1875;
    if(y>=b)d(a,y,0,A,Math.min(B,y+.0375),.025,41);
   }
  }
  panel(-half,0,-r,h);panel(r,0,half,h);
  panel(-r,0,r,low);panel(-r,top,r,h);
  for(const [a,b] of door?[[-half,-r],[r,half]]:[[-half,half]]){
   d(a,0,-.2875,b,.15,-.25,40);
   d(a,0,0,b,.1375,.0625,41);
   if(!l){
    d(a,.525,-.3,b,.6,-.25,9);
    for(let u=a+.025;u<b-.0625;u+=.6)d(u,.15,-.275,u+.05,.525,-.25,8);
   }
  }
  d(-half,h-.15,-.3375,half,h,-.25,41);
  d(-half,h-.175,0,half,h,.0875,41);
  fit(d,'wall',l,'White clapboard and wainscot');
  if(door){
   entry(d,r);
   fit(d,'sash',l,'Open French doors and transom');
  }else{
   doubleHungWindow(d,-r,low,r,top,0,1,{casingMat:41,headerMat:41,sillMat:41,
    dressing:'blinds',openRatio:.38+((i+3+side+l*2)%5)*.09,tilt:(i+l)%2?.1:-.34});
   fit(d,'sash',l,'Divided lights and Venetian blinds');
   for(const a of [-r-.4375,r+.075]){
    d(a,low,.025,a+.3625,top,.0875,35);
    for(const y of [low+.075,1.875]){
     d(a+.05,y,.0875,a+.3125,y+1,.1125,60);
     for(let j=0;j<6;j++)d(a+.05,y+j*.1625,.1125,a+.3125,y+j*.1625+.0375,.1375,35);
    }
   }
   d(-r-.1125,top,.025,r+.1125,top+.1,.125,41);
   d(-r-.1375,top+.1,0,r+.1375,top+.15,.1625,28);
   fit(d,'trim',l,'Louvred bottle-green shutters');
  }
 }
}

function rail(d,a,b,white){
 const m=white?41:40,n=Math.ceil((b-a)/.225);
 d(a,0,-.075,b,.1,.075,m);d(a,.9,-.0875,b,.9875,.0875,m);
 d(a,.9875,-.1,b,1.025,.1,white?35:9);
 for(let i=0;i<=n;i++){
  const x=a+.075+(b-a-.15)*i/n,r=i===0||i===n?.075:.025;
  d(x-r,.1,-r,x+r,.9,r,r>.05?m:white?41:29);
  if(r>.05){
   d(x-.0875,1.025,-.0875,x+.0875,1.1,.0875,m);
   d(x-.0625,1.1,-.0625,x+.0625,1.1625,.0625,55);
  }
 }
}

function balcony({at,fit}){
 for(let side=0;side<4;side++){
  const k=side<2?1:-1,long=!(side%2),w=long?14.25:9.9;
  const d=at(long?0:k*14.25,floor[1],long?k*9.9:0,side);
  const spans=long?5:4;
  for(let j=0;j<spans;j++){
   const a=-w+2*w*j/spans,b=-w+2*w*(j+1)/spans;
   d(a,-.4375,-.2625,b,-.0625,.075,41);
   d(a,-.125,.075,b,-.05,.15,28);
   d(a,-.05,0,b,0,.1375,35);
   for(let x=a+.075;x<b-.15;x+=.325)d(x,-.2625,.075,x+.125,-.125,.1375,41);
   rail(d,a,b,true);
   fit(d,'trim',1,'Veranda dentils and gallery balustrade');
  }
 }
 // Set the seats against the side rails. The full length of each
 // gallery retains a clear lane between the furniture and the shutters.
 for(const k of signs)for(const z of [-4.875,4.875]){
  const d=at(k*13.65,4.8,z,k<0?1:3);
  bench(d,0,0,0,2.25);
  fit(d,'furniture',1,'Gallery bench overlooking the grounds');
 }
}

// pitchedRoof records a slateProfile for every set of horizontal bands.
// The four faces are thin shells sharing hip lines. An end pitch fits
// between the two long pitches, without a solid pyramid of hidden mass.
function hip(q,y,rx,rz,h,n,t,level,tag,m=43){
 const {band,send}=pitchedRoof(q),run=rz-t;
 for(const k of signs){
  const long=(x,z)=>[-x,k>0?z-t:-z,x,k>0?z:t-z];
  const end=(x,z)=>[k>0?x-t:-x,t-z,k>0?x:t-x,z-t];
  for(const edge of [long,end]){
   band(y,y+h,n,edge(rx,rz),edge(rx-run,t),m,.14);
   const x=edge===end?k*rx:0,z=edge===long?k*rz:0;
   send('roof',level,q.bay(x,z,level-1),tag);
  }
 }
 const d=q.at();
 d(run-rx,y+h,-t,rx-run,y+h+.075,t,m)[8]=.28;
 d(run-rx,y+h+.075,-t/2,rx-run,y+h+.125,t/2,m)[8]=.25;
 q.fit(d,'trim',level,tag+' ridge');
}

function clubhouseRoof(q){
 const {at,fit}=q,{band,send}=pitchedRoof(q),y=floor[2];
 const width=h=>11.875-2*h,depth=h=>7.375-2*h;
 for(const k of signs){
  const side=(h,a,b)=>[k>0?width(h)-.375:-width(h),a,k>0?width(h):.375-width(h),b];
  const end=h=>side(h,.375-depth(h),depth(h)-.375);
  band(y,y+3.5,28,end(0),end(3.5));
  send('roof',2,k<0?0:4,'Slate hip return');
  const rect=(a,b,c,t)=>[a,k>0?c:-t,b,k>0?t:-c];
  const field=(h,a=-width(h),b=width(h))=>rect(a,b,depth(h)-.375,depth(h));
  // Split only at a sill, a spring line or a ridge. The cutout narrows
  // with the dormer's rake, leaving an actual open throat at the valley.
  band(y,y+.75,6,field(0),field(.75));
  for(const [a,b,r,R] of [[.75,1.875,.925,.925],[1.875,2.5,.925,.15]]){
   const spans=(h,u)=>[field(h,-width(h),-3.2-u),field(h,-3.2+u,3.2-u),field(h,3.2+u,width(h))];
   const lo=spans(a,r),hi=spans(b,R);
   for(let j=0;j<3;j++)band(y+a,y+b,(b-a)*8,lo[j],hi[j]);
  }
  band(y+2.5,y+3.5,8,field(2.5),field(3.5));
  send('roof',2,k<0?2:7,'Hipped slate with dormer valleys');
  // A thin folded copper cover follows both faces of the hip. Its
  // inside corner shares the slate's snapped edge on every course.
  for(const sign of signs){
   const seam=(h,a,b,c,t)=>rect(sign*width(h)+(sign<0?-b:a),
    sign*width(h)+(sign<0?-a:b),depth(h)+c,depth(h)+t);
   for(const fold of [[-.2,0,0,.0625],[0,.0625,-.2,.0625]])
    band(y,y+3.5,28,seam(0,...fold),seam(3.5,...fold),24,.035);
   send('trim',2,q.bay(sign*8,k*4,1),'Folded copper hip cap');
  }
  for(const x of [-3.2,3.2]){
   const id=(k<0?0:5)+(x<0?1:3);
   for(const sign of signs){
    const cheek=x+(sign<0?-.925:.8);
    const wall=h=>rect(cheek,cheek+.125,depth(h),6);
    band(y+.75,y+1.875,9,wall(.75),wall(1.875),41,.48);
    const slope=(h,r,face)=>rect(x+(sign<0?-r-.15:r),x+(sign<0?-r:r+.15),
     face?6.125:depth(h),face?6.2375:6.125);
    for(const face of [false,true])
     band(y+1.875,y+2.5,5,slope(1.875,.775,face),slope(2.5,0,face),face?41:43,.32);
   }
   band(y+1.875,y+2.5,5,rect(x-.775,x+.775,5.8875,6),rect(x,x,5.8875,6),41,.38);
   send('roof',2,id,'Gabled dormer and slate cheeks');
   const d=at(x,y+.75,k*6,k<0?2:0);
   d(-.9,0,-.4,.9,.1125,.1125,41);
   d(-.825,1.025,-.1625,.825,1.125,.075,41);
   for(const u of [-.8,-.3625,-.025,.3125,.7125])d(u,.1125,-.125,u+.0875,1.025,0,41);
   d(-.8,.5375,-.1,.8,.5875,.025,41);
   d(-.8,.1125,-.075,.8,1.025,-.05,10);
   for(let j=0;j<3;j++){
    const a=.35-j*.1;
    d(-a,1.2+j*.0875,0,a,1.25+j*.0875,.0375,35);
   }
   venetianBlinds(d,-.7125,.125,.7125,1.025,-.125,.075,
    {lift:x*k<0?.42:.64,tilt:.35},41,35);
   d(-.15,1.75,-3.625,.15,1.825,.2375,43);
   fit(d,'sash',2,'White attic dormer lights');
  }
 }
 const d=at(0,y,0);
 d(-4.875,3.5,-.375,4.875,3.6,.375,43);
 d(-4.875,3.6,-.15,4.875,3.675,.15,36)[8]=.15;
 fit(d,'trim',2,'Zinc ridge roll');
 for(let side=0;side<4;side++){
  const k=side<2?1:-1,long=side%2===0,w=long?11.875:7.375;
  const e=at(long?0:k*11.875,y,long?k*7.375:0,side);
  e(-w,-.375,-.275,w,-.05,.05,41);
  e(-w,-.25,.05,w,-.175,.0875,28);
  e(-w,-.175,.05,w,-.1125,.1125,51);
  e(-w,-.1125,.05,w,0,.15,35);
  e(-w,-.0125,.15,w,.0375,.175,24)[8]=.1;
  for(let i=-w;i<w-.125;i+=.3625)e(i,-.4375,-.5,i+.125,-.3,.0875,41);
  fit(e,'trim',2,'Boxed cornice and copper gutter');
 }
 for(const k of signs){
  const stack=at(k*8.25,y,0);
  // The roof owns the intersection. Clip two open flues, corbelled
  // shoulders and the flashed projecting crown against its courses.
  for(const [a,b,r,t,m] of [[0,3.35,.575,.45,7],[3.35,3.5,.625,.5,26],
   [3.5,3.95,.575,.45,7],[3.95,4.1,.6875,.55,28],[4.1,4.2,.625,.5,26]]){
   stack(-r,a,-t,r,b,-.25,m);stack(-r,a,.25,r,b,t,m);
   for(const [u,v] of [[-r,-.4],[-.1,.1],[.4,r]])stack(u,a,-.25,v,b,.25,m);
  }
  for(const u of [-.25,.25]){
   cylinder(stack,u,4.2,0,.225,.325,7,10,.1375);
   cylinder(stack,u,4.525,0,.2375,.1,26,10,.1375);
  }
  fit(stack,'wall',2,'Corbelled twin-flue brick chimney');
 }
 cupola(q);
}

function cupola(q){
 const {at,fit}=q,d=at(0,12,0);
 d(-1.25,-.625,-1.25,1.25,.575,1.25,41)[8]=.075;
 d(-1.35,.575,-1.35,1.35,.7,1.35,35)[8]=.1;
 d(-1.25,.7,-1.25,1.25,.825,1.25,28)[8]=.17;
 d(-1.25,2.4,-1.25,1.25,2.5625,1.25,41)[8]=.26;
 d(-1.375,2.5625,-1.375,1.375,2.675,1.375,35)[8]=.1;
 for(const k of signs)for(const v of signs){
  const x=k*.95,z=v*.95;
  d(x-.175,.825,z-.175,x+.175,2.4,z+.175,41);
  for(const h of [.825,2.225])d(x-.2125,h,z-.2125,x+.2125,h+.175,z+.2125,28);
 }
 fit(d,'wall',2,'Cupola pilasters and lantern base');
 for(let side=0;side<4;side++){
  const a=at(0,12,0,side);
  a(-.8,.825,.7,.8,2.4,.75,60);
  for(let i=0;i<10;i++){
   const h=.875+.15*i;
   a(-.8,h,.75,.8,h+.075,1.0125,41);
   a(-.8,h-.0375,.9375,.8,h,1.025,28);
  }
  a(-.0625,.825,1.0125,.0625,2.4,1.075,41);
  fit(a,'trim',2,'Cupola louvres');
 }
 hip(q,14.675,1.45,1.45,1.25,10,.2,2,'Copper cupola',24);
 cylinder(d,0,4.05,0,.175,.1875,55,10);
 d(-.0375,4.2375,-.0375,.0375,5.3625,.0375,55);
 for(let i=0;i<10;i++){
  const u=.0375+.1125*i;
  d(u,4.65+i*.025,-.025,u+.1125,5.25-i*.025,.025,i===1?39:38);
 }
 cylinder(d,0,5.3625,0,.075,.125,55,6);
 fit(d,'trim',2,'Brass finial and red pennant');
}

function entrance(q){
 const {at,fit}=q,d=at(0,4.8,10.125),{band,send}=pitchedRoof(q);
 // A clock pediment at the balcony edge, directly above the front pair.
 d(-3,-.7,-.275,3,.05,.075,41);
 d(-2.9,-.6125,.075,2.9,-.05,.1375,35);
 d(-3.1875,-.7,.075,3.1875,-.625,.2,28);
 d(-3.25,-.05,.075,3.25,.05,.225,28);
 d(-3.2875,.0125,.225,3.2875,.05,.25,24)[8]=.05;
 for(const h of [-.6,-.1])d(-2.875,h,.1375,2.875,h+.025,.1625,55);
 letters(d,'COUNTRY CLUB',0,-.5,.1375,.05,41,2,.0375);
 fit(d,'beam',1,'Country Club entrance frieze');
 band(4.85,6.175,11,[-3,9.875,3,10.175],[0,9.875,0,10.175],41,.24);
 for(const k of signs){
  const edge=r=>[k<0?-r-.25:r,9.75,k<0?-r:r+.25,10.3];
  band(4.85,6.175,11,edge(3),edge(0),35,.09);
  const lip=r=>[k<0?-r-.1875:r+.0625,10.3,k<0?-r-.0625:r+.1875,10.375];
  band(4.85,6.175,11,lip(3),lip(0),28,.55);
 }
 send('roof',1,7,'Clock pediment');
 for(let j=-12;j<12;j++){
  const v=(j+.5)/12,r=Math.sqrt(1-v*v)*.425,h=.5875+j*.425/12;
  d(-r,h,.05,r,h+.425/12,.1125,55);
  if(Math.abs(v)<.85){
   const w=.425*Math.sqrt(.85*.85-v*v);
   d(-w,h,.1125,w,h+.425/12,.1375,39);
  }
 }
 for(let j=0;j<12;j++){
  const x=.3*Math.cos(j*Math.PI/6),h=.5875+.3*Math.sin(j*Math.PI/6);
  d(x-.025,h-.025,.1375,x+.025,h+.025,.1625,40);
 }
 d(-.025,.5625,.1375,.025,.8375,.175,29);d(-.025,.5625,.1375,.175,.6125,.175,29);
 fit(d,'fixture',1,'Gilt clubhouse clock');
 for(const k of signs){
  const p=at(k*3.9,soffit[0],9.3);
  // Paired limestone consoles framing the sign. Their stepped noses
  // project beyond the capitals and pick up the shadow under the rail.
  p(-1.55,-.175,-.175,1.55,0,.65,28);
  p(-1.6125,-.2375,.425,1.6125,-.175,.7,51);
  p(-1.65,-.3,.475,1.65,-.2375,.75,28);
  for(const u of [-1.1,1.1]){
   for(const [b,t,r,v,m] of [[-.6,-.5125,.1875,.4875,51],[-.5125,-.4125,.225,.575,28],
    [-.4125,-.35,.2625,.65,51],[-.35,-.3,.3,.7625,28]])
    p(u-r,b,.2375,u+r,t,v,m);
  }
  fit(p,'trim',1,'Portico architrave and limestone consoles');
  const light=at(1.525*k,.6,6.8);
  light(-.0875,1.775,0,.0875,2.2125,.175,29);
  light(-.0375,2.15,.175,.0375,2.225,.45,55);
  for(const h of [1.625,2.075])light(-.175,h,.2125,.175,h+.075,.55,29);
  light(-.125,1.7,.25,.125,2.075,.5125,18);
  for(const u of [-.15,.125])light(u,1.7,.2125,u+.025,2.075,.55,55);
  fit(light,'fixture',0,'Brass carriage lantern');
 }
}

function staircase(q){
 const {at,fit}=q,{band,send}=pitchedRoof(q);
 const d=at(0,floor[0],0);
 // A single 2.7 m flight. Its rails follow the rakes outside the carpet.
 // The upper guard returns along the sides, never across the stairhead.
 for(const k of signs){
  const u=k*1.275,edge=z=>[u-.0625,z-.1,u+.0625,z+.1];
  band(floor[0]+.925,floor[1]+.925,48,edge(foot),edge(-foot),40,1);
  send('trim',0,7,'Raked walnut handrail');
 }
 for(let j=0;j<24;j++){
  const z=foot-(j+1)*tread,h=(j+1)*rise;
  d(-1.35,Math.max(0,h-.2875),z,1.35,h-.05,z+tread,8);
  d(-1.35,h-.05,z,1.35,h,z+tread,9);
  d(-.95,h,z,.95,h+.0125,z+tread,60);
  for(const k of signs){
   const u=k*1.275,r=!j||j===23?.075:.0375;
   d(k*.9-.025,h+.0125,z,k*.9+.025,h+.025,z+tread,23);
   d(u-r,h,z+.15-r,u+r,h+.8875,z+.15+r,40);
   d(u-.0875,h+.4,z+.0625,u+.0875,h+.475,z+.2375,55)[8]=.1;
  }
 }
 fit(d,'stair',0,'Grand oak staircase and green runner');
 for(const k of signs){
  const guard=at(k*(well+.075),floor[1],0,3);
  rail(guard,-foot,foot,false);
  fit(guard,'trim',1,'Walnut stairwell guard');
 }
 const guard=at(0,floor[1],foot+.075);
 rail(guard,-well-.15,well+.15,false);
 fit(guard,'trim',1,'Landing rail');
}

function plaque(q,x,y,z,side,text,w,l=0,kind='trim'){
 const d=q.at(x,y,z,side),p=.0375;
 d(-w/2,0,0,w/2,.4625,.075,35)[8]=.065;
 for(const h of [.025,.4125])d(.025-w/2,h,.075,w/2-.025,h+.025,.1,55);
 letters(d,text,0,.1,.075,p,41,1,.025);
 q.fit(d,kind,l,text);
}

function lobby(q){
 const {at,fit}=q;
 // Three passages to either side of the flight. Clear widths are 1.95,
 // 2.2 and 2.35 m, with a high walnut lintel over each.
 for(const k of signs){
  const d=at(k*2.8,.6,0,k<0?1:3);
  for(const [a,b] of [[-6.55,-6.375],[-4.425,-1.1],[1.1,3.45],[5.8,6.55]]){
   const u=k<0?-b:a,v=k<0?-a:b;
   d(u,0,-.1,v,3.85,.1,49);
   d(u,0,-.15,v,.15,.15,40);
   d(u,.15,-.1375,v,.95,.1375,8);
   d(u,.95,-.175,v,1.05,.175,40);
   for(let x=u+.075;x<v-.45;x+=.55){
    for(const face of [-.1625,.1375])d(x,.2375,face,x+.425,.8625,face+.025,40);
   }
   for(const x of [u,v-.1])d(x,0,-.1625,x+.1,2.875,.1625,40);
  }
  d(-6.55,2.75,-.1125,6.55,3.85,.1125,12);
  d(-6.55,2.675,-.175,6.55,2.8,.175,40);
  d(-6.55,3.5125,-.15,6.55,3.625,.15,9);
  fit(d,'wall',0,'Raised walnut paneling and cased portals');
  plaque(q,k*2.6875,3.5125,4.625,k<0?1:3,k<0?'BAR':'PRO SHOP',2.15);
  // Two pairs of oils, lit from the top. The frames stop inside the
  // architraves so the pro shop and bar can both be entered from here.
  for(const z of [-2.55,2.25]){
   const art=at(k*2.7,1.9,z,k<0?1:3);
   coastalPrint(art,1.85,1.125,k*z<0);
   for(const u of [-.95,.9])art(u,-.025,0,u+.05,1.15,.0875,55);
   for(const h of [-.025,1.1])art(-.9,h,0,.9,h+.05,.0875,55);
   for(const u of [-.35,.35])art(u-.025,1.2125,0,u+.025,1.25,.2375,55);
   art(-.5625,1.1875,.1875,.5625,1.2625,.275,55);
   art(-.5,1.1625,.2125,.5,1.1875,.2625,18);
   art(-.1875,-.1125,0,.1875,-.05,.025,55);
   fit(art,'trim',0,'Picture-lit Hollow Bay landscape');
  }
  for(const z of [-5,5]){
   const light=at(k*2,4.45,z);
   cylinder(light,0,-.1125,0,.25,.1125,55,8);
   cylinder(light,0,-.2375,0,.2,.125,18,8);
   fit(light,'fixture',1,'Foyer ceiling light');
  }
 }
 chandelier(q,0,5.05,1);
 const d=at(0,.6,5);
 d(-1.325,0,-1.4,1.325,.0125,1.8,60);
 for(const k of signs)d(k*1.2-.0375,.0125,-1.4,k*1.2+.0375,.025,1.8,23);
 fit(d,'furniture',0,'Bound foyer carpet');
}

// A polished rail on a paneled counter. The near side is the public face.
function counter(q,x,z,w,shop){
 const d=q.at(x,.6,z),r=w/2;
 d(.0625-r,0,-.35,r-.0625,.1125,.35,40);
 d(-r,.1125,-.3625,r,1.025,.3625,8)[8]=.24;
 const n=Math.round(w/.775);
 for(let i=0;i<n;i++){
  const a=i*w/n-r,b=a+w/n;
  d(a+.0375,.2,.3625,b-.0375,.975,.4,40);
  d(a+.1,.2625,.4,b-.1,.9125,.425,8);
 }
 d(-r-.0875,1.025,-.4375,r+.0875,1.1125,.475,40);
 d(-r-.1,1.1125,-.45,r+.1,1.15,.4875,9);
 if(!shop){
  d(-r,.225,.5375,r,.275,.5875,55);
  for(const k of signs)d(k*(r-.125)-.025,.2,.3625,k*(r-.125)+.025,.275,.5375,55);
 }
 q.fit(d,'furniture',0,shop?'Pro shop sales counter':'Walnut bar and brass foot rail');
}

function lounge(q){
 const {at,fit}=q;
 counter(q,-6.875,-2.5,5.1,false);
 const back=at(-6.875,.6,-6.5125);
 back(-2.8375,0,0,2.8375,.85,.6,40)[8]=.15;
 back(-2.9,.85,0,2.9,.9375,.6375,9);
 for(const u of [-2.825,-.9625,.875,2.75])back(u,.9375,0,u+.075,2.7625,.375,40);
 for(let j=0;j<3;j++){
  const y=.9375+j*.5875;
  back(-2.85,y,.025,2.85,y+.0625,.4,40);
  for(let i=0;i<18;i++){
   const x=-2.6+.3*i,h=.25+(i*3+j)%5*.0375,m=[35,24,33,47,38][(i+2*j)%5];
   if(i===6||i===12||(i+j*3)%7===0)continue;
   back(x-.075,y+.0625,.15,x+.075,y+h,.3,m)[8]=.13;
   back(x-.0375,y+h,.1875,x+.0375,y+h+.1125,.2625,m)[8]=.12;
   back(x-.0625,y+.125,.3,x+.0625,y+.225,.3125,i%3?39:23);
   back(x-.05,y+h+.1125,.175,x+.05,y+h+.15,.275,55)[8]=.035;
  }
 }
 back(-2.925,2.7,-.0125,2.925,2.825,.475,40);
 fit(back,'furniture',0,'Tiered back bar and colored bottles');
 plaque(q,-6.875,3.425,-6.175,0,'THE NINETEENTH',4.15,0,'furniture');
 for(let i=0;i<4;i++){
  const d=at(-8.975+i*1.4,.6,-1.4875);
  cylinder(d,0,0,0,.2875,.0625,29,10);
  cylinder(d,0,.0625,0,.0625,.625,55,6);
  cylinder(d,0,.6875,0,.2875,.0625,40,10);
  cylinder(d,0,.75,0,.275,.1125,60,12);
  fit(d,'furniture',0,'Green swivel stool');
 }
 const tap=at(-6.4,1.75,-2.5);
 cylinder(tap,0,0,0,.1125,.375,55,8);
 tap(-.45,.35,-.075,.45,.4625,.075,55);
 for(const u of [-.3125,0,.3125]){
  tap(u-.025,.2375,.1,u+.025,.425,.175,54);
  tap(u-.0375,.375,.075,u+.0375,.425,.125,55);
  tap(u-.0375,.4625,-.0375,u+.0375,.65,.0375,u?35:32);
 }
 fit(tap,'furniture',0,'Three brass draught taps');
 for(const x of [-8.825,-6.5,-4.75]){
  const d=at(x,4.45,-2.5);
  d(-.025,-1.025,-.025,.025,0,.025,55);
  for(let i=0;i<4;i++)cylinder(d,0,-1.1-i*.075,0,.1+.0625*i,.075,35,10);
  cylinder(d,0,-1.3625,0,.2375,.0375,18,10);
  fit(d,'fixture',1,'Enamel bar pendant');
 }
 // Two conversation groups leave the middle of the room as a cross aisle.
 for(const x of [-8.825,-5.325]){
  for(const k of signs){
   const d=at(x,.6,3.35+k*1.2375,k>0?2:0);
   d(-1.05,0,-.475,1.05,.15,.475,40)[8]=.22;
   d(-1.075,.15,-.5,1.075,.95,-.3,60);
   for(const u of [-1.0625,.875]){
    d(u,.15,-.3,u+.1875,.6875,.5,60);
    d(u,.6875,-.3,u+.1875,.75,.5125,40);
   }
   for(const u of [-.875,0]){
    d(u,.15,-.3,u+.875,.475,.475,46);
    d(u,.475,-.3,u+.875,.9,-.2,60);
    for(const v of [.2,.65])d(u+v,.6625,-.2,u+v+.0375,.7,-.175,55);
   }
   fit(d,'furniture',0,'Tufted green club settee');
  }
  const d=at(x,.6,3.35);
  for(const u of [-.65,.65])for(const v of [-.375,.375])d(u-.0375,0,v-.0375,u+.0375,.45,v+.0375,40);
  d(-.7875,.45,-.475,.7875,.5375,.475,9);
  coffeeTable(d,.25,.5375,-.3375,35,34);
  houseplant(d,-.425,.5375,.1,34);
  fit(d,'furniture',0,'Lounge table, album and coffee');
 }
}

function proShop(q){
 const {at,fit}=q;
 counter(q,6.875,-2.5,5.1,true);
 const till=at(5.25,1.75,-2.45);
 till(-.2875,0,-.2625,.2875,.1375,.2,11);
 till(-.2625,.1375,-.225,.2625,.2125,.175,54);
 till(-.175,.2125,-.15,.175,.4125,-.0375,56);
 till(-.15,.2375,-.0375,.15,.3875,-.025,62);
 for(let i=-2;i<=2;i++)till(i*.075-.025,.2125,.05,i*.075+.025,.2375,.1125,29);
 fit(till,'furniture',0,'Till and keypad');
 const balls=at(6.8,1.75,-2.45);
 balls(-.725,0,-.3,.725,.0875,.3,40);
 for(let j=0;j<2;j++)for(let i=0;i<6;i++){
  const u=-.5625+i*.225,v=j?.125:-.125,h=j?.425:.3375;
  cylinder(balls,u,.0875,v,.0875,h,35,6);
  cylinder(balls,u,.175,v,.1,.125,j?39:23,6);
  cylinder(balls,u,h+.0875,v,.1,.0375,54,6);
 }
 fit(balls,'furniture',0,'Sleeves of tennis balls');
 const rack=at(6.8,.6,-6.5);
 rack(-2.625,0,0,2.625,.2,.55,40);
 rack(-2.55,.2,0,2.55,2.575,.075,8);
 rack(-2.65,2.575,0,2.65,2.7,.55,40);
 for(let i=-2;i<=2;i++){
  const x=i*1.0125,m=[38,41,35,33,39][i+2];
  // Laminated racquet hoops, cross strings and wrapped grips.
  for(let j=-8;j<8;j++){
   const y=1.875+j*.0625,r=.35*Math.sqrt(1-((j+.5)/8)**2);
   for(const k of signs)rack(x+k*r-.05,y,.075,x+k*r+.05,y+.0625,.175,m);
   if(j%2===0)rack(x-r,y,.1125,x+r,y+.0125,.125,39);
  }
  for(let j=-3;j<=3;j++){
   const x0=x+j*.0875,h=.5*Math.sqrt(1-j*j/16);
   rack(x0,1.875-h,.1125,x0+.0125,1.875+h,.125,39);
  }
  rack(x-.1625,1.3,.075,x+.1625,1.4125,.175,m);
  rack(x-.125,2.35,.075,x+.125,2.425,.175,m);
  rack(x-.05,.65,.0875,x+.05,1.3,.1625,m);
  rack(x-.0625,.475,.0625,x+.0625,.95,.1875,37);
 }
 fit(rack,'furniture',0,'Strung tennis racquets on oak display');
 plaque(q,6.8,3.3,-6.075,0,'PRO SHOP',3,0,'furniture');
 for(const x of [4.5,6.925,9.35]){
  const d=at(x,.6,3.475);
  for(const u of [-.675,.675])for(const v of [-.4125,.4125])d(u-.05,0,v-.05,u+.05,.775,v+.05,40);
  d(-.8125,.775,-.5625,.8125,.8625,.5625,9);
  for(let i=0;i<3;i++)for(let j=0;j<4;j++){
   const u=(i-1)*.5125,y=.8625+j*.075;
   d(u-.2375,y,-.35,u+.2375,y+.075,.35,[60,39,38,33,46][(i+j+Math.round(x))%5]);
   d(u-.1125,y+.025,.35,u+.1125,y+.0625,.3625,57);
   if(j===3)d(u-.1,y+.075,-.2875,u+.1,y+.1125,-.1125,41);
  }
  fit(d,'furniture',0,'Folded club polos');
 }
 for(const x of [4.3,5.175,8.8,9.675]){
  const d=at(x,.6,5.775),m=x<5||x===8.8?38:35;
  for(const [y,Y,r,c] of [[0,.1,.2625,37],[.1,.8625,.25,m],[.8625,.9625,.3,39],[.9625,1.05,.3,40]])
   cylinder(d,0,y,0,r,Y-y,c,10);
  d(-.175,.2125,-.3375,.175,.725,-.125,m);
  d(-.1375,.625,-.35,.1375,.65,-.3375,55);
  for(let i=0;i<5;i++){
   const u=(i-2)*.0875,v=i%2?.1:-.075,y=1.3375+i*.0875;
   d(u-.0125,1.05,v-.0125,u+.0125,y,v+.0125,54);
   d(u-.0375,y,v-.0375,u+.1375,y+.0875,v+.0375,i===4?40:54);
  }
  fit(d,'furniture',0,'Golf bag and graduated irons');
 }
}

function chandelier({at,fit},x,z,level=2){
 const d=at(x,soffit[level-1],z),foyer=level===1;
 if(foyer){
  // Plaster ceiling rose, green enamel reveal and spun brass canopy.
  cylinder(d,0,-.05,0,.825,.05,12,20);
  cylinder(d,0,-.075,0,.7625,.025,35,20,.675);
  cylinder(d,0,-.1125,0,.475,.0625,28,12);
  cylinder(d,0,-.15,0,.3125,.0375,55,12);
 }
 cylinder(d,0,-.1,0,.3,.1,55,10);
 d(-.0375,-1.25,-.0375,.0375,-.1,.0375,55);
 for(const [y,r,m] of [[-.4875,.1625,55],[-.6,.125,18],[-1.0125,.2125,55],
  [-1.125,.1625,10],[-1.2375,.1125,55],[-1.35,.0625,18]])
  cylinder(d,0,y,0,r,.1125,m,8);
 cylinder(d,0,-.975,0,.7625,.0875,55,24,.625);
 for(const k of signs){
  d(-.6875,-.95,k*.1-.025,.6875,-.9,k*.1+.025,55);
  d(k*.1-.025,-.95,-.6875,k*.1+.025,-.9,.6875,55);
 }
 for(let i=0;i<12;i++){
  const u=.6875*Math.sin(i*Math.PI/6),v=.6875*Math.cos(i*Math.PI/6);
  const stem=(b,t,r,m)=>d(u-r,b,v-r,u+r,t,v+r,m);
  stem(-.8875,-.825,.0875,55);stem(-.825,-.6375,.0375,39);
  stem(-.6375,-.55,.05,18)[10]=4;stem(-.55,-.5125,.025,18)[10]=4;
  const drop=i%2?-1.1125:-1.225;
  stem(drop,-.975,.025,55);stem(drop-.075,drop,.0625,10);stem(drop-.125,drop-.075,.0375,10);
  if(foyer){
   // A basket of alternating crystal strands hangs inside the wheel.
   const t=i%2?-1.25:-1.3875;
   d(u*.7-.025,t,v*.7-.025,u*.7+.025,-.925,v*.7+.025,10);
   d(u*.7-.05,t-.0625,v*.7-.05,u*.7+.05,t,v*.7+.05,55);
  }
 }
 if(foyer){
  cylinder(d,0,-.95,0,.625,.05,55,20,.425);
  cylinder(d,0,-1.4375,0,.1125,.0875,55,8);
  cylinder(d,0,-1.525,0,.0625,.0875,10,6);
 }
 fit(d,'fixture',level,foyer?'Crystal basket foyer chandelier':'Twelve-light brass and crystal chandelier');
}

function chair(q,x,y,z,side,outdoor){
 const d=q.at(x,y,z,side),m=outdoor?35:40;
 for(const u of [-.225,.225])for(const v of [-.2125,.2125])
  d(u-.0375,0,v-.0375,u+.0375,.45,v+.0375,m);
 d(-.2875,.45,-.275,.2875,.525,.275,outdoor?41:60);
 for(const u of [-.225,.225])d(u-.0375,.525,-.25,u+.0375,1.075,-.175,m);
 for(const y of [.7625,.9125])d(-.1875,y,-.2375,.1875,y+.075,-.1875,outdoor?41:9);
 d(-.275,1.025,-.2625,.275,1.1125,-.15,m);
 q.fit(d,'furniture',outdoor?0:1,outdoor?'Garden chair':'Walnut banquet chair');
}

function table(q,x,z,outdoor=false){
 const l=outdoor?0:1,y=outdoor?.325:floor[1],r=outdoor?.8:.9625;
 const d=q.at(x,y,z);
 cylinder(d,0,0,0,.4,.0875,40,10);
 cylinder(d,0,.0875,0,.1375,.5625,8,8);
 cylinder(d,0,.65,0,.35,.075,40,10);
 cylinder(d,0,.725,0,r,.0875,9,20);
 cylinder(d,0,.8125,0,r+.025,.0375,outdoor?41:39,20);
 for(const k of signs)for(const axis of [0,1]){
  const u=axis?0:k*(r-.225),v=axis?k*(r-.225):0;
  cylinder(d,u,.85,v,.175,.025,34,6);
  cylinder(d,u,.875,v,.1375,.0125,35,6);
  cylinder(d,u,.8875,v,.125,.0125,34,6);
  const a=u+(axis?.25*k:0),b=v+(axis?0:-.25*k);
  d(a-.0375,.85,b-.0375,a+.0375,.875,b+.0375,55);
  d(a-.0125,.875,b-.0125,a+.0125,.9875,b+.0125,54);
  d(a-.05,.9875,b-.05,a+.05,1.1125,b+.05,10);
  if(outdoor){
   // Keep each setting on the same support as the china. The silver
   // follows the diner, and the linen matches this table's parasol.
   const p=(a,y,b,A,Y,B,m)=>axis?d(a,y,k<0?-B:b,A,Y,k<0?-b:B,m):
    d(k<0?-B:b,y,a,k<0?-b:B,Y,A,m);
   p(-.0625,.9,.4625,.0625,.925,.6875,Math.abs(x)>6?60:38);
   p(-.075,.925,.55,.075,.9375,.6,55);
   for(const t of [-.2,.2]){
    p(t-.0125,.85,.4625,t+.0125,.8625,.675,54);
    p(t-.025,.8625,.45,t+.025,.875,.525,54);
   }
  }
  const reach=r+.2875;
  chair(q,x+(axis?0:k*reach),y,z+(axis?k*reach:0),axis?(k>0?2:0):(k>0?3:1),outdoor);
 }
 if(outdoor){
  // A stoppered bottle and a broad paper label beside the pole.
  cylinder(d,.2,.85,.175,.075,.2625,35,6);
  cylinder(d,.2,1.1125,.175,.0375,.1125,35,5);
  cylinder(d,.2,1.225,.175,.0375,.0375,55,5);
  d(.15,.9125,.2375,.25,1.025,.2625,39);
 }else{
  houseplant(d,0,.85,0,35);
  for(const k of signs){
   const u=k*.3125;
   cylinder(d,u,.85,0,.0875,.0375,55,6);
   d(u-.025,.8875,-.025,u+.025,1.175,.025,39);
   d(u-.025,1.175,-.025,u+.025,1.25,.025,18);
  }
 }
 q.fit(d,'furniture',l,outdoor?'Round terrace table':'Round linen banquet table and china');
}

function banquet(q){
 for(const k of signs)for(const v of signs){
  for(const x of [4.425,8.7625])table(q,x*k,3.55*v);
  chandelier(q,6.625*k,3.55*v);
 }
 const d=q.at(0,4.8,0);
 for(const u of [-1.2,1.2])d(u-.025,3.1125,-4.3,u+.025,3.7,-4.25,55);
 q.fit(d,'fixture',2,'Brass sign chains');
 plaque(q,0,7.45,-4.3125,0,'BANQUET HALL',3.15,2);
 // A walkable marquetry border connects the two halves of the dining room.
 for(const k of signs){
  for(const [u,m] of [[1.85,40],[1.95,9],[2,40]]){
   const x=k*u;
   d(x-.025,0,-5.875,x+.025,.0125,5.875,m);
  }
  for(const z of [-5.875,5.8])d(k<0?-10:2,0,z,k<0?-2:10,.0125,z+.075,40);
 }
 q.fit(d,'trim',1,'Inlaid banquet floor border');
 for(const k of signs){
  const buffet=q.at(k*10.4875,4.8,.125,k<0?1:3);
  buffet(-1.1,0,-.3375,1.1,.9,.3375,40)[8]=.24;
  buffet(-1.15,.9,-.3875,1.15,.975,.3875,28);
  for(const u of [-.775,0,.775]){
   buffet(u-.3125,.125,.3375,u+.3125,.775,.3875,8);
   buffet(u-.1125,.6375,.3875,u+.1125,.675,.45,55);
   if(!u){coffeeCup(buffet,0,.975,0,34);continue;}
   cylinder(buffet,u,.975,0,.2875,.075,54,10);
   for(let i=0;i<4;i++)cylinder(buffet,u,1.05+i*.05,0,.275-.05*i,.05,54,8);
   cylinder(buffet,u,1.25,0,.0625,.05,55,6);
  }
  q.fit(buffet,'furniture',1,'Carved buffet and silver cloches');
 }
}

function umbrella(q,x,z,m){
 const d=q.at(x,.325,z);
 // The pole has its own foot on the terrace. Fit the table around it.
 cylinder(d,0,0,0,.05,1.975,40,6);
 cylinder(d,0,1.975,0,.075,.125,55,6);
 cylinder(d,0,2.1,0,.05,.6375,40,6);
 cylinder(d,0,2.7375,0,.1375,.0625,55,8);
 // Sweep a thin arched canopy in annuli. Along a chord, switch cloth at
 // the actual radial seams so each stripe narrows all the way to the hub.
 const R=1.65,N=28;
 for(let j=0;j<N;j++){
  const v=R*(2*j/N-1),V=R*(2*(j+1)/N-1),u=Math.abs(v+V)/2;
  const chord=r=>Math.sqrt(Math.max(0,r*r-u*u));
  for(let i=0;i<7;i++){
   const a=chord(R*i/7),b=chord(R*(i+1)/7);
   if(b<=a)continue;
   const top=2.825-.5*((i+1)/7)**1.5,h=2.825-.5*(i/7)**1.5;
   const seams=[a,u*.4142,u*2.4142,b].filter(t=>t>=a&&t<=b);
   for(let e=1;e<seams.length;e++)for(const k of signs){
    const l=seams[e-1],r=seams[e],w=(l+r)*.5;
    const col=w>u*.4142&&w<u*2.4142?39:m;
    const drop=i===6?.1125+.0375*(j%2):0;
    d(k<0?-r:l,top-drop,v,k<0?-l:r,h+.025,V,col)[8]=.04;
   }
  }
 }
 cylinder(d,0,2.85,0,.1,.1125,55,8);
 cylinder(d,0,2.9625,0,.0625,.075,40,6);
 q.fit(d,'awning',0,'Scalloped striped dining umbrella');
}

function heater(q,x,z){
 const d=q.at(x,.325,z);
 // The red LPG cylinder is cut first so the metal jacket never replaces
 // its fuel. A standard impact invokes the engine's own secondary blast.
 d(-.15,.125,-.15,.15,.7375,.15,17);
 for(const [y,Y,r,m] of [[0,.125,.325,29],[.125,.2875,.2625,36],[.2875,.675,.2625,32],
  [.675,.775,.2625,36],[.775,.875,.1875,29],[.875,1.875,.0625,54],
  [1.875,1.975,.1875,29],[1.975,2.2375,.15,18],[2.2375,2.3125,.2375,11],
  [2.3125,2.3625,.55,54],[2.3625,2.4125,.3875,54],[2.4125,2.475,.1875,36]])
  cylinder(d,0,y,0,r,Y-y,m,12);
 d(-.1625,.375,.2125,.1625,.6375,.275,32);
 letters(d,'LP',0,.4125,.275,.025,41,1,.0125);
 for(const u of [-.1375,.1125])d(u,1.975,-.1125,u+.025,2.2375,.1125,29);
 q.fit(d,'furniture',0,'Propane terrace heater');
}

function terrace(q){
 for(const k of signs){
  for(const u of [5.25,10.75]){
   umbrella(q,k*u,13.85,u>6?60:38);
   table(q,k*u,13.85,true);
  }
  heater(q,k*12.6,10.85);
  for(const x of [4,12.625]){
   const d=q.at(k*x,.325,17);
   d(-.375,0,-.375,.375,.125,.375,28);
   d(-.325,.125,-.325,.325,.6,.325,51);
   d(-.4,.6,-.4,.4,.725,.4,28);
   d(-.3125,.725,-.3125,.3125,.775,.3125,2);
   d(-.075,.775,-.075,.075,1.175,.075,15);
   for(let j=0;j<7;j++)cylinder(d,0,.975+j*.15,0,.55*Math.sqrt(1-((j-3)/3.5)**2),.15,j<2?42:j<5?14:58,10);
   q.fit(d,'furniture',0,'Clipped bay in a limestone planter');
  }
 }
 const sign=q.at(-15.75,.15,17.75);
 for(const u of [-1.85,1.85]){
  sign(u-.2125,0,-.25,u+.2125,1.675,.25,7);
  sign(u-.2875,1.675,-.325,u+.2875,1.8,.325,28);
  sign(u-.225,1.8,-.2625,u+.225,1.875,.2625,51);
 }
 sign(-1.6375,.4125,-.0875,1.6375,1.625,.0875,35);
 for(const h of [.475,1.5375])sign(-1.575,h,.0875,1.575,h+.025,.1125,55);
 letters(sign,'SWEET HOLLOW',0,1.0875,.0875,.0375,41,1,.025);
 letters(sign,'COUNTRY CLUB',0,.6875,.0875,.025,23,3,.025);
 q.fit(sign,'prop',0,'Sweet Hollow Country Club');
}

function tennisCourt(q){
 const d=q.at(courtX,.15,courtZ),w=5.4875,b=11.8875;
 // Regulation doubles/singles sidelines, service boxes and centre marks.
 // The painted lines own their cells instead of sharing a coplanar top.
 d(-6.25,0,-13.75,6.25,.0625,13.75,4);
 for(const k of signs){
  for(const x of [w,4.1125])d(k*x-.025,.0625,-b,k*x+.025,.0875,b,22);
  d(-w,.0625,k*b-.0375,w,.0875,k*b+.0375,22);
  d(-4.1125,.0625,k*6.4-.025,4.1125,.0875,k*6.4+.025,22);
  d(-.025,.0625,k*b-.125,.025,.0875,k*b+.125,22);
 }
 d(-.025,.0625,-6.4,.025,.0875,6.4,22);
 d(-w,.0625,-b,w,.0875,b,33);
 d(-6.25,.0625,-13.75,6.25,.0875,13.75,35);
 q.s.add('road',merge(stock(d.take())),null,0,{pinned:true,tag:'Blue hard court'}).paving=true;
 for(const k of signs){
  const u=k*5.95;
  d(u-.0625,.0875,-.0625,u+.0625,1.2375,.0625,35);
  d(u-.1,.0875,-.1,u+.1,.2125,.1,29);
  d(u-.075,1.2375,-.075,u+.075,1.3,.075,41);
 }
 // A tensioned tape drops to the white centre strap above the mesh.
 for(let j=-12;j<12;j++){
  const x=5.9*j/12,X=5.9*(j+1)/12,y=1+.15*((j+.5)/12)**2;
  d(x,y-.0625,-.025,X,y,.025,41);
  for(let i=0;i<4;i++){
   const u=x+i*(X-x)/4;
   d(u,.1125,-.0125,u+.0125,y-.0625,.0125,56)[8]=.035;
  }
 }
 for(let i=0;i<8;i++)d(-5.9,.125+i*.1125,0,5.9,.1375+i*.1125,.0125,56)[8]=.035;
 d(-.0375,.0875,-.025,.0375,1.0125,.025,41);
 q.fit(d,'prop',0,'Doubles net and centre strap');
 // Beyond the far baseline, individually breakable windscreens end the
 // view down the court. The scorecards face the clubhouse gallery.
 for(let i=-2;i<=2;i++){
  const x=3.05*i;
  d(x-.1,0,-14.2,x+.1,.175,-14,20);
  d(x-.05,.175,-14.15,x+.05,2.95,-14.05,35)[8]=.16;
  d(x-.075,2.95,-14.175,x+.075,3.025,-14.025,41);
  if(i<2){
   d(x+.05,2.8,-14.15,x+3,2.9,-14.05,35)[8]=.16;
   d(x+.05,.25,-14.125,x+3,2.8,-14.0875,60)[8]=.11;
   for(const h of [.3,2.6625])d(x+.05,h,-14.0875,x+3,h+.0625,-14.0625,41);
  }
  q.fit(d,'prop',0,'Tennis windscreen');
 }
 const board=q.at(courtX+6.675,.15,courtZ,3);
 for(const u of [-1.0625,1.0625])board(u-.075,0,-.075,u+.075,2.425,.075,40);
 board(-1.3125,.875,.075,1.3125,2.35,.1625,35)[8]=.09;
 for(const [h,label,score] of [[1.675,'HOME','30'],[1.0375,'AWAY','15']]){
  letters(board,label,-.5125,h+.075,.1625,.05,41,1,.025);
  board(.2375,h-.05,.1625,1.1875,h+.5625,.2125,56)[8]=.07;
  letters(board,score,.7125,h+.0375,.2125,.0625,23,1,.025);
 }
 board(-1.375,2.35,-.1,1.375,2.475,.2375,41);
 q.fit(board,'prop',0,'Tennis flip scoreboard');
}

function pavilion(s,x,z){
 const q=site(s,'Sweet Hollow Tennis Pavilion',x,z,true),{f,at,fit}=q;
 const xs=[-4.75,-1.65,1.65,4.75];
 for(let j=0;j<4;j++)for(const k of signs){
  const d=at(xs[j],.45,k*2.1);
  column(d,3.35,.175);
  const strength=(j===0||j===3?.212:.33)*1e6;
  s.add('post',merge(stock(d.take())),f,0,{bay:Math.min(j,2),tag:'Pavilion column',strength});
 }
 for(let i=0;i<3;i++){
  const a=i?xs[i]:-5.25,b=i<2?xs[i+1]:5.25,d=at();
  d(a,.15,-2.5,b,.4,2.5,7);
  d(a,.4,-2.5,b,.45,2.5,9);
  d.send(s,'slab',f,0,i,{tag:'Pavilion brick plinth'});
  d(a,3.8,-2.8125,b,3.975,2.8125,8)[8]=.4;
  d(a,3.975,-2.8125,b,4.05,2.8125,41);
  d.send(s,'slab',f,1,i,{tag:'Grandstand roof beams'});
 }
 for(const k of signs){
  const d=at(0,0,k*2.8125,k>0?0:2);
  d(-5.5625,3.625,-.175,5.5625,4.025,.025,41);
  d(-5.625,3.975,.025,5.625,4.05,.1,35);
  for(let i=-16;i<=16;i++)d(i*.325-.05,3.8,.025,i*.325+.05,3.975,.1125,28);
  fit(d,'trim',1,'Grandstand cornice');
  plaque(q,0,3.425,k*2.925,k>0?0:2,k>0?'TENNIS':'COURT 1',2.975,1);
  const edge=at(k*5.5625,0,0,k>0?1:3);
  edge(-2.8125,3.8,-.3125,2.8125,4.05,.025,41);
  edge(-2.8125,3.975,.025,2.8125,4.05,.0875,35);
  fit(edge,'trim',1,'Grandstand eaves');
  const aisle=at(k*3,.45,0,2);
  aisle(-1.475,0,-1.85,1.475,.175,-.4,8)[8]=.42;
  for(let j=0;j<2;j++)bench(aisle,0,j*.175,j?-1.35:.875,2.675);
  fit(aisle,'furniture',0,'Tiered courtside benches');
  const guard=at(k*4.875,.45,0,3);
  rail(guard,-1.725,1.725,true);
  fit(guard,'trim',0,'Pavilion end rail');
  steps(q,k>0?0:2,0,k*2.5,1.1,k>0?.2:.15,.45,2);
 }
 hip(q,4.05,5.5625,2.8125,1.25,10,.3125,1,'Pavilion hipped slate');
 const d=at(0,5.425,0);
 d(-.0375,0,-.0375,.0375,1.425,.0375,55);
 for(let i=0;i<9;i++){
  const u=.0375+i*.125;
  d(u,.725+i*.025,-.025,u+.125,1.35-i*.025,.025,i%3?60:39);
 }
 fit(d,'trim',1,'Striped club burgee');
}

export function countryClub(s,ox=84,oz=-48){
 const q=site(s,'Sweet Hollow Country Club',ox,oz);
 grounds(q);
 for(let l=0;l<2;l++){
  structure(q,l);
  ceiling(q,l);
  for(let i=0;i<4;i++)facade(q,l,i);
 }
 steps(q,0,0,9.9,2.15,.325,.6,2);
 steps(q,2,0,-9.9,1.625,.15,.6,3);
 for(const k of signs)steps(q,k>0?1:3,14.25*k,0,1.625,.15,.6,3);
 staircase(q);entrance(q);balcony(q);clubhouseRoof(q);
 lobby(q);lounge(q);proShop(q);banquet(q);
 terrace(q);tennisCourt(q);pavilion(s,q.f.x+courtX,q.f.z+standZ);
 return q.f;
}
