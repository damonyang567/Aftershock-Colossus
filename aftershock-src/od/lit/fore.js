// The same optically tiled ceramic is used on the lido and on the spas.
export const spaWGSL = `
// Refract into the circular mosaic wall or the submerged, curved seat.
// The outlet jets push a chain of bubbles along the inside rim, with
// shorter capillary ripples above the streams and slower water in the core.
fn odSpa(p:vec3f,v:vec3f,env:vec3f,shade:f32,t:f32)->vec3f{
 let fore=p.z< -156.82;
 let centre=select(vec2f(7.35,-151.87),vec2f(4.91,-161.76),fore);
 let radius=select(2.638,1.968,fore);
 let q=p.xz-vec2f(sign(p.x)*centre.x,centre.y);
 let r=length(q);
 let wall=radius-r;
 let rad=q/max(.001,r);
 let tangent=vec2f(-rad.y,rad.x);
 let eye=distance(camera.at,p);
 let sun=1.-.73*shade;
 let fine=1.-smoothstep(7.,33.,eye/max(.29,abs(v.y)));
 // The plumes travel around the bath in the recirculating flow. Swirl
 // is strongest across the top of the submerged peripheral seat.
 let phase=t*.54+p.x*.034;
 let drift=vec2f(cos(phase),sin(phase));
 let turn=vec2f(dot(q,drift),dot(q,vec2f(-drift.y,drift.x)));
 let field=odSoftField(turn*3.7+vec2f(t*.19,t*.36));
 let a=sin(q*6.07+2.75*turn.yx+field*1.7+vec2f(1.43,-1.75)*t);
 let b=sin(turn*16.2+a.yx*1.31+t*vec2f(2.26,-2.06));
 let bore=sin(atan2(rad.y,rad.x+.0001)*8.+2.42*wall+.38*field);
 let jet=smoothstep(.21,.92,bore)*(1.-smoothstep(.18,.88,wall));
 let ripple=rad*sin(wall*32.3+t*4.17+3.82*field);
 let slope=.031*a+(.013+.021*fine)*b+.054*jet*ripple-
   .084*rad*(1.-smoothstep(.0,.041,wall));
 let normal=normalize(vec3f(slope.x,1.,slope.y));
 let mirror=reflect(-v,normal);
 let polar=clamp(dot(v,normal),0.,1.);
 let fres=.026+.84*pow(1.-polar,5.);
 let ray=refract(-v,normal,.7502);
 let aa=max(.0001,dot(ray.xz,ray.xz));
 let bb=dot(q,ray.xz);
 let side=(sqrt(max(.0,bb*bb+aa*max(.0,radius*radius-r*r)))-bb)/aa;
 let seat=.354/max(.17,-ray.y);
 let ledge=length(q+ray.xz*seat);
 let floorRun=mix(.728/max(.17,-ray.y),seat,smoothstep(radius-.64,radius-.59,ledge));
 let run=min(side,floorRun);
 let hit=q+ray.xz*run;
 let tileUV=select(hit,vec2f(atan2(hit.y,hit.x+.0001)*radius,-ray.y*run),side<floorRun);
 var floorCol=vec3f(.028,.331,.39);
 if(eye<30.){
  let lens=odLidoFold(hit*1.29,t*1.16,eye);
  let tile=odLidoTiles(tileUV,eye/max(.28,polar));
  floorCol=mix(floorCol,tile*.72+vec3f(.014,.113,.136),fine);
  floorCol*=.89+.18*lens.y;
  floorCol+=sun*vec3f(.42,.94,.94)*(.28+.72*fine)*lens.x;
 }
 let bright=mix(vec3f(.016,.156,.22),floorCol,exp(-vec3f(.78,.243,.181)*run));
 let glow=vec3f(.017,.061,.057)*smoothstep(.0,.16,wall);
 let rimShade=.59+.41*smoothstep(.0,.12,wall);
 var water=(bright+glow)*(.24+.86*sun)*rimShade;
 // A fine and broad component preserve the white of the bubbling outlets
 // from the wheelhouse, without shimmering when the camera pulls away.
 let bubbles=odSoftField(25.3*turn+2.27*b+tangent*field*3.7);
 let bead=odSoftField(86.2*q+turn*6.4+a*2.54+t*.84);
 let plume=jet*(.46+.54*field)+.31*(1.-smoothstep(.0,.16,wall));
 let aerated=smoothstep(.015,.62,plume+.16*(field-.5));
 let brightFoam=mix(.69,smoothstep(.31,.75,.58*bubbles+.42*bead),fine);
 let foam=.78*brightFoam*aerated;
 water=mix(water,vec3f(.611,.923,.969)*(.39+.68*sun),foam);
 let sky=mix(vec3f(.062,.186,.255),vec3f(.43,.721,.975),smoothstep(.02,.53,mirror.y));
 var image=mix(sky,env,.31);
 if(mirror.z>.13){
  let ship=p.xy+mirror.xy*((-143.15-p.z)/mirror.z);
  let band=(1.-smoothstep(9.5,11.6,abs(ship.x)))*smoothstep(29.42,30.,ship.y)*(1.-smoothstep(32.58,33.18,ship.y));
  image=mix(image,vec3f(.027,.097,.117),.76*band);
 }
 let spark=max(.0,dot(mirror,normalize(vec3f(.58,.77,-.36))));
 // Aerated patches break up the reflected sky and the pinpoint sun.
 return mix(water,image,fres*(1.-.70*foam))+sun*(1.-.90*foam)*vec3f(1.,.951,.81)*(pow(spark,422.)*3.61+pow(spark,66.)*.26);
}
`;
