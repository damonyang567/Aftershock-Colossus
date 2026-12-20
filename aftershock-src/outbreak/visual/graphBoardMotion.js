// Last Ride Out 2, east/graphBoardMotion.js. The original poses use
// the same YXZ transforms as the cast. The fixed frame goes first, so
// a rattling or falling board never requires a new frame upload.
import {Vector3,Quaternion,Euler,Matrix4,Color} from "../cast/joints.js";
export const windowLimit=12;
export const plankPoses=new Float32Array(windowLimit*13*20);
export const plankBytes=new Uint8Array(plankPoses.buffer);
let count=0,fixed=0;
const heights=[.293,.524,.761],slopes=[.072,-.115,.045];
const colors=row=>row.map(hex=>new Color(hex));
const piles=[
 colors([0xc3c2c5,0xe3ddd1,0xb3b9bb]),colors([0xd0b69c,0xc5c2ba,0xe9d6bf]),
 colors([0xdcd6c9,0x9c9d99,0xc2b9ad]),colors([0xb2b8bc,0xc5cecf,0x989c9e])
];
const porch=colors([0x7f8180,0x9f7964,0x908c80]);
const washed=[new Color(.683,.823,1.087),new Color(.796,.971,1.212),new Color(.652,.781,1.048)];
const origin=new Vector3(),scale=new Vector3(),rotation=new Euler(),q=new Quaternion(),mat=new Matrix4();
const clamp=x=>Math.max(0,Math.min(1,x));
const mix=(a,b,t)=>a+(b-a)*t;

// Match the actual jambs, 64 cm knee wall and head rail from boards.js.
// The grain runs along each timber. Bevel rims separate the sill courses.
const timber=new Color(0x916c53),course=new Color(0xac917c),cap=new Color(0x997861);
function beam(w,x,y,span,thickness,upright,color,flip=0){
 const [nx,nz]=w.n;
 origin.set(w.p[0]+nz*x+nx*.055,y,w.p[1]-nx*x+nz*.055);
 rotation.set(0,Math.atan2(nx,nz)+Math.PI*flip,upright?Math.PI*.5:0,"YXZ");
 scale.set(span,thickness/.176,.18/.055);
 mat.compose(origin,q.setFromEuler(rotation),scale);
 const k=20*count++;
 mat.toArray(plankPoses,k);color.toArray(plankPoses,k+16);
}
export function frameBoards(sites){
 count=0;
 for(const w of sites){
  if(!w.mounted)continue;
  const top=w.sill+w.h,height=top+.1-w.y,half=w.w*.5+.045;
  beam(w,-half,w.y+height*.5,height,.11,true,timber);
  beam(w,half,w.y+height*.5,height,.11,true,timber,1);
  for(let i=0;i<4;i++)beam(w,0,w.sill-.56+.16*i,w.w-.02,.16,false,i===3?cap:course,i%2);
  beam(w,0,top+.05,w.w-.02,.1,false,cap);
 }
 fixed=count;
}
function place(w,i,x,y,z,pitch,yaw,roll,size=1){
 const [nx,nz]=w.n;
 origin.set(w.p[0]+nz*x+nx*z,w.sill+y,w.p[1]-nx*x+nz*z);
 rotation.set(pitch,Math.atan2(nx,nz)+yaw,roll,"YXZ");
 scale.set(w.w+.24,1,1).multiplyScalar(size);
 if(i===1)scale.set(-scale.x,scale.y,-scale.z);
 if(i===2)scale.set(-scale.x,-scale.y,scale.z);
 mat.compose(origin,q.setFromEuler(rotation),scale);
 const k=20*count++;
 mat.toArray(plankPoses,k);
 const pile=(Number(w.lot)||0)%piles.length;
 const color=(w.porch&&w.lot==="A1"?porch:w.lot==="A2"?washed:piles[pile])[i];
 plankPoses[k+16]=color.r;plankPoses[k+17]=color.g;plankPoses[k+18]=color.b;
}

export function placeBoards(sites,rows){
 count=fixed;
 for(let j=0;j<sites.length;j++){
  const w=sites[j];
  if(!w.mounted)continue;
  const e=w.actor?.entry;
  for(let i=0;i<w.boards;i++){
   const tug=e?.row===i?e.heave??0:0,push=e?.row===i?e.shove??0:0;
   place(w,i,0,w.h*heights[i],.155-.046*tug+.15*push,
    -.19*tug+.26*push,(i===1?-1:1)*(.083*tug),slopes[i]+.115*tug);
  }
  if(w.rebuild>0&&w.boards<3){
   const f=1-w.rebuild,i=w.boards;
   place(w,i,.17*f,w.h*heights[i]-.34*f,.155+.53*f,.63*f,0,slopes[i]-.28*f,clamp(w.rebuild*5));
  }
  for(const {row:i,age:t,v,floor} of rows[j].falls){
   const side=i===1?-1:1,u=Math.min(t,floor),f=u/floor,b=clamp((t-floor)/.24);
   const bounce=Math.sin(Math.PI*b);
   const z=mix(.305,w.exit+.37*(i-1),f)+b*.14;
   place(w,i,side*(.33+.12*i)*f,w.h*heights[i]+u*(v-5*u)+bounce*.093,z,
    mix(.26,Math.PI*1.5,f)+bounce*.38,side*f*(.31+.24*i),slopes[i]*(1-f)+side*Math.sin(f*Math.PI)*.66,
    clamp((2.6-t)*3));
  }
 }
 return count;
}

// Match simulation.js fall(), including the initial upward impulse and
// the slight gap left by a flat board at the end of its quarter turn.
export function looseBoard(w,row,now){
 const v=w.porch?1.82:.7,h=w.sill+w.h*heights[row]-w.ground-.035;
 return {row,age:0,start:now,v,floor:(v+Math.sqrt(v*v+20*h))/10};
}
