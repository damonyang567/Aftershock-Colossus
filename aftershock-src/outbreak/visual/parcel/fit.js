// Last Ride Out postFit.js. Aftershock supplies the real landing plane,
// survivor, active enemies and clock. The local hinge and display use
// the same 160-float pose as the original parcel.
import {Euler,Quaternion,Matrix4,Vector3} from './transform.js';
import {offerFor} from './offerAtlas.js';
export const parcelPose=new Float32Array(160);
const base=new Matrix4(),part=new Matrix4(),trunk=new Matrix4(),axes=new Euler(),q=new Quaternion();
const pos=new Vector3(),scale=new Vector3(),size=.592;
const ease=(a,b,x)=>{const f=Math.min(1,Math.max(0,(x-a)/(b-a)));return f*f*(3-2*f)};
const linear=v=>v<.04045?v*.0773993808:Math.pow(v*.9478672986+.0521327014,2.4);
function local(x,y,z,pitch,yaw,roll,k){
 q.setFromEuler(axes.set(pitch,yaw,roll,"YXZ"));
 return part.compose(pos.set(x,y,z),q,scale.setScalar(k));
}
export function fitParcel(d,g,site,age,reduced){
 const post=g.post,{phase,shown,elapsed:e,flash,sealed}=post,t=g.time;
 const rolling=phase==="rolling",ready=phase==="offer";
 const open=rolling?ease(0,.44,e):ready?1:phase==="closing"?1-ease(0,.48,e):0;
 const urgent=ready&&10-e<=3,rare=ready?shown.rare:rolling&&post.guaranteed;
 const reserved=phase==="idle"&&post.draws>0&&post.guaranteed;
 const beat=rolling?flash:ready?Math.exp(-6*(urgent?e%1:e)):.14+.13*Math.cos(3*t);
 const shimmer=age<2.35&&age>=0?ease(0,.22,age)*(1-ease(1.25,2.35,age)):0;
 const power=shimmer?shimmer*(reduced?.24:.51):open;
 const tint=urgent?0xff542c:rare||reserved?0xffbc36:sealed?0x54ffad:shown?.light??0x54ffad;
 const [x,y,z]=site.at;
 base.copy(local(x,y,z,0,site.yaw,0,1));
 trunk.multiplyMatrices(base,local(0,0,0,site.pitch,0,site.roll,size));
 d.set(trunk.elements,0);
 local(0,.703,-.417,-1.98*open-.086*Math.sin(open*Math.PI),0,0,1).premultiply(trunk);
 d.set(part.elements,16);hinge.copy(part);
 d.set(local(0,0,0,0,0,0,size).premultiply(base).elements,32);
 const facing=Math.atan2(g.p[0]-x,g.p[1]-z)-site.yaw;
 d.set(local(-.17*Math.sin(facing),1.6,-.17*Math.cos(facing),0,facing,0,1).premultiply(base).elements,48);
 d[64]=linear(((tint>>>16)&255)/255);d[65]=linear(((tint>>>8)&255)/255);d[66]=linear((tint&255)/255);
 d[67]=beat;d[68]=power;d[69]=g.dark;d[70]=t;d[71]=1;
 fold(d,g,site,facing,reduced);
 return open>0||shimmer>0&&!reduced;
}
export const dispatchSheet=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1);
const phoneTicket=typeof pointer!=='undefined'&&!!pointer.touch,rollTime=2.85,offerTime=10;
let pen,last,wasReady,seconds,priorityStamp;
function printNotice(post,ready){
 const {shown,elapsed:e,sealed}=post;
 if(!shown){last=null;return}
 if(!dispatchSheet)return false;
 if(dispatchSheet.width===1){dispatchSheet.width=704;dispatchSheet.height=176}
 if(!pen||pen.isContextLost?.()===true){
  last=null;
  try{pen=dispatchSheet.getContext("2d",phoneTicket?{willReadFrequently:true}:undefined)}
  catch{pen=null}
  if(!pen||pen.isContextLost?.()===true)return false;
 }
     const left=Math.ceil((ready?offerTime:rollTime)-e);
    const print=sealed?'SEALED':shown.name;
    if(print===last&&ready===wasReady&&seconds===left&&priorityStamp===(ready?shown.rare:post.guaranteed))return;
    last=print;wasReady=ready;seconds=left;
    const priority=priorityStamp=ready?shown.rare:post.guaranteed;
    const paper=priority?'#ffcf60':'#fff0cb',navy='#0e2530';
    const accent=ready&&left<=3?'#ff6945':priority?paper:'#69ffcd';
    pen.fillStyle=navy;pen.fillRect(0,0,704,176);
    pen.fillStyle=paper;pen.fillRect(6,6,692,164);
    pen.fillStyle=navy;pen.fillRect(11,11,682,154);
    pen.fillStyle=accent;pen.fillRect(538,11,155,154);
    pen.font='bold 38px monospace';pen.textAlign='left';
    pen.fillText(ready?(priority?'RARE':'GALE')+' / '+shown.damage+' DMG':priority?'RARE DRAW':'DRAWING',28,54,490);
    pen.font='900 68px Arial, sans-serif';pen.fillStyle=paper;
    pen.fillText(print,25,126,492);
    pen.fillStyle=navy;pen.textAlign='center';pen.font='900 90px Arial, sans-serif';
    pen.fillText(left+'s',615,119,132);
    for(let i=0;i<10;i++){
      pen.fillStyle=i<(ready?left:Math.floor(e/rollTime*10))?accent:'#3b545a';
      pen.fillRect(28+i*49,141,43,11);
    }

}
const hinge=new Matrix4(),pair=new Matrix4(),showcase=new Matrix4();
// The two notices and each half of the seal use their original double
// precision transforms for shots, before the drawing buffer rounds them.
const panels=[new Matrix4(),new Matrix4(),new Matrix4(),new Matrix4()];
const prizePose=new Matrix4();
let displayItem=null;
let raised=0,lastTime=-1,lastSite;
function fold(d,g,site,facing,reduced){
 const post=g.post,{shown,elapsed:e,phase,sealed,flash}=post;
 const rolling=phase==="rolling",ready=phase==="offer",t=g.time;
 let ticket=false;
 try{ticket=printNotice(post,ready)!==false}catch{last=pen=null}
 displayItem=null;
 if(!shown){raised=0;lastTime=-1;d[136]=d[137]=0;return}
 d[136]=Number(ticket);
 const angle=-.36-1.21*(1-ease(.31,.57,e))*(ready?0:1);
 d.set(local(0,.724,.335,angle,0,0,.79/size).premultiply(trunk).elements,72);panels[0].copy(part);
 d.set(local(0,.274,.417,0,0,0,.79/size).premultiply(hinge).elements,88);panels[1].copy(part);
 let nearest=8;
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 if(dist(g.p,post.site.p)<4.5)for(const a of g.actors||[]){
  if(a.hp>0&&!a.entry)nearest=Math.min(nearest,Math.hypot(g.p[0]-a.x,g.p[1]-a.z,g.y-a.y));
 }
 const target=Math.max(ease(8,4.5,nearest),ease(.08,.68,g.ads||0));
 const dt=t-lastTime;
 raised=lastSite!==post.site||lastTime<0||dt<0||dt>.35?target:
  raised+(target-raised)*(1-Math.exp(-dt*(target>raised?16:5)));
 lastTime=t;lastSite=post.site;
 d.set(local(-.17*Math.sin(facing),1.6+.45*raised,-.17*Math.cos(facing),0,facing,0,1-.37*raised).premultiply(base).elements,48);
 const rare=sealed?post.guaranteed:shown.rare;
 const life=rare?.94:.52;
 d[137]=Number(sealed||!reduced&&ready&&e<life);

 const bounce=ready?Math.exp(-5*e)*(shown.rare?1.6:1):0;
 const height=1.59+.48*raised+.04*Math.sin(t*2.8)-.105*flash+.13*bounce*(1-.7*raised);
 const compact=g.compact;
 if(!sealed&&(!compact||ready))displayItem=offerFor(shown.name,compact);
 if(displayItem){
  const short=displayItem.short;
  const scale=(rolling?ease(.3,.54,e):1)*(1-.16*flash+.12*bounce)*(1-.28*raised);
  showcase.multiplyMatrices(base,local(0,height,0,.06*Math.sin(t*2),facing+.26*Math.sin(t*1.71),.039+.09*flash,scale));
  d.set(local(short?.27:.34,short?.081:.021,0,0,Math.PI/2,0,short?.00185:.00123).premultiply(showcase).elements,140);prizePose.copy(part);
  d.set(site.at,156);
  if(scale===0)displayItem=null;
 }
 if(!d[137])return;
 const bend=reduced?0:sealed?1-ease(2.34,2.34+.24,e):0;
 const rise=sealed?0:1-(1-e/life)**3;
 const spread=sealed?0:.18+.49*rise;
 const width=sealed?1-.38*bend:1-ease(.32,1,e/life);
 pair.multiplyMatrices(base,local(0,height+(sealed?-.11*bend:.26*rise),0,0,facing,0,1-.36*raised));
 d[138]=Number(!!rare);
 for(let i=0;i<2;i++){
  const side=i*2-1;
  q.setFromEuler(axes.set(0,side*1.18*bend,side*(.34*bend+.51*rise),"XYZ"));
  part.compose(pos.set(side*spread,0,0),q,scale.set(side*width,width,width)).premultiply(pair);
  d.set(part.elements,104+i*16);panels[i+2].copy(part);
 }
}

export {displayItem};
export function resetPose(){lastSite=null;lastTime=-1;raised=0;last=displayItem=null}
export const poseWGSL=`
var<storage,read> obGalePose:array<vec4f>;
fn obParcelMatrix(j:u32)->mat4x4f{
 return mat4x4f(obGalePose[j],obGalePose[j+1u],obGalePose[j+2u],obGalePose[j+3u]);
}
`;
