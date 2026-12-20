// The plant rooms above the old warehouses, seen close from the crane
// and through the glass across the street. Work in metres on the actual
// skin. The bay gives x/z bounds on a lid and width/height on a wall.
export const topsides=`
// What a far wall or roof shows by itself, and the sky it mirrors: where
// that is, and how much of it.
struct Storey{paint:vec3f,toward:vec3f,gleam:vec3f}
fn roofWorks(p:vec3f,n:vec3f,m:u32,axis:u32,bay:vec4f,light:vec3f,observer:vec3f)->Storey{
 let q=tileCoord(p,axis);
 let extent=max(vec2f(.0125),bay.yw-bay.xz);
 let local=q-bay.xz;let uv=local/extent;
 let lip=min(local,extent-local);let rim=min(lip.x,lip.y);
 let look=observer-p;let ray=normalize(look);
 let dx=clamp(length(look)*.00087,.003,.72);
 let aa=dx*clamp(1./max(.17,abs(dot(ray,n))),1.,3.);
 let horizontal=axis==1u;
 let top=horizontal&&n.y>.0;
 let rain=downpour();
 let lightMetal=vec3f(.324,.335,.332);
 let grime=cloudN(q*vec2f(.321,.169));
 let chalk=cloudN(q*vec2f(1.39,1.67));
 let age=cityFxHash(round(bay.xz*80.)+.01);
 var base=mix(vec3f(.214,.213,.205),lightMetal,age);
 var gloss=.0;
 if(m<=77u){
  let zinc=m==77u;
  let rolled=select(local,local.yx,extent.y>extent.x);
  let along=rolled*select(vec2f(.973,.141),vec2f(1.683,.183),zinc);
  let seam=.5-abs(fract(along)-.5);
  let score=1.-smoothstep(.009-aa*.39,.013+aa*.49,min(seam.x,seam.y*4.));
  let shadow=1.-smoothstep(.007-aa*.21,.058+aa*.45,seam.x);
  let fall=1.-smoothstep(.01,.88+dx,rim);
  let flashing=1.-smoothstep(.058-aa*.5,.156+aa*.55,rim);
  let pitch=cityFxHash(floor(along)+floor(bay.xz));
  let water=rain*smoothstep(.22,.71,grime+.18*chalk-.09*pitch);
  base=select(vec3f(.088,.082,.073),vec3f(.282,.297,.311),zinc);
  base*=.72+.36*grime+.14*pitch+.11*chalk;
  base*=1.-.28*score-.15*shadow;
  base=mix(base,lightMetal*.84,flashing);
  if(top){
   base*=1.-.43*fall-.29*water;
   gloss=.043*water+select(.006,.024,zinc);
  }else{
   base=mix(base,vec3f(.27,.271,.258),.62);
  }
 }else if(top&&m==79u){
  // Each machine has whole fan cells. The guard rings, four braces
  // and hub are fixed to the cabinet, including on the narrow pairs.
  let grid=max(vec2f(1.),round(extent/2.03));
  let size=extent/grid;let halfPitch=min(size.x,size.y)*.5;
  let v=(fract(uv*grid)-.5)*size/halfPitch;
  let rad=length(v);let blur=clamp(aa/halfPitch,.015,.48);
  let bowl=1.-smoothstep(.803-blur,.844+blur,rad);
  let hub=1.-smoothstep(.123-blur,.171+blur,rad);
  let guard=1.-smoothstep(.013-blur*.15,.049+blur,abs(rad-.826));
  let arms=1.-smoothstep(.012-blur*.15,.039+blur,min(abs(v.x),abs(v.y)));
  let rings=1.-smoothstep(.068,.113+blur*3.,abs(fract(rad*6.83)-.5));
  let vent=vec3f(.023,.026,.028)+lightMetal*(.21*arms+.13*rings+.48*hub);
  base=mix(base,vent,bowl)+lightMetal*.42*guard;
  base*=.686+.314*smoothstep(.0,.08+aa,rim);
  gloss=.017*(1.-bowl);
 }else if(!horizontal){
  let grill=m==80u;
  let width=extent.x;
  let count=max(1.,round(width/1.21));
  let dxPanel=fract(uv.x*count);
  let upright=min(dxPanel,1.-dxPanel)*width/count;
  let jamb=1.-smoothstep(.013-.31*aa,.049+.36*aa,upright);
  let rib=1.-smoothstep(.0,.068+aa*.35,rim);
  let skirt=1.-smoothstep(.174,.236+aa,local.y);
  let height=extent.y;
  let sill=select(min(.31,height*.183),.065,grill);
  let margin=min(lip.x-.13,lip.y-sill);
  let panel=smoothstep(-.42*aa,.043+.42*aa,margin);
  let dark=select(.0,1.,m==79u||grill||axis==0u);
  let flute=fract(local.y*8.13);
  let band=(.37+flute*.6)*(1.-smoothstep(.029,.157,aa));
  let fins=mix(vec3f(.052,.057,.063),base,.021+band*.48);
  let intake=mix(fins,base*.771,jamb);
  let reveal=1.-smoothstep(.072,.451+aa,lip.y);
  let finish=mix(base*(1.-.373*jamb),intake,dark*panel);
  base=finish*(1.-.33*skirt-.26*reveal)+lightMetal*rim*.02+vec3f(.048*lip.x/max(1.,width));
  base=mix(base,lightMetal*.84,rib*.71);
  if(m==78u&&axis==2u&&n.z<0.&&height>=1.96&&width>1.57){
   let jambEdge=max(abs(local.x-.738)-.46,local.y-min(height-.121,2.13));
   let door=1.-smoothstep(-.41*aa,.36*aa,jambEdge);
   let joint=1.-smoothstep(.021,.051+.51*aa,abs(jambEdge));
   base=mix(base,vec3f(.083,.108,.114),door)*(1.-.52*joint);
  }
  base*=.739+.139*chalk+.18*grime+.14*smoothstep(.02,.53,local.y);
 }else{
  base*=.69+.25*grime;
 }
 // Only a lid has a gloss.
 let glint=reflect(-ray,n);let view=1.-max(.0,ray.y);
 let spot=pow(max(.0,dot(glint,cityFxSun.xyz)),54.);
 return Storey(base*light+gloss*vec3f(2.6,2.1,1.65)*spot*sunlightPower(),glint,vec3f(gloss*(.56+2.*view*view*view)));
}
`;
