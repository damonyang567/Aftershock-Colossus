import {pen,stock,gauges,cylinder} from '../../solid/kit.js';
import {sequence} from '../../solid/matter.js';
import {sine,cosine} from '../../solid/scalar.js';
import {U,S,cell} from '../../solid/runs.js';

// Each plant has its own seed. Moving a bed must not change the wood
// (or the replay of a cut) on the other side of the street.
const turn=2.399963;
const spurOffset=v=>Math.max(-.085,Math.min(.085,v));
function spray(d,x,y,z,w,h,b,m,gauge=.54){
 d(x-w,y-h,z-b,x+w,y+h,z+b,m)[8]=gauge;
}

// Split around the centreline. Bark has two signed four-bit offsets.
// Take one reading per joint and keep it for the next span.
function limb(d,p,q,r0,r1,solid=false){
 const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
 const u=Math.abs(dx),v=Math.abs(dy),w=Math.abs(dz);
 const axis=v>=Math.max(u,w)?1:u>=w?0:2;
 const sign=q[axis]<p[axis]?-1:1;
 const uAxis=(axis+1)%3,vAxis=(axis+2)%3;
 const across=sign*(Math.round(q[uAxis]*U)-Math.round(p[uAxis]*U));
 const up=sign*(Math.round(q[vAxis]*U)-Math.round(p[vAxis]*U));
 const length=Math.sqrt(dx*dx+dy*dy+dz*dz);
 const n=Math.ceil(Math.max(1,across/7,-across/8,up/7,-up/8,length/.56));
 let x=p[0],y=p[1],z=p[2],side=0,rise=0;
 const code=2048+axis*256+136;
 for(let k=1;k<=n;k++){
  const t=k/n,X=p[0]+dx*t,Y=p[1]+dy*t,Z=p[2]+dz*t;
  const r=r0+(r1-r0)*(k-.5)/n;
  const rx=axis===0?.84*r:r,ry=axis===1?.24*r:r,rz=axis===2?.84*r:r;
  const a=d(Math.min(x,X)-rx,Math.max(0,Math.min(y,Y)-ry),Math.min(z,Z)-rz,
            Math.max(x,X)+rx,Math.max(y,Y)+ry,Math.max(z,Z)+rz,15);
  const shift=Math.round(across*t),lift=Math.round(up*t);
  a[10]=code+(shift-side)+16*(lift-rise);
  // The slim island tree uses full-density wood, as in the street kit.
  if(!solid){
   const volume=(a[3]-a[0])*(a[4]-a[1])*(a[5]-a[2])*S*S*S;
   a[8]=Math.max(1,Math.min(32,Math.round(32*Math.PI*r*r*length/(n*volume))))/32;
  }
  x=X;y=Y;z=Z;side=shift;rise=lift;
 }
}

// White bracts sit at the ends of short upturned dogwood spurs. Give
// each flower a real connection to the core so it falls with its twig.
function dogwoodTip(d,p,a){
 const x=p[0]+.24*cosine(a),y=p[1]+.392,z=p[2]+.152*sine(a);
 limb(d,p,[x,y,z],.016,.009);
 d(x-.098,y,z-.042,x+.095,y+.037,z+.043,39)[8]=.19;
 d(x-.04,y-.008,z-.098,x+.046,y+.028,z-.042,39)[8]=.19;
 d(x-.042,y+.02,z+.043,x+.043,y+.059,z+.109,39)[8]=.19;
 d(x-.025,y+.037,z-.026,x+.025,y+.063,z+.024,23)[8]=.05;
}

