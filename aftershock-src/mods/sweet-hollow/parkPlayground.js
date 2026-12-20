// Sweet Hollow Community Park. North is -Z. The existing fence has a
// 2.4 m gate at z=-35.3. The crosswalk connects both lawns through it.
import {pen as sitePen,stock,gauges,cylinder,letters} from '../../solid/kit.js';
import {S,cell,merge} from '../../solid/runs.js';
import {slateProfile} from '../../solid/slate.js';
import {pitchedRoof} from './pitchedRoof.js';

const grade=.15,ground=.2,hands=[-1,1];
const cedar=8,oak=9,iron=29,green=35,white=41,aluminium=54,orange=61;

// Break half-cell ties the same way as pitchedRoof, including when
// the integrator moves the park across the origin.
const pen=(x,y,z,side=0)=>sitePen(x+1e-9,y+1e-9,z+1e-9,side);

function structure(s,name,x,z){
 const f=s.frame(name);
 f.x=x;f.z=z;f.fitted=true;
 return f;
}
function fit(s,d,tag,kind='prop',f=null,seat=0,bay=0,against=[]){
 const gauge=kind==='beam'||kind==='mast'?'prop':kind;
 const runs=gauges(d.take(),gauge);
 for(const a of runs){
  if(a[6]===18)a[10]=4;
  if(a[8]!=null)continue;
  if(a[6]===iron||a[6]===55)a[8]=.19;
  if(a[6]===36)a[8]=.14;
 }
 return s.add(kind,merge(stock(runs,against)),f,seat,{tag,bay});
}
// Only wearing courses sit on the fixed ground. All superstructure,
// including the column heads, is free to fall with its own bay.
function pave(s,d,tag,against=[]){
 return s.add('road',merge(stock(d.take(),against)),null,0,{tag,pinned:true});
}
function post(s,d,f,tag,strength,seat=0,bay=0){
 return s.add('post',merge(stock(d.take())),f,seat,{tag,strength,bay});
}

// A shallow, open-trough slide. At each height cut the horizontal chord
// through a bent sheet, then loft between changes of slope. The lip is a
// second offset of the same curve so it rises smoothly out of the runout.
function slide(s,f){
 const profile=pitchedRoof({s,f},ground);
 const path=[[.2,6.35],[.275,5.85],[.45,5.35],[.825,4.675],[1.8,3.125],
  [2.15,2.5],[2.3625,1.975],[2.45,1.475]];
 function at(y){
  if(y<=.2)return 6.35;
  for(let j=1;j<path.length;j++){
   const [a,z]=path[j-1],[b,Z]=path[j];
   if(y<=b)return z+(Z-z)*(y-a)/(b-a);
  }
  return 1.475;
 }
 function skin(x,X,offset,m,gauge){
  const ys=[...new Set(path.flatMap(([h])=>[h-.075,h+offset]).map(cell))].sort((a,b)=>a-b);
  // The sheet turns down at both ends. Keep the outer lip clear of
  // the platform and the floor under the lowest, nearly flat chord.
  const section=y=>[x,Math.max(1.35,at(y+.075)-.125),X,at(y-offset)+.125];
  for(let j=1;j<ys.length;j++){
   const y=ys[j-1]*S,Y=ys[j]*S,a=section(y),b=section(Y);
   const n=Math.max(1,Math.ceil((a[1]-b[1])/.1125),Math.ceil((a[3]-b[3])/.1125));
   profile.band(y,Y,Math.min(n,ys[j]-ys[j-1]),a,b,m,gauge);
  }
 }
 skin(-.725,.725,0,31,.018);
 for(const k of hands)skin(.775*k-.05,.775*k+.05,.25,32,.032);
 profile.send('stair',1,0,'Fort • golden slide and raised cheeks');
 const d=pen(f.x,ground,f.z);
 for(const k of hands){
  const u=k*.875;
  for(const v of [.825,1.25])d(u-.0375,2.45,v-.0375,u+.0375,3.2375,v+.0375,32)[8]=.11;
  d(u-.0375,3.2375,.7875,u+.0375,3.3125,1.2875,32)[8]=.11;
  d(u-.05,3.225,.9125,u+.05,3.325,1.1625,37)[8]=.24;
 }
 fit(s,d,'Fort • slide hand grips','trim',f,1);
 d(-.825,.125,6.475,.825,.2,6.775,31)[8]=.045;
 for(const k of hands){
  const u=k*.65;
  d(u-.075,0,6.3125,u+.075,.125,6.625,11);
  d(u-.125,0,6.25,u+.125,.0375,6.675,36);
 }
 fit(s,d,'Fort • slide landing');
}

// Open entrances face south on both towers. The second flight turns
// east at the lower landing. Each stair has 1.6 m between the rails.
function stairs(s,f,bridge){
 const steps=bridge?6:8,tread=bridge?.3:.3125,top=bridge?2.45:1.4;
 const d=pen(f.x-(bridge?1.35:0),ground,f.z+(bridge?0:1.35),bridge?3:0);
 const rail=pitchedRoof({s,f},ground);
 for(let i=0;i<steps;i++){
  const z=i*tread,y=top-i*.175;
  // The worn centre of each tread stops short of the grip strip.
  d(-.95,y-.0625,z,.95,y,z+tread,oak)[7]=3+(i*7)%9;
  d(-.75,y,z+tread-.05,.75,y+.0125,z+tread-.0125,i===steps-1?23:37)[8]=.24;
  d(-.95,y-.175,z+tread-.05,.95,y-.0625,z+tread,cedar);
  for(const k of hands){
   const u=k*.8625;
   d(u-.0625,Math.max(0,y-.3),z,u+.0625,y-.0625,z+tread,cedar);
   d(u-.0375,y,z+.025,u+.0375,y+.825,z+.1,cedar);
   d(u-.025,y+.725,z+.1,u+.025,y+.775,z+.1125,aluminium);
  }
 }
 for(const k of hands){
  const u=k*.8625;
  const end=t=>bridge?[-1.35-t-.1125,u-.05,-1.35-t+.1125,u+.05]:
   [u-.05,1.35+t-.1125,u+.05,1.35+t+.1125];
  rail.band(top+.875-steps*.175,top+.875,steps*3,end(steps*tread),end(0),green,.11);
 }
 const handrails=rail.send('trim',1,0,'Fort • raked handrails');
 fit(s,d,bridge?'Fort • six-step gallery bridge':'Fort • eight oak treads','stair',f,1,0,handrails.peek());
}

