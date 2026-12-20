// Spawn uses YXZ rotation. Project a padded sphere against the four side
// planes, including roll. An incomplete camera must never hide a body.
import {xr} from '../../games/headset.js';
import {state} from '../../state.js';
export function castView(){
 let x,y,z,s,c,h,v,roll,level,top,side,xpad,ypad;
 let pitch,yaw,bank,angle,ratio,liftFactor,ready=false;
 function set(p,r,fov,aspect){
  const turn=r?.z??0;
  if(!p||!r||!Number.isFinite(p.x+p.y+p.z+r.x+r.y+turn)||
     !(fov>0&&fov<Math.PI&&aspect>0&&Number.isFinite(aspect))){
   ready=false;
   return false;
  }
  x=p.x;y=p.y;z=p.z;
  // Spawn mutates the same camera in place. Translation, aim, roll and
  // zoom can change independently, including on an otherwise still frame.
  if(yaw!==r.y){yaw=r.y;s=Math.sin(yaw);c=Math.cos(yaw);}
  if(pitch!==r.x){
   pitch=r.x;h=Math.sin(pitch);v=Math.cos(pitch);
   liftFactor=1/Math.max(.001,v*v);
  }
  if(bank!==turn){bank=turn;roll=Math.sin(bank);level=Math.cos(bank);}
  if(angle!==fov||ratio!==aspect){
   angle=fov;ratio=aspect;
   top=Math.tan(.5*fov);side=top*aspect;
   xpad=Math.sqrt(1+side*side);ypad=Math.sqrt(1+top*top);
  }
  ready=true;
  return true;
 }
 function screen(lens){
  if(xr.active||typeof canvas==='undefined'||!canvas||!(canvas.width>1&&canvas.height>1)||
     !lens&&(typeof mainCamera==='undefined'||!mainCamera)){
   ready=false;
   return false;
  }
  if(lens)return set(lens.position,lens.rotation,lens.fov,lens.aspect);
  return set(mainCamera.at,mainCamera.rotation,mainCamera.camera,canvas.width/canvas.height);
 }
 function depth(X,Y,Z,radius){
  if(!ready)return 0;
  const dx=X-x,dz=Z-z,dy=Y-y;
  const face=-s*dx-c*dz,d=face*v+dy*h;
  if(d< -radius)return -Infinity;
  const u=c*dx-s*dz,b=dy*v-face*h;
  if(Math.abs(u*level+b*roll)>d*side+radius*xpad||
     Math.abs(b*level-u*roll)>d*top+radius*ypad)return -Infinity;
  return d;
 }
 function focus(d,horizontal,dy,scale,low){
  // Nearest point on the upright torso-to-head segment to the aim ray.
  // A level headshot at arm's length can miss the old hip point by 70 cm.
  // Shorten the segment for crawlers. Roll never changes the centre ray.
  const lift=Math.max(-.25*scale,Math.min((low ? .27 : .76)*scale,(h*d-dy)*liftFactor));
  const along=d+h*lift,range2=horizontal+(dy+lift)**2;
  const range=Math.sqrt(range2);
  const aimed=along>0&&range2-along*along<.22*.22*scale*scale;
  return 2.8*along/(range||1)-.24*range+(aimed ? .8 : 0);
 }
 return {set,screen,depth,focus};
}

// walk can stage the cast after aim input but before eye commits that
// rotation. Test the pending view only on a miss in the displayed one.
// mirrorYaw and mirrorTilt are the last inputs consumed by eye, before shake.
let pending;
const aim={x:0,y:0,z:0};
export function pendingView(){
 const eye=typeof mainCamera==='undefined'?null:mainCamera,look=eye?.eye?.look;
 if(!look)return null;
 const {turn,tilt}=look;
 if(turn===state.mirrorYaw&&tilt===state.mirrorTilt)return null;
 aim.x=tilt;aim.y=turn;aim.z=eye.rotation?.z??0;
 pending??=castView();
 return pending.set(eye.at,aim,eye.camera,canvas.width/canvas.height)?pending:null;
}

