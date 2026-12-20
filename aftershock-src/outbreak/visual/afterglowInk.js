// Last Ride Out 2, festival/ink.js. The three real enamel signs and
// the original glint, glow and beam maps, printed on first visibility.
import {fixedSign} from '../cast/signPress.js';
const tau=2*Math.PI,reserved=new Map();
function image(){
 if(typeof OffscreenCanvas!=='function')return null;
 // A transient allocation failure may clear immediately. Spawn binds
 // these sources on import, so never replace them during a frame.
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(1,1);}catch{}
 return null;
}
function maps(sheets){
 const out={};
 for(const [name,source] of Object.entries(sheets))if(source)out[name]={source};
 return out;
}
function blank(w,h,draw){
 const paper=image();
 if(!paper)return null;
 reserved.set(paper,{w,h,paint:draw&&fixedSign(paper,w,h,false,draw)});
 return paper;
}
const median=[blank(576,624),blank(576,624)],avenue=[blank(768,352)];
export const lampInk=maps({obLampNorth:median[0],obLampSouth:median[1],obLampEdi:avenue[0]});
export function lightPaint(id,site,q,tint){
 const paper=id<2?median[id]:avenue[id-2],job=reserved.get(paper);
 if(!job)return;
 if(q){
  const text=q.action==="BUY"?"BUY · "+q.price+" PTS":q.detail;
  const mode=q.action==='POWER OFF'?'POWER':q.cooldown?'RECHARGE':q.active?'DAZZLE':q.owned?'READY':'PRICE';
  // Store only printed values. Identical countdown seconds share a print
  // even while the live clock advances, and a new tint reaches Line 4 too.
  const old=job.ink;
  if(!old||old.text!==text||old.name!==site.name||old.tint!==tint||old.mode!==mode){
   const ink=job.ink={name:site.name,text,tint,mode};
   const draw=id<2?drawMedian:drawAvenue;
   job.paint=fixedSign(paper,job.w,job.h,false,pen=>draw(pen,ink));
  }
 }
 job.paint?.();
}