// The towers have independent load paths. A shot through the short
// tower need not take the lookout, even with the bridge still attached.
function tower(s,x,z,high){
 const f=structure(s,high?'Fort • high lookout':'Fort • lower keep',x,z);
 const h=high?2.45:1.4,d=pen(x,ground,z);
 for(const k of hands)for(const j of hands){
  const u=k*1.2,v=j*1.2;
  const square=(r,y,Y,m)=>d(u-r,y,v-r,u+r,Y,v+r,m);
  square(.125,0,.0875,36)[8]=.11;
  square(.0875,.0875,h-.2375,cedar);
  square(.1,h-.2375,h-.2125,40);
  // Effective capacities at the bolted joints. The stair stringers
  // load the south pair on the keep and the west pair on the lookout.
  const strength=high?(k<0?460000:315000):(j<0?190000:375000);
  post(s,d,f,'Fort • cedar pile',strength);
  if(high){
   square(.1125,h+2.2875,h+2.3625,55)[8]=.11;
   square(.0875,h,h+2.4125,cedar);
   square(.1,h+2.4125,h+2.475,oak);
   post(s,d,f,'Fort • watchtower upright',125000,1);
  }else{
   square(.0875,h,h+1.1125,cedar);
   square(.1125,h+1.1125,h+1.175,green)[8]=.15;
   square(.0875,h+1.175,h+1.225,31)[8]=.08;
   fit(s,d,'Fort • capped newel','trim',f,1);
  }
 }
 for(const k of hands){
  const v=k*1.2;
  d(-1.35,h-.2125,v-.1125,1.35,h-.0625,v+.1125,cedar);
  d(v-.1,h-.2125,-1.0875,v+.1,h-.0625,1.0875,cedar);
 }
 for(let i=-1;i<=1;i++)d(.575*i-.05,h-.2125,-1.0875,.575*i+.05,h-.0625,1.0875,cedar);
 for(let i=0;i<16;i++){
  const v=-1.35+i*2.7/16;
  d(-1.35,h-.0625,v,1.35,h,v+2.7/16-.0125,i%5===2?cedar:oak)[7]=(i*7)%11;
 }
 // Flush sill plates beneath all four upper posts span the board gaps.
 const deck=d.take();
 for(const k of hands)for(const j of hands){
  const u=k*1.2,v=j*1.2;
  d(u-.1,h-.0625,v-.1,u+.1,h,v+.1,cedar);
 }
 s.add('slab',stock(d.take().concat(deck)),f,1,{bay:0,tag:'Fort • bolted joists and boardwalk'});
 for(const side of [1,2,3]){
  if(side===(high?3:1))continue;
  const a=pen(x,h+ground,z,side);
  a(-1.1125,.1,1.15,1.1125,.2125,1.25,cedar);
  a(-1.1125,.925,1.125,1.1125,1.025,1.275,oak);
  for(let i=-7;i<=7;i++){
   const u=i*.15,cap=high||Math.abs(i)%4<2?1.175:.9125;
   a(u-.0625,.075,1.25,u+.0625,cap,1.3125,i%4?oak:cedar)[7]=(i+7)*5%13;
   a(u-.01875,.15,1.3125,u+.01875,.1875,1.325,aluminium);
  }
  fit(s,a,'Fort • crenellated guard','trim',f,1);
 }
 if(high){
  const y=h+2.475;
  for(const k of hands){
   const u=k*1.2;
   d(-1.5,y,u-.125,1.5,y+.2,u+.125,cedar);
   d(u-.125,y,-1.5,u+.125,y+.2,1.5,cedar);
   // Folded eaves turn down beyond the beam ends. A thin cream reveal
   // reads from the swings, below the shadow of the dark green roof.
   const edge=k*1.575;
   for(const [lo,hi,m] of [[.025,.0625,white],[.0625,.2,green]]){
    d(-1.5,y+lo,edge-.075,1.5,y+hi,edge+.075,m)[8]=.067;
    d(edge-.075,y+lo,-1.65,edge+.075,y+hi,1.65,m)[8]=.067;
   }
  }
  fit(s,d,'Fort • open truss ring','slab',f,2);
  // Four little pitched fields meet under a capped flagstaff.
  const roof=pitchedRoof({s,f},ground);
  for(const k of hands){
   const face=r=>[-r,k*(r+.125)-.125,r,k*(r+.125)+.125];
   const hip=r=>[k*(r+.125)-.125,-r-.25,k*(r+.125)+.125,r+.25];
   for(const edge of [face,hip])roof.band(y+.2,y+1.15,18,edge(1.4),edge(.075),35,.072);
  }
  roof.send('roof',2,0,'Fort • bottle-green pyramid canopy');
  d(-.325,y+1.15,-.325,.325,y+1.2125,.325,31)[8]=.08;
  d(-.225,y+1.2125,-.225,.225,y+1.3125,.225,green)[8]=.06;
  d(-.275,y+1.3125,-.275,.275,y+1.3625,.275,24)[8]=.045;
  d(-.0375,y+1.3625,-.0375,.0375,y+2.0375,.0375,40);
  // A swallowtail cut into a red pennant. The brass hoist rings
  // wrap the staff and the trailing hem narrows to a single cell.
  for(const h of [1.6,1.9])d(-.05,y+h,-.05,.05,y+h+.05,.05,55)[8]=.1;
  for(let i=0;i<11;i++){
   const a=.0375+i*.075,t=Math.min(i,7)*.0125,rip=Math.max(0,i-7)*.025;
   for(const k of hands){
    const h=k<0?1.6+t:1.775+rip,H=k<0?1.775-rip:1.95-t;
    d(a,y+h,.0125,a+.075,y+H,.0375,i===1?39:38)[8]=.14;
   }
  }
  d(-.0625,y+2.0375,-.0625,.0625,y+2.125,.0625,55)[8]=.11;
  fit(s,d,'Fort • lookout pennant','trim',f,2);
  slide(s,f);
 }else{
  // A low bouldering wall with alternating resin holds and hand slots.
  for(const k of hands)d(k*.45-.1375,1.175,-1.4375,k*.45+.1375,1.3,-1.35,cedar);
  const slots=d.take();
  d(-1.325,.025,-1.4375,1.325,h,-1.35,cedar);
  for(let j=0;j<5;j++)for(let i=-1;i<=1;i++){
   const u=i*.775+(j%2?.175:-.175),y=.2+j*.25;
   d(u-.125,y,-1.55,u+.125,y+.1,-1.4375,[32,35,31,33][(j+i+1)%4]);
   d(u-.025,y+.0375,-1.5625,u+.025,y+.075,-1.55,11);
  }
  fit(s,d,'Fort • climbing holds','wall',f,1,0,slots);
  // A ship's wheel on the inside of the north guard. Turn the ring
  // into the XY plane, leaving air between each pair of spokes.
  const wheel=(u,b,v,U,B,V,m)=>d(u,h+.7125+v,b,U,h+.7125+V,B,m);
  wheel(-.0625,-1.25,-.0625,.0625,-.8875,.0625,40);
  cylinder(wheel,0,-.9875,0,.3125,.075,32,32,.2625);
  for(const k of hands){
   wheel(-.025,-.975,k*.15-.1375,.025,-.925,k*.15+.1375,31);
   wheel(k*.15-.1375,-.975,-.025,k*.15+.1375,-.925,.025,31);
  }
  cylinder(wheel,0,-.8875,0,.0875,.0375,55,8);
  fit(s,d,'Fort • red helm','trim',f,1);
 }
 stairs(s,f,high);
}

function playground(s,x,z){
 const d=pen(x,grade,z);
 // Two contrasting fall zones and an open curb at each path.
 for(const [u,v] of [[-11.5,6.4],[-7,8.15]]){
  for(let j=-10;j<=10;j++){
   const r=Math.sqrt(1.3125**2-(j*.125)**2);
   d(u-r,0,v+j*.125-.0625,u+r,.05,v+j*.125+.0625,33)[8]=.12;
  }
 }
 d(-14,0,-1.25,-2.75,.05,9.7,37)[8]=.46;
 d(-14.1,0,-1.35,-2.65,.125,-1.25,cedar);
 for(const u of [-14.1,-2.75])d(u,0,-1.25,u+.1,.125,9.8,cedar);
 for(const [a,b] of [[-14,-12.5],[-10.5,-8.1],[-5.9,-2.75]])d(a,0,9.7,b,.125,9.8,cedar);
 pave(s,d,'Playground • rubber safety bed');
 // A painted hopscotch run down the free side of the mat. Each digit
 // and chalk border has the same one-cell depth as the court lines.
 const chalk=pen(x-4.35,ground,z+8.425);
 let number=1;
 for(let j=0;j<7;j++){
  const row=j%2?[-.325,.325]:[0],v=-.65*j;
  for(const u of row){
   for(const k of hands){
    chalk(u-.3,0,v+k*.2875-.0125,u+.3,.0125,v+k*.2875+.0125,j%2?23:22);
    chalk(u+k*.2875-.0125,0,v-.275,u+k*.2875+.0125,.0125,v+.275,j%2?23:22);
   }
   letters((l,h,b,r,H,B,m)=>chalk(l,b,-H,r,B,-h,m),String(number++),u,-v-.13125,0,.0375,22,1,.0125);
  }
 }
 pave(s,chalk,'Playground • hopscotch');
 tower(s,x-11.5,z+2,false);
 tower(s,x-7,z+2,true);
}

