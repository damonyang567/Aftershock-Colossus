import {beamStart,beamLength} from './beams.js';
import {loadShader} from './vanLoad.js';

// The press shares the car station buffer. Recover only a manufactured
// tread or rim edge. A cut through the middle of a row keeps its line.
export const vanDie=`
fn vanStock(key:u32)->bool{
 let slot=(key>>5u)&31u;
 return (key&31u)==29u&&slot>0u&&slot<=24u;
}
fn vanPoint(p:vec3f,lo:vec3f,hi:vec3f,slot:u32,m:u32)->vec3f{
 let frame=cityFxForms[128u+((slot-1u)&7u)];
 let q=patternPoint(p,frame);let mid=patternPoint((lo+hi)*.5,frame);
 let z=abs(q.z);let side=sign(q.z);
 if(slot<=8u){
  let axle=select(-1.994,1.989,mid.x>0.);
  let dx=q.x-axle;let dy=mid.y-.446;
  let span=abs(mid.x-axle);
  let outer=abs(dx)>span;
  let tread=m==37u&&outer;
  let radius=select(select(.231,.259,(m==37u&&!outer)||(m==54u&&outer)),.446,tread);
  let loaded=tread&&mid.y<.0125;
  let seed=select(sqrt(max(0.,radius*radius-dy*dy)),.089,loaded);
  let room=max(0.,2.*abs(q.x-mid.x)-.001);
  var shift=0.;
  if(q.y>.0001&&(m==37u||m==54u||m==36u)&&abs(abs(dx)-seed)<.012&&seed>.009){
   let foot=select(0.,max(0.,1.-q.y*8.),tread);
   let h=q.y-.446+.009*foot*foot;
   let edge=sqrt(max(0.,radius*radius-h*h));
   let inward=sign(mid.x-q.x);
   shift=inward*clamp(inward*(sign(dx)*edge-dx),-.049,min(.049,room));
  }
  var roll=0.;
  if(q.y>.0001&&m==37u&&abs(z-.884)>.09&&abs(q.z-mid.z)>.093){
   // The lower sidewall bows over the loaded tread. Leave every
   // bottom corner on the exact contour used by the collision solver.
   let belly=max(0.,1.-abs(q.y-.052)*10.);
   let edge=.134+.011*belly*belly-.018*(1.-smoothstep(.0,.041,q.y));
   roll=side*sign(z-.884)*(edge-abs(z-.884));
  }
  return p+formVector(vec3f(shift,0.,roll),frame);
 }
 if(slot<=16u){
  // Turn the steel end cap into the side return. Leave the centre
  // unshifted so the plate and lamp mounts stay on their original face.
  if(mid.x>2.85&&mid.y<.755){
   let corner=clamp((z-.855)*5.5,0.,1.);
   return p+formVector(vec3f(-.052*corner*corner,0.,0.),frame);
  }
  // Carry the rubber channel and both pillars along the same rake.
  if(mid.x>2.545&&mid.y>1.5&&mid.y<2.3&&abs(mid.z)>.86&&abs(mid.z)<.99&&
    abs(hi.y-lo.y-.05)<.00005&&(m==35u||m==37u)){
   return p+formVector(vec3f((mid.y-q.y)*.25,0.,0.),frame);
  }
 }
 if(slot>16u&&m==35u&&abs(mid.z)>1.08&&mid.y>1.96&&mid.y<2.53){
  // The sign is a vinyl transfer on white sheet. Keep the two
  // cuttable ink courses within a millimetre of the carrier.
  let a=abs(mid.z)-abs(mid.z-q.z);
  return p+formVector(vec3f(0.,0.,side*(a-z)*.955),frame);
 }
 return p;
}
`;

