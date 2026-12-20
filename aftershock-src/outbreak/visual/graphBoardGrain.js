import {fixedSign} from "../cast/signPress.js";
function image(){
 if(typeof OffscreenCanvas!=='function')return null;
 // A transient allocation failure may clear immediately. Spawn binds
 // these sources on import, so never replace them during a frame.
 for(let i=0;i<2;i++)try{return new OffscreenCanvas(1,1);}catch{}
 return null;
}
export const timber=image();
export const paintTimber=timber?fixedSign(timber,512,168,false,grain):null;
// Split grain follows the knot, with silvering along the exposed ridges.
// Paint once into the existing timber map, shared by every street.
function grain(pen){
  let seed=1365;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
  const ellipse=(x,y,w,h,col)=>{
    pen.fillStyle=col;pen.beginPath();pen.ellipse(x,y,w,h,-.096,0,Math.PI*2);pen.fill();
  };
  for(let cut=0;cut<2;cut++){
    const knot=cut?275:173,centre=cut?26:51;
    pen.save();pen.translate(0,cut*84);
    pen.beginPath();pen.rect(0,0,512,84);pen.clip();
    pen.fillStyle='#ccbca7';pen.fillRect(0,0,512,84);
    // Wind and rain bleach the high side. Water collects in the low checks.
    for(let j=0;j<8;j++){
      pen.fillStyle='#46382917';pen.fillRect(0,75+j,512,9-j);
      pen.fillStyle='#faf1dd1a';pen.fillRect(0,0,512,6-j*.74);
    }
    for(let i=0;i<525;i++){
      const y=90*rand()-3,x=704*rand()-192,len=i<48?820:28+218*rand();
      pen.lineWidth=i<48?1.4+4*rand():.27+1.1*rand();
      pen.strokeStyle=i<48?(i%2?'#50382216':'#fff8de1c'):
        (i%3===0?'#38281d55':i%3===1?'#58544b3d':'#fffae582');
      pen.beginPath();
      const phase=rand()*6.28;
      for(let j=0;j<=16;j++){
        const u=x+j*len/16,dx=u-knot,dy=y-centre+.069*dx;
        const curl=dy*(cut?1.6:2.9)/(1+dx*dx/505+dy*dy/46);
        pen.lineTo(u,y+curl+1.47*Math.sin(u*.018+y*.063)+.33*Math.sin(phase+.095*u)+.49*rand());
      }
      pen.stroke();
    }
    ellipse(knot,centre,cut?6:11,cut?3:5,'#7158419c');
    ellipse(knot+1,centre-1,cut?5:9.5,cut?2:3.9,'#c59e7388');
    ellipse(knot+1,centre,cut?3:6.2,cut?1.5:2.8,'#584738ca');
    ellipse(knot-1,centre-1,cut?2:4,1.1,'#382f25a8');
    for(const side of [-1,1]){
      const end=side===1?512:0;
      for(let j=0;j<16;j++){
        const y=4+76*rand(),span=9+76*rand()**2,d=rand()*2-1;
        pen.fillStyle=j%3?'#483b3261':'#4a382791';pen.beginPath();
        pen.moveTo(end,y);pen.lineTo(end-side*span*.37,y+d);
        pen.lineTo(end-side*span,y+d*1.9);pen.lineTo(end-side*span*.35,y+d+.61);
        pen.lineTo(end,y+1.7*rand());pen.fill();
      }
      for(const y of [21,62]){
        const x=end-side*(43+9*rand());
        // Rain marks are narrower than the recess, and break up at the foot.
        pen.fillStyle='#77402122';
        for(let j=0;j<18;j++)pen.fillRect(x+6*rand()-3,y,.63,18*rand());
        ellipse(x,y+1,5,4.8,'#653b2379');
        ellipse(x,y,3.9,3.7,'#463c33');
        ellipse(x,y-.36,2.8,2.7,'#8f8d82');
        ellipse(x-.35,y-1.46,1.99,.79,'#cec8b6');
      }
    }
    pen.restore();
  }
}