// For narrow raking members keep the swept wire/beam in the contact
// grid. A cut through any course interrupts just that fitted strip.
function strips(s,x,y,z){
 const runs=[],bands=[];
 function line(a,b,n,w,d,m,gauge){
  const edge=([u,h,v])=>[x+u-w/2,y+h,z+v-d/2,x+u+w/2,z+v+d/2];
  const first=runs.length,low=edge(a),high=edge(b);
  const sample=(k,i)=>cell(low[k]+(high[k]-low[k])*i/n+1e-9);
  for(let j=0;j<n;j++){
   const x0=sample(0,j),x1=sample(0,j+1),z0=sample(2,j),z1=sample(2,j+1);
   const q=[Math.min(x0,x1),sample(1,j),Math.min(z0,z1),
    Math.max(x0,x1)+cell(w),sample(1,j+1),Math.max(z0,z1)+cell(d),m];
   q[8]=gauge*w*d/((q[3]-q[0])*(q[5]-q[2])*S*S);
   runs.push(q);
  }
  bands.push({first,end:runs.length,low,high});
 }
 function send(kind,tag,f=null,seat=0,strength){
  const n=s.add(kind,runs,f,seat,{tag,bay:0,strength});
  n.stock=true;n.surface=slateProfile(n,{bands});
 }
 return {line,send};
}

function swings(s,x,z){
 const f=structure(s,'Playground • triple swings',x,z),d=pen(x,ground,z);
 const bed=pen(x,grade,z);
 for(const u of [-1.85,0,1.85])for(let j=-4;j<=4;j++){
  const w=.6-.01875*j*j;
  bed(u-w,0,.25*j-.125,u+w,.05,.25*j+.125,2)[7]=Math.max(0,12-3*Math.abs(j));
 }
 bed(-3.55,0,-2.4125,3.55,.05,2.4125,15)[8]=.31;
 for(const k of hands){
  bed(k*3.6-.05,0,-2.5,k*3.6+.05,.1125,2.5,cedar);
  bed(-3.55,0,k*2.45625-.04375,3.55,.1125,k*2.45625+.04375,cedar);
 }
 pave(s,bed,'Swings • bark and worn heels');
 for(const k of hands){
  const u=3*k;
  for(const j of hands){
   const brace=strips(s,x,ground,z);
   brace.line([u,0,j*1.175],[u,2.85,j*.1125],24,.15,.15,cedar,1);
   brace.send('post','Swings • splayed timber leg',f,0,55000);
  }
  d(u-.1625,2.85,-.2625,u+.1625,3.0875,.2625,green)[8]=.08;
  d(u-.0875,2.85,-.1375,u+.0875,3.1625,.1375,31)[8]=.06;
  for(const j of hands)for(const p of hands){
   const v=j*.08125;
   d(u+v-.025,2.925,p*.275-.0125,u+v+.025,2.975,p*.275+.0125,aluminium);
  }
  for(const j of hands)d(u+j*.175-.0125,2.925,-.05,u+j*.175+.0125,3.0125,.05,aluminium);
 }
 d(-3.3375,2.85,-.1,3.3375,3.0625,.1,oak);
 fit(s,d,'Swings • header and steel saddles','beam',f,1);
 for(const u of [-1.85,0,1.85]){
  const h=u<0?.425:u>0?.4625:.525,paint=u===0?32:31;
  // The belt turns up over pressed-steel tabs. The middle seat has a
  // high toddler back and safety bar. All six chains have real hangers.
  d(u-.225,h,-.125,u+.225,h+.0375,.125,37);
  if(!u){
   d(-.225,h+.0375,-.125,.225,h+.325,-.0875,green)[8]=.19;
   d(-.275,h+.225,.0875,.275,h+.2875,.1375,paint)[8]=.14;
   d(-.0375,h+.0375,.0875,.0375,h+.225,.125,37);
  }
  for(const k of hands){
   const a=u+k*.325;
   for(let j=0;j<4;j++){
    const b=u+k*(.2375+j*.025);
    d(b-.0125,h+.025*j,-.125,b+.0125,h+.0625+.025*j,.125,37);
   }
   d(a-.025,h+.125,-.0875,a+.025,h+.1875,.0875,aluminium);
   d(a-.025,h+.1875,-.025,a+.025,h+.825,.025,paint)[8]=.13;
   d(a-.0125,h+.825,-.0125,a+.0125,2.725,.0125,11)[8]=.14;
   for(let j=0;j<11;j++){
    const v=h+.85+j*.125;
    d(a-.025,v,-.0125,a+.025,v+.05,.0125,36)[8]=.09;
   }
   d(a-.05,2.725,-.0625,a+.05,2.85,.0625,iron);
   d(a-.025,2.7625,-.075,a+.025,2.8125,.075,aluminium);
  }
  fit(s,d,u?'Swings • suspended rubber belt':'Swings • bucket seat','trim',f,1);
 }
}

// Register all the mouldings on the same scanlines. A ring and its
// infill then share whole edges rather than leaving tiny slivers of trim.
function octagon(d,y,Y,r,m,hole=0,gauge=1){
 const half=(a,v)=>v>=a?0:Math.min(a,Math.SQRT2*a-v);
 const outer=cell(r),inner=cell(hole);
 for(let j=0;j<outer;){
  const end=Math.min(j+5-j%5,j<inner?inner:outer);
  const lo=j*S,hi=end*S,v=(lo+hi)/2,a=half(r,v),b=half(hole,v);
  j=end;
  for(const sign of hands){
   const z=sign<0?-hi:lo,Z=sign<0?-lo:hi;
   if(!b)d(-a,y,z,a,Y,Z,m)[8]=gauge;
   else for(const k of hands)d(k<0?-a:b,y,z,k<0?-b:a,Y,Z,m)[8]=gauge;
  }
 }
}

// Loft the four straight eaves and fold the clipped hips between them.
// Successive ribs share an edge at *both* rings. The inner octagon is
// open all the way up to the lantern, including in the collision stock.
function bandstandRoof(s,f){
 const roof=pitchedRoof({s,f},ground);
 const low=3.45,high=4.9,t=.225,n=20;
 const loft=shape=>roof.band(low,high,22,shape(3.075,1.275),shape(.525,.2125),43,.23);
 for(const k of hands){
  loft((r,q)=>[-q,k*(r+t/2)-t/2,q,k*(r+t/2)+t/2]);
  roof.send('roof',1,0,'Bandstand • slate pitches');
  loft((r,q)=>[k*(r+t/2)-t/2,-q-t,k*(r+t/2)+t/2,q+t]);
  roof.send('roof',1,0,'Bandstand • slate pitches');
  for(const j of hands){
   for(let i=0;i<n;i++)loft((r,q)=>{
    const w=(r-q)/n,u=q+i*w,v=r-i*w;
    return [k*(u+w/2)-w/2,j*(v+(t-w)/2)-(t+w)/2,
            k*(u+w/2)+w/2,j*(v+(t-w)/2)+(t+w)/2];
   });
   roof.send('roof',1,0,'Bandstand • folded slate hip');
  }
 }
 // White louvres, a copper bonnet and a gilded ball above the apex.
 const d=pen(f.x,ground,f.z);
 octagon(d,4.9,4.975,.75,white,.45);
 octagon(d,4.975,5.35,.5,40,.4);
 for(let j=0;j<4;j++)octagon(d,4.9875+j*.0875,5.0375+j*.0875,.55,white,.5);
 octagon(d,5.35,5.425,.65,white);
 fit(s,d,'Bandstand • louvred lantern','trim',f,1);
 roof.band(5.425,5.7875,10,[-.65,-.65,.65,.65],[-.1,-.1,.1,.1],24,.012);
 roof.send('roof',1,0,'Bandstand • copper bonnet');
 for(const [y,h,r] of [[5.7875,.075,.125],[5.8625,.1375,.0375],[6,.0625,.0875],[6.0625,.075,.1125],[6.1375,.05,.075],[6.1875,.1875,.025]])
  cylinder(d,0,y,0,r,h,55,6);
 fit(s,d,'Bandstand • brass finial','trim',f,1);
 // An opal pendant hangs from the cap, clear of the open octagonal
 // throat. The skinned bands, stem and shade all go with the roof.
 for(const [y,Y,r,m] of [[3.425,3.5,.05,55],[3.5,3.55,.1625,55],[3.55,3.6125,.2,18],
  [3.6125,3.825,.2375,18],[3.825,3.8875,.2,18],[3.8875,3.95,.25,55],
  [3.95,4.0125,.125,55],[4.0125,5.35,.025,55]])cylinder(d,0,y,0,r,Y-y,m,8);
 fit(s,d,'Bandstand • brass and opal pendant','trim',f,1);
}

