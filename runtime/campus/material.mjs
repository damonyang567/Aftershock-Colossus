// Exterior masonry, arch profiles, glass and leaf lighting in metre space.
// The shadow and main passes inspect exactly the same physical support bits.
import {surfaceLight} from './surfaceLight.mjs';
import {painted,roomVertex} from './roomShade.mjs';
import {joinery} from './joinery.mjs';
export const wgsl=/*wgsl*/`
${surfaceLight}
struct Camera {
  at:vec3f, forward:vec3f, up:vec3f, right:vec3f, fov:f32, aspect:f32,
  near:f32, far:f32, time:f32, space:u32, resolution:vec2f, matrix:mat4x4f, service:vec4f,
}
struct Weather {sun:vec4f, flare:vec4f, origin:vec4f, pulse:vec4f}
@group(0) @binding(0) var<uniform> cam:Camera;
@group(0) @binding(1) var<storage,read> intact:array<u32>;
@group(0) @binding(2) var<uniform> sunMatrix:mat4x4f;
@group(0) @binding(3) var shadeTex:texture_depth_2d;
@group(0) @binding(4) var shadeSampler:sampler_comparison;
@group(0) @binding(5) var<uniform> light:Weather;
@group(0) @binding(6) var boards:texture_2d<f32>;
@group(0) @binding(7) var inkSampler:sampler;
@group(0) @binding(8) var<storage,read> scars:array<vec4f>;
struct In {
 @location(0) pt:vec4f,@location(1) uv:vec2f,@location(2) info:vec2u
}
struct Out {
  @builtin(position) clip:vec4f,@location(0) world:vec3f,@location(1) uv:vec2f,
  @location(2) @interpolate(flat) rgb:vec3f,@location(3) @interpolate(flat) mat:u32,
  @location(4) prop:f32,
  @location(5) @interpolate(flat) damage:vec2u,@location(6) rest:vec3f,
}
struct Shade {
  @builtin(position) clip:vec4f,@location(0) @interpolate(flat) damage:vec2u,@location(1) rest:vec3f
}
fn appearance(i:In)->vec2u{
 let k=i.info.y>>8u;
 return vec2u(select(intact[k],127u,k==0u),i.info.y&255u);
}
fn moved(p:vec3f,a:vec2u)->vec3f{
 let n=(a.x>>13u)&7u;
 if(n==0u){return p;}
 var k=(a.x>>16u)+2u*((a.x>>8u)&31u);
 for(var j=0u;j<n;j++){
    if((u32(scars[k].x)&a.y)!=0u){
      let pt=vec4f(p,1.);
      return vec3f(dot(scars[k+1u],pt),dot(scars[k+2u],pt),dot(scars[k+3u],pt));
    }
    k+=4u;
 }
 return p;
}
// Signed distance to the sides of the local openings. Resolve in the
// original stock coordinates, even after rotation and translation.
fn margin(p:vec3f,a:vec2u)->f32{
 var k=a.x>>16u;
 let n=(a.x>>8u)&31u;
 var gap=2.;var fine=2.;
 for(var j=0u;j<n;j++){
    let low=scars[k];let high=scars[k+1u];
    if((u32(low.w)&a.y)!=0u){
       let d=max(low.xyz-p,p-high.xyz);
       let dist=max(max(d.x,d.y),d.z);
       if(high.w>0.){
          let ab=high.xyz-low.xyz;
          let t=clamp(dot(p-low.xyz,ab)/max(1.e-8,dot(ab,ab)),0.,1.);
          fine=min(fine,length(p-low.xyz-ab*t)-high.w);
       }else if(low.w>=128.){
         if(dist<0.){return -1.;}
       }else{gap=min(gap,dist);}
    }
    k+=2u;
 }
 if(gap>-.19&&gap<.44){
   let brick=floor(p*vec3f(3.52,7.7,3.52));
   let r=fract(brick*vec3f(.11369,.13787,.13709));
   let q=r+dot(r,r.yxz+19.19);
   gap+=.22*(fract((q.x+q.z)*q.y)-.5);
 }
 // Only a narrow lip of chipped glaze around a clean tool edge.
 return min(gap,fine*4.65);
}
@vertex fn shadow(i:In)->Shade{return facadeShadow(i);}
fn facadeShadow(i:In)->Shade{
 var v:Shade;let a=appearance(i);
 v.damage=a;v.rest=i.pt.xyz;
 v.clip=select(vec4f(0.,0.,2.,1.),cam.matrix*vec4f(moved(i.pt.xyz,a),1.),(a.x&a.y)==a.y);
 return v;
}
@fragment fn shadowCut(v:Shade){
 if((v.damage.x&7936u)!=0u&&margin(v.rest,v.damage)<0.){discard;}
}
// Evaluate perspective depth from view distance, independent of the
// large world translation. Two rounded matrix rows could otherwise swap
// the order of a thin sign and its backing several hundred metres from 0.
fn screen(p:vec3f)->vec4f{
 let v=cam.matrix*vec4f(p-cam.at,0.);
 return vec4f(v.xy,(v.w-cam.near)*(cam.far/(cam.far-cam.near)),v.w);
}
@vertex fn shape(i:In)->Out{return facadeVertex(i);}
fn facadeVertex(i:In)->Out{
 var v:Out;
 let a0=appearance(i);
 v.damage=a0;v.rest=i.pt.xyz;v.world=moved(v.rest,a0);
 v.clip=select(vec4f(0.,0.,2.,1.),screen(v.world),(a0.x&a0.y)==a0.y);
 v.uv=i.uv;
 let c=i.info.x;
 let a=vec3f(f32((c>>16u)&255u),f32((c>>8u)&255u),f32(c&255u))/255.;
 v.rgb=a*a;v.mat=c>>24u;v.prop=i.pt.w;return v;
}
${roomVertex}
fn sunlit(p:vec3f)->f32{
 let q=sunMatrix*vec4f(p,1.);
 let uv=q.xy*vec2f(.5,-.5)+.5;
 if(light.sun.w<.5||any(uv<vec2f(.001))||any(uv>vec2f(.999))){return 1.;}
 let o=vec2f(.58,.24)/2048.;
 let z=q.z-.00039;
 let a=textureSampleCompareLevel(shadeTex,shadeSampler,uv-o,z);
 let b=textureSampleCompareLevel(shadeTex,shadeSampler,uv+o,z);
 return .5*(a+b);
}
fn tileBorder(q:vec2f,w:vec2f)->f32{
 let f=abs(fract(q)-.5);
 return smoothstep(.475-w.x,.5+w.x,f.x)+smoothstep(.455-w.y,.5+w.y,f.y);
}
fn masonry(c:vec3f,q:vec2f,pix:f32)->vec3f{
 let f=q*vec2f(3.45,8.77);
 let uv=f+vec2f(.5*floor(f.y),0);
 let grain=h2(floor(uv));
 let mortar=min(1.,tileBorder(uv,vec2f(.016,.031)+pix*vec2f(1.8,3.6)));
 let mixBrick=mix(c*(.78+.36*grain),vec3f(.54,.42,.30),mortar*.45);
 return mix(c,mixBrick,1.-smoothstep(.038,.223,pix));
}
fn ridgeRoof(c:vec3f,q:vec2f,pix:f32)->vec3f{
 let uv=q*vec2f(4.9,2.71);
 let course=abs(fract(uv.x)-.5);
 let tile=.8+.25*cos(6.283*course)+.27*smoothstep(.33,.49,course);
 let overlap=.74+.26*smoothstep(.01,.19+pix,fract(uv.y));
 let hue=.83+.34*h2(vec2f(floor(uv.x),floor(uv.y*.5)));
 return c*mix(.95,tile*overlap*hue,1.-smoothstep(.06,.38,pix));
}
fn facade(p:vec2f,mat:u32,colour:vec3f,pix:f32,night:f32,wall:f32,glassView:f32)->vec4f{
 let lintel=mat==4u||mat==9u||mat==20u;
 let old=mat==4u||mat==9u||mat==29u;
 let dorm=mat==6u||mat==19u;
 let high=mat==7u;
 let q=fract(p);
 let bay=floor(p);
 let roll=h2(bay+vec2f(wall*.1,wall*.17));
 let tone=h2(bay+wall*.73);
 let a=min(.13,max(.002,pix*.23));
 let x=abs(q.x-.5);
 let glassW=select(select(.355,.432,high),.268,old);
 let W=select(glassW,.205,mat==21u);
 let bottom=select(select(.245,.162,dorm),.126,mat==9u);
 let crown=select(.837,.892,old);
 let rounding=select(0.,.164,lintel||mat==21u);
 let cap=crown-rounding*(1.-sqrt(max(0.,1.-(x*x)/(W*W))));
 let side=max(x-W,max(bottom-q.y,q.y-cap));
 let outer=smoothstep(-a,a,side);
 let inner=1.-smoothstep(-a-.025,a-.025,side);
 let edge=1.-smoothstep(.024-a,.043+a,side);
 let mortar=select(vec3f(.64,.49,.312),vec3f(.575,.565,.476),dorm||high);
 let paned=select(3.,4.,old||high);
 let crossbar=abs(fract((q.x-.5)*paned/(2.*W)+.5)-.5);
 let line=smoothstep(.393-2.*a,.49+2.*a,crossbar);
 let lightbar=1.-smoothstep(.009,.02+a,abs(q.y-select(.66,.619,old)));
 let fine=abs(fract((q.y-.175)*8.)-.5);
 let lattice=smoothstep(.435-1.5*a,.502+1.5*a,fine)*(1.-smoothstep(.013,.075,pix));
 var bars=max(line,lightbar);
 if(old){
    bars=max(bars,.84*lattice);
    // Radial muntins continue through the arched transom.
    let fanAngle=atan2(q.x-.5,max(.001,q.y-.726));
    let spoke=abs(fract(fanAngle*2.55+.5)-.5);
    bars=max(bars,step(.728,q.y)*step(.037,rounding)*(1.-smoothstep(.017,.055+2.*a,spoke)));
    bars=max(bars,step(.055,rounding)*(1.-smoothstep(.011,.017+a,abs(q.y-.727))));
 }
 let roomlit=smoothstep(.54,.605,roll)*night;
 let reflect=.5+.4*glassView+.15*tone;
 let gleam=reflect*mix(.24,1.,q.y);
 let div=1.-smoothstep(.005,.028+a,abs(q.x-.5));
 let tint=mix(vec3f(.012,.032,.044),vec3f(.097,.211,.232),gleam);
 let highlight=vec3f(.24,.295,.31)*pow(q.y,5.)*glassView;
 let net=mix(vec3f(.075,.11,.118),vec3f(.29,.3,.26),tone);
 let blind=step(.716,tone)*smoothstep(.39+.24*roll,.49+.24*roll,q.y);
 var pane=mix(tint+highlight,net,blind*.7);
 pane=mix(pane,vec3f(1.37,1.05,.449)*(.53+.37*q.y),roomlit);
 pane=mix(pane,select(vec3f(.27,.28,.23),vec3f(.02,.036,.034),old),min(1.,max(bars,div)));
 let shade=mix(.45,1.,smoothstep(.012,.071+a,-side));
 var rim=mix(vec3f(.066,.065,.05),mortar,outer);
 if(old){
    let radial=atan2(q.x-.5,max(.001,q.y-.664));
    let fan=max(.0,1.-smoothstep(.016,.102+2.*a,abs(fract(radial*3.1)-.5)));
    rim*=1.-.25*fan*step(.726,q.y);
 }
 if(mat==29u){rim=mix(vec3f(.043,.041,.035),vec3f(.63,.57,.413),outer);}
 var body=mix(colour,rim,edge);
 body=mix(body,pane*shade,inner);
 let toe=1.-smoothstep(.008,.036+a,abs(q.y-.032));
 let capShade=1.-smoothstep(.046,.20+a,1.-q.y);
 body*=1.-capShade*.33;
 let drip=1.-smoothstep(.02,.094+a,bottom-.051-q.y);
 body*=1.-.19*drip*step(q.y,bottom-.051)*step(x,W+.084);
 if(!dorm&&pix<.15){
   let edgeDust=smoothstep(.38,.5,x);
   body*=1.-.082*edgeDust;
 }
 if(dorm){
    let sill=1.-smoothstep(.177-a,.212+a,q.y);
    let ledge=1.-smoothstep(.008,.025+a,abs(q.y-.364));
    let rail=smoothstep(.375,.5,abs(fract(q.x*14.)-.5))*(1.-smoothstep(.029,.21,pix));
    let fence=max(ledge,rail*step(q.y,.36)*step(.16,q.y));
    body=mix(body,mortar*.83,sill);
    body=mix(body,vec3f(.076,.086,.086),fence*.92);
    let ac=step(.58,tone)*step(.25,q.x)*step(q.x,.51)*step(.213,q.y)*step(q.y,.351);
    body=mix(body,vec3f(.49,.48,.396)*(.89+.11*sin(q.y*191.)),ac);
 }else if(mat!=9u){body=mix(body,mortar,.59*toe);}
 return vec4f(body,roomlit*inner*(1.-bars));
}
`;
export const fragment=/*wgsl*/`
@fragment fn colour(v:Out)->@location(0) vec4f{
 let p=v.world;let uv=v.uv;
 let eye=cam.at-p;let V=normalize(eye);
 let dist=max(.001,length(eye));
 let n0=normalize(cross(dpdx(p),dpdy(p))+vec3f(1.e-10));
 var n=select(-n0,n0,dot(n0,V)>0.);
 var gap=2.;
 if((v.damage.x&7936u)!=0u){
   gap=margin(v.rest,v.damage);
   if(gap<0.){discard;}
 }
 let pix=max(.0002,dist*2.*tan(cam.fov*.5)/cam.resolution.y);
 let night=cam.service.x;let day=1.-night;
 let stock=select(p,v.rest,(v.damage.x&57344u)!=0u);
 let axis=select(stock.xy,stock.zy,abs(n.x)>.65);
 let masonryUV=select(axis,stock.xz,abs(n.y)>.65);
 var rgb=v.rgb;let k=v.mat;
 var selfLit=vec3f(0.);
 var spec=.016;
 let angle=1.-max(.05,abs(dot(n,V)));
 if(k==1u||k==4u||k==5u||k==9u||k==19u||k==20u||k==21u||k==29u){
   rgb=masonry(rgb,masonryUV,pix);
 }
 if(k==2u){
   rgb=ridgeRoof(rgb,select(uv,masonryUV,v.prop<.5),pix);
   spec=.074;
 }
 if((k>=4u&&k<=7u)||k==9u||k==19u||k==20u||k==21u||k==29u){
   let glass=clamp(.33+.51*angle+.26*noise(p.xz*.18+p.y*.025),.0,1.);
   let face=facade(uv,k,rgb,pix,night,v.prop,glass);
   let g=reflect(-V,n);
   let skyBand=smoothstep(-.12,.48,g.y);
   let sheen=vec3f(.11,.152,.174)*skyBand*(.68+.28*glass+.23*angle);
   let pane=1.-smoothstep(.043,.106,dot(face.rgb,vec3f(.32,.51,.17)));
   rgb=face.rgb+sheen*pane*day;
   selfLit=vec3f(.76,.48,.22)*face.a;
 }
 if(k==8u||k==10u){
   let g=reflect(-V,n);
   let intensity=.54+.52*noise(p.xz*.055+g.xz*1.16);
   let glow=.31*pow(max(0.,dot(light.sun.xyz,g)),63.);
   let flare=vec3f(.11,.169,.227)*(.28+g.y*.5+angle)*intensity;
   rgb=rgb*intensity+max(vec3f(0.),flare)+glow;
   let a=abs(fract(uv*vec2f(1.88,1.54))-.5);
   let bars=smoothstep(.441-.35*pix,.48+.2*pix,max(a.x,a.y));
   rgb=mix(rgb,vec3f(.024,.029,.028),bars);
   selfLit=night*(1.-bars)*vec3f(.39,.27,.106)*intensity;
   spec=.26;
 }
 ${joinery}
 if(k==26u||k==27u){
   let ch=textureSampleLevel(boards,inkSampler,uv,clamp(log2(max(.7,pix*76.)),0.,3.));
   if(ch.g<.135){discard;}
   rgb=ch.rgb*ch.rgb;
   if(k==26u){rgb=vec3f(.92,.579,.142);spec=.32;selfLit=vec3f(.42,.22,.04);}
   else{selfLit=rgb*night*.42;}
 }
 if(k==28u){
    let c=noise(p.xz*3.2+p.y*.94);
    let s=noise(masonryUV*9.);
    let t=h2(floor(masonryUV*21.4));
    rgb*=.2+.84*c+.71*s+.44*(t-.5);
    n=normalize(n+vec3f(c-.5,.52,t-.5));
 }
 if(k==15u){
   let ch=textureSampleLevel(boards,inkSampler,uv,clamp(log2(max(.7,pix*18.)),0.,5.));
   rgb=ch.rgb*ch.rgb;selfLit=rgb*night*.21;
 }
 if(k==16u){selfLit=rgb*night*2.5;}
 if(k==17u){spec=.22;}
 if(k==39u){
   let smoothN=normalize(vec3f(v.uv,v.prop)+vec3f(1.e-8));
   n=normalize(mix(n,select(-smoothN,smoothN,dot(smoothN,n)>.0),.94));
   let patina=noise(p.xy*7.+p.z*3.);
   let dark=noise(p.xz*37.+p.y*23.);
   let grain=h2(floor(p.xy*272.+p.z*133.));
   let rim=1.-abs(dot(n,V));
   rgb=mix(rgb*(.91+dark*.18+.09*(grain-.5)),vec3f(.066,.132,.119),.32*smoothstep(.46,.88,patina));
   selfLit+=vec3f(.102,.124,.126)*rim*rim+vec3f(.009,.01,.011);
   spec=.27;
 }
 if(k==40u){
   let speck=h2(floor(masonryUV*246.3));
   let salt=noise(masonryUV*19.1);
   rgb*=.84+.28*salt+.09*noise(p.xy*4.+.66*p.z)+(speck-.48)*.24*(1.-smoothstep(.006,.07,pix));
   spec=.052;
 }
 if(k==18u){
   let g=abs(fract(uv*9.)-.5);
   if(max(g.x,g.y)<.452||dist>81.){discard;}
 }
 if(k==22u){
   let joint=tileBorder(uv*vec2f(.96,1.92),pix*vec2f(.53,.9));
   rgb*=1.-.22*min(1.,joint)*(1.-smoothstep(.07,.58,pix));
 }
 if(k==24u){
   // Soft park and urban blocks at the far side of the playable border.
   let longWave=noise(p.xz*.008);
   let smallCells=noise(p.xz*.036+42.87);
   let road=abs(fract(vec2f(p.x*.0098+.0007*p.z,p.z*.0114+.0018*p.x)+longWave*.041)-.5);
   let lane=1.-smoothstep(.028,.045,min(road.x,road.y));
   let park=1.-smoothstep(0.,90.,p.x+494.)*smoothstep(17.,200.,abs(p.z));
   rgb=mix(rgb*(.73+.49*smallCells+.11*longWave),vec3f(.22,.246,.23),lane*(.57+.35*park));
 }
 if(k==14u||k==23u){
   let wave=noise(p.xz*.091+cam.time*.09);
   let wave2=sin(p.x*1.63+p.z*1.25+cam.time*1.47+3.*wave);
   rgb+=vec3f(.11,.15,.19)*angle*(.15+.49*wave+.11*wave2);
   spec=.24;
 }
 if(k!=8u&&k!=15u&&k!=26u&&k!=27u){rgb*=finishGrain(masonryUV,pix);}
 if(k==11u){
   let grain=noise(masonryUV*vec2f(11.,1.21)+noise(p.zy*2.3)*1.03);
   let lichen=noise(masonryUV*vec2f(2.6,1.21));
   rgb=rgb*(1.03+.78*grain)+vec3f(.035,.032,.022)*smoothstep(.59,.86,lichen);
 }
 if(k==13u){
   let closeDetail=1.-smoothstep(86.,212.,dist);
   let broad=noise(p.xz*.86+p.y*.37);
   let little=noise(masonryUV*5.2+vec2f(p.y*.33));
   let veins=h2(floor(masonryUV*13.67));
   if(.42*broad+.42*little+.16*veins<.332*closeDetail){discard;}
   rgb*=max(.21,v.prop)*(.537+.69*broad+closeDetail*(.482*(little-.35)+.29*(veins-.4)));
   rgb+=vec3f(.025,.047,.012)*smoothstep(.656,.835,little)*closeDetail;
   n=normalize(n*.48+vec3f(.044,.8,.146));
   spec=.002;
 }
 ${painted}
 // The broad roof mask clears the relief a metre before the real
 // break. A dark chipped border here would draw a seam across intact
 // roof stock. Its actual torn edges are visible through this mask.
 if(gap<.45&&!(k==3u&&(v.damage.y&32u)!=0u)){
    let chip=h2(floor(masonryUV*vec2f(7.39,12.)));
    let raw=mix(vec3f(.064,.041,.034),vec3f(.39,.333,.276),chip);
    let broken=1.-smoothstep(.026,.115+.17*chip,gap);
    rgb=mix(rgb*(.35+.65*smoothstep(.015,.432,gap)),raw,broken);
    selfLit*=1.-broken;spec*=1.-broken;
 }
 let sh=sunlit(p+.066*n);
 let sunSpec=pow(max(0.,dot(n,normalize(V+light.sun.xyz))),47.)*sh*spec;
 var outColour=rgb*campusDiffuse(p,n,light.sun.xyz,sh,day)+sunSpec*day+selfLit;
 let blastP=p-light.origin.xyz;
 let span=length(blastP);
 let flame=light.flare.w*30./(1.+dot(light.flare.xyz-p,light.flare.xyz-p)*.00068);
 let wave=light.pulse.x;
 let glow=light.pulse.y*(1.-smoothstep(.8,9.+.064*wave,abs(wave-span)));
 let falloff=1./(1.+span*span*.000066);
 let radiant=glow*5.6*falloff+flame+light.origin.w*falloff*2.96;
 outColour+=rgb*vec3f(1.,.51,.21)*radiant*(.6-.38*dot(n,blastP/max(.1,span)));
 return campusAir(outColour,p,dist,cam.at.y,cam.service.y,day);
}
`;