// Spreading oaks, opposite-branching maples and smaller dogwoods.
// All of a crown travels with its own trunk through the tree solver.
function canopy(s,x,y,z,h,radius,seed,tag){
 const oak=tag==='White oak',flowering=tag==='Flowering dogwood',island=tag==='Island tree';
 const d=pen(x,y,z),leaves=[],rand=sequence(seed),phase=rand()*6.283;
 const gauge=h*(island?.0158:oak?.024:flowering?.017:.0205);
 const lift=island?3.27:flowering?1.34:Math.max(2.58,h*(oak?.258:.302));
 const lean=phase+1.2,skew=flowering?.55:.81+.22*rand();
 const lc=cosine(lean),ls=sine(lean);
 function leader(v){
  const t=v/h,bow=.13*sine(8*t),reach=.4*t+.073*sine(t*13);
  return [reach*lc-bow*ls,v,reach*ls+bow*lc];
 }
 // Irregular buttresses meet the sod. The foot widens again just
 // below the first union, where it takes the weight of the long arms.
 // Inside the iron grate the root flare stays within its centre hole.
 if(island)cylinder(d,0,0,0,.225,.2,15,8);
 else for(let i=0;i<5;i++){
  const a=phase+1.257*i+.31*rand(),l=gauge*(1.89+rand());
  limb(d,leader(.31+rand()*.21),[l*cosine(a),.028,l*sine(a)],gauge*.63,.031);
 }
 let base=leader(island?.17:0),thick=gauge*(island?1.08:1.29);
 function extend(v,r){
  const end=leader(v);
  limb(d,base,end,thick,r,island);
  base=end;thick=r;
 }
 if(!island)extend(.18,gauge*1.08);
 extend(.67,gauge);extend(lift*.8,gauge*.84);

 // Grow a broken, domed fan around a terminal spur. The undersides
 // of the older arms hang down, with young tips lifting into the sun.
 // These are fine-stem volumes. The engine grows ten sprays on each.
 function fan(p,a,reach,exposure,count,keep=count,parent=p){
  const c=cosine(a),b=sine(a),twist=rand()*6.283,arch=(oak?.66:.9)*reach;
  // Spread a smaller set of sprays over the same crown. Compensate
  // for the larger volumes so the leaves still weigh the same.
  const factor=keep===count?1:island?1.31:1.45;
  const mass=(island?.395:.54)*count/(keep*factor*factor*factor);
  for(let j=0;j<keep;j++){
   const t=Math.sqrt((j+.32)/keep)*1.14,yaw=twist+turn*j+.4*rand();
   const u=reach*(cosine(yaw)*t+.08),v=reach*sine(yaw)*t*(.72+.23*rand());
   const rise=((.82-t*t)*arch+(.47-rand())*.52+u*(oak?.07:.23))*(flowering?.58:1);
   const light=exposure+rise*.52+.31*rand()+.09*u;
   const tone=light>(oak?.98:.87)?58:light<.52?42:14;
   const w=.218+.112*rand();
   const dx=p[0]+c*u-b*v-parent[0],dy=p[1]+rise-parent[1],dz=p[2]+(b*u+c*v)*(flowering?.7:1)-parent[2];
   const distance2=dx*dx+dy*dy+dz*dz;
   // Keep the centre within the tree solver's 1.95 m attachment radius.
   const k=distance2>1.8*1.8?1.8/Math.sqrt(distance2):1;
   // Crown clusters span many whole cells. Fill their complete run in
   // one allocation, including the sparse mass slot.
   const X=parent[0]+dx*k,Y=parent[1]+dy*k,Z=parent[2]+dz*k;
   const W=w*factor,H=(.127+.099*rand())*factor,B=(.48-w*.72)*factor;
   leaves.push([cell(x+(X-W)),cell(y+(Y-H)),cell(z+(Z-B)),cell(x+(X+W)),cell(y+(Y+H)),cell(z+(Z+B)),tone,,mass]);
  }
  // Each omitted sample consumed six draws. Preserve the next fork.
  for(let j=6*(count-keep);j>0;j--)rand();
 }
 const arms=flowering?9:oak?12:11;
 for(let i=0;i<arms;i++){
  const t=i/(arms-1),root=lift+(h*.772-lift)*t;
  extend(root,gauge*(.91-.78*t));
  const yaw=phase+(oak?i*turn:Math.floor(i/2)*1.38+(i%2)*3.09)+.44*(rand()-.5);
  const c=cosine(yaw),b=sine(yaw);
  const reach=radius*(.58+.155*rand())*(1-(oak?.56:.79)*t*t);
  const rise=h*(.475+.418*t+(rand()-.5)*.058)-root;
  const bend=reach*(rand()-.5)*.32,sign=i%2?1:-1;
  const at=(k,v,offset)=>[base[0]+c*k*reach-b*offset,root+rise*v,
                         base[2]+(b*k*reach+c*offset)*skew];
  const tip=at(1,1,-.046*sign),r=gauge*(.58-.35*t);
  // Both spurs share one tapered arm from the leader to the elbow.
  const joint=leader(root+(.303+.055*sign)*rise),elbow=at(.69,.575,bend*.53);
  limb(d,joint,elbow,r,.41*r,island);
  const width=Math.min(1.23,radius*(.285+.081*rand())),sun=island?.06+.29*t:.32+.36*t;
  const end=flowering?tip:[elbow[0]+c*.085,root+.93*rise,elbow[2]+b*.085*skew];
  limb(d,elbow,end,.41*r,.018,island);
  fan(tip,yaw,width,sun+.075,flowering?12:16,flowering?8:10,end);
  const fork=at(.63+.18*rand(),.63+.22*rand(),sign*width*.79);
  let shoot=fork;
  if(!flowering){
   const dx=fork[0]-elbow[0],dz=fork[2]-elbow[2];
   const wide=Math.abs(dx)>=Math.abs(dz);
   shoot=[elbow[0]+(wide?.48*dx:spurOffset(dx)),elbow[1]+.084,elbow[2]+(wide?spurOffset(dz):.48*dz)];
  }
  limb(d,elbow,shoot,.39*r,.016,island);
  fan(fork,yaw+sign*1.12,width*.88,sun,flowering?8:11,flowering?6:7,shoot);
  if(flowering){
   dogwoodTip(d,tip,yaw);dogwoodTip(d,fork,yaw+sign*1.35);
  }else fan(at(.73,oak?.63:.62,bend*.52),yaw-sign*1.38,width*.73,sun-.12,7,3);
 }
 extend(h*.922,.019);
 fan(base,lean,Math.min(1.16,radius*.34),island?.5:.85,17);
 s.add('tree',d.take().concat(leaves),null,0,{tag:island?'':tag});
}

