import {transform,ease,TAU} from './rig.mjs';
// All emission points are in model space. Spawn once, then leave a parcel
// of vapour in the world so it drifts behind a moving shoulder or knee.
const vents=[
  [1,-7.4,49.2,-2.57],[1,7.4,49.2,-2.57],[1,-4.2,43.36,-4.14],[1,4.2,43.36,-4.14],
  [7,-9.9,46.1,1.74],[13,9.9,46.1,1.74],[4,-5.48,25.88,-3.54],[10,5.48,25.88,-3.54],
  [5,-4.83,13.91,-3.28],[11,4.83,13.91,-3.28],[2,-1.59,52.9,-1.01],[2,1.59,52.9,-1.01]
];
export function steamTrail(){
  let current=null,serial=0,next=0;
  const trail=[];
  return (giant,age,randoms,emit)=>{
    if(giant.origin!==current||age<0){
      current=giant.origin;next=0;serial=0;trail.length=0;
    }
    if(!giant.rig||!giant.g||giant.growth<.68)return;
    const heat=1-ease((age-3.1)/4.4);
    const run=giant.g.sprint||0;
    const rate=Math.max(.021,.078-.054*heat-.015*run);
    if(next<age-.16)next=age;
    while(next<=age){
      const [a,b,c,d]=randoms[(serial*17+67)%randoms.length];
      const vent=(serial*7)%vents.length;
      const [j,x,y,z]=vents[vent];
      const p=transform(giant.rig.M[j],[x,y,z]);
      const g=giant.g;
      const origin=[g.x,g.y,g.z];
      const pos=p.map((v,k)=>origin[k]+(v-origin[k])*giant.growth);
      const direction=g.yaw+Math.sign(x)*(1.34+.45*b+.38*Math.sin(vent+next*.96));
      const wind=2.01+1.86*c+1.25*heat;
      const jet=vent===0||vent===1||vent===4||vent===5;
      const size=(.82+heat*.66+.26*run)*(1.46+b*1.47)*(jet?1.48:1);
      const lifetime=1.67+.99*d;
      const density=(jet?.338:.226)+.174*heat+.058*run;
      trail.push({birth:next,p:pos,r:size,v:[.65+Math.sin(direction)*wind,5.73+c*2.96,Math.cos(direction)*wind],
        jet,coil:next*1.66+vent*3.01,s:a*37.2,life:lifetime,opacity:density*(.76+.24*d),upper:j===1||j===2||j===7||j===13});
      next+=rate*(.87+.26*a);serial++;
    }
    for(let i=trail.length-1;i>=0;i--){
      const h=trail[i],t=age-h.birth,f=t/h.life;
      if(f>1){trail.splice(i,1);continue;}
      if(giant.first&&h.upper)continue;
      const [x,y,z]=h.p,[u,w,v]=h.v,scale=ease(f);
      const opacity=h.opacity*ease(f/.083)*(1-ease((f-.17)/.79));
      const arc=1-Math.exp(-1.8*t),dx=t*u+2.12*Math.sin(h.coil+t*2.19)*f;
      const dy=t*w+1.47*t*t,dz=t*v+1.31*Math.cos(h.coil+t*2.4)*f;
      emit(x+dx,y+dy,z+dz,h.r*(.52+scale*1.74),
        [1.03,1.015,.977],opacity,t,1.62,1.47+.42*scale,h.s);
      if(h.jet&&f<.64){
        emit(x+dx*.71,y+dy*.61,z+dz*.67,h.r*(.28+.42*arc),
          [.953,.91,.848],opacity*.65,t,1.62,1.75,h.s+3.74);
      }
    }
  };
}
const sand=[.661,.547,.446],cement=[.767,.697,.63],glaze=[.746,.909,.98];
const grit=[.284,.208,.171],clinker=[.448,.238,.144];
export function impactTrails(fx,cam,randoms,emit){
  if(!fx?.contacts?.length)return;
  // Prioritise close, fresh impacts. Bound additive particles regardless
  // of the number of physical pieces released on a single solver tick.
  const list=[];
  for(const e of fx.contacts){
    const dx=e.x-cam.at[0],dy=e.y-cam.at[1],dz=e.z-cam.at[2];
    const d2=dx*dx+dy*dy+dz*dz;
    if(d2>42025||d2<1.8||dx*cam.forward[0]+dy*cam.forward[1]+dz*cam.forward[2]<-8)continue;
    const t=Math.max(0,(fx.tick-e.t)/60);
    if(t<1.86)list.push({e,t,priority:d2*(.5+t)/e.r});
  }
  list.sort((l,r)=>l.priority-r.priority);
  for(let k=0;k<Math.min(list.length,14);k++){
    const {e,t}=list[k],glass=e.mat===10||e.mat===47;
    const range=Math.max(1.08,Math.min(3.65,e.r)),fall=e.kind==='landing'||e.kind==='vehicle';
    const n=glass?4:k<5?7:4;
    const alpha=(glass?.23:.46)*(1-ease((t-.27)/1.51));
    for(let i=0;i<n;i++){
      const [a,b,c,d]=randoms[(e.id*13+i*7)%randoms.length];
      const ang=TAU*a,si=Math.sin(ang),co=Math.cos(ang);
      if(e.kind==='metal'&&t<.61){
        const dist=t*(4.3+9.1*b),rise=t*(1.65+6.4*d)-9.1*t*t;
        emit(e.x+si*dist,e.y+rise,e.z+co*dist,.045+.046*c,
          [2.8,1.06+.86*d,.32],.97*(1-ease(t/.61)),t,2.45,1.47,14*c);
      }
      const step=range*(.19+.64*b+1.34*(1-Math.exp(-2.5*t)));
      const y=e.y+(fall?.38*range:(c-.48)*range)+t*(.83+2.86*c);
      const span=range*(.3+.52*d+1.18*ease(t/1.65));
      emit(e.x+si*step,y,e.z+co*step,span,fall?sand:glass?glaze:cement,alpha,t,1.28,.84+.41*d,21*c);
      if(t>.96)continue;
      const lift=t*(3.64+6.2*c)-8.78*t*t;
      const dist=.34+t*(4.35+6.1*b);
      if(lift>-.6||!fall)emit(e.x+si*dist,e.y+lift,e.z+co*dist,range*(.035+.091*d),
        glass?glaze:b<.3?clinker:grit,(1-ease(t/.96))*.86,t,2.45,.83,31*c);
    }
  }
}
