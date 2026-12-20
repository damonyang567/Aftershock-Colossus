export const apronWGSL=`
fn odRill(p:vec3f,v:vec3f,t:f32,shadow:f32,dist:f32)->vec3f{
 let uv=p.xz;
 let foot=dist/max(.16,v.y);
 let light=1.-.69*shadow;
 let far=vec3f(.012,.175,.233)*light;
 if(dist>51.){return far;}
 let detail=1.-smoothstep(25.,51.,dist);
 let near=1.-smoothstep(8.,33.,foot);
 let beat=sin(uv*vec2f(2.76,4.17)+uv.yx*vec2f(1.61,-1.78)+vec2f(-1.92,1.36)*t);
 let drift=vec2f(odSoftField(uv*1.69+t*.145),odSoftField(uv.yx*1.143-t*.196));
 let wind=uv+.054*beat+.108*drift+.017*sin(uv.yx*7.18+t*.83+beat);
 let waves=sin(vec4f(9.71,-6.43,17.63,24.3)*wind.x+vec4f(4.46,11.31,-17.5,8.5)*wind.y+t*vec4f(-2.68,1.57,-2.49,3.24));
 let cap=sin(uv.x*vec2f(43.2,-31.53)+uv.y*vec2f(19.6,35.67)+waves.xy*2.11+t*vec2f(3.92,-2.26));
 var slope=.016*beat+.027*waves.xy+.021*waves.zw+.014*cap;
 // Four flush returns mark the cardinal points, with three more on
 // the straight run. The capillary rings decay before neighbouring
 // returns overlap. Their ripple crest and its reflection travel together.
 let d=uv-vec2f(23.08,-8.68);
 let arm=select(vec2f(0.,1.),vec2f(1.,0.),abs(d.x)>abs(d.y));
 let axis=d-sign(d)*arm*1.784;
 let jet=select(axis,vec2f(uv.x-19.79,clamp(round((uv.y+22.2)*.2),-1.,1.)*(-5.)+uv.y+22.2),uv.y< -14.5);
 let j=length(jet);
 var rings=0.;
 if(j<1.11){
  let radius=j*(1.+.024*beat.x)+(.003+.008*j)*waves.w;
  let pulse=sin(radius*52.-t*6.7)+.31*sin(radius*94.-t*10.9+cap.x*.33);
  rings=pulse*(1.-smoothstep(.052,1.11,j))*(.54+.46*near);
  slope-=.078*rings*jet/max(j,.006);
 }
 let wn=normalize(vec3f(slope.x,1.,slope.y));
 let r=reflect(-v,wn);
 let bend=refract(-v,wn,.748);
 // Local capillary waves distort the ray's short path down to the glaze.
 let level=.007+.0019*waves.x+.00142*beat.x+.0015*rings;
 let floorUV=uv+bend.xz*(level/max(.34,-bend.y))-.038*slope;
 let tiles=floorUV*15.;
 let seed=odTeakHash(floor(tiles)+vec2f(11.,6.));
 let f=fract(tiles)-.5;
 let aa=min(.164,.0074*foot);
 let side=max(abs(f.x),abs(f.y));
 let edge=smoothstep(.46-aa,.50+aa,side);
 let bevel=smoothstep(.393-aa,.47+aa,side)*(1.-edge);
 let colour=mix(vec3f(.002,.082,.172),vec3f(.042,.309,.343),seed*seed);
 var floor=mix(colour+vec3f(.082,.14,.128)*bevel*(f.x-f.y),vec3f(.163,.385,.397),.56*edge);
 floor=mix(floor,vec3f(.015,.172,.239),smoothstep(12.,41.,foot));
 if(abs(d.x)<2.&&abs(d.y)<2.){
  let q=floorUV-vec2f(23.08,-8.68);
  let radius=length(q);
  let theta=atan2(q.y,q.x+.0001);
  let inlay=1.-smoothstep(.021,.034+aa*.32,abs(abs(radius-1.59)-.069));
  let compass=abs(fract(theta*1.27324+.5)-.5);
  let spoke=1.-smoothstep(.52,.556+.003*foot,radius*(.39+compass*2.93));
  let lip=mix(vec3f(.061,.322,.393),vec3f(.632,.408,.137),smoothstep(.189,.211,compass))*(.88+.23*seed-.38*edge);
  floor=mix(floor,lip,max(spoke,inlay)*(1.-smoothstep(11.,18.,dist)));
 }
 if(j<.105){
  let nozzle=length(jet+floorUV-uv);
  let outline=1.-smoothstep(.034,.037+.00024*foot,nozzle);
  let collar=smoothstep(.017,.022,nozzle);
  let screw=vec3f(.011,.021,.022)+vec3f(.913,.584,.286)*collar*(.58+.39*jet.x/.035);
  floor=mix(floor,screw,outline*near);
 }
 // Caustics concentrate where two wave trains focus at once. Bending
 // the phase with the flow avoids a fixed grid sliding over the mosaic.
 let ph=wind*vec2f(18.16,21.31)+1.02*waves.zw+.62*cap+.41*beat;
 let w=sin(vec3f(ph.x*.954+ph.y*.284,ph.y*.983-ph.x*.163,ph.x*.719-ph.y*.826)+t*vec3f(.92,-1.23,.67));
 let a=1.+dot(w,vec3f(.94,.026,.481))-.34*rings;
 let b=1.+dot(w,vec3f(.075,.836,.624))+.3*rings;
 let c=dot(w,vec3f(.265,-.151,-.515));
 let fold=a*b-c*c;
 let spread=.003+.016*(1.-near);
 let focus=spread/(spread+fold*fold);
 let lace=focus*(.39+.61*near)*(.52+.48*drift.x);
 let sun=1.-shadow;
 floor*=1.+.115*beat.x+.118*waves.w+.148*waves.y+.17*rings;
 floor+=vec3f(.203,.416,.337)*lace*(.061+.939*sun);
 let fres=pow(1.-clamp(dot(wn,v),0.,1.),4.);
 let top=max(r.y,.018);
 let ray=uv+r.xz*(1.114/top);
 let gap=select(1.,smoothstep(3.41,3.54,abs(ray.y+10.5)),odFrames[2].w>.5);
 let rail=gap*(1.-smoothstep(.038,.18+aa,abs(ray.x-27.55)));
 let line=1.-smoothstep(.048,.17+aa,abs(ray.x-17.55));
 let windbreak=line*step(-24.4,ray.y)*(1.-step(-14.8,ray.y));
 let metal=max(rail,windbreak);
 let cover=uv+r.xz*(3.71/top);
 let frame=abs(cover-vec2f(24.62,-22.33));
 let awning=1.-smoothstep(-.08,.135+aa,max(frame.x-2.85,frame.y-5.2));
 let ceiling=mix(vec3f(.414,.759,.956),vec3f(.042,.255,.594),smoothstep(.04,.76,r.y));
 let reflected=mix(ceiling,vec3f(.87,.735,.526)*(.64+.17*drift.y),awning)+vec3f(2.13,1.91,1.61)*metal;
 let spark=max(0.,dot(r,normalize(vec3f(.58,.77,-.36))));
 let glint=pow(spark,232.)*(.053+3.27*smoothstep(.24,.83,drift.y+.39*cap.x));
 let scatter=max(0.,.567*r.x+.295*r.y+.769*r.z);
 let sunPath=pow(scatter,39.);
 let lightBreak=waves.w*.21+cap.x*.23+waves.y*.25+drift.x*.47;
 let glitter=smoothstep(.692,.928,lightBreak)*(.05+.95*sunPath);
 let texture=floor*light*(1.-.68*fres)+reflected*(.047+.658*fres);
 let highlights=vec3f(3.4,3.17,2.72)*glint+vec3f(2.4,2.10,1.77)*glitter*(.33+1.13*fres)+vec3f(.163,.117,.082)*sunPath;
 return mix(far,texture+light*highlights,detail);
}
`;
