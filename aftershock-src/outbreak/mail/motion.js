import {Vector3,Quaternion,Matrix4,Euler,smoothstep} from "../cast/joints.js";
import {prepareMail,print} from "./art.js";
import {replySeconds} from "./stories.js";
import {placement} from "../visual/placement.js";

export const mailPacket=new Float32Array(48);
const center=new Vector3(),motion=new Matrix4(),turn=new Quaternion(),axis=new Euler(),size=new Vector3();
const flightSeconds=58.2/(11.2*.9+.30),vaneHeight=2.47,catchSeconds=.36;
// The cabinet and its spring clip are one mesh on Aftershock's flat decks.
function mount(item){
  const [x,z]=item.box;
  const yaw=Math.atan2(item.p[0]-x,item.p[1]-z);
  center.set(x,(item.y??0)+2.055,z);
  motion.compose(center,turn.setFromEuler(axis.set(0,yaw,0)),size.setScalar(1)).toArray(mailPacket,0);
}

// The existing reply quad doubles as the Breezeway spindle and the brief
// pickup. Its pose changes on the game clock. The print stays still.
function stamp(id,x,y,z,opacity,angle,scale){
  print(id);
  mailPacket[40]=x;mailPacket[41]=y;mailPacket[42]=z;
  mailPacket[43]=opacity;mailPacket[44]=angle;mailPacket[45]=scale;
}
function respond(reply,t,still,steady){
  const [x,z]=reply.box,y=reply.y??0;
  const remaining=Math.max(0,1-t/.6),end=Math.max(0,(t-3.2)/1.3);
  const lift=still?1:1-remaining*remaining*remaining,wave=still?0:Math.sin(t*2.7);
  let blink=1;
  if(!steady&&reply.id==='window'){
    const flash=t<2.94?Math.sin(Math.PI*t/.98):0;
    blink=.28+.72*flash*flash;
  }
  stamp(reply.id,x+.12*wave,y+1.84+.46*lift+(still?0:.37*end+.05*Math.sin(t*4)),z,
    Math.min(1,t*8)*(1-end)*blink,wave*.13-.09,(.18+.67*lift)*(still?1:1-.42*end));
}
function acknowledge(pickup,t,still){
  const u=t/catchSeconds,remaining=1-u,lift=still?0:1-remaining*remaining*remaining;
  const y=pickup.y+(pickup.vane?vaneHeight:2.055);
  stamp('take',pickup.box[0],y+.32*lift,pickup.box[1],1-smoothstep(u,.38,1),
    -.15+.27*lift,still?.62:.42+.32*lift);
}
function fly(gate,item,t,still){
  const u=t/flightSeconds,bank=still?0:Math.sin(5*Math.PI*u),rise=Math.max(0,(u-.86)/.14)**2;
  // The source gate was 2.33 m off the sign's axis. These gates are
  // centred on the box. Mirror the approach on starboard and bank into
  // the actual spindle, including a stop relocated after a blast.
  const side=item.p[0]<item.box[0]?1:-1;
  const x=gate.x+(item.box[0]-gate.x)*u+side*(.32*bank-2.33*(1-rise));
  const z=gate.z+(item.box[1]-gate.z)*u;
  const y=gate.y+2.12+(still?0:.17*Math.cos(6*Math.PI*u));
  center.set(x,y+((item.y??gate.y)+vaneHeight-y)*rise,z);
  if(still)axis.set(0,0,0);
  else axis.set(.13+.14*Math.sin(6*Math.PI*u)+.24*rise,side*(-.11*Math.cos(5*Math.PI*u)-.43*rise),side*.38*bank);
  size.setScalar(Math.min(1,t*6,(flightSeconds-t)*4));
  motion.compose(center,turn.setFromEuler(axis),size).toArray(mailPacket,16);
}

const entities=[null,null,null];
function display(i,show,j){
  const entity=entities[i];
  if(!show){
    if(entity){
      if(placement(entity))destroy(entity);
      entities[i]=null;
    }
    return;
  }
  const p=placement(entity),x=mailPacket[j],y=mailPacket[j+1],z=mailPacket[j+2];
  const lightPart=j===40?1:0;
  if(!p){
    entities[i]=i<2?spawn({at:[1,x,y,z],size:i?[2,2,2]:[5,5,5],mailCarrier:{part:i}})
      :spawn({at:[1,x,y,z],size:[2,2,2],mailLight:{part:lightPart}});
    return;
  }
  if(i===2&&entity.mailLight.part!==lightPart)entity.mailLight.part=lightPart;
  if(p.x!==x)p.x=x;
  if(p.y!==y)p.y=y;
  if(p.z!==z)p.z=z;
}

