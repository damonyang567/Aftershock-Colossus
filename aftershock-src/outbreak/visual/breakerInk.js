// Last Ride Out's retroreflective power plate and main-supply dial.
// Backing canvases exist once. Only a state transition repaints the ink.
function image(){
 if(typeof OffscreenCanvas!=='function')return null;
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(1,1)}catch{}
 return null;
}
export const legend=image(),dial=image();
export function powerLegend(c,label,tape,on){
  const ink='#071719',stock=on?'#92ffcf':'#ffbf42';
  c.fillStyle=ink;c.fillRect(0,0,864,244);
  // Keep the bright returns on the folded edges, clear of the type.
  c.strokeStyle=on?'#538577':'#897650';c.lineWidth=6;
  c.strokeRect(11,11,842,222);
  c.fillStyle=stock;
  for(const x of [8,786]){
    c.fillRect(x,8,70,8);c.fillRect(x,228,70,8);
  }
  const split=tape?190:244;
  c.fillStyle=on?'#304f48':'#50452e';c.fillRect(split,36,6,172);
  c.fillStyle=stock;
  if(tape){
    c.beginPath();c.moveTo(56,43);c.lineTo(161,122);c.lineTo(56,201);c.fill();
  }else{
    c.lineWidth=12;c.lineJoin='round';
    c.beginPath();c.moveTo(131,35);c.lineTo(41,200);c.lineTo(221,200);c.closePath();c.fill();c.strokeStyle=stock;c.stroke();c.fillStyle=ink;
    c.beginPath();
    for(const p of [[127,77],[93,142],[121,142],[106,188],[171,113],[140,113],[158,77]])c.lineTo(...p);
    c.fill();
  }
  c.fillStyle=tape?stock:on?'#c6ffe7':'#fff6d8';
  c.textAlign='center';c.font='900 190px "Arial Black",Arial,sans-serif';
  c.fillText(label,tape?518:545,190,tape?614:564);
}
let last,sign,meter;
export function printBreaker(on,ship,stage){
 if(!legend||!dial)return;
 const tape=stage==='tape',done=stage==='done';
 const key=+on+2*(+ship)+4*(+tape)+8*(+done);
 try{
  if(last===key&&sign&&meter&&!sign.isContextLost?.()&&!meter.isContextLost?.())return;
  sign=legend.getContext('2d');meter=dial.getContext('2d');
  if(!sign||!meter||sign.isContextLost?.()||meter.isContextLost?.()){last=null;return;}
  if(legend.width!==864||legend.height!==244){legend.width=864;legend.height=244;}
  if(dial.width!==512||dial.height!==246){dial.width=512;dial.height=246;}
  powerLegend(sign,tape?'PLAY TAPE':'POWER',tape,on);
  const phosphor=on?'#94ffe1':'#ffcd78';
  meter.fillStyle='#05131a';meter.fillRect(0,0,512,246);
  meter.fillStyle=phosphor;meter.textAlign='center';
  meter.font='bold 46px monospace';meter.fillText(ship?'B2 / PUMPS':'FREIGHT / 1',256,49,460);
  meter.font='900 151px "Arial Black",Arial,sans-serif';
  meter.fillText(tape?'PLAY':done?'ON AIR':on?'ON':'OFF',256,183,466);
  // Last Ride Out's three pilot windows. Hollow windows read as off
  // even when the amber and green phosphors look alike.
  for(let i=0;i<3;i++){
   const x=27+156*i;
   meter.fillStyle=phosphor;meter.fillRect(x,207,146,20);
   if(!on){meter.fillStyle='#05131a';meter.fillRect(x+6,213,134,8);}
  }
  last=sign.isContextLost?.()||meter.isContextLost?.()?null:key;
 }catch(error){
  last=null;
  if(!['InvalidStateError','RangeError','OperationError','UnknownError','AbortError','QuotaExceededError'].includes(error?.name))throw error;
 }
}
