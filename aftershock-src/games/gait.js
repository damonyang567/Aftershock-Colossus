// Each person has sixteen rigid joints followed by sixteen linear-light
// colours. Their clothes belong to a person, not to a drawing slot.
const looks=[
 // coat, trousers, shoe, face, hair, cap, plimsoll, trim, pack, collar, cuff, accessories, width
 [0x762733,0x22232b,0x211e1e,0x8b533e,0x1e1918,0x6a222a,0xede6d9,0xe0af56,0x412524,0x542431,0x2e2023,1,1.032],
 [0x365a50,0x343b48,0x654536,0xe2a17c,0x452824,0xb34f23,0xd9d0b3,0x355146,0xb77735,0x494344,0x322f2e,3,.943],
 [0x98654c,0x242838,0x232322,0x7b4735,0x231922,0x353340,0xc7c4bd,0x664b3c,0x61402a,0x533e32,0x231e25,8,1.081],
 [0x3a4852,0x514a44,0x412e25,0xc98b68,0x3b2720,0x20252e,0xeae7df,0x4b5761,0x72412a,0x263441,0x453b35,2,1.003],
 [0xa37549,0x283339,0x433029,0xb07155,0x34221a,0x322923,0xeaddc6,0xa16a33,0x443b37,0x9d493f,0x4b3732,12,.894],
 [0x9e3d34,0x263341,0x24242a,0xecad82,0x94562a,0x29272b,0xf2eee2,0x603331,0x453832,0x642226,0x242026,4,.93],
 [0x335266,0x252727,0x73503b,0x8e5138,0x1d1613,0xbabab0,0xd6d3c7,0x304857,0x202d36,0x2f3840,0x363133,11,1.107],
 [0x635f46,0x484643,0x61432c,0xdb946a,0x5d4032,0x373a2e,0xede6dd,0x433e36,0xa49a8e,0x75563e,0x413931,1,1.067],
 // Coupe, cab and patrol. The cap, hair and glasses follow the head.
 [0x8c503d,0x303939,0x25242a,0xdf9d76,0x462e28,0x242637,0xf9f2df,0xd6b27d,0x25262b,0xe8cca0,0x53372f,4,.957],
 [0x416357,0x282f3d,0x353238,0xab6746,0x27232b,0x515141,0xe9e7df,0xa89976,0x292120,0xcebd98,0x35322e,9,1.077],
 [0x31465c,0x283345,0x15191d,0xe4b291,0x563326,0x20334a,0xdbd6c9,0xe3c580,0x161a21,0x9bb1c3,0x19293c,1,1.096]
];
function linear(h){return ((h&255)/255)**2.16;}
const tints=looks.map(row=>{
 const colors=new Float32Array(64);
 const pigments=[...row.slice(0,8),0x131b22,...row.slice(8,11),0x763c35];
 for(let i=0;i<pigments.length;i++){
  const h=pigments[i];
  colors[4*i]=linear(h>>>16);colors[4*i+1]=linear(h>>>8);colors[4*i+2]=linear(h);
  colors[4*i+3]=[.14,.08,.21,.225,.13,.12,.11,.38,.62,.13,.1,.18,.12][i];
 }
 return colors;
});
export const stride=320;
const pi=Math.PI,sin=Math.sin,cos=Math.cos;
function smooth(q){
 q=Math.min(1,Math.max(0,q));
 return q*q*(3-2*q);
}
// Each pose fills its packet synchronously. Reuse the clock and joint
// inputs so JS engines needn't box floats at each helper call. The leg
// solve already provides the rotation axes for the column-major frame.
const sample={now:0,alarm:-1};
const bone={x:0,y:0,z:0,yaw:0,lean:0,bank:0,size:1,width:1};
const leg={yawCos:1,yawSin:0,leanCos:1,leanSin:0,rollCos:1,rollSin:0};
function joint(m,j,direct=false){
 const x=bone.x,y=bone.y,z=bone.z,h=bone.size,r=h*bone.width;
 const c=direct?leg.yawCos:cos(bone.yaw),s=direct?leg.yawSin:sin(bone.yaw);
 const a=direct?leg.leanCos:cos(bone.lean),b=direct?leg.leanSin:sin(bone.lean);
 const d=direct?leg.rollCos:cos(bone.bank),e=direct?leg.rollSin:sin(bone.bank);
 m[j]=r*(d*c+e*b*s);m[j+1]=r*e*a;m[j+2]=r*(-d*s+e*b*c);m[j+3]=0;
 m[j+4]=h*(-e*c+d*b*s);m[j+5]=h*d*a;m[j+6]=h*(e*s+d*b*c);m[j+7]=0;
 m[j+8]=h*s*a;m[j+9]=-h*b;m[j+10]=h*c*a;m[j+11]=0;
 m[j+12]=x;m[j+13]=y;m[j+14]=z;m[j+15]=1;
}
// Reuse the parent's exact frame. Collapse missing accessories at their
// socket so a reused drawing slot never inherits another person's kit.
function attach(m,j,parent,enabled){
 if(enabled){m.copyWithin(j,parent,parent+16);return;}
 m.fill(0,j,j+12);
 m[j+12]=m[parent+12];m[j+13]=m[parent+13];m[j+14]=m[parent+14];m[j+15]=0;
}
const heels=new Float64Array(6);
export function pose(m,j,p,r,now){
 sample.now=now;
 walkingFrame(m,j,p,r);
}
function walkingFrame(m,j,p,r){
 const now=sample.now;
 const id=r.i,look=looks[id],style=look[11],width=look[12];
 const size=p.scale,cycle=p.cycle,phase=cycle*2*pi,flinch=p.startle;
 // Ease both soles onto the ground when stopping partway through a
 // swing. Keep the full authored stride above a slow shuffle.
 const speed=r.pace>0?p.speed/r.pace:0,move=smooth(speed*5),run=p.run*move;
 const amount=(.27+.73*smooth(speed/.86))*move;
 const ang=p.yaw,co=cos(ang),si=sin(ang),drift=.37*id+1.39*now;
 const strideLift=.9-.055*run-(.022+.038*run)*cos(2*phase-.223);
 let height=.936+(strideLift-.936)*amount-.102*flinch*Math.max(.27,amount);
 const stance=.548-.21*run,reach=(1.423+.825*run)*amount;
 for(let n=0;n<6;n+=3){
  if(!amount){
   heels[n]=heels[n+2]=0;heels[n+1]=.078;
   continue;
  }
  const foot=cycle+(n ? .5 : 0),step=foot-Math.floor(foot);
  let z,angle,lift=0;
  if(step<stance){
   const t=step/stance;
   z=reach*(.5*stance-step);
   angle=(.27*smooth((t-.73)*3.704)-.183*(1-smooth(t*5)))*amount;
  }else{
   // Hermite end tangents match the velocity of a planted foot.
   const t=(step-stance)/(1-stance),s=smooth(t),arc=sin(pi*t),push=sin(2*pi*t);
   z=reach*(stance*(s-.5)-(1-stance)*t*(1-t)*(1-2*t));
   angle=(.27-.453*s+.217*push+run*(.45*arc+.252*push))*amount;
   lift=(.061+.142*run)*arc*arc*(1.29-.64*t)*amount;
  }
  const toe=sin(angle),h=.078*cos(angle)+Math.max(-.081*toe,.198*toe)+lift;
  heels[n]=z;heels[n+1]=h;heels[n+2]=angle;
  height=Math.min(height,h+Math.sqrt(Math.max(0,.875*.875-z*z)));
 }
 const span=sin(phase-.24)*move,shift=(-.03+.019*run)*span,sway=shift*size;
 const beat=sin(2*phase)*move,turn=cos(phase),breath=sin(drift);
 const x=p.x+co*sway,y=p.y+height*size,z=p.z-si*sway;
 const tilt=.041+.316*run+.203*flinch+.013*beat+.009*breath;
 const bank=.026*span-.14*flinch*co;
 const twist=ang+(.097+.087*run)*turn*amount;
 bone.x=x;bone.y=y;bone.z=z;
 bone.yaw=twist;bone.lean=tilt;bone.bank=bank;
 bone.size=size;bone.width=width;joint(m,j);
 m[j+3]=p.y;m[j+7]=size;m[j+11]=id;
 const headY=.638+.003*sin(drift*2.94);
 const hx=x+m[j+4]*headY+.036*m[j+8],hy=y+m[j+5]*headY+.036*m[j+9],hz=z+m[j+6]*headY+.036*m[j+10];
 const chat=id===3?1:id===4?-1:0;
 const attention=chat?chat*.569*smooth((sin(now*1.362+id*.45)+.27)*1.97)*si:0;
 const glance=(.087*sin(drift*.637)+.053*cos(drift)-attention)*(1-run);
 const face=ang+glance+.034*turn*move-.49*flinch*co+.143*run*sin(drift*2.1);
 const pitch=.041+.033*breath+.018*beat+.16*flinch+.069*run+.092*chat*(1-run);
 bone.x=hx;bone.y=hy;bone.z=hz;
 bone.yaw=face;bone.lean=pitch;bone.bank=.4*bank;
 bone.width=1;joint(m,j+16);
 attach(m,j+192,j+16,style&1);
 if(style&2){
  bone.x=x;bone.y=y+.008*size*beat;bone.z=z;
  bone.yaw=twist;bone.lean=tilt+.023*beat;bone.bank=bank;
  bone.width=width;joint(m,j+208);bone.width=1;
 }else{
  attach(m,j+208,j,false);
  m[j+208+13]=y+.008*size*beat;
 }
 if(style&4){
  bone.x=hx;bone.y=hy;bone.z=hz;
  bone.yaw=face;bone.lean=pitch-.076*span;bone.bank=bank+.037*turn*move;
  joint(m,j+224);
 }else attach(m,j+224,j+16,false);
 attach(m,j+240,j+16,style&8);
 const sideStep=-.5*shift;
 leg.yawCos=co;leg.yawSin=si;leg.rollSin=sideStep/.438;leg.rollCos=Math.sqrt(1-leg.rollSin*leg.rollSin);
 const leg2=.438*.438-sideStep*sideStep,swing=cos(phase-.235)*amount;
 const lift=chat?chat*smooth((cos(now*1.47+id*.3)+.1)*1.64)*(1-run):0;
 for(let side=0;side<2;side++){
  const h=side?1:-1,k=j+(2+3*side)*16;
  const hip=h*.087*size*width,rx=x+co*hip,rz=z-si*hip;
  const u=heels[side*3],v=heels[side*3+1]-height;
  const d2=u*u+v*v;
  const bend=Math.sqrt(Math.max(0,leg2-.25*d2)/Math.max(1e-12,d2));
  const kneeZ=.5*u-v*bend,kneeY=.5*v+u*bend;
  // Both halves of the leg have the same projected length. Their
  // normalized directions give the lean directly, even at full reach.
  const inv=1/Math.sqrt(Math.max(leg2,.25*d2));
  bone.x=rx;bone.y=y;bone.z=rz;
  leg.leanCos=-kneeY*inv;leg.leanSin=-kneeZ*inv;
  joint(m,k,true);
  bone.x=rx+size*(si*kneeZ+co*sideStep);bone.y=y+size*kneeY;bone.z=rz+size*(co*kneeZ-si*sideStep);
  leg.leanCos=(kneeY-v)*inv;leg.leanSin=(kneeZ-u)*inv;
  joint(m,k+16,true);
  bone.x=rx+size*si*u-co*sway;bone.y=y+size*v;bone.z=rz+size*co*u+si*sway;
  bone.yaw=ang+.055*h;bone.lean=heels[side*3+2];bone.bank=0;
  joint(m,k+32);
  const a=j+(8+2*side)*16;
  const ax=x+m[j]*.197*h+m[j+4]*.479,ay=y+m[j+1]*.197*h+m[j+5]*.479;
  const az=z+m[j+2]*.197*h+m[j+6]*.479;
  const weight=-h*swing;
  const talk=lift*h>0?Math.abs(lift):0;
  const upper=.124+(.326+.509*run)*weight+.38*run-.66*flinch-.104*talk;
  const outward=h*(.139+.063*run+.335*flinch+.024*span);
  bone.x=ax;bone.y=ay;bone.z=az;
  bone.yaw=twist;bone.lean=upper;bone.bank=outward;
  joint(m,a);
  const fore=upper-.402-run*(.918+.217*weight)-1.196*flinch-.951*talk;
  bone.x=ax-m[a+4]*.307;bone.y=ay-m[a+5]*.307;bone.z=az-m[a+6]*.307;
  bone.yaw=twist;bone.lean=fore;bone.bank=-h*(.039+.288*flinch+.085*run);
  joint(m,a+16);
 }
 m.set(tints[id],j+256);
}

