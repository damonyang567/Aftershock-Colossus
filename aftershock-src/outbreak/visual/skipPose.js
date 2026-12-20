// Skip's folded pieces are rigid. Each hinge writes one local-to-world
// transform shared by all its ink strokes and folds, down to the eyelids.
import {Euler,Vector3,Quaternion,Matrix4,MathUtils} from "../cast/joints.js";
export const foldedMoves=new Float32Array(20*29);
function bone(i,matrix,opacity){
 matrix.toArray(foldedMoves,i*20);foldedMoves[i*20+16]=opacity;
}
const tau=2*Math.PI,{sin,cos,min,max}=Math;
const q=new Quaternion();
function hinge(parent,x=0,y=0,z=0){
 const position=new Vector3(x,y,z),rotation=new Euler(),scale=new Vector3(1,1,1);
 const matrix=new Matrix4();
 return {position,rotation,scale,matrix,refresh(){
  matrix.compose(position,q.setFromEuler(rotation),scale);
  if(parent)matrix.premultiply(parent.matrix);
 }};
}
// A paw moves backward while loaded, then folds up on the return. Solve the
// two paper hinges to meet that track. Front elbows bend back, stifles forward.
function step({hip,knee,paw,front,s},body,phase,sit,move,bound,speed,hop){
  const pitch=body.rotation.x,z=hip.position.z;
  const offset=front?0:.5,split=.24-.195*bound;
  const u=(phase+offset+s*split+1)%1,stance=.58-.29*bound;
  const swing=max(0,(u-stance)/(1-stance)),lift=sin(Math.PI*swing);
  const stride=min(21,speed*50*stance/(1.25+.44*speed));
  const travel=u<stance?1-2*u/stance:-cos(swing*Math.PI);
  const forward=z+sit*(front?8:10)+travel*stride;
  const height=3.8+lift*move*(8+6*bound)+hop;
  const dx=forward-z*cos(pitch),dy=body.position.y-z*sin(pitch)-height;
  const reach=min(34,max(2.01,Math.hypot(dx,dy)));
  const bend=Math.acos((reach*reach+68)/(36*reach));
  const upper=Math.atan2(-dx,dy)+(front?bend:-bend);
  const lower=Math.atan2(-dx-18*sin(upper),dy-18*cos(upper));
  hip.rotation.x=upper-pitch;knee.rotation.x=lower-upper;
  paw.rotation.x=-lower+(front?.38:-.39)*lift*move;
}