// The island keeps an open trunk above its iron grate. Its untagged
// crown tells yardEdges to leave a larger hole in the mulch ring.
export function islandTree(s,x,z){
 canopy(s,x,.15,z,8.85,3.08,433,'Island tree');
}

// Dark drooping skirts, a few exposed tips and a single leader on
// the arborvitae. The lower yews have wider, rounded shoulders.
function evergreen(d,x,z,r,h,rand){
 const upright=h>1.25,sites=upright?Math.max(34,Math.ceil(15*h)):19,n=Math.ceil(sites*.68),a=rand()*6.28;
 d(x-.038,.05,z-.038,x+.038,h*.87,z+.038,15);
 for(let j=0;j<n;j++){
  const t=(j+.5)/n,angle=a+turn*j+.32*rand();
  const spread=upright?1-.83*t*t:Math.sqrt(1-(t*1.78-.81)**2);
  const reach=r*spread*(j%4?.62+.22*rand():.27);
  const w=r*(upright?.535-.202*t:.56);
  const y=.18+(h-.19)*t;
  spray(d,x+cosine(angle)*reach,y,z+sine(angle)*reach,w,Math.min(.257,y-.057),w*.89,
        j%4===0||t<.25?42:t>.68&&j%3===1?58:14,.462);
 }
 // Keep the seed for the next shrub or flower in the bed.
 for(let j=n;j<sites;j++){rand();if(j%4)rand();}
}

// A clipped row has a consistent cut line, rolled ends and soft new
// growth above the shaded wood. Each foot is bedded in the same soil.
function boxwood(d,x,z,length,height,rand){
 const n=Math.ceil(length/.264),pitch=length/n;
 for(let k=0;k<n;k++){
  const u=x+pitch*(k+.5),end=k===0||k===n-1;
  const top=height-.068*end+.027*rand(),b=end?.108:.165;
  if(k%3===1)d(u-.025,.05,z-.025,u+.025,top*.74,z+.025,15);
  spray(d,u,.23,z,.176,.17,.162+b*.77,42);
  for(const sign of [-1,1])spray(d,u,top*.67,z+sign*b,.175,top*.26,.175,14);
  spray(d,u,top-.051,z,.158,.093,.238,rand()<.56?14:58);
 }
}