// Keep the thirteen-ray festival mark and brass fasteners on the enamel.
// The two live readouts use solid ink without fine lines crossing a glyph.
const panel='#061219',cream='#fff4d6';
function sun(c,x,y,r,color){
 c.save();c.translate(x,y);c.fillStyle=color;c.beginPath();
 for(let i=0;i<13;i++){c.rotate(tau/13);c.rect(-4,r+9,8,i%2?r*.58:r*.9)}
 c.moveTo(r,0);c.arc(0,0,r,0,tau);c.fill();c.restore();
}
function drawMedian(c,{name,text,tint,mode}){
 const [line,detail='']=text.split(' · '),off=mode==='POWER';
 const signal=off?'#e3e8da':tint;
 c.fillStyle=panel;c.fillRect(0,0,576,624);
 c.fillStyle='#203b36';c.fillRect(4,4,568,152);
 c.strokeStyle='#b5ab83';c.lineWidth=4;c.strokeRect(10,10,556,140);
 sun(c,79,80,25,'#ffda87');
 c.textAlign='center';c.fillStyle=cream;
 c.font='bold 80px Georgia,serif';c.fillText('Afterglow',340,80,406);
 c.font='bold 48px monospace';c.fillText(name,340,136,390);
 for(const x of [23,553])for(const y of [23,137]){
  c.fillStyle='#c1b58f';c.beginPath();c.arc(x,y,7,0,tau);c.fill();
  c.fillStyle='#32362d';c.fillRect(x-5,y-1,10,3);
 }
 c.fillStyle=cream;
 c.font='900 82px "Arial Black",Arial,sans-serif';c.fillText(line,288,241,532);
 c.fillStyle=signal;c.fillRect(12,262,552,116);
 c.fillStyle=panel;c.font='900 110px "Arial Black",Arial,sans-serif';c.fillText(detail,288,359,524);
 // The second chart starts at row 390, on a different face of the lamp.
 // Leave a dark gutter on both sides of the seam for the low mip levels.
 c.fillStyle='#dce9df';c.font='bold 68px monospace';c.fillText(mode,288,459,520);
 c.fillStyle=signal;c.font='900 147px "Arial Black",Arial,sans-serif';
 c.fillText(off?'OFF':detail,288,596,534);
}
function drawAvenue(c,{name,text,tint,mode}){
 const [line,detail]=text.split(' · '),signal=mode==='POWER'?'#e3e8da':tint;
 c.fillStyle=panel;c.fillRect(0,0,768,352);
 c.strokeStyle=signal;c.lineWidth=6;c.strokeRect(8,8,752,336);
 sun(c,81,76,26,signal);
 c.textAlign='left';c.fillStyle=cream;
 c.font='bold 76px Georgia,serif';c.fillText('Afterglow',155,99,349);
 c.fillStyle=signal;c.font='900 48px "Arial Black",Arial,sans-serif';c.fillText(name,524,93,214);
 // Give the instruction and its value independent widths. Even the full
 // landing address can use the same cap height as a two-digit timer.
 c.textAlign='center';c.fillStyle=cream;
 c.font='900 78px "Arial Black",Arial,sans-serif';c.fillText(line,384,198,700);
 c.fillStyle=signal;c.fillRect(22,215,724,115);
 c.fillStyle=panel;c.font='900 111px "Arial Black",Arial,sans-serif';
 c.fillText(detail||line,384,312,690);
}
function star(c){
 c.translate(32,32);
 const glint=c.createRadialGradient(0,0,0,0,0,31);
 glint.addColorStop(0,'white');glint.addColorStop(.19,'rgba(255,255,255,.8)');
 glint.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=glint;c.beginPath();
 for(let i=0;i<8;i++){
  const r=i%2?6:31;
  c.lineTo(.73*r*Math.cos(i*tau/8),r*Math.sin(i*tau/8));
 }
 c.closePath();c.fill();
}
function halo(c){
 const r=c.createRadialGradient(64,64,0,64,64,64);
 // Outbreak night-weather: a compact lens image and two softer
 // scatter lobes. Print their falloff once on the original 128 px page.
 for(let i=0;i<=32;i++){
  const x=i/32;
  const a=(.79*Math.exp(-32*x)+.315*Math.exp(-10.3*x)+.106*Math.exp(-3.8*x))*(1-x*x);
  r.addColorStop(x,'rgba(255,255,255,'+Math.min(1,a)+')');
 }
 c.fillStyle=r;c.fillRect(0,0,128,128);
 const streak=c.createLinearGradient(0,0,128,0);
 for(const x of [0,.25,.5,.75,1])streak.addColorStop(x,'rgba(255,255,255,'+(.12*Math.exp(-12*Math.abs(x-.5)))+')');
 c.fillStyle=streak;c.fillRect(0,63,128,2);
}
function rays(c){
 // One complete turn around the lantern. Bake rib shadows and soft
 // changes of density in the existing map instead of spinning a fan.
 c.fillStyle='white';
 for(let x=0;x<64;x++){
  const u=(x+.5)*tau/64;
  const ribs=1-.46*Math.cos(4*u)**8;
  for(let y=0;y<32;y++){
   const h=1-y/31;
   const density=.79+.14*Math.sin(3*u+h*6)+.07*Math.cos(7*u-h*13);
   c.globalAlpha=ribs*density/(1+4.388*.48*h);
   c.fillRect(x,y,1,1);
  }
 }
 c.globalAlpha=1;
}

const gleam=blank(64,64,star),glow=blank(128,128,halo),beam=blank(64,32,rays);
export const beamInk=maps({obLampGleam:gleam,obLampHalo:glow,obLampRays:beam});
export function printBeam(){
 reserved.get(gleam)?.paint();
 reserved.get(glow)?.paint();
 reserved.get(beam)?.paint();
}
