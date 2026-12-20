// Last Ride Out retail/upgrades.js and retail/flag.js.
// Display only. Payment, selection and the returned load stay authoritative.
export const drive=new Float32Array(28);
export const flap=typeof OffscreenCanvas==='undefined'?null:new OffscreenCanvas(512,200);
let caption='';
export {controls,resetPress} from './motion.js';
export function printFlap(name){
 if(!flap)return;
 const c=flap.getContext('2d');
 if(!c||c.isContextLost?.()){caption='';return;}
 if(caption===name)return;
 caption=name;
  const enamel='#132929',amber='#ffbc56';
  c.fillStyle='#a97543';c.fillRect(0,0,512,200);
  c.fillStyle='#ffe5b3';c.fillRect(2,2,508,194);
  c.fillStyle=enamel;c.fillRect(6,6,500,186);
  c.fillStyle=amber;c.fillRect(105,15,397,80);
  c.beginPath();c.moveTo(15,100);c.lineTo(79,36);c.lineTo(79,76);
  c.lineTo(105,76);c.lineTo(105,124);c.lineTo(79,124);c.lineTo(79,164);c.fill();
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=enamel;
  c.font='900 56px Arial, sans-serif';c.fillText(name+' '+1500,303,59,377);
  c.fillStyle='#ffedbf';c.font='900 73px Arial, sans-serif';c.fillText('FREE TIER',303,146,378);
}
