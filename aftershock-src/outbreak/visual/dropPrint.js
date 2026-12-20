// The dormant Milk Run and Hush Bell cells carry six grab captions
// and one waiting prompt. Active medal, wing and halo indices stay put.
import {keepsakes,rewards} from "./rewards.js";
const tau=Math.PI*2,ink='#102027',ivory='#fff5d5';
const titles=['SURGE PAY','SHATTER','FULL RESTOCK','FORTIFY','OVERDRIVE','SHOCKWAVE','SHOCKWAVE READY'];
const lines=['2× POINTS  /  18s','ONE HIT  /  12s','FULL REFILL  +  FROST','HEAL  +  REBUILD','LONG SLIDES  /  20s','CLEAR  +  LURE','NO TARGETS IN SIGHT'];
// Share the beacon colours with the dial. It uses effect on approach
// and name for the running clock, e.g. the refill is instant, frost lasts.
Object.assign(keepsakes.snap,{effect:titles[2],name:'Frost pulses'});
Object.assign(keepsakes.supper,{effect:titles[3],name:'Heal on kill',tint:'#65ffa3'});
Object.assign(keepsakes.surf,{effect:titles[4],name:'Long slides',tint:'#719dff'});
Object.assign(keepsakes.radio,{effect:titles[5],name:'Radio lure',tint:'#dc94ff'});
// The first landing restores the complete grid before adding the stamp.
let paper;
function sheet(w,h){
 if(typeof OffscreenCanvas!=='function')return null;
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(w,h)}catch{}
 return null;
}
export function dropSheet(){
 // The face material binds the exact reserve at import. An unbound
 // replacement would hide the fallback marker after an allocation loss.
 if(paper===undefined)paper=sheet(256,256);
 return paper;
}
let printed,retryAt=0,misses=0;
function usable(c){return !!c&&c.isContextLost?.()!==true}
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
 // Never submit the one-cell reserve as a complete 10-layer grid.
 // The next live landing can retry. Repeated failures wait longer.
 if(page.width!==256||page.height!==256)try{page.width=page.height=256}catch{}
 if(++misses>1)retryAt=performance.now()+Math.min(2000,125*2**Math.min(4,misses-2));
 return false;
}
export function dropPrint(canvas=sheet(1280,512)){
 return canvas&&printGrid(canvas)?canvas:null;
}
function printGrid(canvas){
 const c=brush(canvas);
 if(!c)return null;
 const single=sheet(256,256);
 if(!single)return null;
 try{
  const one=brush(single);
  if(!one)return null;
  try{canvas.width=1280;canvas.height=512}catch{return null}
  if(canvas.width!==1280||canvas.height!==512||!usable(c))return null;
  try{paintGrid(c,single,one)}
  catch(error){
   if(!usable(c)||!usable(one)||['InvalidStateError','RangeError','OperationError',
     'UnknownError','AbortError','QuotaExceededError'].includes(error?.name))return null;
   throw error;
  }
  return usable(c)&&usable(one)?c:null;
 }finally{
  try{single.width=single.height=1}catch{}
 }
}
function paintGrid(c,single,one){
 // Rasterize at the original local coordinates. Translating the arcs into
 // an atlas before painting changes fractional coverage in the outer marks.
 let index=0;

 function texture(paint){
  one.clearRect(0,0,256,256);
  one.save();one.translate(128,128);
  paint(one);one.restore();
  c.drawImage(single,(index%5)*256,Math.floor(index/5)*256);
  index++;
 }
 for(const kind of Object.keys(keepsakes))texture(ctx=>{
  if(kind!=='milk'&&kind!=='bell')return paintMedal(ctx,kind,null);
  const rows=kind==='milk'?3:4,h=rows===3?84:64;
  for(let i=0;i<rows;i++)caption(ctx,i+(rows===3?0:3),(i+.5)*h-128,h);
 });
 texture(c=>aura(c,false));
 texture(c=>aura(c,true));
}
// The two original aura cells are masks. Blue takes the reward dye,
// white adds a hot centre, black silhouettes the enamel in daylight.
function aura(c,wings){
 const glow=c.createRadialGradient(0,0,33,0,0,126);
 glow.addColorStop(0,'#0000ff');glow.addColorStop(.19,'#0000ffcd');
 glow.addColorStop(.51,'#0000ff42');glow.addColorStop(.8,'#0000ff0c');glow.addColorStop(1,'#0000ff00');
 c.fillStyle=glow;c.fillRect(-128,-128,256,256);
 if(wings){
  // Keep the split feathers level with the carrier's shoulders.
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   c.fillStyle='#000';
   polygon(c,[40,-21],[81,-30],[126,-54],[109,-12],[115,-16],[83,28],[51,37],[38,21]);
   c.fillStyle='#7777ff';
   polygon(c,[42,-16],[76,-22],[120,-46],[104,-16],[76,-6],[46,-3]);
   polygon(c,[47,3],[75,0],[104,-8],[87,10],[68,14],[45,10]);
   polygon(c,[46,16],[81,21],[66,30],[52,27],[39,21]);
   c.fillStyle='#fff';
   polygon(c,[52,-13],[81,-22],[115,-42],[97,-24],[74,-15]);
   c.restore();
  }
 }else{
  // A broken wheel with four long, pointed flares. Leave the negative
  // space wide enough to survive the street and phone mip levels.
  c.save();
  for(let i=0;i<4;i++){
   c.fillStyle='#000';
   polygon(c,[-16,-52],[0,-108],[16,-52],[0,-45]);
   c.fillStyle='#1111ff';
   polygon(c,[-9,-53],[0,-122],[9,-53],[0,-47]);
   c.fillStyle='#fff';
   polygon(c,[-4,-59],[0,-97],[4,-59],[0,-52]);
   c.beginPath();c.arc(0,0,56,.22,1.35);
   c.lineWidth=14;c.strokeStyle='#000';c.stroke();
   c.lineWidth=6;c.strokeStyle='#3333ff';c.stroke();
   c.fillStyle='#0000ffbc';
   polygon(c,[36,-47],[66,-65],[47,-36]);
   c.rotate(tau/4);
  }
  c.restore();
 }
 c.fillStyle='#fff';
 for(const [x,y,r] of [[63,-40,10],[-76,-31,6],[-48,65,9],[74,42,6],[-33,-84,6]]){
  c.save();c.translate(x,y);
  polygon(c,[0,-r*1.6],[r*.25,-r*.26],[r,0],[r*.25,r*.26],[0,r*1.6],[-r*.25,r*.26],[-r,0],[-r*.25,-r*.26]);
  c.restore();
 }
}
function polygon(c,...points){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fill();
}
function disk(c,x,y,r,color){
  c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();
}
// Three or four strips per cell. The badge and type share one print, so
// the camera can punch them in together without creating any HUD textures.
function caption(c,i,y,h){
 const kind=rewards[Math.min(i,5)+4],tint=keepsakes[kind].tint;
 c.save();c.translate(0,y);c.scale(1,h/84);
 c.fillStyle=tint;
 polygon(c,[-100,-28],[126,-28],[113,-2],[123,28],[-100,28]);
 c.fillStyle='#081319';
 polygon(c,[-100,-25],[120,-25],[108,-2],[118,25],[-100,25]);
 c.fillStyle=tint;c.fillRect(-46,7,144,1);
 c.textAlign='center';c.font='italic 1000 24px Arial, sans-serif';
 c.fillStyle=ivory;c.fillText(titles[i],28,2,141);
 // Lift the small print above the dark ribbon even on the blue medal.
 c.font='900 14px Arial, sans-serif';c.fillStyle=i===4?'#b5d8ff':i===1?'#ffa89b':tint;
 c.fillText(lines[i],28,21,142);
 c.translate(-86,0);c.scale(.295,.295);paintMedal(c,kind);
 c.restore();
}
// The small HUD token is a second print of the exact street design.
export function paintMedal(c,kind,call){
  const {tint}=keepsakes[kind];
  disk(c,0,0,128,call?'#ffe268':'#061015');
  disk(c,0,0,120,tint);
  disk(c,0,0,101,ink);
  {
    // Raised lip and convex enamel. Keep the rim light on the same side
    // as the painted reflection instead of lighting the surrounding road.
    const glaze=c.createRadialGradient(-34,-42,7,0,0,101);
    glaze.addColorStop(0,'#253e4b');glaze.addColorStop(.63,'#0a1c25');glaze.addColorStop(1,'#020911');
    disk(c,0,0,100,glaze);
    c.save();c.lineCap='round';c.strokeStyle='#fff5d5';c.lineWidth=5;
    c.beginPath();c.arc(0,0,119,3.46,4.65);c.stroke();
    c.strokeStyle=tint;c.lineWidth=3;
    c.beginPath();c.arc(0,0,95,.26,1.24);c.stroke();c.restore();
  }
  c.save();
  // Three lit arcs around the enamel identify a call even without colour.
  if(call)for(let i=0;i<3;i++){
    c.strokeStyle=i<call.index?'#fff6cf':ink;c.lineWidth=13;
    c.beginPath();c.arc(0,0,111,.055-Math.PI/2,tau/3-.055-Math.PI/2);c.stroke();c.rotate(tau/3);
  }
  else for(let i=0;i<12;i++){
    c.fillStyle=i%3?ink:ivory;
    c.fillRect(-4,-120,8,i%3?10:18);c.rotate(tau/12);
  }
  c.restore();
  c.fillStyle=tint;c.strokeStyle=tint;c.lineWidth=10;c.lineJoin='round';c.lineCap='round';
  if(kind==='snap'){
    // Milk Run's three-piece carrier, now loaded with brass cartridges.
    for(const x of [-46,0,46]){
      const y=x?0:-13;
      c.fillStyle=ivory;polygon(c,[x-12,y-26],[x-11,y-43],[x,y-64],[x+11,y-43],[x+12,y-26]);
      c.fillStyle=tint;polygon(c,[x-12,y-19],[x+12,y-19],[x+17,y-8],[x+17,41],[x-17,41],[x-17,y-8]);
      c.fillRect(x-18,48,36,12);c.fillStyle=ivory;c.fillRect(x-11,-5,7,41);
    }
  }else if(kind==='supper'){
    c.save();c.rotate(.72);
    c.fillRect(-12,-35,24,112);c.fillStyle=ivory;
    polygon(c,[-62,-57],[16,-57],[42,-49],[62,-27],[22,-34],[9,-21],[-39,-21],[-39,-29],[-62,-29]);
    c.restore();c.fillStyle=tint;c.fillRect(19,22,54,18);c.fillRect(37,4,18,54);
  }else if(kind==='surf'){
    // Boot cuff, two speed lines, wheels with open hubs.
    c.rotate(-.18);
    polygon(c,[-46,-64],[6,-64],[10,-26],[60,-5],[71,18],[-50,18]);
    c.fillStyle=ink;
    for(let i=0;i<3;i++)c.fillRect(-16,-53+i*13,28,6);
    c.fillStyle=ivory;c.fillRect(-60,23,131,8);c.fillRect(-80,-26,25,7);c.fillRect(-87,-9,29,7);
    for(const x of [-32,42]){disk(c,x,49,16,tint);disk(c,x,49,6,ink)}
  }else if(kind==='radio'){
    for(let i=0;i<3;i++){
      c.beginPath();c.arc(0,0,79,-1.02,-.03);c.arc(0,0,27,-.03,-1.02,true);c.closePath();c.fill();
      c.rotate(tau/3);
    }
    disk(c,0,0,18,ivory);
  }else if(kind==='fare'){
    // Cut a heavy 2× directly in the die. Keep the same silhouette on
    // devices with different numeral widths or no bold system font.
    c.rotate(-.1);
    polygon(c,[-75,-35],[-60,-53],[-15,-53],[-1,-38],[-1,-5],[-45,24],[-1,24],
      [-1,47],[-76,47],[-76,14],[-27,-17],[-27,-30],[-50,-30],[-50,-17],[-75,-17]);
    c.fillStyle=ivory;
    polygon(c,[8,-21],[24,-37],[45,-15],[66,-37],[81,-21],[61,0],[81,21],
      [66,37],[45,15],[24,37],[8,21],[29,0]);
    c.fillRect(-47,58,91,9);
  }else if(kind==='thorn'){
    // Thorn-shaped sockets cut into a single bone-white skull.
    disk(c,0,-14,62,ivory);
    polygon(c,[-57,-3],[57,-3],[55,27],[37,36],[32,65],[-32,65],[-37,36],[-55,27]);
    c.fillStyle=ink;
    for(const side of [-1,1]){
      c.save();c.scale(side,1);
      polygon(c,[7,-9],[49,-25],[45,4],[32,15],[14,11]);c.restore();
    }
    polygon(c,[0,9],[11,32],[-11,32]);
    for(const x of [-16,0,16])c.fillRect(x-3,46,6,22);
  }else if(kind==='milk'){
    // A neighbourhood milk carrier, with the refill cross on its label.
    for(const x of [-41,0,41]){
      c.fillRect(x-12,-59,24,24);c.fillRect(x-14,-69,28,7);
      polygon(c,[x-12,-39],[x-18,-25],[x-18,-17],[x+18,-17],[x+18,-25],[x+12,-39]);
    }
    polygon(c,[-75,-10],[75,-10],[65,54],[-65,54]);
    c.fillStyle=ink;c.fillRect(-24,14,48,16);c.fillRect(-8,-2,16,48);
    c.fillStyle=ivory;c.fillRect(-57,63,114,8);
  }else{
    // Curfew bell with two detached sound waves.
    c.beginPath();c.moveTo(-62,41);c.bezierCurveTo(-23,7,-62,-47,0,-54);
    c.bezierCurveTo(62,-47,23,7,62,41);c.fill();
    disk(c,0,-59,13,tint);disk(c,0,56,14,ivory);
    for(const s of [-1,1]){
      c.beginPath();c.moveTo(s*57,-55);c.quadraticCurveTo(s*82,-39,s*79,-7);c.stroke();
    }
    c.fillStyle=ivory;c.fillRect(-58,32,116,9);
  }
}
