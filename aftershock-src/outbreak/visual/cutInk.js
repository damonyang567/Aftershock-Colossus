// Both halves share one enamel print. The narrow broken stripe down the
// centre also lines the exposed edge of each leaf as the hinges swing.
import {fixedSign} from "../cast/signPress.js";
import {cutPrice} from "../sourceCuts.js";
import {courseFor} from "../rain.js";
let north,south,preparedAt;
// The purchase cue also serves the armory. Only a paid, open cut with a
// matching latch in the town or on the promenade should shed enamel.
const cuts=[courseFor(2),courseFor(5)].flatMap(c=>[c.stations[1],c.stations[3]]);
export function openedCut(e,mask){
 if(e?.kind!==113||e.mat!==cutPrice||!mask)return false;
 for(const s of cuts)if((mask&s.bit)&&Math.abs(s.x-e.x)<.01&&
  Math.abs(s.z-e.z)<.01&&Math.abs(s.y+1.32-e.y)<.01)return true;
 return false;
}
export function prepareYardInk(){
 // Both visible gates request the same pair of pages in one frame.
 // A lost brush still gets a fresh attempt on the next picture.
 const now=typeof time==='undefined'?undefined:time.now;
 if(now!==undefined&&preparedAt===now)return;
 preparedAt=now;
 north?.();south?.();
}
export function paintLatch(name){
 if(typeof OffscreenCanvas!=="function")return null;
 let page;
 for(let i=0;i<2&&!page;i++)try{page=new OffscreenCanvas(1,1)}catch{}
 if(!page)return null;
 const draw=fixedSign(page,512,192,false,c=>latch(c,name));
 preparedAt=undefined;
 if(name==="NORTH CUT")north=draw;
 else south=draw;
 return page;
}
function chip(c,ink,x,y,...points){
 c.fillStyle=ink;c.beginPath();c.moveTo(x,y);
 for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
 c.closePath();c.fill();
}
function latch(c,name){
 const brass='#ffcc54',ivory='#fffbe2',shadow='#020a10';
 c.fillStyle=shadow;c.fillRect(0,0,512,192);
 c.fillStyle='#bd682b';c.fillRect(4,4,504,184);
 c.fillStyle=brass;c.fillRect(4,4,504,9);
 c.fillStyle=ivory;c.fillRect(6,4,492,3);
 c.fillStyle='#2c5152';c.fillRect(12,13,488,166);
 c.fillStyle='#0b242c';c.fillRect(12,20,488,159);
 c.fillStyle='#05131a';c.fillRect(12,98,488,81);
 const [place,cut]=name.split(' ');
 for(const left of [true,false]){
  const x=left?228:284,edge=left?29:483,step=left?1:-1;
  c.textAlign=left?'right':'left';
  c.font='900 57px Arial, sans-serif';c.fillStyle=ivory;
  c.fillText(left?place:cut,x,81,left?188:112);
  c.font='bold 57px monospace';c.fillStyle=brass;
  c.fillText(left?cutPrice:'PTS',x,159,101);
  // Recessed hardware and a broken run of hazard paint on each leaf.
  for(const y of [32,160]){
   c.fillStyle=shadow;c.beginPath();c.arc(edge,y+1,10,0,2*Math.PI);c.fill();
   c.fillStyle=brass;c.beginPath();c.arc(edge,y,6,0,2*Math.PI);c.fill();
   c.fillStyle='#67412d';c.fillRect(edge-4,y-1,8,2);
  }
  for(let i=0;i<3;i++){
   const a=edge+step*(14+24*i);
   chip(c,i===1?ivory:brass,a,145,a+step*15,121,a+step*30,121,a+step*15,145);
  }
  chip(c,'#92512c',edge,96,edge+step*145,93,edge+step*174,96,edge,98);
 }
 c.strokeStyle=brass;c.lineWidth=11;
 for(const y of [44,68]){
  c.beginPath();c.moveTo(413,y+13);c.lineTo(435,y-3);c.lineTo(457,y+13);c.stroke();
 }
 // The swinging end caps only sample columns 241..271 (240..272 on
 // South). Keep a continuous hot seam inside both, flanked by dark
 // enamel. Confine the long splinters to the gap between the two lines.
 chip(c,shadow,230,0,282,0,275,38,282,57,273,84,341,97,271,111,282,132,270,151,282,192,
  230,192,240,152,230,131,239,111,169,97,234,84,230,65,241,43);
 chip(c,'#eb651a',241,0,274,0,263,41,276,56,267,83,309,96,264,109,274,131,262,151,273,192,
  238,192,249,152,236,131,246,111,203,97,247,86,237,63,248,43);
 chip(c,brass,251,0,270,0,256,42,271,57,260,85,281,97,258,110,270,131,256,152,268,192,
  242,192,252,153,240,131,251,110,230,97,251,85,241,63,252,42);
 chip(c,ivory,254,0,266,0,252,42,267,57,255,89,246,91,256,59,245,44);
 chip(c,ivory,191,97,245,91,263,72,259,92,315,97,266,102,248,123,251,102);
 chip(c,ivory,255,106,266,132,253,151,264,192,251,192,246,151,256,133,249,116);
 chip(c,brass,239,91,194,84,213,91);
 chip(c,ivory,238,103,208,111,222,104);
 chip(c,ivory,274,90,310,85,294,92);
 chip(c,brass,282,103,337,110,308,103);
}
