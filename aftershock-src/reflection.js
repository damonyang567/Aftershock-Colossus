import {xr} from './games/headset.js';
import {Receivers,stripAt,blockAt} from './receivers.js';
import {buffers as forecast} from './weather.js';
import {mapUpdate} from './illumination.js';
import {onePicture} from './picture.js';
import {state as s} from "./state.js";
// A mirrored camera for the road and one for the largest visible set
// of coplanar windows on each street axis. The list comes from intact
// panes so losing a facade automatically promotes the one behind it.
// Each is a share of the picture: an upright phone mirrors an upright
// street, and no texel of it lies beside the glass.
const color={format:"rgba8unorm",size:.46},depth={format:"depth24plus",size:.46};
const bounded=()=>forecast.cityFxWeather[5]!==0;
export const textures={stillPool:color,poolZ:depth,westGlass:color,westGlassZ:depth,southGlass:color,southGlassZ:depth};
// The lookup tables and their decoder must start together on a live
// save. Old pages stored raw [x,y,z,area] arrays under the same keys.
const readers=new Receivers([new Map(),new Map()]);
const last=[0,0],clip=[0,0,0,0];
// A plane holds its panes in increasing row order. A shot that removes
// one window only changes the plane it came from, even as the glass
// arena grows beyond its first allocation. Keep the first row as the
// tie-breaker, independent of when two planes entered the index.
let display=0;
const complete=[false,false];
function locate(p,i){
 let l=0,r=p.length/4;
 while(l<r){
  const m=(l+r)>>>1;
  if(p[4*m]<i)l=m+1;else r=m;
 }
 return 4*l;
}
function unlist(i,group){
 const {lines,planesAt}=readers,p=group.rows;
 if(!Array.isArray(p)||!p.length||(p.length&3)||lines[group.side]?.get(group.id)!==group)return readers.invalidate();
 const at=locate(p,i);
 if(p[at]!==i)return readers.invalidate();
 group.area-=p[at+3];
 p.splice(at,4);
 if(!p.length)lines[group.side].delete(group.id);
 planesAt[i]=null;
}
// Bounding a plane by the closest member of its enclosing rectangle
// only skips a vote when even its entire glass area at that distance
// could not win. Removing a row can leave a wider, still safe box.
function enclose(group,u,y,weight){
 if(u<group.lo)group.lo=u;
 if(u>group.hi)group.hi=u;
 if(y<group.bottom)group.bottom=y;
 if(y>group.top)group.top=y;
 group.area+=weight;
}
function classify(i,a){
 const {lines,planesAt}=readers,old=planesAt[i];
 if(a){
  const dx=a[3]-a[0],dy=a[4]-a[1],dz=a[5]-a[2];
  const area=dy*Math.max(dx,dz);
  if(dy>=14&&area>=1320&&Math.min(dx,dz)<=6){
   const side=dx<dz?0:1;
   const x=a[0]+a[3],z=a[2]+a[5],id=side?z:x;
   const across=(side?x:z)/160,y=(a[1]+a[4])/160,weight=area/6400;
   if(old&&old.id===id&&old.side===side){
    const p=old.rows;
    if(!Array.isArray(p)||!p.length||(p.length&3)||lines[side].get(id)!==old)return readers.invalidate();
    const k=locate(p,i);
    if(p[k]!==i)return readers.invalidate();
    if(across===p[k+1]&&y===p[k+2]&&weight===p[k+3])return;
    old.area-=p[k+3];enclose(old,across,y,weight);
    p[k+1]=across;p[k+2]=y;p[k+3]=weight;
    return;
   }
   if(old)unlist(i,old);
   const map=lines[side];
   let group=map.get(id);
   if(!group){
    group={id,side,rows:[],lo:across,hi:across,bottom:y,top:y,area:0};
    map.set(id,group);
   }else if(!Array.isArray(group.rows)||!group.rows.length||(group.rows.length&3)||
            group.side!==side||group.id!==id)return readers.invalidate();
   enclose(group,across,y,weight);
   const p=group.rows;
   if(!p.length||i>p[p.length-4])p.push(i,across,y,weight);
   else p.splice(locate(p,i),0,i,across,y,weight);
   planesAt[i]=group;
   return;
  }
 }
 if(old)unlist(i,old);
}
// A new camera can run before the first geometry update on a live
// page. If it encounters a legacy entry, recover both directions from
// the resident panes, including clean rows, before casting its vote.
function rebuild(arena,frames,standing){
 fixedLens[0].valid=fixedLens[1].valid=false;
 readers.clearIndex();
 if(!arena)return;
 const {planesAt}=readers;
 planesAt.length=arena.count;
 readers.track(arena.count,arena,true,frames,standing,classify);
}
export function choosePanes(arena,frames,standing){
 display++;
 const {count}=arena,{planesAt}=readers,reset=readers.arena!==arena;
 // A join or replay can reuse the page's arena. The index follows
 // actual row edits, but its camera poses belong to a particular
 // round and set of render targets. Never reuse an earlier image.
 if(readers.newView(arena,s.flashReset,s.game,textures)){
  for(let i=0;i<2;i++){
   fixedLens[i].valid=false;complete[i]=false;poses[i]=null;last[i]=phase[i]=0;
  }
  for(const m of mirrors){m.reset=-1;m.rest=Infinity;}
 }
 if(reset||readers.invalid)return rebuild(arena,frames,standing);
 if(!arena.dirty&&count===readers.n)return readers.track(count,arena,false,frames,standing);
 fixedLens[0].valid=fixedLens[1].valid=false;
 for(let i=planesAt.length-1;i>=count;i--)if(planesAt[i])unlist(i,planesAt[i]);
 planesAt.length=count;
 readers.track(count,arena,false,frames,standing,classify);
 if(readers.invalid)rebuild(arena,frames,standing);
}
function tilt(view){return s.mirrorTilt??view.rotation.x;}
function yaw(view){return s.mirrorYaw??view.rotation.y;}
function best(view,side,retried=false){
 const cp=Math.cos(tilt(view)),fy=Math.sin(tilt(view));
 const tx=Math.sin(yaw(view)),tz=Math.cos(yaw(view));
 const tall=Math.tan(view.fov*.5),wide=tall*canvas.width/canvas.height;
 const at=side?view.at.z:view.at.x;
 let high=.0000005,choice=at,first=-1;
 const eye=side?view.at.x:view.at.z,eyeY=view.at.y;
 const along=side?-tx:-tz,right=side?tz:-tx;
 const depth=side?-tz:-tx,horizontal=side?-tx:tz;
 for(const group of readers.lines[side].values()){
  const p=group?.rows;
  if(!Array.isArray(p)||!p.length||(p.length&3)||group.side!==side){
   if(retried)continue;
   rebuild(readers.arena,readers.frames,readers.standing);
   return best(view,side,true);
  }
  const plane=group.id/160,offset=plane-at,d=Math.abs(offset);
  if(d<.105||d>(view.at.x>150?248:73))continue;
  const square=offset*offset;
  // The opening is at most one, v²/q is below one, and the incumbent
  // bias is 1.15. Leave a margin above 1.27 * 1.15 for roundoff.
  const du=Math.max(0,group.lo-eye,eye-group.hi);
  const dy=Math.max(0,group.bottom-eyeY,eyeY-group.top);
  const near=du*du+dy*dy+square+.64;
  if(group.area*d*1.47<near*near*high)continue;
  const deep=offset*depth,horiz=offset*horizontal;
  let total=0;
  for(let i=0;i<p.length;i+=4){
   const u=p[i+1]-eye,y=p[i+2]-eyeY;
   // Count the face visible to this lens. The old angular cone
   // could award the entire mirror to a large storefront at our
   // shoulder, leaving the glass straight ahead without the street.
   const across=deep+u*along,v=across*cp+y*fy;
   if(v<.07)continue;
   const h=wide*v-Math.abs(horiz+u*right);
   if(h< -1.42)continue;
   const k=tall*v-Math.abs(y*cp-across*fy);
   if(k< -1.42)continue;
   const opening=Math.min(1,.5+.352*Math.min(h,k));
   const q=(side?u*u+y*y+square:square+y*y+u*u)+.64;
   total+=p[i+3]*(.27+v*v/q)*opening*d/(q*q);
  }
  if(last[side]===plane)total*=1.15;
  if(total>high||total===high&&p[0]<first){high=total;choice=plane;first=p[0];}
 }
 last[side]=choice;return choice;
}
// A mirror that waits stands where it was drawn from (the mirrors' turns,
// below), so nobody looks for a better plane until its own turn. The look
// over every pane of the town was a sixth of a quiet picture's work.
const poses=[null,null];
// Keep a fixed view's winning plane and unjittered aperture. The
// incumbent already won with a smaller or equal preference, so the
// same vote cannot unseat it. Dirtied rows retire both fits. Any
// loose glass needs a fresh aperture even when the viewer is still.
const fixedLens=[{valid:false},{valid:false}];
// Paired, stratified positions inside a mirror texel. Take one only when
// a new image was already requested. The projector uses that same lens,
// so the reflected street stays fixed while the existing film integrates
// thin rails and rooflines at different points of their pixel footprint.
const grain=[3,1,-3,-1,1,-7,-1,7,7,5,-7,-5,5,-3,-5,3];
const phase=[0,0];
// The planar image is projected back into the actual lens which made it.
// Its angular extent need only cover the glass. Fit all potential readers
// (also narrow transoms and cut ends), not just the panes that won a vote.
// Keep the broad lens for moving shards, near crossings and wide walls.
function frameWindows(cam,side,plane,aspect){
 const v=readers.rect,words=readers.words,bits=readers.active;
 const a=side*2,at=cam.at,delta=plane-(side?at.z:at.x);
 if(Math.abs(delta)<2.5||!(aspect>0))return;
 const cx=Math.cos(cam.rotation.y),sx=Math.sin(cam.rotation.y);
 const cy=Math.cos(cam.rotation.x),sy=Math.sin(cam.rotation.x);
 const tall=Math.tan(cam.fov*.5),wide=tall*aspect;
 // The projection point is 30 m beyond the plate. Moving the eye .5 m
 // moves that point's intercept by at most .5*30/(30+range). Allow
 // another .125 m in the range for a face beside the selected plane.
 const away=Math.sign(delta),drift=15/(30+Math.abs(delta)-.625);
 const edgeX=Math.sqrt(1+wide*wide),edgeY=Math.sqrt(1+tall*tall);
 // Only rays in the original image can be sampled. Allow them a small
 // border for filtering, head motion and changes to the optical normal.
 let left=wide,right=-wide,low=tall,high=-tall;
 const line=stripAt(side,plane,bits.length),block=blockAt(side,plane,bits.length);
 const bank=readers.bands,free=readers.loose;
 for(let b=0;b*32<readers.n;b++){
  let mask=bits[b]&(free[b]|(bank[line+b]&bank[block+b]));
  while(mask){
   const i=b*32+31-Math.clz32(mask&-mask);mask&=mask-1;
   if(i>=readers.n)break;
   const k=6*i,word=words[i];
   if(word&0x1fff00){
    // An inclined shard can read the plane only while its transformed
    // box crosses it. Keep the full mirror there during the collapse.
    const f=readers.frames,j=16*((word>>>8)&8191),t=j+a;
    if(!f||!(f[j+15]>.5))return;
    const reach=Math.abs(f[t])*v[k+3]+Math.abs(f[t+4])*v[k+4]+Math.abs(f[t+8])*v[k+5];
    const centre=f[t]*v[k]+f[t+4]*v[k+1]+f[t+8]*v[k+2]+f[t+12];
    if(Math.abs(centre-plane)<=reach+.25)return;
    continue;
   }
   // The fan sits on its centre plane. Its cut arch can rise past the
   // stock's top at either end of a chord. Curved roof edges may read
   // the other mirror when almost vertical, so keep its full angle there.
   const arch=((word&0xe7e000ff)>>>0)===0xe7e0000a;
   if(arch){
    if(v[k+5]>=.05){
     if(!side&&Math.abs(v[k]-plane)<v[k+3]+.25)return;
     continue;
    }
    if(!side)continue;
   }
   const offset=Math.abs(v[k+a]+(arch?0:away*v[k+a+3])-plane);
   if(offset>.125)continue;
   const u=v[k+2-a]-(side?at.x:at.z),y=v[k+1]-at.y;
   const radius=v[k+5-a]+(arch?.065:0),height=v[k+4]+(arch?.97:0);
   const x=side?u:delta,z=side?delta:u;
   const across=-x*sx-z*cx,depth=across*cy+y*sy;
   const dx=x*cx-z*sx,dy=y*cy-across*sy;
   const span=radius*Math.abs(side?sx:cx);
   const far=depth+span*Math.abs(cy)+height*Math.abs(sy);
   // Include 2.3 mrad of reflected optical bow over the entire 30 m.
   const travel=drift+offset+.069;
   if(far<=-travel||Math.abs(dx)>far*wide+radius+edgeX*travel||
      Math.abs(dy)>far*tall+height+span+edgeY*travel)continue;
   let x0=Infinity,x1=-Infinity,y0=Infinity,y1=-Infinity;
   for(let j=0;j<4;j++){
    const q=j&1?radius:-radius,w=j&2?height:-height;
    const f=across-q*(side?sx:cx),g=y+w,beyond=f*cy+g*sy;
    if(beyond<=travel)return;
    const px=(dx+q*(side?cx:-sx))/beyond,py=(g*cy-f*sy)/beyond;
    // A held image can outlive a 0.5 m head movement. Bound the shift
    // perpendicular to the ray, plus the full 119 mm plane tolerance.
    const pad=travel*Math.sqrt(1+Math.max(px*px,py*py))/(beyond-travel);
    x0=Math.min(x0,px-pad);x1=Math.max(x1,px+pad);
    y0=Math.min(y0,py-pad);y1=Math.max(y1,py+pad);
   }
   if(x1< -wide||x0>wide||y1< -tall||y0>tall)continue;
   left=Math.min(left,x0);right=Math.max(right,x1);
   low=Math.min(low,y0);high=Math.max(high,y1);
  }
 }
 left=Math.max(-wide,left);right=Math.min(wide,right);
 low=Math.max(-tall,low);high=Math.min(tall,high);
 if(!(left<right&&low<high))return;
 // Centre the virtual film on the aperture. The four corner rays bound
 // the whole rectangle under the new perspective, including lens roll
 // induced by looking up a wall. The plane, eye and clip never move.
 // Perspective has more samples per solid angle near the rim. Where
 // one dimension limits the fit, move the other as little as possible.
 // Compare that fit, the centred fit and the intermediate one.
 const ux=(left+right)*.5,uy=(high+low)*.5;
 const spare=((right-left)/aspect-(high-low))*.5;
 const ax=Math.sign(ux)*Math.max(0,Math.abs(ux)+Math.min(0,spare)*aspect);
 const ay=Math.sign(uy)*Math.max(0,Math.abs(uy)-Math.max(0,spare));
 // The long side of a phone or monitor need not follow the street.
 // At this same optical centre, also measure the aperture turned a
 // quarter turn. The projector and coverage both use the actual
 // camera basis. Keep a little extra room for filtering at the edge.
 let bestWidth=tall*.993,ordinary=tall;
 let turned=Math.max(.29*tall,-left,right,-low/aspect,high/aspect);
 for(let k=0;k<3;k++){
  const u=k===0?ux:k===1?ax:(ux+ax)*.5,vv=k===0?uy:k===1?ay:(uy+ay)*.5;
  const q=cy-vv*sy,x=u*cx-q*sx,y=sy+vv*cy,z=-u*sx-q*cx;
  const turn=Math.atan2(-x,-z),pitch=Math.atan2(y,Math.hypot(x,z));
  const cr=Math.cos(turn),sr=Math.sin(turn),ct=Math.cos(pitch),st=Math.sin(pitch);
  let xSpan=0,ySpan=0,far=0,centre=0;
  for(let j=0;j<4;j++){
   const r=j&1?right:left,h=j&2?high:low,w=cy-h*sy;
   const dx=r*cx-w*sx,dy=sy+h*cy,dz=-r*sx-w*cx;
   const across=-dx*sr-dz*cr,range=across*ct+dy*st;
   if(range<=0){xSpan=Infinity;break;}
   far=Math.max(far,range);centre+=range*.25;
   xSpan=Math.max(xSpan,Math.abs(dx*cr-dz*sr)/(range*aspect));
   ySpan=Math.max(ySpan,Math.abs(dy*ct-across*st)/range);
  }
  // Pinhole sampling per solid angle varies as inverse depth cubed.
  // Favour the centre of the glass while accounting for the least
  // sampled edge. The greatest depth occurs at one of the corners.
  const extent=Math.max(.29*tall,xSpan,ySpan);
  const weight=.75*centre+.25*far;
  const width=extent*1.025*weight*Math.sqrt(weight);
  if(width<bestWidth&&extent<.958*tall){
   bestWidth=width;
   ordinary=extent*1.025;
   turned=Math.max(.29*tall,xSpan*aspect,ySpan/aspect);
   cam.rotation.y=turn;cam.rotation.x=pitch;cam.fov=2*Math.atan(ordinary);
  }
 }
 const field=turned*1.038;
 if(s.game===102&&field<ordinary*.92){
  // Turning the film is useful only when the whole aperture fits at
  // every jitter phase. The largest step is (7,5) sixteenths of a
  // pixel. Rotating a ray by d radians changes each component by at
  // most its length times d. Allow either target edge to round a pixel.
  const pixels=canvas.height*color.size;
  const step=(.875/Math.max(.38,Math.cos(cam.rotation.x))+.625)*field/Math.max(96,pixels);
  const shift=step*Math.sqrt(1+turned*turned*(1+aspect*aspect));
  const safe=.986*field*(1-shift);
  if(turned+shift<safe&&turned*aspect+shift<safe*(canvas.width*color.size-1)/(pixels+1)){
   cam.rotation.z=Math.PI*.5;
   cam.fov=2*Math.atan(field);
  }
 }
}
function windowCamera(view,out,side){
 const m=mirrors[side+1],pose=poses[side]??={at:{space:0,x:0,y:0,z:0},x:0,y:0,z:0,fov:0,clip:[0,0,0,0],set:false};
 if(pose.set&&!m.due){
  out.at.space=pose.at.space;out.at.x=pose.at.x;out.at.y=pose.at.y;out.at.z=pose.at.z;
  out.rotation.x=pose.x;out.rotation.y=pose.y;out.rotation.z=pose.z||0;out.fov=pose.fov;out.clip=pose.clip;
  return;
 }
 const held=fixedLens[side],at=view.at;
 const again=held.valid&&at.x===held.x&&at.y===held.y&&at.z===held.z&&
  view.fov===held.fov&&yaw(view)===held.yaw&&tilt(view)===held.tilt&&
  canvas.width===held.width&&canvas.height===held.height&&last[side]===held.plane;
 const plane=again?held.plane:best(view,side);
 if(!again){
  held.x=at.x;held.y=at.y;held.z=at.z;held.fov=view.fov;
  held.yaw=yaw(view);held.tilt=tilt(view);held.plane=plane;
  held.width=canvas.width;held.height=canvas.height;held.valid=true;held.fitted=false;
 }
 // No matching plane leaves the mirror at the eye. Clear the target
 // in empty space 3 and keep its camera current for readers.
 out.at.space=plane===(side?view.at.z:view.at.x)?3:1;
 out.at.y=view.at.y;
 out.at.x=side?view.at.x:2*plane-view.at.x;
 out.at.z=side?2*plane-view.at.z:view.at.z;
 // The glass itself is the near side of this view. Neither what lies
 // behind it nor the facade it hangs in is drawn.
 const way=(side?view.at.z:view.at.x)<plane?-1:1;
 clip[0]=side?0:way;clip[1]=0;clip[2]=side?way:0;clip[3]=-way*plane-.019;out.clip=clip;
 out.fov=view.fov;out.rotation.x=tilt(view);
 out.rotation.y=(side?Math.PI:0)-yaw(view);
 out.rotation.z=0;
 // Only skip a one-display image. Keep its plane and lens unchanged
 // so the receiver and its fallback use the same geometric tests.
 if(out.at.space===1&&bounded()&&!readers.mayRead(view,out,side,plane,canvas.width/canvas.height))out.at.space=3;
 if(out.at.space===1){
  if(held.fitted&&!readers.dynamic){
   out.rotation.y=held.turn;out.rotation.x=held.pitch;out.rotation.z=held.roll||0;out.fov=held.angle;
  }else{
   frameWindows(out,side,plane,canvas.width/canvas.height);
   held.turn=out.rotation.y;held.pitch=out.rotation.x;held.roll=out.rotation.z;held.angle=out.fov;held.fitted=true;
  }
  // An uncropped image has no spare edge for a phase shift.
  if(out.fov<view.fov){
   const j=phase[side],r=2*Math.tan(out.fov*.5)/(16*Math.max(96,canvas.height*color.size));
   out.rotation.y+=grain[j]*r/Math.max(.38,Math.cos(out.rotation.x));
   out.rotation.x+=grain[j+1]*r;
   phase[side]=(j+2)&15;
  }
 }
 complete[side]=out.at.space===1;
 pose.at.space=out.at.space;pose.at.x=out.at.x;pose.at.y=out.at.y;pose.at.z=out.at.z;
 pose.x=out.rotation.x;pose.y=out.rotation.y;pose.z=out.rotation.z;pose.fov=out.fov;
 for(let i=0;i<4;i++)pose.clip[i]=clip[i];
 pose.set=true;
}
const poolCamera=(view,out)=>{
  // The press pier looks down on the tidal basin. Everywhere else the
  // higher-priority plane is rainwater on the streets under the eye.
  const water=s.game===4||s.game===2&&s.waterfront&&(s.north===0||view.at.x>57||view.at.y>13);
  // Move the existing mirror up with the flood. Match the broad mean
  // surface ahead of the viewer, never an individual moving crest.
  const a=s.game===4?s.status?.tide?.age:-1;
  const z=view.at.z-12*Math.cos(yaw(view));
  const u=a>=0?Math.max(0,Math.min(1,(12*a-96-z+7)/17)):0;
  const v=Math.max(0,Math.min(1,(112-z)/18));
  const lift=4*u*u*(3-2*u)*v*v*(3-2*v);
  let plane=water?-1.2+lift:.014;
  if(s.game===102){
   // Keep Ocean Drive puddles at their true height. In open water,
   // on a quay or from the air the dominant mirror becomes the bay.
   // Beside the sky pool use the actual falling waterline in the tank.
   const p=view.at,level=s.status?.resort?.level||0;
   if(level>.015&&p.y>41.95+level&&p.y<53&&Math.abs(p.x-44)<14.5&&Math.abs(p.z+65.8)<7.2)plane=41.95+level;
   else{
    const boulevard=p.x>=-48&&p.x<=62&&p.z>=-155&&p.z<=137;
    const port=p.x>=-123&&p.x<=-99&&Math.abs(p.z)<120;
    const downtown=p.x>=-239&&p.x<=-171&&p.z>=-159&&p.z<=141;
    if(p.y>10||!(boulevard||port||downtown))plane=-.84;
   }
  }
  out.at.space=1;out.at.x=view.at.x;out.at.y=2*plane-view.at.y;out.at.z=view.at.z;
  // The street view already rejects pavement in underFoot. Clip at
  // the film itself so the reflected tyre meets its real contact edge.
  clip[0]=clip[2]=0;clip[1]=1;clip[3]=plane===.014?-.004:-plane-.019;out.clip=clip;
  out.fov=view.fov;out.rotation.x=-tilt(view);out.rotation.y=yaw(view);out.rotation.z=0;
 };