// Seat coordinates are relative to the press, with X toward the
// bonnet. Override the length column only, so the two ends meet
// without narrowing the sleeve or changing the width of the shoe.
const forward=pi*.5;
const end={x:0,y:0,z:0};
function reach(m,k,length){
 const x=bone.x,y=bone.y,z=bone.z,u=end.x,v=end.y,w=end.z,size=bone.size;
 // The seat faces +X. Build its two perpendicular axes straight from
 // the chord, avoiding an angle round trip for every limb.
 const dx=x-u,dy=y-v,dz=z-w,xy=dx*dx+dy*dy;
 const planar=Math.sqrt(xy),d=Math.sqrt(xy+dz*dz);
 const s=planar?dx/planar:0,c=planar?dy/planar:1,roll=d?size*dz/d:0;
 m[k]=s*roll;m[k+1]=c*roll;m[k+2]=d?-size*planar/d:-size;m[k+3]=0;
 m[k+4]=dx/length;m[k+5]=dy/length;m[k+6]=dz/length;m[k+7]=0;
 m[k+8]=size*c;m[k+9]=-size*s;m[k+10]=0;m[k+11]=0;
 m[k+12]=x;m[k+13]=y;m[k+14]=z;m[k+15]=1;
 // Continue the chain at this endpoint without rounding through the packet.
 bone.x=u;bone.y=v;bone.z=w;
}
const seatX=.118,seatY=.593,seatZ=-.382;
const driverSizes=[.846,.898,.83];
// Knees and pedal contacts are fixed in the car's local frame. Keep one
// CPU copy per outfit, independent of which draw slot the car occupies.
const seatedLegs=driverSizes.map((size,who)=>{
 const legs=new Float32Array(96),width=looks[8+who][12];
 bone.size=size;bone.width=1;
 for(let side=0;side<2;side++){
  const h=side?1:-1,k=side*48;
  const knee=seatX+.428*size,shin=seatZ-.113*h;
  const ankle=side?.783:.711,shoe=side?-.54:-.371;
  bone.x=seatX;bone.y=seatY;bone.z=seatZ-.087*h*size*width;
  end.x=knee;end.y=.573;end.z=shin;
  reach(legs,k,.438);
  end.x=ankle;end.y=.408;end.z=shoe;
  reach(legs,k+16,.438);
  bone.yaw=forward+.087*h;bone.lean=-.167;bone.bank=0;
  joint(legs,k+32);
 }
 return legs;
});
const gripY=.178*sin(pi/6),palmX=.6085-.48*gripY,palmY=.823+gripY,gripZ=.178*cos(pi/6);
export function driver(m,j,fit,slot,body,who,now,alarm){
 sample.now=now;sample.alarm=alarm;
 seatedFrame(m,j,fit,slot,body,who);
}
function seatedFrame(m,j,fit,slot,body,who){
 const now=sample.now,alarm=sample.alarm;
 const id=8+who,style=looks[id][11],width=looks[id][12];
 const size=driverSizes[who];
 const yaw=forward,phase=now*1.42+1.87*who;
 const age=now-alarm;
 const brace=alarm<0||age<=.098||age>=.39+1/1.38?0:
  smooth((age-.098)*4.4)*(1-smooth((age-.39)*1.38));
 const x=seatX,y=seatY,z=seatZ;
 const tilt=.026+.017*sin(phase)+.19*brace;
 const bank=.012*cos(.53*phase);
 bone.x=x;bone.y=y;bone.z=z;
 bone.yaw=yaw;bone.lean=tilt;bone.bank=bank;
 bone.size=size;bone.width=width;joint(m,j);
 m[j+3]=body;m[j+7]=size;m[j+11]=id;
 const chin=.638;
 const hx=x+m[j+4]*chin+.036*m[j+8],hy=y+m[j+5]*chin+.036*m[j+9],hz=z+m[j+6]*chin+.036*m[j+10];
 // Break off the mirror check during the flinch, then ease back into it.
 const mirror=smooth((sin(.723*phase)-.67)*3.3)*(1-brace);
 const face=yaw+.053*cos(phase*1.047)+.235*mirror-.121*brace;
 const nod=.022+.029*sin(1.7*phase)-.072*mirror+.17*brace;
 bone.x=hx;bone.y=hy;bone.z=hz;
 bone.yaw=face;bone.lean=nod;bone.bank=bank;
 bone.width=1;joint(m,j+16);
 attach(m,j+192,j+16,style&1);
 attach(m,j+208,j,false);
 attach(m,j+224,j+16,style&4);
 attach(m,j+240,j+16,style&8);
 m.set(seatedLegs[who],j+32);
 const l=.307*size,r=.321*size;
 for(let side=0;side<2;side++){
  const h=side?1:-1;
  // Hands stay on opposite sides of the actual inclined steering ring.
  // Solve the elbow down from the shoulder-to-palm chord as the
  // driver checks the mirror, breathes or braces against a shock.
  const a=j+(8+2*side)*16;
  const ax=x+m[j]*.197*h+m[j+4]*.479,ay=y+m[j+1]*.197*h+m[j+5]*.479;
  const az=z+m[j+2]*.197*h+m[j+6]*.479;
  const pz=-.391-h*gripZ;
  const u=palmX-ax,v=palmY-ay,w=pz-az,planar=u*u+v*v,dd=planar+w*w;
  const along=(dd+l*l-r*r)/(.00000001+2*dd);
  const bend=Math.sqrt(Math.max(0,l*l-dd*along*along)/Math.max(1e-12,planar));
  const ex=ax+u*along+v*bend,ey=ay+v*along-u*bend,ez=az+w*along;
  bone.x=ax;bone.y=ay;bone.z=az;
  end.x=ex;end.y=ey;end.z=ez;
  reach(m,a,.307);
  end.x=palmX;end.y=palmY;end.z=pz;
  reach(m,a+16,.321);
 }
 // Leave the car's rest pose in the packet. The vertex pass uses the
 // exact display transform of the shell, even between room updates.
 const t=16*slot,X=fit[t],Z=fit[t+1],fx=fit[t+2],fz=fit[t+3];
 for(let a=j;a<j+256;a+=4){
  const u=m[a],v=m[a+2],origin=((a-j)&15)===12;
  m[a]=u*fx-v*fz+(origin?X:0);m[a+2]=u*fz+v*fx+(origin?Z:0);
 }
 m.set(tints[id],j+256);
}
