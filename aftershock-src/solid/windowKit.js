// Append to a caller's pen in metres. The rectangle includes the sill and
// lintel. z is the outside wall face, facing is +1 or -1 along the pen's Z.
// Rotate the whole bay with pen(x,y,z,side). Finish with sash(site,d,frame,
// seat,bay,reveal) or d.send(site,'sash',frame,seat,bay) for a clear opening.
// Allow 0.30 m inwards for dressed residential windows. A storefront takes
// 0.4875 m inwards with its standard shelf and 0.375 m out to the awning rail.
import {density,limit,transparent} from './matter.js';
import {S,U,cell} from './runs.js';

const setting=(value,fallback)=>Number.isFinite(value)?value:fallback;

// Profiles below use 12.5 mm cells. Share joint coordinates and leave the
// final snap to the pen, including when the bay origin is between cells.
function profile(d,x0,y0,x1,y1,z,facing){
 const w=(x1-x0)*U,h=(y1-y0)*U;
 if(!Number.isFinite(w+h+x0+y0+z))return {w:0,h:0};
 // Preserve the caller's exact edges. At a half-cell origin, round all
 // internal joints to the same side of the tie, even on a reversed pen.
 const x=x0+1e-9,y=y0+1e-9,face=z+1e-9;
 const p=(l,b,k,r,t,f,m)=>d(l===0?x0:x+l*S,b===0?y0:y+b*S,face+(facing<0?-f:k)*S,
  r===w?x1:x+r*S,t===h?y1:y+t*S,face+(facing<0?-k:f)*S,m);
 return {w,h,p};
}
function cloth(a){
 a[8]=.068;
 if(a[6]===39||a[6]===46)a[10]=7; // woven folds in the surface shader
}
// The blade runs across the long axis, including on a quarter-turned pen.
function section(a){
 return (a[4]-a[1])*Math.min(a[3]-a[0],a[5]-a[2]);
}

// The two tapes run against the room edge of every blade. They never cross
// the blade stock, so trimming the sash doesn't split every slat in three.
function blinds(p,l,b,r,t,z,depth,lift,tilt,slat,cord){
 const back=z-depth,head=t-4,travel=head-b-2;
 const total=Math.min(24,Math.round(travel/5)),count=Math.round(total*(1-lift));
 const stored=total-count,stack=Math.ceil(stored/6);
 const foot=b+(travel-Math.ceil(total/6))*lift;
 const start=foot+2+stack,drop=head-start;
 // Fit whole blades to the drop. Keep the last one as close to the foot
 // as the first is to the head, with at most 24 across a tall opening.
 const pitch=drop/Math.max(1,count),angle=Math.abs(tilt);
 const edge=back+1,front=z-Math.round((depth-3)*angle*angle);
 const split=edge+Math.floor((front-edge)/2);
 // Physical section in square cells, independent of the tilt envelope.
 // Pack the same stock into the foot as the blind is drawn up.
 const metal=density[slat]>2000,area=(depth-1)*(metal?.024:.15);
 p(l,head,back,r,t,z,slat)[8]=metal?.045:.18;
 p(l,foot,back,r,foot+2,z,slat)[8]=metal?.06:.24;
 if(stack){
  const bundle=p(l,foot+2,edge,r,start,z,slat);
  bundle[8]=area*stored/section(bundle);
 }
 const inset=Math.min(13,(r-l)*.18);
 for(const x of [l+inset,r-inset-1])p(x,foot+2,back,x+1,head,edge,cord)[8]=.23;
 for(let i=0;i<count;i++){
  const centre=head-(i+.5)*pitch;
  if(angle<.15){
   const a=p(l,centre-.5,edge,r,centre+.5,front,slat);
   a[8]=area/section(a);
  }else{
   // Two stepped half-chords share a one-cell seam. Reverse which edge
   // catches the light without changing the pitch or the number of slats.
   const half=.5+.5*(pitch-1)*angle,y=centre-half,top=centre+half;
   const inner=p(l,tilt<0?centre-.5:y,edge,r,tilt<0?top:centre+.5,split,slat);
   const outer=p(l,tilt<0?y:centre-.5,split,r,tilt<0?centre+.5:top,front,slat);
   inner[8]=outer[8]=area/(section(inner)+section(outer));
  }
 }
 // The wand hangs in front of the moving bottom rail even when fully raised.
 const x=l+2,end=t-Math.min(38,(t-b)*.65);
 p(x,end+4,back-1,x+1,t-1,back,54)[8]=.21;
 p(x,end,back-2,x+1,end+4,back,55)[8]=.19;
}