// The last show was abandoned mid-set. Keep the centre aisle and both
// stairs clear. The feet, mic grille and amp knobs are all shot stock.
function stageKit(s,f){
 const d=pen(f.x+.175,ground+.45,f.z);
 // Tolex cabinet, recessed cloth grille and a brushed control panel.
 for(const k of hands)for(const v of [-1.75,-1.3625])
  d(-1.25+k*.3625-.05,0,v,-1.25+k*.3625+.05,.075,v+.075,37);
 d(-1.725,.075,-1.8,-.775,1.1,-1.275,56)[8]=.088;
 d(-1.675,.1375,-1.275,-.825,.925,-1.25,46)[7]=14;
 for(let j=0;j<12;j++){
  const u=-1.65+j*.07;
  d(u,.15,-1.25,u+.0125,.9125,-1.2375,29);
 }
 for(const h of [.1125,.925])d(-1.7,h,-1.275,-.8,h+.025,-1.225,aluminium);
 d(-1.65,.95,-1.275,-.85,1.0625,-1.25,24);
 for(let j=0;j<5;j++){
  const u=-1.55+j*.1125;
  d(u-.0375,.975,-1.25,u+.0375,1.0375,-1.2125,iron);
  d(u,.9875,-1.2125,u+.0125,1.0375,-1.2,34);
 }
 d(-.9625,.9875,-1.25,-.9125,1.0375,-1.225,18);
 for(const u of [-1.4375,-1.1125])d(u,1.1,-1.5625,u+.05,1.175,-1.4875,aluminium);
 d(-1.4375,1.175,-1.5625,-1.0625,1.2125,-1.4875,37);
 fit(s,d,'Bandstand • valve amp and woven grille','furniture',f);

 // Chrome bullet microphone with a dark capsule behind the louvers.
 const mic=pen(f.x+.725,ground+.45,f.z+.475);
 cylinder(mic,0,0,0,.225,.0375,29,10);
 for(const [a,b,r,m] of [[.0375,.1,.075,iron],[.1,.95,.025,aluminium],
  [.95,1.025,.0375,37],[1.025,1.425,.0125,aluminium],[1.425,1.475,.05,11]])
  mic(-r,a,-r,r,b,r,m);
 mic(-.0875,1.475,-.075,.0875,1.7125,.0625,iron);
 for(const k of hands){
  const u=k*.075;
  mic(u-.0125,1.475,.0625,u+.0125,1.7125,.1,aluminium);
 }
 for(let j=0;j<6;j++){
  const h=1.4875+j*.0375;
  mic(-.0625,h,.0625,.0625,h+.0125,.0875,aluminium);
 }
 mic(-.0625,1.7125,-.05,.0625,1.7375,.0875,aluminium);
 fit(s,mic,'Bandstand • chrome microphone','furniture',f);
 // A set list and a loose lead, kept flat against the deck.
 d(-.0625,0,.55,.25,.0125,.9625,57);
 for(let j=0;j<5;j++){
  const v=.6125+.0625*j;
  d(-.025,.0125,v,.1875-(j%3)*.0375,.025,v+.0125,46);
 }
 d(.525,0,-.825,.55,.025,.25,37);
 d(-1.025,0,-.85,.55,.025,-.825,37);
 d(-1.025,0,-1.3125,-1,.025,-.85,37);
 d(-1.025,.025,-1.3125,-1,.075,-1.2875,37);
 fit(s,d,'Bandstand • set list and jack lead','furniture',f);
}

function bandstand(s,x,z){
 const f=structure(s,'Sweet Hollow bandstand',x,z),d=pen(x,ground,z);
 const a=2.5,b=1.0375;
 // Red brick plinth, stepped skirting and tongue-and-groove stage.
 octagon(d,-.05,.175,2.825,7,0,.28);
 octagon(d,.175,.2375,2.875,white,2.6);
 octagon(d,.175,.4,2.6,cedar,0,.33);
 octagon(d,.2375,.4,2.8,white,2.6);
 for(let j=-14;j<=14;j++){
  const v=j*.1875,w=Math.min(2.7875,3.975-Math.abs(v));
  d(-w,.425,v,w,.45,v+.0125,cedar);
 }
 octagon(d,.4,.45,2.875,oak);
 fit(s,d,'Bandstand • octagonal stage','slab',f);
 for(let i=0;i<2;i++){
  const v=2.875+i*.375,h=.3-i*.15;
  d(-1.075,-.05,v,1.075,h-.05,v+.375,7);
  d(-1.075,h-.05,v,1.075,h,v+.375,28);
 }
 fit(s,d,'Bandstand • limestone steps','stair',f);
 for(let side=0;side<4;side++){
  const q=pen(x,ground,z,side);
  for(const k of hands){
   const u=k*b;
   for(const [lo,hi,r,m] of [[.45,.5375,.175,white],[.5375,.9625,.1375,white],
    [.9625,1.025,.1625,white],[1.025,1.0625,.1375,55],[1.0625,2.875,.1,white],
    [2.875,2.9375,.125,white],[2.9375,2.975,.15,55],[2.975,3.075,.175,white]])
    q(u-r,lo,a-r,u+r,hi,a+r,m)[8]=m===55?.036:1;
   post(s,q,f,'Bandstand • painted timber column',300000);
  }
 }
 const cuts=f.nodes.filter(n=>n.kind==='post').flatMap(n=>n.peek().map(a=>a.slice()));
 for(let side=0;side<4;side++){
  const q=pen(x,ground,z,side);
  // Three straight bays plus four diagonal returns. Leave the whole
  // street-facing bay clear for musicians and for the player capsule.
  function fence(diagonal){
   const width=diagonal?a-b:2*b;
   const at=t=>diagonal?[b+t,a-t]:[t-b,a];
   const count=diagonal?10:11;
   for(let i=1;i<count;i++){
    const [u,v]=at(width*i/count);
    for(const [y,Y,r] of [[.6125,.7375,.0375],[.7375,1.125,.025],[1.125,1.2375,.0375]])
     q(u-r,y,v-r,u+r,Y,v+r,white);
   }
   const n=diagonal?24:1;
   for(let i=0;i<n;i++){
    const [u,v]=at(width*i/n),[U,V]=at(width*(i+1)/n);
    for(const [y,Y,r,m] of [[.5375,.6125,.05,white],[1.2375,1.3125,.0625,white],[1.3125,1.3625,.075,oak]])
     q(u,y,V-r,U,Y,v+r,m);
   }
  }
  if(side!==0)fence(false);
  fence(true);
  fit(s,q,'Bandstand • turned balustrade','trim',f,0,0,cuts);
  // Keep the corbels on the underside of the ring when it comes down.
  for(const k of hands)for(let j=0;j<8;j++){
   const w=.15+j*j*.009,v=2.65+.05*j;
   q(k>0?b-w:-b,v,a-.05,k>0?b:w-b,j===7?3.075:v+.05,a+.05,white);
  }
  fit(s,q,'Bandstand • scroll brackets','trim',f,1,0,cuts);
 }
 // A continuous seat crosses every capital. White and dark reveals
 // step out to the full drip edge under the slate.
 octagon(d,3.075,3.2875,2.875,white,2.275,.52);
 octagon(d,3.2875,3.35,3.1,cedar,2.25,.46);
 octagon(d,3.35,3.4125,3.3125,white,2.25,.46);
 octagon(d,3.4125,3.45,3.325,35,2.3,.035);
 fit(s,d,'Bandstand • cornice and tie ring','slab',f,1);
 bandstandRoof(s,f);
 stageKit(s,f);
}

