import {stories} from "./stories.js";
import {compactStreet} from "../cast/deviceLayout.js";
import {profileSign,signPress} from "../cast/signPress.js";
let letter,reply,replySize,compact;
// A composited copy can round the translucent edge of the wax glow.
// Paint each quality directly. The inactive source stays at one pixel.
const wax=[],impressions=[];
let previousSeal,sealKey=0;
// A glow or a reply binds both seal sources. Reserve the small Auto
// brush just before that first shared draw, even if Max is selected.
function readyWax(){
 if(!impressions[1]&&wax[1])impressions[1]=signPress(wax[1],128,128,true);
}
// The clip, rotating vane, pickup and ending never overlap. Only the
// active light needs a backing store, even across quality or run changes.
function selectPage(page){
 if(previousSeal===page)return;
 if(previousSeal)previousSeal.width=previousSeal.height=1;
 previousSeal=page;sealKey++;reply=null;
}
export function prepareMail(present,near,phone){
 // The stock and its seal share the very same device sample, including
 // the first frame after a touch or a change in the safe area.
 if((present&&letter)||near)compact=phone??compactStreet();
 if(present)letter?.();
 if(near){
  readyWax();
  const slot=compact?1:0,page=wax[slot];
  if(!page)return compact;
  selectPage(page);
  if(!impressions[slot])impressions[slot]=signPress(page,128,128,false);
  const c=impressions[slot](sealKey);
  if(c)paintSeal(c);
 }
 return compact;
}

function polygon(c,ink,...points){
  c.beginPath();
  for(const [x,y] of points)c.lineTo(x,y);
  c.closePath();c.fillStyle=ink;c.fill();
}
function disk(c,x,y,r,ink){
  c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=ink;c.fill();
}
// Six pitched sails from the Breezeway sign. Fold the bright edge back
// over a darker lip and leave air between the blades at postage scale.
function pinwheel(c){
  c.save();
  for(let i=0;i<6;i++){
    c.rotate(Math.PI/3);
    polygon(c,'#103a69',[-5,-4],[-19,-25],[-16,-36],[9,-49],[12,-25],[4,-4]);
    polygon(c,i%2?'#37bfff':'#75edff',[-4,-5],[-17,-25],[-14,-35],[8,-47]);
    polygon(c,i%2?'#1264ba':'#168ce3',[-4,-5],[8,-47],[10,-25],[3,-5]);
    polygon(c,'#d5fcff',[-17,-25],[-14,-35],[8,-47],[-11,-32]);
    polygon(c,'#9aefff',[8,-47],[10,-25],[3,-5]);
    polygon(c,'#ffcc66',[-14,-30],[-10,-33],[-9,-27]);
  }
  disk(c,0,0,10,'#103652');disk(c,0,0,8,'#f49a37');
  disk(c,0,-1,6,'#fff2bb');disk(c,0,0,3,'#74432c');disk(c,-1,-2,1.7,'#fff');
  c.restore();
}
// One print for both sides. The folds, gum line and crimped edge stay
// attached to the stock when the loose corners bow away from the clip.
export function stationery(){
  const page=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1);
  if(!page)return page;
  letter=profileSign(page,512,512,()=>compact,paintLetter);
  return page;
}
function paintLetter(c){
  const rect=(ink,...p)=>{c.fillStyle=ink;c.fillRect(...p)};
  const shape=(ink,...p)=>polygon(c,ink,...p);
  function heart(x,y,r){
    c.save();c.translate(x,y);c.scale(r,r);
    c.beginPath();c.moveTo(0,.87);c.bezierCurveTo(-1.98,-.48,-.51,-1.22,0,-.51);
    c.bezierCurveTo(.6,-1.28,1.87,-.43,0,.87);c.fillStyle='#ffe6ca';c.fill();c.restore();
  }
  function wash(x,y,r,ink){
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,ink);g.addColorStop(1,ink.slice(0,7)+'00');
    rect(g,x-r,y-r,r*2,r*2);
  }
  // Cotton rag, diagonally cut and glued. The wax seal is off-centre.
  rect('#d87589',0,0,512,512);
  shape('#ab4d65',[0,254],[254,87],[512,252]);
  shape('#ffabb1',[0,250],[254,92],[512,249]);
  shape('#66293754',[0,10],[259,191],[512,10]);
  shape('#a4495b',[0,4],[258,182],[512,4]);
  shape('#ffe2cd',[0,0],[256,175],[512,0]);
  shape('#ffc2bd',[0,0],[256,171],[512,0]);
  wash(41,175,138,'#ffead847');wash(342,25,164,'#fff1b853');wash(315,221,125,'#8f505629');
  // Pale stress lines from the spring, with the underside in shadow.
  shape('#a5584721',[208,5],[251,22],[111,106]);
  shape('#ffe3cb66',[206,5],[215,5],[111,106]);
  shape('#89453519',[272,13],[310,14],[345,64]);
  wash(253,8,76,'#562b259b');wash(250,156,58,'#751a34aa');
  c.save();c.translate(249,148);c.scale(1,.856);
  for(const [dx,dy,r,ink] of [[2,5,41,'#6924317a'],[0,0,39,'#762339'],[-2,-2,37,'#c63651']]){
    const rim=Array.from({length:52},(_,i)=>{
      const a=i*Math.PI/26,l=r+2*Math.sin(5*a)+1.4*Math.cos(7*a);
      return [dx+l*Math.cos(a),dy+l*Math.sin(a)];
    });
    shape(ink,...rim);
  }
  disk(c,0,1,32,'#ee6265');disk(c,0,1,30,'#761533');disk(c,1,3,27,'#ad223d');
  wash(-11,-5,30,'#fd6557c2');wash(-15,-31,13,'#ffd8b6e6');
  disk(c,-21,-28,1.5,'#ffc995');heart(0,1,20);c.restore();
  // Back of the envelope, a perforated stamp and a cancelled postmark.
  rect('#f89eab',0,256,512,256);
  wash(320,364,235,'#ffdda950');wash(221,279,63,'#54242b62');
  rect('#fff4d9',379,280,86,75);
  for(let i=0;i<9;i++)for(const y of [280,355])disk(c,382+10*i,y,2.7,'#f89eab');
  for(let i=0;i<8;i++)for(const x of [379,465])disk(c,x,283+10*i,2.7,'#f89eab');
  rect('#16466a',387,288,70,59);
  c.save();c.translate(422,318);c.scale(.55,.55);pinwheel(c);c.restore();
  c.strokeStyle='#503337b0';c.lineWidth=2;
  for(const r of [27,32]){
    c.beginPath();c.arc(377,339,r,0,Math.PI*2);c.stroke();
  }
  for(let j=0;j<4;j++){
    const y=319+j*9;
    c.beginPath();c.moveTo(281,y);c.bezierCurveTo(302,y-11,318,y+10,348,y);c.stroke();
  }
  for(const y of [5,237,261,493]){
    rect('#ffe7cc',0,y,512,12);
    for(let i=0;i<22;i++){
      const x=i*25;
      shape(i%2?'#b63550':'#56546a',[x,y],[x+15,y],[x+6,y+12],[x-9,y+12]);
    }
  }
  let seed=274;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  for(let i=0;i<4600;i++)rect(i%2?'#fff5cf35':'#6d3a321b',rand()*512,rand()*512,1+rand()*3,1);
  // The cabinet shares the envelope's warm emission. Cool its metal
  // swatch under the jaw so the pink letter stands out at night.
  rect('#a6cde5',245,2,16,16);
  rect('#52565b',248,265,16,17);
}