// Low geraniums and daisies. A stem, folded side petals and a raised
// disk give the heads colour both from the pavement and looking down.
function flower(d,x,z,h,m,rand){
 const r=.054+.024*rand(),a=r*.53;
 d(x-.012,.05,z-.012,x+.012,h,z+.012,59);
 spray(d,x,h*.47+.052,z,.165,.096,.142,14);
 spray(d,x+rand()*.1-.05,h-.07,z+.046,.107,.072,.103,58);
 const skin=m===23?.023:.19;
 d(x-r,h,z-a,x+r,h+.042,z+a,m)[8]=skin;
 d(x-a,h-.012,z-r,x+a,h+.029,z-a,m)[8]=skin;
 d(x-a,h+.012,z+a,x+a,h+.061,z+r,m)[8]=skin;
 d(x-.027,h+.042,z-.025,x+.027,h+.071,z+.025,m===23?40:23)[8]=.07;
}

function dogwood(s,x,z,h,r,seed){
 const d=pen(x,.15,z),rand=sequence(seed);
 cylinder(d,0,0,0,1.035,.05,2,12);
 // The planting trails around the sunny side of the drip line.
 for(let j=0;j<10;j++){
  const a=.35+j*.256+.18*rand(),v=.72+.159*rand();
  flower(d,v*cosine(a),v*sine(a),.21+.103*rand(),j<3||j>7?39:23,rand);
 }
 d.send(s,'prop',null,0,-1,{tag:'Dogwood mulch ring'});
 canopy(s,x,.20,z,h,r,seed,'Flowering dogwood');
}

// Read straight from the packed table when possible. A borrowed peek()
// otherwise expands every fitting of a house on each of eight probes.
function setback(house,x,z,out){
 const l=(x-.7)*U,r=(x+.7)*U,top=2.65*U,side=out>0?5:2;
 let face=0;
 for(const n of house.nodes){
  const b=n.bounds;
  if(b[1]>top||b[3]<l||b[0]>r||out*(b[side]*S-z)<=face)continue;
  if(n.own){
   for(const a of n.own)if(a[1]<=top&&a[3]>=l&&a[0]<=r)
    face=Math.max(face,out*(a[side]*S-z));
  }else{
   const f=n.table.form;
   for(let i=n.from*6,end=i+n.size*6;i<end;i+=6)if(f[i+1]<=top&&f[i+3]>=l&&f[i]<=r)
    face=Math.max(face,out*(f[i+side]*S-z));
  }
 }
 return face;
}

// Fit the inner row to a built facade. Sample the actual low stock,
// including porch returns and downpipes. On an unbuilt lot keep the
// full reservation for the house and plant only the outer borders.
function foundation(s,roads,house,x,z,out,hand,seed){
 if(!house)return;
 const rand=sequence(seed*hand),d=pen(x,.15,z,out===1?0:2);
 for(let i=0;i<4;i++){
  const u=hand*(3.12+1.1375*i),X=x+out*u;
  // A full lawn bay has to fit between the walk and the drive.
  if(surface(roads,X+out*hand*.6,z+out*7.6)!==3)continue;
  const face=setback(house,X,z,out);
  if(face<3||face>6.58)continue;
  const back=face+.19,front=Math.min(8.04,back+1.41+.34*rand());
  d(u-.56875,0,back,u+.56875,.05,front,2);
  const high=i===3||i===0&&seed%2===0;
  evergreen(d,u,back+.626,high?.446:.489,high?1.75+.47*rand():.67+.22*rand(),rand);
  for(let k=-1;k<=1;k++)flower(d,u+.264*k,front-.193-.092*rand(),.29+.18*rand(),39,rand);
 }
 d.send(s,'prop',null,0,-1,{tag:'Foundation yews and arborvitae'});
}

