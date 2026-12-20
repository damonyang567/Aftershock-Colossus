// A curbside observer for the birth sequence. Only the camera moves.
// The player origin, shader time, music and all worker inputs stay put.
import {clamp,ease,mix,TAU} from './rig.mjs';
import {FIRE,READY} from './timing.mjs';
import {PERSON,PERSON_ROW} from './peopleState.mjs';
import {validStreet} from './streetLens.mjs';

const height=1.81;
function sight(eye,target,grid,skyline,blocked){
  const a=[eye.x,eye.y,eye.z],v=[target[0]-eye.x,target[1]-eye.y,target[2]-eye.z];
  const distance=Math.hypot(...v);
  for(let i=0;i<3;i++)v[i]/=distance;
  const end=distance-Math.min(4,distance*.16);
  if(grid.ray(...a,...v,end,false)||skyline(a,v,end))return false;
  return !(blocked&&blocked(a,v,end));
}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));

// Prefer an avenue that has a clear view of the source. A witness may
// pass through the foreground, but the lens never occupies their body.
export function streetOrigin(origin,yaw,bounds,grid,skyline,blocked,walkers,prior){
  const [x,y,z]=origin;
  const eyeLine=[x,y+5.4,z],horizon=[x,y+32,z],emergence=[x,48,z];
  const people=[],options=[];
  const desired=yaw+Math.PI-.646;
  const d=walkers?.data;
  for(let j=0;d&&j+PERSON_ROW<=d.length;j+=PERSON_ROW){
    if(!d[j+8]||d[j+10]>=PERSON.AIR)continue;
    const dx=d[j]-x,dz=d[j+2]-z;
    if(dx*dx+dz*dz>165*165)continue;
    people.push({x:d[j],y:d[j+1],z:d[j+2],id:j/PERSON_ROW});
  }
  function test(px,pz){
    const dx=x-px,dz=z-pz,length=Math.hypot(dx,dz);
    if(length<82||length>133)return;
    if(prior&&Math.hypot(px-prior.x,pz-prior.z)<5)return;
    const eye=validStreet(px,pz,bounds,grid,height);
    if(!eye||eye.level< -2.4)return;
    const low=sight(eye,eyeLine,grid,skyline),high=sight(eye,horizon,grid,skyline);
    if(!low&&!high)return;
    if(y>22&&!sight(eye,emergence,grid,skyline))return;
    const delta=wrap(Math.atan2(dx,dz)-desired);
    const quality=low&&high?2:1;
    let score=Math.abs(delta)*.39+Math.abs(length-104)*.019+(!low?4.6:!high?2.1:0);
    let witnesses=0,featured=null;
    for(const p of people){
      const rx=p.x-px,rz=p.z-pz;
      const depth=(dx*rx+dz*rz)/length;
      if(rx*rx+rz*rz<2.6)return;
      if(depth<3.1||depth>34)continue;
      const right=Math.abs(rx*dz-rz*dx)/length;
      if(right>depth*.65||right<.65)continue;
      const weight=clamp(1-Math.abs(depth-11)/29,.19,1);
      if(!sight(eye,[p.x,p.y+1.17,p.z],grid,skyline))continue;
      if(!featured||featured.weight<weight)featured={weight,id:p.id};
      witnesses++;
    }
    if(featured)score-=1.75*featured.weight+.27*Math.min(4,witnesses);
    options.push({...eye,delta,score,quality,witnesses,actor:featured?.id??null,low});
  }
  for(const p of people){
    const dx=p.x-x,dz=p.z-z,r=Math.hypot(dx,dz);
    if(r<65||r>121)continue;
    const reach=clamp(97-r,9,19),side=p.id%2===1?3.2:-3.2;
    test(p.x+(dx*reach+dz*side)/r,p.z+(dz*reach-dx*side)/r);
  }
  for(const distance of [101,87,122]){
    test(x-Math.sin(desired)*distance,z-Math.cos(desired)*distance);
    for(let j=0;j<32;j++)test(x-Math.sin(TAU*j/32)*distance,z-Math.cos(TAU*j/32)*distance);
  }
  options.sort((a,b)=>a.score-b.score);
  for(const p of options){
    if(!blocked||sight(p,p.low?eyeLine:horizon,grid,skyline,blocked))return p;
  }
  return null;
}

export function birthFrame(lens,c,giant,grid,skyline,bounds,status,dt){
  if(!lens.on||!giant.origin||!giant.g)return false;
  const {origin,g}=giant;
  const [x,y,z]=origin,age=giant.elapsed-FIRE;
  let s=lens.seat;
  if(s){
    const current=validStreet(s.x,s.z,bounds,grid,height);
    const visible=current&&Math.abs(s.level-current.level)<.54&&
      sight(s,[x,Math.max(y+12,36),z],grid,skyline,lens.blocked);
    lens.screened=visible?0:lens.screened+dt;
    if(!current||lens.screened>.25||Math.abs(s.level-current.level)>=.54){
      lens.interruptions++;lens.seat=null;lens.screened=0;
    }else if(current){s.y=current.y;s.level=current.level;}
  }
  if(!lens.seat){
    lens.retry=Math.max(0,lens.retry-dt);
    if(lens.retry>0||lens.cuts>=3)return false;
    s=streetOrigin(origin,g.yaw,bounds,grid,skyline,lens.blocked,status?.streetPeople,s);
    if(!s){lens.retry=.42;return false;}
    lens.seat=s;lens.offset=s.delta;lens.cuts++;lens.distance=95;
    lens.passage=null;lens.screened=0;
  }
  const dx=x-s.x,dz=z-s.z,d=Math.hypot(dx,dz);
  const target=Math.hypot(dx,dz,y-s.y);
  const pressure=status?.colossusFX?.pressure;
  // Delay the local jolt until the same wave that topples people reaches
  // this observer. Never replay an old shock after a late camera switch.
  if(pressure&&pressure.seed===giant.waveSeed&&lens.passage==null&&pressure.radius>=target){
    lens.passage=pressure.radius>target+35?-100:age;
  }
  const elapsed=lens.passage==null?100:age-lens.passage;
  const shock=Math.exp(-Math.max(0,elapsed)*6.2)*Math.sin(elapsed*47);
  const emerge=ease((age-1.23)/(READY-FIRE-1.23));
  const follow=ease((age-.016)/.62);
  const up=5.1+1.94*ease(giant.elapsed/FIRE)+25.2*follow+34.6*ease((age-.44)/.74);
  const settle=.5*(Math.atan2(g.y-s.y,Math.max(18,d-5))+Math.atan2(g.y+60-s.y,d))-.045;
  const pitch=mix(Math.atan2(y+up-s.y,d),settle,emerge);
  const base=clamp(c.fov,1.056,1.37);
  const field=mix(base-.085*ease(giant.elapsed/FIRE),1.43+.063*ease(y/60),ease((age+.022)/.29));
  lens.elevation=s.y;lens.tracking=pitch;lens.fov=mix(field,base,emerge);
  c.at=[s.x,s.y+.134*shock,s.z];c.yaw=Math.atan2(dx,dz);
  c.pitch=pitch+.016*shock;c.giantFov=lens.fov+.028*shock;
  return true;
}