// A walk, a collapse or no more than the clouds asks for all three mirrors
// in every picture. They take turns then with the street around curved
// surfaces (silver.js), one image a picture, whichever was drawn longest ago,
// however slowly pictures come. One that no longer serves is drawn at once. A
// mirror that waits keeps both its texture and the projection that made it,
// so what stands stays where it belongs, and a request is kept until it is
// answered, also when the player and the debris come to rest.
const mirror=i=>{
 const m={side:i-4,request:mapUpdate(i),wanted:false,due:0,rest:Infinity,reset:-1,map:-1,width:0,height:0,x:0,y:0,z:0,yaw:0,tilt:0,fov:0,stamp:0};
 m.ask=who=>{picture(who+i);return m.due;};
 return m;
};
function current(m){
 return m.reset===s.flashReset&&m.map===s.map&&m.height===canvas.height&&m.width===canvas.width;
}
function serves(m,lens){
 const a=lens.at,f=lens.camera,{side}=m;
 const dx=Math.abs(a.x-m.x),dy=Math.abs(a.y-m.y),dz=Math.abs(a.z-m.z);
 // Rebuild immediately after the chosen wall breaks or a view was empty.
 // A reader looks past the glass to where the image stands (coverage.js,
 // beyondMirror), so half a meter of a walk moves nothing much in it.
 const stable=side<0||complete[side]&&readers.lines[side].has(Math.round(last[side]*160));
 return stable&&m.rest<Infinity&&current(m)&&
  Math.abs(m.yaw-s.mirrorYaw)+Math.abs(m.tilt-s.mirrorTilt)<f*.06&&Math.abs(m.fov-f)<f*.014&&
  dx+dy+dz<.5&&forecast.cityFxWeather[11]<.024;
}
let turn=-1;
const picture=onePicture(takeTurns);
// `rest`: the pictures since it was drawn, as a mirror's.
export const curved={due:0,rest:Infinity,ask(who){picture('curved'+who);return curved.due;}};
// The phone's street sketch does not sample wet asphalt. Riptide and
// flow.js still read the road mirror. Pools can reach the street, and
// the reservoir rows preceding the airborne spray can fall there too.
function roadVisible(){
 if(s.streetPainted||s.game===4||s.game===102||s.pools?.length)return true;
 const water=s.water;
 if(water)for(let i=0;i<water.length&&water[i+3]>9;i+=8){
  if(water[i+1]>-.22&&water[i+1]<.47)return true;
 }
 return false;
}
// Miami's road mirror also serves the sea and the roof pool. Only retire
// it below the pool, in calm water, when even the lower corner on the
// banked side of the lens is above the horizon. Allow for pixel jitter.
// takeTurns invalidates the parked image so looking down redraws it at once.
function aboveStreet(lens){
 const pitch=lens.rotation?.x,roll=lens.rotation?.z,f=lens.camera,y=lens.at?.y;
 if(!(y>.72&&y<30&&pitch>f*.5+.047&&pitch<1.58&&f>.1&&f<2.3&&Math.abs(roll)<.19)||
    xr.active||s.playing||s.loading||s.syncing||s.miamiChop!==false)return false;
 const slope=Math.tan(.5*f)*(1+Math.abs(roll)*canvas.width/canvas.height);
 return Math.sin(pitch)>Math.abs(Math.cos(pitch))*slope+.045;
}
function takeTurns(){
 curved.due=0;
 if(turn===display){for(const m of mirrors)m.due=0;return;}
 turn=display;
 const lens=s.streetLens,visible=s.ready&&s.curtain.open,open=visible&&lens;
 const direct=xr.active&&s.vrDirect;
 const road=(!pointer.touch&&!direct||visible&&(roadVisible()||direct&&s.game===2&&s.waterfront))&&!(open&&s.game===102&&aboveStreet(lens));
 // The direct headset material reflects from light cells and sky.
 // Parking both glass cameras also parks their visibility lists. Leaving
 // VR invalidates the parked images before either can be sampled again.
 const glass=!direct&&(!pointer.touch||visible&&readers.arena?.count);
 let next=null,busy=false;
 for(const m of mirrors){
  // The coverage lists and the draw share this answer. Invalidate the
  // cached projection too, so the first new reader gets a fresh image
  // even if the lens and the geometry have otherwise stood still.
  if(!(m.side<0?road:glass)){
   m.due=0;m.rest=Infinity;m.wanted=true;continue;
  }
  m.rest++;
  // The clouds and the dusk ask once a second and once in sixty pictures.
  if(m.request()||open&&!current(m)||visible&&s.skyMotion&&m.rest>60&&Math.abs(time.now-m.stamp)>1)m.wanted=true;
  m.due=+(m.wanted&&!(open&&serves(m,lens)));
  if(m.due)busy=true;
  // Reuse a water view for at most two more frames, only while its
  // projection still serves. A turn, jump, resize or reset draws now.
  else if(m.wanted&&(!direct||m.side>=0||m.rest>=3)&&(!next||m.rest>next.rest))next=m;
 }
 // A side that was never drawn (2) waits for nothing, another for mirrors that
 // a turn of the eye asks for, twelve pictures at the most.
 curved.rest++;
 if(s.curvedDue&&(s.curvedDue>1||(busy?curved.rest>12:!next||curved.rest>=next.rest))){curved.due=1;curved.rest=0;s.curvedDue=0;}
 else if(next&&!busy)next.due=1;
 for(const m of mirrors)if(m.due){
  m.wanted=false;m.rest=open?0:Infinity;m.reset=s.flashReset;m.map=s.map;m.width=canvas.width;m.height=canvas.height;m.stamp=time.now;
  if(open){const a=lens.at;m.x=a.x;m.y=a.y;m.z=a.z;m.yaw=s.mirrorYaw;m.tilt=s.mirrorTilt;m.fov=lens.camera;}
 }
}
// coverage.js lists for each of these what it sees, when it is drawn.
const mirrors=[mirror(3),mirror(4),mirror(5)];
export const [pool,west,south]=mirrors;
export const passes=[
 {label:"Road reflections",shader:"inPool",target:["stillPool","poolZ"],times:()=>pool.ask('draw'),camera:poolCamera},
 {label:"Glass across the avenue",shader:"inWindow",target:["westGlass","westGlassZ"],times:()=>west.ask('draw'),camera:(view,out)=>windowCamera(view,out,0)},
 {label:"Glass across the street",shader:"inWindow",target:["southGlass","southGlassZ"],times:()=>south.ask('draw'),camera:(view,out)=>windowCamera(view,out,1)}
];