// Local +Z is out toward the sidewalk. Sweep a scalloped border out
// from the foundation, then narrow it beside the walk. The two sides
// share a setback but differ in habit, height and colour.
function frontGarden(s,roads,x,z,seed,colour,walkX=x){
 const house=s.frames.find(f=>f.x===x&&f.z===z);
 const out=z<0?1:-1,side=out>0?0:2;
 const drive=x<0&&z<0?1:-1;
 const front=z+out*8.35,length=Math.abs(front)-10.1;
 for(const hand of [-1,1]){
  foundation(s,roads,house,x,z,out,hand,seed);
  const bed=pen(walkX,.15,front,side),rand=sequence(seed+hand*2791);
  const d=hand>0?bed:(u,b,v,U,t,V,m)=>bed(-U,b,v,-u,t,V,m);
  const clipped=seed%2===0;
  const edge=1.64,l=length;
  // The garage path crosses this side of the walk. Stop the shorter
  // bed ahead of the crossing and round both ends toward the lawn.
  if(hand===drive){
   d(1.82,0,1.768,3.23,.05,1.98,2);
   d(edge,0,1.98,3.382,.05,l-.348,2);
   d(edge,0,l-.348,3.055,.05,l-.152,2);
   d(1.76,0,l-.152,2.65,.05,l,2);
   evergreen(d,2.755,2.41,.469,.71+.24*rand(),rand);
   if(l>4)boxwood(d,2.38,3.58,.89,.582,rand);
   for(let j=0;j<(l>4?14:6);j++){
    const v=2.029+(l-2.32)*j/(l>4?13:5);
    flower(d,1.992+.112*sine(j*2.1),v,.262+.14*rand(),j%5<2?39:colour,rand);
   }
   for(let j=0;j<4;j++)flower(d,2.26+j*.212,l-.51+.096*rand(),.32+.114*rand(),colour,rand);
   bed.send(s,'prop',null,0,-1,{tag:'Driveway flower bed'});
   continue;
  }
  const strips=[
   [0,.23,2.49,4.64],[.23,.91,2.28,4.87],[.91,1.21,1.98,4.76],
   [1.21,1.47,edge,4.51],[1.47,1.66,edge,3.49],[1.66,1.87,edge,2.87],
   [1.87,l-.34,edge,2.58],[l-.34,l-.15,edge+.04,2.46],[l-.15,l,edge+.12,2.32]
  ];
  for(const [v,V,u,a] of strips)d(u,0,v,a,.05,V,2);
  if(clipped)boxwood(d,2.49,.611,2.1,.72+.16*rand(),rand);
  else{
   evergreen(d,4.238,.612,.41,1.69+.63*rand(),rand);
   evergreen(d,3.184,.636,.478,.66+.36*rand(),rand);
  }
  // Three pockets along the cut edge merge into a long drift. Keep
  // the high foliage behind the blooms, away from the front steps.
  for(let j=0;j<8;j++){
   const u=2.21+.297*j,v=1.31+.106*cosine(j*1.45)+rand()*.048;
   flower(d,u,v,.31+.16*rand(),j<3?39:colour,rand);
  }
  const count=Math.ceil((l-1.58)/.176);
  for(let j=0;j<count;j++){
   const t=(j+.5)/count,v=1.58+(l-1.72)*t;
   flower(d,2.04+(j%2?-.147:.161)+.066*rand(),v,
          .256+.143*rand()+.081*sine(t*3.14),j%7<2?39:colour,rand);
  }
  bed.send(s,'prop',null,0,-1,{tag:clipped?'Boxwood and daisies':'Evergreen border'});
 }
}