function picnicTable(s,x,z,linen){
 const d=pen(x,ground,z);
 for(const k of hands){
  const u=k*.825;
  d(u-.075,.3,-.9,u+.075,.4,.9,cedar);
  d(u-.1,.6125,-.4375,u+.1,.7,.4375,cedar);
  for(const j of hands){
   for(let i=0;i<10;i++){
    const v=j*(.5625-.0375*i);
    d(u-.05,.0675*i,v-.0625,u+.05,.0675*(i+1),v+.0625,cedar);
   }
   d(u-.0375,.4,j*.725-.0375,u+.0375,.4625,j*.725+.0375,aluminium);
  }
 }
 d(-.775,.3125,-.075,.775,.3875,.075,40);
 for(const k of hands)for(const v of [.625,.8])
  d(-1.225,.4,k*v-.08125,1.225,.4625,k*v+.08125,oak)[7]=v>.7?9:3;
 for(let j=-2;j<=2;j++){
  const v=.175*j;
  d(-1.2,.7,v-.08125,1.2,.7625,v+.08125,oak)[7]=[8,3,6,1,10][j+2];
  for(const k of hands)d(k*.825-.025,.7625,v-.025,k*.825+.025,.775,v+.025,36);
 }
 fit(s,d,'Pavilion • trestle table and twin benches','furniture');
 if(linen){
  // Fold a checked cloth over the near edge. Leave the other table
  // empty for a clear view of the bolted slats and through stretcher.
  for(let i=0;i<9;i++)for(let j=0;j<9;j++){
   const u=-.65+i*.1,v=-.4375+j*.1;
   d(u,.7625,v,u+.1,.775,v+.1,(i+j)%2?39:38)[8]=.07;
   if(j===8)d(u,.55,.45,u+.1,.7625,.4625,i%2?39:38)[8]=.07;
  }
  cylinder(d,-.175,.775,0,.1625,.025,34,10);
  for(const [a,b,r,m] of [[.775,1.0625,.0875,33],[1.0625,1.1,.075,aluminium],[1.1,1.1625,.0625,41]])
   cylinder(d,.125,a,-.15,r,b-a,m,7);
  fit(s,d,'Pavilion • checked cloth, plate and flask','furniture');
 }
}

function barbecue(s,x,z){
 const base=pen(x,grade,z);
 base(-1.6,0,-.875,1.6,.05,1.625,20);
 pave(s,base,'Barbecue • granite apron');
 const d=pen(x,ground,z);
 d(-1.2,0,-.475,1.2,.1125,.475,26);
 // Open wood store below the firebox. A through vent interrupts the
 // back course. Both brick returns support the iron fire tray.
 for(const u of [-1.15,-.65,.45,.95])d(u,.1125,-.45,u+.2,.775,.45,7);
 d(-.45,.1125,-.45,.45,.675,-.275,26);
 for(const k of hands){
  const u=k*.8;
  d(u-.4375,.775,-.525,u+.4375,.8625,.525,28);
  d(k*.525-.1125,.8625,-.45,k*.525+.1125,1.275,.45,7);
  d(k*.525-.1375,1.275,-.475,k*.525+.1375,1.3375,.475,26);
 }
 d(-.45,.675,-.45,.45,.75,.45,iron)[8]=.14;
 d(-.45,.75,-.45,.45,.85,-.275,7);
 d(-.45,.9375,-.45,.45,1.275,-.275,7);
 d(-.425,1.275,-.475,.425,1.3375,-.25,26);
 // Fuel is a single charge underneath separate black briquettes.
 d(-.3625,.75,-.2375,.3625,.825,.35,17);
 for(let i=-3;i<=3;i++)for(let j=0;j<5;j++){
  const u=i*.1,v=j*.1125-.225;
  d(u-.04375,.825,v,u+.04375,.875+((i+j)&1)*.025,v+.0875,19);
 }
 for(const v of [-.2375,.375])d(-.45,.9375,v,.45,.975,v+.0375,iron);
 for(let i=-6;i<=6;i++)d(.0625*i-.0125,.975,-.2375,.0625*i+.0125,1,.4125,11);
 for(const k of hands)d(k*.25-.0125,.975,.4125,k*.25+.0125,1,.6,11);
 d(-.325,.9625,.6,.325,1.0125,.6625,40);
 for(let j=0;j<3;j++)for(let i=0;i<4-j;i++){
  const u=(i+j*.5-1.5)*.175,v=.1125+j*.125;
  d(u-.075,v,-.2,u+.075,v+.125,.3,15);
  d(u-.0625,v+.0125,.3,u+.0625,v+.1125,.325,oak);
 }
 fit(s,d,'Brick BBQ • charcoal, iron grate and split logs');
}

function pavilion(s,x,z){
 const f=structure(s,'Park • picnic pavilion',x,z),d=pen(x,ground,z);
 d(-4.625,-.05,-3.25,4.625,0,3.25,21);
 pave(s,d,'Pavilion • cast picnic pad');
 for(const u of [-3.9,0,3.9])for(const k of hands){
  const v=k*2.5;
  for(const [a,b,r,m] of [[0,.425,.1875,7],[.425,.5,.2125,28],[.5,.625,.125,iron],
    [.625,2.6875,.1,cedar],[2.6875,2.75,.15,oak]]){
   const q=d(u-r,a,v-r,u+r,b,v+r,m);
   if(m===iron)q[8]=.09;
  }
  post(s,d,f,'Pavilion • brick pier and cedar post',520000,0,u>0?1:0);
 }
 for(const k of hands){
  const l=k<0?-4.5:0,r=k<0?0:4.5;
  for(const j of hands){
   const v=j*2.5;
   d(l,2.75,v-.1625,r,2.9875,v+.1625,cedar);
   d(l,2.9875,v-.175,r,3.05,v+.175,oak);
   for(const at of [.8,2.375,3.9]){
    const a=k*at;
    d(a-.075,2.8875,j*2.825-.175,a+.075,3.05,j*2.825+.175,cedar);
   }
  }
  for(const u of [0,1.95,3.9]){
   const a=k*u;
   d(Math.max(l,a-.125),2.775,-2.3375,Math.min(r,a+.125),3.05,2.3375,cedar);
  }
  fit(s,d,'Pavilion • exposed tie beams','slab',f,1,k<0?0:1);
  const roof=pitchedRoof({s,f},ground);
  for(const j of hands){
   const slope=(u,U,v)=>[u,v-.15,U,v+.15];
   roof.band(3.05,4.45,24,slope(l,r,j*3.025),slope(l,r,j*.15),13,.19);
   // Sample the rafter on precisely the first 21 tile courses. Its
   // lower cut sits on the header, its upper cut clears the king post.
   for(const at of [.8,2.375,3.9]){
    const edge=v=>[k*at-.075,j*(v-.1125)-.1125,k*at+.075,j*(v-.1125)+.1125];
    roof.band(3.05,4.275,21,edge(2.875),edge(2.875*3/24),oak,1);
   }
   const end=k*4.55;
   roof.band(3.05,4.45,24,slope(end-.05,end+.05,j*3.025),slope(end-.05,end+.05,j*.15),cedar,1);
   roof.send('roof',1,k<0?0:1,'Pavilion • clay tile and exposed rafters');
  }
  const u=k*3.9;
  d(u-.1,3.05,-.1,u+.1,4.3875,.1,cedar);
  d(u-.125,3.05,-.1375,u+.125,3.1875,.1375,iron)[8]=.05;
  d(l,4.45,-.175,r,4.525,.175,24)[8]=.037;
  for(const j of hands){
   const v=j*3.075;
   d(l,2.875,v-.075,r,3.05,v+.075,green)[8]=.11;
   d(l,2.9625,v+j*.075-.0375,r,3.0125,v+j*.075+.0375,24)[8]=.045;
  }
  fit(s,d,'Pavilion • king post, copper ridge and drip mould','trim',f,1,k<0?0:1);
  const braces=strips(s,x,ground,z);
  for(const j of hands){
   braces.line([u,3.05,j*1.55],[u,3.9125,j*.1625],16,.125,.125,oak,1);
   for(const a of [0,u]){
    const t=a===0?k:-k;
    braces.line([a+t*.15,2.025,j*2.5],[a+t*.85,2.75,j*2.5],10,.1,.125,oak,1);
   }
  }
  braces.send('trim','Pavilion • diagonal knee braces',f,1);
  picnicTable(s,x+k*2.05,z,k<0);
 }
 barbecue(s,x-6.25,z);
}

