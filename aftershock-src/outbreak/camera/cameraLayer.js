// Only transforms and visibility live here. Spawn owns the camera and all draws.
import {Euler,Quaternion,Matrix4,Vector3,smoothstep} from "../cast/joints.js";
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v));
const mix=(a,b,t)=>a+(b-a)*t;
// The original weapons, sight optics and material poses share Aftershock's sun.
const sunlight=[-.11340511,.52864205,.84123532];
import {graph} from "./cameraGraph.js";
import {compactLayer} from "./layerLoad.js";
// One mounted weapon is visible at a time. Counting all its pieces plus
// glass, shells, melee and energy effects bounds this rig at 3,842 draws.
export const weaponPacketLimit=4096;
const V=(...v)=>new Vector3(...v);
function transform(row){
 const position=V(...row.p),scale=V(...row.s);
 const rotation=new Euler(...row.r),quaternion=new Quaternion(...row.q);
 rotation._onChange(()=>quaternion.setFromEuler(rotation,false));
 quaternion._onChange(()=>rotation.setFromQuaternion(quaternion,undefined,false));
 const matrix=new Matrix4(),matrixWorld=new Matrix4();
 const node={position,rotation,quaternion,scale,matrix,matrixWorld,
  updateMatrix(){matrix.compose(position,quaternion,scale)},parent:null,children:[],visible:row.visible,groups:row.groups,phone:row.phone,userData:{},
  place(){
   matrix.compose(position,quaternion,scale);
   if(this.parent)matrixWorld.multiplyMatrices(this.parent.matrixWorld,matrix);else matrixWorld.copy(matrix);
  },
  // What is hidden is never drawn, and is placed again once it shows.
  updateMatrixWorld(){
   this.place();
   for(const child of this.children)if(child.visible)child.updateMatrixWorld();
  },
  add(child){
   if(child.parent){
    const list=child.parent.children,j=list.indexOf(child);
    if(j>=0)list.splice(j,1);
   }
   this.children.push(child);child.parent=this;
  },
  visit(fn){
   if(!this.visible)return;
   if(this.groups)fn(this);
   for(const child of this.children)child.visit(fn);
  }
 };
 return node;
}
// r187 removes scale, including tiny deviations from unit length.
const basisPosition=V(),basisSize=V(),basisRotation=new Quaternion();
function viewInverse(out,at,q,unit){
 out.compose(at,q,unit);
 out.decompose(basisPosition,basisRotation,basisSize);
 if(basisSize.x!==1||basisSize.y!==1||basisSize.z!==1)out.compose(basisPosition,basisRotation,unit);
 return out.invert();
}
function lens(near,far){
 const projectionMatrix=new Matrix4(),matrixWorldInverse=new Matrix4();
 return {projectionMatrix,matrixWorldInverse,aspect:1,fov:57,
  updateProjectionMatrix(){
   const y=near*Math.tan(.5*Math.PI/180*this.fov),x=y*this.aspect;
   projectionMatrix.makePerspective(-x,x,y,-y,near,far);
  }};
}
function directions(){
 const position=V(),up=V(0,1,0),q=new Quaternion(),basis=new Matrix4(),world=new Matrix4(),projection=new Matrix4(),one=V(1,1,1);
 return {position,zoom:1,projectionMatrix:projection,matrixWorldInverse:world,
  lookAt(target){q.setFromRotationMatrix(basis.lookAt(position,target,up))},
  updateProjectionMatrix(){const w=522/this.zoom;projection.makeOrthographic(-w,w,w,-w,20,2100)},
  updateMatrixWorld(){viewInverse(world,position,q,one)}
 };
}
function layout(){
 const nodes=graph.rows.map(transform);
 graph.rows.forEach((r,k)=>{if(r.parent>=0)nodes[r.parent].add(nodes[k])});
 const models=new Map();
 for(const [i,description]of graph.models){
  const model={};
  for(const [k,o]of Object.entries(description)){
   model[k]=o?.id!=null?nodes[o.id]:o?.v?V(...o.v):o?.q?new Quaternion(...o.q):o;
  }
  models.set(i,model);
 }
 return {models,knife:nodes[graph.knife],effects:nodes[graph.effects],planes:graph.energy.map(i=>nodes[i]),scene:nodes[0],rig:nodes[graph.rig],glass:nodes[graph.glass],bloom:nodes[graph.bloom],shells:graph.shells.map(i=>nodes[i])};
}
function channels(){
 const u={};
 for(const k of ["sunV","horizonV","eastV","flare"])u[k]={value:V()};
 for(const k of ["temperedV","burst","age","duskV","variant","probeV","shadowStrength"])u[k]={value:0};
 return u;
}
const cycleTime=2.8;
const ease=(a,b,v)=>{const t=clamp((v-a)/(b-a));return t*t*(3-2*t)};
const pulse=(t,a,b,c,d)=>ease(a,b,t)*(1-ease(c,d,t));
export const throwBlend=age=>pulse(age,0,.088,.12,.32);
export function foregroundVisible(g,handoff=0){
  return handoff<1&&g.running&&!g.objective?.unarmed&&!g.stuyVisit?.aircraft?.fixed&&!g.downTime&&(!g.ride||g.passenger)&&!g.motorcycle?.falls.has(g.coop?.slot??0)&&
    (!g.party.smoking||g.draw<.19)&&(!g.cycle||g.cycle>cycleTime-.23);
}
// The animation and the sound share a clock for the second, heavier knock.
// Look up the immutable print so a Vesper rename never changes its identity.
const timbres={
  ember:{pitch:1,body:.035,stop:.078,bass:.32,edge:1},
  dusk:{pitch:1.35,body:.024,stop:.069,bass:.12,edge:1.16},
  rush:{pitch:1.16,body:.019,stop:.052,bass:.17,edge:.86},
  bell:{pitch:.88,body:.051,stop:.109,bass:.86,edge:1.12}
};
function voice(bank,speed,kick,foley,note,gap,decay){
  return {bank,speed,kick,foley,note,gap,decay,stop:timbres[bank].stop/speed};
}
const stock=[voice('ember',1,1.09,1),voice('dusk',1,.98,1)];
const prints={
  'SALT KITE':   voice('dusk', 1.08,.83,1.12,1120,.017,.026),
  'COPPER LARK': voice('rush', 1.01,.84,1.08,716,.009,.017),
  'FROST CHOIR': voice('bell', 1.14,1.19,.90,485,.042,.051),
  'ORCHID FLARE':voice('bell', 1.26,1.04,.94,823,.032,.044),
  'NOON TIDE':   voice('rush',  .91,.95,.97,1430,.012,.021),
  'ZIPLINE':     voice('rush', 1.16,.73,1.19,1660,.008,.013),
  'QUARRY':      voice('bell', 1.07,1.13,.84,360,.031,.043),
  'RIVET SUN':   voice('bell',  .85,1.48,.76,273,.061,.063),
  'BELLFALL':    voice('bell',  .94,1.38,.81,208,.046,.081),
  'LOOMSWIFT':   voice('rush', 1.07,.78,1.14,956,.015,.025),
  'WICK MOTH':   voice('dusk',  .94,.91,1.04,1245,.024,.033),
  'MOSS COMET':  voice('bell', 1.03,.98,.97),
  'SUNSPOT':     voice('bell',  .89,1.14,.83)
};
const voiceFor=(weapon,frame=0)=>prints[weapon?.pattern?.name]??stock[frame];