// One freestanding section per bay so a hit doesn't pick up a whole
// property line. The rails sit behind the boards. Reveal the cap and
// recess every third board a cell to catch raking light.
function fence(s,x,y,z,side,bays,scallop,firstPost=true,pitch=2.4){
 const d=pen(x,y,z,side);
 function post(u){
  d(u-.075,0,-.075,u+.075,1.795,.075,8);
  d(u-.104,1.795,-.104,u+.104,1.841,.104,40);
  d(u-.083,1.841,-.083,u+.083,1.891,.083,9);
 }
 for(let j=0;j<bays;j++){
  const u=j*pitch,a=u+.075,b=u+pitch-.075;
  if(!j&&firstPost)post(u);
  post(u+pitch);
  for(const h of [.22,.852,1.476])d(a,h,-.074,b,h+.094,-.025,8);
  for(let k=0;k<14;k++){
   const t=(k+.5)/14,X=a+k*(b-a)/14;
   const top=scallop?1.743-.136*sine(t*3.142):1.681;
   d(X,.078,-.025,X+(b-a)/14-.009,top,k%3?.019:.008,(j*7+k)%11===1?8:9);
  }
  if(!scallop)d(a,1.681,-.066,b,1.741,.054,8);
  d.send(s,'prop',null,0,-1,{tag:'Cedar privacy fence'});
 }
}

// Short, dry-laid fieldstone returns with broad coping and one
// dressed end pier. Keep the open side of each bed facing the lawn.
function wall(s,x,y,z,side,length,seed){
 const d=pen(x,y,z,side),rand=sequence(seed);
 for(let j=0;j<4;j++){
  const h=.158*j,cap=j===3;
  let u=.225;
  while(u<length){
   const w=cap?.78+.33*rand():.32+.48*rand();
   const end=length-u-w<.25?length:u+w;
   const depth=cap?.212:.192-j*.014+.026*rand();
   const m=cap?20:[16,20,44,20,51][Math.floor(5*rand())];
   d(u,h,-depth,end-.009,h+(cap?.082:.158),depth,m);
   u=end;
  }
 }
 for(let j=0;j<5;j++){
  const a=.225-j*.006;
  d(-a,j*.146,-a,a,(j+1)*.146,a,j%2?16:20);
 }
 d(-.258,.73,-.258,.258,.808,.258,28);
 d(-.217,.808,-.217,.217,.846,.217,20);
 d.send(s,'prop',null,0,-1,{tag:'Fieldstone garden wall'});
 d(.31,0,-1.119,length,.05,-.263,2);
 boxwood(d,.372,-.657,length-.45,.735+.18*rand(),rand);
 d.send(s,'prop',null,0,-1,{tag:'Clipped boxwood'});
}

// Two differently hung belt swings. The timber legs have the same
// continuous sloping profile as the branches. Bolts, suspended straps
// and turned-up ends of the seats all belong to the cuttable stock.
function swings(s,x,y,z){
 // A low timber-edged chip bed with two worn tracks below the seats.
 const bed=pen(x,y,z);
 for(const sign of [-1,1]){
  const u=sign*2.431,v=sign*1.921;
  bed(u-.056,0,-1.975,u+.056,.096,1.975,8);
  bed(-2.375,0,v-.054,2.375,.096,v+.054,8);
  for(const k of [-1,1])bed(u-.027,.096,k*1.875-.027,u+.027,.108,k*1.875+.027,54);
  const a=.774*sign;
  for(let j=-2;j<=2;j++){
   const w=.36-.042*j*j;
   bed(a-w,0,.32*j-.16,a+w,.05,.32*j+.16,2);
  }
 }
 bed(-2.375,0,-1.867,2.375,.05,1.867,15)[8]=.36;
 s.add('prop',stock(gauges(bed.take(),'prop')),null,0,{tag:'Swing bed'});
 const d=pen(x,y+.05,z);
 for(const u of [-1.82,1.82])for(const sign of [-1,1])
  limb(d,[u,0,sign*.959],[u,2.568,.104*sign],.083,.073);
 // Form the hardware around the complete angled legs. Cutting the
 // overlapping ends of a sloped profile leaves fins at every joint.
 const legs=d.take();
 d(-2.09,2.514,-.091,2.09,2.722,.091,9);
 for(const sign of [-1,1]){
  const u=sign*1.82;
  for(const foot of [-1,1]){
   const v=foot*.959;
   d(u-.104,0,v-.112,u+.104,.141,v+.112,36);
  }
  d(u-.055,.853,-.625,u+.055,.993,.625,8);
  d(u-.101,2.382,-.184,u+.101,2.746,.184,35)[8]=.11;
  for(const q of [-1,1]){
   const a=u+q*.108;
   d(a-.012,2.568,-.033,a+.012,2.632,.033,54);
   d(u-.029,.892,q*.627-.047,u+.029,.955,q*.627+.047,54);
  }
  const centre=sign*.774,h=sign>0?.419:.509,paint=sign>0?38:35;
  d(centre-.204,h,-.122,centre+.204,h+.034,.122,37);
  for(const hand of [-1,1]){
   const a=centre+hand*.26;
   for(let i=0;i<3;i++){
    const b=centre+hand*(.215+i*.024);
    d(b-.014,h+i*.021,-.122,b+.014,h+.047+i*.021,.122,37);
   }
   d(a-.038,h+.084,-.042,a+.038,h+.156,.042,54);
   d(a-.018,h+.156,-.018,a+.018,h+.786,.018,paint);
   d(a-.012,h+.786,-.012,a+.012,2.442,.012,11);
   d(a-.038,2.442,-.033,a+.038,2.515,.033,54);
   d(a-.056,2.49,-.103,a+.056,2.741,.103,29)[8]=.091;
  }
 }
 s.add('prop',legs.concat(stock(gauges(d.take(),'prop'),legs)),null,0,{tag:'Twin garden swings'});
}