// Markings are 50 mm paint strokes, including the curved portions.
// Sweep the annulus over the full depth of each scanline at tangencies.
function arc(d,z,r,lo,hi,m=22){
 const n=Math.ceil((hi-lo)/.0375),chord=(a,b)=>Math.sqrt(Math.max(0,a*a-b*b));
 for(let i=0;i<n;i++){
  const v=lo+i*(hi-lo)/n,V=lo+(i+1)*(hi-lo)/n;
  const a=chord(r-.025,Math.max(Math.abs(v),Math.abs(V)));
  const b=chord(r+.025,v*V<0?0:Math.min(Math.abs(v),Math.abs(V)));
  for(const k of hands)d(k<0?-b:a,0,z+v,k<0?-a:b,.0125,z+V,m)[8]=.09;
 }
}

function halfCourt(s,x,z){
 const d=pen(x,grade,z);
 // The coloured lane and matching apron replace the top of the blacktop.
 d(-2.45,.0375,0,2.45,.05,5.8,33)[8]=.12;
 for(const k of hands)d(k*7.875-.375,.0375,0,k*7.875+.375,.05,13.5,35)[8]=.11;
 d(-8.25,.0375,-1.125,8.25,.05,0,35)[8]=.11;
 d(-8.375,0,-1.75,8.375,.05,14.375,4);
 pave(s,d,'Basketball • asphalt half-court');
 const p=pen(x,ground,z);
 for(const k of hands){
  for(const [u,start,end] of [[7.5,0,13.5],[2.45,0,5.8],[6.6,0,3],[1.25,1.2,1.575]])
   p(u*k-.025,0,start,u*k+.025,.0125,end,22);
  for(const v of [1.75,2.725,3.575,4.425,5.275])
   p(k*2.575-.125,0,v,k*2.575+.125,.0125,v+.0625,22);
  for(const v of [8.25,12.25])p(k*7.625-.125,0,v,k*7.625+.125,.0125,v+.0625,22);
 }
 for(const v of [0,5.8,13.5]){
  const u=v===5.8?2.45:7.525;
  p(-u,0,v-.025,u,.0125,v+.025,22);
 }
 arc(p,1.575,6.75,Math.sqrt(6.75**2-6.6**2),6.775);
 arc(p,1.575,1.25,0,1.275);
 arc(p,5.8,1.8,-1.825,1.825);
 arc(p,13.5,1.8,-1.825,0,23);
 const paint=(u,h,v,U,H,V,m)=>p(u,v,-H,U,V,-h,m);
 letters(paint,'SH',0,-13.075,0,.125,23,2,.0125);
 pave(s,p,'Basketball • key, hash marks and three-point arc');
 backstop(s,x,z-1.45);
 basket(s,x,z);
 bleachers(s,x+9.5,z+7);
}

function backstop(s,x,z){
 // Individual fence bays and two adjacent layers of woven wire. Each
 // diamond is open to a round. No glass or invisible collision sheets.
 for(let i=-2;i<=2;i++){
  const u=i*2.5,d=pen(x+u,ground,z);
  d(-.15,0,-.1375,.15,.0625,.1375,36);
  d(-.0375,.0625,-.05,.05,3.475,.05,11);
  d(-.0625,3.475,-.0625,.075,3.55,.0625,36);
  for(const h of [.075,3.35]){
   if(i<2)d(.05,h,-.0375,2.45,h+.075,.0375,11);
   d(-.05,h,-.0625,.0625,h+.075,.0625,36);
  }
  fit(s,d,'Backstop • galvanized post and rails','trim');
  if(i===1)scoreboard(s,x+u,z);
  if(i===2)continue;
  const mesh=strips(s,x+u+.05625,ground+.15,z);
  // Parameterise by diamond rows. The end wires terminate against the
  // side stiles, even on the clipped triangles above the bottom rail.
  for(const k of hands)for(let j=-7;j<8;j++){
   const a=Math.max(0,-j),b=Math.min(8,8-j);
   const end=t=>[k>0?.3*(j+t):2.4-.3*(j+t),.4*t,k*.00625];
   mesh.line(end(a),end(b),(b-a)*8,.0125,.0125,36,.09);
  }
  mesh.send('trim','Backstop • chain-link mesh');
 }
}

// A hand-flipped score left on the backstop. All four number cards
// hang from the post, proud of the mesh and behind the baseline.
function scoreboard(s,x,z){
 const d=pen(x,ground,z);
 for(const h of [1.7,2.475]){
  d(-.8125,h,.05,.8125,h+.075,.125,11);
  for(const u of [-.7375,.6625])d(u,h,.125,u+.075,h+.075,.1625,30);
 }
 d(-.925,1.575,.1625,.925,2.675,.2375,green)[8]=.056;
 d(-.95,2.675,.125,.95,2.7375,.3625,36)[8]=.09;
 d(-.925,1.575,.2375,.925,1.625,.2625,aluminium);
 for(const k of hands){
  const u=k*.45;
  letters(d,k<0?'HOME':'AWAY',u,2.3375,.2375,.03125,39,1,.0125);
  for(const j of hands){
   const v=u+j*.1875;
   d(v-.175,1.7125,.2375,v+.175,2.25,.275,k<0?56:32)[8]=.087;
   for(const m of hands){
    const l=v+m*.1;
    d(l-.0125,2.175,.275,l+.0125,2.275,.3,aluminium);
    d(l-.0125,2.25,.2375,l+.0125,2.275,.275,aluminium);
   }
   letters(d,j<0?'2':k<0?'4':'3',v,1.775,.275,.05,34,1,.0125);
  }
 }
 fit(s,d,'Backstop • enamel flip scoreboard','trim');
}

