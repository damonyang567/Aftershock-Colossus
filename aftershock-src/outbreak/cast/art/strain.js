// Last Ride Out, strain. Original pigment, detail and surface response.
const {sin,cos,PI}=Math;
const clamp=x=>Math.min(1,Math.max(0,x));
function patina(){
  const n=128,data=new Uint8Array(n*n*4);
  for(let y=0,j=0;y<n;y++)for(let x=0;x<n;x++){
    const u=x*2*PI/n,v=y*2*PI/n;
    const grain=sin(41*u+11*v)*sin(34*v+18*u)+.47*cos(27*u-38*v);
    const vein=sin(9*u+2*sin(3*v)+.58*grain)+.46*cos(7*v+sin(4*u));
    const ridge=clamp(Math.abs(vein)*5),patch=sin(5*u-2*v);
    const value=clamp(.51+.29*ridge+.13*grain+.11*patch);
    // Keep the RGB patina shared with the compact draw. Bake the hot
    // core of the deepest splits into its unused alpha, mip-filtered
    // along with the hide so individual embers disappear at distance.
    const split=sin(4*u+1.15*sin(3*v)+.088*grain)+.49*cos(3*v+sin(2*u));
    const ember=clamp(1.12-6.8*Math.abs(split))*clamp(.56+.47*patch+.18*grain);
    data[j++]=value*255;data[j++]=value*(218+37*ridge);data[j++]=value*247;data[j++]=ember*255;
  }
  return data;
}
function oilskin(){
  const n=128,data=new Uint8Array(n*n*4);
  let state=12390177;
  for(let i=0;i<data.length;i++)data[i]=(state=Math.imul(state,1664525)+1013904223|0)>>>24;
  return data;
}
export const textures={
 strainPlate:{source:patina(),size:[128,128],format:"rgba8unorm"},
 strainWear:{source:oilskin(),size:[128,128],format:"rgba8unorm"}
};
export const surface=`
fn bwOilskin(c:VertexOutput,axis:vec3f,a:vec2f,b:vec2f,dx:vec3f,dy:vec3f)->WestFinish{
        let vWear=c.dye;
        let mood=abs(vWear.z)-1.; let heat=vWear.y;
        let p=c.uv;
        let x=p.x-.5; let t=p.y;
        let st=vec2f(p.x*.64+.731*mood,t*.3-.897*mood);
        // The seed is constant over a garment. Use the UV gradients from
        // before dispatch so only fitted coats sample the three scales.
        let grit=textureSampleGrad(strainWear,repeatSampler,st*vec2f(9.375,13.),a*vec2f(6.,3.9),b*vec2f(6.,3.9));
        let mottle=textureSampleGrad(strainWear,repeatSampler,st*vec2f(1.5625,1.8),a*vec2f(1.,.54),b*vec2f(1.,.54))-.5;
        let soil=textureSampleGrad(strainWear,repeatSampler,st*vec2f(.390625,.34),a*vec2f(.25,.102),b*vec2f(.25,.102))-.5;
        var wrack=soil.rgb+.38*mottle.rgb+.12*(grit.rgb-.5);
        var wear=clamp(.69+wrack.b-.37*wrack.g,0.,1.);
        var fabric=.79+.39*grit.g+.43*mottle.r+.38*soil.g;
        var rough:f32=.92;
        var dye:vec3f;var source:vec3f;
        var opened:f32;
        let tau=6.283185;
        if(vWear.z>0.){
          // A frayed vest pulled apart at the front. Narrow scuffed piping,
          // tape and its stitched welt bend with the seams on the belly.
          var pos=x+.006*sin(16.*t+2.*mood)+.0035*wrack.g+.018*(mood-.5)*t;
          var col=min(abs(pos),.5-abs(pos));
          var variation=fract(mood*5.91);
          var shift=variation-.5;
          var split=.003+.059*max(0.,.47-t)*2.+.027*smoothstep(.45,.9,t)+.012*variation;
          var border=abs(pos)-split;
          var strip=.59*abs(t-.59-.021*sin(tau*(2.*x+.1))-.016*shift-.004*wrack.r);
          if(variation<=.5){
           let tape=abs(col-.094-.017*sin(5.9*t+.54)-.018*pos-.021*shift);
           strip=min(tape,strip);
           if(variation<.32){strip=max(strip,abs(pos+.104)-.071);}
          }else if(variation>.84){strip=min(strip,abs(pos-.052-.182*(t-.39)));}
          var cloth=smoothstep(.008,.013,border)*(1.-smoothstep(.19,.233,abs(col)));
          var seamEdge=1.-smoothstep(.001,.004,abs(border-.006));
          var hem=1.-smoothstep(.003,.012,abs(t-.844));
          var foil=1.-smoothstep(.005,.0075,strip);
          var edging=1.-smoothstep(.001,.004,abs(strip-.016));
          var salt=clamp(.85-.88*wrack.r-.35*grit.g-.44*hem,0.,1.);
          var stain=clamp(.5+.88*wrack.r+.37*mottle.b-.27*soil.b,0.,1.);
          var streak=wrack.g+.26*mottle.b+.12*sin(55.*t+9.*sin(7.*pos))+.3*soil.r;
          var wovenBase=mix(vec3f(.074,.19,.028),vec3f(.19,.208,.023),variation);
          dye=mix(vec3f(.034,.051,.021),wovenBase,cloth);
          dye=mix(dye,vec3f(.46,.64,.052),cloth*(1.-smoothstep(.017,.023,strip))*.86);
          dye=mix(dye,vec3f(.72,.78,.49),cloth*foil*salt*.84);
          dye*=vec3f(.92+.16*mood,1.,.9+.4*mood)*(1.-.47*max(seamEdge,max(edging*cloth,hem)));
          dye=mix(dye,vec3f(.034,.02,.012),stain*stain*.81);
          let stitch=2.*grit.a-1.;
          var side=smoothstep(.146,.226,col);
          var rib=sin(82.*t+6.*sin(6.*pos)+1.74*wrack.r);
          dye=mix(dye,vec3f(.076,.121,.026)*(.84+.24*rib),side*.49);
          dye*=1.+.12*rib*smoothstep(.43,.69,t);
          var pocketX=abs(pos+.117+shift*.04)-.038;
          var pocketY=abs(t-.483-.24*pos)-.061;
          var panel=max(pocketX,.43*pocketY);
          var flap=max(pocketX,.48*abs(t-.435-.24*pos)-.009);
          dye*=1.-.55*(1.-smoothstep(.0005,.0035,abs(panel)));
          dye+=vec3f(.039,.035,.017)*(1.-smoothstep(-.002,.001,flap))*(1.3+.2*stitch);
          dye*=1.-.32*smoothstep(.001,.004,-panel);
          var seamWidth=smoothstep(.003,.006,abs(border-.013));
          var teeth=smoothstep(-.32,.75,sin(395.*t))*step(.011,border)*step(border,.015);
          dye*=.41+.59*seamWidth;
          dye+=vec3f(.117,.102,.083)*teeth;
          var edge=1.-smoothstep(.003,.013,abs(t-.836-.019*sin(15.*x)));
          dye*=1.-.72*edge;
          var neckline=1.-smoothstep(.012,.18,t+wrack.r*.12-.065*cos(x*tau));
          dye=mix(dye,vec3f(.036,.021,.013),neckline*.81);
          // Pressurised folds are lit from within, most visible where the
          // fabric separates. Keep the outer lip dark and uneven.
          var fold=abs(sin(4.*tau*x+2.3*sin(t*5.+mood*15.)+3.58*streak));
          var fray=clamp((.50+streak)*1.2,0.,1.)*smoothstep(.10,.29,t)*(1.-smoothstep(.69,.82,t));
          var torn=sin(2.*tau*x+8.6*mood+3.5*t)+.57*cos(27.*x-9.*t+3.*mood)+.24*streak-.19;
          var exposed=fray*(1.-.92*cloth*foil)*(.075+.925*smoothstep(-.26,.37,torn));
          var splitLight=1.-smoothstep(.002,.016,abs(border-.014+.021*wrack.r));
          opened=exposed*(1.-smoothstep(.064,.44,fold))+.023*fray+.29*splitLight*fray;
          dye*=1.-.54*exposed;
          source=vec3f(.19,.88,.009)+heat*vec3f(.33,.09,.038);
          rough-=foil*.26+opened*.47;
        }else{
          // The hot clinker shows only in interrupted fissures between
          // overlapping scorched folds. The deepest cavities carry the heat.
          var vein=20.*t+2.29*sin(tau*x)+.97*cos(tau*x)+wrack.r*2.52+.44*sin(3.*tau*x);
          var seamLine=abs(sin(.5*(vein+1.57)));
          var torn=clamp(.85+wrack.b+soil.r*.84-.5*grit.r,.05,1.);
          var basin=smoothstep(.105,.28,t)*(1.-smoothstep(.74,.965,t));
          let ridge=sin(vein);
          var ash=clamp(.48+wrack.r+.68*mottle.r+.16*ridge,0.,1.);
          dye=mix(vec3f(.012,.013,.019),vec3f(.101,.113,.145),ash);
          dye*=.71+.26*ridge+.42*grit.g;
          var seam=1.-smoothstep(.18,.53,seamLine);
          opened=basin*torn*(1.-smoothstep(.026,.224,seamLine));
          dye=mix(dye,vec3f(.168,.014,.012),seam*.74);
          dye*=.71+.37*grit.r+.42*wrack.g;
          opened+=.066*seam*basin;
          source=vec3f(1.26,.024+.087*heat,.019);
          rough-=.22*ash+.31*opened;
        }
        // The sculpted folds carry baked occlusion in the vertex tint.
        // Keep the live charge/fuse and hit flash independent of that AO.
        let pigment=dye*(fabric*vWear.x*(.48+.74*c.base.r))+vec3f(.41,.085,.021)*max(0.,vWear.x-1.09);
        let shine=source*(opened*(.87+heat*3.8)+heat*.041);

 let grain=mottle.rg*.22+(grit.rb-.5)*.17;
 let h=cross(dy,axis);let v=cross(axis,dx);
 let tx=h*a.x+v*b.x;let ty=h*a.y+v*b.y;
 let fuzz=grain.x*tx*inverseSqrt(max(dot(tx,tx),1.e-24))+grain.y*ty*inverseSqrt(max(dot(ty,ty),1.e-24));
 let n=normalize(axis+fuzz*(.38+.75*wear));
 // Carry the green fuse or red charge around the shoulder even where
 // folds hide the seams. Both mantle LODs share this heat channel.
 return WestFinish(pigment,c.point,n,clamp(rough,.34,.97),0.,shine,vec4f(0.),source,vec4f(0.));
}
fn keep(c:VertexOutput)->bool{return c.frontFacing;}
fn fragment(c:VertexOutput)->vec4f{
 let k=u32(round(c.variantInfo.x));
 let at=c.point;let uv=c.uv;
 let a=dpdx(uv);let b=dpdy(uv);let dx=dpdx(at);let dy=dpdy(at);
 if(k==56u){
  // Only the live hound's two eye coals carry the high red dye.
  // The coals splay outwards. Centre both pupils on the viewer using
  // their interpolated normals, then fade the slit at a distance.
  if(c.dye.r<=3.){return vec4f(c.dye,1.);}
  let iris=vec2f(dot(c.axis,camera.right),dot(c.axis,camera.up)*.76);
  let core=1.-smoothstep(.046,.29,dot(iris,iris));
  let focus=1.-smoothstep(.005,.044,abs(a.x)+abs(b.x));
  let pupil=(1.-smoothstep(.031,.085,abs(iris.x)))*focus*core;
  let ember=mix(vec3f(.096,.012,.008),vec3f(1.44,.37,.36),core);
  return vec4f(c.dye*ember*(1.-.998*pupil),1.);
 }
 let basis=zCastBasis(c.axis);
 var s:WestFinish;
 if(k>=58u){
  s=bwOilskin(c,basis,a,b,dx,dy);
 }else{
  var pigment=c.dye*c.base;
  var glow=vec3f(0.);
  var rimTint=vec3f(0.);
  var rough=.57;
  if(k<55u){
   // Both runner LODs use the same scorched hide. Leave the separate
   // bone spurs, live eyes, jaw and ribs crisp against the black crust.
   let grain=textureSampleGrad(strainPlate,repeatSampler,uv,a,b);
   pigment*=grain.rgb;
   glow=vec3f(.53,.089,.006)*(grain.a*min(1.,4.*c.variantInfo.z));
   rough=.83-.43*grain.a;
   // Only a live runner has negative green. Decode the scored plate
   // here so other materials never evaluate the runner's hot cracks.
   if(pigment.g<0.){
    // G/R runs from 218/255 in the fault to 1 on the crust, with
    // another .98 from the hide's vertex colour.
    let ridge=clamp((-pigment.g/max(.00001,.98*pigment.r)-.855)*6.89,0.,1.);
    let split=1.-smoothstep(.06,.64,ridge);
    let hot=1.-smoothstep(.0,.28,ridge);
    pigment.g=.73*pigment.r;
    pigment*=vec3f(1.,.83,.81)*(1.-.55*split);
    glow+=vec3f(.96,.083,.009)*split+vec3f(1.32,.43,.047)*hot;
    rimTint=vec3f(1.36,.43,.032);
   }
  }else{
   // Char at the roots of the spurs grades into a polished ivory tip.
   pigment*=.34+1.01*uv.y;
   rough=.77-.34*uv.y;
  }
  s=WestFinish(pigment,at,basis,rough,0.,glow,vec4f(0.),rimTint,vec4f(0.));
 }
 let light=zCastLight(s,basis,zCastAxis(),zCastKey());
 return vec4f(aerial(light.lit+s.emissive,at),1.);
}
`;