// z touches the glass side of the headrail. Positive depth extends into
// the room (-Z). openRatio is lift from 0 down to 1 stacked, or pass
// {lift,tilt} for independent tilt from -1 to +1, with 0 horizontal.
export function venetianBlinds(d,x0,y0,x1,y1,z,depth=.075,openRatio=.4,slatMat=41,cordMat=46){
 const {w,h,p}=profile(d,x0,y0,x1,y1,z,depth);
 if(Math.round(w)<12||Math.round(h)<16)return;
 const lift=typeof openRatio==='number'?openRatio:openRatio?.lift;
 blinds(p,0,0,w,h,0,limit(cell(Math.abs(setting(depth,.075))),3,10),
  limit(setting(lift,.4),0,1),limit(setting(openRatio?.tilt,.5),-1,1),slatMat,cordMat);
}

// Through muntins partition real panes. The bar owns the joint, so losing
// one lite cannot reveal a second sheet of glass behind it.
function lights(p,l,b,r,t,z,nx,ny,bar,barMat,glass){
 let x=l;
 for(let i=1;i<=nx;i++){
  const X=i===nx?r:l+Math.round((r-l+bar)*i/nx)-bar;
  if(i<nx)p(X,b,z-1,X+bar,t,z+3,barMat);
  let y=b;
  for(let j=1;j<=ny;j++){
   const Y=j===ny?t:b+Math.round((t-b+bar)*j/ny)-bar;
   p(x,y,z,X,Y,z+2,glass);
   if(j<ny)p(x,Y,z-1,X,Y+bar,z+3,barMat);
   y=Y+bar;
  }
  x=X+bar;
 }
}

function surround(p,w,h,opts,deep){
 const stone=opts.sillMat??28,lintel=opts.headerMat??(deep?28:7);
 const sill=deep?11:8,head=h-11;
 // Weathering, throated nose and room-side stool.
 p(0,0,-18,w,sill-3,deep?7:4,stone);
 p(0,sill-3,-21,w,sill,deep?11:7,stone);
 p(0,head,-18,w,h-2,1,lintel);
 p(0,h-2,-16,w,h,4,stone);
 const key=Math.min(8,w*.1);
 p(w*.5-key,head,1,w*.5+key,h-2,3,deep?51:stone);
 for(const x of [0,w-4])p(x,sill,-18,x+4,head,0,opts.casingMat??(deep?51:40));
 return {sill,head};
}

