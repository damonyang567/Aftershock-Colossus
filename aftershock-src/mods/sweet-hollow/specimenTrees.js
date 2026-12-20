// The live wood and its sprays share one tree part. limbs() can then
// separate a cut fork from its neighbour, even where their leaves mingle.
import {pen} from '../../solid/kit.js';
import {sequence} from '../../solid/matter.js';
import {sine,cosine} from '../../solid/scalar.js';
import {cell,S,U,count} from '../../solid/runs.js';

const turn=2.399963,tau=6.283185;
function out(p,a,length,rise,side=0){
 const c=cosine(a),s=sine(a);
 return [p[0]+c*length-s*side,p[1]+rise,p[2]+s*length+c*side];
}

// Bark's two four-bit offsets are measured across the longest axis.
// Split on the snapped centreline so even a steep, backward fork fits.
// Include the short lap trimmed by the renderer at each end. Use the
// tapered cross-section to calculate the mass of each sloping piece.
function wood(d,p,q,r0,r1){
 const start=p.map(cell),delta=q.map((x,i)=>cell(x)-start[i]);
 const span=delta.map(Math.abs);
 const axis=span[1]>=Math.max(span[0],span[2])?1:span[0]>span[2]?0:2;
 const u=(axis+1)%3,v=(axis+2)%3,sign=delta[axis]<0?-1:1;
 // The biased nibble covers -8 through +7. Use the full downhill
 // range before splitting a run, especially on the fine curtain wood.
 const n=Math.ceil(Math.max(1,span[u]/(sign*delta[u]<0?8:7),
                              span[v]/(sign*delta[v]<0?8:7),span[axis]/44));
 const length=Math.sqrt(delta[0]**2+delta[1]**2+delta[2]**2)*S/n;
 let a=start;
 for(let j=1;j<=n;j++){
  const b=delta.map((x,i)=>start[i]+Math.round(x*j/n));
  const r=r0+(r1-r0)*(j-.5)/n;
  const lap=axis===1?.23*r:.81*r;
  const x=axis===0?lap:r,y=axis===1?lap:r,z=axis===2?lap:r;
  const h=d(Math.min(a[0],b[0])*S-x,Math.max(0,Math.min(a[1],b[1])*S-y),Math.min(a[2],b[2])*S-z,
            Math.max(a[0],b[0])*S+x,Math.max(a[1],b[1])*S+y,Math.max(a[2],b[2])*S+z,15);
  h[10]=2048+axis*256+136+sign*(b[u]-a[u]+16*(b[v]-a[v]));
  h[8]=Math.max(1,Math.min(32,Math.round(32*Math.PI*r*r*length*U**3/count(h))))/32;
  a=b;
 }
}

// Up to ten wind-driven sprays per run. Keep heading, pitch and age in the
// finish word so torn sprays keep the same habit after a blast.
function leaves(d,p,a,w,h,b,tone,pitch,age,gauge=.205){
 const [x,y,z]=p;
 const leaf=d(x-w,y-h,z-b,x+w,y+h,z+b,tone);
 // Broader banks spread the leaf mass through more air. Use a lighter
 // gauge for the finely divided lace leaves than for the green shoots.
 leaf[8]=gauge;
 leaf[10]=2048+(Math.round(a*32/tau)&31)+32*pitch+256*age;
}

