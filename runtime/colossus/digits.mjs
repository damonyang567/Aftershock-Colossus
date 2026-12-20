// Each hand has three moving segments per digit. Bind positions are
// expressed in the right hand's coordinates (+X, palm faces inward).
// Drawing mirrors the same FK chain for the other hand, including normals.
import {ease,unit,middle} from './rig.mjs';
import {BROWN} from './geometry.mjs';

export const DIGIT_TAG=12, HAND_FLOATS=5*4*16;
function finger(z,y,length,radius,flare,flex){
 const joints=[
   [8.29,y,z],
   [8.24,y-length*.453,z+flare*.46],
   [8.019,y-length*.742,z+flare*.74],
   [7.669,y-length*.963,z+flare]
 ];
 return {joints,radius,rotations:flex.map(d=>[0,0,-1,d*Math.PI/180])};
}
function rotation(axis,degrees){
 return [...unit(axis),degrees*Math.PI/180];
}
export const digits=[
 // Little, ring, middle, index. Give each ray its own reach and cascade.
 finger(-1.081,24.384,2.263,.297,-.153,[58,71,43]),
 finger(-.394,24.196,2.797,.338,-.066,[66,80,48]),
 finger(.355,24.137,3.113,.355,.039,[68,87,46]),
 finger(1.097,24.253,2.808,.34,.117,[56,73,37]),
 // Opposition at the thumb base arcs toward the index finger.
 {radius:.397,joints:[[7.97,26.414,1.027],[7.682,25.19,1.633],[7.22,24.238,1.878],[6.906,23.437,1.869]],
  rotations:[rotation([-.11,.03,-1],14),rotation([.03,0,-1],14),rotation([1,0,-.24],72)]}
];
const IDENTITY=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
// Parent * T(joint) * R * T(-joint). No per-frame vertex rebuild.
// The .w row is affine so directions and points use the same palette.
export function writeHand(out,base,grip){
 for(let d=0;d<digits.length;d++){
   const {joints,rotations}=digits[d];
   const at=base+d*64;
   out.set(IDENTITY,at);
   for(let j=0;j<3;j++){
     const parent=at+j*16,next=parent+16;
     // Fold the thumb across the pads only after the other fingers curl.
     const flex=d===4&&j===2?grip**4:grip;
     const [x,y,z,a]=rotations[j],c=Math.cos(a*flex),s=Math.sin(a*flex),h=1-c;
     const [u,v,w]=joints[j];
     for(let i=0;i<3;i++){
       const X=out[parent+i],Y=out[parent+4+i],Z=out[parent+8+i];
       const p=X*(c+h*x*x)+Y*(h*x*y+s*z)+Z*(h*x*z-s*y);
       const q=X*(h*x*y-s*z)+Y*(c+h*y*y)+Z*(h*y*z+s*x);
       const r=X*(h*x*z+s*y)+Y*(h*y*z-s*x)+Z*(c+h*z*z);
       out[next+i]=p;out[next+4+i]=q;out[next+8+i]=r;
       out[next+12+i]=out[parent+12+i]+(X-p)*u+(Y-q)*v+(Z-r)*w;
     }
     out[next+3]=out[next+7]=out[next+11]=0;out[next+15]=1;
   }
 }
}
export function digitWeight(d,y){
 const joint=digits[d].joints;
 const width=digits[d].radius*1.62;
 return (ease(.5+(joint[0][1]-y)/width)+ease(.5+(joint[1][1]-y)/width)+ease(.5+(joint[2][1]-y)/width))/3;
}

// Continue the underlying forearm surface all the way to the knuckles.
export const palmShape=[
   [23.94,.116,.71,.05,8.266],
   [24.182,.38,1.24,.064,8.276],
   [24.552,.565,1.54,.039,8.252],
   [25.014,.702,1.598,.06,8.221],
   [25.76,.823,1.44,.041,8.163],
   [26.254,.89,1.294,.07,8.1],
   [26.924,.949,1.114,.027,8.105],
   [27.376,.909,1.07,.017,8.16],
   [27.906,.915,1.086,.009,8.17]
];
export function sculptHand({oval,bundle,stroke},sign,hand,wrist){
 const right=[sign,0,0];
 const mirrored=rows=>rows.map(([x,...r])=>[x*sign,...r]);
 // Asymmetric wrist prominences and diverging bands instead of a cuff.
 oval(wrist,0xcd917b,0,[8.269*sign,27.16,-.829],[.531,.67,.367],0,12);
 oval(wrist,0xd9a28a,0,[8.287*sign,27.39,.816],[.567,.63,.406],0,12);
 bundle(wrist,BROWN,0,mirrored([[8.209,27.861,.711,.102],[8.691,27.544,.799,.281,.162],
    [8.954,27.365,.431,.371,.191],[9.023,27.118,-.104,.303,.133],
    [8.888,27.067,-.611,.265,.159],[8.528,27.195,-.918,.235,.121],[8.193,27.521,-.676,.058]]),right,13,2);
 bundle(wrist,0xab322a,1,mirrored([[7.975,26.964,.568,.17],[7.816,26.2,.691,.744,.64],
    [7.642,25.697,.904,.785,.546],[7.467,25.031,1.194,.539,.388],[7.666,24.774,1.282,.072]]),[0,0,1],14);
 bundle(wrist,0x9f2828,1,mirrored([[8.07,26.79,-.551,.126],[7.851,26.025,-.779,.508,.647],
    [7.82,25.26,-.984,.522,.486],[7.952,24.476,-1.081,.35,.376],[8.235,24.252,-1.079,.153]]),right,12);
 for(let d=0;d<5;d++){
   const thumb=d===4,tag=DIGIT_TAG+d,cur=digits[d],r=cur.radius;
   const [a,b,c,e]=cur.joints;
   const links=v=>[hand,hand,digitWeight(d,v[1])];
   const normal=thumb?[0,0,1]:right;
   const p=(x,k,h=1)=>[...x,k*r,k*r*h];
   const rows=[
    p(middle(a,b,-.43),.62),p(middle(a,b,-.19),.983,1.12),
    p(a,1.034,1.14),p(middle(a,b,.164),.941,1.077),
    p(middle(a,b,.51),.867,1.042),p(middle(a,b,.831),.852),
    p(b,.939,1.087),p(middle(b,c,.209),.843,1.012),p(middle(b,c,.655),.769,1.087),
    p(c,.828,1.026),p(middle(c,e,.29),.766,1.026),p(middle(c,e,.664),.707),
    p(middle(c,e,.889),.524),p(e,.202),p(middle(c,e,1.028),.018)
   ];
   const color=[0x972124,0xab2e29,0xb0342c,0xa92926,0xb3372d][d];
   bundle(links,color,1,mirrored(rows),normal,12,2,tag);
   if(!thumb){
     // The back of each metacarpal has a small raised extensor trunk.
     const z=a[2],outside=1-.31*Math.abs(z);
     const top=8.17+.84*outside;
     bundle(wrist,d%2?0xb6332d:0x9d2a29,1,mirrored([
       [8.709,27.15,z*.43,.113,.116],[top-.084,26.28,z*.62,.334,.218],
       [top-.064,25.539,z*.89,.406,.247],[8.565,a[1]+.437,z,.317,.258],
       [8.428,a[1]+.036,z,.129,.169]]),right,11,2);
     stroke(wrist,0xcd8b73,mirrored([[8.847,27.195,z*.43,.024],[top+.122,26.12,z*.626,.082],
       [top+.147,25.457,z*.902,.082],[8.764,a[1]+.42,z,.073],
       [8.514,a[1]+.018,z,.018]]),right);
   }
 }
}
