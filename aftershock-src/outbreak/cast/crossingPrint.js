// Last Light's four enamel faces. The array order is also the pose row's
// one-based command code. A phase change must never swap a live instruction.
import {fixedSign} from "./signPress.js";
export const commands=["stop","walk","jump","duck"];
export const greenSignal=command=>command==="walk"||command==="jump";
let paper,faces;
const trim=[];
export function signals(){
 if(typeof OffscreenCanvas!=="function")return null;
 return paper??=new OffscreenCanvas(512,512);
}
export function retireSignals(){
 faces=null;
 if(paper&&paper.height!==512)paper.height=512;
}
export function signalTrim(w,paint){
 if(typeof OffscreenCanvas!=="function")return null;
 const page=new OffscreenCanvas(1,1);
 trim.push(fixedSign(page,w,64,false,paint));
 return page;
}
function printSheet(c){
 // Each cell is opaque. Paint straight into the registered page, without
 // four copies through a scratch canvas. Context loss retries all four.
 for(let i=0;i<commands.length;i++){
  c.save();
  try{
   c.translate(0,i*512);
   paintEnamel(c,commands[i]);
  }finally{c.restore()}
 }
}
export function prepareSignals(){
 if(typeof OffscreenCanvas!=="function")return;
 // Spawn uploads this one-shot page directly. Keep the default canvas
 // backing so a new Guard does not force a synchronous CPU raster.
 if(!faces)faces=fixedSign(signals(),512,2048,false,printSheet);
 faces();
 for(const draw of trim)draw();
}

// Cut the thirteen letters once per sheet. A font fallback used to change
// the cap height, squeeze WALK and close the gaps between neighbouring
// letters. Each punch is [width, outline, optional counter], 120 px tall.
const punches={
 S:[78,[0,16,16,0,62,0,78,16,78,37,52,37,52,25,26,25,26,44,63,49,78,64,
  78,104,62,120,16,120,0,104,0,83,26,83,26,95,52,95,52,75,15,70,0,55]],
 T:[78,[0,0,78,0,78,26,53,26,53,120,25,120,25,26,0,26]],
 O:[82,[0,17,17,0,65,0,82,17,82,103,65,120,17,120,0,103],
  [27,26,55,26,55,94,27,94]],
 P:[78,[0,0,62,0,78,16,78,62,62,78,27,78,27,120,0,120],
  [27,25,52,25,52,53,27,53]],
 W:[104,[0,0,25,0,31,69,42,12,62,12,73,69,79,0,104,0,89,120,61,120,52,72,43,120,15,120]],
 A:[84,[0,120,23,0,61,0,84,120,57,120,54,99,30,99,27,120],
  [32,76,42,26,52,76]],
 L:[60,[0,0,27,0,27,94,60,94,60,120,0,120]],
 K:[82,[0,0,27,0,27,46,52,0,81,0,48,57,82,120,51,120,31,79,27,86,27,120,0,120]],
 J:[68,[19,0,68,0,68,103,51,120,16,120,0,104,0,74,24,74,24,94,41,94,41,26,19,26]],
 U:[78,[0,0,27,0,27,94,51,94,51,0,78,0,78,104,62,120,16,120,0,104]],
 M:[96,[0,0,28,0,48,53,68,0,96,0,96,120,71,120,71,58,55,99,41,99,25,58,25,120,0,120]],
 D:[80,[0,0,60,0,80,20,80,100,60,120,0,120],[27,26,53,26,53,94,27,94]],
 C:[78,[0,16,16,0,62,0,78,16,78,43,52,43,52,26,27,26,27,94,52,94,52,77,78,77,78,104,62,120,16,120,0,104]]
};
function lettering(c,word,ink,ivory){
 let width=0;
 for(const ch of word)width+=punches[ch][0];
 const gap=(362-width)/3;
 let x=75;
 c.beginPath();
 for(const ch of word){
  const cut=punches[ch];
  for(let j=1;j<cut.length;j++){
   const p=cut[j];
   c.moveTo(x+p[0],246+p[1]);
   for(let i=2;i<p.length;i+=2)c.lineTo(x+p[i],246+p[i+1]);
   c.closePath();
  }
  x+=cut[0]+gap;
 }
 c.strokeStyle=ink;c.lineWidth=13;c.stroke();
 c.fillStyle=ivory;c.fill('evenodd');
}