// The moving foliage palette is green. Grow the colour at the outer
// nodes as thin folded blades, physically joined to the tip. Each fold
// touches the centre rib, so there are no loose islands before a cut.
// Old leaves colour together along a shoot, with gold at the sunward edge.
// Sweet Hollow's local slot 61 is the saturated orange between red
// and yellow. Compensate for the different stock densities below.
const sugar=[13,38,38,61,63,23,23],copper=[40,13,13,38,13,38,9],lace=[40,13,32,38,32,38,61];
function flush(d,p,a,r,palette,t,rand,outer){
 const [x,y,z]=p,c=cosine(a),s=sine(a),swap=Math.abs(s)>Math.abs(c);
 const sign=(swap?s:c)>0?1:-1;
 const edge=rand()<.5?-1:1,tip=rand()<(outer?.6:.38);
 const tone=palette[t],light=palette[Math.min(6,t+1)];
 // Exchange up and across on the hanging leaves. A mix of tilted
 // edges and open faces reads from street level and from above.
 function blade(l,b,k,h,f,g,m){
  if(sign<0)[l,h]=[-h,-l];
  if(edge<0)[k,g]=[-g,-k];
  if(tip)[k,g,b,f]=[b,f,k,g];
  const leaf=swap?d(x+k,y+b,z+l,x+g,y+f,z+h,m):d(x+l,y+b,z+k,x+h,y+f,z+g,m);
  leaf[8]=m===38?.0625:.0078125;
 }
 // Keep a broad midrib on the mature trees all the way out to the
 // tips. Only the small Japanese maple has dissected, lace-like leaves.
 const w=palette===lace?r*(.38+.24*rand()):Math.max(.16,r*(.58+.32*rand()));
 // Shorten the wings towards the point, rolling one bank up out
 // of the blade plane. Only the exposed tips have a third lobe.
 blade(-r*.55,-.009,-w*.32,r,.009,w*.32,tone);
 blade(-r*.39,-.009,w*.22,r*.31,w*.78,w*.22+.016,tone);
 if(outer)blade(-r*.27,-.018,-w*.91,r*.49,.009,-w*.22,light);
}

// Fan the last few shoots out of a common joint. The curved envelope
// comes from the different rises and lengths, with windows between fans.
function fan(tree,p,a,size,lift,palette,tone,n){
 const {d,rand}=tree,small=palette===lace;
 for(let j=0;j<n;j++){
  const side=(j+.2+.55*rand())*2/n-1,angle=a+side*(small?2.56:2.28);
  // A fan has a lifted centre and loaded, drooping shoulders. Alternate
  // short and long shoots so the layers overlap without forming a ring.
  const reach=size*((j%2?.45:.65)+.38*rand());
  const arch=.24-.57*side*side;
  const rise=size*(lift+(small?.42*rand()-.18+arch*.67:.73*rand()-.31+arch));
  const end=out(p,angle,reach,rise);
  const w=Math.min(.275,.116+reach*.17);
  const m=rand()*.62+rise/size*.53+.14*sine(angle+.4);
  const shade=m<.27?42:m<.68?14:58;
  if(palette){
   const mid=out(p,angle,reach*.52,rise*.52);
   wood(d,p,end,.022,.008);
   const rank=Math.max(0,Math.min(6,Math.floor(tone+.92*rand()+m)));
   const length=Math.min(.285,size*((small?.21:.24)+.085*rand()));
   flush(d,mid,angle,length*.82,palette,Math.max(0,rank-1),rand,false);
   flush(d,end,angle,length,palette,rank,rand,true);
   if(small){
    leaves(d,mid,angle,w*.71,w*.46,w*.71,m<.44?42:14,2,1,.14);
    leaves(d,end,angle,w*.58,w*.38,w*.58,shade,0,m<.33?1:2,.14);
   }else{
    // Stagger the leafy masses above and below the coloured flush.
    // Dense, shaded inner sprays give way to the exposed tips.
    const v=out(mid,angle,-.14,.34+arch,.22);
    const u=out(end,angle,-.09,-.25+.18*side,-.16);
    if(j%3||palette===copper)leaves(d,mid,angle,.225,.19,.23,m<.46?42:14,3,1);
    if(j%2||palette===copper)leaves(d,v,angle+.52,.29,.255,.31,shade,arch>0?5:4,0);
    leaves(d,u,angle-.68,.237,.207,.225,m<.41?42:14,0,m<.23?0:1);
    if(j===1)leaves(d,out(end,angle,.16,.08),angle,.21,.18,.235,shade,2,2);
    if(palette===copper)leaves(d,out(end,angle,-.24,-.52),angle,.29,.31,.33,42,1,0);
   }
  }else{
   leaves(d,out(p,angle,reach*.43,rise*.44),angle,w,w*.85,w,m<.52?42:14,2,0,.25);
   leaves(d,end,angle,w*.89,w*.7,w*.89,shade,lift<0?0:4,m<.27?0:1,.25);
  }
 }
}

