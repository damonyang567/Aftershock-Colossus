// Last Ride Out retail/machineCover.js and displayContact.js. The writer
// always tests the full profile, regardless of a player's graphics setting.
// Build position-only trees lazily, and only for rays approaching the shop.
import {indexedSurface,displayedShape,hitSurface} from './serviceHit.js';
import {cabinetParts} from './press/cabinet.js';
import {pressStream} from './press/press.js';
import {controls,pressBearing} from './press/motion.js';
import {displayOf,loadAtlas} from './press/mounted.js';
import {stats,upgradePrice} from '../combat/arsenal.js';

let cabinet,weapon,shape;
function parts(){
 if(cabinet)return cabinet;
 const words=pressStream(),points=new Float32Array(words.buffer,words.byteOffset,105129).slice();
 return cabinet=[0,2,3,4].map(piece=>{
  const [first,count]=cabinetParts[piece],ids=new Uint16Array(count);
  for(let i=0;i<count;i++){
   const pair=words[first+(i>>1)],index=pair>>>(16*(i&1))&65535;
   ids[i]=words[158051+index]&65535;
  }
  return indexedSurface(points,ids);
 });
}
function mounted(item){
 if(shape===item.shape)return weapon;
 shape=item.shape;
 if(item.prize===1)return weapon=displayedShape(shape);
 const data=loadAtlas();
 if(item.prize===2)return weapon=indexedSurface(new Float32Array(data.buffer,data.byteOffset+1475056),null,9);
 const words=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4);
 const points=new Float32Array(data.buffer,data.byteOffset,155427);
 const {start,count}=shape,ids=new Uint16Array(count);
 for(let j=0;j<count;j++){
  const i=start+j,run=214743+2*Math.floor(i/12),k=i%12;
  const delta=k?words[308363+11*(words[run+1]&65535)+k-1]:0;
  ids[j]=(words[run]+delta)&131071;
 }
 return weapon=indexedSurface(points,ids);
}

// Columns of one reusable local-to-world matrix. The body uses a .51
// scale, the gauge spins about Z, the flag hinges about X, and the tray
// weapon first turns a quarter revolution about Y, then rolls about X.
const matrix=new Float64Array(16),d=new Float64Array(28);
matrix[15]=1;
let sine=0,cosine=1,x=0,y=0,z=0;
function column(i,u,v,w,size){
 matrix[i]=(cosine*u+sine*w)*size;
 matrix[i+1]=v*size;
 matrix[i+2]=(cosine*w-sine*u)*size;
}
function pose(u,v,w,part=0,angle=0,size=.51){
 const a=Math.cos(angle),b=Math.sin(angle);
 if(part===1){
  column(0,a,b,0,size);column(4,-b,a,0,size);column(8,0,0,1,size);
 }else if(part===4){
  column(0,0,b,-a,size);column(4,0,a,b,size);column(8,1,0,0,size);
 }else{
  column(0,1,0,0,size);column(4,0,a,b,size);column(8,0,-b,a,size);
 }
 column(12,u,v,w,.51);
 matrix[12]+=x;matrix[13]+=y;matrix[14]+=z;
 return matrix;
}
const clip={world:{vesper:{normal:[0,1]}},weapon:{},upgrade:{price:0},garage:{},coop:{}};
const pattern={},price={price:1500},clock={raised:null};
export function vesperHit(w,p,site,ox,oy,oz,dx,dy,dz,range,nav){
 if(!p?.gear||!(range>0)||w.phase==='lost')return null;
 x=site.x;y=site.y+.05661;z=site.z;
 const ax=x-ox,ay=y+.6-oy,az=z-oz;
 const near=Math.max(0,Math.min(range,ax*dx+ay*dy+az*dz));
 const ux=ax-near*dx,uy=ay-near*dy,uz=az-near*dz;
 if(!(ux*ux+uy*uy+uz*uz<=2.25))return null;
 const yaw=pressBearing(site,nav,w);
 sine=Math.sin(yaw);cosine=Math.cos(yaw);
 const g=p.gear,id=g['g'+g.slot],tier=g['t'+g.slot]||0,gun=stats(id,tier);
 if(!gun)return null;
 clip.weapon.id=id;clip.weapon.tier=tier;pattern.name=gun.baseName;
 clip.weapon.pattern=id>2?pattern:null;clip.frame=gun.frame;
 clip.state=w.phase==='playing'?'wave':w.phase;
 clip.upgrade.price=upgradePrice(g);clip.world.vesper.normal[0]=sine;clip.world.vesper.normal[1]=cosine;
 clip.cycle=g.cycle;clip.time=w.time;clip.points=p.points;
 clip.coop.localDown=!p.hp;
 clip.garage.marker=nav?.garageSite&&w.powerOn&&!w.garageOpen&&!p.coilClaimed?price:null;
 clip.nearVesper=!!clip.garage.marker&&Math.hypot(p.x-x,p.y-site.y,p.z-z)<=2.6&&(!nav.clear||nav.clear(p,site));
 // The decorative flap eases in locally. Its authoritatively raised pose
 // must not depend on which survivor the writer is currently displaying.
 clock.raised=w.time-.26;
 const visible=controls(clip,d,0,w.time,clock);
 const meshes=parts();
 let hit=hitSurface(meshes[0],pose(0,0,0),ox,oy,oz,dx,dy,dz,range);
 let next=hitSurface(meshes[1],pose(.393,1.661,.407,1,d[3]),ox,oy,oz,dx,dy,dz,hit?.distance??range);
 if(next)hit=next;
 next=hitSurface(meshes[2],pose(0,0,d[7]),ox,oy,oz,dx,dy,dz,hit?.distance??range);
 if(next)hit=next;
 if(d[15]){
  next=hitSurface(meshes[3],pose(-.66,2.26,.27,3,d[11]),ox,oy,oz,dx,dy,dz,hit?.distance??range);
  if(next)hit=next;
 }
 if(visible&&d[18]>.00001){
  const item=displayOf(clip.weapon,clip.frame,false);
  if(item){
   const rx=d[19],amount=d[18];
   next=hitSurface(mounted(item),pose(d[10]*amount,d[16],d[17],4,rx,.51*amount*d[9]),
     ox,oy,oz,dx,dy,dz,hit?.distance??range);
   if(next)hit=next;
  }
 }
 return hit;
}
