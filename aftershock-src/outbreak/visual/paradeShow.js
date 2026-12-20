import {paradeView} from '../parade.js';
import {placement} from './placement.js';
import {poses,prepare} from '../../paradeFleet.js';
import {motes} from './paradeGlow.js';
import {bands,bannerPaint} from './paradeBanner.js';
const globes={max:144},stars={max:256},halos={max:150},signs={max:2};
const temp={};
const lin=Array.from({length:256},(_,i)=>i<=10?i/3294.6:((i/255+.055)/1.055)**2.4);
function place(x,y,z,yaw=0,w=1,h=w,d=w,pitch=0,bank=0){
 temp.x=x;temp.y=y;temp.z=z;temp.yaw=yaw;temp.w=w;temp.h=h;temp.pitch=pitch;temp.bank=bank;
 return temp;
}
function dye(a,j,color,strength){
 const c=typeof color==='number'?color:parseInt(color.slice(1),16);
 a[j]=lin[c>>16]*strength;a[j+1]=lin[c>>8&255]*strength;a[j+2]=lin[c&255]*strength;
}
function put(group,m,color,strength=1,weight=1,index=0){
 if(group.count>=group.max)return;
 const id=group.count++;
 if(group===signs){
  const j=id*8;bands[j]=m.x;bands[j+1]=m.y;bands[j+2]=m.z;bands[j+3]=m.w;
  bands[j+4]=m.h;bands[j+5]=index;return;
 }
 if(group===halos){
  const j=id*8;motes[j]=m.x;motes[j+1]=m.y;motes[j+2]=m.z;motes[j+3]=m.w;
  dye(motes,j+4,color,strength);motes[j+7]=weight;return;
 }
 const j=4+(id+(group===stars?144:0))*16;
 poses[j]=m.x;poses[j+1]=m.y;poses[j+2]=m.z;poses[j+3]=m.w;
 // Same XYZ Euler order as festival/poses.js. The writer supplies the
 // trigonometric pairs once, instead of repeating work per vertex.
 poses[j+4]=Math.cos(m.pitch);poses[j+5]=Math.sin(m.pitch);
 poses[j+6]=Math.cos(m.yaw);poses[j+7]=Math.sin(m.yaw);
 poses[j+8]=Math.cos(m.bank);poses[j+9]=Math.sin(m.bank);
 dye(poses,j+12,color,strength);
}

// Last Ride Out 2 festival/procession.js. Only the ground, two banner
// positions and optional text fallback differ from the donated scene.
const ivory='#fff6c0',honey='#ffda39',tau=2*Math.PI;
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
const link=Math.hypot(5.35,19.4);
function position(lane,m,out){
  const t=m<0?-m/link:m/lane.length,p=lane.p,q=m<0?lane.other:lane.end;
  out[0]=p[0]+(q[0]-p[0])*t;out[1]=p[1]+(q[1]-p[1])*t;
  return out;
}