// Exposed flutes diverge from the root collar and disappear into sod
// at different distances. Keep the bottom of every foot at local zero.
function roots(tree,r,foot){
 const {d,rand,phase}=tree;
 wood(d,[0,0,0],foot,r*1.32,r);
 for(let j=0;j<6;j++){
  const a=phase+j*tau/6+.4*rand(),l=r*(2.55+1.28*rand());
  const knee=out([0,r*.52,0],a,l*.47,0);
  wood(d,foot,knee,r*.56,r*.3);
  wood(d,knee,out([0,.018,0],a+.23*rand(),l,0),r*.3,.016);
 }
}

// A beech keeps its broad low scaffold and long upright leader.
// Sugar maple limbs grow in opposite pairs, stepping around the stem.
function standard(tree,h,r,beech,colour){
 const {d,rand,phase}=tree,gauge=h*(beech?.024:.0185);
 const foot=[0,.56,0],lift=h*(beech?.16:.24);
 roots(tree,gauge,foot);
 const waist=out(foot,phase-.94,.112,lift*.42);
 wood(d,foot,waist,gauge,gauge*.927);
 let p=waist,thick=gauge*.927;
 const n=beech?19:13,palette=beech?copper:sugar;
 for(let j=0;j<n;j++){
  const t=j/(n-1),y=lift+t*(.81*h-lift);
  const a=phase+(beech?j*turn:Math.floor(j/2)*1.41+(j%2)*3.1)+.31*rand();
  const joint=out([0,y,0],phase+.6,t*.48+.13*sine(8*t),0,.14*sine(12*t));
  const rad=gauge*(.89-.73*t);
  wood(d,p,joint,thick,rad);thick=rad;p=joint;
  const l=r*((beech?.72:.63)+.16*rand())*(1-.55*t*t*t);
  // Lower limbs spread into an almost level skirt. Above the skirt
  // the leader rises more quickly and the ends sweep back inwards.
  const height=beech?.36+.54*t+.075*t*(1-t):.442+.456*t-.08*t*(1-t);
  const rise=h*(height+.056*rand())-y;
  const hand=j%2?1:-1,swirl=hand*l*(.07+.13*rand());
  const sweep=beech?(1-t)*.23:0;
  const elbow=out(p,a,l*.37,rise*(beech?.55:.38),swirl);
  const wrist=out(p,a,l*.73,rise*(.72+sweep),swirl*.69);
  const end=out(p,a,l,rise);
  const arm=rad*(beech?.53:.47);
  wood(d,p,elbow,arm,arm*.73);wood(d,elbow,wrist,arm*.73,arm*.39);
  wood(d,wrist,end,arm*.39,.022);
  const side=out(elbow,a-hand*1.15,l*.57,rise*(.42-sweep*.81));
  const high=out(wrist,a+hand*1.31,l*.32,rise*(.29+rand()*.22-sweep*.7));
  wood(d,elbow,side,arm*.52,.021);wood(d,wrist,high,arm*.32,.018);
  const shade=colour+1.55*t+1.26*sine(a+.4)+rand()*.49;
  const size=Math.min(1.22,r*(.235+.056*rand()));
  fan(tree,end,a,size,.33,palette,shade,6);
  fan(tree,high,a+hand,size*.91,.16,palette,shade+.65,5);
  fan(tree,side,a-hand*1.15,size*.95,-.09-sweep,palette,shade-.67,5);
  fan(tree,elbow,a+hand*.92,size,.39,null,0,6);
  fan(tree,wrist,a-hand*.96,size,.25,null,0,5);
 }
 const tip=out(p,phase,.34,h-p[1]-.45);
 wood(d,p,tip,thick,.023);
 fan(tree,tip,phase,1,.26,palette,colour+2.8,9);
}

// Low, cloud-pruned palmatums. Each lateral lifts, flattens out,
// then divides into unequal tips. Leave daylight between the layers.
function japanese(tree,h,r){
 const {d,rand,phase}=tree,hand=cosine(phase)>0?1:-1;
 let p=[-.035*hand,.23,0],rad=.084;
 roots(tree,rad,p);
 for(let j=0;j<8;j++){
  const t=j/7,y=h*(.235+.555*t);
  const joint=[hand*(.16*sine(8*t-1)+.14*t),y,.107*cosine(7*t)];
  const next=.067-.046*t;
  wood(d,p,joint,rad,next);p=joint;rad=next;
  const a=(j%2?3.14:0)+phase*.23+Math.floor(j/2)*1.53;
  const l=r*(.57+.17*rand())*(1-.45*t*t),rise=h*(.195+.056*rand());
  const knee=out(p,a+.38,l*.48,rise*.74);
  const tip=out(p,a,l,rise),fork=out(knee,a+1.1,l*.56,rise*.22);
  wood(d,p,knee,next*.73,.025);wood(d,knee,tip,.025,.012);
  wood(d,knee,fork,.019,.011);
  fan(tree,tip,a,.46,-.16,lace,1.6+t*2,5);
  fan(tree,fork,a+1.1,.37,-.25,lace,.81+t*2,4);
 }
 const top=out(p,phase,.135,h-p[1]-.096);
 wood(d,p,top,rad,.012);
 fan(tree,top,phase,.46,.03,lace,4.1,7);
}