// Read only the existing wearing course. A stand-alone planting pass
// has no right to assume that any part of the carriageway is an island.
function surface(roads,x,z){
 x=Math.round(x*U);z=Math.round(z*U);
 const y=.15*U;
 for(const n of roads){
  const b=n.bounds;
  if(x<b[0]||z<b[2]||x>=b[3]||z>=b[5])continue;
  if(n.own){
   for(const a of n.own)if(a[4]===y&&x>=a[0]&&z>=a[2]&&x<a[3]&&z<a[5])return a[6];
  }else{
   const {form:f,rest,kinds}=n.table;
   for(let i=n.from,end=i+n.size;i<end;i++){
    const j=i*6;
    if(f[j+4]===y&&x>=f[j]&&z>=f[j+2]&&x<f[j+3]&&z<f[j+5])return kinds[rest[i]][0];
   }
  }
 }
}

function island(s,roads){
 const m=surface(roads,52,0);
 if(m!==2&&m!==3)return;
 // Terrain variants that supply a specimen tree keep it. Leave the
 // central metre clear for its root flare and grate in either case.
 if(!s.nodes.some(n=>n.kind==='tree'&&Math.abs(n.data.x-52)<2&&Math.abs(n.data.z)<2))
  canopy(s,52,.15,0,9.7,3.04,73933,'Sugar maple');
 // Follow the arc just below the arrival sign. Keep its lettering
 // visible and the established ring of boxwoods clear at the back.
 const rand=sequence(13469),d=pen(52,.15,0);
 for(let j=-9;j<=9;j++){
  const v=j*.145,u=-3.065+.172*v*v;
  d(u-.206,0,v-.0725,u+.208,.05,v+.0725,2);
  flower(d,u+.057*(j%2),v,.227+.102*rand(),Math.abs(j)<3?39:Math.abs(j)>7?23:38,rand);
 }
 d.send(s,'prop',null,0,-1,{tag:'Island flowers'});
}

function screen(s,x,z,side,seed){
 const d=pen(x,.15,z,side),rand=sequence(seed);
 for(let j=-2;j<=2;j++){
  const u=j*1.207,v=.3*rand()-.15;
  const tall=j!==-2&&(j!==2||rand()>.53);
  const r=.51+.15*rand(),h=tall?2.22+1.26*rand():.71+.38*rand();
  d(u-.6035,0,v-r-.129,u+.6035,.05,v+r+.129,2);
  evergreen(d,u,v,r,h,rand);
 }
 d.send(s,'prop',null,0,-1,{tag:'Arborvitae screen'});
}

