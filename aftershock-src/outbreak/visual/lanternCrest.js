// Last Ride Out 2 signal/ink.js, native base sunrise crest. Spawn retains
// the source reference from texture registration. Reserve a single pixel,
// then request the full surface and brush only when a ring actually draws.
function reserve(){
 if(typeof OffscreenCanvas==='undefined')return null;
 try{return new OffscreenCanvas(1,1);}catch{return null;}
}
export const crest=reserve();
const tau=Math.PI*2;
let indexDrawn=-1,crestBrush,again=0;
function paint(c,index){
    c.clearRect(0,0,256,256);
    c.lineCap='round';c.textAlign='center';
    const disk=(r,color)=>{
      c.beginPath();c.arc(128,128,r,0,tau);c.fillStyle=color;c.fill();
    };
    disk(122,'#17232b');disk(113,'#ffd386');disk(103,'#10212b');
    c.lineWidth=7;c.strokeStyle='#ffcf73';
    for(let i=0;i<14;i++){
      const a=Math.PI*i/13,x=Math.cos(a),y=Math.sin(a);
      c.beginPath();c.moveTo(128+57*x,106-48*y);c.lineTo(128+78*x,106-64*y);c.stroke();
    }
    c.beginPath();c.arc(128,108,43,Math.PI,tau);c.fillStyle='#ffa560';c.fill();
    c.fillStyle='#ffdf9d';c.fillRect(58,112,140,6);
    c.fillStyle='#a6ffe3';c.font='900 75px Arial, sans-serif';c.fillText(['S','N','BASE','4'][index],128,194,132);
}
export function sunrisePrint(index){
 if(!crest)return false;
 if(again&&performance.now()<again)return false;
 try{
  if(!crestBrush||crestBrush.isContextLost?.()===true){
   indexDrawn=-1;
   crestBrush=crest.getContext('2d');
   if(!crestBrush||crestBrush.isContextLost?.()===true)throw Error('Crest brush unavailable');
  }
  if(indexDrawn===index)return true;
  if(crest.width!==256)crest.width=256;
  if(crest.height!==256)crest.height=256;
  if(crest.width!==256||crest.height!==256||crestBrush.isContextLost?.()===true)throw Error('Crest surface unavailable');
  paint(crestBrush,index);
  if(crestBrush.isContextLost?.()===true)throw Error('Crest context lost');
  indexDrawn=index;again=0;
  return true;
 }catch{
  indexDrawn=-1;crestBrush=null;again=performance.now()+500;
  return false;
 }
}