// All strokes and optics are measured in the original vehicle frame,
// including on a moving door, a buckled grille or a detached reflector.
export const vanEnamel=loadShader+`
fn vanRound(p:vec2f,halfSize:vec2f,r:f32)->f32{
 let d=abs(p)-halfSize+r;
 return length(max(vec2f(0.),d))+min(0.,max(d.x,d.y))-r;
}
fn vanInk(uv:vec2f,aa:f32)->f32{
 // A sloping geometric sans. The P and R share a bowl, the C and
 // E share their cap height. All gaps are filtered in physical units.
 let u=uv.x-.132*uv.y;
 let col=clamp(floor(u/.424+3.),0.,5.);
 let x=u-(col-2.5)*.424;let y=uv.y;
 let stem=max(abs(x+.131)-.046,abs(y)-.216);
 var d=stem;
 if(col==0.||col==2.){
  let b=vec2f(x+.013,y-.079);
  let outer=vanRound(b,vec2f(.164,.137),.116);
  let inner=vanRound(b-vec2f(.003,0.),vec2f(.070,.057),.047);
  d=min(d,max(outer,-inner));
  if(col==2.){
   let leg=max(abs(x+.612*y-.032)-.051,abs(y+.114)-.102);
   d=min(d,leg);
  }
 }else if(col==1.){
  let arch=abs(x)-.151+.34*(y+.216);
  d=max(abs(arch)-.047,abs(y)-.216);
  d=min(d,max(abs(x)-.103,abs(y+.075)-.038));
 }else if(col==3.){
  let arc=abs(vanRound(vec2f(x,y),vec2f(.136,.172),.131))-.044;
  d=max(arc,min(x-.034,.069-abs(y)));
 }else{
  d=min(d,max(abs(x+.012)-.165,abs(y+.175)-.041));
  if(col==4.){
   d=min(d,max(abs(x+.012)-.165,abs(y-.175)-.041));
   d=min(d,max(abs(x+.034)-.142,abs(y)-.04));
  }
 }
 return 1.-smoothstep(-aa,aa,d);
}
// The cuttable front plates in vehicle.js read J236, J362, J623,
// then J703 onwards. Reuse the estate's curved J and die numerals.
// 883 is the inverse of carType's 547 step modulo 1000.
fn parcelStamp(at:vec2f,height:f32,px:f32,station:u32)->f32{
 let id=(station-1u)&7u;
 let serial=select(select(select(700u+id,623u,id==2u),362u,id==1u),236u,id==0u);
 return carType(at,height,px,false,((serial+218u)*883u)%1000u,false,true);
}
// Folded carton on the fleet vinyl. The three facets share the same
// ink keyline so the fold stays open as the mark recedes.
fn parcelFold(p:vec2f,aa:f32)->f32{
 let u=abs(p.x);let slope=.548*u;
 let outline=max(u-.143,abs(p.y)+slope-.156);
 let seam=min(abs(p.y-slope),max(u,p.y));
 let fold=pressLine(seam,.012,aa);
 let face=select(select(.91,.653,p.x>0.),1.,p.y>slope);
 return face*(1.-fold)*(1.-smoothstep(-aa,aa,outline));
}
fn vanCoat(local:vec3f,geo:vec3f,view:vec3f,m:u32,marks:u32,px:f32,grit:f32,g:f32,night:f32)->Finish{
 let slot=(marks>>5u)&31u;
 let frame=cityFxPaint[${(beamStart+beamLength+4)/4}u+((slot-1u)&7u)];
 let body=(marks>>13u)&8191u;
 let q=patternPoint(local,frame);let x=q.x;let y=q.y;let z=abs(q.z);let hand=sign(q.z);
 let aa=clamp(px*.54,.001,.032);let scar=(marks&1024u)!=0u;
 let dark=vec3f(.005,.006,.0075);let zinc=vec3f(.201,.213,.222);
 let green=vec3f(.011,.059,.055);
 var paint=cityFxPaint[m].rgb;var rough=.414;var shine=.042;
 var glow=vec3f(0.);var h=vec3f(0.);
 if(m==35u){paint=green;rough=.25;}
 if(m==56u){paint=dark;}
 if(m==54u||m==36u){paint=zinc;shine=.194;rough=.341;}
 if(m==11u||m==29u){paint=vec3f(.028,.033,.036);shine=.063;rough=.54;}
 if(m==23u){paint=vec3f(.61,.264,.021);}
 if(m==52u){paint=vec3f(.338,.006,.003);glow=paint*night*.719;}
 if(slot<=8u){
  let a=select(-1.994,1.989,x>0.);
  let tyre=vec2f(x-a,y-.446);let r=length(tyre);let radial=tyre/max(.001,r);
  let wall=z-.884;
  let phi=atan2(tyre.y,tyre.x+.000001);
  if(m==37u){
   let roll=smoothstep(.389,.453,r);
   // Four rain channels, opposite-handed sipes and a dusty crown.
   let treadEdge=abs(wall);
   let grove=pressLine(abs(treadEdge-.057)-.029,.006,aa);
   let step=abs(fract(phi*10.823+treadEdge*4.17)-.5);
   let groove=max(grove,(1.-smoothstep(.04,.096+aa*8.,step))*.74);
   let seal=pressLine(r-.308,.004,aa)+pressLine(r-.364,.003,aa);
   let amount=roll*(1.-smoothstep(.009,.036,px));
   // Washed rubber at the bead, a chalky scuff around the shoulder,
   // then the darker strip compressed against the road.
   let dust=clamp(.57+.51*grit+.38*g,0.,1.)*smoothstep(.273,.376,r);
   paint=mix(vec3f(.023,.023,.024),vec3f(.069,.058,.047),dust)*
     (1.+.27*seal+.36*roll-.69*amount*groove);
   paint*=.106+.894*smoothstep(.004,.113,y);
   paint*=1.-.415*smoothstep(.518,.864,y);
   let shoulder=smoothstep(.092,.139,treadEdge);
   h=vec3f(radial*(.128+1.58*roll-.34*(1.-smoothstep(.263,.312,r))),
     hand*sign(wall)*(.062+1.-roll+.93*shoulder));
   rough=.76;shine=.011;
  }else if(r<.27&&wall>.058){
   let hole=length(vec2f(r-.181,.144*abs(fract(phi*1.27324+.5)-.5)));
   let bolt=length(vec2f(r-.094,.076*abs(fract(phi*1.27324)-.5)));
   let port=1.-smoothstep(.028-aa,.035+aa,hole);
   let nut=1.-smoothstep(.012-aa,.017+aa,bolt);
   let lip=pressLine(r-.244,.011,aa);
   let cap=1.-smoothstep(.068-aa,.074+aa,r);
   let dish=smoothstep(.092,.219,r);
   paint=mix(zinc*(.82-.37*dish+.14*grit),dark,port)+zinc*(.82*lip+1.15*nut-.52*cap);
   shine=.109+.15*lip+.23*nut-.087*port;rough=.474-.176*lip;
   h=vec3f(radial*(.38*lip-.56*pressLine(r-.216,.022,aa)+.28*cap),hand);
  }
 }else if(y<.507&&x<3.024&&(m==11u||m==29u||m==37u)){
  // Graphite spring packs, oil-darkened cast housings and the pressed
  // apron behind the chrome. Exposed bolt heads sit on the folded hem.
  let outer=smoothstep(.36,.714,z);
  let apron=smoothstep(2.78,2.879,x);
  let grime=clamp(.42+.66*grit+.41*g,0.,1.);
  let chassis=mix(vec3f(.043,.042,.041),vec3f(.135,.105,.074),grime);
  let flange=pressLine(y-.381,.009,aa)+pressLine(y-.315,.005,aa);
  let rivet=length(vec2f(abs(fract((z+.092)/.184)-.5)*.184,y-.409));
  let pin=1.-smoothstep(.009-aa,.014+aa,rivet);
  let rib=pressLine(abs(fract((z+.043)/.086)-.5)*.086,.007,aa);
  let lip=apron*pressLine(y-.44,.034,aa);
  paint=chassis*(.64+.21*outer+.22*flange+.11*grit+.139*apron);
  paint=mix(paint,mix(dark,chassis,.47*outer),lip*(1.-.58*rib));
  paint+=zinc*(pin*.44*apron);
  if(x< -3.32&&m==11u){
   // Recessed alternating tape on the aft face of the two impact
   // bars. Bare steel remains along both rolled edges and at the ends.
   let tape=pressLine(y-.395,.033,aa)*smoothstep(.302,.347,z)*(1.-smoothstep(.912,.954,z));
   let red=smoothstep(-aa,aa,.156-abs(z-.631));
   paint=mix(paint,mix(vec3f(.422,.401,.355),vec3f(.296,.021,.012),red)*(.8+.33*grit),tape);
  }
  if(m==37u){paint*=.43;}
  // A rough underside sees the pavement, without a clear-coat image.
  rough=.782;shine=.024;
 }else if(slot>=17u){
  // Road spray rises behind the axle and dries in the seams. Reuse
  // the two grains already measured on the unposed sheet.
  let spray=clamp(.56+.49*g+.65*grit,0.,1.);
  let dirt=vec3f(.198,.143,.094);
  let white=vec3f(.478,.492,.473);
  let ochre=vec3f(.869,.437,.047);
  if(m==34u||m==41u){paint=white;rough=.565;}
  if(m==36u&&y>3.227){
   // Overlapping aluminium roof sheets. A rolled lap every second
   // batten falls into a grubby rain channel at each outside edge.
   let lap=(fract((x+3.028)/.624+.5)-.5)*.624;
   let lip=pressLine(lap,.012,aa);
   let run=smoothstep(.856,1.072,z);
   let tar=pressLine(z-.972,.014,aa);
   paint=mix(vec3f(.364,.382,.382),dirt,run*spray*.63)*(.96+.21*lip-.42*tar+.14*g);
   h=vec3f(.29*sign(lap)*lip,1.,hand*(.087*z+.31*tar));
   rough=.602+.136*run;shine=.069;
  }else if(m==41u&&x< -3.227){
   // A pressed inset on each door with a dark seal inside the flange.
   // Streaks follow the locking rod and dirt collects on the threshold.
   let jamb=.466-abs(z-.51);let end=1.062-abs(y-2.067);
   let edge=min(jamb,end);
   let flange=pressLine(edge-.058,.026,aa);
   let seal=pressLine(edge-.022,.009,aa);
   let trail=1.-smoothstep(.016,.107+aa,abs(z-.483+.026*g));
   let splash=1.-smoothstep(1.016,1.789,y-.174*spray);
   let soil=clamp(.64*splash*spray+.23*trail+.26*(1.-smoothstep(.0,.164,edge)),0.,.85);
   paint=mix(white,dirt,soil)*(.973+.12*flange-.41*seal+.086*g);
   let roll=.46*flange-.24*seal;
   h=vec3f(-1.,select(sign(2.067-y)*roll,0.,jamb<end),
     select(0.,hand*sign(.51-z)*roll,jamb<end));
   rough=.488+.212*soil;
   // The seam splits PAR | CEL. Printed wings stop short of the
   // jambs and both lock rods sit in the gaps beside the lettering.
   // Only the original outside face of the sheet carries the transfer.
   let origin=dot(frame.xy,frame.zw);let axis=frame.z+frame.w;
   let face=floor((origin-3.236)*axis*80.+.5)*(.0125*axis)-origin;
   if(x<face+.004&&dot(geo,surfaceVector(vec3f(-1.,0.,0.),frame,body))>.82){
    if(y>2.209&&y<2.754){
     let edgeInk=max(z-.926,abs(y-2.484)-.231);
     let band=1.-smoothstep(-aa,aa,edgeInk);
     let line=pressLine(y-2.283,.015,aa);
     var ink=mix(green,ochre,line);
     let lineY=y-2.502;
     if(z<.453){
      let uv=vec2f((q.z-.024*hand)/.327,lineY/.478);
      ink=mix(ink,vec3f(.749,.763,.706),vanInk(uv,aa/.363));
     }else if(q.z<0.){
      ink=mix(ink,ochre,parcelFold(vec2f(q.z+.713,lineY),aa));
     }else{
      ink=mix(ink,vec3f(.81,.753,.558),parcelStamp(vec2f(q.z-.713,lineY),.141,px,slot));
     }
     paint=mix(paint,ink*(1.-.39*soil+.093*grit),band);
     rough=mix(rough,.394+.16*soil,band);
    }else if(q.z< -.50&&abs(y-1.558)<.141){
     // Recessed amber plate under the left cam. Two exposed screw
     // heads, a navy rolled rim and a narrow return under the light.
     let at=vec2f(q.z+.715,y-1.558);
     let blank=vanRound(at,vec2f(.176,.084),.018);
     let skirt=1.-smoothstep(.007-aa,.01+aa,blank);
     let lip=pressLine(blank+.006,.004,aa);
     let pin=pressLine(length(vec2f(abs(at.x)-.143,at.y-.061)),.006,aa);
     let id=parcelStamp(at+vec2f(0.,.002),.101,px,slot);
     let navy=vec3f(.005,.013,.031);
     let enamel=mix(ochre,navy,max(lip,id));
     let plate=mix(dark,enamel,1.-smoothstep(-aa,aa,blank));
     paint=mix(paint,plate*(1.-.26*soil)+zinc*pin,skirt);
     rough=mix(rough,.342,skirt);shine+=.046*skirt+.174*pin;
    }
    if(z>.786){
     // Grey feathered rub and an oily run under each hinge foot.
     let below=select(select(1.2195,2.0565,y>1.38),2.9435,y>2.206)-y;
     let trail=pressLine(z-.854+.018*g,.019,aa);
     let rub=1.-smoothstep(.019,.091+aa,abs(below));
     let oil=smoothstep(.02,.064,below)*(1.-smoothstep(.081,.432,below))*trail;
     paint*=1.-(.272*rub+.395*oil)*(.612+spray);
    }
   }
  }else if(x< -3.243&&y>.97&&z<1.017&&((m==11u&&z>.399)||m==54u||m==36u)){
   // The three hinge straps have a pair of carriage bolts each.
   // The rolled barrel at their end and the cam rods are separate
   // pieces, so a missing strap cannot paint a bolt on the door.
   let hinge=z>.78;
   let dy=y-select(select(1.2195,2.0565,y>1.65),2.9435,y>2.51);
   if(m==11u){
    let barrel=select(.483,.991,hinge);
    let turn=clamp((z-barrel)*43.,-1.,1.);
    let collar=pressLine(abs(dy)-.041,.006,aa);
    paint=zinc*(.378+.19*turn+.23*collar+.12*grit);
    h=vec3f(-1.,0.,hand*turn*1.73);rough=.387;shine=.139;
   }else{
    let bolts=pressLine(length(vec2f(abs(z-.887)-.046,dy)),.011,aa);
    let hem=pressLine(abs(dy)-.026,.005,aa);
    let gall=(1.-smoothstep(.009,.071,abs(z-.962)))*(.37+spray*.41);
    paint=mix(zinc,vec3f(.128,.071,.033),gall)*(.978+.22*g+.42*hem+.89*bolts);
    h=vec3f(-1.,.65*hem*sign(dy),hand*.19*bolts);
    rough=.393;shine=.131+.18*bolts;
   }
  }else if((m==54u&&z>.982&&y>.799&&(x< -3.172||x>.94||y>3.14))||
           (m==36u&&y>3.072&&z>1.087)){
   // Channel folded around the box corners and under the roof cap.
   // The same bead turns around the rear corner onto the door jamb.
   let cap=y>3.14||m==36u;
   let side=x> -3.25;
   let along=select(z-1.061,select(x+3.222,x-.992,x>0.),side);
   let d=select(along,y-select(3.201,3.1,m==36u),cap);
   let bead=pressLine(abs(d)-.034,.008,aa);
   let slotLine=pressLine(d+.017,.005,aa);
   let turn=clamp(d*17.,-1.,1.)*(.27+.44*bead);
   paint=zinc*(.859+.447*bead-.46*slotLine+.16*g);
   h=select(vec3f(-1.,0.,hand*turn),vec3f(turn,0.,hand),side);
   if(cap){h=vec3f(0.,turn,hand);}
   rough=.356+.146*slotLine;shine=.141+.11*bead;
  }else if(z>1.058&&x> -3.194&&x<.954&&y>.9&&y<3.162){
   let signArea=abs(x+1.17)<1.425&&y>1.918&&y<2.568&&z>1.083;
   if(signArea&&(m==34u||m==35u)){
    let uv=vec2f((x+1.17)*hand,y-2.239);
    let ink=vanInk(uv,aa);
    let edge=min(1.416-abs(x+1.17),.317-abs(y-2.242));
    paint=mix(vec3f(.517,.526,.501),vec3f(.009,.066,.056),ink);
    // A two-colour rule on the lower margin of the side transfer.
    if(abs(uv.y+.268)<.048&&dot(geo,surfaceVector(vec3f(0.,0.,hand),frame,body))>.82){
     let rule=pressLine(uv.y+.268,.012,aa);
     paint=mix(paint,mix(green,ochre,smoothstep(-.88-aa,-.88+aa,uv.x-.29*uv.y)),rule);
    }
    paint*=1.-.137*(1.-smoothstep(.0,.056,edge))*spray;
    rough=.468;shine=.035;
   }else if(y>1.222&&(m==34u||m==36u)){
    let seam=fract((x+3.028)/.312+.5)-.5;
    let distance=abs(seam)*.312;
    let rib=pressLine(distance,.012,aa);
    let fold=pressLine(distance-.018,.009,aa);
    let yBolt=abs(fract((y-1.319)*2.37+.5)-.5)/2.37;
    let rivet=pressLine(length(vec2f(distance,yBolt)),.007,aa);
    let drip=1.-smoothstep(.007,.063+aa,abs(seam*.312+.024*g));
    let wheel=1.-smoothstep(.047,1.29,abs(x+2.417));
    let rise=y-.488*wheel-.24*spray;
    let soil=(.226+.492*spray)*(1.-smoothstep(.947,1.654,rise));
    let stain=.21*drip*(.612+spray)+.24*(1.-smoothstep(.0,.17,3.106-y));
    paint=mix(white,dirt,soil+stain*(1.-soil))*
      (.957-.26*fold-.341*rivet+.074*rib+.103*g);
    h=vec3f(.395*sign(seam)*fold-.087*seam,.024*g,hand);
    rough=.537+.181*soil;shine=.033;
    // Keep the fleet symbol ahead of the name on either flank.
    let mark=vec2f((x+1.17)*hand+1.719,y-2.239);
    if(abs(mark.x)<.283&&abs(mark.y)<.308&&dot(geo,surfaceVector(vec3f(0.,0.,hand),frame,body))>.82){
     let pad=vanRound(mark,vec2f(.219,.244),.026);
     let label=mix(green,ochre,parcelFold(mark*.83,aa*.83));
     paint=mix(paint,label*(.951-.246*fold-.192*stain),1.-smoothstep(-aa,aa,pad));
    }
   }else if(y<1.21){
    let rail=pressLine(y-1.157,.019,aa);
    paint*=.69+.22*rail+.23*smoothstep(.96,1.161,y);
    if(m==34u||m==35u){paint=mix(paint,dirt,.32*spray);rough=.578;}
   }
  }
  if(x< -3.291&&y<.947&&z>.61&&(m==52u||m==23u||m==22u)){
   // The separate stop, turn and reversing lenses retain their own
   // edges and their original lighting circuit after a collision.
   let centre=select(select(.796,.912,m==23u),.68,m==22u);
   let lens=vec2f(z-centre,y-.869);
   let width=select(.046,.057,m==52u);
   let bevel=vanRound(lens,vec2f(width,.058),.018);
   let lip=pressLine(bevel+.01,.004,aa);
   let groove=pressLine((fract(lens.x/.017+.5)-.5)*.017,.0028,aa);
   let litLens=select(paint,vec3f(.476,.512,.526),m==22u);
   paint=mix(litLens*(.93+.146*groove),dark,smoothstep(-.008-aa,.003+aa,bevel));
   paint+=vec3f(.108,.096,.081)*lip;
   shine=.081;rough=.266;
  }else if(y<.951&&m!=52u&&m!=23u){
   let stud=length(vec2f(.368*(fract((x+.04)/.368+.5)-.5),y-.845));
   let pin=1.-smoothstep(.011-aa,.017+aa,stud);
   let rib=pressLine(y-.869,.011,aa)+pressLine(y-.575,.008,aa);
   if(m==11u){paint=mix(vec3f(.047,.045,.043),vec3f(.132,.11,.085),spray);}
   paint=paint*(.64+.29*smoothstep(.35,.93,y)+.18*grit)+zinc*(.351*rib+.76*pin);
   shine=.041+.164*pin;rough=select(.591,.742,m==11u);
  }
 }else if(x>2.888&&y<1.487){
  h=vec3f(1.,.071,hand*smoothstep(.672,1.027,z)*.784);
  if(y>.751&&z>.481&&z<.936&&y<1.13&&x>3.029){
   // The reflector is concave. The upper lip sees the asphalt, the
   // lower facets see sky. One clear cover spans both optical units.
   let aperture=vanRound(vec2f(z-.715,y-.944),vec2f(.215,.164),.043);
   let glass=1.-smoothstep(-aa,aa,aperture);
   let ring=pressLine(aperture+.015,.005,aa);
   let low=z<.729;
   let centre=select(.808,.638,low);let radius=select(.071,.086,low);
   let uv=vec2f(z-centre,y-.981)/radius;
   let r=length(uv);let edge=aa/radius;
   let pocket=1.-smoothstep(.93-edge,1.+edge,r);
   let bowl=normalize(surfaceVector(vec3f(1.,-.931*uv.y,-hand*.902*uv.x),frame,body));
   let sky=reflect(-view,bowl).y;
   let arc=pressLine(r-.91,.04,edge);
   let cap=1.-smoothstep(.108,.266+edge,r);
   let flutes=cos(702.*z+91.*y)*(1.-smoothstep(.003,.013,px));
   let silver=.073+.391*smoothstep(-.21,.33,sky)+.263*pressLine(sky-.541,.109,.061+edge);
   let mirror=(silver*(1.-.67*cap)+.174*arc)*(1.+.17*flutes);
   let flash=pressLine(y-1.064,.006,aa);
   let amber=1.-smoothstep(-aa,aa,vanRound(vec2f(z-.714,y-.839),vec2f(.172,.025),.014));
   let pane=mix(vec3f(.022,.026,.028),vec3f(.843,.923,1.)*mirror,pocket);
   let lens=mix(pane,vec3f(.62,.244,.018)*(1.+.315*flutes),amber);
   paint=mix(dark,lens+.099*flash+.064*ring,glass);
   shine=.024+glass*(.047+.092*arc+.126*ring);rough=.19;
   let wired=select(0.,1.,body==0u&&!scar);
   glow=vec3f(5.7,4.71,3.84)*wired*night*(1.-smoothstep(.07,.917,r))*glass;
   h.y+=.082*uv.y;h.z+=hand*.049*uv.x;
  }else if(y>.741&&y<1.36&&z<.48&&x>3.024){
   let edge=vanRound(vec2f(z,y-1.047),vec2f(.45,.294),.107);
   let recess=1.-smoothstep(-aa,aa,edge);
   let roll=fract((y-.81)/.09+.5)-.5;
   let bar=pressLine(roll*.09,.017,aa);
   let glitter=pressLine(roll*.09-.012,.0038,aa);
   let trim=pressLine(edge+.009,.006,aa);
   let fin=vec3f(.058,.062,.063)*bar+zinc*(.47*glitter+.36*trim);
   let badge=vanRound(vec2f(z,y-1.146),vec2f(.084,.039),.032);
   let crest=pressLine(badge+.009,.007,aa);
   let barMark=pressLine(y-1.145,.004,aa)*(1.-smoothstep(.046,.052+aa,z));
   paint=mix(green,mix(dark+fin,green,1.-smoothstep(-aa,aa,badge)),recess)+zinc*(crest+barMark);
   h.y+=roll*bar*1.71;shine=.016+.093*bar+.081*trim+.22*crest;rough=.362;
  }else if(y<=.753&&x>3.038){
   let rise=clamp((y-.627)/.108,-1.,1.);
   h.y+=rise*(.42+.583*rise*rise);
   let edge=pressLine(y-.696,.006,aa);
   let hole=vanRound(vec2f(z-.439,y-.607),vec2f(.193,.048),.024);
   let fog=length(vec2f(z-.766,y-.621));
   let lamp=1.-smoothstep(.031-aa,.04+aa,fog);
   let trim=pressLine(fog-.041,.006,aa);
   let bare=1.-smoothstep(.883,.981,z);
   let polished=zinc*(.475+.316*smoothstep(.54,.699,y)+.24*edge);
   let pad=1.-smoothstep(-aa,aa,hole);
   let socket=1.-smoothstep(.044-aa,.06+aa,fog);
   if(z>.209||x<3.166){
    paint=mix(dark,polished,bare*(1.-max(pad,socket)))+zinc*(.958*lamp+.478*trim);
    paint*=.53+.47*smoothstep(.499,.56,y);
    rough=.299+.28*pad;shine=.042+.121*bare*(1.-pad)+.066*edge;
   }
  }
 }else if(m==35u&&z>.91){
  let crease=pressLine(y-1.41,.016,aa);
  h=vec3f(.082*(x-1.94),.137*clamp((y-1.22)*2.,-1.,1.)+.281*crease,hand);
 }
 if(scar){paint*=.624;rough+=.19;shine*=.39;h*=.37;}
 var n=geo;
 if(dot(h,h)>.0001){
  let slope=normalize(surfaceVector(h,frame,body));
  // A cross-cut through the sheet exposes its true edge. Never turn
  // that new face parallel to the stamped surface beside the opening.
  let facing=dot(slope,geo);
  if(slot<17u||abs(facing)>.45){
   let aim=select(-slope,slope,facing>=0.);
   n=normalize(mix(geo,aim,select(.88,.33,scar&&slot>=17u)));
  }
 }
 return Finish(n,max(vec3f(.001),paint*(1.+.066*g+.069*grit)),glow,vec3f(shine),rough);
}
`;
