import {sightPaint} from './art.js';
// Outbreak's 83 x 65 mm reflex pane is also the source of the red
// reflection in varnish. Check that same form after the pose is finished
// so the resolved point and the in-scene glow cannot separate.
export const collimator={shown:false,aligned:false,iron:false,bright:false,x:0,y:0,diameter:0};
export function glassForm(frame){
 const first=frame.opaque*4,p=frame.batches;
 return frame.opaque<frame.count&&p[first+3]===1&&p[first+1]===6?p[first+2]*16:-1;
}
// cameraLayer has already eased the hand phase. Pin the optical axis
// through the last 7% of shoulder travel while the stock settles in Z.
const seated=.93;
export function sightLock(aim){
 if(aim>=seated)return 1;
 const u=Math.max(0,(aim-.12)/(seated-.12));
 return u*u*(3-2*u);
}
// Half the nominal 11.4 mm reticle at Outbreak's 43° / 416 mm zero.
const radiusAtZero=5.7/(832*Math.tan(43*Math.PI/360));
export function aimGlass(frame,width,height,blocked,iron=false,raining=false){
 const r=collimator;
 r.shown=r.aligned=r.iron=r.bright=false;
 if(blocked||!(width>0&&height>0))return;
 const l=frame.lighting;
 // The moving glass already has its own reflection in varnish. Never
 // draw a second HUD target beside the hip-fire cross during a raise.
 if(!(l[36]>=seated&&l[32]>0&&l[32]<Math.PI&&l[33]>0))return;
 if(!iron){
  const i=glassForm(frame);
  if(i<0)return;
  const m=frame.forms,d=-m[i+14];
  // The rig seats the pane on the firing ray in camera millimetres.
  // A stale or edge-on pane must leave the ordinary crosshair visible.
  if(!(d>12&&d<2900&&m[i+10]>.73&&Math.abs(m[i+12])<.001&&Math.abs(m[i+13])<.001))return;
 }
 // Half pixels are intentional for odd viewports. A recoiling housing
 // changes depth, but the optical mark stays the same angular size.
 r.x=width*.5;r.y=height*.5;r.iron=iron;
 r.bright=raining||l[55]>0;
 r.diameter=iron?(height<480?4:6):2*Math.round(Math.min(9,Math.max(7,height*radiusAtZero)));
 r.shown=r.aligned=true;
}
// Cache by paint and size so the weather only changes the style once.
const base='position:absolute;pointer-events:none;border-radius:50%;background:radial-gradient(circle closest-side,';
let lastSize,lastPaint,style;
export function sightStyle(){
 const r=collimator,n=r.diameter;
 // The lightweight gun can report a moving dot while the archive loads.
 // Use the same HUD centre as the spread bars on both sides of the swap.
 if(!r.aligned)return 'display:none;pointer-events:none;';
 const paint=sightPaint(r.iron,r.bright);
 if(n!==lastSize||paint!==lastPaint){
  lastSize=n;lastPaint=paint;
  const edge='calc(50% - '+n/2+'px);';
  style=base+paint+');left:'+edge+'top:'+edge+'width:'+n+'px;height:'+n+'px;';
 }
 return style;
}