function dressing(p,l,b,r,t,opts,style){
 // The usual raised position clears the check rail and the lower light.
 const usual=style==='curtains'?.85:style==='blinds'?.65:.44;
 const lift=limit(setting(opts.openRatio,usual),0,1);
 const fabric=opts.fabricMat??39;
 if(style==='blinds'){
  blinds(p,l,b,r,t,-16,6,lift,limit(setting(opts.tilt,.5),-1,1),opts.slatMat??41,opts.cordMat??46);
 }else if(style==='roman'){
  // The shorter tiers gather above the batten. Step the entire lining
  // forward so the folds also read from the street.
  const top=t-4,hem=b+(top-b-10)*lift;
  p(l,top,-21,r,t,-16,40);
  const spacing=Math.min(16,(top-hem)/3);
  let y=hem;
  for(let i=0;i<4;i++){
   const Y=i===3?top:y+spacing*(.5+.25*i);
   p(l,y,-23+i,r,Y,-20+i,fabric)[8]=.046;
   y=Y;
  }
  p(l,hem-1,-23,r,hem,-19,40);
 }else if(style==='curtains'){
  const top=t-3,width=(r-l)*.5,reach=width-(width-Math.min(12,width*.6))*lift;
  const tied=lift>.55,waist=tied?reach*.67:reach,folds=limit(Math.round(waist/6),2,6);
  p(l,top,-23,r,t,-16,55);
  for(const right of [false,true]){
   const panel=(x,y,z,X,Y,Z,m)=>right?p(r-X,y,z,r-x,Y,Z,m):p(l+x,y,z,l+X,Y,Z,m);
   for(let i=0;i<folds;i++){
    const z=i%2?-22:-21;
    cloth(panel(waist*i/folds,b+(i%3),z,waist*(i+1)/folds,top,z+2,fabric));
   }
   if(tied){
    // Fan the leading pleat out above and below its brass holdback.
    const drop=top-b,step=(reach-waist)*.5;
    for(let j=0;j<2;j++){
     const x=waist+j*step,z=j?-22:-21;
     cloth(panel(x,b+drop*(.54+j*.21),z,x+step,top,z+2,fabric));
     cloth(panel(x,b+j,z,x+step,b+drop*(.27-j*.13),z+2,fabric));
    }
    const y=b+Math.round(drop*.38);
    panel(0,y,-23,waist,y+2,-22,55)[8]=.11;
   }
  }
 }
}

// Six-over-one, with a more compact upper pattern for narrow openings.
// dressing: 'blinds' (default), 'roman', 'curtains' or 'none'. openRatio
// raises the shade or parts the curtains. All *Mat options are material IDs.
export function doubleHungWindow(d,x0,y0,x1,y1,z,facing=1,opts={}){
 const {w,h,p}=profile(d,x0,y0,x1,y1,z,facing);
 if(Math.round(w)<32||Math.round(h)<48)return;
 const frame=opts.frameMat??41;
 const glass=transparent(opts.glassMat)?opts.glassMat:10;
 const {sill,head}=surround(p,w,h,opts,false),mid=Math.round((sill+head)*.5);
 // The upper sash runs outside the lower. The two check rails lap at
 // their backs, with a small bronze fastener on the room side.
 for(const x of [4,w-7]){
  p(x,sill,-12,x+3,mid+1,-7,frame);
  p(x,mid-1,-7,x+3,head,-3,frame);
 }
 p(7,sill,-12,w-7,sill+6,-7,frame);
 p(7,mid-3,-12,w-7,mid+1,-7,frame);
 p(7,mid-1,-7,w-7,mid+3,-3,frame);
 p(7,head-4,-7,w-7,head,-3,frame);
 p(w*.5-3,mid-1,-15,w*.5+3,mid+1,-12,55);
 p(7,sill+6,-11,w-7,mid-3,-9,glass);
 lights(p,7,mid+3,w-7,head-4,-6,w<84?2:3,h<88?1:2,2,frame,glass);
 dressing(p,4,sill+1,w-4,head,opts,opts.dressing??'blinds');
}