function basket(s,x,z){
 const d=pen(x,ground,z);
 // Set the clear backboard 1.20 m inside the baseline. The 45 cm
 // throat sits at 3.05 m and is open right through the knotted net.
 d(-.3125,0,-1.1625,.3125,.0875,-.5375,11);
 for(const k of hands)for(const j of hands)
  d(k*.2375-.025,.0875,-.85+j*.225-.025,k*.2375+.025,.1375,-.85+j*.225+.025,aluminium);
 d(-.1125,.0875,-.9625,.1125,3.525,-.7375,11);
 d(-.1625,.0875,-1.0125,.1625,2.05,-.6875,33)[8]=.065;
 d(-.1625,1.875,-.6875,.1625,1.9375,-.675,23);
 d(-.1125,3.3,-.7375,.1125,3.525,1.1125,11);
 d(-.075,2.9625,1,.075,3.9,1.1625,11);
 for(const v of [2.9625,3.85])d(-.8625,v,1.1,.8625,v+.0625,1.1625,11);
 fit(s,d,'Basketball • cantilever and padded steel standard','mast');
 const truss=strips(s,x,ground,z);
 truss.line([0,2.325,-.675],[0,3.3,.8],21,.125,.125,11,.068);
 truss.send('trim','Basketball • goal brace');
 for(const k of hands){
  d(.8875*k-.025,2.9,1.15,.8875*k+.025,3.975,1.225,aluminium);
  d(.2875*k-.025,3.025,1.2,.2875*k+.025,3.5,1.2125,22);
 }
 for(const h of [2.9,3.925])d(-.8625,h,1.15,.8625,h+.05,1.225,aluminium);
 for(const h of [3.025,3.45])d(-.2625,h,1.2,.2625,h+.05,1.2125,22);
 d(-.9125,2.85,1.125,.9125,2.9,1.25,33)[8]=.09;
 d(-.8625,2.95,1.1625,.8625,3.925,1.2,10);
 fit(s,d,'Basketball • clear glass backboard and bank square','sash');
 d(-.15,2.9125,1.225,.15,3.075,1.2625,iron);
 d(-.1,3,1.2625,.1,3.05,1.375,orange)[8]=.13;
 for(const u of [-.1,.1])d(u-.025,2.95,1.2625,u+.025,3,1.2875,aluminium);
 cylinder(d,0,3.025,1.575,.25,.025,orange,40,.225);
 // Converging diamond lacing. The horizontal sections are one cell
 // thick and the throat stays clear for the whole drop.
 const knot=(i,j)=>{
  const a=Math.PI*(i+(j%2)*.5)/5,r=[.2375,.2,.1625,.125,.125][j];
  return [r*Math.cos(a),1.575+r*Math.sin(a)];
 };
 for(let j=0;j<4;j++)for(let i=0;i<10;i++)for(const k of [0,j%2?1:-1]){
  const [a,b]=knot(i,j),[A,B]=knot(i+k,j+1);
  let u=a,v=b;
  for(let l=1;l<=4;l++){
   const U=a+(A-a)*l/4,V=b+(B-b)*l/4,h=3.025-j*.1-.025*l;
   d(Math.min(u,U)-.00625,h,Math.min(v,V)-.00625,Math.max(u,U)+.00625,h+.025,Math.max(v,V)+.00625,39)[8]=.045;
   u=U;v=V;
  }
 }
 fit(s,d,'Basketball • orange breakaway rim and net','trim');
}

function bleachers(s,x,z){
 // The local front faces west. The two banks share only the concrete
 // strip and a clear centre aisle with four 175 mm steps.
 const pad=pen(x,grade,z,3);
 pad(-4.55,0,-2.125,4.55,.05,.875,21);
 pave(s,pad,'Bleachers • level strip footing');
 const aisle=pen(x,ground,z,3);
 for(let i=0;i<4;i++){
  const v=-.4*i,h=.175*(i+1);
  aisle(-.725,h-.0625,v-.4,.725,h,v,aluminium);
  aisle(-.725,h-.175,v-.0375,.725,h-.0625,v,36);
  for(const k of hands)aisle(.6625*k-.05,0,v-.4,.6625*k+.05,h-.0625,v,11);
  aisle(-.725,h,v-.0625,.725,h+.0125,v,23);
 }
 fit(s,aisle,'Bleachers • yellow nosing stair');
 for(const k of hands){
  const c=z+2.55*k,d=pen(x,ground,c,3);
  const f=structure(s,'Aluminium bleachers • '+(k>0?'south':'north'),x,c);
  for(let row=0;row<3;row++){
   const v=-row*.8,h=.45+.35*row;
   for(const j of hands){
    const u=j*1.375;
    d(u-.1125,0,v-.125,u+.1125,.05,v+.125,36)[8]=.15;
    d(u-.05,.05,v-.05,u+.05,h-.1125,v+.05,aluminium)[8]=.115;
    post(s,d,f,'Bleachers • hollow aluminium stanchion',45000+row*27500);
   }
   for(const j of hands){
    const u=j*1.375;
    d(u-.0625,h-.1125,v-.2125,u+.0625,h-.0625,v+.2125,11);
    if(row){
     d(u-.05,h-.55,v+.05,u+.05,h-.475,v+.75,11);
     d(u-.05,h-.475,v+.65,u+.05,h-.4625,v+.75,11);
    }
   }
   d(-1.75,h-.0625,v-.1875,1.75,h,v+.1875,aluminium);
   for(const j of [-1,0,1])d(-1.7125,h,v+.1*j-.0125,1.7125,h+.0125,v+.1*j+.0125,36);
   for(const j of hands)d(1.725*j-.025,h-.0625,v-.1875,1.725*j+.025,h,v+.1875,33);
   if(row)for(const u of [.3,.5])d(-1.75,h-.475,v+u-.09375,1.75,h-.425,v+u+.09375,aluminium);
   fit(s,d,'Bleachers • extruded seat and footboard','beam',f,1,row);
  }
  for(const j of hands){
   const u=j*1.375;
   d(u-.0375,1.0375,-1.9375,u+.0375,1.1125,-1.8125,11);
   d(u-.0375,1.1125,-1.9375,u+.0375,1.875,-1.8625,aluminium);
  }
  for(const h of [1.3875,1.6,1.875])d(-1.75,h,-1.9375,1.75,h+.0625,-1.8625,aluminium);
  fit(s,d,'Bleachers • high guard rail','trim',f,1);
 }
 basketball(s,x,ground+.4625,z+3.5);
}

// A scuffed ball left on the first row. Build the rubber channels
// into the skin itself so an impact can't leave a separate black cage.
function basketball(s,x,y,z){
 const d=pen(x,y,z);
 for(let j=-10;j<10;j++)for(let k=-10;k<10;k++){
  const v=j+.5,w=k+.5,r=100-v*v-w*w;
  if(r<=0)continue;
  const half=Math.round(Math.sqrt(r));
  const seam=t=>Math.abs(t+v)<.6||Math.abs(t-v)<.6||Math.abs(Math.abs(w)-3.1-.032*(t-v)**2)<.58;
  let first=-half;
  for(let i=-half;i<half;i++){
   if(i+1<half&&seam(i+.5)===seam(i+1.5))continue;
   d(first*S,(j+10)*S,k*S,(i+1)*S,(j+11)*S,(k+1)*S,seam(i+.5)?37:orange)[8]=.027;
   first=i+1;
  }
 }
 const n=s.add('prop',merge(d.take()),null,0,{tag:'Basketball • seamed ball'});
 n.stock=true;n.surface=S;n.blend=true;
}

