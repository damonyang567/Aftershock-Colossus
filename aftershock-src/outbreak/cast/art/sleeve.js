// Outbreak costume.js. Keep the same wash, trim and transfer on both
// sides of a shoulder seam. Spawn links the material functions by name.
import {clothFinish,frayedCloth} from './palm.js';
export const textures={};
export function outerCloth(name){return clothFinish(name+"Finish")+frayedCloth(name+"Split")+`
fn ${name}Wash(c:VertexOutput,uv:vec2f)->vec3f{
  var dye=textureSample(castWardrobe,repeatSampler,uv).rgb;
  if(c.mwashOut.y>0.){
    let luma=vec3f(.43,.43,.14);
    let yarn=dot(dye,luma);
    dye=mix(dye,vec3f(yarn),c.mwashOut.x);
    dye*=1.+c.mwashOut.y*clamp(.38-2.92*yarn,-.67,.34);
    // Only uncut yardage needs the broad baked shadow removed.
    if(c.mvMapUv.x>.5){
      let swatch=textureSampleLevel(castWardrobe,repeatSampler,uv,3.15).rgb;
      let jersey=c.mvMapUv.x<.75&&c.mvMapUv.y>.5;
      let base=select(.068,.176,jersey);
      let depth=select(select(.34,.77,c.mvMapUv.x>.75),.89,jersey);
      let exposure=clamp((base+.006)/(dot(swatch,luma)+.006),.43,4.54);
      dye*=mix(1.,exposure,depth);
      if(jersey){
        let rust=smoothstep(.194,.63,(swatch.r-swatch.g)/(.024+swatch.r));
        dye=mix(dye,vec3f(.067+.89*yarn),.63*rust);
      }
    }
  }
  return dye;
}
fn ${name}Trim(c:VertexOutput,base:vec3f,px:f32)->vec3f{
  let piping=c.mpiping;
  var dye=base;
  if(piping.y>0.){
    let dist=abs(piping.x);let edge=clamp(px,.001,.017);
    if(piping.y>2.5){
      // A bound seam follows the shoulder over the armhole. The
      // topstitch and the cream tape are dyed before the dry rub.
      let colour=mix(vec3f(1.34,.355,.038),vec3f(1.52,.752,.22),piping.y-3.);
      let nap=max(.0,dot(dye,vec3f(.32,.52,.16)));
      let grain=.67*sqrt(nap)+1.68*nap;
      let insert=smoothstep(-edge,edge,piping.x);
      let seam=1.-smoothstep(.001,.004+edge,dist);
      let edgeTape=1.-smoothstep(.003-edge,.003+edge,abs(piping.x+.009));
      let thread=1.-smoothstep(.0005,.0015+edge,abs(piping.x-.005));
      let fine=1.-smoothstep(.003,.012,edge);
      let binding=vec3f(.826,.765,.598)*(.064+1.62*grain);
      dye=mix(dye,colour*grain,insert*.962);
      dye=mix(dye,binding,edgeTape*(.71+.23*fine));
      dye*=1.-.37*seam+.33*fine*thread;
    }else{
      let stripe=1.-smoothstep(.053-edge,.053+edge,dist);
      let thread=1.-smoothstep(.005-edge,.005+edge,abs(dist-.066));
      let yarn=dot(dye,vec3f(.69,1.09,.22))+.167*c.mvColor.g;
      let stripeDye=select(vec3f(.9,.88,.799),vec3f(1.52,.49,.045),piping.y<1.5);
      let tape=mix(stripeDye,vec3f(1.27,1.18,.95),thread);
      dye=mix(dye,tape*sqrt(max(0.,yarn))*.69,.86*max(stripe,thread));
    }
  }
  return dye;
}
// distress.js packs soaked yarn and wet film in R/G. Chalk catches
// the crests of the twill, while dark earth settles into the valleys.
fn ${name}Rub(dye:ptr<function,vec3f>,cloth:ptr<function,vec3f>,mark:vec2f,wear:u32)->vec2f{
  if(wear<2u){return mark;}
  let grit=dot((*cloth).rg-.5,vec2f(.31,.39));
  let fibre=clamp(mark.r*(.79+2.36*grit+.52*(*cloth).b)+.17*mark.g,0.,.84);
  let chalk=(wear&1u)==0u;
  var dust=(*dye)*vec3f(.293,.198,.126)+vec3f(.013,.008,.005);
  if(chalk){
    dust=.817*(*dye)+(.042+.288*sqrt(max(*dye,vec3f(0.))))*vec3f(1.,.862,.684);
  }
  *dye=mix(*dye,dust,fibre);
  (*cloth).b*=1.-.43*fibre;
  return mark*select(vec2f(.94,.56),vec2f(.77,.44),chalk);
}
`}