// Only a small, optional sound index travels with the co-op pose. Unknown
// values and clients without this field fall back to the starting sound.
const voices=[...stock,...Object.values(prints)];
function poseCallbacks(){


// Pose and sound share the start of the short final stroke and its two
// stops. Keep all contacts in simulation time, even on faster upgrades.
const reloadBeats=[
  [.20,.62,.80,.019],
  [.16,.57,.76,.024]
].map(([out,seat,bolt,travel])=>{
  const guide=seat-.055,snap=bolt+travel;
  return {out,guide,seat,bolt,snap,cues:[[out,'release'],[guide,'guide'],[seat,'seat'],[snap,'snap']]};
});
const ease=smoothstep;
const inverse=new Quaternion(),grasp=new Quaternion(),turn=new Euler();
const armAxis=new Vector3(-205,-121,295).normalize(),dir=new Vector3(),pivot=new Vector3();

function seatImpulse(g){
  if(!g.reload)return 0;
  const age=(1-reloadBeats[g.frame].seat)*g.weapon.duration-g.reload;
  return age>0?Math.sin(age*61)*Math.exp(-age*25)*(g.frame?.74:1):0;
}

// All poses are evaluated from simulation time, including across a long frame
// or a pause. Apply offsets on top of the regular draw, sway and recoil pose.
function animateReload(g,rig,cam,{hand,cuff,mag,slide,inset}){
  cuff.quaternion.identity();inset.visible=false;
  mag.position.setScalar(0);mag.rotation.set(0,0,0);
  if(!g.reload)return;
  const p=g.frame===1,duration=g.weapon.duration,t=1-g.reload/duration;
  const {out,guide,seat,bolt,snap}=reloadBeats[g.frame];
  const wind=ease(t,0,.045)*(1-ease(t,.045,.115));
  const raise=ease(t,.035,out+.016),lower=ease(t,bolt-.002,.968);
  const lift=raise*(1-lower);
  const twist=ease(t,.052,out+.048)*(1-ease(t,seat+.01,.946));
  const rock=ease(t,out-.034,out+.03)*(1-ease(t,out+.03,out+.13));
  const brace=ease(t,seat-.12,seat-.028)*(1-ease(t,seat-.028,seat));
  const hit=seatImpulse(g),pull=ease(t,bolt-.06,bolt)*(1-ease(t,bolt,snap));
  const stop=ease(t,bolt,snap)*(1-ease(t,snap,snap+.046));
  const dip=ease(t,.889,.961)*(1-ease(t,.961,1));
  const swing=ease(t,out+.025,out+.20)*(1-ease(t,out+.20,seat));
  const rack=ease(t,seat+.026,bolt-.06)*(1-ease(t,bolt+.002,.96));
  rig.position.x+=lift*(p?-15:30)+12*swing+wind*9-rock*6+brace*6-24*pull-5*dip;
  rig.position.y+=lift*(p?184:145)-swing*10-rack*(p?74:27)-wind*14+rock*9-brace*7+hit*19-16*pull+stop*6-dip*12;
  rig.position.z+=lift*(p?28:3)-swing*17+wind*6+rock*8-brace*8+13*pull-stop*6;
  rig.rotation.x+=lift*(p?.109:.28)-swing*.03-wind*.038+rock*.037+hit*.039-pull*.052+stop*.04-.03*dip;
  rig.rotation.y+=twist*(p?.59:.388)+lift*.044+rock*.026-brace*.032+hit*.033+pull*.045;
  rig.rotation.z+=swing*.10+wind*.067-twist*(p?.79:.67)-rock*.072+brace*.046-hit*.037+pull*.15+.042*dip;
  cam.fov-=lift*(p?4:4.5);

  // Move around the palm, not the origin of the whole model. The outgoing
  // piece accelerates through the bottom edge. The replacement sweeps in
  // from farther left, checks briefly and lands with a short final stroke.
  const exchange=out+(seat-out)*.45,leaving=t<exchange;
  inset.visible=!leaving&&t<seat;
  const travel=leaving?ease(t,out,exchange):1-ease(t,exchange,seat);
  const reach=ease(t,.018,out)*(1-ease(t,seat+.026,bolt-.06));
  const distance=leaving?travel*(p?245:395):(p?197:332)*travel*travel+(p?41:60)*(1-ease(t,guide,seat));
  const arc=leaving?travel*travel:p?travel*ease(distance,126,223):travel;
  const angle=arc*(leaving?-.33:.41);
  mag.rotation.set(angle*.67,angle*.45,angle);
  pivot.set(0,p?-177:-164,p?-47:-238);
  mag.position.copy(pivot).applyQuaternion(mag.quaternion).negate().add(pivot);
  mag.position.x-=arc*(leaving?19:p?52:79);
  mag.position.y-=distance;
  mag.position.z+=distance*(p?.21:-.115)+(leaving?-22:p?-14:53)*arc;

  slide.position.z+=pull*(p?49:43);
  const exit=1-reach-rack;
  // Palm and magazine share a rigid transform during both strokes.
  pivot.x=p?-5:-2;
  pivot.applyQuaternion(mag.quaternion).add(mag.position);
  hand.position.multiplyScalar(exit).addScaledVector(pivot,reach);
  hand.position.x+=rack*(p?-12:-67)-44*(reach*(1-reach)+rack*(1-rack))*4;
  hand.position.y+=rack*(p?30:-15)-Math.sin(reach*Math.PI)*(p?10:51)-32*Math.sin(rack*Math.PI);
  hand.position.z+=rack*((p?-77:-27)+slide.position.z);
  grasp.setFromEuler(turn.set(1.34,-.26,.13)).premultiply(mag.quaternion);
  hand.quaternion.slerp(grasp,reach);
  grasp.setFromEuler(turn.set(p?.19:.31,p?-1.44:-.83,p?-1.48:.17));
  hand.quaternion.slerp(grasp,rack);
  // Counter-rotate the forearm about the wrist so the elbow stays below
  // the left edge even while the hand rolls over the top of the prop.
  dir.set(-.64,-.70,.38).normalize().applyQuaternion(inverse.copy(rig.quaternion).multiply(hand.quaternion).invert());
  cuff.quaternion.setFromUnitVectors(armAxis,dir).slerp(inverse.identity(),1-ease(t,.008,out)*(1-ease(t,bolt+.018,.985)));
}

return animateReload}
const animateReload=poseCallbacks();
function cameraShadow(u){
  const camera=directions();
  const target=new Vector3();

  u.keyVP={value:new Matrix4()};
  u.keyDepth={value:null};
  u.shadowStrength={value:0};
  let buffer;
  return (renderer,scene,rig,high,pistol,glass,flash)=>{
    u.shadowStrength.value=Number(high);
    if(!high)return;
    target.set(0,-32,pistol?-119:-261).applyMatrix4(rig.matrixWorld);
    camera.position.copy(target).addScaledVector(u.sunV.value,1040);
    camera.lookAt(target);camera.zoom=pistol?2.1:1;
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    u.keyVP.value.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);

 };
}
// The emissive blade traces a fixed interval of the original swing.
import {Color} from "../cast/joints.js";
const spectrum=[0,0xbd71ff,0x47ccff,0xff5b38,0xafff37,0xffce47];
const radiance=w=>spectrum[w.tier]||w.pattern.light;

