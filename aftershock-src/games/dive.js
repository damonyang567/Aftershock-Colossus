// A short-span fabric wing with a ram-air trailing edge. Forces act in
// the velocity frame. Only gravity adds energy during the descent.
// Pitch trim and bank are commands to the wing, never a path to follow.
export const ledge=[15.09,62.24,-90.43],rail=-29.125,finish=43.5,gateHalf=4.58;
const bound=(x,a,b)=>Math.max(a,Math.min(b,x));
export function launchSuit(){
 return {x:ledge[0],y:ledge[1],z:ledge[2],v:10.25,angle:.018,yaw:0,bank:0,roll:0,span:.23,
  tick:0,air:0,load:0,peak:0,clear:100,near:0,streak:0,skim:0,gap:'',line:0,score:0};
}
export function trimWing(p,tuck,flare,turn,dt){
 // The forearms fold more quickly than the pressurised suit opens.
 const wish=1-.86*tuck;
 const response=wish<p.span?12.3:8.28;
 p.span+=(wish-p.span)*(1-Math.exp(-dt*response));
 const twist=bound(turn,-1,1);
 const bank=twist*(.782-.329*tuck);
 p.roll+=dt*((bank-p.bank)*74-13.4*p.roll);
 p.bank=bound(p.bank+p.roll*dt,-.936,.936);
 const v=Math.max(1.22,p.v),v2=v*v;
 const c=Math.cos(p.angle),u=Math.sin(p.angle);
 const slope=bound((3.4-p.y)*.027,-.484,.098);
 const target=slope+flare*.373-tuck*.91;
 // The trim spring relaxes into a glide. At low airspeed it cannot
 // hold the nose up. A late flare has to spend real altitude.
 const gravity=9.81,wing=.0528*v2*p.span;
 const demand=gravity*c+v*(target-p.angle)*2.281;
 const load=bound(demand,-wing*.174,Math.min(wing,37.8));
 const k=load/Math.max(.002,wing);
 const drag=v2*(.00135+p.span*(.00124+.00463*k*k)+.00163*flare+.00042*Math.abs(p.bank));
 const lift=load*Math.cos(p.bank);
 p.v=bound(v+dt*(-gravity*u-drag),1.22,95);
 p.angle=bound(p.angle+dt*(lift-gravity*c)/v,-1.486,1.207);
 // Bank diverts lift into a turn. Neutral controls damp yaw rate
 // by weathervaning the suit along its open leg cells.
 p.yaw+=dt*((Math.max(load,5.3)*Math.sin(p.bank))/Math.max(5.3,v*c)-p.yaw*(.794-.37*Math.abs(twist)));
 p.yaw=bound(p.yaw,-1.279,1.279);
 const run=dt*p.v*Math.cos(p.angle);
 p.x-=run*Math.sin(p.yaw);p.z+=run*Math.cos(p.yaw);p.y+=dt*p.v*Math.sin(p.angle);
 p.load=load/gravity;p.peak=Math.max(p.peak,p.v);p.air+=dt;p.tick++;
 return p;
}

// A preview is a clone of the pilot's actual airspeed and trim. Open
// the wing now, then measure its clearance across the full rail width.
// The plate girders hang below the walkway. Use the underside of
// the span for both the release tone and the green band on the HUD.
export const girderHeight=6.5,lowLimit=1.71;
export const releaseReady=f=>f<=girderHeight&&f>lowLimit;
export function releaseLine(p){
 const q={...p};
 let top=0,low=1e3;
 for(let i=0;i<240&&q.z<rail+3;i++){
  trimWing(q,0,0,0,1/50);
  if(q.z>rail-3){top=Math.max(top,q.y);low=Math.min(low,q.y);}
  if(q.y<.22)return -1;
 }
 return low<1.65?-1:top>0?top:50;
}
// Sweep the actual centre and both wings. Include the head and a
// second vertical row along the chest. The needles move with bank,
// even if only the outer wrist crosses an obstacle this step.
function sample(p,side,up,lead){
 const c=Math.cos(p.yaw),s=Math.sin(p.yaw),a=Math.cos(p.angle),d=Math.sin(p.angle);
 const k=Math.cos(p.bank),h=Math.sin(p.bank);
 const arm=side*(.46+.422*p.span);
 const u=arm*k+up*h,y=up*k-arm*h;
 const forward=lead*a-y*d;
 return [-s*forward-c*u,p.y+lead*d+y,c*forward-s*u];
}
const points=[[0,0,.761],[0,-.19,.362],[0,.228,.361],[1,0,.23],[-1,0,.23],[.525,0,.427],[-.525,0,.427],[0,-.116,-.592]];
export function wingContact(a,b,ray){
 let first=null,fraction=2;
 for(const [side,r,l] of points){
  const q=sample(a,side,r,l),w=sample(b,side,r,l);
  const x=q[0]+a.x,y=q[1],z=q[2]+a.z;
  const dx=w[0]+b.x-x,dy=w[1]-y,dz=w[2]+b.z-z;
  const range=Math.hypot(dx,dy,dz);
  if(range<.000001)continue;
  const hit=ray(x,y,z,dx/range,dy/range,dz/range,range+.012);
  if(!hit||hit.d>range+.0119||hit.d/range>=fraction)continue;
  fraction=bound(hit.d/range,0,1);
  first={x:x+dx*fraction,y:y+dy*fraction,z:z+dz*fraction,fraction,side,id:hit.id||0,m:hit.m||hit.a?.[6]||0};
 }
 return first;
}
export function passMark(p,before){
 if(!p.gap&&p.z>=rail&&before.z<rail){
  const mix=(rail-before.z)/(p.z-before.z);
  const y=before.y+(p.y-before.y)*mix;
  p.line=y;p.gap=y<7.8?'under':y<15?'razor':'over';
 }
 const run=Math.max(0,p.z-Math.max(before.z,rail+2.5));
 if(run>0){
  p.skim+=run*bound(1-(p.y-1.4)*.128,0,1);
  p.clear=Math.min(p.clear,p.y);
 }
}
export function pointsFor(p,win){
 const finished=win?65000:0;
 const style=p.gap==='under'?67500:p.gap==='razor'?30000:p.gap==='over'?12000:0;
 const line=style+275*p.skim+(p.train&&p.gap!=='over'?15000:0);
 return Math.round(finished+line+(win?Math.max(0,10-p.air)*11100+Math.max(0,p.peak-25)*1980:0));
}