function bench(s,x,z,side){
 const d=pen(x,grade,z,side);
 d(-1.225,0,-.475,1.225,.05,.7,21);
 pave(s,d,'Park bench • flagstone');
 for(const k of hands){
  const u=k*.8;
  for(const j of hands){
   const v=j*.1875;
   d(u-.075,.05,v-.1125,u+.075,.1,v+.1125,iron);
   d(u-.0375,.1,v-.0375,u+.0375,.4625,v+.0375,iron);
   d(u-.025,.5125,v-.025,u+.025,.6875,v+.025,green)[8]=.11;
  }
  d(u-.05,.4,-.275,u+.05,.4625,.275,iron);
  d(u-.05,.6875,-.25,u+.05,.7375,.25,green)[8]=.09;
  for(let j=0;j<4;j++){
   const h=.4625+j*.1375,v=-.2375-j*.025;
   d(u-.0375,h,v-.0625,u+.0375,h+.1375,v,iron);
  }
  d(u-.0625,1.0125,-.3875,u+.0625,1.05,-.2875,55);
 }
 for(let j=0;j<5;j++){
  const v=-.2125+.1*j;
  d(-1.0625,.4625,v,1.0625,.5125,v+.0875,j===0?cedar:oak)[7]=[9,4,1,6,10][j];
 }
 for(let j=0;j<3;j++){
  const h=.625+.1375*j,v=-.2625-j*.025;
  d(-1.0625,h,v,1.0625,h+.1125,v+.05,j===2?cedar:oak)[7]=[10,3,6][j];
  for(const k of hands)d(k*.8-.01875,h+.0375,v+.05,k*.8+.01875,h+.075,v+.0625,aluminium);
 }
 d(-.1875,.7875,-.2375,.1875,.85,-.225,55)[10]=6;
 fit(s,d,'Park bench • cast ends and oak slats','furniture');
}

function welcome(s,x,z){
 const d=pen(x,grade,z);
 for(const k of hands){
  const u=k*1.9375;
  d(u-.225,0,-.225,u+.225,.4,.225,26);
  d(u-.25,.4,-.25,u+.25,.475,.25,28);
  d(u-.1125,.475,-.1125,u+.1125,1.7125,.1125,cedar);
  d(u-.15,1.7125,-.15,u+.15,1.7875,.15,white);
  d(u-.125,1.7875,-.125,u+.125,1.85,.125,24)[8]=.09;
  for(const h of [.7,1.45])d(u-.025,h,.1125,u+.025,h+.05,.1375,55);
 }
 d(-1.825,.5,-.0625,1.825,1.625,.0625,green)[8]=.135;
 for(const y of [.5375,1.55])d(-1.7875,y,.0625,1.7875,y+.0375,.0875,55);
 for(const u of [-1.7875,1.75])d(u,.575,.0625,u+.0375,1.55,.0875,55);
 letters(d,'SWEET HOLLOW',0,1.0875,.0625,.0375,white,2,.025);
 letters(d,'COMMUNITY PARK',0,.7375,.0625,.025,white,2,.025);
 for(const k of hands)d(k*1.55-.125,.8125,.0625,k*1.55+.125,.85,.0875,23);
 fit(s,d,'Sweet Hollow Community Park • entrance sign');
 // A brick-edged drift of black-eyed Susans beneath the lettering.
 d(-1.625,0,-.2375,1.625,.1625,.3625,2);
 d(-1.7,0,.3625,1.7,.2,.45,7);
 for(const k of hands)d(k*1.6625-.0375,0,-.2375,k*1.6625+.0375,.2,.3625,7);
 for(let i=-8;i<=8;i++){
  const u=i*.1875,h=.375+.025*((i*i+7)%5),v=i%2?.225:.1125;
  d(u-.125,.1625,v-.1125,u+.125,h-.0875,v+.125,i%3?14:58);
  d(u-.0125,h-.125,v-.0125,u+.0125,h,v+.0125,42);
  d(u-.06875,h,v-.025,u+.06875,h+.0375,v+.025,23);
  d(u-.025,h-.0125,v-.0625,u+.025,h+.05,v+.0625,23);
  d(u-.025,h+.05,v-.025,u+.025,h+.075,v+.025,40);
 }
 fit(s,d,'Park • flower border');
}

// Warm opal cylinders in a four-bar cage. Keep the standards away
// from the clear width of the walk and the long sightline to the flag.
function pathLight(s,x,z){
 const d=pen(x,grade,z);
 d(-.2,0,-.2,.2,.075,.2,20);
 for(const [y,Y,r,m] of [[.075,.15,.1625,iron],[.15,.2125,.1375,iron],[.2125,.25,.125,55],
  [.25,.675,.1,iron],[.675,.75,.1125,iron],[.75,.8125,.0875,55],
  [.8125,2.75,.0625,iron],[2.75,2.8625,.0875,55],[2.8625,2.9375,.15,iron],
  [2.9375,3,.2125,iron],[3,3.45,.15,18],[3.45,3.525,.225,iron],
  [3.525,3.575,.1875,green],[3.575,3.65,.0875,55]])cylinder(d,0,y,0,r,Y-y,m,8);
 for(const k of hands){
  d(-.0125,3,k*.175-.0125,.0125,3.45,k*.175+.0125,iron);
  d(k*.175-.0125,3,-.0125,k*.175+.0125,3.45,.0125,iron);
 }
 const runs=gauges(d.take(),'fixture');
 for(const a of runs)if(a[6]===18)a[10]=3;
 s.add('prop',merge(stock(runs)),null,0,{tag:'Park • opal path lantern'});
}

function walks(s,x,z){
 const d=pen(x,grade,z);
 function path(l,v,r,V){
  const east=r-l>V-v,len=east?r-l:V-v,n=Math.ceil(len/1.8);
  for(let i=0;i<n;i++){
   const a=len*i/n,b=len*(i+1)/n;
   if(east)d(l+a,0,v,l+b-.0125,.05,V,21);
   else d(l,0,v+a,r,.05,v+b-.0125,21);
  }
  d(l,0,v,r,.05,V,16);
 }
 path(-25.125,11.8,14.75,13.6);
 path(-25.125,6.45,-23.375,11.8);
 // Leave a grass verge at the Queen Anne turret's original survey line.
 path(-24.875,4.65,-23.375,6.45);
 path(5.3,5.5,7.45,11.8);
 path(-12.5,9.7,-10.5,11.8);
 path(-8.1,9.7,-5.9,11.8);
 // The spur to the public sidewalk passes west of the fence line.
 path(-4.675,13.6,-2.825,37.475);
 pave(s,d,'Community park • jointed promenade');
 // If the verge has already been planted, fit the last flag around
 // its small tufts. Leave the neighbourhood's own stock untouched.
 const fringe=[];
 d(-4.675,0,37.475,-2.825,.05,38.375,21);
 for(const n of s.nodes)if(n.kind==='road'&&n.bounds[4]>cell(grade)&&
  n.bounds[2]<cell(z+38.375)&&n.bounds[5]>cell(z+37.475)&&
  n.bounds[0]<cell(x-2.825)&&n.bounds[3]>cell(x-4.675)){
  for(const a of n.peek())if(a[4]>cell(grade))fringe.push(a.slice(0,6));
 }
 // The last precast slab reserves its actual footprint with yardEdges
 // when the lawn fringe is planted after us on a fresh build.
 s.add('slab',merge(stock(d.take(),fringe)),null,0,{tag:'Community park • sidewalk entrance',pinned:true});
 welcome(s,x-7.5,z+14.675);
 for(const [u,v] of [[-22.25,11],[-14.8,10.875],[-1.525,10.875],[12.75,11],[-5.4,30]])
  pathLight(s,x+u,z+v);
 for(const [u,v,side] of [[-19.5,11.225,2],[-3.9,11.225,2],[3.375,11.225,2],
  [9.625,11.225,2],[12.5,14.275,0]])bench(s,x+u,z+v,side);
}

export function parkPlayground(s,ox=0,oz=-48){
 const x=cell(ox)*S,z=cell(oz)*S;
 walks(s,x,z);
 playground(s,x,z);
 swings(s,x-19.625,z+7.5);
 pavilion(s,x+21.5,z-8.5);
 bandstand(s,x+6.375,z+1.875);
 halfCourt(s,x+23.125,z+1.375);
}