const edgeY=t=>-29+40*t*t+26*t**15;
const bladeZ=t=>-99-760*t;

function brightHand(rig,effects,planes,u,lighting){
  const [core,flash,haze,trail]=planes;
  const ease=(a,b,t)=>smoothstep(t,a,b);
  const tint={value:new Color()},power={value:0},emitter={value:V()};
  const sample=transform({p:[0,0,0],r:[0,0,0,"XYZ"],q:[0,0,0,1],s:[1,1,1],visible:true}),v=V();
  const vertices={setXYZ(i,x,y,z){const j=56+4*i;lighting[j]=x;lighting[j+1]=y;lighting[j+2]=z}};
  function pose(obj,g,draw,age){
    const {charge,cut}=g.energy,walk=g.walk,bob=g.bob;
    let x=193+9*walk*Math.cos(.5*bob),y=-157+7*walk*Math.sin(bob)+(g.steady?0:2.6*Math.sin(2*g.time));
    let z=-376,pitch=.72,yaw=.091,roll=-1.03;
    if(cut){
      const {heavy,side,duration,combo}=cut,t=clamp(age/duration);
      // Meet the reticle at contact, then finish the stroke during travel.
      // Descending forehand, rising return and a flat high finisher.
      const sweep=ease(.024,.156,age),arc=Math.sin(Math.PI*sweep);
      const f=(1-ease(heavy?.62:.54,1,t))*(heavy?1:ease(0,.038,age));
      const rise=combo===2,flat=combo===3;
      x=mix(x,side*(176-315*sweep),f);
      y=mix(y,flat?-65+14*arc:rise?-174+149*sweep:-57-95*sweep+34*arc,f);
      z-=f*(heavy?167:flat?126:91)*arc;
      pitch=mix(pitch,flat?.11-.04*sweep:rise?-.34+.89*sweep:.48-.77*sweep,f);
      yaw=mix(yaw,side*mix(heavy?-.73:-.91,heavy?1.3:1.11,sweep),f);
      roll=mix(roll,flat?-1.58:rise?-2.24+.35*sweep:-1.01-.34*sweep,f);
    }else{
      const f=ease(0,1,charge);
      x-=17*f;y+=100*f;pitch-=.24*f;yaw-=.821*f;roll+=.02*f;
    }
    obj.position.set(x,y-358*draw,z);
    obj.rotation.set(pitch-.91*draw,yaw,roll,'YXZ');
    obj.updateMatrix();
  }
  function shine(g,age){
    const blade=g.blade,{cut,charge}=g.energy;
    tint.value.set(radiance(g.weapon));
    const elapsed=cut?g.time-cut.at:0;
    effects.visible=true;haze.visible=blade;trail.visible=blade&&elapsed>.037&&elapsed<.27;
    core.visible=!blade;flash.visible=!blade&&age<.118;
    power.value=1+.09*Math.sin(g.time*6.7);
    if(!blade){
      core.position.set(0,15,53).applyMatrix4(rig.matrixWorld);
      flash.position.copy(u.flare.value);
      const heat=1-ease(.02,.12,age);
      emitter.value.copy(core.position).lerp(flash.position,heat);
      power.value+=heat*3+(g.reload?.48*Math.sin(21*g.time):0);
      return;
    }
    power.value+=charge*1.65+(cut?cut.heavy?1.6:.54:0);
    if(cut?.contact)power.value+=.65*(1-ease(0,.085,g.time-cut.contact));
    emitter.value.copy(u.flare.value);
    haze.position.copy(rig.position);haze.quaternion.copy(rig.quaternion);
    if(!trail.visible)return;
    // Resample a fixed shutter interval, independent of display frequency.
    const attr=vertices;
    for(let i=0;i<=16;i++){
      pose(sample,g,0,clamp(elapsed-i*cut.duration*.017,.037,.156));
      v.set(0,-26,-126).applyMatrix4(sample.matrix);attr.setXYZ(2*i,v.x,v.y,v.z);
      v.set(0,edgeY(1),bladeZ(1)).applyMatrix4(sample.matrix);attr.setXYZ(2*i+1,v.x,v.y,v.z);
    }
    attr.needsUpdate=true;
  }

  return {effects,pose:(g,draw)=>pose(rig,g,draw,g.time-(g.energy.cut?.at??0)),shine(g,age){
    shine(g,age);
    tint.value.toArray(lighting,48);lighting[51]=power.value;emitter.value.toArray(lighting,52);
  }};
}

