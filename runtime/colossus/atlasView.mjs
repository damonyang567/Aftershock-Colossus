import {clamp} from './rig.mjs';
import {TOES} from './imprint.mjs';
export const MAX_ZOOM=6;
export const overview=()=>({zoom:1,x:0,z:0});
export function frameMap(view,plan,W,H){
  const zoom=clamp(view.zoom,1,MAX_ZOOM);
  const scale=Math.min((W-17)/plan.width,(H-21)/plan.depth)*zoom;
  const sx=Math.max(0,plan.width/2-(W-17)*.5/scale);
  const sz=Math.max(0,plan.depth/2-(H-21)*.5/scale);
  const x=clamp(view.x,-sx,sx),z=clamp(view.z,-sz,sz);
  return {x,z,zoom,cx:W*.5-x*scale,cy:H*.5+1-z*scale,scale,W,H};
}
export function zoomAt(frame,zoom,u,v){
  const next=clamp(zoom,1,MAX_ZOOM),ratio=(1-frame.zoom/next)/frame.scale;
  if(next<=1)return overview();
  return {zoom:next,x:frame.x+(u-frame.W*.5)*ratio,z:frame.z+(v-frame.H*.5-1)*ratio};
}
export function mapSpot(f,u,v){return {x:(u-f.cx)/f.scale,z:(v-f.cy)/f.scale};}
export function panMap(f,dx,dz){
  return {zoom:f.zoom,x:f.x-dx/f.scale,z:f.z-dz/f.scale};
}
export function printTrail(p,f,marks){
  if(!marks?.length)return;
  for(let i=marks.length-1;i>=0;i--){
    const m=marks[i],x=f.cx+m.x*f.scale,y=f.cy+m.z*f.scale;
    if(x< -48||x>f.W+48||y< -48||y>f.H+48)continue;
    p.save();p.translate(x,y);p.rotate(-m.yaw);
    const k=f.scale;p.scale(k*m.side,k);
    p.globalAlpha=.93-.44*i/marks.length;
    if(m.heavy){
      p.beginPath();p.ellipse(0,0,m.rx,m.rz,0,0,Math.PI*2);
      p.fillStyle='#de643847';p.fill();p.lineWidth=1/k;p.strokeStyle='#ff985b';p.stroke();
    }
    // The lateral coordinate, side and toe ordering match solePressure.
    p.fillStyle=m.heavy?'#ffc485':'#f1d2af';
    p.strokeStyle='#45271c';p.lineWidth=.78/k;
    p.beginPath();p.moveTo(-1.64,-4.28);
    p.bezierCurveTo(-.42,-6.1,2.42,-5.3,2.48,-3.2);
    p.bezierCurveTo(2.94,-.6,3.22,1.03,2.47,1.55);
    p.bezierCurveTo(.3,2.21,-1.3,3.26,-2.57,2.45);
    p.bezierCurveTo(-3.67,1.48,-1.36,-.19,-1.29,-1.41);
    p.bezierCurveTo(-1.22,-2.57,-2.41,-3.01,-1.64,-4.28);
    p.closePath();p.stroke();p.fill();
    if(k>1.48){
      for(const [u,v,r] of TOES){
        p.beginPath();p.ellipse(u,v,r*.81,1.01*r,0,0,Math.PI*2);p.fill();
      }
    }
    p.restore();
  }
}
export function drawRuler(p,f){
  const step=[100,50,25,10,5,2].find(v=>v*f.scale<=Math.min(86,.27*f.W))||1;
  const size=step*f.scale;
  p.save();p.translate(13,f.H-11);p.lineJoin='round';
  p.fillStyle='#101b24db';p.beginPath();p.roundRect(-5,-22,size+10,25,3);p.fill();
  p.lineWidth=1.2;p.strokeStyle='#c9d6db';p.beginPath();
  p.moveTo(0,-4);p.lineTo(0,0);p.lineTo(size,0);p.lineTo(size,-4);p.stroke();
  p.font='600 10px Consolas,monospace';p.fillStyle='#c9d6db';p.textAlign='center';
  p.fillText(step+' m',size/2,-6);p.restore();
}