// A break between runs gives a second way into each backyard. Tuck
// the taller screening plants into the returns, away from that gap.
function boundary(s,sign){
 const side=sign<0?1:3;
 if(sign<0){
  fence(s,0,.15,sign*22,side,5,false);
  fence(s,0,.15,sign*36.6,side,6,false);
  fence(s,0,.15,sign*51,0,10,false,false);
  fence(s,0,.15,sign*51,2,10,true,false);
  for(const hand of [-1,1]){
   const seed=sign*3765+hand*391;
   screen(s,hand*1.27,sign*46.92,side,seed);
   screen(s,hand*21.84,sign*49.63,hand<0?0:2,seed+927);
  }
  screen(s,sign*1.27,sign*25.6,side,sign*5278);
 }else{
  // Keep the south yard boundary clear of Sweet Hollow Modern and Hollow Lanes.
  fence(s,0,.15,22,side,3,true);
  // Shorter bays keep both shop approaches clear and the west post in place.
  fence(s,-15,.15,51,2,5,true,true,1.8);
  screen(s,-21.84,49.63,0,3765-391+927);
  screen(s,1.27,25.6,side,5278);
 }
}

export function foliage(s,lots=[]){
 // All planting probes share one short list of surface parts.
 const y=.15*U,roads=s.nodes.filter(n=>n.kind==='road'&&n.bounds[4]>=y&&n.bounds[1]<y);
 island(s,roads);
 // The Cape now occupies the original planting pocket. Keep the oak
 // on the same lot, clear of the dormers and the front approach.
 const cape=s.frames.some(f=>f.x===52&&f.z===-24);
 // Root positions, mature height, spread, seed and species. Stagger
 // the two rows along the bend and leave sightlines to the porches.
 for(const [x,z,h,r,seed,oak] of [
  [-56.7,-12.8,10.65,3.7,12148,true],[-43.9,-13.44,9.4,3.21,45875,false],
  [-7.54,-13.83,11.8,4,63208,true],[6.67,-13.42,9.6,3.4,37429,false],
  [-54.2,15.47,10.21,3.68,57249,false],[-43.1,13.75,10.4,3.67,11939,true],
  [-6.49,13.46,9.75,3.37,14583,false],[7.54,14.2,11.5,4.17,12868,true],
  // Around the outside of the turnaround, clear of the circular walk.
  [48.83,cape?-33.4:-22.54,11.28,3.92,73237,true],[65.85,-16.63,9.25,3.21,77332,false],
  [46.3,21.97,8.9,3.11,31927,false],[64.45,18.68,10.47,3.85,94525,true],
  // Leave an open play lawn behind the Colonial and a pool court
  // behind the ranch. Break up the rear tree line with deeper pairs.
  [-42.8,-37.12,12.61,5.71,18671,true],[-17.31,-45.58,10.1,3.87,72722,false],
  [11.65,-39.45,11.85,5.16,17744,true],[36.8,-47.4,10.27,3.96,92252,false],
  [-35.36,44.45,11.76,5.39,97851,true],[-11.1,39.29,9.88,3.42,83436,false],
  [14.45,49.71,10.7,3.84,28156,false],[44.28,40.84,12.16,5.47,95261,true]
 ])canopy(s,x,.15,z,h,r,seed,oak?'White oak':'Sugar maple');
 // Narrower crowns on the lawn side of each walk, opposite the garage.
 for(const [x,z,h,r,seed] of [
  [-34.63,-11.8,6.3,2.57,4279],[33.6,-11.89,5.78,2.38,28169],
  [-34.44,12.76,6.96,2.99,35793],[17.79,12.57,6.35,2.67,91159]
 ])dogwood(s,x,z,h,r,seed);
 frontGarden(s,roads,-26,-22,411,38);
 frontGarden(s,roads,26,-22,738,23,lots.find(l=>l.id===2)?.walkX);
 frontGarden(s,roads,-26,24,926,38);
 frontGarden(s,roads,26,24,151,23);
 wall(s,-11.55,.15,-10.32,0,4.08,559);
 wall(s,8.66,.15,-10.62,0,4.62,652);
 wall(s,-8.95,.15,10.73,2,4.38,917);
 wall(s,13.37,.15,10.43,2,5.14,477);
 boundary(s,-1);boundary(s,1);
 swings(s,-28.3,.15,-37.8);
}