// Flexible willow switches have their own cuttable spine. Long locks
// bow outwards and then turn under. Alternate short and long curtains
// so the gaps reveal the crown and the old pollard inside it.
function curtain(tree,p,a,drop){
 const {d,rand}=tree,drift=(rand()-.5)*.49;
 let prev=p;
 const steps=Math.ceil(drop/.39);
 for(let j=1;j<=steps;j++){
  const t=j/steps,bow=.41*sine(t*2.86),width=.18+.045*rand()-.067*t;
  const q=out(p,a,bow+.19*t,-drop*t,drift*t+.049*sine(t*9));
  wood(d,prev,q,.016-.006*t,.014-.006*t);
  const mid=[(prev[0]+q[0])*.5,(prev[1]+q[1])*.5,(prev[2]+q[2])*.5];
  leaves(d,mid,a+1.2*sine(j*2.7),width,.234,width,t<.2?14:rand()<.69?58:14,0,j===steps?2:0,.25);
  prev=q;
 }
}
function willow(tree){
 const {d,rand,phase}=tree;
 const foot=[.08,.61,0],bend=[.48,1.61,-.18],crotch=[.26,2.54,-.32];
 roots(tree,.42,foot);
 wood(d,foot,bend,.42,.36);wood(d,bend,crotch,.36,.34);
 for(let j=0;j<11;j++){
  const a=phase+j*turn+.28*rand(),lofty=j>=8;
  const l=lofty?1.36+rand()*.96:4.36+rand()*1.38;
  const rise=lofty?7.68+rand():5.16+rand()*1.37;
  const elbow=out(crotch,a-.31,l*.42,rise*.48);
  const crown=out(crotch,a+.08,l*.73,rise);
  const trailing=out(crotch,a,l,rise-.68);
  const fork=out(elbow,a+.63,l*.53,rise*.36);
  wood(d,crotch,elbow,.17,.117);wood(d,elbow,crown,.117,.056);
  wood(d,crown,trailing,.056,.024);wood(d,elbow,fork,.076,.033);
  fan(tree,crown,a,1.24,.34,null,0,10);
  fan(tree,fork,a+.69,1,.21,null,0,8);
  fan(tree,trailing,a,1,-.28,null,0,8);
  fan(tree,out(crown,a,-.82,-.58),a-.92,1.08,.34,null,0,9);
  fan(tree,out(fork,a,-.62,-.29),a+.71,.99,.13,null,0,8);
  fan(tree,out(crown,a,.55,-.27),a+.82,.84,-.13,null,0,8);
  if(lofty)fan(tree,out(crown,a,-.74,-.92),a+.43,.97,.33,null,0,8);
  for(let k=-1;k<=1;k++){
   const q=out(trailing,a,.16+rand()*.39,.16*rand(),k*(.52+.25*rand()));
   wood(d,trailing,q,.024,.012);
   curtain(tree,q,a,q[1]-(lofty?5+rand()*1.64:1.24+rand()*2.94));
  }
  curtain(tree,fork,a+.63,2.24+rand()*2.45);
  curtain(tree,crown,a-.47,1.18+rand()*2.15);
  if(lofty)curtain(tree,elbow,a+.31,2.4+sine(a));
 }
}

