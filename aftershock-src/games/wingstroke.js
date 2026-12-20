// Each joint is a local frame in metres. The wrist starts at the
// transformed elbow: the two low-poly sheets never part in the stroke.
// Compose these eight small frames once a bird, not once a feather.
const mix=(a,b,m)=>a+(b-a)*m;
const cruiseCos=Math.cos(-.21),cruiseSin=Math.sin(-.21);
export function stroke(data,row,s,b){
 const yaw=s.turn,p=s.pitch,bank=s.bank;
 const c=Math.cos(yaw),d=Math.sin(yaw),u=Math.cos(p),v=Math.sin(p);
 const r=bank?Math.cos(bank):1,h=bank?Math.sin(bank):0;
 const size=s.size*s.fade;
 const ax=size*d*u,ay=size*v,az=size*c*u;
 const bx=size*(-d*v*r-c*h),by=size*u*r,bz=size*(-c*v*r+d*h);
 const cx=size*(d*v*h-c*r),cy=-size*u*h,cz=size*(c*v*h+d*r);
 const shade=b.shade;
 function vec(j,x,y,z,tag){
  data[j]=ax*x+bx*y+cx*z;
  data[j+1]=ay*x+by*y+cy*z;
  data[j+2]=az*x+bz*y+cz*z;
  data[j+3]=tag;
 }
 function bone(i,x,y,z,X,Y,Z,U,V,W,A,B,C){
  const k=row+i*16;
  vec(k,X,Y,Z,shade);
  vec(k+4,U,V,W,b.pied);
  vec(k+8,A,B,C,s.flex);
  vec(k+12,x,y,z,1);
  data[k+12]+=s.x;data[k+13]+=s.y;data[k+14]+=s.z;
 }
 bone(0,0,0,0,1,0,0,0,1,0,0,0,1);
 // The neck telescopes first. A nod rotates the bill down toward
 // the contact plane without pitching the feet through it.
 const nod=-(1.28+p)*s.peck-.21*s.pitching;
 const a=s.pitching===1?cruiseCos:nod?Math.cos(nod):1;
 const g=s.pitching===1?cruiseSin:nod?Math.sin(nod):0;
 const co=s.looking?Math.cos(s.looking):1,sn=s.looking?Math.sin(s.looking):0;
 const rest=(1-s.peck)*(1-s.pitching);
 bone(1,.056+.022*s.peck+.023*s.pitching-.008*rest+s.thrust,.018-(.051+.078*p)*s.peck+b.reach*rest,0,
  co*a,g,sn*a,-co*g,a,-sn*g,-sn,0,co);
 const e=s.flex,beat=s.beat;
 const wave=e?Math.sin(beat):0;
 const rudder=mix(.155+.09*b.w,.133+.086*wave,e);
 const cr=e?Math.cos(rudder):b.tailCos,sr=e?Math.sin(rudder):b.tailSin;
 bone(2,-.076,-.013,0,cr,sr,.31*s.bank,-sr,cr,0,0,0,.57+.506*e);
 // Flex the lower leg through the crouch so the toes stay on top
 // of the road until the instant the bird pushes away.
 if(!s.retract){
  const crouch=Math.max(0,.104-(s.y-b.y)/s.size);
  // The shanks occupy opposite sides of a single frame. Shearing
  // along their separation lets one lift while the outside toe on
  // the other stays planted. Undo body pitch around the ankle.
  const leg=1-crouch/.104;
  const x=s.shift,y=.5*Math.abs(s.lift),dx=s.split/.022,dy=-s.lift/.06;
  bone(3,u*x+v*y,-v*x+u*y,0,u,-v,0,v*leg,u*leg,0,u*dx+v*dy,-v*dx+u*dy,1);
 }else bone(3,0,0,0,1,0,0,.636*s.retract,1-.713*s.retract,0,0,0,1);
 // The folded shield hugs the sides of the breast. The long primary
 // feathers close together above the tail, clear of the legs.
 let elbowX=-.705,elbowY=-.138,elbowZ=.058,k=.288,l=.366;
 let armY=.09,armZ=.702,handY=.13,handZ=.56;
 let reach=-.562,drop=-.193,span=-.133;
 if(e){
  const gain=1-.89*s.glide;
  const stroke=.201+gain*1.001*wave;
  const wrist=.111+gain*(Math.sin(beat-.497)*1.158);
  const swing=Math.cos(beat),tuck=.52*Math.max(0,Math.cos(beat-.21))*gain;
  const sa=Math.sin(stroke),ca=Math.cos(stroke),sw=Math.sin(wrist),cw=Math.cos(wrist);
  elbowX=mix(elbowX,-.012+.157*swing,e);
  elbowY=mix(elbowY,sa,e);elbowZ=mix(elbowZ,ca,e);
  k=mix(k,1,e);l=mix(l,-.334*swing*gain,e);
  armY=mix(armY,ca,e);armZ=mix(armZ,sa,e);
  handY=mix(handY,cw,e);handZ=mix(handZ,sw,e);
  reach=mix(reach,-.06-tuck,e);drop=mix(drop,sw,e);span=mix(span,cw*(1-tuck*.56),e);
 }
 const shoulder=mix(.045,.033,e),height=mix(.022,.014,e);
 const x=.04+.128*elbowX,y=height+.128*elbowY,z=shoulder+.128*elbowZ;
 for(let side=-1;side<=1;side+=2){
  const n=side<0?4:6;
  bone(n,.04,height,shoulder*side,k,l,0,0,armY,-side*armZ,elbowX,elbowY,side*elbowZ);
  bone(n+1,x,y,side*z,k,l,-side*.032,0,handY,-side*handZ,reach,drop,side*span);
 }
}