// Recessed plate glass with divided transom, glazed enamel stallriser,
// stone counter and a pair of projecting iron awning arms.
export function storefrontWindow(d,x0,y0,x1,y1,z,facing=1,opts={}){
 const {w,h,p}=profile(d,x0,y0,x1,y1,z,facing);
 if(Math.round(w)<40||Math.round(h)<60)return;
 const iron=opts.frameMat??29,trim=opts.trimMat??55;
 const base=limit(Math.round(h*.19),15,44),head=h-7,bar=head-limit(Math.round(h*.18),10,40);
 const panels=limit(Math.ceil((w-12)/192),1,4);
 p(0,0,-18,w,5,1,20);
 const enamel=opts.bulkheadMat??35;
 p(0,5,-18,w,base-4,-2,enamel)[8]=.075;
 p(0,base-4,-18,w,base,3,opts.sillMat??28);
 p(0,5,-2,w,7,0,trim);
 const span=(w-4)/panels;
 for(let i=0;i<=panels;i++){
  const x=i===panels?w-4:span*i;
  p(x,7,-2,x+4,base-4,0,iron);
  if(i<panels&&base>=24){
   p(x+9,11,-2,x+span-5,base-8,-1,trim)[8]=.045;
   p(x+10,12,-1,x+span-6,base-9,0,enamel)[8]=.11;
  }
 }
 p(0,head,-18,w,h,1,iron);
 p(0,h-2,1,w,h,4,trim);
 for(const x of [0,w-6]){
  p(x,base,-18,x+6,head,0,iron);
  p(x+1,base,0,x+5,head,1,trim);
  if(opts.brackets!==false){
   p(x+1,head-10,1,x+5,head,3,iron);
   p(x+1,head-4,3,x+5,head,27,iron);
   p(x+1,head-8,3,x+5,head-4,10,iron);
  }
 }
 if(opts.brackets!==false)p(1,head-4,27,w-1,head,30,trim);
 p(6,base,-13,w-6,base+4,-3,iron);
 p(6,bar-5,-14,w-6,bar,-3,iron);
 p(6,bar-4,-3,w-6,bar-2,0,trim);
 lights(p,6,base+4,w-6,bar-5,-9,panels,1,5,iron,transparent(opts.glassMat)?opts.glassMat:10);
 lights(p,6,bar,w-6,head,-10,panels*limit(Math.round(w/(panels*50)),2,5),1,3,trim,47);
 // Shelf and paired knees stop short of the jambs. Omit beside stairs.
 if(opts.shelf!==false){
  const edge=-18-limit(cell(setting(opts.shelfDepth,.25)),6,32);
  p(4,base-4,edge,w-4,base,-18,opts.shelfMat??9);
  p(4,base-4,edge-1,w-4,base-2,edge,trim);
  for(const x of [7,w-10]){
   p(x,base-8,edge+3,x+3,base-4,-18,iron);
   p(x,5,-21,x+3,base-8,-18,iron);
  }
 }
}

// A paired oak or walnut casement with a rebated central stile, leaded
// lights and a bronze espagnolette. The drapes share the lintel recess.
export function casementWindow(d,x0,y0,x1,y1,z,facing=1,opts={}){
 const {w,h,p}=profile(d,x0,y0,x1,y1,z,facing);
 if(Math.round(w)<40||Math.round(h)<48)return;
 const frame=opts.frameMat??40;
 const {sill,head}=surround(p,w,h,opts,true),c=w*.5,y=Math.round((sill+head)*.5);
 for(const x of [4,w-8])p(x,sill,-12,x+4,head,-4,frame);
 p(8,sill,-12,w-8,sill+5,-4,frame);
 p(8,head-4,-12,w-8,head,-4,frame);
 p(c-3,sill+5,-12,c+3,head-4,-4,frame);
 p(c-1,sill,-4,c+1,head,-2,opts.casingMat??51);
 p(c-1,y-6,-14,c+1,y+6,-12,55);
 p(c+1,y,-14,c+5,y+2,-12,55);
 const rows=limit(Math.round((head-sill-9)/38),2,4);
 for(const right of [false,true]){
  lights(p,right?c+3:8,sill+5,right?w-8:c-3,head-4,-9,w<65?1:2,rows,1,
   opts.muntinMat??29,transparent(opts.glassMat)?opts.glassMat:10);
 }
 dressing(p,4,sill+1,w-4,head,opts,opts.dressing??'curtains');
}