export function cameraLayer(){
 const {models,scene,rig,bloom,glass,shells,knife,effects,planes}=layout();
 const maps={},cam=lens(12,2900),u=channels(),shadow=cameraShadow(u);
 const worldCam=lens(.035,550);
 const uniforms={attention:{value:V()},glow:{value:V()},flight:{value:V()},velocity:{value:V()}};
 const focus=(renderer,scene,cam,high,aim,inspect,blink,flare,flight,velocity)=>{
    const state=uniforms.attention.value.set(aim,inspect,blink);
    const spot=uniforms.glow.value.copy(flare).project(cam).multiplyScalar(.5).addScalar(.5);
    spot.z=blink;
    uniforms.flight.value.copy(flight);uniforms.velocity.value.copy(velocity);
    scene.userData.focus={attention:state,glow:spot,flight,velocity};
 };
 const worldQ=new Quaternion(),worldR=new Euler(),one=V(1,1,1),at=V();
 const poseData=new Float32Array(128*16),lighting=new Float32Array(192),batches=new Uint32Array(weaponPacketLimit*4);
 const record={forms:poseData,lighting,batches,count:0,parts:0,opaque:0};
 const renderer=null,energy=brightHand(rig,effects,planes,u,lighting);
  for(const shell of shells)shell.userData={start:V(),born:-1};
  const muzzle=V(),flight=V(),velocity=V();
  let exposedAt=-1,exposureKey=-1,shutter=0,lastExposure=0;
  let player,last=-1,yaw,pitch,turn=0,nod=0,pace=0,run=0,fall=0,landing=-1;
 return (g,eye,width,height)=>{
  record.count=record.parts=record.opaque=0;
  record.tossing=false;
  const handoff=g?.foregroundHandoff??0;
  if(!g||!foregroundVisible(g,handoff))return record;
  const high=!compactLayer(),east=false;
  const dusk=g.darkness||0;
  lighting[55]=dusk;
  worldR.set(eye.rotation.x,eye.rotation.y,eye.rotation.z,"YXZ");
  at.set(eye.at.x,eye.at.y,eye.at.z);
  viewInverse(worldCam.matrixWorldInverse,at,worldQ.setFromEuler(worldR),one);
  worldCam.fov=eye.camera*180/Math.PI;worldCam.aspect=width/height;worldCam.updateProjectionMatrix();
    const {frame,time,ads,walk,shotAt,serial}=g,handgun=frame===1;
    const pattern=g.weapon.pattern,key=pattern?.name??frame;
    const age=time-shotAt,active=models.get(key)??models.get(frame),a=ease(0,1,ads);
    if(!handgun&&!g.blade&&glass.parent!==active.group)active.group.add(glass);
    const {kick:weight,stop}=voiceFor(g.weapon,frame);
    const settle=g.steady?0:weight*pulse(age,stop*.59,stop,stop+.008,stop*1.98);
    const kick=(handgun?1.25:1)*g.recoil*weight,side=Math.sin(serial*9.72);
    // The wrists trail a turn and catch up when it stops. Reset on camera
    // cuts, and keep the centre of the glass pinned once the zoom settles.
    const dt=time-last;
    if(player!==g.p||dt<0||g.steady){
      player=g.p;turn=nod=pace=run=fall=0;landing=-1;
      for(const shell of shells)shell.userData.born=-1;
    }else if(dt>0){
      const follow=1-Math.exp(-dt*(handgun?16:12)),delta=g.yaw-yaw;
      // A slow draw has no useful turn velocity. Sprint and brass still
      // have valid state and can be evaluated at the current display time.
      turn=dt>.15?0:mix(turn,clamp(Math.atan2(Math.sin(delta),Math.cos(delta))/dt,-4,4),follow);
      nod=dt>.15?0:mix(nod,clamp((g.pitch-pitch)/dt,-3,3),follow);
      pace=mix(pace,g.jump?0:walk,follow);
      run=mix(run,g.ride||g.jump||g.reload?0:ease(5.5,9.4,g.speed),1-Math.exp(-dt*9));
      if(dt<=.15&&fall< -2&&!g.jump)landing=time;
    }
    last=time;yaw=g.yaw;pitch=g.pitch;fall=g.vy??0;
    const free=1-a,step=g.stride*Math.PI,motion=free*pace;
    const sway=motion*Math.sin(step-.28),bob=motion*Math.cos(2*step-.31);
    const rest=g.steady?0:free*(1-.7*pace)*Math.sin(time*2)*2.4;
    const dip=g.steady?0:free*(pulse(time-landing,0,.059,.062,.21)+.14*clamp(-fall,-4,4));
    const click=(time-(g.clickAt??-1)),tick=!g.steady&&click>=0&&click<.1?Math.sin(click*67)*Math.exp(-click*30):0;
    const load=g.reload?1-g.reload/g.weapon.duration:0;
    // The local rider can remain visible beyond the normal draw timer.
    // Ease the hands back in without extending the gameplay clock.
    const draw=Math.max(handoff,g.steady&&!g.cycle?0:g.cycle?ease(0,.23,cycleTime-g.cycle):ease(0,.19,g.draw));
    u.temperedV.value=g.weapon.tier;
    // The foreground shares the active district's directional light.
    u.sunV.value.fromArray(sunlight).transformDirection(worldCam.matrixWorldInverse);
    u.horizonV.value.set(0,1,0).transformDirection(worldCam.matrixWorldInverse);
    u.eastV.value.set(1,0,0).transformDirection(worldCam.matrixWorldInverse);
    u.probeV.value=east?maps.eastPanorama:maps.westPanorama;
    cam.aspect=worldCam.aspect;cam.fov=mix(56,handgun?49:43,a);
    models.forEach(m=>m.group.visible=m===active);
    // In portrait, keep the support hand in the safe working area until
    // the original iron or reflex sight takes over the centre of the view.
    const widthScale=clamp(worldCam.aspect*1.06,.57,1);
    const x=(handgun?137:183)*widthScale,y=handgun?-145:-208,z=handgun?-351:-341;
    // The orange front post now rests just below, rather than across, the aim point.
    rig.position.set(mix(x,0,a)+sway*(9+4*run)+free*(turn*2.8-20*run)+side*kick*5,
      mix(y,-active.eye-(handgun?8.5:0),a)+rest-bob*(7+4*run)-free*(nod*3.2+13*run)-dip*17-draw*180+kick*8,
      z+kick*(handgun?38:34)-5.5*settle+a*(handgun?61:105)+bob*4+tick*3);
    rig.rotation.set(mix(handgun?.159:.091,0,a)+kick*(.127-.076*a)-draw*.47-.015*settle
      -.006*bob-.023*dip-free*(.007*nod+.046*run)+tick*.011,
      mix((handgun?.29:.235)*widthScale,0,a)+kick*side*.019+free*(.085*run-.006*turn)+.009*sway,
      free*(-.043-.185*run+.014*turn)-.015*settle*side+.022*sway+kick*side*.034-.092*a*free,'YXZ');
    if(pattern?.energy==='comet'){
      rig.position.y+=15*(1-a);rig.position.z-=19*(1-a);rig.rotation.x-=.05*(1-a);
    }
    if(g.blade)energy.pose(g,draw);
    else{
      // A slow display can miss the whole opening. Sample the original
      // peak on receipt when the next draw would already be past it.
      const slideAge=g.fresh&&age>=0&&age<stop*.28&&dt>=stop*.68?stop*.28:age;
      const hold=handgun&&!pattern?.energy&&!g.ammo?ease(.005,.023,age)*(1-ease(.65,.76,load)):0;
      active.slide.position.z=(handgun?43:29)*Math.max(hold,pulse(slideAge,0,stop*.28,stop*.4,stop));
      if(handgun)active.hand.position.set(-7,-91,-91);
      else active.hand.position.set(-4,-29,-422);
      active.hand.rotation.set(-.04*kick+.022*settle,0,side*kick*.012);
      active.hand.position.z+=settle*3-kick*6;
      animateReload(g,rig,cam,active);
      if(load&&pattern){
        const flourish=pulse(load,.13,.35,.4,.69),accent=pattern.fins??-1;
        rig.rotation.z+=flourish*(accent-4)*.051;
        rig.rotation.y+=flourish*Math.cos(accent*1.7)*.094;
        rig.position.x+=flourish*(4-accent)*7;
      }
    }
    if(g.knifeOnly)active.group.visible=false;
    knife.visible=false;
    if(g.melee){
      const t=.48-g.melee,show=pulse(t,0,.075,.32,.48);
      const cut=ease(.065,.24,t),returning=ease(.255,.46,t);
      // Cross the reticle at the existing 140 ms contact, follow through
      // low on the left and retract below the frame before raising the slot.
      rig.position.y-=320*show;rig.rotation.x-=.54*show;
      active.group.visible=!g.knifeOnly&&show<1;
      knife.visible=true;
      knife.position.set(267-349*cut+294*returning,-72-46*cut-280*(1-show)-90*returning,
        -332-89*show-76*Math.sin(Math.PI*cut)+96*returning);
      knife.rotation.set(.64-.57*cut-.27*returning,.33+1.07*cut-.53*returning,
        -.48+.81*cut+.44*returning,'YXZ');
    }else if(g.items?.burst?.pending){
      const toss=throwBlend(time-g.items.burst.start);
      record.tossing=toss>0;
      rig.position.y-=86*toss;rig.rotation.z-=.24*toss;
    }
    cam.updateProjectionMatrix();
    rig.place();
    u.flare.value.copy(active.tip).applyMatrix4(rig.matrixWorld);
    // Match projected XY across the two lenses. The world tracer takes a
    // snapshot of this offset on the next shot, before the recoil pose.
    const lens=cam.projectionMatrix.elements[5]/worldCam.projectionMatrix.elements[5];
    g.muzzle=muzzle.copy(u.flare.value).multiplyScalar(.001);
    muzzle.x*=lens;muzzle.y*=lens;
    u.age.value=age;u.variant.value=(serial*1.73)%6.28;
    // The original 16 ms flame and 17 ms light pulse can fall entirely
    // between two renders. Sample the previous open shutter interval on
    // slow displays, keeping the original clocks at 60 Hz and higher.
    if(shotAt!==exposedAt||key!==exposureKey){
      exposedAt=shotAt;exposureKey=key;shutter=0;lastExposure=0;
    }
    if(age<.075&&dt>0&&dt<.15)shutter=Math.max(shutter,clamp(dt-1/60,0,.043));
    const exposure=age<0?1:Math.max(lastExposure,age-shutter);
    lastExposure=age<0?0:exposure;
    // Spare W in a trail row. Its XYZ still belong to the blade.
    lighting[67]=exposure;
    u.burst.value=1-ease(.017,.074,exposure);u.duskV.value=dusk;
    bloom.visible=!g.knifeOnly&&!pattern?.energy&&age>=0&&age<.245;
    bloom.position.copy(u.flare.value);bloom.position.y+=age*315;
    bloom.position.x-=age*105;
    bloom.scale.setScalar((handgun?415:708)*(.54+.46*weight)*(1+age*1.44)*(1-.22*a));
    if(g.fresh){
      const shell=shells[serial%shells.length];
      shell.userData.start.set(handgun?38:51,handgun?32:24,handgun?-125:-119).applyMatrix4(rig.matrixWorld);
      shell.userData.born=shotAt;shell.userData.side=side;shell.userData.pistol=handgun;
      g.fresh=false;
    }
    flight.set(0,0,0);
    for(const shell of shells){
      const data=shell.userData,t=time-data.born;
      shell.visible=!g.steady&&t>=0&&t<.53&&serial>0;
      if(!shell.visible)continue;
      shell.position.copy(data.start);
      shell.position.x+=t*(1010+data.side*160);shell.position.y+=t*(2500+data.side*330-5050*t);
      shell.position.z+=t*237;shell.rotation.set(1+t*(16+data.side*7),t*21,.46+t*23+data.side*.5);
      shell.scale.set(1,data.pistol?.68:1,1);
      if(shell===shells[serial%shells.length]){
        // Project a short exposure along the actual parabolic flight path.
        flight.copy(shell.position).project(cam).multiplyScalar(.5).addScalar(.5);
        flight.z=-shell.position.z;
        velocity.set(1010+data.side*160,2500+data.side*330-10100*t,237)
          .multiplyScalar(.0075).add(shell.position).project(cam).multiplyScalar(.5).addScalar(.5);
        velocity.x-=flight.x;velocity.y-=flight.y;
        velocity.z=.5*cam.projectionMatrix.elements[5];
      }
    }
    energy.effects.visible=false;
    shadow(renderer,scene,rig,high,handgun,glass,bloom);
    if(pattern?.energy)energy.shine(g,age);
    if(g.quietFlash){
      bloom.visible=false;u.burst.value=0;
      planes[1].visible=planes[3].visible=false;
      if(pattern?.energy)lighting[51]=Math.min(1,lighting[51]);
    }
    focus(renderer,scene,cam,high,a,.26*pulse(load,.08,.31,.61,.91),u.burst.value,u.flare.value,flight,velocity);

  scene.updateMatrixWorld();
  const compact=compactLayer();
  // Spare W in the first trail sample. Only XYZ varies during a slash.
  lighting[59]=compact?474774:758664;
  // Only XYZ varies in the second trail record. Its spare W travels
  // with this pose so the instance count and shader switch together.
  lighting[63]=compact?1:4;
  for(let pass=0;pass<2;pass++){
   scene.visit(node=>{
    const [offset,size]=compact?node.phone:node.groups;
    const transparent=node.groups[2],kind=node.groups[3];
    if(transparent!==pass)return;
    const form=record.parts++;
    node.matrixWorld.toArray(poseData,form*16);
    for(let j=0;j<size;j+=96){
     const i=record.count++*4;
     batches[i]=offset+j;batches[i+1]=Math.min(96,size-j);batches[i+2]=form;batches[i+3]=kind;
    }
   });
   if(!pass)record.opaque=record.count;
  }
  const lights=lighting,ink=u,faces=record.opaque,glassCount=record.count-faces,cameraView=cam;
    ink.sunV.value.toArray(lights,0);lights[3]=ink.temperedV.value;
    ink.horizonV.value.toArray(lights,4);lights[7]=ink.burst.value;
    ink.eastV.value.toArray(lights,8);lights[11]=ink.age.value;
    ink.flare.value.toArray(lights,12);lights[15]=ink.variant.value;
    ink.keyVP.value.toArray(lights,16);
    lights[32]=cameraView.fov*Math.PI/180;lights[33]=cameraView.aspect;lights[34]=faces;lights[35]=glassCount;
    scene.userData.focus.attention.toArray(lights,36);
    scene.userData.focus.glow.toArray(lights,40);
    // The shared lighting vectors carry each projected shell exposure.
    // The empty shell list already resets flight to zero at every pose.
    lights[39]=flight.x;lights[43]=flight.y;lights[44]=flight.z;
    velocity.toArray(lights,45);
  return record;
 };
}