// Outbreak crowdVisibility uses a 4% dead band about its pixel limit.
// Keep the existing outer limit as a hard ceiling on both profiles. Only
// the return to a finer cut waits for the body to clear the inner edge.
const inside=.96*.96,close2=3.15*3.15;
function compactBudget(actors,lens){
 const p=lens.position,outer=lens.far,inner=outer*inside;
 let fine=inner,coarse=Infinity;
 // dress refreshes the pixel limit each draw. actorMotion consumes
 // one squared distance for the entire compact cast.
 // Fit it between the last fine and first coarse walker in the band.
 // If two walkers trade places, keep the closer one sharp too.
 for(let i=0;i<actors.length;i++){
  const a=actors[i];
  a.standard=false;
  const x=a.p[0]-p.x,z=a.p[1]-p.z,d=x*x+z*z;
  if(d>inner&&d<=outer){
   if(a.lodRange>lens.previousFar)coarse=Math.min(coarse,d);
   else fine=Math.max(fine,d);
  }
  a.lodRange=d;
 }
 if(coarse<=outer)lens.far=coarse>fine?(fine+coarse)*.5:fine;
 lens.previousFar=lens.far;
}

// Keep both full rigs. When under pressure retain only the four best
// close-up candidates, with sticky priority and a stable ID tie break.
const view=castView(),near=[null,null,null,null];
let limited=false,under=0,over=0;
export function budget(actors,lens,dt,quality){
 const p=lens?.position;
 if(lens?.compact&&p&&lens.far>0&&Number.isFinite(lens.far)){
  compactBudget(actors,lens);
  return;
 }
 // An explicit rig lens still has a close-up budget in XR. Only the
 // screen-based footwork and clipping tests require a single viewport.
 if(lens?.compact||!p||!view.set(p,lens.rotation,lens.fov,lens.aspect)){
  for(let i=0;i<actors.length;i++)actors[i].standard=false;
  return;
 }
 if(lens.previousFar!==undefined)lens.previousFar=undefined;
 if(quality<.82){under+=dt;over=0;}
 else if(quality>.94){over+=dt;under=0;}
 else under=over=0;
 if(under>.23)limited=true;
 if(over>1.2)limited=false;
 let n=0;
 for(let i=0;i<actors.length;i++){
  const a=actors[i],x=a.p[0]-p.x,z=a.p[1]-p.z;
  const horizontal=x*x+z*z;
  if(a.kind==='burnt'){a.standard=false;continue;}
  // Only a distance change latches the lower cut. A camera turn or a
  // freed close-up slot can immediately restore the new subject.
  if(horizontal>=close2||a.lodRange>=close2&&horizontal>=close2*inside){
   a.lodRange=close2;a.standard=true;continue;
  }
  a.lodRange=0;
  // A falling body can reach further along the deck.
  const radius=a.dead||a.crawl||a.boss?3.8:1.86*a.scale;
  const y=a.p.floor+(a.low ? .55 : .92)*a.scale,depth=view.depth(a.p[0],y,a.p[1],radius);
  if(depth===-Infinity){a.standard=true;continue;}
  const last=!a.standard;
  a.standard=false;
  if(!limited||actors.length<=4)continue;
  const threat=a.boss?.signal||a.lunge||a.charge||a.fuse;
  const bonus=a.dead ? -.95 : threat ? .44 : a.boss||a.impact?.shown ? .22 : 0;
  a.priority=view.focus(depth,horizontal,y-p.y,a.scale,a.low)+.21*last+bonus;
  let j=n;
  while(j>0){
   const b=near[j-1];
   if(a.priority<b.priority||a.priority===b.priority&&a.id>=b.id)break;
   j--;
  }
  if(j===4){a.standard=true;continue;}
  if(n===4)near[3].standard=true;
  else n++;
  for(let k=n-1;k>j;k--)near[k]=near[k-1];
  near[j]=a;
 }
 for(let i=0;i<n;i++)near[i]=null;
}