export const surface=outerCloth("bwSleeve")+`
fn fragment(c:VertexOutput)->vec4f{
  let uv=vec2f(c.mvMapUv.x,1.-c.mvMapUv.y);
  var dye=bwSleeveWash(c,uv);
  var cloth=textureSample(castWardrobepbr,repeatSampler,uv).rgb;
  let transfer=c.mtransfer;
  let piping=c.mpiping;
  let p=c.mvClothCut.xyz;
  let widths=fwidth(vec3f(transfer.y,piping.x,p.y));
  // Fixed uniforms still carry the original unrotated stain chart.
  let drag=vec2f(.27*transfer.y-.09,.048);
  let stamp=transfer.xy-select(vec2f(0.),drag,c.mwashOut.z==0.);
  let tx=dpdx(stamp);let ty=dpdy(stamp);
  if(piping.y<0.&&piping.y> -5.){
    let grain=dot(dye,vec3f(.25,.55,.2));
    dye=vec3f(.199+.82*grain)+.21*dye;
  }
  dye*=c.mvColor;
  var shoeFinish=0.;
  if(piping.y<0.&&piping.y>= -5.){
    let x=transfer.x;let z=transfer.y;let h=piping.x;
    let model=floor(-piping.y);
    let boot=1.-step(1.5,model);let sport=1.-step(.5,abs(model-2.));
    let deck=1.-step(.5,abs(model-3.));let hide=step(3.5,model);
    let flank=smoothstep(.022,.049,x);var fox=h-.031;
    let lace=-2.*transfer.z;
    let ankle=1.-smoothstep(-.025,.123,z);
    fox-=.017*ankle*sport;
    let px=clamp(.54*(widths.x+widths.y),.0005,.013);
    let detail=1.-smoothstep(.002,.012,px);
    // Curved counter, quarters and double-stitched turned edges.
    // The leather shoe has an inset apron and the canvas pair a
    // rubber toe cap. Thread falls away before it can shimmer.
    var back=z+.036+.42*(h-.106);
    var front=z-.071+(.56+.47*sport)*(h-.097);
    var cap=z-.158-.017*deck+(.011+.021*hide)*flank;
    // Runner overlays wrap down behind the toe, leaving an open
    // area of mesh. The rear panel climbs back over the counter.
    if(sport>0.){
      cap=.182-z-.048*c.mwashOut.x*c.mwashOut.x;
      back-=.031*flank;
      front+=.026*(1.-smoothstep(.043,.120,h));
    }
    let border=min(min(abs(back),abs(front))+.048*(1.-flank),abs(cap));
    let join=1.-smoothstep(.0004,.0021+px,border);
    let stitch=1.-smoothstep(.0002,.0013+px,abs(border-.0044));
    let welt=1.-smoothstep(.0003,.0014+px,abs(fox));
    let upper=smoothstep(.029,.04,h)*(1.-lace);
    let cord=smoothstep(.002,.012,front)*(1.-smoothstep(.013,.022,front));
    let panel=smoothstep(.0,.006,back)*(1.-smoothstep(-.006,.0,front))*flank;
    var finish=1.+upper*(.14*panel-.53*join+.62*detail*stitch-.4*flank*cord*sport);
    // Set the eyelets into a narrow facing. Recess each hole and
    // place a small glint on its upper edge beneath the braid.
    let run=smoothstep(.043,.052,z)*(1.-smoothstep(.128,.137,z))*upper;
    let eye=x-.0315-.092*(z-.054);
    let row=(.0189*fract((z-.0446)/.0189))-.00945;
    let eyelet=length(vec2f(eye,row));
    let socket=1.-smoothstep(.0023,.0049+px,eyelet);
    let ring=1.-smoothstep(.0002,.0011+px,abs(eyelet-.0038));
    let facing=1.-smoothstep(.004,.012+px,abs(eye-.002));
    let braid=1.-smoothstep(.001,.004+px,abs(abs(row)-.26*x));
    let tongue=1.-smoothstep(.024,.037,x);
    finish*=1.-run*(.28*facing+detail*(.59*socket+.4*tongue*braid));
    finish*=1.-.25*boot*smoothstep(.102,.171,z)*upper-.24*ankle*upper;
    // The leather flexes behind the cap. Let a worn crease catch
    // sky light on one lip and close into shadow when it folds.
    let crease=z-.141+.26*x;
    let split=1.-smoothstep(.0004,.0034+px,abs(crease));
    let lip=1.-smoothstep(.0004,.0031+px,abs(crease+.0046));
    finish*=1.+detail*upper*(boot+hide)*(.207*lip-.317*split);
    dye+=run*detail*ring*(.107+.065*sign(row))*vec3f(1.,.86,.65);
    if(sport>0.){
      let insert=upper*flank*smoothstep(.003,.02,back)*(1.-smoothstep(-.019,.001,front));
      let guard=smoothstep(.002,.013,-cap)*upper;
      let band=1.-smoothstep(.003,.008+px,abs(back-.012));
      let wedge=smoothstep(.012,.022,h)*(1.-smoothstep(-.002,.003+px,fox));
      let accent=upper*flank*band;
      dye=mix(dye,vec3f(.029,.047,.062)+.14*dye,.83*insert+.12*guard);
      dye=mix(dye,vec3f(.214,.137,.078),.57*accent);
      dye=mix(dye,vec3f(.27,.259,.224),.83*ankle*wedge);
    }
    finish*=1.-.55*welt;
    // A raised strip protects the canvas rand. Cut the deep
    // transverse grooves of the lug sole only below its welt.
    let line=1.-smoothstep(.0003,.0014+px,abs(fox+.009));
    let groove=1.-smoothstep(.003,.008+px,h-.007);
    let lug=smoothstep(.21,.47,abs(fract(34.*z+6.*x)-.5));
    finish*=1.-.71*deck*line-.63*groove*lug*detail*(boot+sport);
    dye*=max(.09,finish);
    shoeFinish=mix(.42,.21+.28*boot+.43*hide,upper)+.19*ring*run*detail;
  }
  dye=bwSleeveTrim(c,dye,widths.y);
  cloth.b=max(cloth.b,shoeFinish);
  var ink=vec2f(0.);
  let wear=u32(round(c.mvClothCut.w))&7u;
  if(transfer.z>0.){
    let edge=min(stamp,vec2f(1.)-stamp);
    let load=transfer.z*smoothstep(0.,.042,min(edge.x,edge.y));
    if(load>0.){
      let mark=textureSampleGrad(castStage,linearSampler,stamp,tx,ty).rg*load;
      ink=bwSleeveRub(&dye,&cloth,mark*vec2f(2.13,1.71),wear);
    }
  }
  // The arm rows store a signed lining mask. Shoes and caps do not.
  // The donor packs a heavier transfer on the cuff that hit the ground.
  if(c.mwashOut.z>.5){
    let grain=dot(cloth.rg-.5,vec2f(.68,.52));
    let grime=smoothstep(.29,.54,-p.y+.073*grain);
    dye*=vec3f(1.)-vec3f(.26,.45,.56)*grime;
    if(p.z>.012&&transfer.z>.13&&(wear&1u)==0u){
      let centre=select(.139,.313,(wear&2u)!=0u);
      let slash=vec2f(1.67*p.x,p.y+centre-.75*p.x);
      dye=bwSleeveSplit(dye,slash,grain,widths.z,(wear&4u)!=0u);
    }
  }
  dye*=1.-.87*max(0.,select(c.mwashOut.z,-c.mwashOut.z,c.frontFacing));
  return bwSleeveFinish(c,dye,cloth,ink);
}
`;