function paintEnamel(c,command){
 const green=greenSignal(command),ink=green?'#011e20':'#400810',ivory='#fffae5';
 const field=c.createLinearGradient(0,44,0,474);
 field.addColorStop(0,green?'#00956a':'#f02b16');
 field.addColorStop(.46,green?'#087459':'#cc2319');
 field.addColorStop(.75,green?'#005344':'#a00911');
 field.addColorStop(1,green?'#008563':'#e32118');
 c.fillStyle=ink;c.fillRect(0,0,512,512);
 c.lineJoin=c.lineCap='round';
 function octagon(r,paint){
  c.fillStyle=paint;c.beginPath();
  for(let i=0;i<8;i++){
   const angle=(i+.5)*Math.PI/4;
   c.lineTo(256+r*Math.cos(angle),256+r*Math.sin(angle));
  }
  c.closePath();c.fill();
 }
 octagon(249,ivory);octagon(232,ink);octagon(226,field);

 // A punched steel rim, a pair of retroreflective bars and worn enamel.
 // Keep scuffs under the glyphs so the hand and stride survive minification.
 for(let i=0;i<180;i++){
  c.fillStyle=i%2?'#2c1d1545':'#ffe2a933';
  c.fillRect(i*49.12%512,i*97.715%512,i%13===0?12:3,1.6);
 }
 for(const x of [91,367]){
  c.fillStyle=ink;c.fillRect(x,151,54,31);
  c.fillStyle=ivory;
  for(let j=x+4;j<x+44;j+=23){
   c.beginPath();c.moveTo(j,178);c.lineTo(j+10,155);
   c.lineTo(j+23,155);c.lineTo(j+13,178);c.fill();
  }
 }
 c.fillStyle=ink;c.fillRect(154,395,204,26);
 c.fillStyle=ivory;
 for(let x=161;x<348;x+=28){
  c.beginPath();c.moveTo(x,418);c.lineTo(x+10,398);c.lineTo(x+26,398);c.lineTo(x+16,418);c.fill();
 }
 for(const y of [57,451]){
  c.fillStyle=ink;c.beginPath();c.arc(256,y+2,10,0,Math.PI*2);c.fill();
  c.fillStyle='#b0bab2';c.beginPath();c.arc(256,y,7,0,Math.PI*2);c.fill();
  c.fillStyle='#434b4e';c.fillRect(251,y-2,10,4);
 }

 lettering(c,command.toUpperCase(),ink,ivory);

 // Outbreak guardView poses. Leave daylight under the raised knees
 // and above the crouch, even when the plate is only a few pixels tall.
 c.strokeStyle=ivory;
 function line(w,...points){
  c.lineWidth=w;c.beginPath();
  for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.stroke();
 }
 if(command==='jump'){
  c.beginPath();c.arc(256,96,20,0,Math.PI*2);c.fill();
  line(20,189,83,222,133,290,133,323,83);
  line(29,256,142,256,170);
  line(22,193,188,215,162,256,174,297,162,319,188);
  line(16,179,222,333,222);
 }else if(command==='duck'){
  line(17,164,83,348,83);
  c.beginPath();c.arc(303,127,21,0,Math.PI*2);c.fill();
  line(28,264,147,218,179,277,183,249,213);
  line(20,253,154,290,171,331,169);
  line(20,218,181,193,207,173,207);
 }else if(command==='walk'){
  c.beginPath();c.arc(280,94,22,0,Math.PI*2);c.fill();
  line(30,260,137,240,175,282,190,301,212);
  line(23,248,172,207,214);
  line(20,190,163,214,136,257,132,282,158,320,168);
 }else{
  for(const [x,y] of [[213,113],[244,95],[275,86],[306,106]])line(21,x,y,x,151);
  line(24,179,146,226,202);
  c.beginPath();c.moveTo(203,135);c.lineTo(316,135);c.lineTo(316,167);
  c.arc(259.5,167,56.5,0,Math.PI);c.closePath();c.fill();
 }
}
