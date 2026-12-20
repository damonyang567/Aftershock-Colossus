import {vanDie,vanEnamel} from './vanFinish.js';
import {floorFinish} from './belly.js';
import {tankRoll,tankSkin} from './games/tankPaint.js';
import {castings} from './solid/foundry.js';
import {porterFinish} from './solid/porterFinish.js';
import {pad,stations} from './games/airframe.js';
// Share the loft stations with the physical shell. Emit a binary
// search over constant sections so each vertex needs 3–4 comparisons.
const real=n=>Number(n).toFixed(7);
const section=v=>"vec3f("+v.map(real).join(",")+")";
function flightLoft(a,b){
 if(b-a===1){
  const lo=stations[a],hi=stations[b];
  const delta=lo.slice(1).map((x,i)=>(hi[i+1]-x)/(hi[0]-lo[0]));
  return "return "+section(lo.slice(1))+"+(x-("+real(lo[0])+"))*"+section(delta)+";";
 }
 const m=(a+b)>>1;
 return "if(x<"+real(stations[m][0])+"){"+flightLoft(a,m)+"}"+flightLoft(m,b);
}
// Formed metal, moulded rubber and laminated glass have two surfaces:
// an exact cuttable shell, and the continuously varying tangent of
// the press tool. Carry both in the original frame of each fragment.
export const shader=`
const airframePad=${section(pad)};
fn flightSection(at:f32)->vec3f{
 let x=clamp(at,-2.59,2.768);
 ${flightLoft(0,stations.length-1)}
}
fn shellRadius(v:f32)->f32{
 return pow(max(.0,1.-pow(min(1.,abs(v)),2.51)),.426);
}
// Interpolate a surviving point within its pre-cut row. In particular,
// a fresh edge isn't projected out to the old extent of the entire row.
fn fitHull(p:vec3f,lo:vec3f,hi:vec3f,key:u32)->vec3f{
 let q=p-airframePad;
 let center=(lo.x+hi.x)*.5-airframePad.x;
 let j=clamp(floor((center+2.59)/.0875),0.,60.);
 let orig=flightSection(-2.59+(j+.5)*.0875);
 let row=f32((key>>5u)&31u)-10.;
 let span=round((airframePad.y+orig.y+(vec2f(row,row+1.)*.1)*orig.z)*80.);
 let a=clamp((p.y*80.-span.x)/max(1.,span.y-span.x),0.,1.);
 let u=(row+a)*.1;
 let former=flightSection(q.x);
 let z=orig.x*max(.05272,shellRadius((row+.5)*.1));
 let edge=round((airframePad.z+sign(q.z)*z)*80.)*.0125-airframePad.z;
 let t=clamp(q.z/max(.001,abs(edge)),-1.,1.);
 return airframePad+vec3f(q.x,former.y+former.z*u,former.x*shellRadius(u)*t);
}
// Analytic gradient of the superelliptic cabin. Blend its longitudinal
// tangent across the station boundaries without moving the cut edge.
fn hullTangent(q:vec3f)->vec3f{
 let a=flightSection(q.x);
 let delta=(flightSection(q.x+.113)-flightSection(q.x-.113))*4.42477876;
 let uv=vec2f(q.y-a.y,q.z)/a.zx;
 let grad=vec2f(2.51,2.347418)*sign(uv)*pow(abs(uv),vec2f(1.51,1.347418))/a.zx;
 let along=-dot(grad,vec2f(delta.y+uv.x*delta.z,uv.y*delta.x));
 var n=vec3f(along,grad);
 n.x+=7.36*smoothstep(2.584,2.746,q.x)-3.39*(1.-smoothstep(-2.584,-2.357,q.x));
 return n*inverseSqrt(max(.000001,dot(n,n)));
}
fn flightNormal(n:vec3f,id:u32)->vec3f{
 if(id>0u){return (cityFxFrames[id]*vec4f(n,0.)).xyz;}
 return n;
}
fn patternPoint(local:vec3f,frame:vec4f)->vec3f{
 let r=local.xz-frame.xy;
 return vec3f(dot(r,frame.zw),local.y,dot(r,vec2f(-frame.w,frame.z)));
}
fn formVector(n:vec3f,frame:vec4f)->vec3f{
 return vec3f(frame.z*n.x-frame.w*n.z,n.y,frame.w*n.x+frame.z*n.z);
}
fn surfaceVector(n:vec3f,frame:vec4f,id:u32)->vec3f{
 let p=formVector(n,frame);
 if(id==0u){return p;}
 return (cityFxFrames[id]*vec4f(p,0.)).xyz;
}
fn cubeTerm(t:f32)->f32{return t*t*t;}
// Fit the outermost voxel vertices to the manufactured surface,
// preserving the boundary of every cut. The top and inside of the
// shell share the displacement. Creases retain their measured depth.
fn lampHeight(t:f32)->f32{
 let s=1.-max(.0,t);
 return 5.92+1.081*(1.-s*s*s)+.061*t;
}
fn lampStrip(key:u32)->f32{return f32(((key>>5u)&31u)+((key&1u)<<5u));}
fn fitLamp(p:vec3f,lo:vec3f,hi:vec3f,key:u32)->vec3f{
 let row=lampStrip(key);
 let positive=select(1.,-1.,(key&4u)!=0u);
 let ax=select(2u,0u,(key&2u)!=0u);
 let along=positive*((p[ax]-lo[ax])/max(.001,hi[ax]-lo[ax])-.5);
 let cell=(row+along)/42.;
 let r=select(.045,.035,row>=14.);
 let bottom=round((lampHeight((row-1.)/42.)-r)*80.);
 let top=round((lampHeight(row/42.)+r)*80.);
 let side=clamp(2.*(p.y*80.-bottom)/max(1.,top-bottom)-1.,-1.,1.);
 let turn=(1.-cell)*(1.-cell)*1.263+.02375;
 let radius=mix(.045,.035,smoothstep(.201,.424,cell));
 let y=lampHeight(cell)+side*radius*sqrt(1.+turn*turn);
 return vec3f(p.x,y,p.z);
}
// Match the pressed taxi grille's lower haunch and upper corners.
fn taxiGrille(z:f32)->vec2f{
 let t=clamp((abs(z)-.315)/.119,0.,1.);
 let b=clamp((abs(z)-.381)/.052,0.,1.);
 return vec2f(.536+.126*t*t,.789-.075*z*z-.047*b*b);
}
// The front seals and opposing faces of the curved lamps are pressed
// against one die. Find their edges at the vertex, not the strip centre.
fn frontLampEdge(z:f32,w:f32,sill:f32)->vec2f{
 let q=abs(z);let edge=q/(w-.086);
 let a=clamp((q-w+.147)/.069,0.,1.);
 let b=clamp((q-w+.193)/.109,0.,1.);
 return vec2f(.539+.014*edge+.021*a*a,sill-.153-.033*edge*edge-.026*b*b);
}
fn tailLampEdge(z:f32,w:f32,left:f32)->vec2f{
 let q=abs(z);let edge=q/(w-.086);
 let a=clamp((q-left)/.138,0.,1.);let b=clamp((w-.079-q)/.087,0.,1.);
 let lo=.636+.014*edge-.028*a;
 return vec2f(lo,lo+(.22-.046*edge)*min(1.,min(a*1.63,b*1.97)));
}
fn taxiLens(z:f32)->vec2f{
 let s=abs(z);let v=s/.852;
 let t=clamp((s-.791)/.069,0.,1.);let u=clamp((s-.745)/.109,0.,1.);
 return vec2f(.5505+.014*v+.021*t*t,.7665-.033*v*v-.026*u*u);
}
${castings}
${tankRoll}
// Side panes, plated channels and painted posts use the same four
// stations. Adjacent rows must meet at their common height even when
// two stations snapped to different cells on the collision lattice.
fn sashStations(t:f32,ends:vec4f,rim:vec4f)->vec3f{
 let u=clamp((t-.849)/.151,0.,1.);let round=.048*u*u;
 let front=mix(rim.w,ends.z,t)+.051*t*(1.-t)-round-.119;
 let back=mix(rim.z,ends.w,t)-.076*t*(1.-t)+round;
 let rubber=select(.21,.138,ends.w< -1.2)+(ends.w-rim.z)*.05*(1.-t)+.02;
 return vec3f(front,-.151-.049*t,back+rubber);
}
// Fit the mirror's back and its silver face to the same rolled edge.
// Interior tool cuts retain their own coordinates in the remaining shell.
fn mirrorFrame(q:vec3f,middle:vec3f,w:f32,base:f32,glass:bool)->vec3f{
 let v=clamp((q.y-base-.08225)/.0575,-1.,1.);
 let centre=clamp((middle.y-base-.08225)/.0575,-1.,1.);
 let t=sqrt(max(.0001,1.-v*v));let mid=sqrt(max(.0001,1.-centre*centre));
 let width=select(.112,.102,glass);
 let outer=sign(abs(q.z)-abs(middle.z));
 let expected=w+.061+outer*width*mid;
 let a=select(.774-.012*mid,.792+.071*mid,q.x>middle.x);
 let b=select(.774-.012*t,.792+.071*t,q.x>middle.x);
 let rear=select(-.0125,0.,q.x>middle.x);
 let near=select(a,.774-.012*mid+rear,glass);
 let edge=select(b,.774-.012*t+rear,glass);
 let u=select(q.x,edge,abs(q.x-near)<.0175);
 let z=select(q.z,sign(q.z)*(w+.061+outer*width*t),abs(abs(q.z)-expected)<.021);
 return vec3f(u,q.y,z);
}
// The hood and the folded return beneath it close on one die.
// Test the final lateral coordinate, after rounding the wing.
fn coachDeck(x:f32,z:f32,fit:vec4f,rim:vec4f)->f32{
 let a=clamp((x-rim.w)/(fit.y-rim.w),0.,1.);
 let b=clamp((rim.z-x)/(rim.z-fit.z),0.,1.);
 let rise=rim.x+.031-.058*a-.123*a*a+(.02+.047*clamp((-x-.47)*.81,0.,1.))*clamp(-x*1.9,0.,1.)-.038*b-.065*cubeTerm(b)*b;
 let w=abs(z)/fit.x;
 return rise-.018*w*w-.047*cubeTerm(w)*w+.012*clamp(1.-abs(w-.786)/.068,0.,1.);
}
// Both bends approach the same rolled header. Adding their full
// drops independently leaves a window corner standing above the roof.
fn coachBends(u:f32,v:f32)->vec2f{
 let t=vec2f(u*u,v*v);
 return t*(vec2f(.029,.031)+vec2f(.038,.04)*t);
}
fn coachRoofNormal(q:vec3f,fit:vec4f,ends:vec4f)->vec3f{
 let l=(ends.z-ends.w)*.5+.054;
 let u=(q.x-(ends.z+ends.w)*.5)/l;let v=q.z/(fit.x-.19);
 let slope=vec2f((.058*u+.152*cubeTerm(u))/l,(.062*v+.16*cubeTerm(v))/(fit.x-.19));
 let bend=slope*(1.-13.75*coachBends(u,v).yx);
 return vec3f(bend.x,1.,bend.y);
}
fn coachRoof(x:f32,z:f32,fit:vec4f,ends:vec4f)->f32{
 let u=(x-(ends.z+ends.w)*.5)/((ends.z-ends.w)*.5+.054);
 let v=z/(fit.x-.19);
 let drop=coachBends(u,v);
 return fit.w-drop.x-drop.y+13.75*drop.x*drop.y;
}
// A single transverse section carries the lamp pockets, bumpers and
// cheeks through the last turn of each quarter panel.
fn coachSide(x:f32,y:f32,fit:vec4f,rim:vec4f)->f32{
 let forward=clamp((x-fit.y+.647)/.647,0.,1.);
 let back=clamp((fit.z+.681-x)/.681,0.,1.);
 let v=(y-.55)/.467;
 let top=clamp((y-.753)/(rim.x-.723),0.,1.);
 return fit.x-.124*cubeTerm(forward)-.127*cubeTerm(back)-.029*v*v-.031*clamp((.379-y)/.15,0.,1.)-.052*top*top;
}
${vanDie}
fn laminateAt(p:vec3f,lo:vec3f,hi:vec3f,key:u32,material:u32)->vec3f{
 let form=key&31u;
 if(form==26u&&underpan(material)){return p;}
 if(form==28u&&(material==18u||material==46u)){
  // Each intact course of silk turns in one cell at its upper rim.
  // A torn course keeps its exact remaining volume and open edge.
  let w=30.-2.*f32((key>>5u)&7u);
  let uncut=all(abs((hi-lo)*80.-vec3f(w,3.,w))<vec3f(.02));
  if(p.y==lo.y||!uncut){return p;}
  let step=select(vec2f(.0125),vec2f(-.0125),p.xz==hi.xz);
  return p+vec3f(step.x,0.,step.y);
 }
 if(form==0u&&(material==32u||material==29u)){return fitValve(p,lo,hi,key);}
 if(form<8u&&material==11u){return fitLamp(p,lo,hi,key);}
 if(form>=30u){return fitHull(p,lo,hi,key);}
 if(form==29u){
  let style=(key>>5u)&31u;
  if(style>0u&&style<=24u){return vanPoint(p,lo,hi,style,material);}
  if(style>=26u&&style<=29u){return tankPoint(p,lo,hi,style);}
  return p;
 }
 let idx=((key>>5u)&31u)*4u;
 let frame=cityFxForms[idx];let fit=cityFxForms[idx+1u];let ends=cityFxForms[idx+2u];let rim=cityFxForms[idx+3u];
 let kind=key&31u;
 let q=patternPoint(p,frame);
 let middle=patternPoint((lo+hi)*.5,frame);
 let width=fit.x;
 if(((kind==26u&&material==56u)||(kind==13u&&material==54u))&&abs(middle.x-.8)<.123&&abs(middle.y-rim.x-.082)<.067){
  let shaped=mirrorFrame(q,middle,width,rim.x,kind==13u);
  return p+formVector(shaped-q,frame);
 }
 if(kind==23u){
  let taper=clamp((q.y-fit.w-.025)/.1625,0.,1.);
  let inset=vec2f((q.x+.4)*.087,q.z*.17)*taper;
  return p-vec3f(frame.z,0.,frame.w)*inset.x-vec3f(-frame.w,0.,frame.z)*inset.y;
 }
 if(kind==12u||kind==28u){
  // Project just the rolled edge of each tyre strip onto the same
  // ellipse. Adjacent strips share a lip and the hub stays separate.
  let axle=select(ends.y,ends.x,q.x>0.);
  let delta=vec2f(q.x-axle,middle.y-.327);
  let r2=dot(delta,delta);
  // A rim has two separate borders. The tyre and the outer flange
  // meet at the bead. The rotor and flange meet one rim width in.
  let outer=abs(delta.x)>abs(middle.x-axle);
  // A short remnant often has both ends within the half-cell
  // tolerance. Only its original outward margin follows the arc.
  let tread=kind==12u&&outer&&r2>.314*.314&&r2<.34*.34;
  let gauge=2.*abs(q.z-middle.z);
  let ring=kind==28u&&gauge>.15&&material!=29u;
  let plate=kind==28u&&(material==11u||(material==56u&&gauge>.032&&gauge<.061&&abs(abs(middle.z)-width+.024)<.016));
  let inner2=r2+.054*abs(delta.x)+.027*.027;
  let lip=((plate&&outer)||(ring&&!outer))&&inner2>.183835*.183835&&inner2<.211835*.211835;
  let bead=lip||(select(!outer,ring&&outer,kind==28u)&&r2>.183835*.183835&&r2<.211835*.211835);
  if((tread||bead)&&(abs(delta.x)>.012||lip)){
   let radius=select(.197835,.327,tread);
   // A short contact patch supports the load. The bottom shoulder
   // bulges without moving the bead, axle, or the point of contact.
   let foot=select(0.,max(0.,1.-q.y*7.5),tread);
   let dy=q.y-.327+.006*foot*foot;
   var hit=sqrt(max(0.,radius*radius-dy*dy));
   if(bead){hit=select(max(.024,hit),max(.004,hit-.027),lip);}
   // Preserve the remaining width of a cut strip even at the two
   // nearly horizontal tangents of the circle.
   let room=max(0.,2.*abs(q.x-middle.x)-.001);
   let inward=sign(middle.x-q.x);
   let shift=inward*clamp(inward*(hit*sign(delta.x)-delta.x),-.055,min(.055,room));
   // The bead and rim share the same arc. Round only the outer
   // shoulders of the tread and retain the sidewall in between.
   let wall=abs(q.z)-(width-.113);
   let roll=select(0.,.015-.03*foot*(1.-foot),tread)*sign(wall)*sign(q.z)*smoothstep(.071,.103,abs(wall));
   return p+vec3f(frame.z,0.,frame.w)*shift-vec3f(-frame.w,0.,frame.z)*roll;
  }
  return p;
 }
 if(kind==2u||kind==3u||kind==4u){
  let height=hi.y-lo.y;
  let wing=kind!=4u&&abs(middle.z)>width-.244&&height<.108&&height>.058;
  if(height>.027&&!wing){return p;}
  var sideShift=.0;
  var fold=0.;
  if(wing){
   // The little vertical returns meet the hood and rear deck along
   // a continuous crown. Carry the two lips through the same bend.
   let lead=clamp((q.x-fit.y+.647)/.647,0.,1.);
   let tail=clamp((fit.z+.681-q.x)/.681,0.,1.);
   let edge=width-.124*cubeTerm(lead)-.127*cubeTerm(tail);
   let outer=abs(q.z)>abs(middle.z);
   var pressedEdge=edge-select(.08,.016,outer);
   let full=abs(height-.0875)<.0001||abs(height-.100)<.0001;
   if(full&&q.y<hi.y){fold=height-.089;}
   if(abs(pressedEdge-abs(q.z))<.018){
    if(outer){
     // The shoulder rolls into the side. Its base follows the same
     // radius, 89 mm below the crown on an intact return.
     let upper=coachDeck(q.x,pressedEdge,fit,rim);
     let level=upper+q.y-hi.y+fold;
     pressedEdge=clamp(coachSide(q.x,level,fit,rim)+.004,edge-.049,edge-.006);
    }
    // A sheared return can be only 1.5625 mm wide.
    // Leave its inside and outside in their original order.
    let inward=sign(middle.z-q.z);
    let room=max(0.,2.*abs(q.z-middle.z)-.001);
    sideShift=inward*min(inward*(pressedEdge*sign(q.z)-q.z),room);
   }
  }
  var h=0.;
  if(kind==4u){
   let u=(q.x-(ends.z+ends.w)*.5)/((ends.z-ends.w)*.5+.054);
   let limit=width-.188-.092*cubeTerm(u)*u;
   if(abs(abs(q.z)-limit)<.0062&&abs(q.z-middle.z)>.0059){sideShift=sign(q.z)*limit-q.z;}
   h=coachRoof(q.x,q.z+sideShift,fit,ends);
  }else{
   h=coachDeck(q.x,q.z+sideShift,fit,rim);
  }
  if(abs(h-hi.y)>select(.037,.046,kind==4u)){return p;}
  return p+vec3f(-frame.w,0.,frame.z)*sideShift+vec3f(0.,h-hi.y+fold,0.);
 }
 if(kind==1u||kind==21u||kind==22u){
  var w=coachSide(q.x,q.y,fit,rim);
  let lateral=vec3f(-frame.w,0.,frame.z);
  let extent=dot(abs(lateral),hi-lo);
  if(kind==22u){w+=.014;}
  var arch=0.;
  if(kind==21u){
   let u=q.x-select(ends.y,ends.x,q.x>0.);
   let d=max(0.,q.y-.333);
   let near=length(vec2f(u,max(0.,middle.y-.333)));
   // Only the inward edge of an arch run is a lip. Fitting both
   // ends pinched narrow runs shut and left teeth at the crown.
   if(abs(near-.366)<.0126&&u*(q.x-middle.x)<0.&&middle.y<.699){
    let arc=sqrt(max(0.,.366*.366-d*d));
    let span=2.*abs(q.x-middle.x);
    arch=sign(u)*clamp(arc-abs(u),-.052,min(.039,max(0.,span-.001)));
   }
   let R=length(vec2f(u+arch,d));
   w+=.016*clamp((.413-R)/.038,0.,1.);
  }
  let correction=w-(abs(middle.z)+extent*.5);
  if((material!=56u||kind!=1u||abs(middle.z)<width-.017)&&extent<.031&&abs(correction)<.029){
   var tuck=0.;
   if(q.y>.648&&(q.x>rim.w-.007||q.x<rim.z+.007)&&min(fit.y-q.x,q.x-fit.z)>.078){
    // The collision blank intentionally overlaps its top return.
    // Fold just the final centimetres under the crown so its sampled
    // upper edge never projects through the polished wing.
    let topY=coachDeck(q.x,w,fit,rim);
    tuck=clamp(.6*(q.y-topY+.027),0.,.022);
   }
   return p+lateral*correction*sign(q.z)+vec3f(frame.z*arch,-tuck,frame.w*arch);
  }
 }
 if(kind==19u||kind==20u||kind==18u){
  // Carry the little chrome and rubber sections with the glass,
  // including the return at the top of the windscreen.
  // Match the actual bottom course. A fractional nominal sill would
  // push alternating rows of the A-pillar outside the snap tolerance.
  let sill=round(rim.x*80.)*.0125;
  let t=clamp((q.y-sill)/(rim.y-sill),0.,1.);
  let s=clamp((middle.y-sill)/(rim.y-sill),0.,1.);
  let v=(s-t)*(.12+.046*(s+t));
  let rake=select(ends.w-rim.z-.076*(1.-s-t),ends.z-rim.w+.051*(1.-s-t),kind==19u);
  let r0=clamp((s-.849)/.151,0.,1.);let r1=clamp((t-.849)/.151,0.,1.);
  let round=.048*(r1*r1-r0*r0);
  var u=select((t-s)*rake+select(round,-round,kind==19u),-.049*(t-s),kind==18u);
  var side=v*sign(q.z);
  if(kind==18u){
   let centre=width-.096-t*(.12+.046*t);
   let pane=material==47u;let felt=material==37u;let chrome=material==54u;
   let strip=pane||felt||chrome;
   let quarter=ends.w< -1.2;
   let high=q.x>middle.x;
   var edge=0.;
   // Recover the die at the middle of this original course. Snap
   // only an intact margin. A wound through the middle keeps its lip.
   let seam=sashStations(s,ends,rim);let shape=sashStations(t,ends,rim);
   var nominal=seam.y+select(-.042,.044,high);
   edge=shape.y+select(-.042,.044,high);
   var depth=.033;
   if(strip){
    let fore=middle.x>seam.y;
    let rear=quarter&&middle.x< -1.221;
    let door=quarter&&!fore&&!rear;
    let a=select(select(seam.z,-1.133,door),seam.y+.044,fore);
    let b=select(select(seam.y-.042,-1.222,rear),seam.x,fore);
    nominal=select(a,b,high);
    let l=select(select(shape.z,-1.133,door),shape.y+.044,fore);
    let h=select(select(shape.y-.042,-1.222,rear),shape.x,fore);
    edge=select(l,h,high);
    depth=select(.029,.04,chrome);
   }else if(quarter&&middle.x< -1.09){
    nominal=select(-1.222,-1.133,high);edge=nominal;depth=.026;
   }
   u=select(0.,edge-q.x,abs(q.x-nominal)<.0085);
   if(pane){side=.0;}
   else{
    let lateral=centre+depth*sign(abs(q.z)-abs(middle.z));
    if(abs(lateral-abs(q.z)-v)<.0085){side=lateral*sign(q.z)-q.z;}
   }
  }else{
   // Sample both ends of the original die at the actual vertex
   // height. An exposed cut keeps the part of the die it occupies.
   let front=mix(rim.w,ends.z,t)+.051*t*(1.-t)-.048*r1*r1;
   let back=mix(rim.z,ends.w,t)-.076*t*(1.-t)+.048*r1*r1;
   let backPost=back+select(.21,.138,ends.w< -1.2)+(ends.w-rim.z)*.05*(1.-t);
   let rubber=material==37u;
   let left=select(select(back-.011,backPost,rubber),select(front-.092,front-.119,rubber),kind==19u);
   let right=select(select(backPost,backPost+.02,rubber),select(front+.004,front-.092,rubber),kind==19u);
   let edge=select(left,right,q.x>middle.x);
   let center=width-.096-t*(.12+.046*t);
   let gauge=select(.044,.032,rubber);
   let lateral=center+gauge*sign(abs(q.z)-abs(middle.z));
   if(abs(edge-q.x-u)<.0092){u=edge-q.x;}
   if(abs(lateral-abs(q.z)-v)<.0092){side=lateral*sign(q.z)-q.z;}
   if(t>.74){
    // Roll the outer face under the roof's plan curve. Use the final
    // station of the post so the taper never flares back out as the
    // rake turns. Its inner edge still carries the laminated screen.
    let header=q.x+u+select(ends.w+.048-back,ends.z-.048-front,kind==19u);
    let a=(header-(ends.z+ends.w)*.5)/((ends.z-ends.w)*.5+.054);
    let roll=clamp(.092*cubeTerm(a)*a+gauge-.071,0.,.043);
    let fraction=clamp(.5+.5*(abs(q.z+side)-center)/gauge,0.,1.);
    side-=sign(q.z)*roll*fraction*smoothstep(.74,1.,t);
   }
  }
  return p+vec3f(frame.z,0.,frame.w)*u+vec3f(-frame.w,0.,frame.z)*side;
 }
 if(kind==5u||kind==6u||kind==7u||kind==8u||kind==9u||kind==15u||kind==11u||kind==24u||kind==25u||kind==27u||(kind==10u&&material==56u&&abs(middle.x)>1.97&&middle.y>.494)){
  let w=abs(q.z)/(width-.086);let z=abs(middle.z)/(width-.086);
  let x=.025*(w*w-z*z)+.104*(w*w*w*w-z*z*z*z);
  var shift=-clamp(x,-.018,.018)*sign(q.x);
  // The lamp and each bumper band use the same arc as the stamping.
  // Remove the rounding error of the source strips at their shared
  // edges. Never move stock outside its own half-cell tolerance.
  let front=q.x>0.;
  let arc=.025*w*w+.104*w*w*w*w;
  let origin=select(fit.z+.943*arc,fit.y-arc,front);
  let signed=(q.x-origin)*sign(q.x);
  let outer=abs(q.x)>abs(middle.x);
  var bounds=vec2f(-9.);var lift=0.;
  if(kind==5u){
   let sill=select(.599,.542,front);
   if(middle.y<.318){bounds=vec2f(-.093,.081);}
   else if(middle.y<.399){bounds=vec2f(.006,.093);}
   else if(middle.y<sill-.037){bounds=vec2f(-.073,.102);}
   else if(middle.y<sill-.014){bounds=vec2f(.077,.105);}
   else{bounds=vec2f(-.089,.071);}
  }
  if(kind==25u){bounds=vec2f(-.068,.036);}
  if(kind==15u){
   bounds=vec2f(.081,.108);
   let tip=.055*clamp((abs(q.z)-.61)*18.,0.,1.);
   lift=clamp(select(.281+tip,.369-.45*tip,q.y>middle.y)-q.y,-.013,.013);
  }
  if(kind==7u){bounds=select(vec2f(.044,.0625),vec2f(-.139,.046),middle.x-origin<.011);}
  if(kind==8u){bounds=select(vec2f(.0625,.075),vec2f(-.126,.028),middle.x-origin<.037);}
  if((kind==7u||kind==8u)&&fit.y>2.46&&middle.x-origin>.011){
   let edge=taxiLens(q.z)+select(vec2f(0.),vec2f(.0375,-.0415),kind==8u);
   if(kind==7u){bounds.x=.027;}
   lift=clamp(select(edge.x,edge.y,q.y>middle.y)-q.y,-.013,.013);
  }
  if(kind==9u&&fit.y>2.46){
   let profile=taxiGrille(q.z);
   lift=clamp(select(profile.x,profile.y,q.y>middle.y)-q.y,-.013,.013);
   bounds=vec2f(.019,.094);
  }else if(kind==9u){
   bounds=vec2f(.027,.043);
   // Round the exposed intake over the last few vertical strips.
   let estate=ends.w< -1.2;
   let radius=select(.362,.286,estate);
   let t=clamp((abs(q.z)-radius+.144)/.164,0.,1.);
   let x=abs(q.z)/radius;
   let y=select(.698,.686,estate)-.015*x*x-.0429*t*t;
   let edge=select(.541+.055*t*t,y,q.y>middle.y);
   lift=clamp(edge-q.y,-.0125,.0125);
  }
  if(front&&fit.y<2.46&&(kind==7u||kind==8u||kind==10u)){
   let edge=frontLampEdge(q.z,width,rim.x);
   let above=q.y>middle.y;
   var aperture=edge;
   if(kind==8u){
    aperture+=select(vec2f(.048,-.043),vec2f(.033,-.039),middle.x-origin<.037);
   }
   if(kind==10u){
    let thin=hi.y-lo.y<.024;
    let high=middle.y>.637;
    let trim=select(edge.x-.0125,edge.y,high);
    aperture=select(edge+vec2f(-.0125,.0125),vec2f(trim,trim+.0125),thin);
   }
   let dy=select(aperture.x,aperture.y,above)-q.y;
   if(abs(dy)<.023){lift=dy;}
  }
  if(kind==6u&&q.y>middle.y){
   let dy=rim.x-.144-.033*w*w-q.y;
   if(abs(dy)<.012){lift=dy;}
  }
  if(kind==24u&&q.y>middle.y){
   let dy=rim.x-.003-.056*w*w-q.y;
   if(abs(dy)<.012){lift=dy;}
  }
  if(!front&&(kind==11u||kind==27u||kind==10u)){
   let side=select(select(.45,.511,ends.w< -1.2),.503,fit.y>2.46);
   let edge=tailLampEdge(q.z,width,side);
   var aperture=edge;
   if(kind==11u){bounds=vec2f(.019,.041);}
   if(kind==27u){bounds=vec2f(.038,.052);aperture=edge.xx+vec2f(.068,.102);}
   if(kind==10u){aperture=edge+vec2f(-.031,.021);}
   let dy=select(aperture.x,aperture.y,q.y>middle.y)-q.y;
   if(abs(dy)<.041){lift=dy;}
  }
  let pressedEdge=select(bounds.x,bounds.y,outer);
  let gap=(pressedEdge-signed)*sign(q.x);
  if(abs(gap-shift)<.0088){shift=gap;}
  if(kind==9u&&fit.y>2.46&&outer){shift-=.204*(q.y+lift-.536);}
  if(kind==5u||kind==15u||kind==25u){
   // The painted cover turns underneath the lower intake. Apply the
   // same radius to the grille and valance to keep the lip sealed.
   let curl=clamp((.384-q.y)/.166,0.,1.);
   shift-=sign(q.x)*.057*curl*curl;
  }
  var wrap=0.;
  if(abs(q.z)>width-.252){
   // Turn the lens and its trim together. The terminal course beds
   // three millimetres inside the wing. The centre stays on the die.
   let lip=round((width-.086)*80.)*.0125;
   let centre=dot(frame.xy,vec2f(-frame.w,frame.z));
   let start=lip+sign(q.z)*(round(centre*80.)*.0125-centre);
   let end=coachSide(q.x+shift,q.y+lift,fit,rim)-.003;
   wrap=clamp(end-start,-.048,.059)*smoothstep(width-.252,width-.102,abs(q.z))*sign(q.z);
  }
  return p+formVector(vec3f(shift,lift,wrap),frame);
 }
 return p;
}
fn panePoint(q:vec3f,style:u32,dims:vec4f,ends:vec4f,rim:vec4f)->vec3f{
 let sill=round(rim.x*80.)*.0125;
 let u=clamp((q.y-sill)/(rim.y-sill),0.,1.);
 let w=dims.x-.096-u*(.12+.046*u);
 if(style==18u){return vec3f(q.x,q.y,sign(q.z)*w);}
 let rounding=clamp((u-.849)/.151,0.,1.);
 let off=.048*rounding*rounding;
 let front=mix(rim.w,ends.z,u)+.051*u*(1.-u)-off;
 let back=mix(rim.z,ends.w,u)-.076*u*(1.-u)+off;
 let v=q.z/w;
 let x=select(back,front,style==17u)+select(-1.,1.,style==17u)*(.026-.056*v*v);
 // Follow the curved header where the roof rises above the
 // nominal top row of the windscreen. Keep the side seals fixed.
 var lift=0.;
 if(u>.85){
  let cap=coachRoof(x,q.z,dims,ends)-.014;
  lift=clamp(cap-rim.y,0.,.024)*smoothstep(.85,1.,u);
 }
 return vec3f(x,q.y+lift,q.z);
}

fn skinSide(q:vec3f,dims:vec4f,rim:vec4f)->vec3f{
 let a=clamp((q.x-dims.y+.647)/.647,0.,1.);
 let b=clamp((dims.z+.681-q.x)/.681,0.,1.);
 let curl=.266*(q.y-.55)+.621*smoothstep(.735,rim.x+.021,q.y)-.31*(1.-smoothstep(.234,.376,q.y));
 return vec3f(.575*a*a-.559*b*b,curl,sign(q.z));
}
// The longitudinal tangent of a shallow crowned door blank. Its
// section is (1-u^2)^2, so the tangent meets the quarter and each
// adjoining door flush at the three real seams. The same highlights
// pass through the waist of the wing but never turn the glass.
fn doorCrown(q:vec3f)->vec3f{
 let u=clamp(select((q.x+.578)/.419,(q.x-.413)/.572,q.x>-.159),-1.,1.);
 let belt=q.y-.461;let shoulder=q.y-.724;
 let lower=.336*clamp(belt*45.,-1.,1.)*(1.-smoothstep(.018,.083,abs(belt)));
 let upper=.291*clamp(shoulder*31.,-1.,1.)*(1.-smoothstep(.015,.119,abs(shoulder)));
 return vec3f(.133*u*(1.-u*u),lower+upper,0.);
}
struct Glaze{n:vec3f,uv:vec2f}
fn windshield(q:vec3f,sheet:u32,fit:vec4f,ends:vec4f,rim:vec4f)->Glaze{
 let sill=round(rim.x*80.)*.0125;
 let f=clamp((q.y-sill)/(rim.y-sill),0.,1.);
 let lateral=q.z/(fit.x-.096-f*(.12+.046*f));
 let front=sheet==17u;
 let slope=select(ends.w-rim.z-.076*(1.-2.*f),rim.w-ends.z-.051*(1.-2.*f),front)/(rim.y-sill);
 var u=vec3f(select(-1.,1.,front),slope,.163*lateral);
 var coord=vec2f(lateral*.5+.5,f);
 if(sheet==18u){
  u=vec3f(.028*q.x,(.12+.092*f)/(rim.y-sill),sign(q.z));
  coord.x=(q.x-rim.z)/(rim.w-rim.z);
 }
 return Glaze(normalize(u),coord);
}
// Paint follows the original stamped steel, even on a detached door.
fn patrolDoor(q:vec3f,side:f32,px:f32)->vec3f{
 let blue=vec3f(.008,.027,.092);let white=vec3f(.514,.538,.526);
 let gold=vec3f(.806,.482,.095);let aa=max(.00046,px*.69);
 let frame=min(min(q.x+1.017,1.012-q.x),q.y-.332);
 var paint=mix(vec3f(.005,.006,.007),white,smoothstep(-aa,aa,frame));
 let stripe=1.-smoothstep(.032-aa,.032+aa,abs(q.y-.431));
 let tape=1.-smoothstep(.004-aa,.004+aa,abs(q.y-.481));
 if(abs(q.x)<1.19){paint=mix(mix(paint,blue,stripe),gold,tape);}
 // Six independently filtered painted letters. Flip the whole word on
 // the driver's side so the same name reads correctly from both curbs.
 let uv=vec2f((q.x+.159)*side/.176,(q.y-.593)/.165);
 if(abs(uv.x)<2.37&&abs(uv.y)<.56){
  let i=clamp(floor(uv.x/.742+3.),0.,5.);
  let x=uv.x-(i-2.5)*.742-.113*uv.y;let y=uv.y;
  let box=max(abs(x)-.311,abs(y)-.5);
  let stem=x+.139;
  let oval=abs(length(vec2f(x,max(.0,abs(y)-.19)))-.223)-.092;
  var ink=0.;
  if(i==0.){
   let bowl=abs(length(vec2f(max(x-.048,0.),y-.207))-.203)-.09;
   ink=min(stem,bowl);
  }else if(i==1.){ink=oval;}
  else if(i==2.){ink=min(stem,y+.338);}
  else if(i==3.){ink=abs(x)-.101;}
  else if(i==4.){ink=max(oval,min(x-.064,.139-abs(y)));}
  else{ink=min(stem,min(.333-abs(y),max(abs(y)-.079,x-.202)));}
  let cover=1.-smoothstep(-aa/.17,aa/.17,max(box,ink));
  paint=mix(paint,blue,cover*(1.-smoothstep(.021,.055,px)));
 }
 let p=vec2f(q.x-.76,q.y-.613);
 let shield=max(max(abs(p.x)-.073,abs(p.y)-.095),abs(p.x)-p.y*.866-.084);
 let edge=1.-smoothstep(-aa,aa,shield);
 if(edge<=0.){return paint;}
 let rim=1.-smoothstep(.002-aa,.002+aa,abs(shield+.009));
 let a=abs(fract(atan2(p.x,p.y+.000001)*.795774715+.5)-.5)*1.256637061;
 let spoke=length(p)*(.309017*cos(a)+.951057*sin(a));
 let star=1.-smoothstep(.015-aa,.015+aa,spoke);
 return mix(paint,mix(blue,gold,max(star,rim)),edge);
}
// Registration on the quarter panel and small municipal fleet mark.
// Each glyph is stamped in local sheet coordinates and tears with it.
// Each car's front, rear, doors and roof read the same registration.
// 547 is coprime to 1000, so every slot in the bodywork table has a
// different serial. Slot zero is the original King St taxi, 7M82.
fn carType(p:vec2f,h:f32,px:f32,badge:bool,slot:u32,cab:bool,estate:bool)->f32{
 let width=px/h;
 if(abs(p.x)>1.36*h||abs(p.y)>.56*h||width>.358){return 0.;}
 let uv=p/h;
 let i=clamp(floor(uv.x/.66+2.),0.,3.);
 let x=uv.x-(i-1.5)*.66;let y=uv.y;
 let box=max(abs(x)-.27,abs(y)-.5);
 var ink=1.;
 // Distances to the painted strokes of TAXI and the registration. Filter
 // both outlines at the projected pixel width instead of snapping
 // to a five-by-seven lamp matrix on the roof and number plate.
 if(badge){
  if(i==0.){ink=min(abs(x)-.073,.361-y);}
  else if(i==1.){ink=min(abs(abs(x)+.207*y-.124)-.068,max(abs(y+.128)-.055,abs(x)-.17));}
  else if(i==2.){ink=abs(abs(x)-.484*abs(y))-.082;}
  else{ink=min(abs(x)-.073,max(.371-abs(y),abs(x)-.206));}
 }else{
  let serial=(782u+slot*547u)%1000u;
  let d=select(select(serial/100u,(serial/10u)%10u,i==2.),serial%10u,i==3.);
  let lo=vec2f(x,y+.217);let hi=vec2f(x,y-.217);
  let oval=abs(length(vec2f(x,max(0.,abs(y)-.225)))-.208)-.065;
  if(cab&&i==1.){
   ink=min(.143-abs(x),abs(y-1.93*abs(x)-.016)-.139);
  }else if(!cab&&i==0.){
   if(estate){
    ink=min(min(.383-y,max(abs(x-.129)-.063,-.266-y)),max(abs(length(lo+vec2f(.04,.042))-.171)-.061,y+.258));
   }else if((slot&1u)==0u){
    ink=max(oval,min(x-.104,.194-abs(y)));
   }else{ink=min(.143-abs(x),abs(y)-.061);}
  }else if(d==0u){ink=oval;}
  else if(d==1u){
   ink=min(abs(x-.03)-.064,min(max(abs(x)-.185,y+.395),max(abs(y-.757*x-.471)-.067,x)));
  }else if(d==2u){
   let arc=max(abs(length(hi)-.207)-.062,.196-y);
   ink=min(arc,min(y+.371,max(abs(x-.64*y-.075)-.08,y-.214)));
  }else if(d==3u||d==8u){
   let rings=abs(length(vec2f(1.097*x,abs(y)-.226))-.216)-.061;
   ink=select(max(rings,min(-.092-x,.105-abs(abs(y)-.221))),rings,d==8u);
  }else if(d==4u){
   ink=min(abs(x-.11)-.062,min(abs(y+.121)-.057,max(abs(x-.56*y+.142)-.073,-.118-y)));
  }else if(d==5u){
   let bottom=max(abs(length(lo)-.208)-.064,min(x+.072,y+.204));
   ink=min(bottom,min(.381-y,max(abs(x+.198)-.061,-y)));
  }else if(d==6u||d==9u){
   let k=select(1.,-1.,d==6u);
   let bulb=abs(length(vec2f(x,y-.218*k))-.208)-.062;
   ink=min(bulb,max(oval,min(.025-x*k,y*k+.245)));
  }else{ink=min(.372-y,abs(x-.456*y-.011)-.073);}
 }
 let aa=max(.008,.67*width);
 return (1.-smoothstep(-aa,aa,max(box,ink)))*(1.-smoothstep(.138,.358,width));
}
// A citrus watermark and dark green stamped serial, carried by the plate
// even when the bumper has come away. Fade the small details at distance.
fn miamiPlate(uv:vec2f,ink:f32,px:f32)->vec3f{
 let aa=max(.0012,.57*px);
 let fade=1.-smoothstep(.013,.046,px);
 let sun=length(uv-vec2f(-.008,-.003));
 let orange=1.-smoothstep(.029-aa,.029+aa,sun);
 let leafAt=uv-vec2f(.011,.025);
 let blade=length(vec2f(leafAt.x+.38*leafAt.y,2.6*leafAt.y-.88*leafAt.x));
 let leaf=1.-smoothstep(.017-aa,.017+aa,blade);
 let green=vec3f(.008,.099,.045);
 let base=mix(vec3f(.801,.845,.767),vec3f(.978,.328,.031),orange*.81*fade);
 let border=smoothstep(.049-aa,.052+aa,abs(uv.y));
 let corners=smoothstep(.148-aa,.151+aa,abs(uv.x));
 return mix(base,green,max(max(leaf*fade,ink),max(border,corners)*fade));
}
struct Finish{normal:vec3f,base:vec3f,emit:vec3f,spec:vec3f,rough:f32}
// An open car has no roof above the top of its windscreen. Test the
// drawing dimensions so no colour or parking slot is reserved for it.
fn miamiOpen(fit:vec4f,rim:vec4f)->bool{
 return cityFxPaint[196].x==102.&&fit.w==rim.y&&fit.x>.8;
}
fn miamiEnamel(m:u32,y:f32)->vec3f{
 let teal=vec3f(.005,.203,.238);
 let base=select(select(vec3f(.502,.546,.573),vec3f(.381,.008,.006),m==32u),teal,m==33u);
 // More of the cool sky reaches the curved belt and the top of the fins.
 let roll=smoothstep(.44,.938,y);
 return base*mix(vec3f(.62,.649,.692),vec3f(1.035,1.08,1.112),roll);
}
// A solid spun hub has no cutouts or rotating spokes. Follow the actual
// dish and the two stepped beads instead of synthesizing a brake rotor.
fn miamiHub(q:vec3f,n:vec3f,axle:f32,aa:f32)->Finish{
 let r=length(vec2f(q.x-axle,q.y-.327));
 let trim=pressLine(min(abs(r-.055),abs(r-.175)),.0037,aa);
 let inset=pressLine(r-.151,.012,aa);
 let boss=1.-smoothstep(.029-aa,.033+aa,r);
 let chrome=(1.-.63*inset)*(1.-.81*boss);
 let coin=pressLine(r-.033,.0032,aa);
 let base=vec3f(.046,.049,.052)*chrome+vec3f(.004,.017,.021)*boss+vec3f(.091)*trim+vec3f(.16,.09,.026)*coin;
 return Finish(n,base,vec3f(0.),vec3f(.696,.727,.746)*chrome+vec3f(.41,.28,.09)*coin,.124+.13*inset);
}
// Tuck-and-roll upholstery. Fade the stitched channels to their mean
// coverage when they are narrower than a pixel through the windscreen.
fn miamiHide(q:vec3f,n:vec3f,px:f32)->Finish{
 let w=abs(abs(q.z)-.382);
 let aa=max(.0014,px*.54);
 let welt=pressLine(w-.164,.0054,aa);
 let channel=pressLine((fract(w*18.2)-.5)*.055,.002,aa)*select(0.,1.,w<.162);
 let hem=pressLine(q.y-.914,.0036,aa);
 let shade=.49+.51*smoothstep(.57,.985,q.y);
 let hide=vec3f(.526,.363,.213)*shade*(1.-.48*channel-.28*hem);
 return Finish(n,mix(hide,vec3f(.704,.577,.389),welt),vec3f(0.),vec3f(.028),.783);
}
fn miamiMetal(n:vec3f,m:u32)->Finish{
 if(m==56u){return Finish(n,vec3f(.004,.005,.006),vec3f(0.),vec3f(0.),.77);}
 if(m==55u){return Finish(n,vec3f(.139,.077,.016),vec3f(0.),vec3f(.81,.508,.148),.142);}
 return Finish(n,vec3f(.063,.069,.073),vec3f(0.),vec3f(.68,.701,.716),.126);
}
// A sealed-beam lamp with chrome reflector, fresnel grooves and a dim
// filament at rest. The curved lens of the roadster supplies the normal.
fn miamiLamp(q:vec3f,n:vec3f,eye:vec3f,night:f32,px:f32,live:bool)->Finish{
 let p=vec2f(abs(q.z)-.629,q.y-.764)/.131;
 let r=length(p);
 let fine=1.-smoothstep(.0015,.015,px);
 // Staggered prisms refract the lower half of the bowl. The tiny
 // ridges resolve into a single silver value at street distance.
 let rib=abs(fract(p*vec2f(9.38,4.3)+vec2f(.5,.13))-.5);
 let flute=(1.-smoothstep(.08,.48,rib.x))*(1.-.79*step(.422,rib.y))*fine;
 let cup=1.-smoothstep(.83,1.,r);
 let rim=1.-smoothstep(.017,.059+px*3.,abs(r-.84));
 let hot=1.-smoothstep(.04,.176+px*3.,length(p-vec2f(.03,-.014)));
 let sky=smoothstep(-.12,.25,p.y);
 let glint=1.-smoothstep(.053,.144+px*4.,abs(p.y+.22+.235*p.x*p.x));
 let mirror=vec3f(.036,.045,.057)+mix(vec3f(.063,.052,.047),vec3f(.17,.208,.25),sky)*cup;
 let hood=pressLine(r-.246,.036,max(.014,px*3.));
 let silver=mirror*(1.-.53*hood)+vec3f(.143,.162,.174)*flute+vec3f(.32,.312,.294)*max(rim,glint)*cup;
 let power=max(night,select(0.,.098,live));
 let edge=1.-clamp(dot(n,eye),0.,1.);
 let emit=vec3f(1.,.808,.548)*(.197*hot+power*(.49*cup+1.53*glint+3.67*hot));
 return Finish(n,silver,emit,vec3f(.153+.35*rim+.119*edge),.099);
}
fn miamiWhitewall(q:vec3f,axle:f32,width:f32,px:f32)->f32{
 let r=length(vec2f(q.x-axle,q.y-.327));
 let wall=smoothstep(.067,.102,abs(q.z)-width+.113);
 let a=max(.001,px*.48);
 return wall*min(1.,.023/a)*(1.-smoothstep(.021-a,.025+a,abs(r-.24)));
}

// Stencils are indexed from the skin datum so a number tears in
// the right place. Two rows of bit fields store RESCUE and 41.
fn rescueStencil(at:vec2f,height:f32,number:bool,px:f32)->f32{
 if(px>.284*height){return 0.;}
 let w=select(35.,11.,number);
 let pt=at/vec2f(height*.119,height/7.)+vec2f(w*.5,3.5);
 if(pt.x<0.||pt.x>=w||pt.y<0.||pt.y>=7.){return 0.;}
 let col=u32(pt.x)%6u;
 if(col>=5u){return 0.;}
 let row=6u-u32(pt.y);
 let index=u32(pt.x)/6u+select(0u,6u,number);
 let top=array<u32,8>(1001022u,999967u,475663u,541199u,575025u,999967u,600258u,151940u);
 let bottom=array<u32,8>(18004u,32272u,30753u,15888u,14897u,32272u,2143u,31876u);
 let mask=select(top[index],bottom[index],row>3u);
 let bit=(row%4u)*5u+4u-col;
 return f32((mask>>bit)&1u)*(1.-smoothstep(.113,.284,px/height));
}
fn rescuePaint(local:vec3f,normal:vec3f,view:vec3f,m:u32,marks:u32,px:f32,grit:f32,g:f32)->Finish{
 let q=local-airframePad;
 let style=marks&31u;
 let id=(marks>>13u)&8191u;
 let side=sign(q.z);
 let z=abs(q.z);
 let dent=(marks&1024u)!=0u;
 let white=vec3f(.749,.772,.777);
 let red=vec3f(.719,.019,.008);
 let carbon=vec3f(.008,.014,.022);
 let service=vec3f(.916,.531,.011);
 let metal=m==54u||m==11u;
 var paint=cityFxPaint[m].rgb;
 var spec=vec3f(.047);
 var rough=.205+.037*g;
 var glow=vec3f(0.);
 var n=normal;
 var seam=10.;var rivetCoord=q.x;
 if(m==56u){paint=carbon;rough=.279;}
 if(m==34u){paint=white;}
 if(m==32u){paint=red;}
 if(m==33u){paint=vec3f(.018,.057,.102);}
 if(m==29u){paint=vec3f(.034,.036,.043);rough=.334;spec=vec3f(.116);}
 if(metal){
  paint*=.183;spec=vec3f(.347,.362,.381);rough=.222;
 }
 if(style>=30u){
  let form=flightNormal(hullTangent(q),id);
  let blend=smoothstep(-.18,.013,dot(form,normal))*smoothstep(-.16,.026,dot(form,view));
  n=normalize(mix(normal,form,blend));
  // Enamel follows the curved fuselage. A paired white pinstripe
  // separates the vermilion belly from a dark non-slip kick plate.
  if(m==34u||m==32u||q.y<-.463){
   let line=q.y+.394-.139*max(0.,-q.x-.73);
   let band=1.-smoothstep(.115,.123+px,abs(line));
   let trim=1.-smoothstep(.002,.012+px,abs(line-.152));
   let belly=1.-smoothstep(-.582,-.538+px,q.y);
   paint=mix(mix(white,red,max(band,trim)),carbon,belly);
   if(q.x< -1.13){
    let unit=rescueStencil(vec2f((q.x+1.568)*side,q.y-.132),.274,true,px);
    paint=mix(paint,carbon,unit);
   }
  }
  let door=min(abs(q.x+.627),abs(q.x-.746));
  let hood=abs(q.x-1.782+.298*q.y);
  let flange=min(door,min(hood,abs(q.x+1.166)));
  let sill=abs(q.y+.156);
  seam=min(flange,select(1.,sill,q.x>-.97&&q.x<.83));
  rivetCoord=select(q.y,q.x,seam==sill);
  // Wash blown aft from the engines.
  let plume=smoothstep(1.34,2.43,-q.x)*smoothstep(.33,.735,q.y);
  paint*=1.-plume*(.43+.104*grit);
 }else if(q.x< -2.163){
  let f=clamp((-q.x-2.211)/4.55,0.,1.);
  let axis=.267+.493*f;
  let v=q.y-axis;
  let w=.279-.183*f;
  let h=.274-.162*f;
  if(abs(v)<h+.014&&z<w+.026&&q.x> -6.045){
   let radial=vec3f(.107*v,v,q.z);
   let soft=flightNormal(radial*inverseSqrt(max(1e-6,dot(radial,radial))),id);
   n=normalize(mix(normal,soft,.59*smoothstep(.0,.4,dot(soft,normal))));
   let rolled=abs(v)/h;
   let station=(-q.x-2.192)*1.243;
   seam=abs(station-round(station))*.804;
   rivetCoord=(q.y+q.z);
   let edge=q.x-.815*v;
   let stripe=smoothstep(-5.431,-5.411+px,edge)*(1.-smoothstep(-2.69,-2.653+px,edge));
   paint=mix(white,red,stripe);
   let word=rescueStencil(vec2f((q.x+3.947)*side,v-.004),.268,false,px);
   paint=mix(paint,white,word);
   let warning=1.-smoothstep(.014,.024+px,abs(rolled-.79));
   paint=mix(paint,service,warning*stripe);
   let latch=abs(edge+5.521);
   if(latch<.115){paint=select(carbon,service,latch<.061);}
  }else if(z<.11&&q.y>.85&&m!=11u){
   let line=q.y+.324*(q.x+6.62);
   let bar=1.-smoothstep(.065,.081+px,abs(line-1.368));
   paint=mix(red,white,bar);
   let idMark=rescueStencil(vec2f((q.x+6.724)*side,q.y-1.776),.302,true,px);
   paint=mix(paint,white,idMark);
   seam=abs(q.x+6.012+q.y*.39-.183);
   rivetCoord=q.y;
  }else if(q.x> -5.53&&z>.23){
   let leading=1.-smoothstep(.0,.024+px,abs(q.x+4.828));
   let tip=smoothstep(1.103,1.124+px,z);
   paint=mix(vec3f(.033,.039,.052),red,tip);
   paint=mix(paint,service,leading);
   seam=abs(z-1.077);
  }
 }else if(q.y>.645&&z>.093&&z<.669&&q.x<.528){
  // Hot exhaust lips, recessed impeller, scorched aft metal.
  let tube=vec2f(z-.381,q.y-.89);
  let r=length(tube);
  if(q.x< -1.625&&q.y>.736&&q.y<1.041&&z>.21&&z<.566){
   let rim=1.-smoothstep(.008,.021+px,abs(r-.112));
   let mouth=1.-smoothstep(.09,.105+px,r);
   let vane=pow(.5+.5*cos(atan2(tube.y,tube.x)*23.+r*31.),3.)*(1.-smoothstep(.003,.023,px));
   let interior=vec3f(.003,.004,.005)+.017*vane;
   paint=mix(vec3f(.057,.042,.031)+.175*rim,interior,mouth);
   spec=mix(vec3f(.293+.176*rim),vec3f(.012),mouth);
   rough=.243+.312*mouth;
  }else{
   let offset=vec2f(z-.38,q.y-.927);
   let gully=abs(offset.x)/.24;
   let radius=vec3f(0.,offset.y,offset.x*side);
   let h=radius*inverseSqrt(max(.00001,dot(radius,radius)));
   let form=flightNormal(h,id);
   n=normalize(mix(n,form,smoothstep(.123,.431,dot(n,form))*.776));
   seam=min(abs(q.x+1.162),abs(q.x+.361));
   rivetCoord=q.z+q.y;
   if(m==32u||m==34u){
    paint=mix(paint,carbon,.32*smoothstep(.885,1.435,-q.x)*(.84+.16*gully));
    if(q.y>1.102){
     let plate=vec2f(q.x+.818,z-.369);
     let hatch=max(abs(plate.x)-.387,abs(plate.y)-.106);
     seam=min(seam,abs(hatch));
     let slits=(1.-smoothstep(.007,.012+px,abs(fract(plate.x*17.)-.5)/17.))*(1.-smoothstep(-.043,-.018+px,hatch));
     paint*=1.-.927*slits;
     spec*=1.-.771*slits;
    }
   }
  }
 }else if(q.y< -1.345&&z>1.022){
  let tube=vec3f(0.,q.y+1.409,(z-1.091)*side);
  let radial=flightNormal(tube*inverseSqrt(max(.000001,dot(tube,tube))),id);
  n=normalize(mix(n,radial,.807*smoothstep(.01,.421,dot(radial,n))));
 }
 if(seam<.063&&px<.057){
  let line=1.-smoothstep(.002,.006+px,seam);
  let stud=length(vec2f(seam-.017,abs(fract(rivetCoord*12.7)-.5)/12.7));
  let button=(1.-smoothstep(.003,.006+px,stud))*(1.-smoothstep(.003,.022,px));
  let lip=exp(-abs(seam-.008)*326.);
  paint*=1.-.79*line*min(1.,.009/px)-.138*lip;
  spec*=1.-.72*line;
  paint=mix(paint,vec3f(.231,.216,.194),button);
  spec+=vec3f(.158*button);
 }
 if(dent){paint*=.63;n=normalize(n+vec3f(g,grit,0.)*.435);rough+=.248;}
 return Finish(n,paint*(1.+.064*g+.087*grit),glow,spec,rough);
}
// Measure travel at the axle. Project the hub displacement along
// the bisector of its original and current bearings. This includes
// the extra distance travelled by the outer tyre of a turning car.
fn wheelPhase(frame:vec4f,id:u32,axle:f32,lateral:f32)->vec2f{
 if(id==0u){return vec2f(0.);}
 let xz=frame.xy+frame.zw*axle+vec2f(-frame.w,frame.z)*lateral;
 let hub=vec4f(xz.x,.327,xz.y,1.);
 let pose=cityFxFrames[id];
 let prior=cityFxFrames[8192u+id];
 let p=(pose*hub).xyz;
 let v=(pose*vec4f(frame.z,0.,frame.w,0.)).xyz;
 let rest=vec3f(frame.z,0.,frame.w);
 let along=dot(p-hub.xyz,v+rest)/max(.86,1.+dot(v,rest));
 let shutter=select(.0,abs(dot(p-(prior*hub).xyz,v)),prior[3].w>.5);
 return vec2f(along/.327,min(.9,shutter*.719));
}
// A passenger car's two rear lenses respond to travel in the
// vehicle frame. The brake filament also comes up at a standstill.
fn tailFilament(frame:vec4f,id:u32)->vec2f{
 if(id==0u){return vec2f(0.);}
 let pose=cityFxFrames[id];
 let prior=cityFxFrames[8192u+id];
 if(prior[3].w<.5){return vec2f(0.);}
 let v=(pose*vec4f(frame.z,0.,frame.w,0.)).xyz;
 let hub=vec4f(frame.x,.327,frame.y,1.);
 let delta=dot((pose*hub).xyz-(prior*hub).xyz,v);
 let hold=1.-smoothstep(.001,.022,abs(delta));
 let reverse=smoothstep(.013,.043,-delta);
 return vec2f(hold,reverse);
}
fn patrolBar(q:vec3f,m:u32,body:u32,px:f32,normal:vec3f,damaged:bool)->Finish{
 let red=m==52u;
 let hue=select(vec3f(.008,.127,1.),vec3f(1.,.011,.003),red);
 let axis=abs(q.z)-.451;
 let cell=vec2f(fract(axis*18.6)-.5,(q.y-1.522)*12.);
 let diode=1.-smoothstep(.097,.297+px*8.,length(cell));
 let rib=1.-smoothstep(.022,.086+px*7.,.5-abs(cell.x));
 let edge=smoothstep(.025,.045+px,abs(q.y-1.522));
 let lens=hue*(.087+.162*diode)*(1.-.48*rib)+vec3f(.002,.003,.005);
 let f=fract(camera.time*2.03+select(.5,.0,red));
 let flash=select(.0,1.,f<.134||(f>.205&&f<.342));
 let lit=select(.0,flash,body>0u&&u32(beacon[6].w)==body&&!damaged);
 // The coloured enclosure and the inset white-hot LED dies retain
 // distinct radiance. A broad flash still has a readable red/blue hue.
 let pulse=(.71+.19*diode-.34*edge-.159*rib)*lit;
 let gain=select(14.1,11.9,red);
 let light=(hue*gain+vec3f(.66*diode))*pulse;
 return Finish(normal,lens,light,vec3f(.075),.117);
}
${tankSkin}
${floorFinish}
// Coverage of a strip of half-width w through a pixel of radius a.
// The two limits exchange places when the strip becomes subpixel.
// This keeps fine chrome and door gaps from swelling in distant views.
fn pressLine(d:f32,w:f32,a:f32)->f32{
 return min(1.,w/a)*(1.-smoothstep(abs(w-a),w+a,abs(d)));
}
// The same black stock supplies polished body panels and matte
// fittings. Only the pressed body receives the factory clear layer.
fn bodyPanel(marks:u32)->bool{
 let sheet=marks&31u;
 return (sheet>=1u&&sheet<=6u)||(sheet>=19u&&sheet<=22u)||sheet==24u;
}
fn darkPanel(m:u32,marks:u32)->bool{return m==56u&&bodyPanel(marks);}
// The die carries the continuous tangent across both sides of the
// lid joint and the arch. A cut panel takes its own stock path.
fn panelFinish(n:vec3f,stock:vec3f,marks:u32,m:u32)->vec3f{
 let sheet=marks&31u;
 if(sheet==9u){return select(n,stock,m==54u);}
 // The clear cover is fitted to the wing but the silver cups turn
 // the light underneath it. Their directions must survive the panel
 // smoothing that keeps adjacent sections of bodywork continuous.
 if(sheet==7u&&m==50u&&(marks&1024u)==0u){
  return normalize(mix(n,stock,.78*smoothstep(.2,.82,nightfall())));
 }
 // The pressed die carries the broad sweep from lid to quarter. Retain
 // a little of the rolled bead on the painted skin. A torn edge or
 // the inner face must keep its own normal, even when seen from below.
 if(m==31u&&(sheet==2u||sheet==3u||sheet==5u||sheet==21u)&&(marks&1024u)==0u){
  let bead=.315*smoothstep(.61,.945,dot(n,stock));
  return normalize(mix(stock,n,bead));
 }
 if((sheet>=2u&&sheet<=5u)||sheet==21u||sheet==11u||sheet==27u||sheet==24u||sheet==25u){return stock;}
 // Retain the pressed crease and narrow seam at door height.
 let waist=(m==56u||m==31u||m==34u)&&(sheet==1u||sheet==22u);
 return normalize(mix(n,stock,select(.78,.37,waist)));
}
// A partial vertical polarizer cuts sideways glare. Project the camera
// axis into the plane perpendicular to this ray. Keep the unpolarized
// return where a compensated filter would brighten upright windows.
fn coachAxis(n:vec3f,eye:vec3f,nv:f32)->f32{
 let v=dot(eye,camera.up);
 let p=dot(n,camera.up)-nv*v;
 let span=max(.0001,(1.-nv*nv)*(1.-v*v));
 return clamp((2.*p*p-span)/span,0.,1.);
}
// Linear polarization of the clear film, (Rs-Rp)/(Rs+Rp) at IOR 1.52.
// It vanishes both face-on and at the grazing rim.
fn coachGlare(n:vec3f,eye:vec3f,nv:f32)->f32{
 let d=1.-nv*nv;
 let t=nv*sqrt(2.3104-d);
 return coachAxis(n,eye,nv)*(2.*d*t)/(d*d+t*t);
}
// The broad base coat and the glossy clear layer see the same street.
// At a convex shoulder the clear layer sweeps across a much brighter
// part of the sky than the road seen by the lower part of the door.
// The sky and the pigment broaden hard reflections across the hood
// while the clear layer preserves the bright rim at grazing angles.
fn bodyReflection(base:vec3f,street:vec3f,f:vec3f,n:vec3f,r:vec3f,nv:f32,rough:f32,yellow:bool,night:f32)->vec3f{
 let clear=(1.-smoothstep(.174,.364,rough))*(1.-night);
 let across=1.-clamp(nv,0.,1.);
 let shoulder=smoothstep(.075,.34,n.y)*(1.-smoothstep(.68,.95,n.y));
 let up=smoothstep(.0,.36,r.y);
 let roll=shoulder*up;
 let level=dot(street,vec3f(.2126,.7152,.0722));
 let bright=smoothstep(.23,1.65,level);
 // The clear film mainly throws a narrow highlight on the rolled
 // shoulder. The crown below it keeps the diffuse body colour. Using
 // the incident angle here avoids turning the entire hood into glass.
 let worn=clear*smoothstep(.72,.975,n.y)*(1.-smoothstep(.62,.96,across));
 // The sky-facing enamel keeps its full value. The flank picks up
 // much less skylight. Its pigment still absorbs light where splash
 // has dulled the gloss. Attenuate the body return independently of
 // the clear layer so the rockers never brighten as they get dirty.
 var through=base;
 if(yellow){
  let light=max(.0,base.r);
  // Fade out before the same panel becomes a matte dust surface.
  let bare=1.-smoothstep(.359,.652,rough);
  let depth=bare*(1.-night)*(1.-smoothstep(-.087,.69,n.y))*light/(light+.522);
  through*=1.-vec3f(.951,.989,.91)*depth;
 }else{
  let depth=(1.-smoothstep(-.17,.73,n.y))*(.61+.39*across);
  through*=1.-vec3f(.154,.148,.131)*depth*clear*smoothstep(.142,.83,base.r);
 }
 // Follow the same street image around the return. A rolled shoulder
 // resolving bright sky carries a white ribbon. A reflected wall
 // breaks it up, and a reflection of the road stays dark.
 let rim=select(0.,roll*bright,yellow);
 let sheen=clear*(.011+.041*across*across+(.123+.046*across)*roll+.222*rim);
 let cosine=1.-across;
 let eye=2.*cosine*n-r;
 let cut=select(.82,.82-.394*up,yellow);
 let spec=(f+(1.-f)*sheen)*(1.-cut*clear*coachGlare(n,eye,cosine));
 let glint=1.+clear*(.054+.133*bright+.362*roll+.196*rim)*(1.-smoothstep(2.7,6.2,level));
 let surface=street*glint;
 // The faint broad reflection preserves the colour of the environment
 // without another cube fetch. Energy spreads into the pigment below.
 let diffuse=mix(through,vec3f(level)*vec3f(.949,.974,1.),.151);
 let veil=mix(surface,diffuse,worn*.53);
 return mix(through,veil,spec);
}
fn hoodSlope(v:f32)->f32{
 // Derivative of the 12 mm bead on saloon.deck, with a 68/1000 half-span.
 let shoulder=clamp((v-.786)/.068,-1.,1.);
 return .036*v+.188*cubeTerm(v)+1.0588235*shoulder*(1.-abs(shoulder));
}
// Invert the vehicle rotation once on the optical surface. Each part
// keeps the same lens or slat depth when lifted or turned over.
fn coachEye(view:vec3f,frame:vec4f,id:u32)->vec3f{
 var v=view;
 if(id!=0u){v=(vec4f(view,0.)*cityFxFrames[id]).xyz;}
 return vec3f(dot(v.xz,frame.zw),v.y,dot(v.xz,vec2f(-frame.w,frame.z)));
}
// The black throat is 17 mm behind the chrome. Project a ray through a
// whole fin, so its side closes the gap when viewed along the bumper.
fn grilleBars(q:vec3f,eye:vec3f,a:f32)->vec3f{
 let reach=clamp(eye.z/max(.27,eye.x+.163*eye.y),-1.25,1.25);
 let blade=reach*.017*22.;
 let pitch=q.z*22.+blade;
 let d=fract(pitch)-.5;
 let f=min(.32,max(.048,a*29.));
 let face=pressLine(d,.096,f);
 let crest=pressLine(d+.049,.034,f);
 let wall=pressLine(fract(pitch-.5*blade)-.5,.096+.5*abs(blade),f);
 let bars=vec3f(face,crest,max(0.,wall-face));
 return mix(bars,vec3f(.192,.068,abs(blade)),smoothstep(.005,.012,a));
}
// The lower cooling slot has an inset surround and two horizontal
// coated vanes. Resolve them only while the opening is wide enough.
fn airSlot(q:vec3f,a:f32)->vec2f{
 let z=abs(q.z);let tip=.055*clamp((z-.61)*18.,0.,1.);
 let lip=min(min(q.y-.281-tip,.369-.45*tip-q.y),min(z-.174,.675-z));
 let edge=pressLine(lip-.006,.004,a);
 let slat=pressLine(abs(q.y-.325)-.014,.0036,a)*smoothstep(.008,.017,lip);
 let stay=pressLine(fract((z-.225)*7.)-.5,.023,a*7.);
 return vec2f(edge,slat*(1.-.78*stay));
}
// Keep the powered filament on its original calibration. A visible
// recess changes the daylight return, never the running-light gain.
struct LampOptics{coat:vec4f,mirror:vec4f,running:f32}
// From the rolled cover into a pair of clipped parabolic reflectors.
// The lens stations and divider follow the stock in saloon.lens. The
// first 4 mm are polycarbonate. Beyond it the ray is back in air.
fn lampCup(q:vec3f,start:f32,width:f32,taxi:bool,frame:vec4f,id:u32,view:vec3f,a:f32,night:f32,broken:bool)->LampOptics{
 let z=abs(q.z);let side=sign(q.z);
 let eye=coachEye(view,frame,id);let w=z/(width-.086);
 let bend=(.05*w+.416*cubeTerm(w))/(width-.086);
 let h=normalize(vec3f(1.,.082,side*bend));
 let inward=refract(-eye,h,.661);
 let lens=vec2f(inward.z*side,inward.y)/max(.43,-inward.x);
 let slope=-vec2f(eye.z*side,eye.y)/max(.43,eye.x);
 let aperture=width-select(.196,.225,taxi)-start;
 let cover=vec2f(z-start,q.y-select(.63,.653,taxi));
 let pos=cover+.004*lens+.009*slope;
 let outer=pos.x>aperture*.439;
 let halfSize=vec2f(aperture*select(.218,.279,outer),select(.078,.084,taxi));
 let u=(pos-vec2f(aperture*select(.221,.716,outer),select(.004,-.002,outer)))/halfSize;
 let depth=select(.046,.059,outer);
 let d=slope*depth/halfSize;
 // A clipped rectangle is inscribed in the parent reflector. Solve
 // t = 1 - .5 * dot(u+t*d,u+t*d) without cancellation near the rim.
 let b=1.+dot(d,u);let c=max(0.,1.-.5*dot(u,u));
 let A=.5*dot(d,d);let root=sqrt(b*b+4.*A*c);
 let solution=select(vec2f(2.*c,b+root),vec2f(root-b,2.*A),b<0.);
 let t=select(0.,min(1.,solution.x/max(.0000001,solution.y)),c>0.);
 let uv=u+t*d;
 let edge=abs(u);
 let lip=max(edge.x,edge.y)+.38*max(0.,min(edge.x,edge.y)-.655);
 let aa=a*14.;
 let open=1.-smoothstep(.888-aa,.952+aa,lip);
 // Vertical prisms spread the dipped beam. Shallower horizontal
 // facets split its reflected horizon. Fade them below a pixel.
 let fine=1.-smoothstep(.002,.007,a);
 let prisms=uv+vec2f(.131,-.093)*uv.yx;
 let cut=fract(prisms*select(vec2f(3.5,2.5),vec2f(5.5,3.5),outer))-.5;
 let facet=cut*(1.-smoothstep(vec2f(.36),vec2f(.5),abs(cut)))*fine;
 let k=depth*uv/halfSize;
 let bowl=vec3f(1.,-k.y+.151*facet.y,(-k.x+.224*facet.x)*side);
 let axis=normalize(surfaceVector(bowl,frame,id));
 let ray=reflect(-view,axis);
 // Separate the bright opening between buildings from the horizon.
 // Both reflector cups now see a vertical return as the car turns.
 let sky=smoothstep(.024,.231,ray.y);
 let horizon=1.-smoothstep(.046,.31,abs(ray.y-.306+.213*ray.z));
 let opening=1.-smoothstep(.049,.47,abs(ray.x+.21*ray.y-.322*ray.z));
 // A short rectangular cutoff shield sits forward of the reflector.
 // Its shadow moves across the facets. The two lamps share one sill.
 let bulb=u+.49*d;
 let hood=max(abs(bulb.x)-select(.082,.24,outer),abs(bulb.y+.073)-select(.139,.068,outer));
 let shade=(1.-smoothstep(-aa,aa,hood))*min(1.,.09/aa);
 let sill=pressLine(pos.y+.071,.0034,a);
 let blade=pressLine(pos.x-.439*aperture-.004,.0019,a);
 let silver=.071+.27*sky+.146*horizon+(.23+.319*sky)*opening;
 let light=.027+.108*sky+.101*horizon+(.05+.231*sky)*opening;
 let face=open*(1.-.908*shade);
 let chrome=.74*sill+blade;
 // A rolled silver edge catches more light at the foot of each cup.
 // Keep this daylight return separate from the powered filament.
 let rim=pressLine(lip-.982,.044,aa)*(.64-.36*clamp(u.y,-1.,1.));
 // The moulded front prisms stay on the cover. Only the recessed
 // silver facets slide behind them when viewed from the side.
 let pitch=vec2f(.017,.031);
 let stamp=(cover+vec2f(.218*cover.y,-.043*cover.x))/pitch;
 let ramp=fract(stamp)-.5;
 let corners=1.-smoothstep(vec2f(.32),vec2f(.5),abs(ramp));
 let resolved=1.-smoothstep(vec2f(.13),vec2f(.39),vec2f(a)/pitch);
 let fins=(2.*ramp*corners)*resolved;
 let steering=bowl+vec3f(0.,.283*fins.y,.348*fins.x*side);
 let through=face*(1.-smoothstep(.004,.017,a));
 let coat=vec4f(.014+silver*face+.173*chrome,light*face+.083*chrome+.209*rim,
              length(bulb*vec2f(.93,1.061)),max(chrome,rim));
 let running=min(1.,.048+1.74*coat.x);
 let day=(1.-smoothstep(.1,.56,night))*(1.-smoothstep(.005,.013,a));
 if(!taxi||day<=0.){return LampOptics(coat,vec4f(steering,through),running);}
 // Clip the ray twice. The viewer can see the pressed side wall before
 // reaching the parabola. Even a visible facet can see the opposite
 // wall instead of the street. Project its return to the open mouth.
 let back=abs(uv);
 let well=max(back.x,back.y)+.38*max(0.,min(back.x,back.y)-.655);
 let exposed=1.-smoothstep(.874-aa,.944+aa,well);
 // Find the first straight wall along this sightline. Keep the
 // satin return on that wall in the diffuse layer, lit by the scene.
 let reach=(vec2f(.91)-sign(uv)*u)/max(sign(uv)*d,vec2f(.0001));
 let wallT=clamp(min(reach.x,reach.y),0.,t);
 let wallY=u.y+wallT*d.y;
 let wall=face*(1.-exposed)*(.129+.443*(1.-smoothstep(-.62,.65,wallY)))*(1.-.49*wallT);
 // Test the whole bundle here. Individual flutes still bend the
 // street image but cannot toggle the mouth open and closed.
 let axisCup=vec3f(1.,-k.y,-k.x*side);
 let bounce=axisCup*(2.*dot(eye,axisCup)/dot(axisCup,axisCup))-eye;
 let exitUV=uv+vec2f(bounce.z*side,bounce.y)*(t*depth/max(.12,bounce.x))/halfSize;
 let gate=abs(exitUV);
 let stop=max(gate.x,gate.y)+.38*max(0.,min(gate.x,gate.y)-.655);
 let blur=.127+aa*(1.+t);
 let clear=smoothstep(.12,.29,bounce.x)*(1.-smoothstep(.9-blur,.9+blur,stop));
 // The bulb is fitted into a dark socket at the back. A turned edge
 // on the socket and the roll at the wall catch the upper sky. The
 // cutoff shield is in front of both, so it still moves independently.
 let bore=length(uv*halfSize);
 let seat=smoothstep(.011-a,.015+a,bore);
 let collar=pressLine(bore-.017,.003,a*1.18);
 let roll=pressLine(well-.879,.051,aa);
 let depthMask=exposed*seat;
 let path=depthMask*(.146+.854*clear);
 let glint=(.71*collar+.41*roll)*(.16+.84*sky);
 let skyPatch=clear*sky*smoothstep(.18,.66,ray.y);
 let catchment=face*(glint+depthMask*skyPatch*(.19+.64*opening));
 let relief=mix(vec2f(.157,.096),vec2f(1.),path);
 let inset=coat.xy-vec2f(silver,light)*face*(1.-relief);
 let finish=inset+select(vec2f(wall,0.)+vec2f(.29,.74)*catchment,vec2f(0.),broken);
 // Leave only a shallow bend on the front glass. Most of the turn in
 // the measured street reflection comes from the recessed metal.
 let prism=mix(steering,bowl,day*.69);
 let reflectance=through*mix(1.,.107+.893*path,day);
 return LampOptics(vec4f(mix(coat.xy,finish,day),coat.zw),vec4f(prism,reflectance),running);
}
// The indicator is set into a silver surround. Its outer cover stays
// fixed while the reflector, 18 mm behind it, shifts against the ribs.
// Return pigment and lamp gain, then the bend and clear-coat strength
// for the street reflection already used by the rest of this housing.
fn markerLens(q:vec3f,w:f32,view:vec3f,frame:vec4f,id:u32,a:f32,taxi:bool)->mat2x4f{
 let eye=coachEye(view,frame,id);
 let side=sign(q.z);
 let b=vec2f(abs(q.z)-w,q.y)+select(vec2f(.142,-.632),vec2f(.164,-.649),taxi);
 // The narrower saloon starts at w-.196, the cab at w-.225.
 // Leave room for the shadow under the lip at both inboard ends.
 let inset=abs(vec2f(b.x-.002+.12*b.y,b.y+.064*b.x))-vec2f(select(.03,.038,taxi),.018);
 let edge=length(max(vec2f(0.),inset))+min(max(inset.x,inset.y),0.)-.014;
 let seal=1.-smoothstep(-.001-a,.001+a,edge);
 let seat=pressLine(edge-.002,.003,a);
 let lip=pressLine(edge-.007,.0018,a);
 let source=(b-.018*vec2f(side*eye.z,eye.y))*vec2f(19.,28.);
 let glint=1./(1.+dot(source,source));
 let roll=clamp(source.y,-1.,1.);
 let flute=(.25-abs(fract(b.x*81.)-.5))*(1.-smoothstep(.002,.007,a));
 // Three horizontal bands refract the amber return. Continuously
 // fade the slopes and retain the mean coverage of their grooves.
 let rib=(1.-4.*abs(fract((b.y+.011)*45.45)-.5))*(1.-smoothstep(.003,.009,a));
 let groove=pressLine(abs(b.y)-.011,.0026,a);
 let honey=clamp(.21+.64*glint*glint+.109*rib-.29*groove+.22*flute,0.,1.);
 let amber=mix(vec3f(.253,.024,.001),vec3f(.994,.269,.012),honey);
 let silver=vec3f(.87,.931,1.)*(.222+.134*glint+.358*flute-.099*roll);
 let tint=mix(silver,amber,seal)*(1.-.79*seat)+vec3f(.207,.224,.243)*lip;
 let bend=mix(vec2f(-.36*roll,.91*flute),vec2f(-.14*roll+.139*rib,.21*flute),seal);
 let coat=.052+(.174+.229*flute)*(1.-seal)*(1.-.89*seat)+.31*lip;
 return mat2x4f(vec4f(tint,.037+.106*glint+.074*flute),vec4f(0.,bend.x,side*bend.y,coat));
}
// Two ruby reflector bowls flank a tapered clear reversing window.
// Fit the seal to the formed cover. The broad sky highlight follows
// the world while the moulded facets and lamp positions stay on the car.
fn rearLens(q:vec3f,n:vec3f,view:vec3f,w:f32,left:f32,a:f32,reverse:bool)->vec4f{
 let z=abs(q.z);let u=z/(w-.086);
 let start=1.-clamp((z-left)/.127,0.,1.);
 let end=clamp((z-w+.147)/.08,0.,1.);
 let arc=1.-.74*start*start-.69*end*end;
 let bottom=.636+.014*u-.028*smoothstep(left,left+.138,z)+.016*(1.-arc);
 let height=(.22-.046*u)*arc;
 let y=q.y-bottom;
 let lip=min(y,height-y);
 let cover=smoothstep(.001-a,.006+a,lip);
 let edge=pressLine(lip-.009,.0027,a);
 let row=abs(y-.462*height)-select(.255*height,0.,reverse);
 let bulb=vec2f((z-left-.57*(w-.086-left))*10.,row*21.);
 let bowl=1./(1.+dot(bulb,bulb));
 let cells=abs(fract(vec2f(z*73.,y*102.))-.5);
 let facet=(.5-cells.x-cells.y)*(1.-smoothstep(.0016,.0062,a));
 let sky=2.*dot(n,view)*n.y-view.y;
 let band=1.-smoothstep(.048,.226,abs(sky-.295+.514*facet));
 let lens=cover*(1.+.52*facet);
 return vec4f(lens*(.328+.591*bowl+.198*band),cover*(.036*band+.091*edge),
              lens*(.558+.587*bowl),.013+.035*cover+.061*edge);
}
${vanEnamel}
${porterFinish}
// Turned brass and copper under an aged clear wax. Rubbing exposes
// the alloy on the high spots. Brown oxide dulls the metal first,
// then the thickest deposits become a blue-green dielectric.
fn agedBrass(n:vec3f,copper:bool,rub:f32,deposit:f32,grain:f32)->Finish{
 let clean=clamp(rub,0.,1.);
 let oxide=clamp(deposit*(1.-.72*clean),0.,1.);
 let bright=select(vec3f(.768,.484,.178),vec3f(.751,.313,.124),copper);
 let castColor=select(vec3f(.148,.071,.022),vec3f(.169,.052,.021),copper);
 let tarnish=mix(vec3f(.081,.043,.021),vec3f(.032,.126,.104),smoothstep(.24,.824,oxide));
 let base=mix(castColor*(1.-.39*clean),tarnish,oxide)*(.979+.172*grain);
 let spec=mix(bright*(.682+.318*clean),vec3f(.052,.073,.065),oxide);
 let rough=clamp(.389-.144*clean+.238*oxide+.035*grain,.231,.66);
 return Finish(n,base,vec3f(0.),spec,rough);
}
// The two adjacent keys are reserved for fitted clock and cart parts.
// Work in the unposed frame. The hands, dial and bronze keep their
// finishes when the tower is broken into separate moving pieces.
fn fixtureStock(marks:u32)->bool{return (marks&0x80007e0u)==0x80007e0u;}
fn fixtureCoat(p:vec3f,n:vec3f,m:u32,key:u32,px:f32,night:f32)->Finish{
 if((key&16u)!=0u){return porterCoat(p,n,m,key,px);}
 let station=(key&4u)!=0u;
 let side=key&3u;
 if(m==52u||m==56u){
  // Translucent ruby channel faces and the satin-black changeable
  // marquee letters. Only the face of a powered channel throws light.
  let front=select(n.z,n.x,(side&1u)!=0u)*select(1.,-1.,side>1u);
  let rim=smoothstep(.08,.69,front)*(1.-smoothstep(.82,.994,front));
  let satin=vec3f(.009,.011,.016)+vec3f(.061,.05,.041)*rim;
  if(m==56u){
   // A rubbed shoulder and a duller foot on each removable letter.
   let polish=smoothstep(3.84,4.31,p.y);
   return Finish(n,satin*(.73+.61*polish),vec3f(0.),vec3f(.038+.049*rim+.018*polish),.41-.155*polish);
  }
  let lens=smoothstep(.77,.998,front);
  // One transformer per channel. Change feed only in the gaps, with
  // cooler ends where the tube turns back into the folded cabinet.
  let feed=select(select(select(.98,.91,p.z>42.4),1.09,p.z>43.2),select(.82,1.,p.z>45.8),p.z>44.47);
  let fill=1.-smoothstep(.29,.62,abs(p.y-8.35));
  let opal=cloudN(p.zy*vec2f(2.54,1.74))-.5;
  let lamp=feed*(.63+.39*fill+.24*opal);
  let pigment=mix(vec3f(.061,.007,.005),vec3f(.571,.018,.009),lens);
  let lit=(key&2048u)==0u&&linePower(p);
  let ruby=vec3f(2.38,.085+.079*fill,.031)*mix(.58,1.82,night)*lamp;
  let glow=select(vec3f(0.),ruby*(lens+.083*rim),lit);
  return Finish(n,pigment+vec3f(.166,.081,.026)*rim,glow,vec3f(.051+.172*rim),.234);
 }
 if(m==41u){
  // Cast lettering. Fired enamel across the face rolls over a satin
  // return. The warm undercoat shows through at the polished arris.
  let uv=select(p.xy,p.zy,(side&1u)!=0u);
  let grain=cloudN(uv*13.6)-.5;
  let front=abs(select(n.z,n.x,(side&1u)!=0u));
  let bevel=4.*front*(1.-front);
  let ivory=mix(vec3f(.249,.222,.171),vec3f(.781,.742,.647),front);
  let paint=mix(ivory,vec3f(.733,.558,.306),.54*bevel);
  return Finish(n,paint*(1.+.075*grain),vec3f(0.),mix(vec3f(.047),vec3f(.279,.211,.131),bevel),
   .351+.087*grain-.132*bevel);
 }
 let tower=select(p.x-4.,p.z-80.,(side&1u)!=0u)*select(1.,-1.,side==1u||side==2u);
 let q=select(vec2f(tower,p.y-18.9125),p.zy-vec2f(15.45,10.25),station);
 let r=length(q);let a=clamp(.64*px,.0007,.19);
 let grain=cloudN(q*11.93)-.5;
 if(m==29u){
  // A fine bright line runs down the folded ridge of each blued hand.
  let a1=abs(dot(q,vec2f(.52337,.85211)));let a2=abs(dot(q,vec2f(.58979,-.80756)));
  let spine=select(min(a1,a2),min(abs(q.x),abs(q.y)),station);
  let hand=(key&8u)!=0u;
  let inlay=select(0.,pressLine(spine,.009,a)*smoothstep(.12,.21,r),hand);
  let steel=mix(vec3f(.007,.014,.023),vec3f(.305,.153,.048),inlay);
  let spec=mix(vec3f(.043,.052,.069),vec3f(.47,.286,.124),inlay);
  // The station hands are blued steel. Their folded ridge is the
  // only polished surface between the pin and spear point.
  let rough=select(.341+.087*grain,.734+.033*grain-.32*inlay,station);
  return Finish(n,steel*(1.+.15*grain),vec3f(0.),spec,rough);
 }
 if(m==55u){
  // Two polished rings surround a shaded bed of oxidised bronze.
  // The spindle has a narrow black washer and a slotted brass nut.
  let u=r-select(.04,0.,station);
  let lip=pressLine(min(abs(u-1.434),abs(u-1.306)),.009,a);
  let boss=1.-smoothstep(.043,.105,r);
  let bed=1.-smoothstep(.013,.067,abs(u-1.363));
  let verdigris=smoothstep(.24,.831,.61*bed+.75*grain-.137*q.y);
  let metal=agedBrass(n,false,.048+.834*max(lip,boss),.18+.743*verdigris,grain);
  let slot=pressLine(dot(q,vec2f(.842,.54)),.005,a)*pressLine(r,.026,a);
  let black=max(slot,pressLine(r-.056,.007,a));
  let wear=1.-.88*black;
  // Harbour salt dulls the recessed casting. Keep the rubbed bead
  // and the moving spindle brighter than the bronze between them.
  let wax=select(1.,.37+.63*max(lip,boss),station);
  return Finish(n,metal.base*(1.-.37*bed)*wear,metal.emit,metal.spec*(wear*wax),metal.rough+.36*(1.-wax));
 }
 let axis=select(vec3f(0.,0.,1.),vec3f(1.,0.,0.),(side&1u)!=0u)*select(1.,-1.,side>1u);
 if(dot(n,flightNormal(axis,(key>>13u)&8191u))<.5){
  return Finish(n,vec3f(.147,.128,.087)*(.98+.12*grain),vec3f(0.),vec3f(.037),.63);
 }
 // The figures are fired into the surviving dial, never projected
 // onto a cut, a back plate or an exposed wall. Count clockwise from
 // XII. A clockmaker's IIII balances VIII across the bottom half.
 let rim=select(1.32,1.28,station);
 let ruled=pressLine(min(abs(r-.631),abs(r-.957)),.009,a);
 var numeral=0.;var ticks=0.;
 if(r>.518&&r<1.31){
  let hours=atan2(q.x,q.y)*1.909859317;
  let h=round(hours);
  let hour=select(h,h+12.,h<=0.);
  if(r<1.037){
   // Lay out a V or X and zero to four parallel stems. Mirroring
   // XI gives IX without a second layout. Filter strokes by their
   // pixel coverage so narrow serifs disappear before the stems.
   let prefix=hour>=5.;
   let stems=select(hour,select(hour-5.,abs(hour-10.),hour>=9.),prefix);
   let x=(hours-h)*select(.418,-.418,hour==9.);
   let y=r-.794;
   let u=x-select(0.,.076,prefix);
   let halfRun=max(0.,.5*(stems-1.));
   let stem=u-.067*clamp(round(u/.067+halfRun)-halfRun,-halfRun,halfRun);
   let diag=abs(x+.0335*stems)-select(.257*(y+.111),.53*abs(y),hour>=9.);
   let d=min(select(.5,abs(stem),stems>0.),select(.5,abs(diag),prefix));
   let serif=pressLine(abs(y)-.11,.009,a)*pressLine(d,.03,a);
   numeral=max(serif,pressLine(y,.11,a)*pressLine(d,select(.0175,.021,station),a));
  }
  if(station&&r>1.125){
   let minute=abs(fract(hours*5.+.5)-.5)*.127;
   ticks=pressLine(minute,.0145,a)*pressLine(r-1.211,.035,a);
  }
 }
 let track=pressLine(r-rim+.038,.009,a);
 let shadow=smoothstep(rim-.121,rim,r);
 let band=pressLine(r-.794,.163,a);
 let stock=select(vec3f(.415,.367,.275),vec3f(.496,.454,.352),station);
 let paper=stock*(.963+.087*grain-.43*shadow-.083*smoothstep(.21,.68,r));
 let navy=vec3f(.009,.024,.039);
 let chapter=select(mix(stock*1.19,navy,numeral),mix(navy,stock*1.43,numeral),station);
 let printed=mix(mix(paper,chapter,band),navy,max(track,ticks));
 let pigment=mix(printed,vec3f(.295,.15,.043),ruled);
 let lit=m==18u&&(key&2048u)==0u&&linePower(p);
 let glow=select(vec3f(0.),pigment*vec3f(2.47,2.19,1.68)*night*night,lit);
 if(station){
  // Vitreous enamel under exposed hands, with a narrow tide mark
  // inside the lower bronze lip. Use broad sky sheen, never the
  // sharp image of the sky that belongs to a glazed tower clock.
  let stain=shadow*clamp(.413-.373*q.y+.47*grain,0.,1.);
  let fired=pigment*(1.+.117*grain-vec3f(.123,.241,.396)*stain);
  return Finish(n,fired,glow,vec3f(.036),.756+.066*grain);
 }
 // Let the measured street and sky roll over the curved crystal.
 return Finish(n,pigment,glow,vec3f(.079,.089,.104),.145+.039*grain);
}
fn lacquer(local:vec3f,normal:vec3f,view:vec3f,m:u32,marks:u32,px:f32,grit:f32,g:f32,night:f32)->Finish{
 // Plain component tests do not need short-circuit control flow.
 // Keep guards on buffer reads and anything that calls a shader.
 let sheet=marks&31u;
 if(fixtureStock(marks)){return fixtureCoat(local,normal,m,marks,px,night);}
 if((sheet==28u)&((m==18u)|(m==46u))){
  let level=f32((marks>>5u)&7u);let anchor=f32((marks>>8u)&3u);
  let t=(level+fract((local.y*80.-anchor)/3.))*.125;
  let centre=smoothstep(.015,.45,t)*(1.-smoothstep(.52,1.,t));
  // One colour temperature and dimmer setting per whole lamp,
  // reconstructed from the shade's eight physical courses.
  let foot=floor((local.y*80.-anchor+.001)/3.)-level;
  let batch=cityFxHash(vec2f(foot,anchor+17.));
  let cloth=mix(vec3f(.97,.688,.485),vec3f(1.,1.116,1.36),batch);
  let core=mix(vec3f(.81,.337,.088),vec3f(4.46,1.87,.51),night)*cloth;
  let dim=.44+.61*smoothstep(.014,.973,batch);
  let power=select(vec3f(0.),core*dim*(.428+.761*centre+.051*grit),((m==18u)&((marks&2048u)==0u))&&linePower(local));
  let up=flightNormal(vec3f(0.,1.,0.),(marks>>13u)&8191u);
  let n=normalize(normal+up*.333*(1.-abs(dot(up,normal))));
  return Finish(n,cityFxPaint[m].rgb*vec3f(.57,.441,.32),power,vec3f(.031),.87);
 }
 if((sheet==0u)&((m==32u)|(m==29u)|((m==55u)&((marks&134217728u)!=0u)))){
  return valvePaint(local,normal,m,marks,grit,g);
 }
 if((sheet<8u)&(m==11u)){
  let t=1.-lampStrip(marks)/42.;
  let signZ=select(1.,-1.,(marks&4u)!=0u);
  let slope=signZ*(1.263*t*t+.02375);
  let up=select(vec3f(0.,1.,-slope),vec3f(-slope,1.,0.),(marks&2u)!=0u);
  let raised=normalize(flightNormal(up,(marks>>13u)&8191u));
  let n=normalize(normal+raised*(.46*dot(normal,raised)));
  let painted=vec3f(.049,.054,.061)*(.916+.207*grit+.127*g);
  return Finish(n,painted,vec3f(0.),vec3f(.107),.464);
 }
 let slot=(marks>>5u)&31u;
 if(vanStock(marks)){return vanCoat(local,normal,view,m,marks,px,grit,g,night);}
 if((sheet==29u)&(slot>=26u)){return wagonSkin(local,normal,m,marks,px,grit,g);}
 if(sheet>=29u){return rescuePaint(local,normal,view,m,marks,px,grit,g);}
 let idx=slot*4u;
 let frame=cityFxForms[idx];let fit=cityFxForms[idx+1u];let ends=cityFxForms[idx+2u];let rim=cityFxForms[idx+3u];
 let id=marks>>13u;
 let dent=(marks&1024u)!=0u;
 let q=patternPoint(local,frame);let side=sign(q.z);
 let width=fit.x;let extent=abs(q.z);let v=extent/width;
 let openCar=miamiOpen(fit,rim);
 if(openCar&!dent){
  if((sheet==28u)&(m==56u)){return miamiHub(q,normal,select(ends.y,ends.x,q.x>0.),max(.0015,px*.54));}
  if((sheet==10u)&(m==39u)){return miamiHide(q,normal,px);}
  if((sheet==10u)&((m==54u)|(m==55u)|(m==56u))){return miamiMetal(normal,m);}
 }
 if(sheet==26u&&underpan(m)){return undercoat(q,frame,id,normal,m,px,grit,g,dent);}
 if(sheet==10u&&m==50u&&q.x>2.3&&cityFxPaint[196].x==102.){
  return miamiLamp(q,normal,view,night,px,(id!=0u)&!dent);
 }
 if((sheet==0u)&((m==50u)|(m==52u))){return patrolBar(q,m,id,px,normal,dent);}
 var paint=cityFxPaint[m].rgb;
 var rough=.147+.023*grit;
 var highlight=vec3f(0.);
 var spec=vec3f(.069,.067,.064);
 var h=vec3f(0.);
 let metal=(m==54u)|(m==11u);
 let taxi=fit.y>2.46;
 let filterRadius=max(.0015,px*.54);
 let black=vec3f(.004,.005,.006);
 if(m==31u){paint=vec3f(.789,.289,.002);spec=vec3f(.043);rough=.171;}
 if(m==34u){paint=vec3f(.531,.561,.572);}
 if(m==32u){paint=vec3f(.363,.013,.008);}
 if(m==33u){paint=select(vec3f(.019,.049,.079),vec3f(.008,.133,.151),cityFxPaint[196].x==102.);}
 if(m==35u){paint=vec3f(.008,.047,.043);}
 if(openCar&(m>=32u)&(m<=34u)){
  paint=miamiEnamel(m,q.y);
  spec=vec3f(.063,.067,.071);rough=.134+.014*grit;
 }
 if(m==56u){
  if(darkPanel(m,marks)){spec=vec3f(.077,.082,.089);rough=.159;}
  else{paint=black;}
 }
 let flank=(sheet==1u)|(sheet==21u)|(sheet==22u);
 if(flank){
  h=skinSide(q,fit,rim)+doorCrown(q);
  // Inside each pressed door the passenger sees padded trim and a
  // brushed catch, even when the exterior has a painted fleet seal.
  if(((q.x> -1.43)&(q.x<1.008)&(q.y>.35))&&dot(normal,surfaceVector(vec3f(0.,0.,side),frame,id))< -.63){
   let x=q.x+select(1.126,0.,q.x>-.156);
   let inset=abs(vec2f((x-.314)*.77,q.y-.607));
   let pocket=length(max(vec2f(0.),inset-vec2f(.251,.093)));
   let pad=1.-smoothstep(.042,.05+px,pocket);
   let arm=exp(-81.*abs(q.y-.655))*pad;
   let pull=abs(vec2f(x-.568,q.y-.749));
   let bevel=1.-smoothstep(.012,.015+px,length(max(vec2f(0.),pull-vec2f(.044,.002))));
   let leather=vec3f(.019,.018,.019)+vec3f(.037,.033,.029)*(pad+.519*arm);
   return Finish(normal,mix(leather*(.9+.18*grit+.06*g),vec3f(.359,.362,.366),bevel),vec3f(0.),vec3f(.027+.39*bevel),.592-.334*bevel);
  }
  if(m==56u&&slot+1u==u32(cityFxPaint[196].y)&&q.y<rim.x&&extent<width+.008&&abs(q.x)<1.23){
   paint=patrolDoor(q,side,px);
  }
  let axle=select(ends.y,ends.x,q.x>0.);
  let radial=vec2f(q.x-axle,max(0.,q.y-.333));
  let radius=length(radial);
  // The return under the rolled lip blocks direct sky on the liner.
  if((sheet==21u)&(radius<.369)&(extent<width-.021)&(q.y>.321)){
   return Finish(normal,vec3f(.005,.0055,.006),vec3f(0.),vec3f(0.),.87);
  }
  let hollow=1.-smoothstep(.363,.387,radius);
  let arc=smoothstep(.358,.38,radius)*(1.-smoothstep(.393,.418,radius));
  h+=vec3f(radial*.94,0.)*arc;
  paint*=1.-.52*hollow;
  if((m==31u)&(sheet==21u)){
   // Across the rolled hem the outward ridge catches light while
   // the lower return faces the liner. Both taper to the full wing.
   let lip=pressLine(radius-.379,.009,filterRadius);
   let under=hollow*smoothstep(.011,.051,width-extent);
   paint*=1.-.734*under;spec*=1.-.84*under;
   rough-=.035*lip;
  }
  if((sheet==22u)&taxi&(m==31u)){
   // Body-coloured rub strip with a narrow pressed line under the lip.
   let hem=pressLine(abs(q.y-.461)-.017,.0028,filterRadius);
   paint*=1.-hem*select(.39,.223,q.y>.461);
   spec*=1.-.42*hem;
   rough+=.24*pressLine(q.y-.461,.015,filterRadius);
  }
  // Stamped door edges turn into the sill. The dark line and
  // rolled lip on either side are narrower than the stock sheet.
  if((q.x> -1.153)&(q.x<1.052)&(q.y>.244)){
   let u=clamp((.62-q.y)*3.33,0.,1.);
   let rear=select(.159,.327,openCar);
   let jamb=abs(q.x+rear+.012*u);
   let seam=min(abs(q.x-.985+.029*u*u),select(min(jamb,abs(q.x+.997-.092*u*u)),jamb,openCar));
   let sill=abs(q.y-.298);
   let edge=min(seam,select(2.,sill,(q.x>select(-.92,-.325,openCar))&(q.x<.953)));
   let line=pressLine(edge,.0047,filterRadius);
   paint*=1.-.873*line;
   spec*=1.-.731*line;
   let lip=pressLine(edge-.009,.0039,filterRadius);
   h.x+=lip*.233*sign(fract((q.x+rear)*.937+.5)-.5);
  }
  // A medallion is printed on the panel, so a dent or cut carries
  // the corresponding part of the print with it.
  if(taxi&(m==31u)&(abs(q.x-.39)<.49)){
   let a=vec2f((q.x-.39)*side,q.y-.651);
   let circle=1.-smoothstep(.148-px,.148+px,length(a));
   let bar=max(abs(a.x)-.087,abs(a.y-.068)-.0215);
   let stem=max(abs(a.x)-.023,abs(a.y+.009)-.086);
   let letter=1.-smoothstep(-px,px,min(bar,stem));
   // Three compact municipal initials sit to the left of each seal.
   let uv=vec2f(a.x+.27,a.y-.002);
   let size=.089;
   let qx=uv.x/size;let qy=uv.y/size;
   let column=clamp(round(qx/.691),-1.,1.);
   let x=qx-.691*column;
   let box=max(abs(x)-.301,abs(qy)-.5);
   let n=min(.104-abs(x),abs(x+qy*.434)-.099);
   let y=max(abs(abs(x)-.456*max(0.,qy+.019))-.094,-.5-qy);
   let c=max(min(.108-abs(x),.286-abs(qy)),min(x+.047,.218-abs(qy)));
   let nyc=max(box,select(select(y,n,column<0.),c,column>0.));
   let name=1.-smoothstep(-px/size,px/size,nyc);
   paint=mix(paint,black,max(name,circle*(1.-letter))*.981);
  }
 }else if((sheet==2u)|(sheet==3u)){
  let a=clamp((q.x-rim.w)/(fit.y-rim.w),0.,1.);
  let b=clamp((rim.z-q.x)/(rim.z-fit.z),0.,1.);
  let slope=(.058+.246*a)/(fit.y-rim.w);
  let back=-(.038+.26*cubeTerm(b))/(rim.z-fit.z);
  h=vec3f(select(back,slope,sheet==2u),1.,hoodSlope(v)/width*side);
  h.z+=.45*side*smoothstep(.877,.973,v);
  let joint=pressLine(q.z-side*width*.718,.0046,filterRadius);
  paint*=1.-.75*joint;
 }else if(sheet==4u){
  h=coachRoofNormal(q,fit,ends);
 }else if((sheet>=16u)&(sheet<=20u)){
  h=windshield(q,select(select(16u,17u,sheet==19u),18u,sheet==18u),fit,ends,rim).n;
  if((sheet==18u)&(m!=37u)&(m!=54u)){
   let t=clamp((q.y-rim.x)/(rim.y-rim.x),0.,1.);
   let centre=select(-.15-.049*t,-1.1775,q.x< -1.);
   let offset=q.x-centre;
   let gasket=smoothstep(.031-px,.036,abs(offset));
   let lip=exp(-abs(abs(offset)-.031)*388.);
   paint=mix(paint,vec3f(.011,.012,.013),.934*gasket);
   spec*=1.-.58*gasket;
   h.x+=sign(offset)*(.043+.31*lip);
  }
  if((sheet==19u)|(sheet==20u)){
   let sill=round(rim.x*80.)*.0125;
   let t=clamp((q.y-sill)/(rim.y-sill),0.,1.);
   let bow=max(0.,(t-.849)/.151);
   let front=mix(rim.w,ends.z,t)+.051*t*(1.-t)-.048*bow*bow;
   let back=mix(rim.z,ends.w,t)-.076*t*(1.-t)+.048*bow*bow;
   let opening=select(q.x-back,front-q.x,sheet==19u);
   let wide=select(.204,.091,sheet==19u);
   let across=smoothstep(.0,wide,opening);
   let wrap=vec3f(0.,.159+.069*t,side);
   h=normalize(mix(h,wrap,.12+.83*across));
   if(m!=37u){
    let lateral=extent-(width-.096-t*(.12+.046*t));
    let seal=1.-smoothstep(.0015,.009+px,min(abs(opening-wide),lateral+.028));
    paint*=1.-.81*seal;
    spec*=1.-.61*seal;
   }
  }
 }else if((sheet==12u)|(sheet==28u)){
  let axle=select(ends.y,ends.x,q.x>0.);
  let point=vec2f(q.x-axle,q.y-.327);
  let spin=wheelPhase(frame,id,axle,side*(width-.113));
  let r=length(point);let uv=point/max(.009,r);
  let wall=extent-(width-.113);
  if(sheet==12u){
   let crown=smoothstep(.289,.34,r);
   let lip=smoothstep(.182,.232,r);
   let angle=atan2(point.x,point.y)-spin.x;
   let tread=abs(fract(angle*11.459+abs(wall)*6.)-.5);
   let groove=abs(fract(wall*21.)-.5);
   let band=pressLine(min(abs(r-.261),abs(r-.278)),.0031,filterRadius);
   let cut=max(1.-smoothstep(.064,.139,tread),1.-smoothstep(.061,.12,groove));
   let detail=1.-smoothstep(.0036,.019,px);
   let wear=crown*mix(cut,.26,smoothstep(.017,.123,spin.y))*detail;
   // wall is measured from the wheel centre toward its own curb.
   // Transform both the inner and outer sidewall back to car space.
   let face=side*sign(wall);
   h=vec3f(uv*(crown*1.42+.098-.54*(1.-lip)),face*(max(.049,1.-crown)+.08*band+.092*grit));
   rough=.737-.104*crown;
   paint=vec3f(.0167,.0179,.0186)*(1.+.092*g+.167*grit+.37*band)*(1.-.73*wear);
   // The tread meets the road over a flat patch. Keep the bottom
   // highlight parallel to that patch, clear of the wheel bead.
   let foot=1.-smoothstep(.01,.214,q.y);
   h.x*=1.-.62*foot;
   paint*=1.-.72*foot;
   paint*=1.-.49*smoothstep(.461,.681,q.y);
   spec=vec3f(.016-.011*foot);
   if(taxi&!dent){
    // The tread is recessed behind the lip. The sidewall sees the
    // street almost down to the contact patch, the top sees the liner.
    let shade=smoothstep(.323,.641,q.y)*(.92-.39*smoothstep(.065,.12,wall));
    paint*=1.-shade;spec*=1.-shade;
   }
  }else{
   let bevel=smoothstep(.145,.186,r)-smoothstep(.176,.199,r);
   h=vec3f(uv*bevel*.71,side);
   let hub=1.-smoothstep(.061,.082,r);
   // The recessed openings in a pressed steel wheel and the five
   // zinc nuts use physical radii so they stay round in oblique views.
   let phi=atan2(point.y,point.x)+spin.x;
   let fleet=m==56u;
   let spoke=abs(fract(phi*select(.795774715,1.909859,fleet)+.25)-.5);
   let pocket=length(vec2f((r-.128)*select(1.03,1.94,fleet),spoke*select(.157,.098,fleet)));
   let rimBand=pressLine(r-.181,.0076,filterRadius);
   let aperture=1.-smoothstep(.024-filterRadius,.034+filterRadius,pocket);
   let angularBlur=smoothstep(.054,.425,spin.y);
   let cut=mix(aperture,.416*(1.-smoothstep(.008,.041,abs(r-.128))),angularBlur);
   let bead=pressLine(pocket-.032,.0051,filterRadius);
   let seal=pressLine(r-.194,.0033,filterRadius);
   if((m==56u)|(m==11u)){
    paint=mix(vec3f(.019,.021,.024),vec3f(.003,.003,.004),cut)+vec3f(.036,.041,.046)*rimBand;
    spec=vec3f(.047*(1.-.74*cut)+.127*rimBand+.063*bead);
    h+=vec3f(uv*(.389*rimBand-.56*seal+.232*bead*sign(r-.126)),0.);
    rough=.258+.303*cut+.076*angularBlur;
   }
   if(!fleet&(id!=0u)&(r>.051)&(r<.176)){
    // A turning wheel samples a finite arc during the exposure.
    let spokeWidth=abs(fract(phi*.795774715)-.5);
    let land=1.-smoothstep(.081,.139+px*1.24,spokeWidth);
    let strength=(1.-smoothstep(.152,.176,r))*smoothstep(.05,.079,r);
    let face=strength*mix(land,.201,angularBlur);
    let alloy=m==54u;
    paint=mix(paint,select(vec3f(.054,.058,.064),vec3f(.326,.336,.361),alloy),face);
    spec+=face*select(.074,.194,alloy);
    h+=vec3f(uv.y,-uv.x,0.)*face*(spokeWidth-.06)*4.74;
   }
   if(hub>.01){
    let d=length(vec2f(r-.044,.055*abs(fract(phi*.795774715)-.5)));
    let bolt=1.-smoothstep(.006,.011+px,d);
    let well=1.-smoothstep(.011,.0154+px,d);
    let cap=1.-smoothstep(.029,.035+px,r);
    let metal=vec3f(.139,.128,.107)*(1.-.87*well)+.127*cap+.331*bolt;
    paint=mix(paint,metal,hub);
    spec=mix(spec,vec3f(.52,.496,.455)*(.81+.183*bolt-.51*well),hub);
    h+=vec3f(uv*(.94*smoothstep(.032,.051,r)+.313*cap),0.);
    rough=.186+.069*grit;
   }
  }
 }else if(sheet==26u){
  let dy=(q.y-rim.x-.076)*17.4;
  h=vec3f(.88,dy,side*(extent-width-.061)*7.32);
 }else if((sheet!=14u)&(sheet!=23u)&(sheet!=10u)&(sheet!=13u)){
  let direction=sign(q.x);
  let edge=extent/(width-.086);
  let curve=.05*edge+.416*cubeTerm(edge);
  h=vec3f(direction,.11,side*curve/(width-.086));
  if((sheet==5u)|(sheet==25u)){
   let top=select(.599,.542,q.x>0.);
   h.y+=.686*smoothstep(top-.093,top+.014,q.y)-.82*(1.-smoothstep(.228,.345,q.y));
   let trim=pressLine(q.y-top+.036,.0043,filterRadius);
   let fold=q.y-.385;
   let rail=pressLine(q.y-top+.028,.0033,filterRadius);
   paint*=1.-.72*trim;
   // Fleet bumpers have a moulded bead in body colour.
   let brightwork=rail*select(1.,.116,taxi);
   paint=mix(paint,vec3f(.192,.208,.224),brightwork*.82);
   spec=mix(spec,vec3f(.552,.571,.609),brightwork);
   h.y+=.232*clamp(fold*61.,-1.,1.)*(1.-smoothstep(.012,.067,abs(fold)));
   h.z+=.317*side*smoothstep(.856,1.002,edge);
  }
  if((sheet==9u)|(sheet==15u)){
   // Recessed diamond grille behind the painted reveal. The subpixel
   // ribs converge on their average coverage with distance.
   let uv=vec2f(q.z*46.,q.y*67.);
   let lattice=abs(fract(vec2f(uv.x+uv.y,uv.x-uv.y))-.5);
   let mask=1.-smoothstep(.001,.0067,px);
   let rib=mix(.31,1.-smoothstep(.043,.135,min(lattice.x,lattice.y)),mask);
   paint=vec3f(.0022,.0025,.0029)*(1.+5.9*rib);
   spec=vec3f(.009+.059*rib);
   rough=.471;
   if(sheet==15u){
    let fins=airSlot(q,filterRadius);
    paint+=vec3f(.068,.073,.081)*fins.x+vec3f(.107,.119,.132)*fins.y;
    spec+=vec3f(.107*fins.x+.156*fins.y);
    h.y+=.271*fins.y-.342*fins.x;
   }else if(taxi&(m==54u)){
    // Preserve the rolled normals on the fitted metal surround.
    paint=vec3f(.132,.149,.165);spec=vec3f(.673,.716,.759);
    rough=.128;h=vec3f(0.);
   }else if(taxi){
    let bars=grilleBars(q,coachEye(view,frame,id),filterRadius);
    paint+=vec3f(.043,.048,.054)*bars.z;
    paint+=vec3f(.121,.135,.149)*bars.x+vec3f(.189,.201,.219)*bars.y;
    spec+=vec3f(.241)*bars.x+vec3f(.081)*bars.z;
    let profile=taxiGrille(q.z);
    let ends=vec2f(q.y-profile.x,profile.y-q.y);
    let inset=min(min(ends.x,ends.y),.432-extent);
    let bezel=1.-smoothstep(.026-filterRadius,.031+filterRadius,inset);
    let chrome=pressLine(inset-.014,.0098,filterRadius);
    let center=length(vec2f(q.z,(q.y-.652)*2.46));
    let emblem=1.-smoothstep(.057-filterRadius,.061+filterRadius,center);
    let ring=pressLine(center-.054,.005,filterRadius);
    let stroke=(1.-smoothstep(.001,.0035+px,abs(q.y-.652+.083*q.z)))*(1.-smoothstep(.014,.042,extent));
    let silver=max(chrome,max(ring,stroke));
    paint=mix(paint,vec3f(.013,.015,.018),bezel);
    paint=mix(paint,vec3f(.009,.018,.031),emblem);
    paint=mix(paint,vec3f(.216,.226,.237),silver);
    spec=mix(spec,vec3f(.146+.524*silver),max(bezel,emblem));
    h.y=.149+.142*smoothstep(.562,.774,q.y)+bezel*mix(-.27,.43,smoothstep(-.035,.035,ends.x-ends.y));
    h.z+=side*.49*smoothstep(.323,.429,extent)*bezel;
    highlight=vec3f(.132,.146,.161)*(1.-night)*(bars.y*(1.-max(bezel,emblem))+.68*silver);
    rough=.173;
   }
  }
  if((sheet==11u)|(sheet==27u)|(sheet==7u)|(sheet==8u)){
   let main=sheet==7u;
   rough=.126;
   if(main){
    let start=select(select(.393,.326,ends.w< -1.2),.446,taxi);
    let optics=lampCup(q,start,width,taxi,frame,id,view,filterRadius,night,dent);
    let cup=optics.coat;
    let radius=cup.z;
    paint=vec3f(.921,.952,1.)*cup.x;
    // The smooth outer cover crosses both reflectors without a seam.
    h.y+=1.42*(q.y-select(.63,.653,taxi));
    h.z+=.116*side*clamp((extent-start)*5.1-.726,-1.,1.);
    let live=(id!=0u)&!dent;
    let hot=exp(-4.18*radius*radius);
    // The lit reflector follows the same facets as the unlit lamp.
    let running=optics.running;
    let daytime=select(.0,.206,live);
    let lamp=max(night,daytime);
    highlight=vec3f(5.58,4.821,3.766)*hot*lamp;
    highlight+=vec3f(.856,.937,1.)*cup.y*(1.-night);
    highlight+=vec3f(.817,.944,1.029)*running*lamp*select(.327,1.183,live);
    highlight+=vec3f(.392,.424,.463)*(.029+night*1.09);
    // A hard silver return below the clear outer lens. Use the
    // existing street ray rather than tracing another layer. Keep
    // the original beam and filament response after dusk or a hit.
    let bowl=optics.mirror;
    let metal=select(bowl.w,0.,dent)*(1.-smoothstep(.2,.82,night));
    h=mix(h,bowl.xyz,.934*metal);
    spec=vec3f(.052)+vec3f(.72,.757,.778)*metal;
    rough=mix(rough,.083,metal);
   }else if(sheet==8u){
    let optics=markerLens(q,width,view,frame,id,filterRadius,taxi);
    let marker=optics[0];
    let intact=select(1.-night,0.,dent);
    h+=optics[1].xyz*intact;
    paint=marker.rgb;
    highlight=marker.rgb*(marker.w*(1.-night)+.029+.37*night);
    if((id==0u)&!dent){highlight+=parkedLight(sheet,slot)*(1.+marker.w);}
    spec=vec3f(mix(.067,optics[1].w,intact));
   }else{
    let reverse=sheet==27u;
    let left=select(select(.45,.511,ends.w< -1.2),.503,taxi);
    let lens=rearLens(q,normal,view,width,left,filterRadius,reverse);
    let pigment=select(vec3f(.586,.008,.002),vec3f(.439,.485,.537),reverse);
    paint=vec3f(.006,.003,.002)+pigment*lens.x;
    spec=vec3f(lens.w);
    highlight=vec3f(.961,.984,1.)*lens.y*(1.-night)+pigment*lens.x*(.093+.119*night);
    if(!dent){
     if(id==0u){highlight+=parkedLight(sheet,slot)*lens.z;}
     else{
      let signal=tailFilament(frame,id);
      let power=.38+night*.58+max(signal.x,stopPower(slot))*1.74;
      highlight+=select(vec3f(1.,.014,.005)*power,vec3f(2.74,2.37,1.88)*signal.y,reverse)*lens.z;
     }
    }
   }
   if(taxi&main){
    let edge=taxiLens(q.z);
    let seal=min(min(q.y-edge.x,edge.y-q.y),min(extent-.445,width-.102-extent));
    let rubber=1.-smoothstep(.0025-filterRadius,.0064+filterRadius,seal);
    let lip=pressLine(seal-.009,.0026,filterRadius);
    paint=mix(paint,vec3f(.008,.009,.011),rubber);
    spec=spec*(1.-.615*rubber)+.276*lip;
    highlight*=1.-rubber;
    h.y+=.198*(q.y-.653)+.084*lip;
    rough+=.289*rubber;
   }
  }
 }
 // A fragment belongs to only one of the quarter mark, the number
 // plate or the roof sign. Run the curved type stencil only once.
 // The serial lies at x=-1.343, well behind the door medallion
 // at x=.39. Apply it before the film on the lower panel.
 let plate=(sheet==14u)&(m==22u);
 let roofSign=sheet==23u;
 let quarter=flank&taxi&(m==31u)&(abs(q.y-.857)<.038);
 if(plate|roofSign|quarter){
  var stampAt=vec2f(0.);
  var taxiFace=false;
  var height=.067;
  if(plate){
   stampAt=vec2f(-q.z*sign(q.x),q.y-select(.7135,.3965,q.x>0.));
   height=select(.079,.084,taxi);
  }else if(roofSign){
   let z=q.x+.4;
   taxiFace=abs(z)*.469>extent;
   stampAt=vec2f(select(z*side,-q.z*sign(z),taxiFace),q.y-fit.w-.094);
   height=select(.102,.107,taxiFace);
  }else{
   stampAt=vec2f((q.x+1.343)*side,q.y-.857);
  }
  let ink=carType(stampAt,height,px,taxiFace,slot,taxi|roofSign,plate&(ends.w< -1.2));
  if(plate){
   let uv=stampAt;
   let band=smoothstep(.047,.051+px,abs(uv.y));
   let nut=1.-smoothstep(.003,.005+px,length(abs(uv)-vec2f(.106,.044)));
   let enamel=select(vec3f(.789,.822,.797),vec3f(.879,.487,.069),taxi);
   let keyline=select(.149,.139,taxi);
   let edge=smoothstep(keyline-.001,keyline+.004+px,abs(uv.x));
   paint=mix(enamel,vec3f(.008,.017,.033),max(ink,max(band,edge)));
   if(cityFxPaint[196].x==102.){paint=miamiPlate(uv,ink,px);}
   paint=mix(paint,vec3f(.157,.164,.177),nut);
   spec=vec3f(.044+.256*nut);rough=.28;
  }else if(roofSign){
   let front=taxiFace;let uv=stampAt;
   let end=abs(uv.x)-.264;
   let lens=(1.-smoothstep(.0,.005+px,max(abs(end)-.035,abs(uv.y)-.032)))*select(1.,0.,front);
   let lit=max(ink,lens);
   paint=mix(black,vec3f(.969,.493,.061),lit);
   highlight=vec3f(1.,.423,.044)*lit*(.297+1.94*night);
   rough=.279;
  }else{paint=mix(paint,black,ink);}
 }
 // Road film and the rolled bumper corner continue across the
 // joint between the painted cover and the quarter panel.
 if(flank|(sheet==5u)){
  let lower=1.-smoothstep(.217,.563,q.y);
  let baseShade=1.-smoothstep(.253,.69,q.y);
  if(m==31u){
   // Tyre spray lands just behind each wheel and tails off along
   // the rocker. The filtered grain is in the original panel frame,
   // so dust stays with a moving door or a section torn from it.
   let track=min(abs(q.x-ends.x+.471),abs(q.x-ends.y+.471));
   let fan=max(0.,1.-track*1.94);
   let deposit=smoothstep(.067,.483,grit+.279*g)*lower*(.174+.826*fan);
   let dirt=lower*.093+deposit*.474;
   paint=mix(paint,vec3f(.101,.072,.038)*(.87+grit),dirt);
   paint*=1.-.546*baseShade;
   rough+=.117*lower+.194*deposit;
   spec*=1.-.652*deposit;
  }else{
   paint=mix(paint,vec3f(.139,.112,.078)*(.7+grit),lower*(.136+.134*g));
   paint*=1.-.474*baseShade;
   rough+=lower*.139;
  }
  let edge=select(fit.z-q.x,q.x-fit.y,q.x>0.);
  if((q.y<.624)&(edge>-.267)&(extent>width-.221)){
   let turn=smoothstep(-.267,-.078,edge);
   let cap=select(.599,.542,q.x>0.);
   let roll=.11+.686*smoothstep(cap-.093,cap+.014,q.y)-.82*(1.-smoothstep(.228,.345,q.y));
   let bend=vec3f(sign(q.x)*turn,roll,side*(1.-.46*turn));
   let strength=smoothstep(width-.221,width-.139,extent)*(1.-smoothstep(cap-.022,cap+.019,q.y));
   h=mix(h,bend,strength*smoothstep(-.267,-.186,edge));
  }
 }
 // At the wing the pressed return and the outer panel overlap.
 // Both sides of that joint must share the same rolled highlight,
 // independent of the ends of the individual stock strips.
 if(((sheet==1u)|(sheet==2u)|(sheet==3u)|(sheet==21u))&(q.y>.61)&((q.x>rim.w)|(q.x<rim.z))){
  let nose=clamp((q.x-rim.w)/(fit.y-rim.w),0.,1.);
  let tail=clamp((rim.z-q.x)/(rim.z-fit.z),0.,1.);
  let f=clamp((q.x-fit.y+.647)/.647,0.,1.);
  let b=clamp((fit.z+.681-q.x)/.681,0.,1.);
  let edge=width-.124*cubeTerm(f)-.127*cubeTerm(b);
  let deck=rim.x+.031-.058*nose-.123*nose*nose+select(.067,0.,q.x>0.)-.038*tail-.065*cubeTerm(tail)*tail;
  let roll=smoothstep(.095,.147,.083+deck-q.y-(edge-extent)*.428);
  let slope=select(-(.038+.26*cubeTerm(tail))/(rim.z-fit.z),(.058+.246*nose)/(fit.y-rim.w),q.x>0.);
  let upward=vec3f(slope,1.,.206*side);
  let lateral=skinSide(q,fit,rim);
  let corner=mix(upward,lateral,roll);
  h=mix(h,corner,smoothstep(edge-.134,edge-.056,extent));
 }
 if(sheet==12u&&cityFxPaint[196].x==102.&&fit.y>2.37&&fit.y<2.42){
  let stripe=miamiWhitewall(q,select(ends.y,ends.x,q.x>0.),width,px);
  let occlusion=select(1.,.62+.38*smoothstep(.047,.214,q.y)-.39*smoothstep(.471,.633,q.y),openCar);
  paint=mix(paint,vec3f(.426,.395,.329)*(.89+.063*grit)*occlusion,stripe);
 }
 if(metal&(sheet!=28u)){
  spec=vec3f(.519,.535,.551);
  if(!roofSign){paint*=.299;rough=.182;}
 }
 if(sheet==13u){spec=vec3f(.89);paint*=.03;rough=.067;h=vec3f(-1.,.037,.419*side);}
 var n=normal;
 if(dot(h,h)>.0001){
  let pressed=normalize(surfaceVector(h,frame,id));
  let al=dot(pressed,normal);
  let exterior=dot(pressed,view);
  // A tool exposes the edge of a pressed sheet. Leave a real cut
  // edge and the inside alone when the view looks under the skin.
  // The short upright ends between adjacent hood courses have an
  // axis normal. Keep the continuous crown there. A cut still exposes
  // the true side of the sheet, and the underside keeps its own light.
  let crown=(sheet>=2u)&(sheet<=4u)&!dent;
  let keep=smoothstep(select(-.123,-.68,crown),select(-.015,-.55,crown),al)*smoothstep(-.12,.021,exterior);
  n=normalize(mix(n,pressed,keep));
 }
 if(dent){n=normalize(mix(n,normal,.49)+vec3f(g,.113,grit)*.379);rough+=.218;paint*=.736;}
 // The other factory colours use the shared lacquer response directly.
 // Yellow and silver receive their filter in bodyReflection instead.
 if(((m==32u)|(m==33u)|(m==35u)|(m==56u))&&bodyPanel(marks)){
  let clear=(1.-smoothstep(.174,.364,rough))*(1.-night);
  spec*=1.-.82*clear*coachGlare(n,view,clamp(dot(n,view),0.,1.));
 }
 return Finish(n,paint*(1.+g*.045+grit*.017),highlight,spec,rough);
}
fn localReflection(at:vec3f,n:vec3f,r:vec3f,rough:f32)->vec3f{
 let survey=silverTrace(at,r,rough);
 if(survey.a>.999){return survey.rgb;}
 var weight=1.;var rgb=vec3f(0.);
 let p=at+n*.39;
 for(var i=0;i<16;i++){
  let u=f32(i);
  let q=p+r*(.61+u*(.513+.102*u));
  // Throughout the survey fade, a ray reaching pavement or a solid
  // wall keeps the same measured fraction as one reaching the skyline.
  if(q.y<.05){
   let road=rgb+weight*vec3f(.041,.043,.045)*(1.-.919*nightfall());
   return mix(road,survey.rgb,survey.a);
  }
  let cell=(q-probeCorner())/probeSpan();
  if(any(cell<vec3f(0.))||any(cell>vec3f(1.))){break;}
  let c=textureSampleLevel(lightSources,linearSampler,cell,0.);
  let alpha=smoothstep(.079,.73,c.a);
  rgb+=weight*c.rgb*alpha;weight*=1.-alpha;
  if(weight<.014){return mix(rgb,survey.rgb,survey.a);}
 }
 let far=skylineRay(p,n,r);
 var outside=far.rgb*(1.-.922*nightfall());
 if(far.a<=.0){outside=cityFxAir(r);}
 return mix(rgb+weight*outside,survey.rgb,survey.a);
}
`;
