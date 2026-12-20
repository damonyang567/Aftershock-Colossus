// Last Ride Out west/parcelCover.js and postFit.js. Reconstruct the
// shooter's own hinge, notice panels, split seal and reel item from the
// writer's bank, without drawing a canvas or using another seat's view.
import {indexedSurface,displayedShape,hitSurface} from './serviceHit.js';
import {parcelVertices} from './parcel/base.js';
import {offerFor} from './parcel/offerAtlas.js';
import {postSigns} from './parcel/notices.js';
import {Euler,Quaternion,Matrix4,Vector3} from './parcel/transform.js';
import {stats} from '../combat/arsenal.js';
import {cards,reelIndex} from '../combat/reel.js';

const base=new Matrix4(),part=new Matrix4(),trunk=new Matrix4(),axes=new Euler(),q=new Quaternion();
const pos=new Vector3(),scale=new Vector3(),size=.592;
const ease=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)};
function local(x,y,z,pitch,yaw,roll,k){
 q.setFromEuler(axes.set(pitch,yaw,roll,"YXZ"));
 return part.compose(pos.set(x,y,z),q,scale.setScalar(k));
}
const hinge=new Matrix4(),pair=new Matrix4(),showcase=new Matrix4();
const parts=[],clicks=[.32,.5,.7,.93,1.2,1.51,1.89,2.34];
function piece(i){
 if(parts[i])return parts[i];
 if(i<2)return parts[i]=indexedSurface(parcelVertices(i),null,11);
 const f=postSigns[i-2];return parts[i]=indexedSurface(f.p,f.ix);
}
const reels=new WeakMap();
function preview(g,index){
 let r=reels.get(g);
 if(!r||r.seed!==g.seed||r.prize!==g.prize){
  r={seed:g.seed,prize:g.prize,items:cards(g)};reels.set(g,r);
 }
 return r.items[index];
}
export function galeHit(w,p,site,ox,oy,oz,dx,dy,dz,range,nav){
 const g=p.gear,landing=w.landing;
 const yaw=landing?Math.atan2(landing.x-site.x,landing.z-site.z):-.34;
 const rolling=g.post===1,ready=g.post===2;
 const e=rolling?2.85-g.postTime:ready?10-g.postTime:g.post===3?.48-g.postTime:0;
 const open=rolling?ease(0,.44,e):ready?1:g.post===3?1-ease(0,.48,e):0;
 const x=site.x,y=site.y,z=site.z;
 base.copy(local(x,y,z,0,yaw,0,1));
 trunk.multiplyMatrices(base,local(0,0,0,0,0,0,size));
 hinge.copy(local(0,.703,-.417,-1.98*open-.086*Math.sin(open*Math.PI),0,0,1).premultiply(trunk));
 let result=hitSurface(piece(0),trunk,ox,oy,oz,dx,dy,dz,range);
 function test(mesh,matrix){
  const hit=hitSurface(mesh,matrix,ox,oy,oz,dx,dy,dz,result?.distance??range);
  if(hit)result=hit;
 }
 test(piece(1),hinge);
 const index=reelIndex(g);
 if(index<0)return result;
 const facing=Math.atan2(p.x-x,p.z-z)-yaw,t=w.time;
 const angle=-.36-1.21*(1-ease(.31,.57,e))*(ready?0:1);
 test(piece(3),local(0,.274,.417,0,0,0,.79/size).premultiply(hinge));
 test(piece(2),local(0,.724,.335,angle,0,0,.79/size).premultiply(trunk));
 const sealed=index===7,shown=ready?stats(g.prize):preview(g,index);
 if(!shown)return result;
 const flash=rolling?Math.exp(-13*Math.max(0,e-clicks[index])):0;
 let nearest=8;
 if(Math.hypot(p.x-x,p.z-z)<4.5)for(const a of w.enemies||[]){
  if(a.hp>0&&!a.entry)nearest=Math.min(nearest,Math.hypot(p.x-a.x,p.z-a.z,p.y-a.y));
 }
 // A mobile profile can simplify the picture, but never remove cover.
 // Use the full pose target before view-only easing or motion settings.
 const raised=Math.max(ease(8,4.5,nearest),ease(.08,.68,g.ads||0));
 const rare=sealed?g.misses>=3:shown.rare,life=rare?.94:.52;
 const bounce=ready?Math.exp(-5*e)*(shown.rare?1.6:1):0;
 const height=1.59+.48*raised+.04*Math.sin(t*2.8)-.105*flash+.13*bounce*(1-.7*raised);
 const displayItem=sealed?null:offerFor(shown.name,false);
 if(displayItem){
  const short=displayItem.short;
  const mag=(rolling?ease(.3,.54,e):1)*(1-.16*flash+.12*bounce)*(1-.28*raised);
  showcase.multiplyMatrices(base,local(0,height,0,.06*Math.sin(t*2),facing+.26*Math.sin(t*1.71),.039+.09*flash,mag));
  test(displayedShape(displayItem),local(short?.27:.34,short?.081:.021,0,0,Math.PI/2,0,short?.00185:.00123).premultiply(showcase));
 }
 if(!sealed&&!(ready&&e<life))return result;
 const bend=sealed?1-ease(2.34,2.34+.24,e):0;
 const rise=sealed?0:1-(1-e/life)**3;
 const spread=sealed?0:.18+.49*rise;
 const width=sealed?1-.38*bend:1-ease(.32,1,e/life);
 pair.multiplyMatrices(base,local(0,height+(sealed?-.11*bend:.26*rise),0,0,facing,0,1-.36*raised));
 for(let i=0;i<2;i++){
  const side=i*2-1;
  q.setFromEuler(axes.set(0,side*1.18*bend,side*(.34*bend+.51*rise),"XYZ"));
  part.compose(pos.set(side*spread,0,0),q,scale.set(side*width,width,width)).premultiply(pair);
  test(piece(i+4),part);
 }
 return result;
}