// Paper birch peels in horizontal courses. A pale, chamfered mantle
// steps up a bowed bole. Short, broken lenticels and dark fork scars
// interrupt it, thinning out below the finer bronze-brown twigs.
function birch(tree,h,lean){
 const {d,rand,phase}=tree,r=h*.0098;
 let p=[0,.31,0];
 roots(tree,r,p);
 for(let j=1;j<=32;j++){
  const t=j/32,y=.31+(h-.76)*t;
  const q=out([0,y,0],phase,lean*t+.13*sine(6*t),0,.15*sine(9*t));
  const w=r*(1-.78*t);
  if(j<=23){
   const x=(q[0]+p[0])*.5,z=(q[2]+p[2])*.5;
   d(x-w,p[1],z-w*.5,x+w,y,z+w*.5,41);
   for(const side of [-1,1]){
    const v=z+side*w*.75;
    d(x-w*.66,p[1],v-w*.25,x+w*.66,y,v+w*.25,41);
    const a=x+(rand()-.5)*w*.42,b=p[1]+.04+.18*rand();
    d(a-w*.29,b,v+side*w*.25-.011,a+w*.46,b+.013+.02*rand(),v+side*w*.25+.011,15);
   }
   if(j%3!==0){
    const u=x+(j%2?1:-1)*w;
    d(u-.014,y-.084,z-w*.37,u+.014,y-.056,z+w*.29,40);
   }
  }else wood(d,p,q,w+.005,w);
  if(j>=9&&j%2){
   const a=phase+j*1.2+.43*rand(),length=(1.29+.94*rand())*(1-.48*t*t);
   const knee=out(q,a-.2,length*.57,.67+.37*rand());
   const tip=out(q,a,length,1.25-.67*t+.47*rand());
   const fork=out(knee,a+1.21,length*.47,.5);
   wood(d,q,knee,.051-.026*t,.025);wood(d,knee,tip,.025,.011);wood(d,knee,fork,.018,.01);
   fan(tree,tip,a,.8,-.38,null,0,7);
   fan(tree,fork,a+1.21,.58,.06,null,0,5);
  }
  p=q;
 }
 fan(tree,p,phase,.81,.32,null,0,8);
}

export function specimenTrees(s,lots){
 function plant(name,x,z,seed,grow,grade=.15){
  const d=pen(x,grade,z),rand=sequence(seed);
  grow({d,rand,phase:rand()*tau});
  d.send(s,'tree',null,0,-1,{tag:name});
 }
 // Between the Tudor and the fire apron, north of the established oak.
 // Keep the swing run-out open in front of the beech.
 plant('Weeping willow',-42.25,34.2,78261,willow);
 plant('Copper beech',-16.0,-56.5,38047,t=>standard(t,19.6,6.9,true,.76));
 // Give the eastern crown its full spread north of the estate windows.
 for(const [x,z,h,r,seed,colour] of [
  [-53.6,-46.2,14.4,5.8,61347,2.47],[59.2,43,15.2,6.2,92468,1.37],
  [40.925,-20.7,12.7,3.7,23087,1.26],[72.8,-18.9,13.8,4.54,76751,2.06]
 ])plant('Autumn sugar maple',x,z,seed,t=>standard(t,h,r,false,colour));
 // A grove on the opposite shoulder. Each bole can be felled alone.
 for(const [x,z,h,lean,seed] of [
  [67.95,13.3,11.7,.88,32481],[70.325,8.8,13.9,1.06,37445],
  [72.35,14.65,12.6,.92,16438],[76.25,16.95,10.4,1.23,82913],
  [70.65,19.15,14.6,1.18,58022]
 ])plant('White birch',x,z,seed,t=>birch(t,h,lean));
 // Stand on the lawn opposite the drive, outside the stoop returns
 // and the walk to the garage. The ranch has its own raised sod.
 const raised=s.nodes.some(n=>n.tag==='Front garden and drive');
 const pockets=[
  [4.07,11.55,3.05,1.28,74421],[3.7,11.5,2.77,1.24,37082],
  [4.23,12.69,3.24,1.48,64079],[3.77,12.735,2.95,1.29,52145]
 ];
 for(const lot of lots){
  const pocket=pockets[lot.id-1];
  if(!pocket)continue;
  const [setback,depth,h,r,seed]=pocket;
  const x=lot.walkX+Math.sign(lot.walkX-lot.driveX)*setback;
  plant('Japanese maple',x,Math.sign(lot.z)*depth,seed,t=>japanese(t,h,r),raised&&lot.id===4?.175:.15);
 }
}