// The simulation runs at 20 Hz. Ease the picture through at most one
// step, without advancing the pickup, cue or reward clock.
let tick=-1,began=0;
function betweenTicks(t){
  const now=typeof time==='undefined'?t:time.now;
  if(tick!==t||now<began){tick=t;began=now;return 0;}
  return Math.min(.049,now-began);
}

// A nonnegative value is the falloff of the last static pose.
let previous=null,resting=-1;
export function drawMail(g){
  if(typeof spawn!=='function')return;
  if(!g?.running&&!entities[0]&&!entities[1]&&!entities[2])return;
  const route=g?.running&&!g.world.house?.entered.has(g.p)&&g.paperRoute;
  const item=route?.objective,tFlight=g?.flight?route?.flight:-1;
  const dx=item?item.box[0]-g.p[0]:0,dz=item?item.box[1]-g.p[1]:0;
  const dy=item&&g.level!=null?g.level-(item.y??0):0;
  const d2=dx*dx+dy*dy+dz*dz,present=item&&!item.blocked&&d2<=105*105;
  const flight=tFlight>=0&&tFlight<flightSeconds&&item&&!item.blocked;
  const reply=!item&&route?.reply,event=reply||item&&route.pickup;
  const age=event?g.time-event.at:Infinity;
  const showing=age>=0&&age<(reply?replySeconds:catchSeconds);
  if(!present&&!flight&&!showing){
    if(entities[0]||entities[1]||entities[2]){
      for(let i=0;i<3;i++)display(i,false);
      previous=null;resting=-1;tick=-1;
    }
    return;
  }
  const close=present&&d2<19*19;
  const vane=close&&!showing&&item.vane,seal=close&&!showing&&!vane;
  const moved=present&&previous!==item.box;
  const near=close?(d2<=49?1:1-smoothstep(Math.sqrt(d2),7,19)):0;
  const compact=present&&prepareMail(true,seal);
  const phone=seal&&compact?1:0;
  const still=(close||flight||showing)&&typeof me!=='undefined'&&me?.reduceMotion;
  const idle=(!close||still)&&!flight&&!showing;
  // Keep the brushes recoverable after context loss, even when the
  // distant or reduced-motion pose needs no animation or buffer write.
  if(idle&&!moved&&resting===near&&mailPacket[35]===phone&&
     placement(entities[0])&&(close?placement(entities[2]):!entities[2])){
    if(vane)print('vane');
    return;
  }
  const steady=still||typeof me!=='undefined'&&me?.reduceFlashing;
  const lead=idle?0:betweenTicks(g.time);
  if(present){
    if(moved){mount(item);previous=item.box;}
    if(close){
      const t=g.time+lead,swell=steady?0:.5+.5*Math.sin(3.25*t),pulse=steady?.5:swell*swell*swell*swell;
      mailPacket[32]=still?0:near*(.5+.32*Math.sin(3.71*t)+.17*Math.sin(6.83*t));
      mailPacket[33]=.027+near*(.115+.13*pulse);
      mailPacket[34]=seal?near*(.25+.75*pulse):0;
      if(vane){
        const angle=(item.spinPhase??0)+(still?0:t*2+.3*Math.sin(t*3));
        stamp('vane',mailPacket[12],(item.y??0)+vaneHeight,mailPacket[14],
          near*(.84+.16*pulse),angle,.96);
      }
    }else{
      mailPacket[32]=mailPacket[34]=0;mailPacket[33]=.027;
    }
    mailPacket[35]=phone;
  }
  if(flight)fly(g.flight,item,Math.min(flightSeconds,tFlight+lead),still);
  if(showing){
    if(reply)respond(reply,Math.min(replySeconds,age+lead),still,steady);
    else acknowledge(event,Math.min(catchSeconds,age+lead),still);
  }

  display(0,present,12);display(1,flight,28);display(2,seal||vane||showing,seal?12:40);
  if(typeof gpu!=='undefined')gpu.writeBuffer(mailPacket);
  resting=idle?near:-1;
}