function build(H,stands){
 const q=[0,0];
 function add(mesh,x,y,z,size,hue,tilt=0){
  put(mesh,place(x,y,z,x*2,size,size,size,tilt,tilt*.6),hue);
  if(mesh===globes)put(halos,place(x,y,z,0,2),hue,size*2,.47,1);
 }
  function arch(s,t){
    const [x,z]=s.end,y=H(x,z);
    const nx=(z-s.p[1])/s.length,nz=(s.p[0]-x)/s.length;
    for(let i=0;i<=24;i++){
      const a=Math.PI*i/24,k=Math.cos(a)*2.69;
      add(globes,x+k*nx,y+.39+4.75*Math.sin(a),z+k*nz,i===12?.67:.31,
        i%4?s.color:ivory,.14*Math.cos(t*2+i));
    }
    for(let i=0;i<36;i++){
      const a=t*.67+tau*i/36;
      add(stars,x+2.59*Math.cos(a),y+.23,z+2.59*Math.sin(a),i%3?.064:.11,s.color);
    }
  }
  function ribbon(r,t){
    const {lane:s,left}=r,leader=s.length*(1-left/s.seconds);
    const nx=(s.end[1]-s.p[1])/s.length,nz=(s.p[0]-s.end[0])/s.length;
    for(let i=0;i<=48;i++){
      const m=i*s.length/48;
      position(s,m,q);
      for(const side of [-1,1]){
        const x=q[0]+nx*side*1.52,z=q[1]+nz*side*1.52;
        add(stars,x,H(x,z)+.26,z,.052+.034*Math.cos(t*7-i),m<leader?ivory:s.color);
      }
    }
    for(let i=0;i<42;i++){
      const a=i*2.4+t*6,k=(i%2?1:-1)*(1.5+.15*Math.cos(a));
      position(s,leader-i*.089,q);
      const x=q[0]+k*nx,z=q[1]+k*nz;
      add(stars,x,H(x,z)+.71+.25*Math.sin(a),z,.165*(1-i/45),i%4?ivory:s.color);
    }
    arch(s,t);
  }
  function procession(pass,t){
    const {lane:s,m,index,age}=pass;
    const nx=(s.end[1]-s.p[1])/s.length,nz=(s.p[0]-s.end[0])/s.length;
    // The mint beads close around the leader as you walk in step.
    // Use the existing spark batch, then let the ring rise and disperse.
    const since=t-pass.burst;
    if(pass.joinable||since<.72){
      const lift=pass.joinable?0:Math.max(0,since/.72);
      const progress=pass.step||0,radius=3.72-.88*progress+1.12*lift;
      const [cx,cz]=pass.head;
      // A small heart travels beneath the first three lanterns. Aim
      // for its centre to stay with the light on a bend in the road.
      const floor=H(cx,cz)+.74+lift*.87+.06*Math.sin(5*t);
      for(let i=0;i<20;i++){
        const a=tau*i/20,r=.32*Math.sin(a)**3,u=.02*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a));
        add(stars,cx+nx*r,floor+u,cz+nz*r,.069*(1-lift),i<20*progress?ivory:'#53ffcb');
      }
      for(let i=0;i<36;i++){
        const a=tau*i/36+t*.53,x=cx+radius*Math.cos(a),z=cz+radius*Math.sin(a);
        const lit=i<36*progress;
        add(stars,x,H(x,z)+.19+lift*(1.18+.31*Math.cos(3*a))+.065*Math.sin(4*a+t*2),z,
          (lit?.16:.098)*(1-lift),lit?ivory:'#53ffcb');
      }
    }
    for(let i=0;i<48;i++){
      const a=2.4*i+t*3,d=m+(index?-1:1)*i*.22;
      position(s,d,q);
      const w=Math.cos(a)*(i<3?.69:1.3);
      const x=q[0]+nx*w,z=q[1]+nz*w;
      const y=H(x,z)+2.97+.43*Math.sin(a)+.17*Math.sin(t*3+i*.29);
      const scale=Math.min(1,age*5+.15,pass.left*3+.15);
      add(globes,x,y,z,(i<3?.71:.27)*scale,i<3&&pass.joinable?'#53ffcb':i%5?s.color:ivory,.22*Math.sin(a));
      add(stars,x,y-.9-.58*Math.sin(a+t),z,.078*scale,i%2?s.color:ivory);
    }
  }
  return (parade,t)=>{

    if(!parade)return;
    const {offer,race,pass,prize,wins,gold}=parade;

    stands.forEach(({p,color},i)=>{
      const [x,z]=p,y=H(x,z);
      if(offer?.[i]){
       const s=offer[i];
       if(bannerPaint(i,s))put(signs,place(s.p[0],H(...s.p)+3.07+.07*Math.sin(2*t),s.p[1],0,3.46,.95,1),0xffffff,1,1,i+1);
       else fallback(i,s,H(...s.p)+3.07);
      }
      if(offer){
        for(let j=0;j<24;j++){
          const a=t+tau*j/24;
          add(stars,x+Math.cos(a)*1.88,y+.27,z+Math.sin(a)*1.88,.077,color);
        }
        for(let j=-2;j<=2;j++)add(globes,x+j*.58,y+4.11+.1*j*j+.11*Math.cos(t*2+j),z,
          j===0?.78:.46,j%2?ivory:color,.11*Math.sin(t+j));
      }
      // One permanent festoon per winning street. It fills in with a
      // longer row of painted globes on each return, up to fifteen.
      if(wins[i]){
        const n=Math.min(15,5+wins[i]*2);
        for(let j=0;j<n;j++){
          const u=2*j/(n-1)-1;
          // Open from the centre, alternating right and left.
          const lit=2*Math.abs(j-(n-1)/2)-(u>0?1:0)<gold[i];
          add(globes,x+u*3.8,y+5.57+u*u*.84,z+u*.85,lit?.51:.32,lit?honey:j%3?color:ivory,.09*Math.cos(t+u*3));
        }
      }
    });
    if(race)ribbon(race,t);
    if(prize&&t-prize.wonAt<3.6){
      const s=prize.lane,age=t-prize.wonAt;
      for(let j=0;j<56;j++){
        const a=j*2.4,r=2.54+age*(.5+j%7*.24);
        position(s,s.length+2.4+.9*age,q);
        const x=q[0]+r*Math.cos(a),z=q[1]+r*Math.sin(a);
        const y=H(x,z)+2.5+age*(1.18+j%8*.55);
        add(globes,x,y,z,.37*Math.min(1,3.6-age),j%3?s.color:ivory,Math.sin(t*4+j)*.32);
      }
    }
    if(pass)procession(pass,t);

 };
}
let room,draw,fleet,halo,labels,frame=-1,mask=0;
const text=[null,null];
function remove(thing){if(placement(thing))destroy(thing);return null;}
function fallback(i,s,y){
 mask|=1<<i;
 const label=s.name.toUpperCase()+'   '+s.cost+'  ·  '+s.seconds+'s  ·  '+s.passes+'× LURE / WAVE'+(s.next?'  ·  STREAK '+s.next:'');
 if(!placement(text[i]))text[i]=spawn({at:[1,s.p[0],y,s.p[1]],text:label,
  style:'pointer-events:none;font:900 14px/21px Arial,sans-serif;text-align:center;color:#fff6d4;background:#20172a;padding:5px 10px;border-block:3px solid '+s.color});
 else if(text[i].text!==label)text[i].text=label;
}
export function clearParade(){
 fleet=remove(fleet);halo=remove(halo);labels=remove(labels);
 text[0]=remove(text[0]);text[1]=remove(text[1]);
 room=draw=null;frame=-1;
}
export function showParade(w,nav,p){
 const r=paradeView(w,p,nav),api=r?.g.parade;
 if(!api||!api.offer&&!api.race&&!api.wins[0]&&!api.wins[1]||
    !w.landing||Math.hypot(w.landing.x-p.x,w.landing.z-p.z)>130||
    typeof gpu==='undefined'||typeof spawn==='undefined'){
  if(room)clearParade();
  return;
 }
 if(room!==r||w.frame<frame){
  clearParade();room=r;
  // The whole route stays on one deck. Only the endpoint tests and
  // ground-hugging ribbon need height queries. Share the small cache
  // across adjacent lights and invalidate on every structural change.
  const sample=new Map();let revision=-1;
  draw=build((x,z)=>{
   if(revision!==nav.grid?.revision||sample.size>600){
    sample.clear();revision=nav.grid?.revision;
   }
   const k=512*Math.round(x*2)+Math.round(z*2);
   if(sample.has(k))return sample.get(k);
   const h=nav.floor(x,r.level,z),y=h!=null&&Math.abs(h-r.level)<.5?h:r.level;
   sample.set(k,y);return y;
  },r.stands);
 }
 if(frame===w.frame&&placement(fleet))return;
 frame=w.frame;globes.count=stars.count=halos.count=signs.count=mask=0;
 draw(api,w.time);
 const n=globes.count*1440,total=n+stars.count*24;
 if(total){
  const count=Math.ceil(total/96);
  if(!placement(fleet))fleet=spawn({at:[1,0,0,0],paradeFleet:{count}});
  else if(fleet.paradeFleet.count!==count)fleet.paradeFleet.count=count;
  prepare();poses[0]=n;poses[1]=total;gpu.writeBuffer(poses,0,4+16*globes.count);
  if(stars.count)gpu.writeBuffer(poses,4+144*16,stars.count*16);
 }else fleet=remove(fleet);
 if(halos.count){
  if(!placement(halo))halo=spawn({at:[1,0,0,0],'outbreak/visual/paradeGlow':true});
  motes.fill(0,8*halos.count);gpu.writeBuffer(motes);
 }else halo=remove(halo);
 if(signs.count){
  if(!placement(labels))labels=spawn({at:[1,0,0,0],'outbreak/visual/paradeBanner':true});
  bands.fill(0,signs.count*8);gpu.writeBuffer(bands);
 }else labels=remove(labels);
 for(let i=0;i<2;i++)if(!(mask&1<<i))text[i]=remove(text[i]);
}