export function glint(low){
  const page=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1);
  wax[low?1:0]=page;
  return page;
}
function paintSeal(c){
  const glow=c.createRadialGradient(64,64,0,64,64,26);
  glow.addColorStop(0,'#fff9eb');glow.addColorStop(.14,'#ffe1aa98');
  glow.addColorStop(.42,'#ffb48638');glow.addColorStop(1,'#ff9a7200');
  c.fillStyle=glow;c.fillRect(0,0,128,128);
  polygon(c,'#fff8d9',[64,44],[66,61],[78,64],[66,66],[64,82],[62,66],[50,64],[62,61]);
}
function paintMarker(c,vane){
  c.clearRect(0,0,128,128);
  const glow=c.createRadialGradient(64,64,2,64,64,64);
  glow.addColorStop(0,vane?'#d9ffff':'#fffce2');
  glow.addColorStop(.48,vane?'#33bfffa8':'#ff956e99');
  glow.addColorStop(1,vane?'#127dff00':'#ff617c00');
  c.fillStyle=glow;c.fillRect(0,0,128,128);
  c.save();c.translate(64,64);
  if(vane)pinwheel(c);
  else{
    // A folded acknowledgement springs free on the first two catches.
    for(let i=0;i<8;i++){
      c.rotate(Math.PI/4);
      polygon(c,'#fff6c9',[0,-59],[2,-44],[0,-36],[-2,-44]);
    }
    c.fillStyle='#702040';c.fillRect(-34,-22,68,44);
    c.fillStyle='#ff91a9';c.fillRect(-31,-19,62,38);
    polygon(c,'#ffe0c2',[-31,19],[0,-5],[31,19]);
    polygon(c,'#af3559',[-31,-19],[0,9],[31,-19]);
    polygon(c,'#fff7db',[-31,-19],[0,5],[31,-19]);
    disk(c,0,4,7,'#b82e54');disk(c,-1,3,5,'#ff5973');disk(c,-2,1,1.7,'#fff8c8');
  }
  c.restore();
}
// Each ending uses the same ink as the corresponding entry in the field guide.
export const answer=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(1,1);
export function print(id){
  if(!answer)return;
  readyWax();
  selectPage(answer);
  const marker=id==='vane'||id==='take',side=marker?128:192;
  if(!reply||replySize!==side){
    reply=signPress(answer,side,side);
    replySize=side;
  }
  const ctx=reply(id);
  if(!ctx)return;
  if(marker)return paintMarker(ctx,id==='vane');
  ctx.clearRect(0,0,192,192);ctx.save();
  ctx.translate(96,96);
  const glow=ctx.createRadialGradient(0,0,42,0,0,96);
  glow.addColorStop(0,'#ffc38dbd');glow.addColorStop(1,'#ffab7900');
  ctx.fillStyle=glow;ctx.fillRect(-96,-96,192,192);
  ctx.scale(4,4);ctx.translate(-12,-12);
  if(typeof Path2D!=='undefined'){
    const ink=new Path2D(stories[id]?.ink);
    ctx.lineJoin='round';ctx.strokeStyle='#562538';ctx.lineWidth=2.5;ctx.stroke(ink);
    ctx.strokeStyle='#ffb49c';ctx.lineWidth=1.4;ctx.stroke(ink);
    ctx.fillStyle='#fff8dd';ctx.fill(ink,'evenodd');
  }else{
    ctx.font='24px serif';ctx.fillStyle='#fff8dd';ctx.fillText('♡',0,21);
  }
  ctx.restore();
}