export function fold(){
 const root=hinge(null),model=hinge(root);
 model.scale.setScalar(.0104);
 const body=hinge(model),tail=hinge(body,0,6,-28),head=hinge(body,0,26,27);
 const pivots=[body,tail,head],eyes=[],ears=[],legs=[];
 for(const s of [-1,1]){
  const eye=hinge(head,s*9.3,3.05,13.95),ear=hinge(head,s*12,10,1);
  eye.rotation.y=.3*s;eyes.push(eye);ears.push(ear);pivots.push(eye,ear);
 }
 const tongue=hinge(head,0,-8.1,24.2);pivots.push(tongue);
 for(const front of [true,false])for(const s of [-1,1]){
  const hip=hinge(body,s*(front?10:11),0,front?21:-21),knee=hinge(hip,0,-18),paw=hinge(knee,0,-16);
  pivots.push(hip,knee,paw);legs.push({hip,knee,paw,front,s});
 }
 const shadow=hinge(root),halo=hinge(root);
 shadow.rotation.x=halo.rotation.x=-Math.PI/2;
 const sparks=wake(root);
  let last=-1,phase=0,sit=0;
  return pose=>{

    if(!pose){last=-1;return}
    const {p,y,yaw,speed,age:t,mode,alpha}=pose;
    const reset=last<0||t<last||t-last>.5,dt=reset?0:t-last;
    const yay=mode==='celebrate',find=mode==='wait'||mode==='chase';
    const seated=speed<.2&&(mode==='wait'||mode==='chase'||mode==='friend');
    const move=min(1,speed/.85),bound=min(1,max(0,(speed-1.3)/2.2));
    const rate=1.25+.44*min(6,speed);
    phase=reset?(t*rate)%1:(phase+dt*rate*move)%1;
    sit=reset?Number(seated):MathUtils.damp(sit,Number(seated),12,dt);
    last=t;
    root.position.set(p[0],y,p[1]);root.rotation.y=yaw;

    const stride=tau*phase,bob=sin(stride*2),hop=yay?16*max(0,sin(t*13))**1.4:0;
    const air=bound*(1-cos(stride*2-1.9))*.5;
    const breath=sin(t*3.9),lean=.11*bound*cos(stride-.9);
    body.position.y=35-12.3*sit+.55*breath+move*(-2.2-4*bound+1.2*bob+9*air)+hop;
    body.rotation.x=-.38*sit+lean+.019*move*bob+.01*breath;
    for(const leg of legs)step(leg,body,phase,sit,move,bound,speed,hop);
    const tilt=.5+.5*sin(t*2.3),perk=sin(t*6.7);
    head.rotation.set(-.09-.13*sit-body.rotation.x*.72+.038*perk-.058*move*sin(stride)
      +(mode==='fetch'?.26:mode==='carry'?.13:0),.18*sit*sin(t*1.85),.23*sit*tilt**3+.042*sin(t*4.9));
    eyes[0].scale.y=eyes[1].scale.y=1-.92*max(0,1-Math.abs((t+.52)%3.25-1.7)/.085);
    ears[0].rotation.x=.05+.11*perk+.38*move*cos(stride-.4);
    ears[1].rotation.x=-.12-.12*move+.075*perk+.21*move*cos(stride+.4);
    ears[1].rotation.z=.07*sin(t*7.5);
    tongue.rotation.x=-.11+.21*sin(t*15.8)+.22*move*bob;
    tongue.scale.y=mode==='carry'?.15:.87+.14*perk;
    tail.rotation.set(.11+.12*perk-.19*move*bob,(yay?1.04:.8)*sin(t*15),.32*sin(t*15+.4));

    shadow.position.set(0,.014,-.05*sit);shadow.scale.set(.39,.64-.12*sit,1);
    const shadowFade=alpha*(1-.34*air-.024*hop);
    let ringFade=0;
    if(find){
      halo.position.set(0,1.055+.023*breath+.04*air,.22-.1*sit);
      halo.rotation.x=-1.51+.04*perk;halo.rotation.y=.22+.08*breath;
      ringFade=alpha*(.87+.13*sin(t*5));
    }

    root.refresh();model.refresh();
    for(let i=0;i<pivots.length;i++){
     const p=pivots[i];p.refresh();bone(i,p.matrix,alpha);
    }
    shadow.refresh();halo.refresh();
    bone(20,shadow.matrix,shadowFade);bone(21,halo.matrix,ringFade);
    sparks(pose,reset);
  };
}
function wake(root){
  const stamp=hinge(root);
  const puff=Array.from({length:7},()=>({at:-Infinity}));
  let index=0,last=-Infinity;
  return (pose,reset)=>{
    const {age:t,yaw,mode,speed,alpha}=pose,{x,y,z}=root.position;
    if(reset){last=-Infinity;index=0;for(const p of puff)p.at=-Infinity}
    const yay=mode==='celebrate',a=sin(yaw),b=cos(yaw);
    if((speed>.7||yay)&&t-last>.052){
      const p=puff[index],u=yay?.38*cos(index*2.7):.19*sin(index*3.6),d=yay?.34*sin(index*2.7):-.36;
      p.x=x+u*b+d*a;p.z=z-u*a+d*b;p.y=y+.16+.18*cos(index*4)**2;
      p.at=last=t;p.angle=index*2.4;index=(index+1)%puff.length;
    }
    let count=0;
    for(const p of puff){
      const f=(t-p.at)/.36;
      if(f<0||f>=1)continue;
      const dx=p.x-x,dz=p.z-z;
      stamp.position.set(dx*b-dz*a,p.y-y+f*(yay?.65:.22),dx*a+dz*b);
      stamp.rotation.set(-.23,p.angle-yaw+f*3,f*.77);
      stamp.scale.setScalar((yay?.06:.036)*sin(f*Math.PI));
      stamp.refresh();bone(22+count++,stamp.matrix,.87*alpha);
    }

    while(count<7)bone(22+count++,stamp.matrix,0);
  };
}
