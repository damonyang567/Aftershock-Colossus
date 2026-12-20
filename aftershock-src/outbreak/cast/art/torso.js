// Outbreak costume.js, outer binding. The yoke, belt and closures use
// unposed metres. Only the fabric and its weave follow the cut atlas.
import {maps} from './outfit.js';
import {outerCloth} from './sleeve.js';
export const textures={castWardrobe:maps.castWardrobe,castWardrobepbr:maps.castWardrobepbr,castStage:maps.castStage};
export const surface=outerCloth("bwTorso")+`
fn bwTorsoBelt(dye:vec3f,t:vec3f,width:f32)->vec3f{
 let knit=step(.5,-t.x);
 let h=-t.z-1.;
 let canvas=step(.5,t.y);
 let x=t.x+knit;let z=t.y-canvas;
 let rim=smoothstep(.001,.007+width,h);
 if(knit>0.){
  let thread=.79+.21*cos(699.*(x+.76*z))*max(0.,1.-169.*width);
  return dye*mix(1.,.59*thread,rim);
 }
 let loopDist=min(abs(abs(x+.054*h)-.094),abs(abs(x)-.16));
 let keeper=1.-smoothstep(.004,.006+width,loopDist);
 let q=abs(vec2f(x+.004-.016*canvas,h-.036))-vec2f(.023-.004*canvas,.013);
 let buckle=length(max(q,vec2f(0.)))+min(0.,max(q.x,q.y))-.005;
 let metal=(1.-smoothstep(.0008,.002+width,abs(buckle)))*step(.09,z);
 let stitch=1.-smoothstep(.0008,.002+width,abs(abs(h-.036)-.018));
 let leather=mix(vec3f(.041,.026,.017),vec3f(.026,.031,.034),canvas)*(1.+.48*stitch);
 let twill=mix(vec3f(.064,.073,.087),vec3f(.1,.082,.057),canvas);
 let edge=smoothstep(.017,.024+width,abs(h-.036));
 let belt=mix(mix(leather,twill,max(keeper,edge)),vec3f(.298,.244,.178),metal);
 return mix(dye,belt*(.49+1.04*sqrt(max(0.,dye.g))),rim);
}
fn bwTorsoYoke(x:f32,h:f32,w:f32)->f32{
 let yoke=h-.084+.219*x;
 let join=x-.111+.019*(1.-smoothstep(.031,.217,abs(h-.255)));
 let rear=1.-smoothstep(.133,.164,x);
 let panel=smoothstep(-.006,.005,yoke);
 let seam=min(abs(yoke),min(abs(join),x)+.2*(1.-panel));
 let trough=1.-smoothstep(.001,.004+w,seam);
 let cord=1.-smoothstep(.001,.002+w,abs(seam-.006));
 let nap=1.-smoothstep(.002,.018,w);
 let yarn=.91+.09*cos(h*1019.+x*719.)*nap;
 let fade=1.-smoothstep(.001,.041,w);
 let wash=1.+.17*(1.-panel)-.128*panel*smoothstep(-.003,.003,join);
 return mix(1.,wash*(1.+fade*(.52*cord*yarn-.51*trough)),rear);
}
// Quarter zip, buttoned Henley or a patch pocket with a loose upper lip.
fn bwTorsoBinding(base:vec3f,q:vec2f,trim:u32,px:f32)->vec3f{
 let seam=1.-smoothstep(.003,.014,px);
 if(trim==3u){
  let x=abs(q.x+.082+.052*q.y);let y=q.y+.047;
  let edge=max(max(x-.048,y),-y-.111+.38*x);
  let inside=1.-smoothstep(-px,px,edge);
  let lip=1.-smoothstep(.001,.005+px,abs(y+.011));
  let stitch=1.-smoothstep(.0004,.0023+px,abs(edge+.003));
  let shadow=1.-smoothstep(.0008,.005+px,abs(edge));
  return base*(1.+inside*(.22+lip*.37)+.41*seam*stitch-.55*shadow);
 }
 let zip=select(0.,1.,trim==1u);
 let rim=max(abs(q.x)-.015+.0045*zip,-q.y-.101-.055*zip);
 let strip=1.-smoothstep(-px,px,rim);
 let thread=1.-smoothstep(.0003,.002+px,abs(rim+.003));
 let fold=1.-smoothstep(.001,.005+px,abs(rim));
 let line=1.-smoothstep(.0005,.0026+px,abs(q.x));
 let tape=mix(.69*base,.143*base+vec3f(.016,.021,.028),zip);
 let fabric=mix(base,tape,strip)*(1.+.67*thread*seam-.46*fold)*(1.-.63*line*strip);
 var brass=0.;
 if(trim==1u){
  let teeth=1.-smoothstep(.001,.0036+px,abs(q.x));
  let close=1.-smoothstep(.0015,.0049,px);
  let pull=vec2f(q.x+.16*(q.y-.018),q.y-.018);
  let tab=max(abs(pull.x)-.0047,abs(pull.y)-.009);
  brass=max(teeth*(.36+.22*close*cos(q.y*1225.)),1.-smoothstep(-.001,.001+px,tab));
 }else{
  let d=length(vec2f(q.x,.048*fract((q.y+.019)/.048)-.024));
  brass=1.-smoothstep(.0038,.0054+px,d);
 }
 return mix(fabric,vec3f(.316,.244,.164)+.34*base,brass*seam*strip);
}
// distress.js charts denim and flannel. Jersey and rib knit use the
// same photograph projected across their front, including the folds.
fn bwTorsoStamp(p:vec3f,wear:u32)->vec2f{
 let angle=select(-.13,.51,(wear&2u)!=0u);
 let x=select(p.x,-p.x,(wear&1u)!=0u);
 let y=.137-p.y-select(0.,.116,(wear&4u)!=0u);
 let u=.5+(x-.066+angle*y)*1.96+.051*(p.z-.12);
 return vec2f(u,y*(1.39+.071*f32(wear))-.28*x*angle);
}
fn fragment(c:VertexOutput)->vec4f{
 let uv=vec2f(c.mvMapUv.x,1.-c.mvMapUv.y);
 var dye=bwTorsoWash(c,uv)*c.mvColor;
 var cloth=textureSample(castWardrobepbr,repeatSampler,uv).rgb;
 let p=c.mvClothCut.xyz;
 let code=u32(round(c.mvClothCut.w));
 let wear=code&7u;let trim=code>>3u;
 let t=c.mtransfer;
 let front=smoothstep(.035,.106,p.z);
 var stamp=t.xy;
 var level=2.04*t.z;
 // A tucked quarter zip can lose its entire hip print under the belt.
 // Drag that transfer up across the zip instead.
 if(t.z<=0.||(trim==1u&&wear==4u)){
  stamp=bwTorsoStamp(p,wear);
  level=front;
 }
 // The left edge of distress.js contains four parallel finger tracks.
 // Brush one shoulder blade or drag them up from the vent on a long coat.
 if(p.z< -.025&&(wear&1u)==0u){
  let low=c.mpiping.y< -5.;
  let x=select(p.x,-p.x,low)+.067;
  let y=-p.y-select(.084,.283,low);
  stamp=vec2f(.234+1.77*x+.81*y,.32+1.58*y-.45*x);
  level=1.22*smoothstep(.03,.096,-p.z)*(1.-smoothstep(.31,.439,stamp.x));
 }
 let tx=dpdx(stamp);let ty=dpdy(stamp);
 let belt=fwidth(vec2f(t.z,t.x+step(.5,-t.x)));
 let edge=fwidth(c.mpiping);
 let q=vec2f(p.x+.014*p.y+.062*(p.z-.132),p.y+.14*(p.z-.135)-.053*p.x);
 let w=fwidth(q);
 let px=clamp(.58*(w.x+w.y),.0004,.022);
 // Negative chart codes belong to the waist. Keep its original coordinates
 // separate from the projected print, even on the front of a knit.
 if(t.z< -1.){dye=bwTorsoBelt(dye,t,clamp(belt.x+.16*belt.y,.001,.009));}
 if(c.mpiping.y< -5.){
  dye*=bwTorsoYoke(c.mpiping.x,-c.mpiping.y-6.,clamp(edge.x+.45*edge.y,.0006,.024));
 }
 dye=bwTorsoTrim(c,dye,edge.x);
 if(trim>0u&&front>0.){dye=mix(dye,bwTorsoBinding(dye,q,trim,px),front);}
 if(dot(p,p)>.0001){
  let grain=dot(cloth.rg-.5,vec2f(.71,.46));
  let shoulder=smoothstep(-.063,.081,p.y+.038*grain);
  let hem=smoothstep(.328,.475,-p.y+.064*grain+.043*abs(p.x));
  let fray=smoothstep(.423,.478,-p.y+.099*grain);
  dye*=vec3f(1.+.18*shoulder)-vec3f(.29,.42,.49)*hem;
  dye+=vec3f(.049,.039,.027)*fray*(.73+grain);
  if(front>0.){
   let tile=vec2u(uv*vec2f(4.,2.));
   let panel=(tile.x&1u)+2u*tile.y;
   if(panel==1u&&wear>=2u){
    // A worn canvas name tab over the work shirt pocket.
    let tab=vec2f(p.x-.087,p.y+.028+.092*p.x);
    let rim=max(abs(tab.x)-.045,abs(tab.y)-.012)+.005*grain;
    let tape=1.-smoothstep(-px,px,rim);
    let stitch=1.-smoothstep(.0004,.0016+px,abs(rim+.0024));
    let thread=smoothstep(.001,.004+px,abs(tab.y+.001));
    let canvas=vec3f(.47,.426,.311)*max(.07,.5+.47*thread-.39*stitch+.97*grain);
    dye=mix(dye,canvas,.8*front*tape);
   }else if(panel==3u&&(wear==3u||wear==6u)){
    let band=abs(p.y+.126-.22*abs(p.x)+.008*grain);
    let tape=1.-smoothstep(.011,.016+px,band);
    dye=mix(dye,vec3f(.33,.36,.343)*(.94+grain),front*tape*(.54+.64*grain));
   }
  }
  // Stagger the catch between a shoulder blade and the lower ribs.
  // A second, short opening follows the grain alongside the first.
  let back=(wear&3u)==2u;
  if(select(p.z>.051,p.z< -.05,back)){
   let x=select(-p.x,p.x,(wear&1u)!=0u)-.085;
   let y=p.y+select(.178,.308,(wear&2u)!=0u)+select(.51,-.39,(wear&4u)!=0u)*x;
   dye=bwTorsoSplit(dye,vec2f(x,y),grain,px,(wear&1u)!=0u);
  }
 }
 let margin=min(stamp,1.-stamp);
 let load=level*smoothstep(-.84,-.02,t.z)*smoothstep(0.,.048,min(margin.x,margin.y));
 var ink=vec2f(0.);
 if(load>0.){
  let mark=textureSampleGrad(castStage,linearSampler,stamp,tx,ty).rg*load;
  ink=bwTorsoRub(&dye,&cloth,mark,wear);
 }
 dye*=1.-.87*max(0.,select(c.mwashOut.z,-c.mwashOut.z,c.frontFacing));
 return bwTorsoFinish(c,dye,cloth,ink);
}
`;
