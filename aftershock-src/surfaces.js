import {paintSheet,stockCount} from './materialBook.js';
import {headlights,lampRays} from './beams.js';
import {studioLight} from './games/studioLight.js';
import {topsides} from './topsides.js';
import {bayElevations} from './miami/skyline.js';
import {railEnamel} from './railFinish.js';
import {streetWear,wearStreet} from './streetwear.js';
import {lyricPress} from './lyricPress.js';
import {wayInk} from './games/wayType.js';
// Surface coordinates come from the untransformed solid. A brick keeps
// its mortar lines and chips even as its centre of mass tumbles.
export const buffers={stockBook:paintSheet()};
export const textures={
 dipped:{format:'rgba16float',size:[56,12,64]},
 streetImprint:streetWear,
 firedClay:{source:"cdn/value.9cd763dc5b811f93ae87ac68b97014171512c294cb904ac8c66dad3d6c206254.jpg",cell:[1536,1536]},
 patinaMap:{source:"cdn/value.5e4b9164b6925688bbd2e6449f47ae974ed798609cf2359db2a85487484e06a5.jpg",cell:[768,768]},
 reliefMap:{source:"cdn/value.55eab27bdb170c5587542aaa1bcad763ee51f12bdb8129da6472f0baec63b197.jpg",cell:[768,768]}
};
let worn=false;
export function step(){
 if(worn)return;
 worn=true;wearStreet();
}
export const passes=[{label:'Dipped beams',shader:'lampProfile',ahead:true,target:'dipped',count:()=>lampRays(passes[0].ran)}];
// Secondary architecture. Evaluate recesses and window reveals at
// their physical width. Filter the mullions before they reach a pixel.
// 'across' sets the reflected fraction. For the finished view a ray origin
// leaves the material with its tint and transmittance. All cities use a
// single copy of the skyline trace. A program gets no more than
// the panes it draws: with the skyline's rays in it, unused, the street's
// first look took a Pixel 10 of September 2026 half a minute, and was
// refused. For the same reason the sky is asked once for a wall and a roof.
const highrise=(name,across,trace=name==='highriseSeen')=>`
fn ${name}(q:vec3f,axis:u32,m:u32,n:vec3f,bay:vec4f,light:vec3f,observer:vec3f)->vec3f{
 var far:Storey;
 ${trace?'var rayOrigin=vec4f(0.);':''}
 if(m>=76u){far=roofWorks(q,n,m,axis,bay,light,observer);}
 else if(cityFxPaint[196].x==102.){
  let coast=biscayneElevation(q,axis,m,n,bay,light,observer);
  if(all(coast.gleam<vec3f(.0001))){return coast.paint;}
  ${trace?'far=coast;rayOrigin=vec4f(q,1.);':
  'far=Storey(coast.paint,coast.toward,coast.gleam*(.23+.77*smoothstep(2.,30.,q.y)));'}
 }else{far=${name}Storey(q,axis,m,n,bay,light,observer${trace?',&rayOrigin':''});}
 ${trace?'if(all(far.gleam==vec3f(0.))){return far.paint;}if(rayOrigin.w>0.){return far.paint+far.gleam*skylineGlazing(rayOrigin.xyz,n,far.toward);}':''}
 return far.paint+skyWash(far.toward)*far.gleam;
}
fn ${name}Storey(q:vec3f,axis:u32,m:u32,n:vec3f,bay:vec4f,light:vec3f,observer:vec3f${trace?',rayOrigin:ptr<function,vec4f>':''})->Storey{
 let uv=tileCoord(q,axis);
 let kind=m-64u;let glass=kind>=8u;
 let plane=select(q.z,q.x,axis==0u);
 // Derive the window pitch from the authored plane. Perspective
 // interpolation can straddle an integer on a perfectly flat wall.
 let facadeGrid=round(plane*80.);
 // Leave the masonry pitch intact. The hotel and tenements have
 // actual metalwork fitted to those particular windows.
 let foundation=cityFxHash(vec2f(floor((facadeGrid*11.+.5)/80.),f32(m)*.7));
 var lightAfterDark=vec3f(0.);
 var a=skylinePigment(kind)*(.664+.661*foundation);
 if(axis==1u){return Storey(a*light,n,vec3f(0.));}
 let lengthM=max(1.,bay.y-bay.x);
 // Paired green casements, bronze ribbons, deep stone reveals and
 // smoked curtain walls. Fit one pair between the physical fins
 // in distance.js, down to the narrower return at a setback.
 let grade=kind&3u;
 let pitch=vec4f(3.12,4.32,3.70,3.36)[grade];
 let width0=select(2.081+.941*foundation,pitch,glass);
 // Limestone offices have paired lights between each 3.88 m pier.
 // The print works have broader steel casements in groups of three.
 let limestone=kind==4u;let loft=kind==5u;
 let units=select(select(1.,2.,limestone||glass),3.,loft);
 let moduleWidth=select(select(width0,3.88,limestone),6.54,loft);
 let columns=units*max(1.,round(lengthM/moduleWidth));
 let width=lengthM/columns;
 let k=vec2f((uv.x-bay.x)/width,(uv.y-.15)/3.328);
 let window=fract(k);let ij=floor(k);
 let lease=round(foundation*113.);
 let hash=cityFxHash(ij+vec2f(lease+f32(m)*.87,lease*.38));
 let desk=fract(foundation*27.571+ij.x*.618034);
 let eyeRay=q-observer;let dist=length(eyeRay);
 let px=clamp(dist*.000595,.007,.154);
 let even=fract(ij.x*.5)<.25;
 let street=q.y<3.392;
 let trimWide=kind==1u||kind==2u||kind==6u;
 let ornate=kind==0u||kind==4u||kind==7u;
 let paired=kind==0u||kind==2u||kind==3u;
 let jambShift=select(0.,select(.072,-.072,even),paired);
 let offset=select(select(jambShift,select(.076,-.076,even),limestone),
                   .177*(fract((ij.x+.5)/3.)-.5),loft);
 let jamb=window.x-.5+select(offset,0.,street);
 let mullion=abs(jamb);
 let sash=window.y-.506;
 let l=vec2f(mullion,abs(sash));
 let curtain=vec2f(vec4f(.427,.486,.359,.472)[grade],vec4f(.374,.293,.395,.439)[grade]);
 let opening=select(select(vec2f(.235,.313),vec2f(.32,select(.313,.266,kind==2u)),trimWide),curtain,glass);
 let size0=select(select(opening,vec2f(.321,.317),limestone),vec2f(.401,.343),loft);
 let w=select(size0.x,.416,street);let h=select(size0.y,.37,street);
 let edge=min(w-l.x,h-l.y);
 let inside=smoothstep(-px*.58,px*.58,edge);
 // Read runoff from the same wall coordinates as the lintels.
 // The old four-knot noise field is only needed at shopfront height.
 var drip=desk;
 if(!glass){
  if(street){drip=cloudN(uv*vec2f(1.723,.125));}
  else{
   let trail=abs(fract(uv.x*.648+foundation+.032*uv.y)-.5);
   drip=.23+.61*trail+.264*desk;
  }
 }
 let courseBand=1.-smoothstep(.013,.035+px,min(window.y,1.-window.y));
 a*=(.743+.267*drip+.092*desk)*(1.-courseBand*select(.164,.31,ornate));
 if(!glass){
  let sill=1.-smoothstep(.014,.021+px,abs(sash+h+.032));
  let cap=1.-smoothstep(.023,.035+px,abs(sash-h-.04));
  let side=1.-smoothstep(w+.034,w+.063+px,mullion);
  let trim=1.-smoothstep(.013,.047+px,abs(edge));
  a*=1.-trim*select(.26,.53,jamb<0.);
  let trimMat=select(a*1.26,vec3f(.44,.382,.319),ornate);
  a=mix(a,trimMat,side*max(.96*sill,cap*select(.48,.95,ornate)));
  if(kind<4u){
   let seam=course(uv,.237,.086,1.,.0041,px*1.55);
   a*=.82+.196*seam.x+.176*(seam.y-.5);
  }
  if((limestone||loft)&&!street){
   // A bronze spandrel is recessed between the stone piers. The
   // print works have dark iron lintels and a projecting stone sill.
   let across=abs(fract(k.x/units)-.5)*units;
   let returnEdge=units*.5-across;
   let joint=smoothstep(.096-.5*px,.184+.5*px,returnEdge);
   let cornice=1.-smoothstep(.021,.048+px*.54,abs(sash+h+.043));
   let head=1.-smoothstep(.018,.059+.47*px,abs(sash-h-.049));
   if(limestone){
    let bronze=vec3f(.069,.087,.084)*(.73+.4*drip+.23*desk);
    let panel=joint*smoothstep(.238,.361+px,l.y);
    a=mix(a,bronze,panel*.91);
    a*=.71+.29*smoothstep(.0,.069+px,abs(returnEdge-.178));
    a+=vec3f(.088,.076,.054)*(cornice+.32*head)*joint;
   }else{
    a*=vec3f(.932,.724,.621)*(.84+.28*desk);
    a=mix(a,vec3f(.043,.048,.049),head*joint*.91);
    a=mix(a,vec3f(.357,.31,.251),cornice*joint*.87);
   }
  }else if(ornate&&l.x>.436){a*=.753;}
 }else{
  // A shadow under the floor edge fades across the spandrel. A hard
  // threshold here made a whole course flash white at some distances.
  let brow=smoothstep(h-.012-.37*px,.49+.45*px,l.y);
  let returnFace=smoothstep(w-.04-.36*px,w+.025+.45*px,l.x);
  a*=.432+.539*brow+.276*returnFace;
  // Exposed pale piers on the precast offices. Metal fins on the
  // alternate stack carry the edge of a pair of green casements.
  if(kind==10u){a=mix(a,vec3f(.392,.341,.274),returnFace*.74);}
  else if(kind==8u){a*=1.+returnFace*select(.91,0.,even==(jamb>.0));}
 }
 if(street){
  let sign=select(vec3f(.087,.045,.027),vec3f(.029,.072,.063),desk>.5);
  a=mix(a,sign,.76*smoothstep(.813,.888,window.y));
 }
 let top=1.-.314*(1.-smoothstep(0.,1.75,bay.w-q.y));
 // A lintel shades the top of a bay, even if the recessed glass
 // is smaller than a shadow texel. Scale to its actual reveal.
 let reveal=1.-smoothstep(.0,.083+px,abs(sash-h-.052));
 let foot=1.-smoothstep(.0,.108+px,abs(sash+h+.067));
 let surround=1.-smoothstep(w-.012,w+.094+px,l.x);
 let weather=1.-surround*(.164*reveal+.282*foot*(.43+drip));
 // A narrow shaft catches daylight higher up than a low waterfront
 // block. The existing aerial pass supplies the actual distance haze.
 let plinth=.594+(.397+.106*foundation)*smoothstep(.3,9.+21.*foundation,q.y);
 if(inside==0.&&nightfall()<=.001){return Storey(a*light*top*weather*plinth,n,vec3f(0.));}
 let view=eyeRay/max(.0001,dist);
 let reflected=reflect(view,n);
 let cosine=abs(dot(n,view));
 let edgeView=1.-cosine;
 let edge2=edgeView*edgeView;
 let fres=edge2*edge2*edgeView;
 let sunward=dot(n,cityFxSun.xyz);
 // Partition a floor into whole offices. Pairs of stone windows and
 // steel triplets follow their piers. The partitions in a curtain wall
 // can move between storeys. Trim the end offices to the actual corners.
 let office=(glass||limestone||loft)&&!street;
 // Two buildings on the same street line can have the same cladding.
 // Anchor their tenants to the lot corner, not just the wall plane.
 let lot=fract(foundation+round(bay.x*80.)*.00179);
 let floorKey=cityFxHash(vec2f(lot*633.+f32(kind),ij.y*1.879));
 let count=select(2.,select(3.,4.,kind==9u||kind==11u),glass||loft);
 let shift=select(0.,floor(floorKey*count),glass);
 let group=floor((clamp(ij.x,0.,columns-1.)+shift)/count);
 let suiteIndex=select(floor((ij.x+floorKey*4.)*select(.417,.193,glass)),group,office);
 let suite=cityFxHash(vec2f(suiteIndex,ij.y)+lot*97.);
 let tangent=select(view.x,view.z,axis==0u);
 let size=vec2f(width,3.328);
 let recess=select(.196+.123*foundation,.049,glass);
 let sight=vec2f(tangent,view.y)/(size*max(.139,cosine));
 let front=vec2f(jamb,sash);
 let setIn=sight*recess;
 let back=front+setIn;
 let depth=min(w-abs(back.x),h-abs(back.y));
 let throat=smoothstep(-px*.46,.031+px*.49,depth);
 // The reflected path crosses the outer opening a second time.
 // The upper reveal can occlude the sky without cutting off the room.
 let exit=back+setIn;
 let edgeOut=min(w-abs(exit.x),h-abs(exit.y));
 let clearView=smoothstep(-.54*px,.014+.54*px,edgeOut);
 let track=select(.141+.193*suite,.083+.127*floorKey,office);
 let behind=back+sight*track;
 // Independent roller pulls on a shared track. A pull changes the
 // height of a real edge, keeping the glass in front of it reflective.
 // An office refit affects whole floors. Individual pulls and
 // replacement panes still vary inside each suite.
 let tenant=select(.398*hash+.602*suite,.35*floorKey+.49*suite+.16*hash,office);
 let lower=select(.347,.276,office);let upper=select(.749,.763,office);
 let pull=smoothstep(lower,upper,tenant+select(.147*(hash-.5),.242*(desk-.5),office));
 // Refurbished suites have a continuous solar shade. Older flats,
 // hotel rooms and some converted offices have two drapes that part
 // unevenly. Both pulls live on the track behind the glass.
 let refit=!street&&.64*floorKey+.36*suite>.639;
 let parted=!street&&!refit&&select(suite>.247,floorKey<.305,office);
 let seam=behind.x+(.36*hash-.18)*w;
 let hem=select(behind.y-h*(1.15-2.19*pull),abs(seam)-w*(1.19-1.23*pull),parted);
 let screen=smoothstep(-.43*px,.43*px,hem);
 // Preserve the projected area of the bottom rail at a distance.
 let rail=(1.-smoothstep(.005,.013+.51*px,abs(hem)))*min(1.,.028/px);
 // The tenant orders the fabric. The former column-based colour
 // made every floor above a pale shade look like the same office.
 let weave=clamp(1.47*fract(suite*6.37+foundation)-.235,0.,1.);
 let daylight=select(.07+.79*weave+.14*hash,.047+.798*weave+.155*hash,office);
 let blinds=select(.028+.681*daylight*daylight,.02+.665*daylight*daylight,office)*(1.-.59*rail);
 let tint=mix(vec3f(.692,.821,.962),vec3f(1.134,.902,.582),.33*lot+.67*suite);
 var rearPost=0.;
 var interior=vec3f(0.);var workLight=vec3f(0.);
 var staffed=0.;
 let night=nightfall();
 // Keep adjacent night shifts together instead of lighting each
 // pane independently. The floor still has private room switches.
 let circuit=.472*suite+.357*floorKey+.171*lot;
 // Non-working bays on the lowest-power office circuits contain
 // mechanical air intakes. Their recessed louvres replace both the
 // room and the exterior reflection. Keep each lease in one piece.
 if(office&&floorKey<.186&&suite<.52){
  let louvre=abs(fract((back.y+h)*14.)-.5);
  let blade=.68+(louvre-.25)*max(0.,1.86-23.*px);
  let grille=mix(vec3f(.074,.087,.093),vec3f(.331,.316,.26),suite*1.9);
  let casing=mix(a*.44,grille*blade,throat);
  let diffuse=light+night*vec3f(.041,.051,.067);
  return Storey(mix(a*top*weather,casing,inside)*diffuse*plinth,n,vec3f(0.));
 }
 var finish=vec3f(0.);var glow=0.;
 if(screen<1.&&throat>0.){
  // The same bay coordinates bound the rooms behind old masonry
  // casements and the curtain wall. A sight line stops at the first
  // partition, soffit, floor or back wall, also from a mirror camera.
  var bounds=vec2f(group,group+1.)*count-shift;
  if(!office){
   // Invert the existing lease boundaries to keep every partition
   // on a pier, including the short rooms at either end of a row.
   bounds=ceil(vec2f(suiteIndex,suiteIndex+1.)/select(.417,.193,glass)-floorKey*4.);
  }
  let first=max(0.,bounds.x);
  let span=min(columns,bounds.y)-first;
  let u=k.x-first+setIn.x;
  let side=select(u,span-u,sight.x>0.);
  let soffit=.409+.049*floorKey;
  let clear=select(.465+back.y,soffit-back.y,sight.y>0.);
  let travel=max(vec2f(0.),vec2f(side,clear))/max(abs(sight),vec2f(.001));
  let roomDepth=select(2.08+1.81*floorKey,1.86+3.06*suite,office);
  let distance=min(roomDepth,min(travel.x,travel.y));
  let hit=vec2f(u,back.y)+sight*distance;
  let ceiling=smoothstep(soffit-.036-.33*px,soffit,hit.y);
  let sideWall=1.-smoothstep(.0,.071+px,min(hit.x,span-hit.x));
  if(office){
   // The face of a low storage wall projects in front of the rear
   // partition. The ceiling and jamb can both occlude it.
   let cabinet=.91+.72*circuit;
   let lip=max(cabinet-distance,back.y+sight.y*cabinet+.177-.159*weave);
   let storage=1.-smoothstep(-px,px,lip);
   // Long and crosswise diffusers fit between the office partitions.
   let longWay=floorKey>.39;
   let across=abs(hit.x-(.38+.24*circuit)*span)*width-select(.286,.637,longWay);
   let halfDepth=select(.637,.286,longWay);
   let along=abs(distance-(1.12+.83*floorKey))-halfDepth;
   let blur=clamp(px/max(.1,abs(view.y)),.015,.68);
   let strip=(1.-smoothstep(-blur,blur,max(across,along)))*min(1.,.286/blur);
   let shade=(1.-.63*sideWall)*(1.-.82*storage);
   let diffuser=ceiling*(.039+.794*strip);
   glow=(.032+diffuser)*shade;
   let plaster=mix(vec3f(.114,.105,.09),vec3f(.172,.186,.192),ceiling);
   finish=plaster*(.24+.91*suite)*shade*(1.-.14*distance);
  }
  else{
   // A recessed doorway breaks the back partition. From the side
   // the nearer return conceals it, from below the ceiling takes over.
   let door=abs(hit.x-.63*span)-.194;
   let rear=1.-smoothstep(.0,.064+px,roomDepth-distance);
   rearPost=(1.-smoothstep(-px,px,door))*(1.-smoothstep(.052,.108+px,hit.y))*rear;
   let wall=mix(vec3f(.092,.079,.064),vec3f(.174,.17,.157),ceiling);
   finish=wall*(.32+.67*suite)*(1.-.79*rearPost)*(1.-.65*sideWall)*(1.-.12*distance);
  }
 }
 if(office){
  staffed=smoothstep(.495,.638,circuit);
  let lamp=mix(vec3f(1.22,.635,.241),vec3f(.694,.892,1.05),.71*lot+.29*floorKey);
  workLight=lamp*staffed*mix(glow,.042+.067*daylight,screen)*mix(1.19,2.46,night)*(1.-.78*rail);
 }
 // The fabric is on the track behind the glass. Its shaded edge
 // follows the jamb as the eye moves, independent of the reflection.
 let overlap=min(w-abs(behind.x),h-behind.y);
 let recessLight=.34+.66*smoothstep(-px,.091+px,overlap);
 var fabric=blinds*recessLight;
 if(parted){
  // Broad folds lose contrast when the cloth no longer resolves.
  let fold=abs(fract(3.36*width*seam)-.5)-.25;
  fabric*=1.+fold*max(0.,1.26-11.8*px);
 }
 interior=mix(finish,tint*fabric,screen);
 let sunTangent=select(cityFxSun.x,cityFxSun.z,axis==0u);
 // The shadow of the lintel falls on the fabric behind the glazing.
 let inset=track*screen;
 let shadow=back+sight*inset+vec2f(sunTangent,cityFxSun.y)*(recess+inset)/(size*max(.185,sunward));
 let openSun=min(w-abs(shadow.x),h-abs(shadow.y));
 let shade=mix(1.,.164+.836*smoothstep(-.01-px*.52,.044+px*.46,openSun),smoothstep(.0,.34,sunward));
 var outside=vec3f(0.);var gleam=0.;
 ${across}
 // Clear anodised, bronze, silver and smoke-tinted curtain walls
 // retain one uninterrupted image. Vary the coating by run, with a
 // smaller change at individual replacement sheets.
 let metal=array<vec3f,4>(vec3f(.056,.129,.113),vec3f(.129,.092,.068),
                           vec3f(.114,.126,.134),vec3f(.052,.081,.122));
 let glaze=select(vec3f(.07,.087,.099),metal[kind&3u],glass);
 // A clear replacement catches a cooler sky. The bronze film remains
 // on whole older leases, with an occasional exchanged pane.
 let coating=mix(vec3f(.584,.842,1.137),vec3f(1.192,1.043,.716),.29*foundation+.71*suite);
 let film=select(.32+.68*suite+.61*hash,.22+.97*suite+.14*lot+.33*hash,office);
 let mirrors=mix(glaze*coating*select(film,1.395-.43*hash,refit),vec3f(.83),fres);
 var pane=interior*light*(.31+.69*shade);
 if(!street){
  // Daylight crosses the film twice. A light inside crosses it once.
  let trans=vec3f(1.)-mirrors;
  let fill=light/(1.+.51*light)+vec3f(.094,.111,.137)*(1.-night);
  pane=trans*(workLight+trans*interior*fill*(.43+.57*shade));
 }
 let well=select(.264,.398,glass)+.224*smoothstep(.17,.31,-sash);
 let surroundLight=(a*well+vec3f(.016,.014,.011))*light;
 pane+=mix(surroundLight,outside,clearView)*mirrors;
 // Divide the recessed sheet rather than the masonry in front of it.
 // Wide stone bays have a top light over handed, unequal casements.
 // Fixed ribbons use the original vent rhythm on their framing grid.
 var transom=select(select(.015,.222,street||glass),.141,loft);
 var stile=select(abs(back.x),.5,glass||kind==0u||limestone);
 if(!street){
  if(trimWide){
   transom=h*select(.482,.594,kind==6u);
   let hinge=select(-.236,.236,even)*w;
   stile=max(abs(back.x-hinge),back.y-transom);
  }else if(glass){
   let vent=select(even,fract((ij.x+.5)/count)<.29,kind>=10u);
   transom=select(select(1.,.224,vent),-.192,kind==9u);
  }else if(limestone){transom=.116;}
  // Leave the real stone piers and AC sleeves in place. A refitted
  // floor has a taller sealed sheet and an opening strip at its head.
  if(refit){
   transom=select(.697*h,1.,glass);
   stile=select(max(abs(back.x+.41*w),back.y-transom),.5,office);
  }
 }
 let bars=1.-smoothstep(.01,.017+px*.667,min(stile,abs(back.y-transom)));
 let barred=bars*(1.-px*3.4)*.873;
 pane=mix(pane,a*light*select(select(.395,.226,glass),.821,refit),barred);
 pane=mix(surroundLight,pane,throat);
 if(night>.001){
  // The same circuits remain lit through dusk. Other buildings
  // keep their own colour temperature and pattern of occupancy.
  let tone=fract(6.713*hash+suite);
  let occupancy=.38*suite+.46*hash+.16*floorKey;
  let work=select(.741,.669,glass)-.067*foundation-select(0.,.114,street);
  let lit=select(smoothstep(work-.062,work+.047,occupancy),staffed,office);
  let cold=select(.24*lot+.19*floorKey,.25+.48*lot+.23*suite,glass||floorKey>.841);
  let lamps=mix(vec3f(1.04,.507,.199),vec3f(.624,.856,1.),cold);
  let parlour=back/vec2f(w,h);
  // Look past the dark jamb and the near plane of the ceiling.
  let margin=1.-max(abs(parlour.x),abs(parlour.y));
  let frame=smoothstep(-.02,.214+px,margin);
  // The same recessed bars mask interior light at night.
  let grid=1.-.929*barred;
  var glow=vec3f(0.);
  if(!office){
   let ray=parlour+vec2f(tangent,view.y)*(.62/max(.31,cosine));
   let shield=mix(.19,1.,smoothstep(-.21,.09,.64-hash+ray.x*.47));
   // The same shade that catches the sun filters the working lights.
   let blind=(1.-screen*(.51+.26*daylight))*(1.-.65*rail);
   let soffit=smoothstep(.042,.621,ray.y);
   let fixture=(1.-smoothstep(.03,.117+px,abs(ray.y-.613)))*(1.-smoothstep(.43,.719,abs(ray.x)));
   let backWall=1.-.869*(1.-smoothstep(-.51,-.347,ray.y))*smoothstep(.17,.62,desk);
   let lamp=(.14+.21*soffit+.52*fixture)*(.39+1.14*tone)*shield*blind*backWall*(1.-.49*rearPost*(1.-screen));
   glow=lamps*(.017+lamp*grid)*lit*frame;
  }
  let bounce=lamps*(.071+.087*tone)*lit*exp(-max(.0,-edge)*13.);
  let hot=smoothstep(.743,.978,hash);
  let city=vec3f(.031,.064,.104)*(.19+foundation*.52+.41*desk+.591*hot);
  let wash=(.533+.31*dot(n.xz,vec2f(.841,-.54))+.151*desk)*(.78+.22*drip);
  let glassLight=city*wash*(.61+.39*window.y)*(.49+.51*frame)*(.71+.29*grid);
  pane+=night*(glow*throat+glassLight*(.43+.57*throat));
  let sign=(1.-smoothstep(.04,.34,abs(sash+.131)))*smoothstep(.39,.509,mullion);
  let upward=select(vec3f(.138,.067,.021),vec3f(.017,.058,.093),foundation>.69);
  let grazing=vec3f(.181,.197,.25)*wash;
  let baseGlow=upward*(.62+sign)*exp(-max(0.,q.y-3.01)*.105);
  let cove=1.-smoothstep(.03,.326,abs(q.y-bay.w+.619));
  let trimLight=upward*(.146+.451*desk)*cove;
  lightAfterDark=(a*(grazing+baseGlow)+bounce*.66+trimLight)*night;
 }
 return Storey(mix((a*light+lightAfterDark)*top*weather,pane,inside)*plinth,reflected,mirrors*(gleam*clearView*throat*(1.-barred)*inside*plinth));
}`;
export const shader=studioLight+headlights+lyricPress+wayInk+`
fn tileCoord(p:vec3f,axis:u32)->vec2f{
 return select(select(p.xy,p.xz,axis==1u),p.zy,axis==0u);
}
// Linear reflectance shared by the street, the first look and the
// half-metre reflection survey. Ochre and red fired clay, limestone,
// warm granite, then the four curtain-wall spandrel finishes.
fn skylineStone(kind:u32)->vec3f{
 if(cityFxPaint[196].x==102.){return biscaynePaint(kind);}
 return skylinePigment(kind);
}
fn skylinePigment(kind:u32)->vec3f{
 let stone=array<vec3f,12>(
  vec3f(.309,.114,.059),vec3f(.475,.406,.301),vec3f(.347,.267,.212),
  vec3f(.192,.069,.044),vec3f(.594,.526,.411),vec3f(.311,.238,.181),
  vec3f(.312,.209,.166),vec3f(.427,.203,.089),vec3f(.039,.095,.095),
  vec3f(.111,.078,.061),vec3f(.298,.287,.262),vec3f(.046,.071,.103));
 return stone[min(kind,11u)];
}
fn grainAt(uv:vec2f,freq:f32,px:f32)->f32{
 if(px*freq>=2.){return 0.;}
 // Stock variation has no relationship to the cutting lattice.
 // Interpolate within a rotated frame and band-limit to the footprint.
 let a=mat2x2f(vec2f(.918,.396),vec2f(-.396,.918))*(uv*freq);
 return (cloudN(a)-.5)*(1.-smoothstep(.41,2.,px*freq));
}
// The original bark on the sea-grape planters stays unchanged.
fn planterBark(q:vec3f,px:f32)->vec3f{
 let exposure=cloudN(q.xz*1.44+q.y*vec2f(.213,-.178));
 let streak=cloudN(q.xz*6.17+q.y*vec2f(.515,.182));
 let drift=dot(q.xz,vec2f(.78,-.625));
 let age=mix(vec3f(.157,.129,.103),vec3f(.303,.274,.237),exposure);
 var tint=age*(.874+.306*streak);
 if(px<.123){
  let fine=grainAt(vec2f(drift,.328*q.y+.185*q.z),64.,px);
  let level=q.y*(4.87+.121*q.y)+.86*exposure+.226*streak+.054*fine;
  let pitch=floor(level+.5);
  let scar=level-pitch;
  let old=cityFxHash(vec2f(pitch,17.157));
  let width=clamp(3.18*px,.008,.329);
  let fade=1.-smoothstep(.032,.123,px);
  let line=1.-smoothstep(.033-width,.081+width,abs(scar));
  let edge=1.-smoothstep(.032-width,.076+width,abs(scar-.131));
  let fibre=.382*fine+.136*(streak-.5);
  let gradient=scar*(.257-1.028*scar*scar);
  let notch=line*(.459+.34*old)*(.723+.277*streak);
  tint*=max(.106,1.+(fibre+gradient-notch+.251*edge)*fade);
 }
 return tint*mix(.574,1.,smoothstep(.245,1.285,q.y+.17*streak));
}
// The gallery planters share timber with the palms. All but the
// low hotel roof clear the tallest drilled stem. Keep their old finish.
fn coastPalmMaterial(q:vec3f,px:f32)->vec4f{
 if(q.y>11.375||(q.y>7.8&&q.x>19.&&q.x<34.5&&q.z> -166.)){
  return vec4f(planterBark(q,px),0.);
 }
 // Sun and salt bleach the exposed side. Damp root fibres remain
 // coffee brown in the planting bed. These fields have no planar UV
 // seam and no dependence on which segment survived a hit.
 let ash=cloudN(q.xz*1.19+q.y*vec2f(.353,-.512));
 let root=1.-smoothstep(.192,1.053,q.y+.303*(ash-.5));
 var wood=mix(vec3f(.089,.076,.065),vec3f(.245,.225,.209),ash);
 wood*=vec3f(1.)-root*vec3f(.421,.526,.592);
 if(px>=.119){return vec4f(wood,0.);}
 // Short broken heel marks come from the wide end of each old
 // leaf base. The last split fibres follow the shaft, not the ring.
 let boot=cloudN(q.xz*7.81+q.y*vec2f(1.731,4.172));
 var hair=0.;
 if(px<.031){
  hair=(cloudN(q.xz*34.7+q.y*vec2f(8.72,-11.23))-.5)*(1.-smoothstep(.008,.031,px));
 }
 let line=q.y*(4.37+.152*q.y)+dot(q.xz,vec2f(.573,-.344))+1.527*ash+.367*boot+.116*hair;
 let pitch=floor(line+.5);
 let t=line-pitch;
 let age=2.*abs(fract(.381966*pitch+.537*ash)-.5);
 let heel=smoothstep(.244,.817,.792*boot+.403*age+.448*hair);
 let aa=min(.199,(2.19+.152*q.y)*px);
 let close=1.-smoothstep(.019,.079,px);
 let crease=1.-smoothstep(.009-aa,.073+aa,abs(t));
 let split=1.-smoothstep(.036-aa,.154+aa,abs(t+.079)+.197*(1.-heel));
 let rim=1.-smoothstep(.029-aa,.091+aa,abs(t-.111));
 let flank=1.-smoothstep(.033,.119,px);
 let notch=crease*(.047+.489*heel)+split*(.421+.114*root);
 let fibre=(1.127+.243*root)*hair+.59*(boot-.5)*flank;
 wood*=max(.138,1.+fibre+(.418*rim*(1.-.435*heel)-notch)*close);
 return vec4f(wood,(rim*.137-crease*.105)*close);
}
fn palmBarkCoast(q:vec3f,px:f32)->vec3f{
 return coastPalmMaterial(q,px).rgb;
}
// The hotel cornices use the same stock as the painted timber inside.
// Only the outside mouldings get cast plaster in place of wood grain.
fn promenadeRender(q:vec3f,m:u32)->bool{
 return m==27u||m==51u||m==63u||m==12u||
        (m==41u&&q.x>=35.18&&q.x<37.94&&q.y>2.78);
}
// Mineral pigments in linear light. Leave room for the key to pick out
// a chalky edge, especially where white stucco runs into white trim.
fn promenadePigment(m:u32)->vec3f{
 if(m==27u){return vec3f(.791,.903,1.012);}
 if(m==51u){return vec3f(1.282,.923,.853);}
 if(m==63u){return vec3f(1.093,.947,.929);}
 return vec3f(.839,.826,.812);
}
// The pressed ruby lettering, five recessed lenses and two ribbed
// sconces use their actual fixture coordinates. Never retint traffic
// lights, illuminated shop copy or loose glass elsewhere on the map.
fn hotelGlass(q:vec3f,m:u32)->u32{
 if(m==50u&&abs(q.x-36.006)<.086&&q.y>3.74&&q.y<19.61){return 4u;}
 if(m==52u&&abs(q.x-35.944)<.022&&abs(q.z+3.)<.31&&q.y>3.78&&q.y<10.4){return 1u;}
 if(m==18u){
  if(abs(q.x-36.556)<.087&&abs(q.y-3.031)<.014){return 2u;}
  if(abs(q.x-35.325)<.067&&abs(q.y-1.919)<.296){return 3u;}
 }
 return 0u;
}
fn hotelPowered(p:vec3f,marks:u32)->bool{
 // A saw cut can expose glass on a body still attached at its base.
 // Only the original jacket can glow, even while its circuit is live.
 return (marks&67108864u)==0u&&fixtureFed(marks)&&linePower(p);
}
// A pressure warning can share the high three bits of a finish.
// Reject unrelated rubble, including every piece of the Solana.
fn stripPiece(q:vec3f,marks:u32)->bool{
 return (marks&2047u)==1792u&&q.x>35.18&&q.x<36.11&&q.y>3.71&&abs(q.z+3.)>10.;
}
// The recessed enamel and the lighter line traced along the sill and
// the second reed. The five lobbies sit in separate blocks along z.
fn stripEnamel(z:f32,edge:bool)->vec3f{
 if(z< -72.){return select(vec3f(.018,.038,.115),vec3f(.132,.447,.538),edge);} // Surf
 if(z<0.){return select(vec3f(.012,.075,.061),vec3f(.146,.434,.338),edge);} // Crescent
 if(z<44.5){return select(vec3f(.016,.043,.102),vec3f(.213,.456,.575),edge);} // Lucia
 if(z<84.5){return select(vec3f(.069,.022,.051),vec3f(.674,.233,.202),edge);} // Marlin
 return select(vec3f(.092,.032,.023),vec3f(.673,.331,.184),edge); // Vista
}
fn hotelGlow(lens:u32,n:vec3f,px:f32,night:f32,z:f32)->vec3f{
 if(lens==4u){
  // Full-face opal on a much darker return. Keep the hue in the gas
  // when an entire stroke is smaller than the camera footprint.
  let rim=select(.24,1.,n.x>.5)*(1.-.29*night);
  if(z< -72.){return vec3f(.035,4.98,6.27)*rim;}
  if(z<0.){return vec3f(7.86,.343,.069)*rim;}
  if(z<44.5){return vec3f(.116,1.585,9.16)*rim;}
  if(z<84.5){return vec3f(7.36,.123,1.37)*rim;}
  return vec3f(7.39,2.55,.223)*rim;
 }
 if(lens==1u){
  // Keep the red jacket luminous at grazing incidence. Only the
  // axial arc approaches white. Filter it to its mean beyond a pixel.
  let jacket=smoothstep(-.54,.79,n.x);
  let tube=1.-smoothstep(.0007,.0124,dot(n.yz,n.yz));
  let core=mix(tube,.238,smoothstep(.021,.072,px));
  return (vec3f(4.61,.013,.004)+vec3f(8.31,2.25,.714)*core)*jacket*(1.-.19*night);
 }
 let lamp=select(vec3f(6.25,2.44,.563),vec3f(9.36,4.81,1.29),lens==2u);
 return lamp*(1.-.265*night);
}
// The architectural finish sits on the existing bar, slab and paving.
// Their weight and fracture behaviour come from the underlying stock.
fn hotelTerrazzo(m:u32,finish:u32)->bool{
 return finish==5u&&(m==3u||m==12u||m==21u||m==28u);
}
// Only the original top course of the tagged Sail floors. q stays in
// the building's frame even after a plate is cut free and tumbles.
fn sailFloor(q:vec3f,axis:u32,m:u32)->bool{
 if(axis!=1u||abs(q.y-43.35)>.00072){return false;}
 let x=abs(q.x-44.);
 return (m==28u&&x<=8.501&&abs(q.z+62.65625)<1.045)||
        (m==12u&&x>=8.499&&x<=23.501&&abs(q.z+65.)<10.751);
}
struct SailPaver { color:vec3f, rough:f32, alloy:f32, }
fn sailInlay(at:vec2f,foot:vec2f,bridge:bool,stone:vec3f,grain:f32)->SailPaver{
 // Sixteen full bays from door to door. Both rooms carry the same
 // setting-out lines through their thresholds. Integrate each joint
 // across its own axis so a raking view preserves the long bronze lip.
 let st=at-vec2f(35.5,-63.5125);
 let pitch=vec2f(1.0625,.9);
 let cell=st/pitch;
 let d=(.5-abs(fract(cell)-.5))*pitch;
 let reach=max(foot.x,foot.y);
 let block=(cityFxHash(floor(cell))-.5)*(1.-smoothstep(.058,.472,reach));
 let cut=max(stripe(d.x,.0031,foot.x),stripe(d.y,.0031,foot.y));
 let bevel=max(stripe(d.x,.008,foot.x),stripe(d.y,.008,foot.y));
 let stonework=stone*(1.+.186*block+.073*bevel-.723*cut);
 var result=SailPaver(stonework,.237+.061*grain+.045*block+.431*cut,0.);
 if(!bridge){return result;}
 // A honed safety strip borders the water. The openwork grate
 // occupies 11 cm, 40 slots per bay. At distance it resolves into
 // the area-weighted mix of brass ribs and shadow under the slots.
 let near=st.y+.1;
 let trim=stripe(near,.055,foot.y);
 let line=stripe(st.y,.00625,foot.y)+stripe(st.y-1.764,.00625,foot.y);
 let splash=1.-smoothstep(.067,1.14,st.y+.192*grain);
 let margin=1.-smoothstep(1.719,1.8,st.y);
 result.color*=1.-.128*splash-.244*(1.-margin);
 result.rough-=.086*splash;
 if(trim+line>.0){
  // Reach the mean before the filter touches the next slot over.
  let pitchX=.0265625;
  let gap=(fract(st.x/pitchX+.5)-.5)*pitchX;
  let slots=mix(stripe(gap,.0057,foot.x),.0114/pitchX,smoothstep(.0049,.0075,foot.x));
  let opening=stripe(near,.0375,foot.y)*slots;
  let lip=trim-stripe(near,.049,foot.y);
  let sheet=clamp(trim+line,0.,1.);
  let brass=vec3f(.298,.157,.043)*(.925+.174*grain);
  result.alloy=max(0.,sheet-opening);
  result.color=result.color*(1.-sheet)+brass*(result.alloy+.63*lip)+vec3f(.021,.016,.01)*opening;
  result.rough=mix(result.rough,.207,sheet)+.44*opening;
 }
 return result;
}
// Polished breccia in the Solana entrance. The compass is laid into
// the original wearing course, so it leaves with the floor when cut.
fn solanaInlay(at:vec2f,foot:vec2f,stone:vec3f,grain:f32)->SailPaver{
 let offset=at-vec2f(30.125,2.725);
 let a=abs(offset);
 let r=length(a);
 let pixel=max(.0015,max(foot.x,foot.y));
 let slab=vec3f(.918,.941,.959)*stone*(.996+.084*grain);
 if(r>1.047){
  // 1.2 metre panels. Bed joints stop at the circular bronze divider.
  let d=1.2*abs(fract(offset/1.2)-.5);
  let seam=max(stripe(d.x,.003,foot.x),stripe(d.y,.003,foot.y));
  return SailPaver(slab*(1.-.524*seam),.156+.042*grain+.34*seam,0.);
 }
 let green=vec3f(.061,.143,.128)*(.856+.219*grain);
 let bronze=vec3f(.584,.338,.115)*(.953+.171*grain);
 let band=stripe(r-.974,.059,pixel);
 let rim=max(stripe(abs(r-.974)-.065,.008,pixel),stripe(r-.831,.006,pixel));
 // Fold to a 22.5 degree sector and taper eight opposed points. The
 // four longer points align with the entrance, the desk and the stairs.
 let along=max(a.x,a.y);let across=min(a.x,a.y);
 let edge=min(across+.194*(along-.832),.70710678*(1.194*along-.806*across)-.139292);
 let pin=1.-smoothstep(-pixel,pixel,edge);
 let hub=1.-smoothstep(.178-pixel,.178+pixel,r);
 let border=max(stripe(r-.175,.014,pixel),stripe(edge,.006,pixel)*(1.-hub));
 let trim=max(rim,border);
 let shade=mix(slab,green,max(band,pin*(1.-hub))*.841);
 let core=mix(shade,vec3f(.594,.261,.157)*(.915+.155*grain),hub);
 return SailPaver(mix(core,bronze,trim),.149+.052*grain+.041*trim,trim);
}
// Pale anodised casements above the heavier bronze of the entrance.
fn oceanSash(q:vec3f)->bool{
 return q.y>=3.47&&q.y<17.93&&q.x>35.18&&q.x<36.13;
}
fn oceanAlloy(sash:bool)->vec3f{
 return select(vec3f(.576,.584,.711),vec3f(.438,.624,1.338),sash);
}
// Ocean Drive's six Deco fronts in plan.js, ordered along the street.
// Entrance, inverse bay width, rise over width and top of the last bow.
fn oceanProfile(q:vec3f,face:vec3f)->vec3f{
 if(q.x<35.31||q.x>37.73||q.y<3.074||q.y>17.93||abs(face.y)>.5||face.x<-.5){return face;}
 let north=select(vec4f(-115.5,.1532567,.091954,7.125),
                  select(vec4f(-24.,.1328904,.079734,14.325),vec4f(-3.,.1269841,.08127,10.725),q.z> -13.5),q.z> -69.);
 let south=select(select(vec4f(34.,.1311475,.060328,10.725),vec4f(55.,.1246106,.066044,17.925),q.z>44.5),
                  vec4f(114.,.1384083,.073356,10.725),q.z>84.5);
 let hotel=select(north,south,q.z>15.);
 let dz=q.z-hotel.x;
 if(q.y<3.416){
  // All five layers in marquee() share the same centre of curvature.
  let arc=vec3f(q.x-36.7575,0.,sign(dz)*max(0.,abs(dz)-2.4625));
  let r2=dot(arc,arc);
  if(q.x<36.756||r2<.611||r2>1.032||dot(arc,face)<=0.){return face;}
  return arc*inverseSqrt(r2);
 }
 let along=(abs(dz)-1.375)*hotel.y;
 let height=fract((q.y+.075)/3.6)*3.6-.225;
 if(q.x>36.28||q.y<3.524||q.y>hotel.w||along<.001||along>.999||
    (height>.688&&height<2.799)){return face;}
 // Rational fit to the derivative of bows() in streamline.js. The
 // denominator is positive, so the normal needs no divide or trig.
 let t=clamp(along,.025,.975);
 let slope=.16504+t*(2.69853+t*(-11.75129+t*(12.04609-3.26638*t)));
 let run=.013889+t*(.996407-.991785*t);
 let arch=vec3f(run,0.,-sign(dz)*hotel.z*slope);
 return select(face,normalize(arch),dot(arch,face)>0.);
}
// Cloth falls 525 mm over a 1.68 m reach. This measure follows either
// orientation, including the lip, without repeating on the cut sections.
fn linenDye(q:vec3f,m:u32,tone:vec3f,px:f32,joint:f32,nap:f32)->vec4f{
 let drop=clamp((3.25-q.y)*1.90476,0.,1.);
 let washed=smoothstep(.11,1.,.624*drop+.557*joint);
 let ivory=vec3f(.737,.669,.562);
 let dye=select(mix(tone,ivory,.046+.139*washed),ivory,m==39u);
 let fold=sin(q.z*20.7+joint*1.75+drop*1.12)*(1.-smoothstep(.029,.117,px));
 let hem=clamp((.013-abs(q.y-2.515))/(.006+.7*px),0.,1.);
 let shelter=1.-smoothstep(.0,.154,drop);
 return vec4f(dye*(.951+.096*joint+.204*nap-.184*shelter-.133*hem),fold);
}
fn linenFace(part:u32,normal:vec3f,fold:f32)->vec3f{
 // A fold bends the real highlight and sky response. The lower valance
 // hangs upright and takes the same tension as the pitched sheet.
 let pitch=select(.3125,-.3125,part==2u);
 let sheet=select(vec3f(pitch,1.,.106*fold),vec3f(1.,0.,.148*fold),part==3u);
 return normalize(select(-sheet,sheet,dot(normal,sheet)>0.));
}
fn gardenPaint(swatch:u32)->vec3f{
 // Linear reflectances, from the oldest outer paddle to fresh growth,
 // followed by the orange spathes around a yellow flowering spike.
 return array<vec3f,8>(vec3f(.016,.112,.055),vec3f(.093,.226,.036),
  vec3f(.031,.155,.036),vec3f(.172,.319,.045),vec3f(.047,.217,.107),
  vec3f(.853,.077,.012),vec3f(.716,.019,.022),vec3f(.971,.525,.039))[swatch&7u];
}
// Keep the same fabric in the lightweight and fully shaded street.
fn resortWeave(marks:u32)->bool{
 return (marks&0x80017f8u)==0x8000640u;
}
fn parasolDye(m:u32)->vec3f{
 if(m==38u){return vec3f(.763,.092,.048);}
 if(m==46u){return vec3f(.046,.236,.238);}
 if(m==39u){return vec3f(.91,.84,.708);}
 return select(vec3f(.023,.222,.216),vec3f(.023,.49,.493),m==62u);
}
fn saltWash(dye:vec3f,swatch:u32)->vec3f{
 let fade=select(.047,.137,swatch==0u);
 return mix(dye,vec3f(.91,.84,.708),fade)*select(1.,.746,swatch==2u);
}
fn stripedCloth(q:vec3f,m:u32,tone:vec3f,swatch:u32,px:f32,g:f32,small:f32)->vec4f{
 let cloth=linenDye(q,m,tone,px,g+.5,small);
 let dyed=select(cloth.rgb,vec3f(.617,.099,.055)*(.86+.16*g+.18*small+.106*cloth.w),m==38u);
 return vec4f(dyed*select(1.,.762,swatch==6u),cloth.w);
}
// Salt and UV soften the contrast on exposed canvas. Its seams and
// folds already come from the cut cloth, including on detached panels.
fn saltCanvas(m:u32,tone:vec3f,joint:f32,nap:f32)->vec3f{
 let ivory=vec3f(.774,.711,.606);
 let canvas=select(mix(tone,ivory,.147+.083*joint),ivory,m==39u);
 return canvas*(1.+.106*joint+.197*nap);
}
fn course(uv:vec2f,w:f32,h:f32,stagger:f32,mortar:f32,px:f32)->vec3f{
 var xy=uv/vec2f(w,h);
 xy.x+=stagger*fract(floor(xy.y)*.5);
 let d=(.5-abs(fract(xy)-.5))*vec2f(w,h);
 let edge=min(d.x,d.y);
 let a=smoothstep(mortar-px*.39,mortar+px*.61,edge);
 let t=1.-smoothstep(min(w,h)*.32,min(w,h)*1.44,px);
 return vec3f(mix(1.-mortar*2.*(w+h)/(w*h),a,t),cityFxHash(floor(xy))*t+.5*(1.-t),edge);
}
// Analytic slope of the same four grain knots as grainAt. A void
// has a sunward rim and a shaded back even on a flat scan texel.
fn clayFines(uv:vec2f,px:f32,freq:f32)->vec3f{
 let rot=mat2x2f(vec2f(.918,.396),vec2f(-.396,.918));
 let q=rot*(uv*freq);
 let i=floor(q);let f=fract(q);let a=f*f*(3.-2.*f);
 let p=cityFxHash(i);let u=cityFxHash(i+vec2f(1.,0.));
 let v=cityFxHash(i+vec2f(0.,1.));let b=cityFxHash(i+vec2f(1.));
 let level=mix(mix(p,u,a.x),mix(v,b,a.x),a.y)-.5;
 let slope=6.*f*(1.-f)*vec2f(mix(u-p,b-v,a.y),mix(v-p,b-u,a.x));
 let resolved=1.-smoothstep(.41,1.78,px*freq);
 // The slope is the derivative of the filtered height. A second
 // fade erased the sunward lip while its dark centre was still visible.
 return vec3f(level,transpose(rot)*slope)*resolved;
}
// Intersect a worn external arris in the two outward face axes.
// The two neighbours see the same quarter-circle from opposite ends.
// Columns are the local normal, the change in material coordinates,
// and the exposed and crushed fractions of the brick.
fn clayArris(uv:vec2f,station:f32,bay:vec4f,marks:u32,look:vec3f,
             grit:f32,small:f32,g:f32,close:f32,foot:f32)->mat3x2f{
 let ends=select(vec2f(uv.x-bay.x,bay.y-uv.x),vec2f(1.),
                 (vec2u(marks>>28u)&vec2u(1u,2u))!=vec2u(0u));
 let reach=max(0.,min(ends.x,ends.y));
 let plain=mat3x2f(vec2f(1.,0.),vec2f(0.),vec2f(0.));
 if(reach>=.030){return plain;}
 let left=ends.x<ends.y;let out=select(1.,-1.,left);
 let along=round(select(bay.y,bay.x,left)*80.)+round(station);
 let course=uv.y/.075;
 let cut=cityFxHash(vec2f(along,floor(course)));
 let bed=(.5-abs(fract(course)-.5))*.075;
 let clay=smoothstep(.0026,.0094,bed+.0018*grit);
 // A little pointing fills the inside angle. The projecting wall
 // already has a real side face. Turning the backing face through
 // another 90 degrees duplicated that side and pinned the scan at
 // grazing incidence. Meet it with a narrow 45 degree fillet instead.
 if(((marks>>30u)&select(2u,1u,left))!=0u){
  let seat=max(.0016,.0054+.0032*grit+.0018*small+.0022*g+
             clay*(.0056*(cut-.48)+.0011*grit));
  let across=-out*look.y;
  let feather=.00157+min(.003,.54*foot)+.00135*(1.-clay);
  let span=max(0.,seat-reach);
  let ramp=min(1.,span/feather);
  let turn=ramp*close*smoothstep(.018,.26,across);
  // Integrate the ramp for continuous position and slope at the
  // shoulder. Along the diagonal a metre of depth covers sqrt(2)
  // metres of material. Limit the slope, never the hit distance.
  let slope=turn/max(.5,look.x+across);
  let travel=(span-.5*feather*ramp)*slope;
  let shift=vec2f(out*(.414214*look.x-across),look.z)*travel;
  let lip=normalize(vec2f(1.,-out*turn));
  let pocket=close*(1.-smoothstep(-.001,.009,reach-seat))*(1.-.74*turn);
  // A negative slope distinguishes this from a crushed outside edge.
  return mat3x2f(lip,shift,vec2f(-slope,-pocket));
 }
 // The original fired edge is round. A deep strike exposes a
 // broader fracture plane, interrupted by the softer mortar beds.
 // Keep old impact scars local. A whole course should not
 // turn into an identical chamfer when only its lip is spalled.
 let loss=smoothstep(.716,1.021,cut+.91*grit+.67*small+.53*g);
 let radius=min(min(.027,.44*(bay.y-bay.x)),.0059+.0037*grit+.0027*small+
                clay*(.0009+.0047*cut+.0148*loss+.0027*g));
 if(reach>=radius){return plain;}
 let span=radius-reach;
 let skin=close*(.89+.11*clay);
 let exposed=skin*smoothstep(0.,1.,span/radius);
 // Only the portion seen on both planes can be projected into the
 // adjoining face. A silhouette has no second surface to reveal.
 let v=vec2f(max(.0001,look.x),max(0.,out*look.y));
 let c=vec2f(radius,span);let toward=dot(c,v);
 let root=sqrt(max(0.,toward*toward-dot(v,v)*span*span));
 let roundHit=span*span/max(.000001,toward+root);
 let fracture=loss*clay*smoothstep(0.,.22,span/radius);
 let travel=mix(roundHit,span/max(.094,v.x+v.y),fracture);
 let both=smoothstep(0.,.094,min(v.x,v.y));
 let rim=normalize(vec2f(1.,out*span/radius));
 let hit=mix((c-roundHit*v)/radius,vec2f(.7071068),fracture)*vec2f(1.,out);
 let roll=normalize(mix(vec2f(1.,0.),mix(rim,hit,both),skin));
 // Unroll the fired surface into metres along its arc. A flat
 // fracture instead spans sqrt(2) times its projected width.
 let bend=1.-clamp(hit.x,0.,1.);
 let extra=(span-v.y*travel)*mix(bend*(.30+.265*bend),.414214,fracture);
 let shift=vec2f(out*extra-look.y*travel,-clamp(look.z*travel,-.006,.006))*both*skin;
 return mat3x2f(roll,shift,vec2f(exposed,loss*exposed));
}
// The surveyed stretchers are not all the same length. Five six-bit
// offsets per row give the measured centres of the head joints in mm,
// biased by 24. The top two bits give the bed drift in steps of 1.5 mm.
// Map one complete scan face between the two real fracture stations.
// The last two components scale BOTH explicit gradients and the depth walk.
fn clayFace(site:vec2u,seed:f32,cell:vec2f,pointed:f32)->vec4f{
 // In addition to the recorded joints, store two 2-bit exclusions
 // per stretcher. They remove photographed head spalls from the
 // colour, depth and normals together. Physical wounds are separate.
 let cuts=array<vec2u,14>(
  vec2u(0x103627d5u,0x24000u),vec2u(0x1742b89au,0u),
  vec2u(0x133dd957u,0u),vec2u(0x1742865eu,0u),
  vec2u(0x104de85au,0x00300u),vec2u(0x114a689du,0x30c00u),
  vec2u(0x531f095au,0u),vec2u(0x974ea819u,0x0c000u),
  vec2u(0x902ab79bu,0u),vec2u(0xd63a97ddu,0x20002u),
  vec2u(0xca21c58eu,0x02000u),vec2u(0x985ac79au,0x04c00u),
  vec2u(0x543196d2u,0x31000u),vec2u(0x5c5ab95cu,0x0c000u));
 // Keep the shift exactly thirteen. Five to the right advances
 // 65 slots and six advances 78. Neither can hit the same group
 // of five in a 70-face scan. A fractional shift used to wrap an
 // occasional fifth brick onto the original photo, even across piers.
 let slot=13u*site.x+site.y;
 let band=slot/5u;
 let row=band%14u;
 // All five members of this short vertical run get the same rotation.
 // Mix the full band number so consecutive passes through the scan
 // start on different joints, including on the negative side of town.
 let key=site.x*0x9e3779b9u+band*0x39722fc7u;
 let turn=((key^(key>>16u))*0x85ebca6bu)>>27u;
 let col=(slot+turn)%5u;
 let hand=select(1.,-1.,seed>=.5);
 let measured=cuts[row];let heads=measured.x;
 let mask=measured.y>>(4u*col);
 let ends=vec2f(vec2u(mask,mask>>2u)&vec2u(3u));
 let crop=pointed*(vec2f(.0615)+.029*ends+.023*fract(seed*vec2f(46.21,17.93)));
 let left=f32((heads>>(6u*col))&63u)-24.;
 let right=f32((heads>>select(6u*col+6u,0u,col==4u))&63u)-24.;
 let span=225.+right-left;
 let x=f32(col)+.5*f32(row&1u);
 let y=f32(row)+.02*f32(heads>>30u);
 let width=1.-crop.x-crop.y;
 let height=1.-pointed*(.31+.049*fract(13.79*seed));
 let u=crop.x+width*(.5+hand*(cell.x-.5));
 let v=.5+(cell.y-.5)*height+pointed*(.04+.018*(fract(7.36*seed)-.5));
 return vec4f(.2*x+(left+u*span)/1125.,-(y+v)/14.,hand*span*width/253.125,-height/1.05);
}
// Ledger of the eight original shop fronts in solid/rowhouse.js.
// The plane is in 12.5 mm cells. The other dimensions are the origin
// along the wall, bay width, floor pitch and number of storeys.
// A later fracture must not turn its own upper edge into a sill.
fn sillFall(q:vec3f,axis:u32)->vec2f{
 let station=i32(round(q[axis]*80.));
 var house=vec4f(0.);
 if(axis==0u){
  switch station{
   case -3208:{house=vec4f(-23.351,4.87,3.757,3.);}
   case -3203:{house=vec4f(8.379,4.78,3.298,3.);}
   default:{return vec2f(2.);}
  }
 }else{
  switch station{
   case -2960:{house=vec4f(-26.68,4.2,3.39,4.);}
   case -2925:{house=vec4f(-12.272,4.131,3.23,5.);}
   case -2936:{house=vec4f(21.32,4.049,3.986,3.);}
   case 2930:{house=vec4f(21.05,4.11,3.511,2.);}
   case 2946:{house=vec4f(-26.194,4.203,3.391,4.);}
   case 2959:{house=vec4f(-7.56,4.12,3.213,2.);}
   default:{return vec2f(2.);}
  }
 }
 let bay=(select(q.x,q.z,axis==0u)-house.x)/house.y;
 let floor0=(q.y-.15)/house.z;
 let walkup=station== -2960;
 let count=select(4.,3.,axis==0u||walkup||station==2959);
 if(bay<0.||bay>=count||floor0<1.||floor0>=house.w||
    (walkup&&floor0>=2.&&bay<1.)){return vec2f(2.);}
 let h=fract(floor0)*house.z;
 let x=abs(fract(bay)-.5)*house.y;
 // Projecting paired stools, except for the press's single broad light.
 let d=select(select(abs(x-house.y*.2095)-(.142*house.y+.083),
  x-.86*(house.y*.5-.2125)-.083,station== -3208),abs(x-.9375)-.65,walkup);
 if(h<.75&&d<.11){return vec2f(select(.612,.475,walkup)-h,abs(d));}
 return vec2f(house.z-.25-h,2.);
}
// Measure down in the intact building's frame. Water creeps around
// the two ends of a stone nosing and leaves a longer mark below them.
fn masonryRun(q:vec3f,axis:u32,streak:f32,broad:f32,grit:f32,px:f32)->f32{
 let wet=smoothstep(.017,.367,streak+.17*grit);
 let run=wet*(.082+.147*broad);
 if(cityFxPaint[196].x!=2.||px>=.105){return run;}
 var fall=2.;var edge=1.;
 if(axis==0u&&abs(q.x-52.)<.31){
  // The clock hall and three workshops. The central roof monitor
  // stands above the two lower flanks of each workshop.
  if(abs(q.z-15.45)<7.91){
   fall=select(6.475,.975,q.y<1.07)-q.y;
   if(q.y>6.65){fall=12.425-q.y;}
  }else if(abs(q.z-48.56)<12.1){
   let bay=clamp(round((q.z-48.56)/8.26),-1.,1.);
   let x=q.z-48.56-8.26*bay;
   let eave=select(select(6.0125,4.975,bay<0.),5.3625,bay>0.);
   fall=select(eave,eave+1.13,abs(x)<1.4)-q.y;
   if(q.y<3.6){fall=select(3.4875,1.025,q.y<1.14&&x>1.3)-q.y;}
  }
 }else if((axis==2u&&abs(abs(q.z)-36.8)<.28)||(axis==0u&&abs(q.x+40.07)<.05)){
  let sill=sillFall(q,axis);fall=sill.x;edge=sill.y;
 }else{return run;}
 let end=1.-smoothstep(.006,.105+px,edge);
 let drip=max(wet,end)*(.55+.45*broad);
 let reach=.148+.674*drip+.093*grit;
 let water=(1.-smoothstep(.012,reach,fall))*smoothstep(-.023,.002,fall);
 return run+water*(.082+.384*drip)*(1.-smoothstep(.047,.105,px));
}
// A saw joint is thirteen millimetres across even when a low view
// stretches a pixel half a metre along a slab. Integrate each axis
// independently, including the wider band of staining beside the cut.
fn walkJoints(uv:vec2f,du:vec2f,dv:vec2f)->vec3f{
 let grid=uv/1.525;
 let edge=(.5-abs(fract(grid)-.5))*1.525;
 let foot=max(vec2f(.001),.53*(abs(du)+abs(dv)));
 let span=vec4f(foot,max(foot,vec2f(.036)));
 let d=edge.xyxy;
 let width=vec4f(.0065,.0065,.035,.035);
 let seen=clamp((min(width,d+span)-max(-width,d-span))/(span*2.),vec4f(0.),vec4f(1.));
 // A pixel spanning another joint sees the mean occupied area.
 let far=smoothstep(vec2f(.328),vec2f(.754),foot);
 let clear=1.-mix(seen,width*(2./1.525),far.xyxy);
 let tile=mix(cityFxHash(floor(grid)),.5,max(far.x,far.y));
 return vec3f(clear.x*clear.y,tile,1.-clear.z*clear.w);
}
// Measure from the original kerbs, never from a shard's new bounds.
// These are the snapped extents of the walk pours in curbs, streetLife
// and southgate. A crossing separates the surveys on adjacent blocks.
fn walkBlock(p:vec2f)->vec4f{
 var x=select(vec2f(-64.,-37.4),vec2f(-28.9,8.65),p.x> -33.15);
 if(p.x>13.8){x=select(vec2f(18.95,39.6375),vec2f(48.55,64.),p.x>44.095);}
 var z=select(vec2f(-64.,-34.275),vec2f(-25.6875,-5.3125),p.y> -29.985);
 if(p.y>0.){z=select(vec2f(5.3125,25.725),vec2f(34.525,64.),p.y>30.13);}
 if(p.y>67.5){z=vec2f(71.,98.);}
 if(abs(p.x)>64.){
  x=select(vec2f(64.,68.5),vec2f(75.5,78.),abs(p.x)>72.);
  if(p.x<0.){x=-x.yx;}
  // On the opposite pavement the kerb continues straight through
  // each T intersection. A cross-street centre is not a new pour.
  if(abs(p.x)>72.){z=vec2f(-48.,82.);}
 }
 return vec4f(x.x,z.x,x.y,z.y);
}
// One expansion cut between pairs of flags. The lighter contraction
// score between them can move, but the ends of a pour must meet both
// ramp fans. Kerb caps and their risers use the same transverse joints.
fn walkPour(q:vec3f,foot:vec2f,granite:bool,brief:bool,fines:f32)->vec4f{
 let p=q.xz;
 let block=walkBlock(p);
 let ends=min(p-block.xy,block.zw-p);
 let outer=abs(q.x)>64.;
 let south=q.z>=71.&&!outer;
 let landing=select(select(vec2f(3.1875),vec2f(.2),south),vec2f(.1875,3.125),outer);
 let radius=select(1.4125,1.,outer);
 let reach=block.zw-block.xy-2.*landing;
 let count=max(vec2f(1.),round(reach*.333333));
 let run=reach/count;
 let rate=1./run;
 let u=(p-block.xy-landing)*rate;
 let bay=floor(u);let f=fract(u);
 let middle=.429+.142*fract(bay*vec2f(.618,.382)+block.yx*.371);
 let deep=min(f,1.-f);
 let score=abs(f-middle);
 var d=min(deep,score)*run;
 let apron=ends<landing;
 let returnCut=min(abs(ends-radius),landing-ends);
 d=select(d,min(abs(ends-select(.1875,.2,south)),returnCut),apron);
 var lot=block.xy+clamp(bay,vec2f(-1.),count);
 var core=select(vec2f(.0043),vec2f(.0088),(deep<score)|apron);
 // Dress the kerb in lengths. The rounded quadrant has a radial
 // joint halfway round it, then meets the straight block tangentially.
 if(granite){
  let near=max(ends.x,ends.y);
  var along=select(d.x,d.y,ends.x<ends.y);
  if(near<radius&&!south){along=min(radius-near,.707107*abs(ends.x-ends.y));}
  d=select(vec2f(along,10.),vec2f(10.,along),ends.x<ends.y);
  core=vec2f(.0068);
  // Use the same block of stone on both sides of its rolled lip.
  let lip=select(vec2f(-1.),count,p-block.xy>block.zw-p);
  lot=select(lot,block.xy+lip,ends<vec2f(.25));
 }
 let halfWidth=max(vec2f(.0027),core+fines*.0035);
 let width=min(ends.x,ends.y);
 if(brief){
  // Hold the score's area at a grazing angle. The coarser first
  // look needs only the shared pair tone and one shoulder.
  let inv=1./foot;
  let clear=1.-clamp((halfWidth+foot-d)*.5*inv,vec2f(0.),min(vec2f(1.),halfWidth*inv));
  let seam=1.-clamp(16.*min(d.x,d.y),0.,1.);
  let fade=clamp(1.-max(foot.x,foot.y)*2.,0.,1.);
  let pairTone=fract(dot(lot,vec2f(.413,.637)));
  return vec4f(clear.x*clear.y,.5+(pairTone-.5)*fade*(1.-seam),seam*fade,width);
 }
 let breadth=vec4f(halfWidth,halfWidth*3.1+vec2f(.022+fines*.014));
 let span=vec4f(foot,max(foot,vec2f(.029)));
 let inv=1./span;
 let inside=clamp((breadth+span-d.xyxy)*.5*inv,vec4f(0.),min(vec4f(1.),breadth*inv));
 let far=clamp(foot*2.61-.755,vec2f(0.),vec2f(1.));
 let mean=breadth*(4.*rate).xyxy;
 let clear=1.-mix(inside,mean,far.xyxy);
 // Half or whole flags repaired together share the same aggregate.
 // Force a common colour at a subpixel joint to keep it from crawling.
 let batch=fract((.3171*lot.x+.13149*lot.y)*(lot.y+19.425));
 var slab=select(step(middle,f),step(ends,vec2f(radius)),apron);
 if(granite){slab=select(slab,vec2f(1.),ends<vec2f(.25));}
 let local=fract(dot(lot+slab,vec2f(.713,.417))+batch*.37);
 let age=.73*batch+.27*local;
 let amount=clamp(min(d.x*inv.x,d.y*inv.y),0.,1.)*(1.-max(far.x,far.y));
 return vec4f(clear.x*clear.y,.5+(age-.5)*amount,1.-clear.z*clear.w,width);
}
${topsides}
${bayElevations}
fn skylineGlazing(at:vec3f,n:vec3f,reflected:vec3f)->vec3f{
 let adjacent=skylineRay(at,n,reflected);
 var outside=adjacent.rgb;
 if(adjacent.w<=0.){outside=panorama(reflected,2.);}
 outside*=mix(vec3f(1.),vec3f(.021,.034,.074),nightfall());
 if(lightningFlash()>0.){outside+=stormMirror(reflected)*select(1.,.149,adjacent.w>0.);}
 return outside;
}
${highrise('highriseFrom',`gleam=.23+.77*smoothstep(2.,30.,q.y);`)}
${highrise('highriseSeen',`if(inside*clearView*throat>.001){
  // Trace from the point where the reflection emerges past the sill.
  let travel=2.*setIn*size;
  let at=q+select(vec3f(travel,0.),vec3f(0.,travel.yx),axis==0u);
  *rayOrigin=vec4f(at,1.);gleam=1.;
 }else{gleam=.23+.77*smoothstep(2.,30.,q.y);}`)}

// A new drop lands at a different point every cycle. Radius grows
// quickly at impact, then the crest broadens, slows and disappears.
// Keep the slopes in road space so that a camera move cannot pull
// a ring along with the reflection. Fade before the crests alias.
fn rainWave(site:vec2f,cycle:f32,footprint:f32)->vec2f{
 let cell=floor(site);
 let strike=rainStrike(cell,cycle);
 let q=fract(site)-.304-strike.xy;
 let d=length(q);
 let age=strike.z;
 let z=d-.234*sqrt(age);
 let r=z*(24.-9.*age);
 let tail=max(0.,1.-r*r);
 let envelope=tail*tail*(1.-age)*(1.-smoothstep(.012,.091,footprint));
 let slope=(r*3.31-1.34*r*r*r)*envelope*smoothstep(.001,.037,age);
 return q*(slope/max(d,.006));
}
// How much of the light of a point is what the water on it shows.
var<private> streetWater:f32;
fn wetRoadFilter(p:vec3f,dir:vec3f,blur:f32,coast:bool)->vec4f{
 // Keep the actual mirror's projection, including when it holds an
 // earlier eye. Its border is not a row of buildings extending forever.
 let r=project(p+dir*30.,stillPool_camera);
 let rim=max(abs(r.x-.5),abs(r.y-.5));
 let weight=clamp((.5-rim)*55.,0.,1.);
 if(weight<=0.){return vec4f(0.);}
 // Standing water keeps the skyline sharp. Only the gravelly
 // fringe needs the longer, vertically scattered footprint.
 var col:vec4f;
 if(coast&&blur<=.075){
  col=textureSampleLevel(stillPool,linearSampler,r.xy,0.);
 }else if(coast){
  let px=vec2f(.607,2.08)*(blur-.075)/stillPool_camera.resolution;
  col=(textureSampleLevel(stillPool,linearSampler,r.xy+px,0.)+textureSampleLevel(stillPool,linearSampler,r.xy-px,0.))*.5;
 }else{
  let px=vec2f(.345+.538*blur,.647+2.21*blur)/stillPool_camera.resolution;
  col=textureSampleLevel(stillPool,linearSampler,r.xy,0.)*.5+
   (textureSampleLevel(stillPool,linearSampler,r.xy+px,0.)+textureSampleLevel(stillPool,linearSampler,r.xy-px,0.))*.25;
 }
 if(col.a>=1.){return vec4f(col.rgb,weight);}
 // Coverage has already weighted the opaque faces over a clear target.
 return vec4f(col.rgb+skyWash(dir)*(1.-col.a),weight);
}
fn wetRoadSample(p:vec3f,dir:vec3f,blur:f32)->vec4f{
 return wetRoadFilter(p,dir,blur,false);
}
// Water released into the street has no asphalt under it. Where the
// reflection leaves the lens, its free surface still sees the sky.
fn roadReflection(p:vec3f,dir:vec3f,blur:f32)->vec3f{
 let sample=wetRoadSample(p,dir,blur);
 if(sample.w>=1.){return sample.rgb;}
 return mix(skyWash(dir),sample.rgb,sample.w);
}
// The basin lies between four quay walls. Two vectorized vec4f octaves
// (8 deep-water gravity + capillary trains with precomputed dispersion speeds)
// replace the scalar loop, cutting ALU cost while sharpening micro-normals.
fn tidalBasin(p:vec3f,eye:vec3f,du:vec2f,dv:vec2f)->vec3f{
 let t=camera.time;let night=nightfall();let storm=downpour();
 let gust=seaGrain(p.xz*.047-t*vec2f(.031,.017));
 let ruffle=seaGrain(p.xz*vec2f(.23,.31)+vec2f(t*.12,-t*.083));
 let chop=(.36+.72*gust)*(1.+1.18*storm);
 let warp=ruffle*3.1+gust*5.3;
 // Octave 1: 4 harbour swells (k = 0.94, 1.76, 3.29, 6.15; omega = sqrt(9.81*k)).
 let dx1=vec4f(.819,.932,-.362,.766);
 let dz1=vec4f(.574,-.362,.932,.643);
 let k1=vec4f(.94,1.76,3.29,6.15);
 let kx1=dx1*k1;let kz1=dz1*k1;
 let keep1=1.-smoothstep(vec4f(.35),vec4f(1.9),abs(du.x*kx1+du.y*kz1)+abs(dv.x*kx1+dv.y*kz1));
 let ph1=kx1*p.x+kz1*p.z-vec4f(3.037,4.155,5.681,7.767)*t+warp*vec4f(1.,1.21,1.42,1.63)+vec4f(0.,2.57,5.14,7.71);
 let a1=vec4f(.044,.041,.038,.035)*chop;
 let s1=sin(ph1);let c1=cos(ph1);
 let w1=a1*keep1*c1*(1.+.28*s1);
 // Octave 2: 4 fine capillary wavelets (k = 11.5, 21.5, 40.2, 75.2) for crisp GGX glitter.
 let dx2=vec4f(-.643,.259,.966,-.866);
 let dz2=vec4f(.766,.966,-.259,-.500);
 let k2=vec4f(11.5,21.5,40.2,75.2);
 let kx2=dx2*k2;let kz2=dz2*k2;
 let keep2=1.-smoothstep(vec4f(.35),vec4f(1.9),abs(du.x*kx2+du.y*kz2)+abs(dv.x*kx2+dv.y*kz2));
 let ph2=kx2*p.x+kz2*p.z-vec4f(10.62,14.52,19.86,27.16)*t+warp*vec4f(1.84,2.05,2.26,2.47)+vec4f(1.4,4.1,6.8,9.3);
 let a2=vec4f(.032,.029,.026,.022)*chop;
 let c2=cos(ph2);
 let w2=a2*keep2*c2;
 var slope=vec2f(dot(w1,dx1)+dot(w2,dx2),dot(w1,dz1)+dot(w2,dz2));
 let crest=dot(keep1*s1,vec4f(.046,.023,.011,.0055));
 let lost=.0007+.0065*storm+.5*(dot(a1*a1,1.-keep1*keep1)+dot(a2*a2,1.-keep2*keep2));
 let wake=harbourWake(p.xz,t);
 slope+=wake.xy;
 let n=normalize(vec3f(-slope.x,1.,-slope.y));
 let spread=sqrt(lost);
 var ray=reflect(-eye,n);ray.y=max(abs(ray.y),.004);
 let flat=vec3f(-eye.x,abs(eye.y),-eye.z);
 let air=panorama(normalize(ray+vec3f(0.,spread*.7,0.)),1.+9.*spread)*mix(vec3f(.712,.814,.941),vec3f(.022,.039,.073),night);
 // One lens serves the road and basin. Retain a horizon when the
 // lens has not rendered yet, or while drawing a secondary view.
 var scene=vec4f(mix(vec3f(.168,.201,.223),vec3f(.011,.016,.024),night),.82*(1.-smoothstep(.03,.17,ray.y)));
 if(abs(watcher[6].w-p.y)<.25&&all(camera.at==mainCamera.at)){
  let here=project(beyondMirror(p,vec3f(1.,-1.,1.)),stillPool_camera).xy;
  let bend=project(stillPool_camera.at+ray*88.,stillPool_camera).xy-project(stillPool_camera.at+flat*88.,stillPool_camera).xy;
  let tc=here+clamp(bend*vec2f(.42,.56),vec2f(-.07),vec2f(.1));
  // Rough water draws a light out toward the eye, not across.
  let long=vec2f(0.,.006+.24*spread)*(.72+.56*ruffle);
  scene=vec4f(0.);
  for(var j=0;j<4;j++){
   let q=tc+long*(f32(j)-1.5)*.667;
   let past=max(max(-q.x,q.x-1.),max(-q.y,q.y-1.));
   let c=textureSampleLevel(stillPool,linearSampler,clamp(q,vec2f(.002),vec2f(.998)),0.);
   let w=clamp(c.a,0.,1.)*(1.-smoothstep(.0,.09,past));
   scene+=vec4f(c.rgb*w,w)*.25;
  }
  scene=vec4f(scene.rgb/max(scene.a,.001),scene.a);
 }else if(cityFxPaint[196].x==2.&&stillPool_camera.space==1u&&all(camera.at==mainCamera.at)){
  // The street mirror sits above the basin's reflected eye. Aim
  // through the point where this wave's ray meets the actual quay,
  // so its reflected offices and pier meet the correct waterline.
  let bank=select(vec2f(64.,-294.),vec2f(181.5,35.7),ray.xz>vec2f(0.));
  let runs=abs(bank-p.xz)/max(vec2f(.0001),abs(ray.xz));
  let shore=p+ray*min(runs.x,runs.y);
  let uv=project(shore,stillPool_camera).xy;
  let rim=max(abs(uv.x-.5),abs(uv.y-.5));
  let above=smoothstep(-.184,.527,shore.y);
  let weight=above*(1.-smoothstep(.464,.499,rim));
  let tap=textureSampleLevel(stillPool,linearSampler,clamp(uv,vec2f(.002),vec2f(.998)),0.);
  // The street lens clips the stone below its own plane. Reserve
  // the waterline for that shaded footing. Gaps above it show sky.
  let foot=mix(vec3f(.047,.073,.084),vec3f(.006,.011,.018),night);
  let wall=(1.-above)*(1.-tap.a*weight);
  let total=wall+weight*tap.a;
  scene=vec4f((tap.rgb*weight+foot*wall)/max(total,.001),total);
 }
 let v=clamp(dot(eye,n),.02,1.);
 let fresnel=seaSchlick(v)/(1.+16.5*lost/max(.06,sqrt(spread)));
 // Physically-based Beer-Lambert absorption: luminous turquoise shallows
 // beside the stone quay walls transitioning into deep emerald-cobalt water.
 let wall=max(0.,min(min(p.x-64.,181.5-p.x),min(p.z+294.,35.7-p.z)));
 let day=sunlightPower()*(1.-night);
 let pathM=min(18.,(.38+wall*.65)/max(.38,v));
 let trans=seaTransmission(pathM);
 let bedSand=vec3f(.095,.235,.225)*(.65+.55*ruffle);
 let abyss=vec3f(.004,.034,.052)+vec3f(.003,.024,.034)*gust;
 var bodyCol=mix(abyss,bedSand,trans);
 // Cheap 3-wave analytic underwater caustics on sunlit shallow quay footings.
 if(wall<8.5&&day>.01){
  let bedP=p.xz+slope*1.25;
  let cw=sin(vec3f(bedP.x*2.9+bedP.y*1.4,bedP.y*3.4-bedP.x*1.1,bedP.x*2.1-bedP.y*2.7)+vec3f(.82,-.69,.51)*t+ruffle*3.2);
  let hi=max(cw.x,max(cw.y,cw.z));
  let mid=cw.x+cw.y+cw.z-hi-min(cw.x,min(cw.y,cw.z));
  let caustic=1.-smoothstep(.015,.22,hi-mid);
  bodyCol+=vec3f(.045,.165,.135)*caustic*trans*(1.-smoothstep(2.,8.5,wall))*day;
 }
 // Translucent turquoise wave-crest subsurface scattering when backlit by sun.
 let back=clamp(dot(-eye,cityFxSun.xyz),0.,1.);
 let sss=max(0.,crest*10.+.22)*(.28+.92*back*back);
 let nl=clamp(dot(n,cityFxSun.xyz),0.,1.);
 let deep=mix(bodyCol*(.62+.68*day+.22*nl)+vec3f(.008,.145,.122)*sss*(.24+day),vec3f(.003,.008,.013),night);
 // Crisp GGX sun-glitter filtered by subpixel capillary roughness.
 let alpha=clamp(.036+spread*1.15,.036,.44);
 let glint=seaGGX(n,eye,cityFxSun.xyz,v,nl,alpha)*day*(1.-scene.a);
 var colour=mix(deep,mix(air,scene.rgb,scene.a),fresnel)+glint*vec3f(1.,.90,.72)*2.6;
 // Animated shoreline lapping and wind-driven whitecaps with 2-tone sunlit/sky foam.
 let lap=1.-smoothstep(.0,.48+.36*sin(t*1.05+ruffle*9.),wall);
 let cap=smoothstep(.032,.068,crest)*smoothstep(.32,1.05,gust*.6+storm*.8)*storm;
 var froth=max(lap*.76,cap*.62);
 var foamCrown=gust;
 if(froth>0.||wake.z>0.){
  let lace=seaGrain(p.xz*3.7+slope*9.+vec2f(t*.23,-t*.17))*.62+.38*seaGrain(p.xz*9.3-vec2f(t*.31,t*.12));
  froth*=smoothstep(.44,.76,lace);
  foamCrown=clamp(.45*lace+.35*ruffle+.25*nl,0.,1.);
 }
 let foamDay=vec3f(.31,.46,.56)*(.72+.38*foamCrown)+vec3f(.74,.65,.52)*clamp(nl+.85*foamCrown-.55,0.,1.)*day;
 let foam=mix(foamDay,vec3f(.013,.024,.028),night);
 colour=mix(colour*(1.-.577*wake.w),foam,clamp(max(wake.z,froth),.0,.88));
 return colour;
}
// Original leading edge, width and projection in 12.5 mm cells (solid/lyric.js).
// Never centre a fold on a surviving fragment. A gap between two
// lips belongs to the flat backing, where the curved profile is zero.
fn lyricPleat(u:f32,tied:bool)->vec3f{
 if(tied){
  if(u<171.){
   if(u<151.){return vec3f(143.,7.,9.);}
   return select(vec3f(151.,5.,7.),vec3f(158.,10.,8.),u>=158.);
  }
  if(u<230.){return select(vec3f(171.,7.,5.),vec3f(186.,13.,9.),u>=186.);}
  if(u<245.){return vec3f(230.,12.,7.);}
  return select(vec3f(245.,6.,4.),vec3f(259.,12.,8.),u>=259.);
 }
 if(u<202.){
  if(u<122.){return select(vec3f(88.,8.,4.),vec3f(102.,12.,7.),u>=102.);}
  if(u<144.){return vec3f(122.,9.,6.);}
  return select(vec3f(144.,7.,4.),vec3f(161.,11.,8.),u>=161.);
 }
 if(u<228.){return select(vec3f(202.,9.,6.),vec3f(216.,7.,4.),u>=216.);}
 if(u<246.){return vec3f(228.,13.,7.);}
 return select(vec3f(246.,10.,5.),vec3f(262.,8.,7.),u>=262.);
}
// Replacement globes range from clear glass to pearl. The same circuit
// drives the wick, the red socket strip and the adjacent folded metal.
fn lyricCircuit(lamp:f32,top:bool)->vec4f{
 let lot=fract(.419*floor(lamp/6.)+select(.083,.472,top));
 let age=cityFxHash(vec2f(lamp+2.,select(7.,9.,top)));
 let pearl=smoothstep(.26,.79,fract(.618034*lamp+lot+.207*age));
 let feed=(.63+.74*lot)*(.308+1.178*age)*smoothstep(.028,.147,age);
 let heat=mix(vec3f(1.,.225,.035),vec3f(1.,.817,.502),.27*lot+.57*age+.16*pearl);
 return vec4f(heat*feed,pearl);
}
// Both approaches use the room clock, including an all-red
// clearance interval. Disconnected signal modules lose power.
fn fixtureFed(marks:u32)->bool{
 return (marks&2048u)==0u||cityFxVelocity[((marks>>13u)&8191u)*2u+1u].w<0.;
}
fn signalColour(m:u32,marks:u32,h:f32)->vec3f{
 let circuit=(marks>>8u)&7u;
 let t=(u32(cityFxWeather[0].z)+select(0u,72u,circuit==5u))%144u;
 let red=t>=66u;let green=t<54u;
 var on=false;
 var bulb=vec3f(.981,.027,.009);
 if(m==53u){on=green;bulb=vec3f(.005,.876,.519);}
 else if(m==18u){on=!red&&!green;bulb=vec3f(1.,.341,.006);}
 else if(m==50u){on=t<36u;bulb=vec3f(.854,.966,1.);}
 else if(h<2.81){on=t>=54u||(t>=36u&&(t%4u)<2u);}
 else{on=red;}
 let light=select(1.74,3.7,h<2.81)+nightfall()*1.11;
 return select(vec3f(.0041,.0047,.0054)+bulb*.018,bulb*light,on&&fixtureFed(marks));
}
// A surface film on the actual wearing course. The centreline, stop
// lines and crosswalks share one plan with the kerb returns. Erasing
// asphalt also erases its markings, including at the lip of a crater.
// A field measured in metres, continuous across cuts and road tiles.
// Beyond the footprint of a few texels, fine detail blends into the tar.
fn streetGrain(uv:vec2f,px:f32)->vec4f{
 // Both channels of wear and the leaves are fully filtered by 81 mm.
 if(px>=.081){return vec4f(0.);}
 let at=mat2x2f(vec2f(.816,.578),vec2f(-.578,.816))*uv*.1165;
 let a=textureSampleLevel(streetImprint,repeatSampler,vec2f(.5*fract(at.x)+1./2048.,at.y),0.);
 let weight=1.-smoothstep(.007,.046,px);
 return a*vec4f(weight,weight,1.-smoothstep(.023,.081,px),1.-smoothstep(.023,.081,px));
}
fn leafFall(base:vec3f,wear:vec4f,amount:f32)->vec3f{
 let lit=wear.a/max(.0001,wear.b);
 let leaf=mix(vec3f(.057,.023,.009),vec3f(.751,.326,.069),lit*lit);
 let underside=smoothstep(.033,.173,lit);
 return mix(base,mix(base*.18,leaf,underside),amount*wear.b);
}
// The three avenues between the sidewalk blocks in solid/curbs.js.
fn avenueAxis(x:f32)->vec2f{
 return select(select(vec2f(13.8,5.15),vec2f(44.095,4.455),x>29.295),vec2f(-33.15,4.25),x< -10.125);
}
fn crossStreet(z:f32)->vec2f{
 return select(select(vec2f(0.,5.31),vec2f(30.13,4.4),z>15.52),vec2f(-29.985,4.295),z< -15.5);
}
// The next blocks are made of real strips, one stock cell tall.
// Their roadway extends beyond the three-by-three junction plan.
// Return transverse position and distance from the nearest curb.
fn outerLane(p:vec2f)->vec2f{
 let u=abs(p.x);
 if(p.y< -64.){return vec2f(p.y+73.03125,min(80.+p.y,-64.-p.y));}
 if(u>=72.){
  let pos=u-72.;
  return vec2f(pos,3.5-abs(pos));
 }
 let side=select(crossStreet(p.y),select(vec2f(67.5,3.5),vec2f(101.,3.),p.y>84.5),p.y>49.);
 let dz=p.y-side.x;
 let span=vec2f(dz,side.y-abs(dz));
 let axis=select(avenueAxis(p.x),vec2f(sign(p.x)*72.,3.5),u>=64.);
 let dx=p.x-axis.x;
 let verge=axis.y-abs(dx);
 return select(span,vec2f(dx,verge),verge>span.y);
}
// Follow the real centre lines and kerbs on all three banks. At a
// crossing the edge of one road is inside the other. Keep the larger
// clearance so the wet gutter turns the corner instead of crossing it.
// xy are the transverse station and curb clearance. z measures back
// from the next junction. w gives the long axis (+X/-Z), doubled on
// a causeway, where the white shoulder sits inside the guardrail.
// Signed distance to the nearer centreline. The two orthogonal
// markings meet exactly at each cut in the asphalt and stop before
// the pedestrian crossing, including on the new waterfronts.
fn metroCross(p:vec2f,axis:vec2f)->vec4f{
 let d=p-axis;
 let r=vec2f(5.)-abs(d);
 return select(vec4f(d.y,r.y,-r.x,1.),vec4f(d.x,r.x,-r.y,-1.),r.x>r.y);
}
fn metroNorthSouth(x:f32,north:bool)->f32{
 let left=select(-235.,-197.,x> -216.);
 let mid=select(-122.,-60.,x> -91.);
 let right=select(-28.,11.,x> -8.5);
 let beach=select(44.,select(46.,76.,x>61.),north);
 return select(select(left,mid,x> -159.5),select(right,beach,x>28.),x> -44.);
}
fn metroLink(d:f32,r:f32,axis:f32)->vec4f{
 return vec4f(d,r-abs(d),30.,axis);
}
fn atlanticLane(p:vec2f)->vec4f{
 if(p.y< -249.){
  return metroCross(p,vec2f(metroNorthSouth(p.x,true),select(-356.,-292.,p.y> -324.)));
 }
 if(p.x< -246.&&p.y<=198.){
  let w=select(-368.,select(-331.,-292.,p.x> -311.5),p.x> -349.5);
  let r=select(select(-190.,-132.,p.y> -161.),select(-42.,16.,p.y> -13.),p.y> -87.);
  let v=select(r,select(74.,138.,p.y>106.),p.y>45.);
  if(p.x> -269.){return metroLink(p.y-v,5.,2.);}
  return metroCross(p,vec2f(w,v));
 }
 if(p.y>=214.||(p.x>111.&&p.y>=207.)){
  let r=select(250.,312.,p.y>281.);
  if(p.x>=111.){
   let x=select(145.,select(202.,249.,p.x>225.5),p.x>173.5);
   return metroCross(p,vec2f(x,r));
  }
  if(p.x>75.){return metroLink(p.y-r,5.,2.);}
  return metroCross(p,vec2f(select(metroNorthSouth(p.x,false),-292.,p.x< -263.5),r));
 }
 if(p.y>select(146.,148.,p.x< -164.)){
  let x=select(metroNorthSouth(p.x,false),-292.,p.x< -263.5);
  return metroLink(p.x-x,5.,-2.);
 }
 if(p.y< -166.&&p.x< -164.){return metroLink(p.x-select(-235.,-197.,p.x> -216.),5.,-2.);}
 if(p.y< -222.){return metroLink(p.x-46.,3.975,-2.);}
 if(p.y< -166.){
  if(p.x>=42.&&p.x<=50.&&p.y<= -186.){return metroCross(p,vec2f(46.,-192.))+vec4f(0.,-1.,1.,0.);}
  let key=p.y< -186.;
  let across=select(p.x-46.,p.y+192.,key);
  let gap=abs(fract((p.x+121.)/45.+.5)-.5)>17./45.;
  return vec4f(across,4.-abs(across),30.,select(-2.,select(1.,2.,gap),key));
 }
 let island=p.x>=-54.;
 let port=p.x>=-128.&&p.x< -94.;
 var east=select(-235.,-197.,p.x> -216.);
 var radius=5.;
 if(island){
  east=select(select(-28.,11.,p.x> -8.5),44.,p.x>27.);
  if(east==44.){radius=6.;}
 }else if(port){
  east=-122.;radius=3.;
 }
 let dx=p.x-east;
 let dz=p.y-(16.+58.*clamp(round((p.y-16.)/58.),select(-1.,-2.,island),1.));
 let across=6.-abs(dz);
 let along=radius-abs(dx);
 let bridge=p.x>=-164.&&!island&&!port;
 return select(vec4f(dz,across,-along,select(1.,2.,bridge)),vec4f(dx,along,-across,-1.),along>across||p.x>50.);
}
fn streetVerge(q:vec2f)->f32{
 if(cityFxPaint[196].x==102.){return 1.-smoothstep(.021,1.15,abs(atlanticLane(q).y));}
 if(cityFxPaint[196].x==101.){
  let t=clamp((-40.-q.x)/25.,0.,1.);
  let zOff=abs(q.y-3.125*t*t);
  let r=length(q-vec2f(52.,0.));
  let inLoop=smoothstep(35.,43.,q.x);
  let edge=mix(min(abs(zOff-8.),abs(zOff-9.625)),min(abs(r-16.),abs(r-17.625)),inLoop);
  return 1.-smoothstep(.021,.85,edge);
 }
 if(cityFxPaint[196].x==2.&&max(abs(q.x),abs(q.y))>=64.){
  return 1.-smoothstep(.021,1.15,abs(outerLane(q).y));
 }
 let x=avenueAxis(q.x);
 let z=crossStreet(q.y);
 let e=abs(q-vec2f(x.x,z.x))-vec2f(x.y,z.y);
 return 1.-smoothstep(.021,1.15,abs(min(e.x,e.y)));
}
fn stripe(error:f32,r:f32,pix:f32)->f32{
 let q=max(.0015,pix);
 return clamp((min(r,error+q)-max(-r,error-q))/(2.*q),0.,1.);
}
// Blend unresolved repeating stripes towards their area, including
// at the wrap. In particular the far crossing must not strobe as the
// camera pitches. The filter radii are measured in metres.
fn avenueBand(at:f32,pitch:f32,r:f32,pix:f32)->f32{
 let offset=(fract(at/pitch+.5)-.5)*pitch;
 return mix(stripe(offset,r,pix),2.*r/pitch,smoothstep(.22*pitch,.53*pitch,pix));
}
struct StreetCourse { markings:vec4f, aggregate:f32, }
// Vehicle tracks are 1.55 to 1.65 m apart. The two wheel paths
// wander together with the lane, rather than drifting apart.
fn wheelWear(pos:f32,centre:f32)->f32{
 let tyre=abs(abs(abs(pos)-centre)-.793);
 return smoothstep(.057,.505,tyre);
}
// Carry the roller survey straight across the paint. Both
// paths use this same low spot for the stone and the standing water.
fn atlanticSurvey(uv:vec2f,road:bool)->vec2f{
 return uv*select(vec2f(.367),vec2f(.388,.29),road)+select(vec2f(7.1,-4.32),vec2f(5.75,-.61),road);
}
// The markings share the asphalt's face and chipped edges. Integrate
// across and along the road separately so paint remains legible at a
// grazing angle. Parallel lines end before the zebra, never under it.
fn atlanticInk(lane:vec4f,p:vec2f,width:f32,foot:vec2f)->vec2f{
 let across=lane.w>0.;
 let span=select(foot,foot.yx,across);
 let aa=span.x;
 if(lane.z<2.17){
  if(lane.z<.165||lane.y<.5){return vec2f(0.);}
  let limit=stripe(lane.z-1.169,.849,min(.15,span.y));
  let bars=avenueBand(lane.x,.832,.212,aa);
  return vec2f(limit*bars*smoothstep(.5,.62,lane.y),0.);
 }
 let pos=abs(lane.x);
 if(pos<.149+aa){
  return vec2f(0.,stripe(pos-.096,.053,aa)+stripe(pos+.096,.053,aa));
 }
 let bridge=abs(lane.w)>1.;
 let edge=lane.y-select(.22,1.18,bridge);
 if(abs(edge)<.056+aa){return vec2f(stripe(edge,select(.046,.056,bridge),aa),0.);}
 if(!bridge&&width>4.5&&abs(lane.y-2.04)<.04+aa){
  let track=select(p.y,p.x,across);
  return vec2f(stripe(lane.y-2.04,.04,aa)*avenueBand(track,5.8,.83,span.y),0.);
 }
 return vec2f(0.);
}
fn atlanticCourse(p:vec2f,g:f32,broad:f32,grit:f32,px:f32,foot:vec2f)->StreetCourse{
 let lane=atlanticLane(p);
 let width=lane.y+abs(lane.x);
 // Both tyres follow the road. Compression darkens the stone in
 // the wheel paths and leaves coarse, pale chips between them.
 let pos=lane.x+.031*g+.247*(broad-.5);
 let tyre=abs(abs(abs(pos)-min(2.02,.46*width))-.793);
 let wheel=smoothstep(.057,.36+min(.143,px),tyre);
 let stone=.29+.249*wheel+.37*g+.355*grit;
 return StreetCourse(vec4f(atlanticInk(lane,p,width,foot),wheel,lane.y),stone);
}
fn atlanticRain(lane:vec4f,gutter:f32,broad:f32,g:f32,grit:f32)->f32{
 // Passing tyres clear water off the raised aggregate. The gutter
 // and sheltered pockets between the tracks keep their reflections.
 let shoulder=clamp(1.188-.748*lane.w,0.,1.);
 return .229+.553*broad+.277*g-.109*grit+.076*lane.z+.191*gutter+.138*shoulder;
}
// The sketch and phones have the same live road mirror. The intact
// ground is already in world space. Never project an upturned shard.
fn atlanticQuickFilm(lit:vec3f,q:vec3f,film:f32,grit:f32)->vec3f{
 if(film<=.013){return lit;}
 let eye=normalize(camera.at-q);
 let slope=grit*(.022-.014*film);
 let image=wetRoadFilter(q,vec3f(-eye.x+slope,eye.y,-eye.z-.53*slope),0.,true);
 let edge=1.-clamp(eye.y,0.,1.);
 let sq=edge*edge;
 return mix(lit,image.rgb,image.w*film*(.023+.938*sq*sq));
}
// Ocean Drive's yellow no-parking kerb. Paint continues round the
// arris onto the riser, with exposed concrete at the toe and joints.
fn atlanticKerb(base:vec3f,q:vec3f,axis:u32,foot:vec2f,g:f32,grit:f32,chip:f32)->vec3f{
 let top=axis==1u;
 let span=select(foot.x,foot.y,top);
 let joint=avenueBand(q.z,1.525,.0065,span);
 let rise=clamp(q.y*6.667+.13*grit,0.,1.);
 let loss=.42*g+.79*grit+.63*chip+.46*(1.-rise);
 let bare=smoothstep(.153,.421,loss);
 let pigment=mix(vec3f(.672,.364,.036),vec3f(.248,.217,.173),bare);
 let edge=q.x-37.824+.009*grit;
 let aa=min(.162,foot.x);
 let mask=select(1.,smoothstep(-aa,aa,edge)*(.176/max(.176,foot.x)),top);
 let seam=select(0.,stripe(edge,.006,aa),top);
 let enamel=pigment*((.492+.342*rise+.208*g+.26*grit)*(1.-.686*joint));
 return mix(base,enamel,mask)*(1.-.51*seam);
}
fn outerCourse(p:vec2f,g:f32,broad:f32)->StreetCourse{
 let lane=outerLane(p);
 let traffic=wheelWear(lane.x+.251*g+.129*(broad-.5),1.49);
 let stone=.222+.556*broad+.415*g;
 return StreetCourse(vec4f(0.,0.,traffic,lane.y),stone);
}
fn boulevard(p:vec2f,foot:vec2f,g:f32,broad:f32)->StreetCourse{
 // Coordinates are measured from a road's centre, then its kerb.
 let x=avenueAxis(p.x);
 let z=crossStreet(p.y);
 let local=p-vec2f(x.x,z.x);
 let e=abs(local)-vec2f(x.y,z.y);
 let across=e.y>e.x;
 let arm=select(e.x,e.y,across);
 let radius=select(z.y,x.y,across);
 let pos=select(local.y,local.x,across);
 let track=select(p.x,p.y,across);
 let along=select(local.x,-local.y,across);
 let u=select(foot.x,foot.y,across);
 let v=select(foot.y,foot.x,across);
 let lane=abs(pos);
 let curb=radius-lane;
 // King St traffic travels towards +x on the +z half. The ONE WAY
 // blade on Eighth points towards -z, so both lanes approach from
 // the south and only that side has a stop bar.
 let eighth=across&&radius>5.;
 // Do not evaluate the six-metre pattern between the stop bars,
 // or the repeated crossing pattern halfway along a block.
 var white=0.;var yellow=0.;
 let reach=max(u,.0015);
 if(abs(arm-2.296)<1.044+reach){
  let pitch=2.*radius/select(9.,11.,radius>4.73);
  white=stripe(arm-2.296,1.044,u)*avenueBand(pos,pitch,.217,v)*smoothstep(.09,.32,curb);
 }
 if(arm>4.274-reach){
  if(arm<4.646+reach){
   let incoming=select(smoothstep(.14-v,.14+v,-pos*sign(along)),select(0.,1.,along<0.),eighth);
   white=max(white,stripe(arm-4.46,.186,u)*incoming*smoothstep(.24,.32,curb));
  }
  let through=smoothstep(4.46-u,4.46+u,arm);
  if(eighth){
   if(lane<.069+max(.0015,v)){
    let dash=avenueBand(track,6.096,1.315,u)*through;
    white=max(white,stripe(pos,.069,v)*dash);
   }
  }else{
   yellow=(stripe(pos-.122,.057,v)+stripe(pos+.122,.057,v))*through;
  }
  if(radius>5.&&abs(lane-3.025)<.051+max(.0015,v)){
   white=max(white,stripe(lane-3.025,.051,v)*avenueBand(track,6.096,.664,u)*through);
  }
 }
 // The roller leaves long, overlapping bands in the direction of
 // travel. They stop before the crossing apron changes orientation.
 let roller=cloudN(vec2f(track*.154+7.11,pos*1.167-.274*g+select(z.x,x.x,across)*.693));
 let aggregate=mix(.411+.178*broad,roller,clamp(.49*(arm-.452),0.,1.));
 // Traffic on King runs at +1.386, -1.47 and +1.463 metres.
 // Redline enters one-way Eighth 1.338 m east of the centre.
 let tread=pos+.274*(aggregate-.5)+.127*g;
 let traffic=mix(.634,wheelWear(tread,select(1.44,1.338,eighth)),smoothstep(-1.35,-.09,arm));
 return StreetCourse(vec4f(white,yellow,traffic,curb),aggregate);
}
// Sweet Hollow Court: E-W straightaway (half-width 6 m, parabolic west entry)
// opening into the 14 m cul-de-sac about (52, 0) around a 4.5 m island.
// Driveways and parking aprons sit at grade (y >= .05) with open drainage.
fn sweetHollowRoad(q:vec3f,g:f32,broad:f32)->StreetCourse{
 let p=q.xz;
 let t=clamp((-40.-p.x)/25.,0.,1.);
 let zOff=p.y-3.125*t*t;
 let cul=p-vec2f(52.,0.);
 let r=length(cul);
 let inLoop=smoothstep(35.,43.,p.x);
 let streetCurb=mix(6.-abs(zOff),min(14.-r,r-4.5),inLoop);
 let curb=select(max(0.,streetCurb),2.,q.y>=.05);
 let along=select(p.x,atan2(cul.y,cul.x)*9.25,inLoop>.5);
 let across=select(zOff,r-9.25,inLoop>.5);
 let roller=cloudN(vec2f(along*.154+7.11,across*1.167-.274*g));
 let aggregate=mix(.44+.20*broad,roller,select(.72,.28,q.y>=.05));
 let tread=abs(across+.19*(aggregate-.5)+.027*g);
 let tyre=min(abs(tread-2.15),abs(tread-3.75));
 let traffic=select(mix(.72,smoothstep(.08,.56,tyre),.85),.84+.16*smoothstep(.2,.8,broad),q.y>=.05);
 return StreetCourse(vec4f(0.,0.,traffic,curb),aggregate);
}

// The four iron access covers on King and Eighth each have a local
// saw cut. Follow the original pavement even after it is broken loose.
// Return the patch coverage and the area occupied by its tar joint.
fn roadRepair(q:vec2f,foot:vec2f,g:f32,grit:f32)->vec2f{
 let west=select(vec2f(-4.78,-1.111),vec2f(10.3,2.61),q.x>2.76);
 let east=select(vec2f(24.24,1.02),vec2f(17.35,-13.953),q.y< -6.);
 let offset=abs(q-select(west,east,q.x>14.));
 if(any(offset>vec2f(1.08))){return vec2f(0.);}
 let edge=offset-vec2f(.681,.734);
 let cut=max(edge.x,edge.y)+.053*g+.037*grit;
 let reach=clamp(select(foot.y,foot.x,edge.x>edge.y),.016,.268);
 return vec2f(1.-smoothstep(-reach,reach,cut),stripe(cut,.019,reach)*.723);
}
// A single refined cut can uncover a face just 1/640 m below grade.
// Use the original face coordinates, including on dislodged asphalt.
// North Pier and Southgate supply their own physical striping.
fn avenueFace(q:vec3f,axis:u32)->bool{
 return axis==1u&&abs(q.y)<.0007&&max(abs(q.x),abs(q.z))<64.&&cityFxPaint[196].x==2.;
}
// King Street already has solid grates and access covers. Flush
// castings in the three avenues belong to the actual wearing course.
// Restrict the extra detail to a small area around each casting.
fn avenueIron(base:vec3f,q:vec2f,foot:vec2f,grit:f32)->vec3f{
 let w=max(foot.x,foot.y);
 let along=abs(q.y);
 if(w>=.17||along<9.||along>41.){return base;}
 let axis=avenueAxis(q.x);
 let side=sign(q.y);
 let pos=q.x-axis.x;
 let inlet=abs(pos)>3.;
 let x=select(-1.18,axis.y-.246,inlet)*side;
 let z=select(14.84+1.19*side,select(10.41,39.64,along>23.)+.54*side,inlet);
 let t=vec2f(pos-x,along-z);
 if(any(abs(t)>vec2f(.53))){return base;}
 let fade=1.-smoothstep(.047,.17,w);
 let oxide=vec3f(.131,.082,.054);
 let iron=vec3f(.061,.065,.069)*(1.+grit*.36);
 if(inlet){
  let outer=stripe(t.x,.196,foot.x)*stripe(t.y,.388,foot.y);
  let grille=stripe(t.x,.16,foot.x)*stripe(t.y,.35,foot.y);
  let rib=max(avenueBand(t.y,.064,.013,foot.y),stripe(t.x,.014,foot.x));
  let metal=mix(oxide,mix(vec3f(.009,.011,.013),iron*1.47,rib),grille);
  return mix(base,metal,fade*outer);
 }
 let r=length(t);
 let ring=stripe(r-.337,.018,w);
 let edge=stripe(r-.281,.009,w);
 let cross=min(avenueBand(t.x+t.y,.075,.022,w),avenueBand(t.x-t.y,.075,.022,w));
 let cap=mix(vec3f(.014,.013,.012),iron*(.71+.73*cross)+edge*.079,1.-smoothstep(.303-w,.303+w,r));
 return mix(base,cap+oxide*ring,fade*(1.-smoothstep(.373-w,.373+w,r)));
}
// The first view and full finish share the same exposed asphalt.
// Aggregate varies along each pass of the roller. The tyres grind the
// binder off its high spots first. Fade unresolved treads to their mean.
fn avenuePaint(course:StreetCourse,broad:f32,scatter:f32,split:f32,px:f32)->vec4f{
 let lane=course.markings;
 let pressure=mix(lane.z,.604,smoothstep(.081,.547,px));
 // Exposed grit peeks through thin resin. The grain and the long
 // roller patches remain visible through the broken paint film.
 let bond=.233*course.aggregate+.191*broad+.198*pressure+.117+scatter;
 let film=.206+.794*smoothstep(.207,.627,bond);
 let retained=film*(.718+.241*pressure)*(1.-.975*split);
 let pigment=select(vec3f(.501,.49,.455),vec3f(.591,.316,.025),lane.y>lane.x);
 let tone=.713+.268*course.aggregate+.159*broad;
 return vec4f(pigment*tone,max(lane.x,lane.y)*retained);
}
// Keep a narrow deposit at the curb toe and the paler drying edge
// farther out. The same contact width is used on the phone.
fn curbSediment(verge:f32,gutter:f32,g:f32,grit:f32,px:f32)->f32{
 let toe=1.-smoothstep(.012,.119+min(px,.134),abs(verge));
 return min(.568,gutter*(-.248+.532*gutter+.219*g+.204*grit)+.193*toe);
}
fn outerStrip(q:vec3f)->bool{
 return q.y>=-.0002&&q.y<.013&&max(abs(q.x),abs(q.z))>=64.&&cityFxPaint[196].x==2.;
}
// Southgate, North Pier and both outside avenues use removable
// 12.5 mm strips. Only the upper ~2 mm are thermoplastic. A hole or
// the underside of a loose strip exposes the road below the pigment.
fn laidStripe(q:vec3f,axis:u32,yellow:bool,px:f32,broad:f32,g:f32,detail:f32)->vec4f{
 let bed=outerCourse(q.xz,g,broad);
 let track=bed.markings.z;
 let grain=.062+.068*bed.aggregate+.021*g+.041*detail;
 let tar=vec3f(.978,1.,1.037)*grain*(.762+.238*track);
 if(axis!=1u||abs(q.y-.0125)>.0007){
  let skin=select(smoothstep(.0104,.0125,q.y),0.,axis==1u);
  return vec4f(tar+vec3f(.124,.103,.071)*skin,.825);
 }
 let lane=select(vec2f(1.,0.),vec2f(0.,1.),yellow);
 let layer=StreetCourse(vec4f(lane,bed.markings.zw),bed.aggregate);
 let ink=avenuePaint(layer,broad,.238*g+.698*detail,0.,px);
 return vec4f(mix(tar,ink.rgb,ink.a),.809-.146*ink.a);
}

${railEnamel}
// Keep the immutable recipes apart from the wheel and lamp data.
// A new cut switches bank without writing to the renderer.
var<uniform> stockBook:array<vec4f,${stockCount}>;
fn stockRecipe(m:u32,flags:u32,miami:bool)->vec4f{
 let cut=(flags&64u)!=0u;
 let stock=select(m,64u,(m==34u)&miami);
 let casting=select(stock,65u,cut&((m==5u)|(m==6u)));
 let bank=select(casting,66u,cut&((m==28u)|(m==51u)));
 let face=max(4u,flags&7u)-4u;
 let row=(bank<<5u)|((flags>>1u)&28u)|face;
 return stockBook[row];
}
// Project a reflected ray onto the court's enclosing planes and barrel.
// Their intersection only locates a sample. The live radiance volume
// and the existing road mirror supply the image, including any holes.
fn courtReturn(p:vec3f,r:vec3f,fill:vec3f,access:f32,blur:f32,globe:bool)->vec3f{
 // A thin convex bar can reflect half the roof into one pixel.
 // Average that cone toward the live sky and floor, keeping its
 // direction. Only a resolved reflection needs a wall lookup.
 // A reflected floor and open entry receive light from the upper
 // hemisphere. The sky function attenuates rays below the horizon,
 // so resolve that diffuse boundary before applying the floor albedo.
 let a=p-vec3f(-11.,5.7,86.);
 let inside=all(abs(a.xz)<vec2f(9.))&&p.y>.15&&p.y<5.7;
 let inGlasshouse=globe&&inside;
 let dome=skyWash(select(r,vec3f(r.x,max(.0,r.y),r.z),inGlasshouse));
 let open=dome*(.37+.63*access);
 var floorLight=fill*vec3f(.409,.38,.343);
 if(inGlasshouse){floorLight=floorLight*.53+dome*vec3f(.258,.228,.181);}
 let broad=mix(floorLight,open,smoothstep(-.12-.51*blur,.65+.07*blur,r.y));
 if(blur>=select(1.,.89,inGlasshouse)){return broad;}
 var run=5.;
 if(inside){
  let side=(vec2f(9.)-sign(r.xz)*a.xz)/max(abs(r.xz),vec2f(.0001));
  run=min(side.x,side.y);
  if(r.y<-.0001){run=min(run,(.15-p.y)/r.y);}
  else if(a.y+run*r.y>0.){
   let u=a.xy/vec2f(9.,5.76);
   let v=r.xy/vec2f(9.,5.76);
   let b=dot(u,v);let vv=max(.0000001,dot(v,v));
   run=min(run,(sqrt(max(0.,b*b+vv*(1.-dot(u,u))))-b)/vv);
  }
 }
 let at=p+r*clamp(run,.01,24.);
 var image=broad;
 var coverage=0.;
 let cell=(at-probeCorner())/probeSpan();
 if(all(cell>vec3f(0.))&&all(cell<vec3f(1.))){
  let live=textureSampleLevel(lightSources,linearSampler,cell,0.);
  coverage=smoothstep(.024,.38,live.a);
  image=mix(image,live.rgb,coverage);
 }
 // The reflected area of a curved object is large. The light volume
 // has no glass or leaves and the diffuse light at the sphere cannot
 // stand in for the sunlit floor or the view through the entrance.
 // Follow each reflected ray to the actual arch, glazing or paving.
 if(inGlasshouse){
  let local=at.xz-vec2f(-11.,86.);
  let w=.104+run*(.009+.084*blur);
  let low=1.-smoothstep(.15,.74,at.y);
  let endWall=smoothstep(8.34,9.,abs(local.y));
  let roof=smoothstep(4.89,6.58,at.y);
  let door=endWall*(1.-smoothstep(2.51,3.18,abs(local.x)))*(1.-smoothstep(3.02,3.53,at.y));
  // The four 4.5 m bays have two chords. Check the standing ridge of
  // this bay before counting its ribs. A released arch opens the sky.
  let bay=min(3.,floor(max(0.,local.y+9.)/4.5));
  let rib=blockColumn(vec3f(-11.,0.,79.25+4.5*bay)).x;
  let covered=select(0.,1.,(rib&0xc00000u)!=0u);
  let bow=avenueBand(local.y,4.5,.164,w);
  let rail=avenueBand(local.x-.11,3.,.093,w);
  let endBar=avenueBand(local.x-.955,1.91,.061,w);
  var gate=0.;
  if(endWall>0.){
   let jamb=blockColumn(vec3f(-10.045,0.,select(77.,95.,local.y>0.))).x;
   gate=endWall*select(0.,1.,(jamb&0x1fu)==0x1fu);
  }
  let bar=covered*(1.-endWall)*(bow+rail*roof)+gate*endBar;
  let iron=pressLine(at.y-5.59,.197,w)*covered+pressLine(at.y-3.36,.102,w)*gate;
  let lattice=clamp(bar+iron,0.,1.);
  // Keep indirect light from the live wall, but do not dim an open
  // door with the visibility of the shaded post behind the metal.
  let glass=dome*mix(vec3f(.34,.389,.407),vec3f(.955,1.02,1.084),max(roof,endWall-gate));
  var room=mix(glass,dome*.918,door)+fill*.198;
  room=mix(room,fill*.175+dome*.05,.93*lattice);
  // Sunlit paving and the broader shadows of the transverse beams.
  let stripeZ=local.y+cityFxSun.z*(8.6/max(.27,cityFxSun.y));
  let band=avenueBand(stripeZ,4.5,.24,w+.129);
  let tile=floorLight*(1.15-.573*band*covered*(1.-nightfall()));
  room=mix(room,tile,low);
  // Glazed end walls reflect the four staggered trees. Their trunks
  // are real, destructible stock, unlike leaves in the light field.
  let east=r.x>.0;
  let bed=select(select(vec2f(-5.12,-4.8),vec2f(4.14,-5.71),east),
                 select(vec2f(-4.51,3.73),vec2f(4.48,2.03),east),r.z>.0);
  let trunk=bed+vec2f(-11.,86.);
  let centre=vec3f(trunk.x,select(4.49,4.06,east),trunk.y)-p;
  let delta=(centre-r*clamp(dot(centre,r),0.,run))*vec3f(select(.641,.478,east),.42,.619);
  let crown=1.-smoothstep(.312,1.387,dot(delta,delta));
  if(crown>0.&&(blockColumn(vec3f(trunk.x,0.,trunk.y)).x&112u)==112u){
   room=mix(room,fill*.127+dome*vec3f(.086,.161,.048),.817*crown);
  }
  // Turquoise and amber sheets on the far tie subtend only a few
  // reflected pixels. Their hangers leave the column when cut.
  if(r.z>.34&&p.z<90.325){
   let tie=p.xy+r.xy*((90.325-p.z)/r.z);
   let amber=tie.x> -9.764;
   let bird=select(vec2f(-11.62,6.31),vec2f(-7.91,6.09),amber);
   let d=tie-bird;
   let wing=pressLine(d.y-.38*abs(d.x),.093,w)*pressLine(d.x,.46,w);
   if(wing>0.&&(blockColumn(vec3f(bird.x,0.,90.325)).x&0x1000u)!=0u){
    room=mix(room,dome*select(vec3f(.052,.56,.427),vec3f(.97,.427,.055),amber),wing);
   }
  }
  room=mix(room,image,coverage*(.312-.185*blur));
  return mix(room,broad,smoothstep(.42,.89,blur));
 }
 // Use the live wall for the narrow bars, the pedestal and the basin.
 if(stillPool_camera.space==1u&&all(camera.at==mainCamera.at)&&
    dot(at-stillPool_camera.at,stillPool_camera.forward)>.05){
  let uv=project(at,stillPool_camera).xy;
  let rim=max(abs(uv.x-.5),abs(uv.y-.5));
  if(rim<.497){
   let wall=textureSampleLevel(stillPool,linearSampler,uv,0.);
   image=mix(image,wall.rgb+(1.-wall.a)*open,1.-smoothstep(.427,.497,rim));
  }
 }
 return mix(image,broad,blur);
}
// Both pitches of the produce shop cross two clear half-metre rows
// in the 3.0–3.5 m slice. The wall, arms, hanging hem and lamps miss
// these rows. Interpolate across the cut and integrate along the pitch.
fn produceCover(p:vec3f,avenue:bool)->f32{
 let along=select(p.x,p.z,avenue);
 let out=select(55.55-p.z,p.x-3.175,avenue);
 let end=select(4.425-abs(along+1.),2.75-abs(along-58.55),avenue);
 let lip=select(1.525,1.475,avenue)-out;
 let height=max(.12,3.18-p.y);
 let width=.097+.248*height;
 let spread=smoothstep(-width,width,min(end,lip))*smoothstep(-.34,-.04,out);
 if(spread<=0.){return 0.;}
 let s=along*2.-.5;
 let start=(floor(s)+.5)*.5;
 let a=select(vec3f(start,0.,54.75),vec3f(3.75,0.,start),avenue);
 let step=select(vec3f(.5,0.,0.),vec3f(0.,0.,.5),avenue);
 let edge=select(vec3f(0.,0.,-.5),vec3f(.5,0.,0.),avenue);
 let near=vec2u(blockColumn(a).x,blockColumn(a+step).x);
 let far=vec2u(blockColumn(a+edge).x,blockColumn(a+step+edge).x);
 let seen=vec2f(((near>>vec2u(6u))&vec2u(1u))+((far>>vec2u(6u))&vec2u(1u)))*.5;
 let live=mix(seen.x,seen.y,smoothstep(0.,1.,fract(s)));
 // The lip subtends a larger angle high on the plate. Out by the
 // crate fronts, a wider slice of sky reaches under the same edge.
 let angle=max(0.,lip)*inverseSqrt(lip*lip+.54*height*height);
 return spread*live*(.49+.51*angle);
}
// Both city material programs use the same coastal daylight.
fn streetNoon(night:f32)->f32{
 return select(0.,clamp(1.5-2.*night,0.,1.),(cityFxPaint[196].x==2.||cityFxPaint[196].x>=100.)&&!zombieNight());
}
fn streetDaylight(noon:f32)->vec3f{
 return vec3f(2.68,1.98,1.32)+noon*select(vec3f(-.18,.19,.46),vec3f(.438,.053,-.153),cityFxSun.x>0.)
                 +vec3f(.339,-.36,-.475)*coastGold();
}
// This atlas only needs the selected sample's sunlight. Finish it in
// the preceding pass, so its reflections compile outside streetSurface.
fn towerSurface(p:vec3f,q:vec3f,nn:vec3f,m:u32,axis:u32,bay:vec4f,ground:vec3f)->vec3f{
 let geo=normalize(nn);let night=nightfall();
 let daylightKey=streetDaylight(streetNoon(night));
 let nl=max(0.,dot(geo,cityFxSun.xyz));
 var sun=0.;
 if(nl>0.){sun=ground.x*nl;}
 let access=skyAccess(p,geo);
 let ambient=vec3f(.057,.053,.05)+daylightIrradiance(geo)*(.214+.615*access);
 let direct=daylightKey*sunlightPower()*sun;
 let gain=mix(ambient+direct,ambient*vec3f(.061,.084,.14)+direct*vec3f(.028,.047,.112),night);
 return aerial(highriseSeen(q,axis,m,geo,bay,gain+stormLight(geo,access),camera.at),p);
}
// tu and tv: how far the point moves over one pixel to the right and
// one down. qu and qv: the same in the frame of the material. ground: what
// cityPaint.js found there, see sunOnCity.
fn streetSurface(p:vec3f,q:vec3f,nn:vec3f,m:u32,axis:u32,stockMarks:u32,bay:vec4f,lighting:vec3f,
 tu:vec3f,tv:vec3f,qu:vec3f,qv:vec3f,ground:vec3f,profile:bool,district:f32)->vec3f{
 // The basin and street all pass through the same air.
 // Resolve the medium once, after the material has returned its radiance.
 let radiance=streetRadiance(p,q,nn,m,axis,stockMarks,bay,lighting,tu,tv,qu,qv,ground,profile,district);
 return aerial(radiance,p);
}
fn streetRadiance(p:vec3f,q:vec3f,nn:vec3f,m:u32,axis:u32,stockMarks:u32,bay:vec4f,lighting:vec3f,
 tu:vec3f,tv:vec3f,qu:vec3f,qv:vec3f,ground:vec3f,profile:bool,district:f32)->vec3f{
 // Unpack the intact return before interpreting any wear bits.
 let returnFace=(stockMarks>>28u)==15u&&(m==7u||m==25u||m==26u);
 let marks=select(stockMarks,(stockMarks&0x0ffff800u)|((stockMarks&3u)<<28u),returnFace);
 var n=normalize(nn);var geo=n;let view=normalize(camera.at-p);
 let curved=(marks&134217728u)!=0u;
 // A released casting keeps its polish. Only a fixed, intact bowl
 // or spindle can carry flowing water (bit 11 denotes a loose body).
 // The paired marks 6f2 and 6f3 are the instrument and its wet post.
 let courtMetal=(marks&0x80017feu)==0x80006f2u;
 let courtPool=(marks&0x8001fffu)==0x80006f1u;
 let spillway=(marks&0x80017ffu)==0x80006f3u;
 // A continuous projection for fitted material. Crossing a change
 // in the dominant normal must not restart the grain on another axis.
 let uv=select(tileCoord(q,axis),q.xz+q.y*vec2f(.417,-.318),curved);
 let du=select(tileCoord(qu,axis),qu.xz+qu.y*vec2f(.417,-.318),curved);
 let dv=select(tileCoord(qv,axis),qv.xz+qv.y*vec2f(.417,-.318),curved);
 let px=max(.0004,max(length(du),length(dv)));
 let night=nightfall();
 // Balance direct sunlight against the upper hemisphere. On a level
 // neutral surface the sum is near white. A sun-facing wall remains
 // warm and a wall open to the sky alone remains cool.
 let noon=streetNoon(night);
 // The low coastal sun crosses a longer column of air. Shift the beam
 // and its wall return together, leaving the other light sources alone.
 let daylightKey=streetDaylight(noon);
 let rolled=(marks&4096u)!=0u;
 if(!rolled&&m==36u&&((marks>>8u)&7u)==7u){return tidalBasin(p,view,du,dv);}
 let bayLight=district==4.;
 let miami=district==102.;
 let bronze=miami&&m==55u&&!rolled&&!curved;
 let canopyMetal=bronze&&q.x>34.95&&q.x<37.9&&q.y>.16&&q.y<3.47;
 let sash=bronze&&oceanSash(q);
 let lobbyBrass=canopyMetal&&px<.049;
 let beachFace=miami&&(m==44u||m==16u)&&q.x>=68.99&&q.z>=-166.01&&q.z<=146.01&&q.y<.151;
 let brick=m==7u||m==25u||m==26u;
 let station=q[axis]*80.;
 let fresh=(marks&67108864u)!=0u||abs(station-round(station))>.048;
 let clayWall=brick&&axis!=1u&&!fresh;
 var clayGain=vec2f(1.);var wallReturn=vec3f(0.);
 // Carry mortar, pigmentation and runoff continuously around a
 // right-angle return. The fracture pitch itself stays on each axis.
 let grainUV=select(uv,vec2f(q.x+q.z,q.y),clayWall);
 let coastRoad=miami&&m==4u;
 // Reuse the medium scale for broken asphalt and the water above
 // it. This rotated field filters out before it flickers at a rake.
 var g:f32;
 if(coastRoad){g=grainAt(grainUV,5.9,px);}
 else{g=cloudN(grainUV*select(vec2f(1.7),vec2f(6.83,.716),clayWall))-.5;}
 let small=grainAt(grainUV,137.,px);
 let grit=grainAt(grainUV.yx,21.13,px);
 let broad=cloudN(atlanticSurvey(grainUV,coastRoad));
 let paint=select(cityFxPaint[min(m,63u)],bay,curved);
 var color=paint.rgb*(1.+small*.15+grit*.043+g*.087);
 var lacquerF0=vec3f(.043);
 var courtFilm=0.;var courtBlur=0.;var courtGlobe=false;
 var rough=paint.w;
 var roadFilm=0.;var puddle=0.;var bright=vec3f(0.);var displayLamp=1.;
 let finish=(marks>>8u)&7u;
 let terrazzo=miami&&!rolled&&(!curved||m==12u)&&hotelTerrazzo(m,finish);
 let sail=terrazzo&&!fresh&&sailFloor(q,axis,m);
 let road=m==4u;
 // A newly exposed face has no formwork lines, rain tracks or finish.
 // Use the cut-plane bit on the fitted hull and the eighth-cell
 // station on freshly cut spans still waiting to be fitted.
 let rupture=fresh&&!curved&&!rolled&&(m==5u||m==6u);
 let cladding=!rolled&&((m==34u&&finish>=5u)||(m==54u&&finish==7u));
 // A formed vehicle, valve or lamp carries its own base, normal,
 // emission and roughness. Skip the full masonry calculation that
 // would immediately be overwritten. Retain all wettable stock.
 if(!rolled||road||m==5u||m==6u||m==20u||m==21u){
 // Only the rail boundary needs the actual hit position.
 let flags=finish|select(0u,8u,axis==1u)|select(0u,16u,rolled)|select(0u,32u,curved)|select(0u,64u,fresh);
 // Mint and powder blue are painted render here. Keep the limestone
 // scan for the promenade. The raised crossing strips carry a film of
 // road paint over the same asphalt, right down to the individual cracks.
 let renderCoat=miami&&!curved&&!rolled&&(finish<5u||stripPiece(q,marks))&&promenadeRender(q,m);
 let leather=miami&&m==46u&&finish==5u&&!rolled;
 let fly=marks>>28u;
 let canvas=miami&&fly>0u&&fly<=4u&&!curved&&!rolled&&
            (m==35u||m==38u||m==39u||m==46u||m==62u);
 if(miami&&(m==55u||renderCoat||m==54u)&&!profile&&!fresh&&!curved&&(marks&6144u)==0u){
  geo=oceanProfile(q,geo);n=geo;
 }
 let strand=beachFace;
 let recipe=stockRecipe(select(m,27u,renderCoat||terrazzo),flags,miami);
 let surf=i32(recipe.x)&7;
 var period=select(recipe.y,.736,strand);
 var grain=select(select(recipe.z,.216,strand),0.,miami&&m==15u);
 var relief=select(recipe.w,.19,strand);
 if(renderCoat){
  // Fine sand pressed into a thin lime coat. Fade colour, roughness and
  // slope together before the scan is smaller than the sample footprint.
  let fine=select(1.-smoothstep(.012,.042,px),0.,finish==7u);
  period=1.286;grain=select(.217,.137,m==41u)*fine;
  relief=select(.826,.274,m==41u)*fine;
 }
 if(canopyMetal||sash||terrazzo||leather||canvas){grain=0.;}
 var raw=vec3f(1.);var carryRough=0.;
 var aggregate=vec3f(1.);
 if(clayWall&&textureDimensions(firedClay,0).x>32u){
  // Map the surveyed five-stretcher, fourteen-course scan onto the
  // same 18 x 6 cell running bond used by brickCut. Projection,
  // relief and ageing follow the material even if it rolls over.
  let vx=tu*dv.y-tv*du.y;let vy=tv*du.x-tu*dv.x;
  let hand=select(-1.,1.,du.x*dv.y-du.y*dv.x>0.);
  let flatT=vx*inverseSqrt(dot(vx,vx)+1e-24)*hand;
  let up=vy*inverseSqrt(dot(vy,vy)+1e-24)*hand;
  let close=1.-smoothstep(.003,.013,px);
  // A 9 mm joint remains legible across the street. Retire the
  // measured profile into the ordinary survey mips beyond that.
  let pointed=1.-smoothstep(.0105,.025,px);
  let look=vec3f(dot(view,geo),dot(view,flatT),dot(view,up));
  var roll=vec2f(1.,0.);var rimShift=vec2f(0.);var worn=vec2f(0.);
  if(close>0.&&!curved&&bay.y-bay.x>.03&&bay.w-bay.z>.11){
   let arris=clayArris(uv,station,bay,marks,look,grit,small,g,close,max(abs(du.x),abs(dv.x)));
   roll=arris[0];rimShift=arris[1];worn=arris[2];
  }
  let tangent=flatT*roll.x-geo*roll.y;
  geo=geo*roll.x+flatT*roll.y;
  let bevel=max(0.,worn.x);
  // Bed drift is narrower than the common lime seam. It moves the
  // scan and the lip together, without changing a fracture station.
  let drift=vec2f(.0024*small+.0031*grit,.0037*grit+.0044*g+.0013*small);
  let faceUV=uv+rimShift+drift*close;
  let courseY=faceUV.y/.075;let row=floor(courseY);let cy=courseY-row;
  let phase=fract(row*.5);
  // Key the nearest head, not the face. Both neighbours must agree
  // on its position, lean and packing. The displacement and its
  // derivative vanish at mid-brick where the next head takes over.
  let run=faceUV.x/.225-phase;
  let head=floor(run+.5);let dx=run-head;
  let planeCell=round(station);
  let anchor=vec2u(vec2f(head+floor((planeCell-18.*phase)/18.),row)+8192.);
  let key=anchor.x*0x9e3779b9u+anchor.y*0x39722fc7u;
  var x=dx;var headPack=0.;
  if(close>0.){
   let pin=key^(u32(planeCell+32768.)*0x85ebca6bu);
   let lay=(pin^(pin>>16u))*0x7feb352du;
   let setout=vec3f(vec3u(lay,lay>>8u,lay>>16u)&vec3u(255u))*(2./255.)-1.;
   let fade=1.-4.*dx*dx;
   x+=close*fade*fade*(.015*setout.x+.011*setout.y*(cy-.5));
   headPack=close*setout.z;
  }
  let prior=select(0u,1u,x<0.);
  let site=anchor-vec2u(prior,0u);
  let cell=vec2f(x+f32(prior),cy);
  // Keep the original 24-bit firing ID on each side of the moved joint.
  let brickKey=key-prior*0x9e3779b9u;
  let seed=f32(((brickKey^(brickKey>>16u))*0x85ebca6bu)>>8u)*(1./16777216.);
  let d=(.5-abs(cell-.5))*vec2f(.225,.075);
  let margin=min(d.x,d.y);
  // Pull a clean interior from the measured piece. The same bounds
  // scale both screen derivatives and the entire depth traversal.
  let scan=clayFace(site,seed,cell,pointed);
  // Differentiate the local ray intersection. Using the box
  // footprint here stretches the last few millimetres of a return.
  let incidence=dot(look.xy,roll);
  var faceU=du;var faceV=dv;
  if(worn.x<0.){
   // Differentiate the same integrated ramp used for the inside hit.
   let toward=sign(roll.y);
   let delta=vec2f(toward*look.y-.414214*look.x,toward*look.z)*worn.x;
   faceU+=delta*du.x;faceV+=delta*dv.x;
  }else if(bevel>0.){
   // Resolve the footprint along the turned tangent, not its
   // projection back onto the wall, which vanishes at 90 degrees.
   let ratio=vec2f(look.x,-look.z*roll.y)/max(.094,incidence);
   let delta=(ratio-vec2f(1.,0.))*smoothstep(.000001,.00016,abs(rimShift.x));
   faceU+=delta*du.x;faceV+=delta*dv.x;
  }
  // A grazing pixel is long across the return but still narrow up
  // the wall. Recover some of the short-axis detail lost when one
  // mip level covers both. Keep the full survey scale for the hit.
  let scanFoot=scan.zw*(1.-clamp(1050.*px-.85,0.,close)*clamp(.54-.60*incidence,0.,.36));
  let gradU=faceU*scanFoot;let gradV=faceV*scanFoot;
  let detailGain=1.-smoothstep(.0016,.0051,px);
  let across=vec2f(dot(cityFxSun.xyz,tangent),dot(cityFxSun.xyz,up));
  let beam=dot(cityFxSun.xyz,geo);
  let slope=vec2f(look.y*roll.x-look.x*roll.y,look.z)/max(.32,incidence);
  var clayUV=scan.xy;
  let encoded=textureLoad(reliefMap,vec2i(4,4),7,0).r<.35;
  if(detailGain>.0){
   // A grazing ray may cross several millimetres of clay. Taper the
   // walk into the bed so it cannot pick up a neighbouring scan face.
   let pitch=slope*(detailGain*.00114*smoothstep(.0067,.034,margin))*scan.zw;
   let pitch2=dot(pitch,pitch);
   if(pitch2>0.000000036){
    // Ease through the first fraction of a texel as the eye moves.
    let step=pitch*smoothstep(.000000036,.000000094,pitch2);
    // The mean of the measured faces is near .61. Anchor the scan
    // there so raised and recessed points move about the same wall,
    // instead of dragging the entire return sideways over its grit.
    // Walk from that plane to the first bracket in either direction.
    var prev=0.;var plane=.6;
    for(var k=0;k<4;k++){
     let z=textureSampleGrad(firedClay,repeatSampler,clayUV,1,gradU,gradV).b;
     let h=select(z,1.055*pow(max(z,.0001),1./2.4)-.055,encoded);
     let diff=plane-clamp(h,0.,1.);
     if(k>0&&(prev*diff<=0.||k==3)){
      clayUV+=step*clamp(-diff/max(.0001,abs(prev-diff)),-1.,1.);break;
     }
     prev=diff;
     let higher=diff<0.;
     plane+=select(-.2,.2,higher);clayUV+=select(-step,step,higher);
    }
   }
  }
  let col=textureSampleGrad(firedClay,repeatSampler,clayUV,0,gradU,gradV).rgb;
  let sampleN=textureSampleGrad(firedClay,repeatSampler,clayUV,1,gradU,gradV).rgb;
  // Exactly one layer needs transfer correction. Choose its input
  // and exponent before the RGB power, retaining the other layer as-is.
  let decode=pow(select(col,max(sampleN,vec3f(.0001)),encoded),vec3f(select(2.2,1./2.4,encoded)));
  let norm=select(sampleN,1.055*decode-.055,encoded);
  // Hand-pointed repairs bridge small groups of bricks. Feather
  // them into the old lime with the measured relief still underneath.
  let near=1.-smoothstep(.021,.066,px);
  let fix=smoothstep(.599,.765,.787-.603*broad+.13*grit+.094*g);
  // Trowel pressure and age belong to a run of mortar, including
  // its centre. Only the lips follow the height of each fired face.
  let mitre=smoothstep(-.0024,.0024,d.x-d.y);
  let packing=(1.-mitre)*headPack;
  let tooling=clamp(.536+.714*g+.539*grit-.687*fix-.168*packing,0.,1.);
  let proud=clamp(.738*fract(seed*23.61)+.535*norm.z+.24*grit+.221*g-.127-.497*fix,0.,1.);
  let shoulder=smoothstep(.00035,.0042,margin);
  let rise=mix(tooling,proud,shoulder);
  // The softest fired patches flake into the joint. Protect the
  // common bed where two independent survey pieces meet.
  let heel=max(.0,.014-max(d.x,d.y))*(.32+.35*grit+.31*small);
  let flake=shoulder*(1.-fix)*max(0.,.489-norm.z-.17*small);
  let edge=margin+min(.00184,.0019*grit+.0013*small+
                 pointed*(.0012*small+.0014*g+.00195*(rise-.39)-heel-.0082*flake));
  // Project the opening of a struck joint onto its recessed bed.
  // The narrow axis, independently of the grazing footprint along it,
  // decides which part of the bed and which lip can be resolved.
  let weights=vec2f(1.-mitre,mitre);
  let cutWidth=max(.00031,dot(weights,max(abs(faceU),abs(faceV))));
  let joint=dot(sign(.5-cell)*d,weights);
  let jointDepth=max(.00049,.00078+.00565*rise+.00091*small+.00043*grit);
  let recess=close*(1.-smoothstep(.0024,.0073+.0016*rise,edge));
  let bottom=joint-dot(slope,weights)*jointDepth*recess;
  // Keep a common bed where two unrelated scan addresses meet.
  let aperture=edge+min(.7*margin,max(0.,abs(bottom)-abs(joint)));
  let w=mix(.0018+.46*px,.00155+.52*cutWidth,close);
  let bed=(1.-smoothstep(.0078-w,.0078+w,edge))*near;
  // A squeezed vertical head is narrower than a bedding joint.
  let width0=.00353+.00096*mitre+.00083*fix+.00083*packing+
             close*(.0018*grit+.0014*g+.00073*mitre-.00039);
  let aa=.00064+.51*cutWidth;
  let bedSpan=min(2.*min(width0,aa),max(0.,width0+aa-max(0.,aperture)));
  let core=bedSpan*(.5*pointed/aa);
  // A hard sun projects a lip shadow into the joint. A broad sky
  // sees both sides, and loses only the solid angle of the recess.
  let sunStep=jointDepth*dot(across,weights)/max(.105,beam);
  let penumbra=aa;
  let onLip=abs(sunStep)*recess+bottom*clamp(sunStep/penumbra,-1.,1.);
  let lipAt=width0+.00084-.00093*rise-.00127*grit;
  let blocked=smoothstep(lipAt-penumbra,lipAt+penumbra,onLip)*recess;
  // A shallow, recently struck bed sees much of the sky. Only
  // visibly proud courses can cast the deep narrow shadow.
  let pocket=max(0.,-worn.y);
  clayGain=vec2f(1.-(.137+.718*rise)*blocked,1.-(.041+.233*rise)*recess);
  // The depth pass already covers the full interior corner. Only
  // the short shadow between the uneven ends is missing here.
  clayGain*=1.-vec2f(.124,.157)*pocket;
  let scanColor=select(decode,col,encoded);
  let pigment=smoothstep(.245,.537,(scanColor.r-scanColor.g)/max(.027,scanColor.r)+.21*(norm.z-.46));
  let fired=mix(pigment,1.,pointed);
  // The survey carries its own overhead light. Across the clean
  // interiors, log luminance changed by about 3 times the green
  // normal offset. Undo that bias before lighting the measured slope.
  // The bounded quadratic leaves real dark inclusions in the clay.
  let rake=pointed*(1.-smoothstep(.003,.023,d.y));
  let tilt=clamp(norm.y-.5,-.188,.218);
  let deLight=1.+pointed*tilt*(4.62*tilt-2.84);
  let alba=scanColor*(deLight+rake*select(-.048,.092,cell.y<.5));
  // A corner breaks inwards across the fired crust. The pale rough
  // core and its darker lip face different directions in the light.
  let side=sign(fract(seed*vec2f(51.79,23.33))-.5);
  let corner=(.5-side*(cell-.5))*vec2f(.225,.075);
  // A spall exposes the body of the fired brick only. None of its
  // tint, relief or dark lip can extend through lime to the cell cut.
  let crust=fired*smoothstep(.0036,.0086,margin)*near*(1.-fix);
  // A shallow sheared flake follows a weak seam in the original
  // fired stock. Its path meets the head and bed at different angles.
  let seam=dot(corner,vec2f(.326+.594*fract(seed*16.51),1.));
  let stop=max(.795*corner.x,1.19*corner.y);
  let bite=.115*(fract(seed*7.91)-.702)+.008*grit+.007*small;
  let notch=bite-mix(dot(corner,vec2f(.51,1.)),max(seam,stop),pointed)
             +pointed*(.008*grit+.005*small-.013*g+.024*(.51-norm.z)-.003);
  let chip=smoothstep(-w,w,notch)*crust;
  let lip=(1.-smoothstep(.0001,.0039+.45*px,abs(notch)))*crust;
  // Undo the tangent encoding and the crop in metres. The survey
  // spans 1.125 by 1.05 m. Neither its handedness nor its slope
  // belongs to the continuous bed of lime between two faces.
  let reliefAxis=mix(vec2f(sign(scan.z)*.791,.818),vec2f(2.25,-2.1)*scan.zw,pointed);
  var pair=(norm.xy-.5)*reliefAxis*(1.-(.87+.13*pointed)*max(core,fix*bed))
           +side*vec2f(.237,.392)*chip;
  // A fresh repair has a low rounded lip. Eroded lime exposes
  // a steeper cheek, with a broken shoulder on porous clay.
  let flank=close*shoulder*
            (1.-smoothstep(.00042,.0034+.25*cutWidth,abs(edge-(width0+.0011*rise))));
  pair+=sign(cell-.5)*weights*flank*max(.014,.026+.399*rise+.148*grit+.093*small+.32*flake);
  let pressed=clamp(joint/width0+.32*grit,-1.,1.)*(1.-.395*fix);
  pair-=weights*(pressed*core*close*(.074+.218*mitre+.552*rise));
  // Some stretchers are vitrified and quiet. Others have an open,
  // pitted body. Keep the distribution fixed to the piece as it moves.
  let surface=close*smoothstep(.003,.011,margin);
  let voids=smoothstep(.228,.851,fract(seed*37.31)+.44*(.54-norm.z)+.43*grit+.31*g);
  let porosity=mix(.23,.181+.612*voids,surface);
  // One bed of fine grit flows through the lime and across head
  // joints. It gets a different finish from the fired clay. Keep
  // its wavelength continuous, including exactly on the seam.
  let freq=736.;
  var sand=0.;var pits=0.;var quartz=0.;
  if(px*freq<1.78){
   let fine=clayFines((grainUV+rimShift)*.847+vec2f(.0023*small,.0018*grit),px,freq);
   sand=fine.x;
   // Dark inclusions occur on the broken, low parts of the
   // survey. Small bright mineral faces remain in the fired crust.
   let pore=-sand-.127*small+surface*.214*(.61-norm.z);
   pits=smoothstep(.309-.077*porosity,.437-.052*porosity,pore)*(.254+.714*porosity);
   let rim=1.-smoothstep(.028,.187,abs(pore-.246));
   quartz=smoothstep(.342,.459,sand+.151*small+.082*grit)*(.48+.52*porosity);
   pair-=fine.yz*(.069+(.083+.487*rim)*porosity+.171*core);
   let horizon=dot(fine.yz,across);
   clayGain*=vec2f(1.-.722*pits*smoothstep(-.06,.39,horizon+.393-.39*beam),1.-.451*pits);
  }
  // The grain follows one broken edge. Keep the local rake as the
  // scanned face changes to the adjacent stretcher at the turn.
  let loss=max(0.,worn.y)*(1.-core);
  pair.x*=1.-.91*bevel;
  pair.y=pair.y*(1.-.82*bevel)+loss*(.49*small+.32*sand);
  n=normalize(geo+tangent*pair.x+up*pair.y);
  // Rough diffuse scattering varies with the angle between sun
  // and observer. Across the roll both faces share the same normal.
  var wideNormal=geo;
  if(bevel>0.){wideNormal=normalize(mix(geo,n,bevel));}
  let litSide=dot(wideNormal,cityFxSun.xyz);let seenSide=dot(wideNormal,view);
  let retro=max(0.,dot(cityFxSun.xyz,view)-litSide*seenSide)/max(.205,max(seenSide,litSide));
  clayGain.x*=mix(1.,.802+.318*min(2.84,retro),close);
  if(returnFace){
   // The two exposed strips of a thick pier can face opposite ways.
   // Across a flush cap the same source wall stays behind the return.
   let facing=(stockMarks>>2u)&3u;
   let end=uv.x-.5*(bay.x+bay.y);
   let toward=select(select(-1.,1.,facing==2u),clamp(end*70.,-1.,1.),facing==3u);
   let depthToEnd=select(uv.x-bay.x,bay.y-uv.x,toward>0.);
   let cone=(1.-smoothstep(.124,.318,depthToEnd))*(1.-bevel);
   // The first moving pose can still be flush. Fade the local
   // exchange by actual separation from the original wall.
   let attached=1.-smoothstep(.0001,.0169,dot(p-q,p-q));
   wallReturn=tangent*(toward*cone*attached*near);
  }
  let value=dot(alba,vec3f(.299,.587,.114));
  // The scan carries red pigment in each fired face. Its pale lime
  // bed stays neutral on both buff and clinker walls. Vary the firing
  // by the original 18 x 6 cell bond, including detached fragments.
  let clinker=m==26u;
  let kiln=(fract(seed*71.91)-.5)*(1.-smoothstep(.022,.083,px));
  let baked=1.-.49*smoothstep(.366,.49,kiln);
  let buff=value*mix(vec3f(1.51,1.303,1.072),(vec3f(2.92,1.894,1.091)+vec3f(.23,.51,.535)*kiln)*baked,fired);
  // Scanned occlusion already shades the bed. Lift the deepest lime
  // to a chalk grey and vary the firing across individual dark bricks.
  let lime=value*.676+.031+.021*g;
  let oxide=mix(lime*vec3f(1.069,1.,.911),alba*vec3f(.664,.817,.844)*(1.+.194*kiln),fired);
  // Iron mottling lives inside a firing batch. Broad iron staining
  // and the smaller flecks of under-fired ochre cross each other.
  let batch=clamp(.537+.419*kiln-.616*g+.857*(broad-.5)+.773*grit,0.,1.);
  let rose=alba*vec3f(.474,.631,.784);
  let gold=value*vec3f(1.119,.707,.33);
  let mineral=mix(rose,gold,batch)*(.786+.203*g-.258*grit+.25*small);
  // At distance each footprint already contains clay and lime.
  // Match its energy to the area average of the separately lit
  // surfaces, rather than brightening the wall as its bed vanishes.
  let terra=mix(value*vec3f(.784,.704,.596),mix(alba*vec3f(.509,.69,.534),mineral,pointed),fired);
  color=select(select(buff,oxide,clinker),terra,m==7u);
  color*=select(.896,.825,m==7u)+.337*broad+.142*g+.144*grit+.105*small+.361*kiln*fired;
  let repoint=fix*max(bed,.77*(1.-fired));
  let grout=select(vec3f(.302,.268,.221),vec3f(.438,.378,.293),m==25u);
  let dust=grout*(.858+.39*grit+.282*small+.184*broad)*(1.-pointed*(.342-.159*fix));
  // Pale lime dragged onto the brick by a trowel, especially at
  // a repaired head. The faint deposit lies outside the recess.
  let drag=flank*smoothstep(.02,.49,small+.25*grit+.17*fix);
  let film=max(max(.84*repoint,core),.49*drag);
  color=mix(color,dust,film)*(1.-core*(.146-.171*grit));
  // The crushed clay under the arris belongs to the same brick on
  // both planes. A change of scan direction cannot split its colour.
  // Use the measured stock mean for the fracture. The same wall
  // grain wraps both planes, unlike their independent firing IDs.
  let firedMean=select(select(vec3f(.122,.068,.036),vec3f(.448,.291,.168),m==25u),
                       vec3f(.203,.086,.053),clinker);
  let body=firedMean*(.956+.352*grit+.372*small+.173*g+.226*(broad-.5));
  let rubble=paint.rgb*vec3f(1.36,1.27,1.17)*(.815+.473*grit+.69*small);
  color=mix(color,mix(rubble,body,close),max(.86*chip,bevel*(1.-core)));
  color*=1.-.308*lip;
  color*=vec3f(1.)-vec3f(.883,.962,1.053)*masonryRun(q,axis,g,broad,grit,px);
  if(px*freq<1.78){
   color*=1.+(.171+.218*porosity+.421*core)*sand-.441*pits;
   color=mix(color,vec3f(.422,.393,.336),quartz*(.286+.264*fired));
  }
  // Small quartz faces are exposed to the real sun and sky. They
  // disappear together with the grain as the footprint broadens.
  // Vitrified faces polish more readily than their open neighbours.
  // Reuse the same pore field and leave the continuous lime bed alone.
  rough=clamp(.876-.18*(norm.z-.46)-.056*small+.16*surface*(voids-.5)+.074*max(max(chip,repoint),loss)
              +.064*pits-.484*quartz,.371,1.);
 }else if(grain>0.&&!courtMetal){
  var qtex=uv/period+vec2f(.047,.321);
  if(!curved&&!renderCoat&&(m==28u||m==51u)&&axis!=1u&&!fresh){
   // A continuous geological drift moves the large inclusions off
   // the scan's repeat grid. An impact cannot introduce a new seam.
   qtex+=vec2f(.129*broad+.02*g,.157*broad-.019*g);
  }
  let a=textureSampleGrad(patinaMap,repeatSampler,qtex,surf,du/period,dv/period).rgb;
  let r=textureSampleGrad(reliefMap,repeatSampler,qtex,surf,du/period,dv/period).rgb;
  // Calibrate from a known neutral patch on the last normal layer.
  let encoded=textureLoad(reliefMap,vec2i(4,4),7,0).r<.35;
  let decode=pow(select(a,max(r,vec3f(.0001)),encoded),vec3f(select(2.2,1./2.4,encoded)));
  let normalR=select(r,1.055*decode-.055,encoded);
  let patina=select(decode,a,encoded)*3.14;
  let signT=select(-1.,1.,du.x*dv.y-du.y*dv.x>0.);
  let vx=tu*dv.y-tv*du.y;let vy=tv*du.x-tu*dv.x;
  let T=vx*inverseSqrt(dot(vx,vx)+1e-24)*signT;
  let B=vy*inverseSqrt(dot(vy,vy)+1e-24)*signT;
  let xy=(normalR.xy*2.-1.)*relief;
  var bump=vec2f(xy.x,-xy.y);
  if(rupture&&px<.016){
   // A section through crushed basalt, quartz and entrapped air.
   // Warp the stone centres by the scanned matrix. A ground-down
   // chip catches at its edge, a cavity turns the slope inward.
   let cell=mat2x2f(vec2f(.79,.613),vec2f(-.613,.79));
   let xy=cell*uv*39.7+vec2f(.331*grit+.109*g,.499*g+.215*grit)+.131*bump;
   let seed=cityFxHash(floor(xy));
   let ids=fract(seed*vec3f(773.457,213.11,397.348));
   let r=fract(xy)-.5-.209*(ids.xy-.5);
   let face=vec2f(r.x+(ids.z-.5)*.508*r.y,r.y*(.923+.429*ids.y));
   let d=max(.848*length(face),max(abs(face.x),abs(face.y)));
   let voided=seed<.116;
   let radius=select(.217+.153*ids.x,.079+.065*ids.x,voided);
   let w=.024+px*18.5;
   let resolve=1.-smoothstep(.0027,.016,px);
   let stone=(1.-smoothstep(radius-w,radius+w,d))*resolve;
   let edge=(1.-smoothstep(.003,.081+w,abs(d-radius)))*resolve;
   let stoneTint=mix(vec3f(.291,.331,.394),vec3f(1.42,1.267,1.054),smoothstep(.194,.854,seed));
   aggregate=mix(vec3f(1.),select(stoneTint,vec3f(.074,.062,.053),voided),stone);
   aggregate*=1.-.285*edge;
   bump=bump*(1.-.57*stone)+transpose(cell)*r*edge*select(1.79,-3.87,voided);
  }
  if(!curved&&!renderCoat&&(m==28u||m==51u)&&axis!=1u&&!fresh&&bay.y>bay.x&&px<.034){
   // Actual dressed edges take the bevel, in the unrotated frame.
   // Stop before a hard edge would shimmer at less than a pixel.
   let edge=min(uv-bay.xz,bay.yw-uv);
   let lip=clamp((.0072-edge)/(.0061+px*.69),vec2f(0.),vec2f(1.));
   let side=sign(uv-(bay.xz+bay.yw)*.5);
   bump+=side*lip*.414*(1.-smoothstep(.005,.025,px));
  }
  if(renderCoat&&m==41u&&axis!=1u&&!fresh&&bay.w>bay.z){
   // Rounded plaster arrises run along the actual top and bottom of
   // the profile. Do not catch the internal joints of its curved plan.
   let d=vec2f(q.y-bay.z,bay.w-q.y);
   let roll=clamp((.018-d)/(.015+.81*px),vec2f(0.),vec2f(1.));
   bump.y+=(roll.y-roll.x)*2.79*relief;
  }
  n=normalize(geo+T*bump.x+B*bump.y);
  raw=mix(vec3f(1.),clamp(patina,vec3f(.107),vec3f(2.5)),grain);
  carryRough=(normalR.z-.527)*select(.45,grain*.76,renderCoat);
 }

 // Track, brick and freshly cut faces take precedence.
 var surfaceMode=u32(recipe.x)>>3u;
 surfaceMode=select(surfaceMode,3u,!miami&&!curved&&!rolled&&railStock(q,m));
 surfaceMode=select(surfaceMode,2u,brick);
 surfaceMode=select(surfaceMode,1u,curved&&!terrazzo&&(m==5u||m==6u||m==20u||m==21u||m==27u||m==28u||m==45u||m==51u));
 surfaceMode=select(surfaceMode,27u,rupture);
 surfaceMode=select(surfaceMode,28u,(marks&0x80017e0u)==0x8000680u&&(m==38u||m==39u));
 // Fitted linen carries a physical face code for the sewn top, loose
 // skirt, piping, underside and padding. It turns with torn furniture.
 let beachLinen=miami&&resortWeave(marks);
 if(canvas||beachLinen){surfaceMode=29u;}
 if(miami&&(marks&0x80017f8u)==0x8000650u){surfaceMode=30u;}
 switch surfaceMode{
 case 1u:{
  let weather=cloudN(uv*11.3+g);
  let mineral=cloudN(uv*vec2f(17.2,92.1)+weather*2.185);
  let band=cloudN(uv*18.76+mineral*.43);
  let silt=grainAt(uv,628.,px);
  let trace=abs(mineral-.42+.15*band);
  color*=.862+.314*band+.126*(weather-.5)+.302*silt+.184*small-.17*(1.-smoothstep(.0,.044,trace));
  rough=clamp(paint.w+silt*.16-grit*.13,.08,.99);
 }
 case 2u:{
  if(!fresh&&axis!=1u&&textureDimensions(firedClay,0).x<=32u){
   // The scanned layers arrive independently on a cold connection.
   // Keep the matching brick bond visible while they are in flight.
   let v=course(uv,.225,.075,1.,.0048,px);
   let face=color*(.82+.31*broad+g*.25+grit*.15+small*.17+(v.y-.5)*.46);
   color=mix(vec3f(.36,.316,.262)*(.76+.32*g+grit*.11),face,v.x);
  }else if(fresh||axis==1u){
   // The interior of a sliced brick is porous clay. Only its real
   // horizontal mortar layer continues through the depth of the cut.
   let ridge=abs(fract(q.y/.075+.5)-.5)*.075;
   let seam=1.-smoothstep(.0034-px*.41,.0053+px*.49,ridge+.0012*grit);
   // The fracture crosses the cortex and the head joints. Sample
   // a continuous three-dimensional grain so adjacent steps don't
   // each get a new texture projection or a false bevel.
   let st=q.xy+vec2f(.736*q.z,-.923*q.z);
   let grainy=grainAt(st,694.,px);
   let clay=grainAt(st,133.,px);
   let chunk=grainAt(st,27.,px);
   let red=select(color*vec3f(1.81,1.686,1.392),color*vec3f(1.14,1.03,.874),m==25u);
   let lime=vec3f(.422,.366,.31);
   let pits=smoothstep(.20,.4,-grainy+.21*clay);
   let sand=smoothstep(.256,.417,clay+.35*grainy);
   color=mix(mix(red,lime,sand*.46),lime,seam*.84)*(.986+.324*chunk+.37*clay+.48*grainy-.37*pits);
   raw=mix(vec3f(1.),raw,.35);
   rough=.939;
  }
 }
 case 3u:{
  let plate=rivetedPlate(q,m,axis,geo,view,color,n,du,dv,tu,tv,px,small,grit,broad);
  color=plate[0];n=plate[1];rough=plate[2].x;
 }
 case 4u:{
  let seed=cityFxHash(floor(q.xz*.25));
  let uvw=fract(q.xz*.25);
  let joint=min(min(uvw.x,1.-uvw.x),min(uvw.y,1.-uvw.y))*4.;
  let chipped=(1.-smoothstep(.007,.028+px*.3+small*.018,joint))*(1.-smoothstep(.055,.19,px));
  let traffic=cloudN(q.xz*vec2f(.014,.333)+.21*g);
  let dirt=cloudN(q.xz*.103+vec2f(.528,13.65));
  let rust=smoothstep(.43,.81,dirt+small*.129);
  let stain=1.-.22*traffic-.226*rust-.281*chipped;
  color=vec3f(.348,.333,.302)*(.94+.086*seed+.11*g+.082*small+.13*grit)*stain;
  color*=mix(vec3f(1.),vec3f(.931,.855,.723),rust);
  puddle=.53*smoothstep(.753,.914,.5*dirt+.33*traffic+.17*broad);
  rough=.831-.55*puddle;
 }
 case 5u:{
  // Narrow mouldings are cut in one piece. Wider ashlar has a bed
  // joint, a weathered underside and a clean arris toward the sun.
  // A contour left after a blast has no box limits. Its face
  // keeps the original stone bond, without a bevel on every cut.
  let edge=select(vec4f(1.),vec4f(uv-bay.xz,bay.yw-uv),bay.y>bay.x);
  let span=edge.xy+edge.zw;
  let dressed=smoothstep(.184,.305,min(span.x,span.y));
  let gap=min(edge.xy,edge.zw);
  let joint=course(uv,1.1375,.3875,1.,.0046,px);
  let y=fract(uv.y/.3875)*.3875;
  let foot=mix(edge.y,min(y,edge.y),dressed);
  let shade=(1.-smoothstep(.002,.058+px*.35,edge.w))*smoothstep(.04,.18,span.y);
  let rim=(1.-smoothstep(.0001,.008+px*.53,min(gap.x,gap.y)))*(1.-smoothstep(.022,.067,px));
  // Rain follows the same paths down multiple courses, depositing
  // iron at the foot of each block. Broad lime bleaches in the dry.
  let streak=cloudN(uv*vec2f(5.21,.229)+.071*g);
  let damp=smoothstep(.37,.84,streak-.214*g+.108*grit);
  let dark=(.17+.83*broad)*damp;
  let stain=(1.-smoothstep(.001,.11+px*.5,foot))*(.13+.87*damp);
  let ochre=.23*broad+.51*streak+.26*stain;
  let block=.716+.203*broad+.132*grit+.089*small+.251*(joint.y-.5)*dressed;
  color*=mix(vec3f(.907,.889,.863),vec3f(1.077,.906,.682),ochre);
  // Vary the tooling and patching of individual stone joints.
  // The most exposed corner of a weathered course loses its arris.
  let local=fract(uv/vec2f(1.1375,.3875)+vec2f(fract(floor(uv.y/.3875)*.5),0.));
  let side=sign(fract(joint.y*vec2f(9.37,21.43))-.5);
  let corner=(.5-side*(local-.5))*vec2f(1.1375,.3875);
  let notch=(joint.y-.631)*.142-dot(corner,vec2f(.451,1.))+.017*grit+.01*small;
  let w=.003+.48*px;
  let chip=smoothstep(-w,w,notch)*dressed*(1.-smoothstep(.031,.089,px));
  let fix=smoothstep(.601,.787,.812-.66*broad+.194*g+.113*grit);
  let mortar=fix*(1.-smoothstep(.008-w,.008+w,joint.z))*dressed*(1.-smoothstep(.032,.084,px));
  let drip=masonryRun(q,axis,streak-.5,broad,grit,px);
  color*=block*(1.-.219*dark-.298*stain)*(1.-.487*shade+.122*rim);
  color*=mix(1.,.493+.507*joint.x,dressed);
  color=mix(color,vec3f(.493,.437,.358)*(.923+.417*grit+.214*small),mortar*.84);
  color=mix(color,paint.rgb*(.362+.37*grit+.18*small),chip*.93);
  color*=1.-drip*.72;
  rough=clamp(.703+.094*g+.137*stain+.07*dark-.096*rim+.13*max(chip,mortar),.54,.94);
 }
 case 6u:{
  // Broken stone and the top of a sill show the pale grain of the
  // same stock. Neither has a grid of false joints across its depth.
  let mineral=select(.864,1.023,fresh)+.145*g+.136*grit+.214*small;
  color*=mineral*vec3f(.983,.941,.871);
  rough=select(.705,.922,fresh);
 }
 case 7u:{
  if(terrazzo){
   // Three grades in a single pour. Use the same fine and medium
   // mineral fields as the binder. The large chips are irregular
   // off-centre splits, aligned to a different axis from either one.
   let cloud=.62*grit+.38*g;
   let ivory=vec3f(.605,.542,.454)*(.958+.098*broad+.077*g+.059*grit+.138*small);
   let dust=smoothstep(.215,.416,small-.188*cloud);
   let shell=smoothstep(.193,.326,cloud+.55*small);
   color=ivory+vec3f(.153,.148,.127)*shell-vec3f(.206,.173,.139)*dust;
   // Broken limestone and shell chips in the swimming gallery are
   // twice the size of the finer mix on counters and in street lobbies.
   let scale=select(1.,.5,sail);
   let width=px*scale;
   if(sail){
    color*=vec3f(.689,.653,.617)*(.896+.189*broad+.12*cloud);
   }
   rough=.192+.038*grit+.033*small+.013*shell;
   if(m==21u&&!fresh&&axis==1u&&abs(q.y-.15)<.00072&&abs(q.x-28.)<7.201&&abs(q.z+3.)<9.251){
    let floor=solanaInlay(q.xz,.5*(abs(qu.xz)+abs(qv.xz)),color,cloud+.33*small);
    color=floor.color;rough=floor.rough;
   }else if(width<.014){
    // No separate sample or second noise lookup. The centroid stays
    // inside its hull and the cutter slopes alternate either way.
    let cell=mat2x2f(vec2f(31.73,-17.21),vec2f(17.21,31.73))*(uv*scale)+
             vec2f(.47*grit-.34*g,.41*grit+.24*g);
    let seed=cityFxHash(floor(cell));
    let f=fract(seed*vec4f(71.93,142.71,31.04,53.03));
    let size=.054+.175*f.z;
    let r=fract(cell)-.5+(.66-1.6*size)*(f.xy-.5);
    let d=vec2f(r.x+(f.w-.5)*r.y,r.y*(.82+.75*f.x));
    let edge=max(max(abs(d.x),abs(d.y)),abs(.77*d.x+.921*d.y)+.24*d.x)-size;
    let w=.008+width*19.2;
    let chip=(1.-smoothstep(-w,w,edge))*(1.-smoothstep(.003,.014,width));
    let amber=mix(vec3f(.341,.206,.137),vec3f(.878,.817,.706),smoothstep(.17,.69,seed));
    let stone=select(amber,vec3f(.136,.144,.147),seed<.106);
    color=mix(color,stone*(1.+.23*small),chip);
   }
   if(sail){
    let floor=sailInlay(q.xz,.5*(abs(qu.xz)+abs(qv.xz)),m==28u,color,cloud+.33*small);
    color=floor.color;rough=floor.rough;
    lacquerF0=mix(vec3f(.048),vec3f(.517,.311,.108),floor.alloy);
   }
   break;
  }
  if(renderCoat){
   if(finish==7u){
    color=stripEnamel(q.z,m==41u)*(.986+.068*grit);
    rough=.293+.036*small;
    break;
   }
   // The lime loses pigment in broad patches. Pinholes share the
   // measured grain, so a fresh sandy surface shows no mortar grid.
   let trim=m==41u;
   let pit=smoothstep(.173,.418,-small+.27*grit);
   let chalk=.143*(broad-.5)+.114*g+.152*grit+.208*small-.194*pit;
   color=paint.rgb*promenadePigment(m)*(1.+select(1.,.54,trim)*chalk);
   rough=select(.706,.563,trim)+.115*pit+.103*grit;
   if(profile&&!trim&&axis!=1u&&q.x>35.19&&q.x<36.27&&q.y>3.524){
    // The formed spandrel continues across the slab. Its only drip
    // edge is the bronze sill 562.5 mm above the finished floor.
    let drop=fract((.7125-q.y)/3.6)*3.6;
    color*=1.-(.19+.12*g+.09*grit)*(1.-smoothstep(.004,.206,drop));
   }else if(!trim&&!fresh&&axis!=1u&&bay.w-bay.z>.149){
    // Shelter just below a real sill or soffit and salt carried up
    // from the pavement. Neither effect repeats across a large wall.
    let head=1.-smoothstep(.006,.172+.065*g,bay.w-q.y);
    let salt=1.-smoothstep(.182,.783+.227*g,q.y);
    color*=1.-(.154*head+.163*salt)*(.926+.263*g+.37*grit);
   }
   if(q.x>35.16&&q.x<37.73&&q.y<3.42){displayLamp=2.16;}
   break;
  }
  // A continuous lime render. Powdery patches catch more light;
  // where a thin coat has worn away the sandy undercoat is visible.
  let exterior=m==27u;
  if(miami&&m==27u){
   // A pale oxide wash. Both the pink ground and the thin cream top
   // coat remain visible on the sunward face after the air warms it.
   color*=vec3f(.746,.943,1.187);
  }
  let trowel=cloudN(uv*vec2f(2.4,8.9)+.14*g);
  let wear=smoothstep(.616,.893,.44*broad+.56*trowel-.314*grit-.21*small);
  let sand=select(.27,.73,exterior)*wear;
  color*=mix(vec3f(1.014,.987,.962),vec3f(.632,.541,.469),sand);
  color*=.854+.225*broad+.127*trowel+.082*grit;
  if(miami){raw=mix(vec3f(1.),raw,.46);}
  rough=.825+.131*sand+.045*grit;
 }
 case 8u:{
  let paving=m==21u||m==45u;
  let w=select(1.38,1.525,paving);
  let h=select(.735,1.525,paving);
  let sidewalk=m==21u&&axis==1u&&q.y>.001&&q.y<=.166;
  let oceanWalk=miami&&m==21u&&q.x>=35.1&&q.x<=38.001&&abs(q.z+10.)<=156.001&&q.y>=-.0001&&q.y<.151;
  if(oceanWalk&&axis==0u&&q.x>37.999){
   let foot=max(vec2f(.001),.53*(abs(du)+abs(dv)));
   color=atlanticKerb(color,q,axis,foot,g,grit,small);
   rough=.624;break;
  }
  let municipal=district==2.&&(m==20u||m==21u)&&q.y>=-.0002&&q.y<=.1505&&
    q.z>= -64.&&abs(q.x)<=78.&&(q.z<=64.||q.z>=71.||abs(q.x)>72.);
  var v=vec3f(0.);var kerb=0.;
  if(municipal){
   // Sample the intact plan, including on the vertical front of a
   // granite block. The cut bottom of a lifted flag has no saw lines.
   if((axis!=1u&&m==21u)||(axis==1u&&q.y<.1495&&!profile)||q.y<.0005){
    color*=.799+.173*g+.231*grit;rough=.872;break;
   }
   let foot=max(vec2f(.001),.53*(abs(qu.xz)+abs(qv.xz)));
   let pour=walkPour(q,foot,m==20u,false,.73*grit+.44*g);
   kerb=pour.w;v=pour.xyz;
  }else if(sidewalk){v=walkJoints(uv,du,dv);}
  else{v=course(uv,w,h,select(1.,0.,paving||m==6u),select(.0035,.0074,paving),px);}
  // Integrate out high-frequency water tracks and aggregate once a
  // pixel spans their width. Keep broad drainage paths on distant pours.
  let farStone=bayLight&&px>=.089;
  var leak=.43*g;var powder=.0;
  if(municipal||(miami&&sidewalk)){
   // Use the colour of the pour and the existing aggregate sample.
   // Do not lay the wall drip pattern across horizontal slabs.
   powder=.54*grit+.64*(v.y-.5);
  }else if(!farStone){
   let fine=select(1.,1.-smoothstep(.036,.089,px),bayLight);
   leak=mix(leak,cloudN(uv*vec2f(8.31,.322))-.5,fine);
   powder=(cloudN(uv*4.15)-.5)*fine;
  }
  color*=.948+.132*broad+.105*(v.y-.5)+.13*g+.15*powder+.137*small+.107*grit+leak*.084;
  color*=mix(select(.624,.314,paving),1.,v.x);
  if(axis!=1u&&!municipal){
   // Water tracks and a narrow chiseled reveal below each stone.
   // The individual mineral faces are identified by the course,
   // independent of how many cuttable strips make up this wall.
   let edgeY=h*fract(uv.y/h);
   let wet=1.-smoothstep(.0,.181+px,edgeY);
   let variation=smoothstep(.24,.817,broad+.371*leak);
   let runoff=smoothstep(.168,.574,leak+.239*grit);
   let lichen=wet*variation*(.41+.59*runoff);
   color*=vec3f(1.)-vec3f(.242,.238,.259)*lichen;
   color*=mix(vec3f(.874,.884,.91),vec3f(1.03,1.008,.953),variation);
   color*=1.-.219*runoff*(.36+.64*wet);
   let topEdge=1.-smoothstep(.001,.019+px*.51,h-edgeY);
   let lip=1.-smoothstep(.001,.024+px*.49,edgeY);
   color*=1.+(.117*topEdge-.224*lip)*(1.-smoothstep(.041,.138,px));
   rough+=.067*lichen;
  }
  if(axis!=1u&&!municipal){
   color*=.84+.16*smoothstep(.13,1.125,q.y+g*.31);
   if(!bayLight||px<.059){
    let waterline=cloudN(vec2f(uv.x*17.1,uv.y*.72));
    let visible=select(1.,1.-smoothstep(.021,.059,px),bayLight);
    color*=1.-.115*smoothstep(.56,.86,waterline)*smoothstep(.28,.78,leak+.5)*visible;
   }
   if((bayLight||miami)&&!fresh){
    // Moss and wet mineral darkening follow the actual low-water
    // level at the feet of quay walls, piers and the headworks.
    let height=q.y+select(1.2,.84,miami)+.18*g+.08*grit;
    let wetFoot=1.-smoothstep(.045,.57,height);
    color*=mix(vec3f(1.),vec3f(.461,.554,.484),wetFoot);
    rough=mix(rough,.364,wetFoot);
   }
  }
  if(m==20u||m==21u){
   let marks=streetGrain(uv,px);
   var walked=smoothstep(.197,.798,.54*broad+.33*v.y+.18*g+.17*grit);
   var stain=v.z*(.483+.243*broad+.113*grit);
   if(municipal){
    // Shoes scour the through path. Unwashed silt is caught at its
    // sides and at the foot of live walls, pots and posts. The light
    // pass already measured the open fraction beside each contact.
    let open=ground.y;
    let pocket=1.-open;
    let path=1.-smoothstep(.23,1.13,abs(kerb-1.48+.217*g));
    let polish=path*open;
    let soil=clamp(.5+.87*g+.63*grit+.426*marks.g,0.,1.);
    let trapped=pocket*(.27+.72*soil);
    walked=.58*walked+.42*polish;
    stain=min(1.,v.z*(.454+.48*soil)+.64*trapped);
    color*=mix(vec3f(.906,.914,.911),vec3f(.629,.536,.413),trapped);
    rough+=.076*stain-.088*polish;
    if(axis!=1u&&m==20u){
     // Road spray leaves a dark foot, with a short pale drying edge.
     let rise=clamp(q.y*6.667+.191*g+.16*grit,0.,1.);
     color*=.61+.52*rise-.16*stain;
    }
   }else if(!sidewalk){
    stain=1.-smoothstep(.004,.075+px*.17,v.z+.036*grit);
   }
   color*=mix(vec3f(.723,.671,.612),vec3f(.967,.932,.891),walked)*(1.-.29*stain-.284*marks.r-.091*marks.g);
   let wet=smoothstep(.532,.823,broad+.18*g+.162*stain+.22*night+.061*small);
   if(axis==1u&&q.y<=.16&&q.y>.001){
    // The loading aisle and the station share the pavement. Work in
    // its original plane so a detached slab keeps the marks but a
    // broken face underneath stays bare. Reuse the sampled grit.
    if(sidewalk&&abs(q.y-.15)<.0006&&q.x>48.71&&q.x<62.9&&district==2.){
     let wear=smoothstep(.19,.85,.48+.34*g+.62*grit+.35*powder+.24*marks.r);
     if(abs(q.z-48.24)<3.53){
      // Two tyre widths match the runner plates in the shutter sill.
      // A second, fainter run turns off before the workbench.
      let approach=1.-smoothstep(48.71,52.07,q.x);
      let turn=smoothstep(53.44,59.63,q.x);
      let offset=q.z-48.24+.473*approach-.199*turn+.027*grit+.018*g;
      let along=smoothstep(48.71,49.41,q.x)*(1.-smoothstep(58.78,62.78,q.x));
      let aa=max(.004,.56*(abs(du.y)+abs(dv.y))+.061*(abs(du.x)+abs(dv.x)));
      let line=abs(offset)-.677;
      let wheel=.64*stripe(line,.055,aa)+.36*stripe(line,.111,aa);
      let turnoff=abs(offset+.237*approach+.624*turn-.083)-.672;
      let scrape=stripe(turnoff,.061,aa)*(1.-turn);
      let tyre=along*(.131+.572*wear)*max(wheel,.413*scrape);
      // Oxide and swarf gather below the two ends of the rack.
      let rack=length((q.xz-vec2f(51.55,45.86))*vec2f(1.5,.861));
      let oxide=(1.-smoothstep(.419,1.26,rack+.17*g+.214*grit))*(.23+.49*wear);
      color*=mix(vec3f(1.),vec3f(.629,.313,.122),oxide)*(1.-tyre);
      rough-=.19*tyre;
     }else if(abs(q.z-15.45)<4.1){
      // Foot traffic fans out to the ticket and parcel windows.
      let street=1.-smoothstep(49.54,52.72,q.x);
      let spread=abs(q.z-15.45+.151*g)-.821-street*1.112;
      let path=1.-smoothstep(.125,1.052,abs(spread+.117*grit));
      let foot=path*(1.-smoothstep(.88,3.23,abs(q.x-51.96)))*wear;
      color*=vec3f(1.)-vec3f(.352,.318,.283)*foot;
      rough-=.167*foot;
     }
    }
    var verge=1.-smoothstep(.021,1.15,abs(kerb));
    if(!municipal){verge=streetVerge(q.xz);}
    let wind=smoothstep(.173,.703,.621*walked+.346*stain+.151*g)*verge;
    // Curb grit settles in the joints. The crown of each slab dries
    // first. The rain pass below still wets the whole exposed walk.
    let splash=.075+.10*verge+.22*stain+.123*g+.14*grit+.16*marks.g;
    color*=vec3f(.979,1.012,1.065)*(1.-verge*splash);
    color=leafFall(color,marks,wind);
    puddle=(.079*night+.261*wet*(.65*stain+.35*verge))*(1.-marks.b*wind);
    if(oceanWalk&&sidewalk){
     // Pink aggregate with cream shell flecks. Slabs close to an awning
     // are drying. A thin film follows the actual joints to the kerb.
     let open=smoothstep(35.2,37.15,q.x+.35*g);
     let rain=smoothstep(.351,.693,broad+.16*powder+.18*stain+.126*g+.17*verge)*(.49+.51*open);
     let fleck=smoothstep(.273,.453,small+.28*grit-.11*powder);
     color*=vec3f(.996,.694,.604)*(1.-.302*rain);
     color+=vec3f(.154,.144,.131)*fleck*v.x;
     if(q.x>37.64){
      let foot=max(vec2f(.001),.53*(abs(du)+abs(dv)));
      color=atlanticKerb(color,q,axis,foot,g,grit,marks.g+small);
     }
     rough=mix(rough,.146,rain);
     n=normalize(mix(n,geo,.936*rain));
     carryRough*=1.-.774*rain;
     puddle=max(puddle,.94*rain*(1.-marks.b*wind));
     roadFilm=rain;
    }
   }
   color*=1.-.211*wet;rough-=.233*wet;
  }
 }
 case 9u:{
  // Warning pavers on the low side of each ramp. Integrate out the
  // truncated domes below a pixel so there is no shimmering grid.
  let ij=fract(q.xz/.061)-.5;
  let dist=length(ij);
  let resolvable=1.-smoothstep(.009,.042,px);
  let rim=smoothstep(.071,.168,dist)*(1.-smoothstep(.168,.235,dist))*resolvable;
  n=normalize(n+vec3f(ij.x,.01,ij.y)*(3.7*rim));
  color=vec3f(.664,.587,.461)*(.96+.119*small+.081*g-.25*rim);
  rough=.682;
 }
 case 10u:{
  let wear=streetGrain(uv,px);
  let top=axis==1u&&q.y>-.002;
  let shake=vec2f(.017*grit+.017*small,.031*grit+.012*small);
  let foot=max(vec2f(.001),.53*(abs(du)+abs(dv)));
  let isMeridian=district==2.;
  let isHollow=district==101.;
  var paving:StreetCourse;
  if(miami){
   paving=atlanticCourse(q.xz+shake,g,broad,grit,px,foot);
  }else if(isHollow){paving=sweetHollowRoad(q+vec3f(shake.x,0.,shake.y),g,broad);}
  else if(isMeridian&&max(abs(q.x),abs(q.z))>=64.){paving=outerCourse(q.xz,g,broad);}
  else{paving=boulevard(q.xz+shake,foot,g,broad);}
  let lane=paving.markings;
  let section=paving.aggregate;
  let gutter=1.-smoothstep(.021,.794,max(.0,lane.w));
  let gritT=clamp(raw.g-.72,-.49,.73);
  let crack=wear.r;
  var repair=vec2f(0.);
  if(isMeridian){repair=roadRepair(q.xz,foot,g,grit);}
  let drift=.38*broad+.62*section+.122*g;
  let age=smoothstep(.222,.776,drift);
  // Worn aggregate is greyer and lighter than the bitumen in a repair.
  // Keep the dark wheel paths continuous across slabs and paint.
  let stone=.978+.124*small+.143*grit+.118*g+.14*(broad-.5)+.13*(section-.5);
  let substrate=mix(select(vec3f(.057,.059,.061),vec3f(.113,.117,.124),miami),
                    select(vec3f(.132,.13,.125),vec3f(.211,.216,.222),miami),age);
  // Silt collects in the drain. A lighter mineral tide mark remains
  // where the shallow edge of the runoff dries on the shoulder.
  let sediment=curbSediment(lane.w,gutter,g,grit,px);
  color=substrate*max(.38,stone)*(.762+.238*lane.z)*(1.-.342*repair.x-sediment);
  let scab=wear.g*(.67+.33*lane.z);
  let split=max(crack,repair.y);
  let coat=avenueFace(q,axis);
  var paint=0.;
  if((coat||(coastRoad&&axis==1u&&abs(q.y)<.0007))&&max(lane.x,lane.y)>0.){
   let scatter=.263*g+.629*grit+.327*small+.438*(gritT-.28)-.851*scab-.24*repair.x;
   let ink=avenuePaint(paving,broad,scatter,split,px);
   paint=ink.a;
   color=mix(color,ink.rgb,paint);
  }
  // Thin dark marks from the front and rear tracks pass over the
  // paint and the granular shoulders of the saw-cut patch alike.
  var scuff=0.;
  if(isMeridian&&q.x>8.8&&q.z> -5.17&&q.x<14.203+px&&q.z<.443+px){
   let bend=length(q.xz-vec2f(8.44,-5.32));
   let skid=min(abs(bend-4.05),abs(bend-5.594));
   let corner=smoothstep(-5.17,-2.24,q.z)*smoothstep(8.8,10.23,q.x);
   scuff=(1.-smoothstep(.042,.169+px,skid))*corner*smoothstep(.17,.79,.47+g+.36*grit+.14*small);
  }
  color*=max(.125,1.-.667*split-.391*scuff-.139*scab);
  // Dark tar and wet paint share one reflecting plane. A thin
  // film scatters the scene, deep water produces a crisp reflection.
  var standing:f32;
  if(miami){
   // Raised chips interrupt the water over the measured low spots.
   standing=atlanticRain(lane,gutter,broad,g,grit)+.021*small-.143*(gritT-.28)+.039*crack+.154*night+.127*wetFilm();
  }else{
   let low=cloudN(uv*vec2f(.388,.29)+vec2f(5.75,-.61));
   let water=.497*low+.143*section+.267*broad+.166*g+.061*grit+.021*small-.089*gritT-.014;
   let trough=.053*(1.-lane.z)+.194*gutter;
   let runoff=select(0.,1.-smoothstep(.084,.962,abs(abs(q.z+29.125)-2.267+.427*g+.543*(section-.5))),isMeridian);
   standing=water+trough+.039*crack+.181*night+.207*runoff+.135*wetFilm();
  }
  let damp=select(0.,smoothstep(.49,.75,standing),top);
  let ridges=smoothstep(-.04,.29,.424*(section-.5)+.476*(broad-.5)-.173*g+.373*grit+.123*small+.287*gritT);
  // Filter a single shoreline across the footprint. Once the film
  // covers the grit, its surface becomes continuous above it.
  let feather=min(.019,.207*px);
  let depth=smoothstep(select(.659,.671,miami)-feather,select(.788,.774,miami)+feather,standing);
  let deep=depth*(1.-.647*ridges*(1.-select(.732,.896,miami)*depth));
  let stones=smoothstep(.109,.303,.764*small+.312*grit+.436*gritT);
  puddle=select(0.,select(.042,.031,miami)*damp*damp+.944*deep,top);
  // Hold the diffuse asphalt beneath the water. Washed aggregate
  // is visible most clearly on old, exposed sections of a course.
  let chips=select(vec3f(.021,.019,.016),vec3f(.042,.043,.044),miami);
  color+=chips*stones*(1.-paint*.86)*(1.-deep*.743)*(.42+.58*age);
  if(coat){color=avenueIron(color,q.xz,foot,grit);}
  color*=mix(vec3f(1.),vec3f(.648,.637,.619),damp)*(1.-.207*deep);
  if(miami){
   // A washed bituminous surface is darker than the exposed gravel.
   // Keep the original yellow and white pigment readable through it.
   color*=mix(vec3f(.878,.927,.977),vec3f(1.194),paint)*(1.-.063*damp);
  }
  raw=mix(vec3f(.981),raw,select(.731,.963,miami)-.293*deep);
  // The ordinary direct-sun lobe narrows into a glint as standing
  // water covers the normal and roughness of the coarse asphalt.
  rough=mix(.807-.146*paint-.173*split-.092*scuff,.467,damp);
  rough=mix(rough,.076,deep);
  carryRough*=1.-.87*deep;
  n=normalize(mix(n,geo,min(.996,.215*damp+.941*deep)));
  if(top){
   let surround=smoothstep(.393,.577,broad*.483+.187*g+.236*section+.694*gutter-.21*(1.-lane.z));
   color=leafFall(color,wear,surround*(.783+.217*gutter));
   puddle*=1.-wear.b*surround;
   roadFilm=damp*clamp((puddle-.014)*8.86,0.,1.);
  }
 }
 case 11u:{
  if(miami){
   let bark=coastPalmMaterial(q,px);
   color=bark.rgb;
   // The raised lip catches the real sun. Use the round stem's own
   // normal on detached pieces, including the fresh end of a cut.
   if((marks&2048u)==0u&&axis!=1u&&bark.w!=0.){
    n=normalize(n+vec3f(0.,bark.w,0.));
   }
   rough=.853+.087*g;
   break;
  }
  // Irregular plates, pale exposed crests and dark, damp fissures.
  // Anchor their grain to the wood so the pattern follows fallen boughs.
  let drift=cloudN(uv*vec2f(8.71,2.93));
  let ridge=cloudN(uv*vec2f(49.,4.8)+vec2f(drift*3.4,.0));
  let crack=1.-smoothstep(.18,.45,ridge);
  let detail=1.-smoothstep(.005,.031,px);
  let flakes=smoothstep(.53,.79,drift+.23*small);
  color=mix(color*.84,vec3f(.188,.16,.121),flakes*.83);
  color*=(.92+.28*g+small*.28+grit*.19+detail*(ridge*.32-.53*crack))*mix(.62,1.,smoothstep(.12,.83,q.y));
  rough=.85+.1*crack;
 }
 case 12u:{
  let st=select(uv.yx,uv,m==9u||axis==1u);
  let twist=cloudN(st*vec2f(1.43,7.45));
  let bands=sin(st.y*211.+twist*5.11+sin(st.x*1.3));
  let seam=course(st,2.1,.144,1.,.0025,px);
  color*=.83+twist*.31+small*.21+grit*.153+bands*.106*(1.-smoothstep(.009,.041,px))+.212*(seam.y-.5);
  color*=mix(.52,1.,seam.x);
  if(!miami&&m==8u&&q.y>=7.749&&q.y<=8.026&&abs(q.z+29.125)<1.764&&abs(q.x-2.)<90.01){
   let crossGrain=cloudN(q.zx*vec2f(.713,38.11)+g);
   let tie=cityFxHash(vec2f(floor((q.x-2.)*1.7),35.));
   let oil=1.-smoothstep(.07,.224,abs(abs(q.z+29.125)-.76)+.05*g);
   color*=vec3f(.214,.254,.329)*(.545+tie*.467+.61*crossGrain-.36*oil);
   rough=.68+.17*crossGrain-.183*oil;
  }else if(!miami&&m==8u&&q.y>=.57&&q.y<1.11&&abs(abs(q.x+11.)-4.7)<.27&&abs(q.z-85.)<1.17){
   // The two sets of seat boards weather differently. Follow the
   // timber, including its pale rubbed edge, on a detached board.
   let rubbed=smoothstep(.59,.91,twist+.21*grit)*smoothstep(.32,.91,geo.y);
   let oak=q.x< -11.;
   color*=mix(select(vec3f(.82,.886,.91),vec3f(1.64,1.81,1.89),oak),vec3f(1.92,2.29,2.63),rubbed);
   rough-=.21*rubbed;
  }
 }
 case 13u:{
  displayLamp=2.6;
 }
 case 14u:{
  // The low lamps point directly into the covered bins. Amplify only
  // the light from working fixtures. Broken lights leave no glow.
  displayLamp=4.;
  if(curved){
   // The peel already has round normals. Preserve the warm lamp glint
   // across the entire fruit instead of stamping a spot on each face.
   let citrus=m==31u||m==23u;
   let skin=mix(select(vec3f(.434,.023,.013),vec3f(.945,.263,.014),citrus),
    select(vec3f(.728,.073,.019),vec3f(.972,.493,.038),citrus),select(.31,.68,m==23u||m==38u)+g*.38+grit*.21);
   color=skin*(.916+.174*small+.089*grit+.15*n.y);
   rough=select(.357,.437,citrus);
  }else{
   let frag=2.*(vec2f(uv.x,q.y)-bay.xz)/max(vec2f(.0125),bay.yw-bay.xz)-1.;
   let rim=clamp(1.-dot(frag,frag)*.56,.15,1.);
   color*=(.52+.434*rim+.118*frag.y+.164*small);
   color+=vec3f(.17,.133,.086)*(1.-smoothstep(.06,.26,length(frag-vec2f(.29,.45))));
   rough=.618;
  }
 }
 case 15u:{
  if(finish==4u||finish==3u){
   // King Street. Work on the original cutting table, including for
   // loose remnants. The seam pitch follows the six panels per bay.
   let x=q.x+26.65;let down=2.925-q.y;
   let span=abs(fract(x/4.175+.5)-.5)*4.175;
   let pin=span-.10;
   let u=clamp(pin/1.9875,0.,1.);
   let belly=u*(2.-u);
   let aa=max(.0015,px*.58);
   let close=1.-smoothstep(.029,.092,px);
   let join=abs(fract(x*(6./4.175)+.5)-.5)*(4.175/6.);
   let seam=1.-smoothstep(.008-aa,.016+aa,join);
   // Runoff follows the warp. The short diagonal wrinkles fan out
   // from each fixing, then soften towards the free middle.
   let runoff=cloudN(vec2f(x*10.53+.17*g,down*1.34+.52));
   let stress=1.-smoothstep(.03,.83,abs(pin));
   let wave=sin((span-down*(.36+.32*stress))*33.2+runoff*2.21+g*2.86);
   let pull=(.092+.274*stress)*wave*close;
   let vx=tu*qv.y-tv*qu.y;
   let hand=select(-1.,1.,qu.x*qv.y>qu.y*qv.x);
   let along=select(-hand,hand,fract(x/4.175)<.5);
   n=normalize(n+vx*inverseSqrt(dot(vx,vx)+1e-20)*along*pull);
   let wash=clamp(.137+.235*broad+.226*g+.121*runoff-.169*down,0.,1.);
   color=mix(vec3f(.009,.049,.034),vec3f(.126,.262,.172),wash);
   color*=.946+.209*grit+.19*small+.62*pull-.29*seam*close;
   rough=.903;
   // Doubled fabric and a narrow faded line of binding follow the
   // slight droop between arms. Limit both to the apron, off the type.
   if(finish==4u&&axis==2u&&q.z> -35.806){
    let dist=down-.412-.067*belly;
    let band=1.-smoothstep(.012-aa,.027+aa,abs(dist));
    let thread=1.-smoothstep(.002-aa,.006+aa,abs(dist-.022));
    color*=1.-band*.36;
    color+=vec3f(.105,.116,.075)*thread*(.58+.49*runoff)*close;
    if(abs(pin)<.20&&down<.28){
     // Reinforcement patch and peened brass eye at the end of the
     // real outrigger. Dirt gathers under the head and on the stitch.
     let d=vec2f(pin,down-.0625);
     let pad=length(max(abs(d)-vec2f(.044,.033),vec2f(0.)));
     let rim=length(d);
     let facing=1.-smoothstep(.018-aa,.023+aa,pad);
     let stud=1.-smoothstep(.021-aa,.028+aa,rim);
     let brass=1.-smoothstep(.004-aa,.008+aa,abs(rim-.016));
     color*=1.-.42*facing*close;
     color=mix(color,vec3f(.023,.019,.014)+vec3f(.437,.261,.085)*brass,stud*close);
     rough-=.43*stud*close;
    }
   }
   break;
  }
  // Double-stitched fabric. The dye fades first on the pitched roof,
  // with darker runoff near panel seams and fine puckering at the hem.
  let line=abs(fract((uv.x+.417)*.958+.501)-.5);
  let edge=1.-smoothstep(.005,.016+px*.67,line);
  let wear=cloudN(uv*vec2f(13.43,.77)+vec2f(g*.052,.2));
  let seam=1.-smoothstep(.011,.022+px*.55,abs(line-.016));
  let crease=sin(uv.x*17.87+.88*grit+g*1.4);
  let slope=finish==6u;
  let stripe=select(0.,1.-smoothstep(.008,.017+px*.6,abs(q.y-2.45)),!slope);
  let fade=select(.085,.31,slope)+g*.128+.074*wear;
  color=mix(vec3f(.014,.076,.051),vec3f(.108,.219,.154),fade);
  color*=(.952+.284*grit+.26*small+.097*crease-.077*crease*crease);
  color*=1.-.31*edge+.165*seam-.34*stripe;
  rough=.881;
 }
 case 16u:{
  // Traditional cream sign paint on the front and scalloped valance.
  color=vec3f(1.61,.984,.449)*(.975+.074*g+.183*grit+.092*small);
  rough=.662;
 }
 case 17u:{
  // Long horizontal shutter joints average smoothly into the zinc.
  let t=fract(q.y/.0875);
  let aa=clamp(px/.0875,.007,1.);
  let rib=1.-smoothstep(.033-aa*.37,.049+aa*.55,min(t,1.-t));
  let roll=sin(t*6.283);
  let streak=cloudN(uv*vec2f(8.7,.47)+g*.157);
  let shape=mix(.902,.916+.156*roll-.57*rib,1.-smoothstep(.28,1.3,aa));
  color=vec3f(.24,.223,.209)*shape*(.859+.237*streak+.361*g+.153*grit+.143*small);
  rough=.522-.122*roll;
 }
 case 18u:{
  let slate=m==43u;
  let v=course(uv,select(.188,.24,slate),select(.276,.30,slate),1.,select(.007,.0055,slate),px);
  color*=mix(select(.4,.52,slate),1.,v.x)*(select(.81,.84,slate)+select(.32,.28,slate)*v.y+.14*g);
  if(slate){rough=clamp(paint.w+(v.y-.5)*.16+.09*grit,.46,.92);}
 }
 case 19u:{
  let rnd=cityFxHash(floor(q.xz*1.66)+floor(q.y*2.)*vec2f(73.,151.));
  let green=cityFxHash(floor(q.xz*4.)+floor(q.y*5.)*23.);
  color*=.58+green*.48+rnd*.56+small*.18;
  color=mix(color,vec3f(.044,.104,.027),.21);
  if(dot(n,cityFxSun.xyz)<0.){bright+=color*vec3f(.27,.41,.11);}
 }
 case 20u:{
  // Soft, closely spaced folds between the heavier physical pleats.
  // Use the material frame so the lining stays attached after a cut.
  // Broad gathered folds remain visible from the opposite kerb.
  // Their valleys are darker at the head where the cloth bunches.
  let crease=sin(uv.x*27.9+sin(uv.y*.72+uv.x*6.14)*.78);
  let depth=mix(.721,.806+.296*crease-.167*crease*crease,1.-smoothstep(.043,.126,px));
  color*=depth*(.58+.42*smoothstep(.025,.583,bay.w-uv.y));rough=.94;
 }
 case 21u:{
  if(miami&&!rolled&&finish<5u){
   let lens=hotelGlass(q,m);
   if(lens!=0u){
    color=select(vec3f(.532,.277,.091),vec3f(.217,.004,.001),lens==1u);
    rough=.184;
    if(lens==4u){color=vec3f(.042,.028,.029);}
    if(hotelPowered(p,marks)){bright=hotelGlow(lens,geo,px,night,q.z);}
    else{color*=.21;}
    break;
   }
  }
  if(!rolled&&((marks>>8u)&7u)>=5u){
   let dots=length(fract(uv*78.)-.5);
   let shade=mix(1.,.85+.27*(1.-smoothstep(.23,.48,dots)),1.-smoothstep(.004,.012,px));
   bright=signalColour(m,marks,q.y)*shade*max(.054,pow(max(.01,dot(n,view)),.39));
   color=vec3f(.009,.012,.014);rough=.161;
  }else{
   let filament=select(select(.184,.887,m==50u),.45,m>=52u);
   if(fixtureFed(marks)){bright=color*mix(vec3f(filament),select(vec3f(4.89,4.23,3.95),vec3f(6.,5.3,5.3),m>=52u),night);}
   if(m==18u&&!rolled&&(finish==4u||finish==3u)&&(marks&2048u)==0u){
    // Warm silk shades and opal glass on individually fed fittings.
    let torch=finish==3u&&district==2.&&abs(q.x+42.70625)<.057&&
      abs(abs(q.z-44.)-2.525)<.264&&abs(q.y-1.925)<.476;
    let across=abs((uv.x-bay.x)/max(.01,bay.y-bay.x)-.5);
    let centre=1.-smoothstep(.08,.55,across);
    color*=vec3f(.65,.459,.29);
    bright=mix(vec3f(2.76,.922,.129),vec3f(4.46,1.89,.395),night);
    if(!torch){bright*=.567+.576*centre+.037*grit;}
    if(finish==3u){
     // Integrate the pressed ribs across each pixel. They fade into
     // a continuous milk-glass diffuser when the lamp is far away.
     let vertical=select(bay.w-bay.z>bay.y-bay.x,axis!=1u,torch);
     let rib=select(uv.y,uv.x,vertical);
     let width=select(abs(du.y)+abs(dv.y),abs(du.x)+abs(dv.x),vertical);
     let groove=avenueBand(rib,.03125,.004,.5*width);
     bright*=vec3f(.895,1.077,1.681)*(1.052-.214*groove);
     if(torch){
      // Keep the diffuser centred on its original mount. A broken
      // sleeve exposes a dull edge, never another luminous face.
      let old=q.z>44.;
      let delta=vec3f(q.x+42.70625,q.y-select(1.98125,1.86875,old),
        abs(q.z-44.)-select(2.34375,2.69375,old));
      let halfSize=vec3f(.05625,.41875,.08125);
      let skin=!fresh&&abs(abs(delta[axis])-halfSize[axis])<.00045;
      let end=abs(delta.y+select(-.014,.026,old));
      let fade=1.-smoothstep(.142,.438,end);
      let bevel=1.-smoothstep(.025,.087,abs(select(delta.x,delta.z,axis==0u)));
      let sleeve=select(vec3f(.811,1.041,1.416),vec3f(.752,.561,.367),old);
      bright*=sleeve*(.184+.642*fade+.043*grit)*(.67+.33*bevel)*select(0.,1.,skin);
      color*=mix(vec3f(.491,.291,.133),vec3f(.954,.957,.914),fade);
      rough=.26+.079*groove;
     }
    }
   }
   if((m==52u||m==50u)&&finish==3u&&!rolled&&(marks&2048u)==0u){
    let width=max(.0125,bay.y-bay.x);let height=max(.0125,bay.w-bay.z);
    let offset=select((uv.x-bay.x)/width,(q.y-bay.z)/height,width>height);
    let core=mix(1.-smoothstep(.09,.478,abs(offset-.5)),.52,smoothstep(.002,.014,px));
    let tube=select(vec3f(2.68,.033,.009)+vec3f(2.1,.273,.069)*core,vec3f(.112,.348,1.62)*(.66+core*.548),m==50u);
    bright=tube*mix(1.,1.53,night);
   }
   // The banker's shade only exposes a narrow strip of warm light
   // underneath. A detached shade and a broken lamp stay dark.
   if(m==18u&&abs(q.x+39.89375)<.057&&abs(q.z-44.6625)<.164&&abs(q.y-1.6125)<.013){
    let tip=abs(q.z-44.6625);
    let wick=(1.-.66*smoothstep(.089,.1625,tip))*(1.+.12*grit);
    let intact=(marks&2048u)==0u&&(abs(q.y-1.6)<.00045||abs(q.x+39.8375)<.00045);
    bright=vec3f(2.67,1.39,.416)*wick*mix(1.,1.38,night)*select(0.,1.,intact);
    color*=vec3f(.823,.59,.267);rough=.227;
   }
   // The Lyric's lamps are addressed in the original canopy frame.
   // A torn diffuser keeps its bezel only along the surviving edges.
   if(q.x> -40.36&&q.x< -38.29&&abs(q.z-44.)<6.38&&q.y>3.37&&q.y<4.56){
    if((m==18u&&q.x> -38.388)||m==52u){
     // A short circuit can go dim together, while a tired lamp can
     // lose its filament and keep the same glass and brass socket.
     let top=q.y>4.;
     let lamp=clamp(round((50.1375-q.z)/.35),0.,35.);
     let along=50.1375-.35*lamp;
     let row=select(3.50625,4.49375,top);
     let lampGlass=lyricCircuit(lamp,top);
     let pearl=lampGlass.a;
     let aa=clamp(.56*px,.0006,.026);
     if(m==18u){
      let axial=q.x+38.3875;
      let glass=smoothstep(.037-aa,.037+aa,axial);
      let bead=pressLine(axial-.033,.0036,aa)+.57*pressLine(axial-.007,.0027,aa);
      let brass=vec3f(.054,.024,.009)+vec3f(.398,.211,.064)*bead*(.53+.47*pearl);
      // Distance from the eye ray to the wick inside this globe.
      // Its highlight moves behind the glass as the viewer passes.
      // Only the intact and stationary fitting has a live filament.
      let coil=vec3f(axial-.061,q.y-row,q.z-along);
      let ray=dot(coil,view);
      let r2=max(0.,dot(coil,coil)-ray*ray);
      // Spread the wick over a distant pixel without making more
      // light. The same inverse area scales its radius and energy.
      // The footprint perpendicular to the eye ray stays finite as
      // the surface turns away. A pearl sleeve spreads the same wick.
      let blur=min(.063,.75*max(length(cross(qu,view)),length(cross(qv,view))));
      let focus=1./(.000093+.000486*pearl+blur*blur);
      let edge=max(0.,1.-.4*r2*focus);
      let core=edge*edge;
      let halo=1./(1.+mix(6670.,1760.,pearl)*r2);
      let facing=max(0.,dot(n,view));
      // A pale reflection on the upper hemisphere, even on a dead
      // bulb. The warm source is much smaller than its envelope.
      let glint=smoothstep(.23,.76,2.*facing*n.y-view.y);
      let opal=vec3f(.089,.069,.044)*(.42+1.42*pearl)+vec3f(.119,.142,.171)*glint;
      let wick=mix(lampGlass.rgb,vec3f(1.,.86,.63)*lampGlass.r,.47);
      let flame=lampGlass.rgb*(.011+.052*pearl+(.193+.31*pearl)*halo)+wick*(.00096*focus*core*core);
      color=select(vec3f(.086,.059,.034),mix(brass,opal,glass),curved);
      bright=flame*glass*mix(1.,2.84,night)*select(0.,1.,curved&&(marks&2048u)==0u);
      rough=select(.54,mix(.36-.142*bead,.119+.196*pearl,glass),curved);
     }else{
      // A painted steel face with a rubbed fold, not a continuous
      // light source. Each working socket warms its own bit of metal.
      let band=abs(q.y-row);
      let fold=pressLine(band-.025,.00375,aa);
      let supply=min(1.68,bright.r);
      color=color*(.368+.137*broad+.083*grit)+vec3f(.107,.054,.023)*fold;
      bright=vec3f(0.);
      if(axis==0u&&abs(q.x+38.3875)<.00045){
       let seat=length(vec2f(along-q.z,band));
       let lip=pressLine(seat-.05,.0053,aa);
       let open=smoothstep(.043-aa,.054+aa,seat);
       let linked=bay.x<=along&&along<bay.y&&bay.z<=row&&row<bay.w&&(marks&2048u)==0u;
       let fall=(1.-smoothstep(.068,.175,seat))/(1.+87.*seat*seat);
       let wash=lampGlass.rgb*supply*(.861*fall*select(0.,1.,linked));
       color=mix(vec3f(.041,.018,.006)+vec3f(.391,.193,.043)*lip,color,open);
       bright=wash*(.13+.87*open);
       rough=.399-.178*lip;
      }
     }
    }else if(m==50u&&q.y<3.43){
     // Two long tubes behind ribbed glass, an inset gasket, and a
     // rolled metal return. Filter each edge in its own direction.
     let i=round((q.z-38.74375)/2.1);
     let u=abs(q.z-38.74375-2.1*i);let v=abs(q.x+39.60625);
     let edge=vec2f(.74375-v,.56875-u);
     let aa=clamp(.55*(abs(qu.xz)+abs(qv.xz)),vec2f(.001),vec2f(.079));
     let face=smoothstep(vec2f(.057)-aa,vec2f(.057)+aa,edge);
     let sheet=face.x*face.y*select(0.,1.,abs(q.y-3.375)<.001);
     let lip=pressLine(min(edge.x,edge.y)-.027,.01,select(aa.y,aa.x,edge.x<edge.y));
     let ballast=cityFxHash(vec2f(i+7.,11.));
     let tube=1.-smoothstep(.032,.261,abs(u-.236));
     let ribs=avenueBand(u,.021,.0021,aa.y);
     // One ageing tube in a twin fitting. The other still throws an
     // even band down the length of the pressed diffuser.
     let bank=select(1.,.595+.25*ballast,q.z<38.74375+2.1*i&&ballast<.267);
     let glow=(.457+.709*tube*bank+.059*grit-.13*ribs)*(1.-.44*smoothstep(.51,.72,v));
     let trim=vec3f(.043,.042,.038)+vec3f(.312,.284,.233)*lip;
     color=mix(trim,color*(.39+.37*glow),sheet);
     bright*=mix(vec3f(1.16,.933,.614),vec3f(.89,1.021,1.168),ballast)*glow*sheet*(.791+.39*ballast);
     rough=.36;
    }else if(m==50u&&q.x> -38.48&&q.y>3.73){
     // Six physical sheets. Locate the actual frame, never the new
     // bounds of a fragment. A saw cut exposes dull, unlit acrylic.
     if(axis==0u&&abs(q.x+38.425)<.00045){
      let z=q.z-44.;
      let slot=floor(z/2.1);
      let age=fract(.203+.618034*(slot+3.));
      let offset=z-2.1*(slot+.5);
      let seam=min(1.05-abs(offset),6.175-abs(z));
      let y=q.y-4.0625;
      let aa=max(.0008,.51*(abs(qu.z)+abs(qv.z)));
      let joint=pressLine(seam,.005,aa);
      let near=1.-smoothstep(.003,.071,seam);
      let rail=1.-smoothstep(.015,.124,.325-abs(y));
      // Warm varnish on old sheets and oxide caught behind the
      // lower lip. Two tubes fade into the gasket at either end.
      let film=clamp(.174+.41*age+.29*grit+.22*g+.115*small,0.,1.);
      let grime=film*(.137+.407*near+rail*select(.294,.541,y<0.));
      let tube=1.-smoothstep(.017,.198,abs(abs(y+.018*(age-.5))-.141));
      let end=1.-smoothstep(.62,1.079,abs(offset));
      let supply=(.663+.212*tube+.098*end)*(.737+.313*age+.045*broad);
      let wash=(1.-.537*joint-.174*near)*(1.-.31*rail)*(1.-.572*grime);
      let opal=mix(vec3f(.813,.92,1.07),vec3f(1.047,.894,.666),film);
      color*=opal*(.79+.14*end)*wash;
      bright*=opal*supply*wash*mix(1.032,.731,night);
      rough=.326+.215*grime+.079*near;
     }else{
      color*=vec3f(.438,.394,.321);
      bright=vec3f(0.);rough=.55;
     }
    }
   }else if(m==52u&&abs(q.x+40.44375)<.032&&q.y>4.89&&q.y<8.33&&abs(q.z-44.)<6.){
    let rank=round((abs(q.z-44.)-3.775)/.5375);
    let offset=abs(abs(q.z-44.)-3.775-.5375*rank);
    let core=1.-smoothstep(.006,.049+.27*px,offset);
    let end=min(8.3125-.43*rank-q.y,q.y-4.9);
    color*=.57+.47*core;
    bright*=vec3f(1.25,1.92,1.06)*(.29+.89*core)*(.5+.53*smoothstep(.01,.16,end));
   }
   if(m==52u&&abs(abs(q.x-2.)-89.06875)<.025&&abs(q.y-11.725)<.17&&abs(abs(q.z+29.125)-1.0125)<.17){
    // A pressed ruby lens with a rolled lip, dark gasket and
    // prismatic rings. Lose power when it leaves its bracket.
    let st=vec2f(abs(q.z+29.125)-1.0125,q.y-11.725);
    let r=length(st);let aa=max(.0007,px*.67);
    let lens=(1.-smoothstep(.14-aa,.14+aa,r))*select(0.,1.,axis==0u);
    let ridges=cos(r*471.)*(1.-smoothstep(.002,.014,px));
    let fil=1.-smoothstep(.012,.123,r);
    let wall=1.-smoothstep(.002,.008+aa,abs(r-.151));
    color=mix(vec3f(.007,.009,.01)+wall*.126,vec3f(.196,.006,.002),lens);
    rough=.154+.43*(1.-lens);
    bright=vec3f(2.18,.015,.003)*lens*(1.+.142*ridges+fil*.74)*mix(1.,1.45,night)*select(1.,0.,(marks&2048u)!=0u);
   }
   if(miami&&m==18u&&finish==0u&&fixtureFed(marks)){
    // Downlights, narrow shop lettering and the lobby's opal globes.
    // Keep the spill directional. The actual lamp list below controls
    // the reflected light and still follows the surviving fittings.
    let beam=.65+.35*abs(dot(n,view));
    bright+=vec3f(1.36,.694,.25)*beam*(1.-night);
   }
   if(!linePower(p)){bright=vec3f(0.);color*=.28;}
   color*=.76;
  }
 }
 case 22u:{
  if(miami&&finish==5u){
   color*=vec3f(.061,.104,.137);
   rough=.294;
   break;
  }
  color=pierSkin(finish)*(1.+small*.112+grit*.043+g*.087);
  // Weathering crosses several cassettes beneath a run of glazing.
  // The tight streak at each joint is integrated at its actual width below.
  let stain=cloudN(uv*vec2f(.421,.091)+.053*g);
  let runoff=smoothstep(.348,.874,stain)*(.364+.46*broad);
  color*=(.963+.132*broad-.422*runoff);
  rough=.614;
  // The pressed face rolls out at its lower lip. Anchor the mould to
  // the casting in material space, including on a torn-off sliver.
  if(axis!=1u&&finish==6u){
   let reg=cityFxPaint[195];
   let first=q.y<reg.x+reg.y*.5;
   let deck=reg.x+round((q.y-reg.x)/reg.y)*reg.y;
   let trim=select(reg.z,cityFxPaint[194].w,first);
   let t=clamp((q.y-deck+trim)/(reg.w+trim-reg.z),0.,1.);
   let v=tv*du.x-tu*dv.x;
   let up=v*inverseSqrt(dot(v,v)+1e-24)*select(-1.,1.,du.x*dv.y-du.y*dv.x>0.);
   // The broad face is nearly flat. Only the folded return catches
   // an upward-facing highlight, below the shadow of the window track.
   let curl=.107*(1.-2.*t)+.679*(1.-smoothstep(.031,.117,t));
   let foot=1.-smoothstep(.022,.086+.44*px,t);
   let rim=1.-smoothstep(.018,.105+.32*px,1.-t);
   color*=(1.006-.317*smoothstep(.54,1.,t))*(1.+.417*foot-.362*rim);
   color*=1.-.289*runoff*(.43+.57*t);
   // Curtain wall cassettes stop directly over a mullion. Resolve
   // the recessed neoprene seam at its real width and integrate it
   // along the horizontal direction only, even at grazing angles.
   let centreline=cityFxPaint[194].xy;
   let edge=select(sign(q.z-centreline.y),-sign(q.x-centreline.x),axis==0u);
   let across=select(q.x-centreline.x,q.z-centreline.y+11.625,axis==0u)-.03125*edge;
   let span=across/1.55;
   let strip=(fract(span+.5)-.5)*1.55;
   let width=max(.001,.51*length(vec2f(du.x,dv.x)));
   let joint=min(.011/width,clamp((.011+width-abs(strip))/(2.*width),0.,1.));
   let trimEdge=min(.007/width,clamp((.007+width-abs(strip-.021))/(2.*width),0.,1.));
   let casting=cityFxHash(vec2f(floor(span),deck+edge*37.));
   let frame=cityFxHash(vec2f(round(span),5.724));
   let seamDirt=(1.-smoothstep(.003,.114+width,abs(strip)))*(.42+.58*runoff);
   // The anodised finish ages from cool satin to a warmer bare metal.
   let patina=mix(vec3f(.727,.788,.841),vec3f(1.061,1.023,.934),.72*casting+.28*stain);
   // The joint is directly above the 62.5 mm mullion. Water from
   // that upright stains a widening trail below the folded drip.
   let track=abs(strip+(.044*g+.018*grit)*(1.-t));
   let wash=(1.-smoothstep(.026,.081+.16*(1.-t)+width,track))*t*(.31+.69*frame);
   color*=patina*(1.-.269*seamDirt-.672*joint+.255*trimEdge);
   color*=mix(vec3f(1.),vec3f(.594,.502,.403),wash);
   let inner=1.-smoothstep(.0,.058+width,abs(strip));
   let sideways=tu*dv.y-tv*du.y;
   let tangent=sideways*inverseSqrt(dot(sideways,sideways)+1.e-24)*select(-1.,1.,du.x*dv.y-du.y*dv.x>0.);
   // The slight bow between folds uses the original panel coordinate.
   // A sheared sliver retains that slope as the whole tower falls.
   let u=fract(span)*2.-1.;
   let dome=(casting-.453)*.119;
   let acrossSlope=sign(strip)*inner*.372*(1.-smoothstep(.012,.058,width))+dome*u*(4.*t*(1.-t));
   n=normalize(n+up*(curl+dome*(2.*t-1.)*(1.-u*u))+tangent*acrossSlope);
   let fold=1.-smoothstep(.012,.077+.57*px,min(t,1.-t));
   color*=1.-.271*fold;
   rough=.338+.203*t+.091*joint+.23*wash+.073*casting;
  }else if(axis!=1u&&finish==7u){
   // The standing seam is a narrow piece of metal over a painted
   // return. Integrate both across the same pixel even when the camera
   // misses the rib itself. The wider drip stain outlives the highlight.
   let reg=cityFxPaint[194];
   let along=select(q.x-reg.x-sign(q.z-reg.y)*.01875,q.z-reg.y+sign(q.x-reg.x)*.01875,axis==0u);
   let offset=abs(along-reg.z*round(along/reg.z));
   let width=max(.003,length(vec2f(du.x,dv.x)));
   let seal=clamp((.036+.5*width-offset)/width,0.,min(1.,.072/width));
   let dirty=1.-smoothstep(.018,.198+width*.56,offset);
   let casting=cityFxHash(vec2f(floor(along/reg.z),7.14));
   color*=(.955+.098*casting)*(1.-.523*seal-.121*dirty);
   color*=1.-.191*(1.-smoothstep(.02,.477,bay.w-q.y))*(.41+runoff);
  }
 }
 case 23u:{
  if(courtPool||spillway){
   // The pump feeds the top collar. A break through the standing
   // riser or loss of its supply stops the film at the source.
   var live=false;
   if((marks&2048u)==0u){
    let column=blockColumn(vec3f(-11.,1.3,85.)).x;
    live=(column&14u)==14u&&linePower(vec3f(-11.,.65,85.));
   }
   let centre=q.xz-vec2f(-11.,85.);
   let radius=length(centre);
   let rad=centre/max(.001,radius);
   let t=camera.time;
   if(courtPool){
    // Outgoing crests leave the foot, then meet the weaker return
    // from the rolled lip. Filter in the direction of travel so an
    // oblique view can still resolve the sides of the wake.
    let width=max(abs(dot(du,rad)),abs(dot(dv,rad)));
    let wave=sin((radius-.48)*24.-t*12.43+1.62*g);
    let back=sin((1.418-radius)*17.-t*9.6+.84*wave+2.1*grit);
    let jet=select(0.,1.,live)*(1.-smoothstep(.035,.145,width));
    let wash=1.-smoothstep(.482,.617+grit*.108,radius);
    let edge=smoothstep(1.37,1.418,radius);
    let slope=((.087+.046*wash)*wave-.042*back)*jet+.118*edge;
    let surf=rad*slope+vec2f(grit,g)*(.008+.037*jet);
    n=normalize(vec3f(surf.x,1.,surf.y));
    let foam=wash*jet*smoothstep(-.29,.57,grit+small+.38*wave);
    color=mix(vec3f(.032,.124,.133)*(.891+.22*grit+.142*wave*jet),vec3f(.46,.54,.515),foam);
    rough=.083+.144*foam+.057*edge;
    courtFilm=1.-.64*foam;
   }else{
    // The column is the oxidized bronze of the dry instrument. Water
    // collects in irregular vertical runs between the two turned lips.
    let edge=min(q.y-.842,2.005-q.y);
    let halfWidth=max(.0004,.5*max(abs(qu.y),abs(qv.y)));
    let lip=pressLine(min(abs(q.y-.808),abs(q.y-2.052)),.013,halfWidth);
    let chase=pressLine(edge-.024,.004,halfWidth);
    let barrel=smoothstep(-.003,.014,edge);
    let path=cloudN(centre*13.74+vec2f(5.61,-9.36))-.5;
    let oxide=.181+barrel*(.583+.34*path+.149*g)+.24*chase;
    let patina=agedBrass(geo,false,.053+.883*lip,oxide,grit);
    color=patina.base*(1.-.344*chase);
    lacquerF0=patina.spec;rough=patina.rough;
    // The long flank tapers just 4 mm in 1.163 m. Preserve the
    // rolled shoulders and recover a continuous slope on the flank.
    let flank=flightNormal(vec3f(rad.x,-.00344,rad.y),(marks>>13u)&8191u);
    geo=normalize(mix(geo,flank,barrel));n=geo;
    courtBlur=1.;
    if(live&&q.y>.81&&q.y<2.025){
     let age=sqrt(.20387*(2.025-q.y));
     let ripple=sin(32.4*(age-t)+7.23*path+.76*grit);
     let run=.72+.46*path;
     courtFilm=run*smoothstep(.81,.851,q.y)*(1.-smoothstep(2.,2.025,q.y))*(1.-smoothstep(.019,.063,px));
     let curl=.094*path+.021*grit;
     n=normalize(geo+courtFilm*vec3f(-rad.y*curl,.056*ripple+.017*grit,rad.x*curl));
     color*=1.-.23*courtFilm;
     rough=mix(rough,.247+.039*path,courtFilm);
    }
   }
  }else{
   let polish=.009+.067*pow(1.-max(.0,dot(n,view)),2.);
   color*=.945+small*.117+grit*.041+g*.039;
   color*=.72+.28*smoothstep(.134,.713,q.y+g*.037);
   color+=polish*vec3f(.316,.379,.459);
   rough=.213+.031*broad;
  }
  // The red span has marine enamel on plate steel. A rolled rim
  // catches the sky; a sheltered lower flange holds darker oxide.
  if(bayLight&&m==32u&&axis!=1u&&abs(q.x)<23.&&abs(q.z-36.)<5.6&&bay.y>bay.x&&!fresh){
   let below=max(0.,q.y-bay.z);
   let oxide=(1.-smoothstep(.008,.079+px*.33,below))*(.37+.52*broad+.17*g);
   color*=mix(vec3f(1.025,1.01,.97),vec3f(.61,.77,.68),oxide);
   rough+=.137*oxide+.087*(1.-broad);
   if(px<.037){
    let distanceToRim=min(uv-bay.xz,bay.yw-uv);
    let bevel=(vec2f(1.)-smoothstep(vec2f(0.),vec2f(.011+px*.4),distanceToRim))
      *sign(uv-(bay.xz+bay.yw)*.5)*(1.-smoothstep(.008,.037,px));
    let tangent=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),axis==0u);
    n=normalize(n+(tangent*bevel.x+vec3f(0.,bevel.y,0.))*.46);
   }
  }
 }
 case 24u:{
  let width=max(.00065,length(vec2f(du.y,dv.y)));
  let angle=cityFxHash(bay.xz);
  let mouth=fract((uv.y-bay.z)*31.9);
  let thread=1.-smoothstep(.0,.0015+px*.572,min(abs(uv.x-bay.x-.147),abs(uv.x-bay.y+.147)));
  // Tilt changes how much sun a blind returns even after the slats
  // are too small to resolve. Integrate the fabric at that distance.
  let strip=mix(.746,.391+.71*mouth,1.-smoothstep(.005,.025,width));
  let linen=select(angle*angle,.512+.467*angle,m==39u);
  color=mix(vec3f(.237,.212,.184),vec3f(.798,.776,.713),linen)*strip*(.96+.09*g);
  color*=.67+.33*smoothstep(.02,.248,bay.w-uv.y);
  color*=1.-.348*thread*max(0.,1.-px*34.);
  rough=.63;
 }
 case 25u:{
  color*=.732+.21*grit+.56*small+.117*g;
  rough=.723;
 }
 case 26u:{
  color*=.92+.18*broad+.14*grit+.11*small;
  if(m==30u){color*=.72+cloudN(uv*4.)*.6;}
  if(m==55u||m==54u){rough=.285;}
  if(miami&&m==55u){color*=oceanAlloy(sash);rough=select(.303,.271,sash);}
  if(lobbyBrass){
   // Brush along the sheet and roll its top and bottom edges toward
   // the sky and street. No false seams between strips of the nose.
   let width=1.-smoothstep(.029,.049,px);
   var seam=0.;
   if(axis!=1u&&!fresh&&bay.w>bay.z){
    let d=vec2f(q.y-bay.z,bay.w-q.y);
    let lip=clamp((.009-d)/(.007+.8*px),vec2f(0.),vec2f(1.));
    seam=1.-smoothstep(.003,.026,min(d.x,d.y));
    if((marks&2048u)==0u){
     n=normalize(geo+vec3f(0.,.636*(lip.y-lip.x)*width,0.));
    }
   }
   let brush=.78*small+.22*grit;
   let oxide=clamp(.036+.107*g+.077*grit+seam*(.102+.26*broad),0.,1.);
   let metal=mix(vec3f(.292,.143,.038),vec3f(.072,.042,.019),oxide);
   color=mix(color,metal*(.974+.1*g+.17*brush),width);
   rough=mix(rough,.187+.236*oxide+.052*brush,width);
   let brass=mix(vec3f(.804,.455,.136),vec3f(.117,.069,.037),oxide);
   lacquerF0=mix(mix(vec3f(.32),color,.78),brass,width);
   displayLamp=2.06;
  }
  if(!miami&&m==55u&&axis==1u&&abs(q.y-.1625)<.001&&abs(q.x+40.75625)<.069&&abs(q.z-44.)<3.44){
   // Polished bronze continues along the worn track of each runner.
   let path=1.-smoothstep(.19,.754,abs(abs(q.z-44.)-select(2.17,1.904,q.z>44.)+.057*g));
   let flutes=avenueBand(q.x+40.75625,.034,.004,.51*(abs(qu.x)+abs(qv.x)));
   color*=vec3f(1.43,1.18,.917)*(.47+.751*path)*(1.-.53*flutes);
   rough=.47-.192*path+.17*flutes;
   displayLamp=1.+4.*path;
  }
  if(!miami&&(m==55u||m==54u)&&abs(q.x+41.31875)<.632&&q.y>.161&&q.y<2.588&&abs(abs(q.z-44.)-2.9125)<.076){
   // Door stiles, crash bars and kick plates. Repeated hands rub the
   // latch end smooth. The busier leaf has lost more of its lacquer.
   let old=q.z>44.;
   let hand=1.-smoothstep(.045,.362,abs(q.x+select(41.524,41.69,old))+.031*grit);
   let touch=hand*(1.-smoothstep(.068,.29,abs(q.y-1.244)));
   let kick=(1.-smoothstep(.244,.495,q.y+.086*grit))*(.21+.83*hand);
   let wear=clamp((touch+kick)*select(.684,.978,old),0.,1.);
   let tarnish=smoothstep(.16,.719,broad+.32*g+.21*grit)*select(.373,.626,old);
   let edge=min(.4-abs(q.x+41.4625),.15625-abs(q.y-.31875));
   let chase=pressLine(edge-.031,.0057,max(.0008,.51*px))*select(0.,1.,axis==2u&&abs(abs(q.z-44.)-2.8875)<.00045);
   color*=mix(vec3f(1.),vec3f(.584,.658,.53),tarnish)*(1.+.637*wear-.51*chase);
   rough=.331+.183*tarnish-.188*wear;
   if(axis==2u&&abs(abs(q.z-44.)-2.8875)<.00045&&edge>.0){
    // The replacement kick plate has a paler satin finish. A pressed
    // perimeter bead protects the dark lacquer on the older leaf.
    let inset=smoothstep(.026,.037+px*.42,edge);
    let plate=select(vec3f(1.284,1.362,1.458),vec3f(.674,.586,.447),old);
    color*=mix(vec3f(1.),plate,inset*(1.-.49*wear));
    rough+=inset*select(.049,.082,old);
    displayLamp=1.61+.926*wear;
   }
  }
  if(m==55u&&axis==1u&&abs(q.y-1.2625)<.00045&&abs(q.z-44.)<1.19&&abs(q.x+40.0125)<.694&&district==2.){
   // A rubbed arc in front of the tray, surrounded by aged stock.
   // Leave the lamp pool to the live light, including after a cut.
   let reach=smoothstep(-40.16,-39.43,q.x);
   let wear=reach*(1.-smoothstep(.265,.718,abs(q.z-44.)+.048*grit));
   color*=mix(vec3f(.677,.731,.768),vec3f(1.041,1.087,1.117),wear);
   rough=.468-.211*wear+.082*grit;
  }
  if(!miami&&m==29u&&axis==1u&&abs(q.y-3.425)<.001&&abs(q.x+39.6)<1.121&&abs(q.z-44.)<6.31){
   // A narrow reveal separates the pans. Their satin enamel picks
   // up a broad return from the diffuser where it meets the bezel.
   let u=fract((q.z-38.74375)/2.1);
   let joint=pressLine((u-.5)*2.1,.008,max(.001,px*.45));
   color*=1.21-.78*joint;
   rough=.419+.157*joint+.057*grit;
  }
  if(courtMetal){
   // Locate deposits on the original casting, even after a pivot breaks.
   let radial=q-vec3f(-11.,2.61,85.);
   let r2=dot(radial,radial);
   let band=q.y>1.&&r2>.64;
   let halfWidth=max(.0004,.5*max(abs(qu.y),abs(qv.y)));
   let pits=smoothstep(.117,.519,.63*g+.377*grit+.164*small);
   var rub=.593+.093*grit;
   var deposit=.069+.323*pits;
   if(r2<.64){
    // One unbroken brushed surface. Transform the radial normal with
    // the detached casting. Wear gathers gradually round its base.
    courtGlobe=true;
    n=flightNormal(radial*inverseSqrt(max(.01,r2)),(marks>>13u)&8191u);geo=n;
    let stain=1.-smoothstep(-.546,-.208,radial.y+.026*g);
    rub=.563+.061*grit-.165*stain;
    deposit=.047+.142*pits+.218*stain;
   }else if(!band){
    // Water sits under the foot's return. The raised rims are wiped.
    let rim=pressLine(min(abs(q.y-.639),abs(q.y-.753)),.009,halfWidth);
    let bed=pressLine(q.y-.706,.007,halfWidth);
    rub=.157+.737*rim;deposit=.276+.384*pits+.45*bed;
   }
   let alloy=agedBrass(n,m==24u,rub,deposit,grit+.39*small);
   color=alloy.base;lacquerF0=alloy.spec;
   // Surface roughness spreads even a fully resolved reflection.
   // Curvature broadens it further as the bar recedes. Apply each
   // only once and use the existing live room and hemisphere samples.
   let width=max(length(cross(tu,view)),length(cross(tv,view)));
   let cone=width*select(1.82,40.,band)/max(.42,dot(view,n));
   let undersampled=smoothstep(.035,.44,cone);
   // A wiped face resolves the gallery. Tarnish and unresolved edges
   // reach the same broad lobe without an extra tap of the volume.
   let satin=smoothstep(.187,.462,alloy.rough);
   let smear=select(satin,satin*satin*(.47+.53*satin),courtGlobe);
   courtBlur=mix(smear,1.,undersampled);
   rough=mix(alloy.rough,max(.548,alloy.rough),undersampled);
  }else if(!miami&&m==55u&&!rolled&&finish==5u){
   color=vec3f(.893,.496,.142)*(.948+.092*grit);
   bright+=color*vec3f(.535,.48,.427);rough=.232;
  }else if(!miami&&m==55u&&!rolled&&finish>=6u){
   // Polished brass on the revolving door, with a darker clear coat.
   color=vec3f(.709,.383,.117)*(.963+.082*grit+.055*g);rough=.158;
   n=normalize(mix(geo,n,.093));
   carryRough*=.15;
   if(axis!=1u&&(marks&2048u)==0u){
    let tangent=select(vec3f(1.,0.,0.),vec3f(0.,0.,1.),axis==0u);
    var edge=clamp((uv-bay.xz)*78.,vec2f(0.),vec2f(1.))-clamp((bay.yw-uv)*78.,vec2f(0.),vec2f(1.));
    if(finish==7u){
     // The hotel drum is rolled about (-.10, -8.40) in the uncut
     // material frame. Let its crown catch one continuous reflection.
     let radial=normalize(vec3f(q.x+.1,0.,q.z+8.4));
     if(dot(n,radial)>.05){n=radial;edge.x=0.;}
    }
    n=normalize(n+(tangent*edge.x+vec3f(0.,edge.y,0.))*.65);
   }
  }
  if(m==54u&&!rolled){
   if(miami&&finish==5u){
    color*=vec3f(.126,.169,.201);
   }else if(finish==6u){
    color=vec3f(.465,.538,.593)*(.967+.189*g+.071*small);
    rough=.297;
   }
  }
 }
 case 30u:{
  color=gardenPaint(marks)*(.984+.308*g+.155*small+.184*grit);
  rough=.382+.117*g;
  break;
 }
 case 29u:{
  if(beachLinen){
   let swatch=marks&7u;
   if(swatch>=5u){
    if(swatch==7u){
     let u=select(q.x,q.z,abs(geo.x)>.5);
     let pair=abs(fract(vec2f(u+q.y,u-q.y)*89.)-.5);
     let hole=(1.-smoothstep(.067,.194,max(pair.x,pair.y)))*(1.-smoothstep(.002,.012,px));
     color=vec3f(.685,.496,.28)*(.978+.146*g+.15*small-.792*hole);
    }else{
     let cloth=stripedCloth(q,m,paint.rgb,swatch,px,g,small);
     color=cloth.rgb;
     n=normalize(n+vec3f(0.,0.,.048*cloth.w));
    }
    rough=.862;
    break;
   }
   let dye=parasolDye(m);
   color=saltWash(dye,swatch)*(.974+.126*small+.096*g);
   // Light diffuses through the sheltered return. Leave the doubled
   // border denser, with no light leak after sunset.
   if(swatch==3u){bright+=sqrt(dye)*vec3f(.157,.114,.072)*sunlightPower()*(1.-night);}
   rough=.893;
   break;
  }
  if(fly==4u){
   color=saltCanvas(m,paint.rgb,g,small);
   rough=.836+.071*grit;
   break;
  }
  let cloth=linenDye(q,m,paint.rgb,px,g+.5,small);
  color=cloth.rgb;rough=.868;
  if((marks&2048u)==0u&&axis==select(1u,0u,fly==3u)){
   n=linenFace(fly,geo,cloth.w);geo=n;
  }
 }
 case 28u:{
  // On the fitted canvas, reproduce the staggered cuts of exchange.js
  // on the original 12.5 mm lattice. The seam continues over the turn.
  let avenue=(marks&16u)!=0u;
  let j=f32(marks&15u);
  let count=select(13.,9.,avenue);
  let pitch=select(8.85,5.5,avenue)/count;
  let across=select(3.425-q.x,61.3-q.z,avenue);
  let extra=select(.12,-.12,(marks&1u)!=0u);
  let cuts=round(clamp(vec2f(j-extra,j+1.+extra),vec2f(0.),vec2f(count))*(80.*pitch))*.0125;
  let d=min(across-cuts.x,cuts.y-across);
  let down=2.9375-q.y;
  let aa=max(.0016,.54*px);
  let close=1.-smoothstep(.023,.081,px);
  let join=1.-smoothstep(.006-aa,.014+aa,d);
  let welt=1.-smoothstep(.001-aa,.004+aa,abs(d-.019));
  // Diagonal furrows open out below the roll. Long streaks follow
  // the warp and fade into the mean dye before becoming subpixel.
  let bias=sin(j*4.23+select(.7,2.6,avenue));
  let warp=across+.082*bias*down+.013*g;
  let stress=1.-smoothstep(.035,.244,d);
  let fold=sin(warp*31.6+4.71*g+3.86*down*bias);
  let trough=fold*(.068+.139*stress)*close;
  let fade=clamp(.41+.23*bias+.29*g+.19*broad-.57*down,0.,1.);
  let sunbleach=select(vec3f(.037,.028,.012),vec3f(.081,.032,.018),m==38u);
  color=(color+sunbleach*fade)*(.928+.16*grit+.112*small+trough+(.112*welt-.347*join)*close);
  rough=.88+.052*g;
 }
 case 27u:{
  // Dry fractured paste has pale powder on the peaks, with dark
  // aggregate in the breaks. Burn and pressure marks go on last.
  color*=aggregate*vec3f(1.014,1.012,.993)*(.981+.209*g+.41*grit+.391*small+.127*broad);
  rough=.924+.078*grit+.104*small;
 }
 default:{
  // Velvet, a woven runner and the silver screen share the theatre's
  // local axes. The knots and piping stay on the cloth after a cut.
  if(m==57u&&waySheet(marks)){
   color=wayColour(q,axis,marks,px)*(.979+.119*g+.139*grit+.13*small);
   rough=.327+.106*grit+.071*g;
  }else if((m==22u||m==23u)&&outerStrip(q)){
   let layer=laidStripe(q,axis,m==23u,px,broad,g,grit+.381*small);
   color=layer.rgb;rough=layer.w;
  }else if((m==57u&&lyricPaper(q,axis))||
    (axis==0u&&q.y>1.087&&q.y<1.338&&
     ((m==39u&&abs(q.x+42.5375)<.00045&&abs(q.z-42.5)<.113)||
      (m==57u&&abs(q.x+42.525)<.00045&&abs(q.z-41.9625)<.113)))){
   // Two programme covers reuse the actual one-sheets. Keep the
   // press registered to the old page after a corner gets torn off.
   let booklet=q.x< -42.;
   var page=q;var pitch=px;
   if(booklet){
    let city=m==39u;
    let centre=select(41.9625,42.5,city);
    let top=select(1.2875,1.3375,city);
    page.y=2.9+(q.y-top)*6.775;
    page.z=select(39.0875,48.9125,city)+(q.z-centre)*6.775;
    pitch*=6.775;displayLamp=2.75;
   }
   color=lyricInk(page,pitch)*(.976+.095*g+.157*grit+.226*small);
   rough=select(.148,.714,booklet)+.038*grit+.043*g;
  }else if((m==57u||m==39u||m==63u)&&axis==0u&&abs(q.z-44.)<.85&&q.y>2.&&q.y<2.501&&district==2.&&
    (abs(q.x+40.6375)<.00045||abs(q.x+40.5875)<.00045)){
   // Pinned advance lists and the little table of rates. Print on
   // the front sheet only. The clipped brass slips remain separate.
   let rate=q.x> -40.6;
   let aa=max(.0007,px*.51);
   let col=select(select(43.5375,43.825,q.z>43.7),44.0625,q.z>43.96);
   let ink=vec3f(.043,.034,.027);
   color=select(vec3f(.737,.604,.421),vec3f(.589,.492,.294),m==39u)*(.91+.181*grit+.17*small);
   if(rate){
    let row=round((q.y-2.06875)/.1375);
    let v=q.y-2.06875-.1375*row;
    let x=abs(q.z-select(44.48125,44.6875,q.z>44.55));
    let text=pressLine(v,.009,aa)*(1.-smoothstep(.029,.047,x+.014*row));
    color=mix(color,select(ink,vec3f(.402,.037,.014),m==63u),.84*text);
   }else{
    let p=vec2f(q.z-col,q.y-2.119);
    let rule=pressLine(abs(p.x)-.076,.0026,aa);
    let stamp=pressLine(length(p+vec2f(.018,.017))-.031,.0036,aa);
    color=mix(color,ink,.46*rule);
    color=mix(color,vec3f(.446,.039,.021),.918*stamp);
   }
   // Let the surviving desk lamp place the highlight. A printed
   // price list should not stay spotlit after the shade is torn off.
   displayLamp=1.42;
   rough=.776;
  }else if(m==3u){
   // Multi-scale sunlit lawn variation, subtle residential mowing bands,
   // and close-up grass-blade stipple that filters cleanly at distance.
   let lawnMix=cloudN(uv*.16+vec2f(3.7,-11.2));
   let clump=cloudN(uv*2.3+vec2f(.18*g,-.14*grit));
   let blades=grainAt(uv*1.35,192.,px);
   let mow=1.+.042*sin(q.x*2.65+.25*broad)*(1.-smoothstep(.045,.18,px))*select(0.,1.,axis==1u);
   let lush=mix(vec3f(.86,.92,.76),vec3f(1.12,1.06,.88),smoothstep(.22,.82,lawnMix));
   color*=lush*(.86+.24*clump+.22*blades+.09*g)*mow;
   rough=clamp(.87-.07*clump+.06*blades,.72,.97);
  }else if(leather){
   // Saddle leather takes a soft shine on the rolled cushion edges.
   // Its pores use the existing fine grain instead of the textile scan.
   let pore=smoothstep(.198,.437,-small+.19*grit);
   color=vec3f(.352,.126,.043)*(.935+.13*broad+.11*g+.104*grit+.124*small-.19*pore);
   rough=.409+.084*pore+.058*grit;
   if(!fresh&&axis!=1u&&bay.w>bay.z&&(marks&2048u)==0u){
    let d=vec2f(q.y-bay.z,bay.w-q.y);
    let roll=clamp((.024-d)/(.021+px),vec2f(0.),vec2f(1.));
    n=normalize(geo+vec3f(0.,.611*(roll.y-roll.x),0.));
    rough-=.085*max(roll.x,roll.y);
   }
  }else if(m==41u){
   // Satin-painted wood trim and clapboard siding: crisp sunlit sheen.
   color*=.96+.07*broad+.05*grit;
   rough=clamp(.46+.09*g+.06*grit,.34,.68);
  }else if(!miami&&(m==38u||m==57u)&&q.x>= -50.11&&q.x< -40.82&&abs(q.z-44.)<5.57){
   let across=abs(q.z-44.);
   if(m==57u&&q.x< -50.02){
    let side=smoothstep(3.45,4.32,across);
    let edge=min(4.325-across,min(q.y-1.625,6.825-q.y));
    color*=vec3f(.65,.682,.72)*(.81+.134*broad-.32*side)*(.42+.58*smoothstep(.0,.19,edge));
    rough=.87;
   }else if(m==38u&&q.x> -42.68&&axis==1u&&abs(q.y-.1625)<.00045){
    // Traffic turns behind the booth. The programme rack on the
    // right pushes that queue farther out on the way through.
    let left=q.z>44.;
    let depth=smoothstep(.22,1.82,-40.825-q.x);
    let lane=select(2.17,1.904,left)-depth*select(.644,.551,left);
    let offset=across-lane+.083*g+.031*grit;
    let track=1.-smoothstep(.106,.537,abs(offset));
    let heel=1.-smoothstep(.018,.191,abs(abs(offset)-.136+.058*g));
    let worn=clamp((.662*track+.288*heel)*(.787+.385*broad)*select(.824,1.126,left),0.,1.);
    let centre=abs(across-2.01875);
    let field=min(.85625-centre,.925-abs(q.x+41.75));
    let bound=max(.0009,.53*max(abs(qu.z)+abs(qv.z),abs(qu.x)+abs(qv.x)));
    let border=pressLine(field-.142,.012,bound)+.71*pressLine(field-.187,.005,bound);
    let pile=.934+.367*grit+.274*small+.257*g;
    let velvet=mix(vec3f(.179,.008,.015),vec3f(.43,.062,.037),worn);
    color=mix(velvet,vec3f(.59,.304,.091),min(1.,border)*(.813-.444*worn))*pile;
    color*=(.46+.54*smoothstep(.008,.224,.85625-centre))*(.61+.39*smoothstep(-42.74,-41.04,q.x));
    rough=.951-.192*worn;
    displayLamp=2.031+3.87*worn;
   }else if(m==38u&&q.x>= -42.851&&q.x<= -42.712&&across>1.086&&across<3.426&&q.y>1.024&&q.y<2.638&&district==2.){
    // Roll the pile over the actual lips. The pull from the cord
    // moves each crest inside its own sewn edges, leaving the return
    // behind the lamp and the slim gaps between the folds in shadow.
    let left=q.z>44.;
    let fall=2.6375-q.y;
    let pinch=1.-smoothstep(.035,.862,abs(q.y-1.39));
    let sweep=sin(6.81*across+select(1.71,-1.44,left)*fall+.73*g);
    let pull=select(.073*fall-.109*pinch,-.195*fall+.427*pinch,left);
    let u=80.*across;
    let lip=lyricPleat(u,left);
    let r=clamp(2.*(u-lip.x)/lip.y-1.,-1.,1.);
    let t=r+(1.-r*r)*(pull*(1.58-.41*across)+.138*sweep+.113*g);
    let fold=max(0.,1.-t*t);
    // Average the quartic roll to 8/15 as the width falls below a
    // pixel. Weight the horizontal footprint most, even at a rake.
    let span=abs(qu.z)+abs(qv.z)+.084*(abs(qu.y)+abs(qv.y));
    let close=1.-smoothstep(.18,.94,80.*span/lip.y);
    // Only the original outward plane carries the stitched hem and
    // curved normal. This also rejects a cut on a whole cell boundary.
    let face=select(0.,lip.z,u>=lip.x&&u<=lip.x+lip.y);
    let front=axis==0u&&!fresh&&abs(80.*(q.x+42.825)-face)<.036;
    let depth=smoothstep(-42.825,-42.742,q.x)*select(0.,1.,front||axis!=0u);
    let roll=depth*mix(.53333,fold*fold,close);
    let nap=(.524+.214*depth+.33*roll)*(.916+.096*sweep+.229*grit+.178*small+.189*g);
    let crush=(.493+.507*smoothstep(.006,.274,fall))*(1.-.28*smoothstep(1.35,1.61,fall));
    let cloth=select(vec3f(.258,.021,.029),vec3f(.219,.014,.021),left);
    let hem=pressLine(fall-1.551,.006,max(.001,.52*px))*select(0.,1.,front);
    color=mix(cloth,vec3f(.404,.228,.085),.46*hem)*nap*crush;
    rough=.943-.097*roll;
    // Local lighting already follows the surviving opal fixtures,
    // including their incidence, power and occlusion by cut stock.
    if(front){
     let v=tu*dv.y-tv*du.y;
     let tangent=v*inverseSqrt(dot(v,v)+1e-24)*sign(du.x*dv.y-du.y*dv.x);
     let slope=1.38*t*fold*close*depth+.072*sweep;
     n=normalize(geo+tangent*(slope*sign(q.z-44.)));
    }
   }else if(m==38u&&q.x< -49.66){
    // The stage curtains already have deep physical pleats. Give
    // their exposed ridges a soft highlight and a gathered foot.
    let fold=1.-smoothstep(-49.85,-49.67,q.x);
    let pleat=abs(fract((across-4.3375)/.35)-.5)*2.;
    color=vec3f(.287,.016,.023)*(1.02-.57*fold-.234*pleat+.161*g+.134*grit);
    color*=.54+.46*smoothstep(.54,1.06,q.y);
    rough=.916;
   }else if(m==38u&&q.x< -44.01&&q.x> -47.29&&q.y<1.32){
    let bank=select(.0,4.03,across>2.);
    let u=abs(across-bank-.82*round((across-bank)/.82));
    let shoulder=max(0.,q.y-1.211);
    let edge=min(.367-u-shoulder,min(q.y-.55,1.3125-q.y));
    let welt=pressLine(edge-.038,.007,max(.001,px*.51));
    let nap=.71+.21*broad+.17*grit+.19*g+.23*small;
    let turn=1.-abs(dot(n,view));
    color=vec3f(.266,.013,.019)*nap*(.66+.47*smoothstep(.62,1.25,q.y)+.37*welt);
    color+=vec3f(.157,.047,.038)*turn*turn*(.52+.48*nap);
    rough=.928;
   }
  }
 }
 }
 if(strand){
  // Wind sorts shell sand into low asymmetric ripples. Match the
  // continuous shoreline that the incoming wave follows. The bright
  // drying mark sits above the glassy, dark sand of the swash zone.
  let lip=92.+2.8*sin(q.z*.069)+1.63*sin(q.z*.121);
  let run=q.x-lip+.29*g+.18*grit+.76*(broad-.5);
  let soak=smoothstep(-5.24,-1.48,run);
  let film=smoothstep(-3.58,-1.49,run);
  let rim=(1.-smoothstep(.034,.147+min(px,.29),abs(run+4.31)))*(.15/max(.15,px));
  // The last wave sorts a line of small fragments. On the dry side,
  // scalloped crests shelter darker grains in the lee of the ripple.
  let freckles=small+.35*grit+.77*(raw.r-raw.b);
  let shells=smoothstep(.234,.424,freckles+.094*rim);
  // Blow scallops into quiet patches. The walking lane is rubbed flat.
  let close=1.-smoothstep(.018,.084,px);
  let track=q.x-(81.45+.26*(lip-92.));
  let scuff=1.-smoothstep(.26,.87,abs(track));
  let dune=smoothstep(.223,.784,broad-.331*g+.26*grit);
  let wind=(.072+.928*dune)*(1.-.87*scuff);
  var ripple=0.;
  if(close>.0&&film<.96&&wind>.18){
   let phase=29.8*(q.x+.172*q.z)+10.7*broad+5.41*g+.318*grit;
   let crest=sin(phase);
   ripple=(crest+.36*(crest*crest-.5))*close*wind*(1.-film);
  }
  let drift=rim*smoothstep(.174,.446,.14+grit-.38*g+.51*small);
  // Iron-rich grains and white shell sort into different hollows.
  let hollows=smoothstep(.192,.424,-small-.43*grit+.11*g);
  let sunbleach=.81+.205*broad+.064*g+.081*ripple+.119*rim+.31*freckles;
  color*=vec3f(1.043,1.009,.981)*(sunbleach-.269*hollows+.112*grit);
  color=mix(color,vec3f(.897,.815,.68),.68*shells);
  color*=vec3f(1.)-vec3f(.268,.337,.391)*drift;
  color*=mix(vec3f(1.),vec3f(.524,.466,.422),soak);
  rough=mix(.847+.073*g-.265*shells,.193+.027*grit,film);
  carryRough*=.31*(1.-film);
  if(axis==1u&&geo.y>.93&&(marks&2048u)==0u){
   var slope=vec2f(ripple,.21*ripple)*.085;
   // Faint traces of bare feet through the dry sand outside the last
   // row of chairs. Broken edges and cut faces have no surface print.
   if(abs(track)<.34&&px<.026&&q.y>.148){
    let stepZ=q.z*1.569+.104*(lip-92.);
    let stride=floor(stepZ);
    let side=select(-1.,1.,fract(stride*.5)>.1);
    let seed=cityFxHash(vec2f(stride,10.376));
    let forward=(fract(stepZ)-.5)*.637+.102*(seed-.5);
    let along=track-.182*g+.075*(seed-.5)+.005*small;
    let instep=side*along-.094+.145*forward;
    let heel=vec2f(instep-.006,forward-.076)*vec2f(25.2,19.4);
    let toes=vec2f(instep+.006,forward+.044)*vec2f(18.4,12.6);
    let r=min(dot(heel,heel),dot(toes,toes));
    let traceGain=smoothstep(.017,.531,seed+.23*broad)*(.91-.28*g)*
              (1.-smoothstep(.007,.026,px));
    let edge=.21+px*24.;
    let bed=1.-smoothstep(.83-edge,.83+edge,r+.56*small);
    let ridge=1.-smoothstep(.06,.89+edge,abs(r-1.49));
    color*=1.+traceGain*(.118*ridge-.289*bed);
    let radial=select(heel,toes,dot(toes,toes)<dot(heel,heel));
    slope-=vec2f(side,1.)*radial*traceGain*(.252*bed+.084*ridge);
   }
   n=normalize(mix(n,geo,.203+.733*film)+vec3f(slope.x,.0,slope.y));
   puddle=.763*film;roadFilm=film;
  }
 }
 // Finish 5 on the two porcelain stocks reserves the upper bits
 // for the finish itself. Only the six soot bits represent damage.
 let fired=miami&&finish==5u&&(m==34u||m==54u);
 let wear=marks&select(2047u,63u,fired);
 if(!rolled&&wear!=0u&&wear<1280u){
  let soot=f32(wear&63u)/63.;
  let pressure=f32(wear>>6u)/31.;
  let charring=smoothstep(.0,.825,soot*(1.025+g*.56+small*.31+grit*.32));
  color=mix(color,vec3f(.023,.017,.014)*(.84+.269*small+.196*grit),charring);
  rough=mix(rough,.932,charring);
  if(pressure>0.){
   let drift=cloudN(uv*8.41)*.11+.042*grit;
   let grain=abs(fract(dot(uv,vec2f(.721,1.27))+drift)-.5);
   let hairline=(1.-smoothstep(pressure*.004,pressure*.01+px*.32,grain))*(1.-smoothstep(.03,.095,px));
   let branch=abs(cloudN(uv*vec2f(3.61,2.73)+.055*grit)-.5);
   let veins=(1.-smoothstep(.0,.013+px*.37,branch))*smoothstep(.26,1.,pressure);
   color*=1.-max(hairline,veins)*.79;
   color*=.97-.132*pressure;
  }
 }
 // Wash against the bottom surface and damp joints. A torn facade
 // carries these stains with it, while a new internal face is dry.
 color*=raw;
 rough=clamp(rough+carryRough,.07,1.);
 if(!curved&&m<64u&&axis!=1u&&grain>.22&&!fresh){
  // Above 1.4 m the smallest possible soak argument is
  // 1.4 - .15 - .21*.5 - .29 = .855, beyond the .69 cutoff.
  // Only the rendered and concrete walls still need high runoff here.
  let stains=m==6u||m==27u;
  if(uv.y<1.4||stains){
   let tide=cloudN(vec2f(uv.x*1.879,uv.y*.49)+.18*g);
   let height=uv.y-.15;
   let mark=smoothstep(.25,.723,tide)*(.81+.23*small);
   let soak=(1.-smoothstep(.08,.69,height-.21*grit-.29*tide));
   color*=1.-.41*soak*mark;
   if(stains){
    let seam=cloudN(uv*vec2f(2.93,.152)+vec2f(16.2,2.));
    var spill=.5;
    if(!bayLight||px<.063){
     let resolved=select(1.,1.-smoothstep(.027,.063,px),bayLight);
     spill+=(cloudN(vec2f(uv.x*18.,uv.y*.86)+vec2f(.19*g,-.07))-.5)*resolved;
    }
    color*=1.-.36*smoothstep(.37,.79,seam)*(.22+spill)*(.44+.73*mark);
   }
  }
 }
 }
 if(rolled){
  let skin=lacquer(q,geo,view,m,marks,px,grit,g,night);
  n=skin.normal;color=skin.base;bright=skin.emit;rough=skin.rough;lacquerF0=skin.spec;
  if(profile){n=panelFinish(n,geo,marks,m);}
  geo=n;
 }
 if(!miami&&axis==1u&&q.y>12.147&&q.y<12.837&&q.x> -80.04&&q.x< -31.35&&abs(q.z+29.125)<1.491&&
    (m==29u||m==34u||m==11u)&&(q.x< -68.||q.x> -56.1)){
  let treads=walkingSteel(q,m,marks,n,px,grit,small);
  color=treads[0];n=treads[1];rough=treads[2].x;
 }
 let spec=reflect(-view,n);
 let sun=cityFxSun.xyz;
 let nl=max(0.,dot(n,sun));let nv=max(.001,dot(n,view));
 let dirt=ground.z;
 if(dirt>.002){
  // Fine powder adheres to the wall. A much thicker layer settles
  // on upward faces. Keep the underside and sheltered edges distinct.
  let catchment=clamp(.306+.587*max(0.,geo.y)+.224*min(0.,geo.y),.07,1.);
  let gritLine=clamp((catchment+.162*broad+.233*small+.18*g)*dirt,0.,.923);
  color=mix(color,vec3f(.337,.294,.247)*(.86+.28*broad+.25*grit+.396*small),gritLine);
  rough=mix(rough,.94,gritLine);puddle*=1.-dirt;
 }
 // Gather in the open half of a projecting return. Along the side
 // of a pier the unshifted coarse cell contains the backing wall.
 var field=gatheredSky(lighting+wallReturn*.384,geo);
 if((marks&2048u)!=0u){
  // Sample the outgoing hemisphere beyond the mixed surface cells.
  // A second tap reduces self-occlusion as an upright sheet tips over.
  let beyond=gatheredSky(lighting+geo*.721,geo);
  field=mix(field,beyond,.33);
 }
 // The sun has no contribution behind the visible half-space.
 var sh=0.;
 if(nl>0.){sh=ground.x;}
 // Avoid self-occlusion where a thin skin partially fills both
 // neighbours of the filtered field. Keep its shade inside a recess.
 var skyAperture=field.w;
 // The two apertures and their product are bounded by 1. No
 // possible distant occluder can change a term below the floor.
 if(geo.y>-.41&&m<64u&&field.w<.80101&&field.w>.00099){
  let nearPoint=p+geo*.624;
  var coverage=1.;
  if(miami){
   // The live probe follows the district. The finer airVolume columns
   // have fixed bounds. An absent column is not evidence of open sky
   // inside a room on the mainland or high up a tower. Fade the angular
   // correction over its two footprints and retain the local probe.
   let inner=min(48.-abs(nearPoint.x),32.-nearPoint.y);
   let outer=min(64.-max(abs(nearPoint.x),nearPoint.y),144.-abs(nearPoint.z+32.));
   let margin=min(outer,max(inner,abs(nearPoint.z)-48.));
   coverage=smoothstep(.5,2.45,margin);
  }
  if(coverage>0.){
   let edge=filteredCanopy(nearPoint,.59);
   if(edge*.80101>field.w){
    let sweep=filteredCanopy(p+geo*1.894,1.88);
    let access=edge*mix(.29,1.,sweep);
    let open=smoothstep(.118,.432,field.w+.117*access);
    skyAperture=max(field.w,access*open*.801);
    if(coverage<1.){skyAperture=mix(field.w,skyAperture,coverage);}
   }
  }
 }
 // At the edge of the 96 m bounce field, gatheredSky fades to a
 // fixed open-sky value. A shaded floor under a building still has
 // a live sun-visibility reading there. Constrain only that fallback,
 // keeping the measured interior bounce, direct beam and lamps intact.
 if(m==21u&&geo.y>.89&&p.y>.001&&p.y<=.166&&noon>0.){
  let away=abs(lighting.xz-cityLightOrigin().xz);
  let fallback=smoothstep(43.872,47.712,max(away.x,away.y));
  let shelter=fallback*(1.-sh)*noon;
  skyAperture*=1.-.608*shelter;
  puddle*=1.-.914*shelter;
 }
 // Resolve the lower hemisphere toward the receiver. A soffit sees
 // the pavement, a wall sees half, and the sidewalk cannot illuminate
 // its own upper face. Retain the light returned by neighbouring walls.
 let groundView=1.-.762*geo.y*noon*(1.-cloudCover()*cloudCover())
                  *min(1.,4.25*skyAperture)*clamp(1.75-.25*p.y,0.,1.);
 let bounce=bouncedLight(vec4f(field.rgb*groundView,skyAperture),n);
 // Stamped paint and stone pick up different sky colours as their
 // normal rolls. Keep warm bounce from the neighbouring buildings.
 // Open sky and warm bounce are the fill, not an unshadowed second
 // key. Keep the underside of an overhang distinct from the facade.
 let accessWeight=smoothstep(.103,.727,skyAperture);
 let weight=mix(.941,1.104,accessWeight);
 // In sheltered areas more of the irradiance has reflected off the
 // surrounding masonry. Keep open shade crisp cool sky and recesses warm.
 let reflected=mix(vec3f(1.03,.975,.91),vec3f(.895,.955,1.055),accessWeight)+vec3f(.14,.068,-.064)*(noon*(1.-.55*accessWeight));
 let fill=mix(reflected*weight,vec3f(1.),max(night,cloudCover()*cloudCover()));
 // The porous aggregate darkens before a continuous film forms.
 // Mix across the overhang using the actual first-hit sky aperture.
 var rainOpen=0.;
 if(wetFilm()>.0&&geo.y>-.18){
  rainOpen=wetFilm()*smoothstep(.046,.75,skyAperture)*(1.-.94*dirt);
  if(!rolled&&!road){
   let coat=rainOpen*clamp(.38+.684*geo.y+.19*g,.0,1.);
   color*=1.-coat*.21;
   rough*=1.-.28*coat;
   if(p.y>-.005&&p.y<.22&&geo.y>.93&&(m==16u||m==20u||m==21u||m==22u)){
    roadFilm=max(roadFilm,coat);
    puddle=max(puddle,coat*(.18+.37*smoothstep(.225,.913,broad+g*.276+grit*.39)));
   }
  }
 }
 var shade=bounce*fill+stormLight(geo,skyAperture);
 if(returnFace){
  // Diffuse exchange between perpendicular surfaces. The wall's
  // mean reflectance includes its lime joints. Credit the coarse
  // field for the part of this exchange it has already resolved.
  let donor=mix(paint.rgb,vec3f(.241,.219,.198),.214);
  let flux=daylightKey*sunlightPower()*max(0.,dot(wallReturn,sun))*ground.x*(1.-night);
  // The same visible wall closes part of the screen-space horizon.
  // Account for that loss on its returned sunlight only. The horizon
  // covers more of a short return as the pixel footprint grows.
  let exchange=min(.612,.452+38.*px);
  shade+=max(vec3f(0.),exchange*donor*flux-.47*field.rgb);
 }
 shade*=clayGain.y;
 // Only the blocked part of the daytime sky is lost. Direct light
 // remains visibility-tested, and the working bulbs keep their output.
 if(noon>0.&&district==2.&&p.y>.14&&p.y<3.205&&p.z>53.18&&p.z<62.16&&
    p.x> -6.29&&p.x<5.53&&!rolled&&m!=18u&&m!=50u&&m!=52u&&m!=53u){
  let avenue=p.z>55.815;
  let cover=produceCover(p,avenue)*(1.-smoothstep(2.82,3.205,p.y));
  let skyward=smoothstep(-.78,.49,geo.y);
  shade*=1.-noon*cover*(.29+.26*skyward);
 }
 let direct=daylightKey*sunlightPower()*nl*sh*smoothstep(-.096,.12,dot(geo,sun))*clayGain.x;
 // The cloth transmits the light behind it. Probe from the
 // interior surface so the linen does not shadow its own backing.
 let voile=!rolled&&axis!=1u&&((m==46u&&(finish==6u||finish==7u))||(m==39u&&finish==7u));
 let fixture=select(n,-n,voile);
 let lamps=localLighting(p,fixture);
 // A bright street through a lobby opening can lift skyAperture
 // before the beam reaches an interior receiver. Retain the warm
 // contribution of practical lights on those sheltered surfaces.
 let enclosure=smoothstep(.086,.547,skyAperture);
 let practical=select(mix(1.43,.422,enclosure),mix(3.38,.758,enclosure),miami);
 let indoor=lamps*mix(practical*displayLamp,1.92,night);
 if(voile){bright+=sqrt(max(vec3f(.01),color))*indoor*select(.16,.368,finish==6u);}
 if(!miami&&finish==4u&&!rolled&&inStudios(q)){
  color=panelInk(q,m,px,color);
 }
 var contact=1.;
 if(sail&&geo.y>.8&&abs(p.y-43.35)<.006){contact=ground.y;}
 if(p.y<.159&&geo.y>.8){
  // The sun pass already measured clearance under the seats and
  // cabana posts. Sand and lawn had discarded that channel.
  if(miami&&(m==44u||m==3u)){contact=ground.y;}
  else if(m==4u||m==16u||m==20u||m==21u||m==22u||(miami&&m==23u)){
   contact=min(ground.y,loadedTread(p));
  }
 }
 var litColor=color*(shade*contact+direct*mix(vec3f(1.),vec3f(.048,.085,.167),night)*(.44+.56*contact)+indoor*sqrt(contact));
 // Only attached, finished receivers inside the two porches. Reuse
 // live, occlusion-tested irradiance. No second visit to the light list.
 if(district==2.&&p.y<4.57&&p.y>.12&&(marks&6144u)==0u&&!fresh){
  let lyric=abs(p.x+40.43)<2.56&&abs(p.z-44.)<6.96;
  let ferry=abs(p.x-51.87)<2.37&&abs(p.z-15.45)<4.03;
  if(lyric||ferry){
   let live=lamps.g/(lamps.g+mix(.0032,.025,night));
   if(lyric&&axis==0u&&abs(p.x+38.475)<.001&&(m==29u||m==55u)){
    // The eye sees a second, wider reflection behind the red rail.
    // Old and new sockets leave different scallops on the brass.
    let top=p.y>4.;
    let lamp=clamp(round((50.1375-p.z)/.35),0.,35.);
    let delta=vec2f(p.z-50.1375+.35*lamp,p.y-select(3.50625,4.49375,top));
    let rim=1.-smoothstep(.046,.175,length(delta*vec2f(1.,.86)));
    let glow=lyricCircuit(lamp,top).rgb*live*rim;
    litColor+=glow*(.124+color*.32)*mix(1.,2.13,night);
   }
   let height=select(3.375,3.1875,ferry)-p.y;
   if(height>-.15&&m!=18u&&m!=50u&&m!=52u){
    // Sky closes progressively behind the lip. Attenuate only the
    // indirect fill and release it again where a breach admits sky.
    let along=p.z-select(44.,15.45,ferry);
    let depth=select(p.x+40.7,51.925-p.x,ferry);
    let edge=min(select(6.31,3.37,ferry)-abs(along),select(2.225,1.8,ferry)-depth);
    let cover=smoothstep(-.56,.49,edge)*smoothstep(-2.24,-.74,depth)*smoothstep(-.15,-.042,height);
    let recess=cover*(1.-smoothstep(.28,.74,skyAperture))*(1.-.82*night);
    var pocket=.59-.28*smoothstep(-.163,1.73,depth);
    var hood=0.;
    if(lyric&&abs(along)<1.19&&depth>-.01&&depth<1.42&&p.y<2.8){
     // The box-office lintel projects above the notices. Fall off
     // toward the open slot and the tray. A breach that admits sky
     // releases the shade, and the direct beam is never attenuated.
     let setback=min(1.19-abs(along),1.42-depth);
     hood=smoothstep(.0,.83,setback)*smoothstep(.0,.85,p.y-1.12)*
       (1.-smoothstep(.186,.591,skyAperture));
     pocket=mix(pocket,.834,hood);
    }
    litColor-=color*shade*contact*(pocket*recess);
    // Measure from the rectangular diffuser, with a narrow return
    // on the pan and a wider, weaker pool down the wall and floor.
    let pitch=select(2.1,2.125,ferry);
    let start=select(-5.25625,-2.125,ferry);
    let slot=clamp(round((along-start)/pitch),0.,select(5.,2.,ferry));
    let offset=vec2f(depth-select(1.09375,.6625,ferry),along-start-slot*pitch);
    let gap=max(vec2f(0.),abs(offset)-select(vec2f(.74375,.56875),vec2f(.15,.775),ferry));
    let spread=.117+.285*max(.0,height);
    let pool=(1.-.782*hood)*spread*spread/(spread*spread+dot(gap,gap));
    let pan=max(0.,-geo.y)*(1.-smoothstep(.12,.45,height));
    let reach=(.285+.57*pan)/(1.+height*height*.337);
    let tint=select(vec3f(.861,.928,1.),vec3f(1.,.584,.274),ferry);
    let returnLight=color+vec3f(.014+.112*pan)*(1.-rough);
    litColor+=returnLight*tint*pool*(reach*cover*live*mix(1.,1.46,night))*sqrt(contact);
    if(ferry&&axis!=1u){
     // The opal sconces spread their measured light along the stone
     // on both sides of the tube. Let the brass end caps break it.
     let side=vec3f(abs(along)-2.64,depth-.16,max(0.,abs(p.y-2.225)-.417));
     let wash=1.-smoothstep(.083,.612,length(side));
     litColor+=color*indoor*wash*mix(.681,.146,night);
    }
   }
  }
 }
 if(!miami&&(marks&2048u)==0u&&p.z< -90.49){
  if(inStudios(p)){litColor+=studioLamp(p,q,geo,m,px,color,night,finish);}
  else if(night>.0&&p.y>55.814){bright+=night*pierLetter(p,m);}
 }
 let halfV=normalize(sun+view);
 // The polished top layer narrows the solar highlight separately
 // from the roughness used to filter the surroundings and dust.
 var spread=rough;
 if(rolled&&m==31u&&rough<.24){
  let grain=clamp(.51+grit*.86+g*.42,0.,1.);
  spread-=(.049-.041*grain)*(1.-smoothstep(.171,.24,rough));
 }
 // Roughness-aware geometric Specular AA: dampens subpixel shimmer on thin
 // mullions and rough edges using existing normal variance and footprint.
 let nVar=max(0.,1.-dot(n,geo));
 spread=clamp(sqrt(spread*spread+min(.18,nVar*.42+px*.08)),.07,1.);
 let exponent=exp2(10.-spread*7.66);
 let sunHot=(exponent+2.)*.019*pow(max(.0001,dot(halfV,n)),exponent);
 let fresnel=.04+.96*pow(1.-nv,5.);
 let metal=m==11u||(m==54u&&!cladding)||m==55u||m==24u||m==29u;
 let f0=select(select(vec3f(.048),mix(vec3f(.32),color,.78),metal),lacquerF0,rolled||courtMetal||lobbyBrass||sail);
 litColor+=sh*sunlightPower()*nl*sunHot*(1.-night*.94)*mix(f0,vec3f(1.),fresnel)*vec3f(1.04,.89,.72);
 if(courtMetal||courtPool){
  let image=courtReturn(p,spec,shade+indoor,skyAperture,courtBlur,courtGlobe);
  if(courtMetal){
   // Satin brass keeps a broad, coloured return in the shadow of
   // the gallery. A flowing film adds a neutral grazing reflection.
   let polish=1.-.49*smoothstep(.309,.682,rough);
   let tint=mix(f0,vec3f(1.),fresnel);
   litColor+=tint*mix((shade+indoor)*.54,image,polish);
   if(spillway){litColor=mix(litColor,image,courtFilm*(.021+.96*max(0.,fresnel-.04)));}
  }else{
   let mirror=(.021+.959*pow(1.-clamp(nv,0.,1.),5.))*courtFilm;
   litColor=mix(litColor,image,mirror);
   streetWater=mirror;
  }
 }else if((rolled||(m==55u&&finish>=6u)||lobbyBrass)&&rough<.696){
  let front=pow(1.-nv,5.);
  let clarity=(1.-smoothstep(.184,.723,rough))*select(1.,1.-smoothstep(.029,.049,px),lobbyBrass);
  let f=(f0+(vec3f(1.)-f0)*front)*clarity;
  let neighbourhood=localReflection(p,n,spec,rough);
  // Stack the clear coat over the pigment. The second lobe keeps
  // thin reflections readable on a crown or curved door at distance.
  let yellow=rolled&&m==31u;
  if(yellow){
   // Broad sky return through the clear layer. Preserve the cast shadow
   // and extinguish the return under cover or at night.
   let open=smoothstep(.025,.389,skyAperture);
   let diffuse=(.105+.102*max(0.,n.y))*open*(1.-night)*(1.-sh);
   litColor+=color*vec3f(.84,.977,1.)*diffuse;
  }
  let dark=rolled&&darkPanel(m,marks);
  let coat=select(.0,select(.085,.047,yellow),(m>=31u&&m<=35u)||dark)*(1.-smoothstep(.171,.285,rough));
  let glazing=clamp(f+vec3f(coat*(.44+.56*front)),vec3f(0.),vec3f(.992));
  // The flake under blue-black lacquer sees a wider solid angle
  // than the clear surface. Reuse the same measured irradiance.
  let street=mix(neighbourhood,shade,select(0.,.147,dark));
  if(rolled&&(m==31u||m==34u)&&bodyPanel(marks)){
   litColor=bodyReflection(litColor,street,glazing,n,spec,nv,rough,yellow,night);
  }else{
   litColor=litColor*(1.-glazing)+glazing*street;
  }
 }else if(terrazzo||(m<64u&&puddle<.035)){
  let openSky=skyWash(spec)*field.a*skyAperture;
  if(terrazzo){
   // The polished binder returns the measured warm pool from the
   // reading lamps and cool light from the open windows in proportion
   // to the angle of the polished face.
   let reflection=openSky+.67*shade+1.32*indoor;
   let sheen=(.036+.735*(fresnel-.04))*(1.-.59*spread);
   if(sail){
    // A long look along the bridge sees the shaded end of the gallery.
    // Preserve stone colour in grazing light. The brass sees the same
    // local sky and lamps as the binder, with its own tinted return.
    let open=.466+.428*abs(spec.z);
    let lobe=(f0+(vec3f(1.)-f0)*(.604*(fresnel-.04)))*(1.-.823*spread);
    litColor=mix(litColor,reflection*open,lobe*sqrt(contact));
   }else{litColor=mix(litColor,reflection,sheen*sqrt(contact));}
  }else{
   // Physically-grounded roughness-attenuated grazing sky Fresnel across
   // all dielectrics and metals (including dry asphalt, siding and stone).
   let gloss=max(0.,1.-spread*.84);
   let grazingSheen=(.065*gloss*gloss+fresnel*(.14+.56*gloss))*select(.36,1.08,metal);
   let roadMask=select(1.,.42*(1.-roadFilm),road);
   // A dry slab sees the same narrowing sky at a support as a wet
   // one. Contact is exactly one outside measured ground occlusion.
   litColor+=openSky*grazingSheen*(roadMask*sqrt(contact));
  }
 }
 // The little road wheels have a satin brake track and drawn steel
 // wire. Average the circumferential highlight of a spoke thinner than
 // a pixel instead of resolving one of its bright facets in isolation.
 if((marks&0x80017feu)==0x80006f6u){
  let distancePitch=length(tu-view*dot(tu,view));
  let wire=(marks&1u)!=0u;
  let narrow=select(smoothstep(.004,.025,distancePitch),smoothstep(.0014,.008,distancePitch),wire);
  let incident=shade+indoor+daylightKey*sunlightPower()*(.226*sh*(1.-night));
  let reflectance=select(select(vec3f(.022,.022,.021),vec3f(.089,.068,.044),m==63u),
                         vec3f(.131,.136,.137),m==54u||m==36u);
  let mean=incident*select(reflectance,vec3f(.178,.185,.183),wire);
  litColor=mix(litColor,mean,narrow*select(.75,.92,wire));
 }
 // The last sliver of visible sky closes at a physical contact.
 // Apply the same support to kerbs, slabs and the painted asphalt.
 if(contact<.22){litColor*=.035+.965*smoothstep(.005,.22,contact);}
 var coatRay=spec;
 var waterGlare=streetWater;
 if(puddle>.014&&contact>.008&&n.y>.89&&p.y>select(-.005,-1.49,beachFace)&&p.y<.22){
  // The surface of a shallow pool is nearly level. Only the drying
  // fringe still follows the stone. Raindrops perturb the water below.
  let drag=1.-puddle;
  let blur=drag*(.53+.47*drag)*select(1.,.706,miami);
  // Independent crossfall and aggregate slopes prevent a single
  // diagonal distortion running through the whole reflected image.
  let slope=vec2f(.513*grit+.719*g,.62*grit-.586*g);
  var wobble=slope*(select(.0032,.0057,coastRoad)+.0086*blur);
  var rings=vec2f(0.);
  if(downpour()>.0&&px<.048&&rainOpen>.01){
   let reaching=exposedToSky(p+vec3f(0.,.445,0.))*downpour();
   let s=stormTime();
   let first=rainWave(p.xz*2.537,s*1.757,px*2.537);
   let skew=mat2x2f(.8,-.6,.6,.8);
   let second=rainWave(skew*p.xz*3.851+vec2f(5.24,17.8),s*2.38,px*3.851);
   rings=(first+.793*transpose(skew)*second)*reaching*(.47+.53*puddle);
   wobble+=.016*rings;
  }
  // Buildings, beams and the sky reflect along one ray. Keep the
  // slopes in the street's frame as the player turns or changes lens.
  let filmNormal=normalize(vec3f(wobble.x,1.,wobble.y));
  let incidence=clamp(dot(view,filmNormal),0.,1.);
  coatRay=filmNormal*(2.*incidence)-view;
  let pool=wetRoadFilter(p,coatRay,blur,miami);
  let edge=1.-incidence;let sq=edge*edge;
  let fresWater=.021+.959*sq*sq*select(edge,.98,miami);
  // A full pool reflects about two percent at normal incidence.
  // Rough damp stone sees a wider, fainter lobe. Fade both to zero
  // at the same shoreline, including on a powder-covered surface.
  let wet=puddle-.014;
  let sheen=select(.035,.052+.108*sq,miami)*roadFilm*drag*min(1.,wet*9.);
  let waterWeight=pool.w*smoothstep(.008,.239,contact)*sqrt(contact)*(wet*fresWater*(.701+.299*puddle)+sheen);
  let peak=max(pool.r,max(pool.g,pool.b));
  let highlight=smoothstep(.14,.811,peak);
  // The 8-bit road mirror clips the sunlit white skyline. Restore
  // part of that lost highlight and retain the night-time lamp spill.
  let glow=1.+(.048+1.005*highlight)*roadFilm*select(night,.78*night+.22,miami);
  let crest=dot(rings,vec2f(-.11,.32));
  let wetGlint=vec3f(.34,.441,.614)*max(.0,crest)*(.46+highlight+lightningFlash());
  litColor=mix(litColor,pool.rgb*glow+wetGlint,waterWeight);
  waterGlare=waterWeight;streetWater=waterWeight;
 }
 var charred=1.;
 let count=u32(flashes[0].w);
 // Material cracks travel in local space. Heat marks stay in world space.
 var marksLeft=0u;
 if(count>0u){
  let heat=withinFx(p,60u);
  let cold=(brick||m==5u||m==6u||m==12u||m==27u||m==28u)&&withinFx(q,62u);
  if(count<=5u){
   if(heat||cold){marksLeft=(1u<<count)-1u;}
  }else{
   if(heat){marksLeft=scarMask(p,false);}
   if(cold){marksLeft|=scarMask(q,true);}
  }
 }
 // Visit only candidates, in the same order as the strike journal.
 while(marksLeft!=0u){
  let j=firstTrailingBit(marksLeft);marksLeft&=marksLeft-1u;
  let a=flashes[26u+j];
  if(a.w<0.){
   // A cold impact sheds pale fines. The crack roots and their
   // lateral forks are in the material frame of the original sheet.
   let reach=-a.w;let delta=q-a.xyz;let r2=dot(delta,delta);
   if(r2<reach*reach*2.143&&(brick||m==5u||m==6u||m==12u||m==27u||m==28u)){
    let t=sqrt(r2)/reach;
    let v=tileCoord(delta,axis)/reach;
    let crumbled=1.-smoothstep(.18,.93,t+.316*grit+.093*g);
    litColor=mix(litColor,litColor.ggg*vec3f(1.49,1.21,.98),
     crumbled*clamp(.17+.39*small+.286*grit,0.,.67));
    if(!fresh&&t>.164&&px<.009){
     let clock=cityFxHash(a.xy+a.zz)*6.283;
     let u=vec2f(cos(clock),sin(clock));
     let s=vec2f(dot(u,v),dot(vec2f(-u.y,u.x),v));
     let bend=(cloudN(s*4.1)-.5)*.119+(cloudN(s*22.4)-.5)*.057+(cloudN(s*84.74)-.5)*.025;
     let d=s+vec2f(.311*bend,bend);
     let spine=min(abs(d.y+.215*d.x),abs(d.x-.339*d.y+.723*bend));
     let spur=max(-d.x+.435,abs(d.y-d.x*.36+.256-.72*bend));
     let w=(1.-smoothstep(.3,1.39,t+grit*.38))*min(1.,.00149/px);
     let fade=1.-smoothstep(.00057*w,.0013*w+px*.834,min(spine,spur)*reach);
     charred=min(charred,1.-w*fade*.87);
    }
   }
   continue;
  }
  let delta=a.xyz-p;
  if(dot(delta,delta)<a.w*a.w*2.1){
   let t=length(delta)/a.w;
   charred=min(charred,.274+.726*smoothstep(.852,1.263,t+g*.125+small*.048));
  }
 }
 if(zombieNight()){litColor+=color*.3183098862*obShotLight(p,n);}
 litColor=litColor*charred+bright+(.18+color*1.15)*firelight(p,n)+(.026+color)*(landingLight(p,n)+policeLight(p,n));
 if(night>.001&&p.y<24.){
  litColor+=night*passingLight(p,n,coatRay,color*charred,rough,waterGlare,false)*sqrt(contact);
 }
 if(flashes[17u].x>.5){
  let lacquer=mix(f0,vec3f(1.),.41*fresnel);
  litColor+=burstLight(p,n,coatRay,color*charred,lacquer,rough,waterGlare)*sqrt(contact);
 }
 litColor=mix(litColor,vec3f(dot(litColor,vec3f(.21,.716,.074))*.39),cityFxWeather[0].y*.83);
 if(district==4.&&p.z< -87.&&abs(p.x)<42.&&p.y<46.){
  // The western face of the gorge shades the low spillway. Cool wet
  // streaks follow the concrete lifts and the paths of the outlets.
  let edge=p.x+.91*p.y-15.+1.7*cloudN(p.xy*.15);
  let shade=smoothstep(-1.3,1.6,edge);
  let gorge=mix(vec3f(.34,.42,.57),vec3f(1.06,.974,.864),shade);
  let grooves=cloudN(vec2f(p.x*2.15,p.y*.106));
  let lime=cloudN(vec2f(p.x*6.31,p.y*.41));
  let streaks=.72+.24*grooves+.13*lime;
  let damp=smoothstep(0.,8.,p.y+2.*grooves);
  let tint=mix(vec3f(.57,.71,.78),vec3f(1.),damp);
  litColor*=mix(vec3f(1.),gorge*streaks*tint,(1.-night)*(1.-smoothstep(-94.,-87.,p.z)));
 }
 return max(litColor,vec3f(.0001));
}
`;
