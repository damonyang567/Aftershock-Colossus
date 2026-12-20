// Every medal, diamond and halo gets its own tile at the original resolution.
import {keepsakes} from './rewards.js';
import {paintMedal as paintDrop} from './dropPrint.js';
const tau=Math.PI*2,ink='#07171f',ivory='#fff5d5';
// The first landing restores the complete grid before adding the stamp.
let paper;
function sheet(size){
 if(typeof OffscreenCanvas!=='function')return null;
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(size,size)}catch{}
 return null;
}
export function dropSheet(){
 // The mesh binds this exact source at import. If even the reserve failed,
 // let the normal pickup renderer handle the drop instead of hiding it.
 if(paper===undefined)paper=sheet(256);
 return paper;
}
let printed,retryAt=0,misses=0;
function usable(c){return !!c&&c.isContextLost?.()!==true}
function interrupted(error){
 return ['InvalidStateError','RangeError','OperationError','UnknownError','AbortError','QuotaExceededError'].includes(error?.name);
}
function brush(page){
 for(let attempt=0;attempt<2;attempt++)try{
  const c=page.getContext("2d");
  if(usable(c))return c;
 }catch{}
 return null;
}
export function prepareDrop(){
 if(usable(printed))return true;
 if(retryAt&&performance.now()<retryAt)return false;
 const page=dropSheet();
 if(!page)return false;
 printed=printGrid(page);
 if(printed){misses=retryAt=0;return true}
 // Never submit the one-cell reserve as a complete 36-layer grid.
 // The next live landing can retry. Repeated failures wait longer.
 if(page.width!==256||page.height!==256)try{page.width=page.height=256}catch{}
 if(++misses>1)retryAt=performance.now()+Math.min(2000,125*2**Math.min(4,misses-2));
 return false;
}
export function dropPrint(canvas=sheet(1536)){
 return canvas&&printGrid(canvas)?canvas:null;
}
function printGrid(canvas){
 const c=brush(canvas);
 if(!c)return null;
 const single=sheet(256);
 if(!single)return null;
 try{
  const one=brush(single);
  if(!one)return null;
  try{canvas.width=canvas.height=1536}catch{return null}
  if(canvas.width!==1536||canvas.height!==1536||!usable(c))return null;
  try{paintGrid(c,single,one)}
  catch(error){
   if(interrupted(error)||!usable(c)||!usable(one))return null;
   throw error;
  }
  return usable(c)&&usable(one)?c:null;
 }finally{
  try{single.width=single.height=1}catch(error){if(!interrupted(error))throw error}
 }
}
function paintGrid(c,single,one){
 // Rasterize at the original local coordinates. Translating the arcs into
 // an atlas before painting changes fractional coverage in the outer marks.
 let index=0;
 function texture(paint,overprint=false){
  if(!overprint)one.clearRect(0,0,256,256);
  one.save();one.translate(128,128);paint(one);one.restore();
  c.drawImage(single,(index%6)*256,Math.floor(index/6)*256);
  index++;
 }
 // Paint both poses on the same sprite sheet. A passing walker doesn't
 // need to allocate or upload a texture in the middle of a wave.
 function aura(wings){
   texture(c=>{
     const glow=c.createRadialGradient(0,0,28,0,0,127);
     glow.addColorStop(0,'#fff');glow.addColorStop(.24,'#ffffff9c');
     glow.addColorStop(.58,'#ffffff27');glow.addColorStop(1,'#ffffff00');
     c.fillStyle=glow;c.fillRect(-128,-128,256,256);
     // Print the broken arcs and forked discharges into the existing aura.
     // They turn with the sprite, leaving the symbol and shield count still.
     if(!wings){
       c.save();
       for(let i=0;i<6;i++){
         const long=i%2===0;
         c.fillStyle=long?'#ffffffdf':'#ffffff97';
         polygon(c,[-4,-46],[9,-79],[0,-75],[11,long?-119:-94],[-15,-66],[-6,-69]);
         c.strokeStyle='#ffffffc8';c.lineWidth=long?4:2;
         c.beginPath();c.arc(0,0,54,.07,.84);c.stroke();
         c.rotate(tau/6);
       }
       c.restore();
     }
     c.fillStyle='#fff';
     // Split feathers flare outside the enamel while it rides a shoulder.
     if(wings)for(const side of [-1,1]){
       c.save();c.scale(side,1);
       polygon(c,[43,-14],[76,-21],[120,-43],[104,-16],[76,-6],[46,-3]);
       polygon(c,[47,3],[75,0],[104,-8],[87,10],[68,14],[45,10]);
       polygon(c,[46,16],[81,21],[66,30],[52,27],[39,21]);
       c.restore();
     }
     for(const [x,y,r] of [[57,-52,11],[-65,-22,6],[-52,57,8],[68,32,5],[-30,-79,5]]){
       c.save();c.translate(x,y);
       polygon(c,[0,-r*1.6],[r*.21,-r*.23],[r,0],[r*.21,r*.23],[0,r*1.6],[-r*.21,r*.23],[-r,0],[-r*.21,-r*.23]);
       c.restore();
     }
   });
 }

 // The alternate landing uses the same diamond on the street and radar.
 // Its number is the shield duration, independent of the shrinking clock.
 function diamond(gold){
   return texture(c=>{
     for(const [r,color] of [[127,ink],[119,gold?'#ffe268':'#b6e8ff'],[98,ink]]){
       c.fillStyle=color;polygon(c,[0,-r],[r,0],[0,r],[-r,0]);
     }
     c.fillStyle=ivory;c.textAlign='center';c.font='900 76px "Arial Black",Arial,sans-serif';
     c.fillText(gold?'14s':'8s',0,26,132);
     for(const dir of [-1,1])polygon(c,[-18,52*dir],[18,52*dir],[0,72*dir]);
   });
 }
 // Four faces per prize. Only the next brass segment changes for calls
 // two and three, so preserve the enamel and overprint that arc in place.
 for(const kind of Object.keys(keepsakes)){
  texture(ctx=>paintDrop(ctx,kind));
  texture(ctx=>callRim(ctx,1),true);
  for(let i=1;i<3;i++)texture(ctx=>callArc(ctx,i,true),true);
 }
 diamond(false);diamond(true);aura(false);aura(true);
}

function polygon(c,...points){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
function callArc(c,i,lit){
 const a=i*tau/3-Math.PI/2;
 c.strokeStyle=lit?'#fff3ad':'#425660';c.lineWidth=15;c.lineCap='butt';
 c.beginPath();c.arc(0,0,111,a+.085,a+tau/3-.085);c.stroke();
}
function callRim(c,index){
 // Cover the ordinary tick marks, keeping the original colour and icon
 // visible in the centre. The three breaks also read without colour.
 c.strokeStyle=ink;c.lineWidth=24;
 c.beginPath();c.arc(0,0,111,0,tau);c.stroke();
 for(let i=0;i<3;i++)callArc(c,i,i<index);
}
// One icon vocabulary for the street, shielded drops and the HUD.
export function paintMedal(c,kind,call){
 c.save();paintDrop(c,kind);c.restore();
 if(call)callRim(c,call.index);
}
