// Emergency power comes up as the ship settles. Positions are in the ship
// frame, including the height of each deck relative to the moving water.
export const distressWGSL = `
// Keep the lens sharp and feather the spill to zero in squared metres.
fn odDistressSpill(r2:f32,rate:f32,limit2:f32)->f32{
 let edge=max(0.,1.-r2/limit2);
 return edge*edge/(1.+rate*r2);
}
fn odDistress(p:vec3f,n:vec3f,v:vec3f,base:vec3f,colour:vec3f,m:u32,t:f32,sink:f32)->vec3f{
 if(sink<=.01){return colour;}
 let grade=smoothstep(.15,12.,sink);
 let trim=odFrames[46].xy;
 let clearance=p.y-sink+dot(trim,vec2f(p.x,-p.z));
 if(clearance<=-.25){return colour;}
 let dry=smoothstep(-.25,1.7,clearance);
 let x=abs(p.x);
 // A narrow wet band follows the sea even as the deck lists. Catch the
 // pale horizon on grazing faces and darken the paint beneath the sheen.
 var wet=0.;
 var sheen=0.;
 if(clearance<2.4){
  wet=smoothstep(-.25,.16,clearance)*(1.-smoothstep(.18,2.4,clearance));
  let eye=clamp(dot(n,v),0.,1.);
  let grazing=1.-eye;
  let reflected=2.*eye*n-v;
  let horizon=reflected.y+dot(trim,vec2f(reflected.x,-reflected.z));
  sheen=wet*(.008+.071*grazing*grazing)/(1.+32.*horizon*horizon);
 }
 var glow=vec3f(0.);
 let amber=vec3f(1.,.405,.093);
 // Bounce the slide fire off its supports and the flume underside. The
 // separate fire pass owns the charred deck and the flame itself.
 if(p.y>44.09&&p.y<59.&&abs(p.x-18.3)<12.&&abs(p.z-37.8)<12.){
  let source=vec3f(18.3,44.35,37.8);
  let depthAtFire=sink-trim.x*source.x+trim.y*source.z;
  let heat=smoothstep(2.,3.5,sink)*(1.-smoothstep(42.,44.46,depthAtFire));
  let gust=sin(2.49*t);
  let incident=source-p+normalize(vec3f(trim.x,1.,-trim.y))*(1.85+.39*gust);
  let r2=dot(incident,incident);
  let light=incident*inverseSqrt(max(.001,r2));
  let facing=max(.0,dot(n,light));
  let glint=max(.0,dot(reflect(-light,n),v));
  let s4=glint*glint*glint*glint;
  let pulse=.85+.15*gust+.068*sin(9.63*t)+.054*sin(13.1*t);
  let intensity=heat*pulse*(1.-smoothstep(35.,109.,r2))/(1.+.189*r2);
  glow+=vec3f(1.,.213,.024)*intensity*(.101+facing*(.36+1.84*base+2.12*s4*s4*s4));
 }
 // Recover the same RGB565 station and deck address used for the doors.
 // Reconstruct only on the panel family, never on ordinary painted steel.
 if(m==0u&&p.y>15.&&p.y<44.&&(x>21.2||p.z>148.)&&p.z>=-141.01&&base.r>.405&&base.r<.559){
  let rgb=vec3u(sqrt(base)*vec3f(31.,63.,31.)+.5);
  let bits=(rgb.r<<11u)|(rgb.g<<5u)|rgb.b;
  let j=(bits>>4u)&31u;
  if((bits&0xe000u)==0xa000u&&j<25u&&(bits&15u)!=0u){
   let k=(bits>>9u)&7u;
   let rooms=f32(bits&15u);
   let window=(bits&4096u)!=0u;
   let roomY=odHotelLevels[k];let ceiling=odHotelLevels[k+1u]-.34;
   let dy=p.y-roomY;
   let hh=ceiling-roomY;
   let h=dy/hh;
   var axis=vec2f(0.,1.);
   var span=1.;
   var along=0.;
   if(j<19u){
    let start=odHotelStations[j];
    span=(odHotelStations[j+1u]-start)/rooms;
    along=(p.z-start)/span;
   }else{
    let climb=select(0.,clamp((dy-.075)/(hh-.075),0.,1.),window);
    let inset=mix(odHotelOffsets[k],odHotelOffsets[k+1u],climb);
    let depthM=select(.175-.2*dy,2.52,window);
    let a=odHotelAft(j-19u,inset,depthM);
    let b=odHotelAft(j-18u,inset,depthM);
    axis=normalize(b-a);
    span=length(b-a)/rooms;
    along=dot(vec2f(x,p.z)-a,axis)/span;
   }
   along=clamp(along,0.,rooms-.0003);
   let id=vec3f(floor(along)+f32(j)*13.,f32(k),sign(p.x));
   var q=fract(id*vec3f(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   let seed=fract((q.xxy+q.yzz)*q.zyx);
   let panel=fract(along);
   let side=select(1.,-1.,seed.z>.5);
   let eye=max(.08,dot(n,v));
   let viewU=dot(axis,vec2f(sign(p.x)*v.x,v.z));
   let uv=vec2f((panel-.5)*side,h)-vec2f(viewU*.37*side/span,v.y*.37/hh)/eye;
   let bright=smoothstep(.42,.62,seed.y);
   let lamp=mix(amber,vec3f(1.,.619,.254),seed.x);
   let shade=clamp(1.-abs(panel-.5)*1.93,0.,1.);
   let cove=smoothstep(.05,.49,h)*(1.-smoothstep(.86,.995,h));
   let pool=vec2f((uv.x-.076)*6.15,(uv.y-.57)*5.1);
   let spot=1./(1.+dot(pool,pool));
   let fold=.74+.26*cos((uv.x+.49)*span*21.);
   let lit=vec2f((uv.x-.076)*span,(uv.y-.57)*hh);
   let edge=uv.x+.49;
   let open=smoothstep(-.018,.025,min(edge-(.08+.65*seed.x),.945-edge+.035*seed.y));
   // A small lampshade is seen through an open curtain. Closed pleats
   // diffuse the same source, so no hard outline shines on top of them.
   let outline=max(abs(lit.x)-.153+lit.y*.26,abs(lit.y)-.091);
   let far=smoothstep(23.,117.,length(camera.at-p));
   let shadeEdge=1.-smoothstep(-.017,.026+.109*far,outline);
   let stem=(1.-smoothstep(.006,.021,abs(lit.x)))*smoothstep(-.62,-.60,lit.y)*(1.-step(-.071,lit.y));
   // The stem rests on a polished brass foot and casts a thin ellipse
   // of light on the nightstand. Fade subpixel details on distant decks.
   let table=vec2f(lit.x*2.52,(lit.y+.628)*26.);
   let top=1.-smoothstep(.68,1.34,dot(table,table));
   let foot=1.-smoothstep(.57,1.28,dot(table,table*vec2f(10.,2.)));
   let joinery=(1.-far)*(.35*stem+.087*top+.26*foot);
   let fabric=(.211*cove+.528*spot*spot)*fold;
   let glowing=1.082*spot*spot+joinery+(2.375+.76*far)*shadeEdge;
   let fire=bright*(.046*cove+mix(fabric,glowing,open));
   let glass=mix(.28,1.,smoothstep(.013,.034,abs(panel-.5)))*smoothstep(.01,.043,min(panel,1.-panel));
   // Cabin circuits fade ahead of the rising water. Emergency markers
   // stay on until the water reaches them.
   let supply=smoothstep(.0,2.8,clearance-dy);
   glow=lamp*supply*select(.043*bright*shade,.027*cove*shade+glass*fire,window);
  }
 }
 // The forward mast, Jackstaff and bridge wing sidelights retain their
 // maritime colours. Only the red obstruction lamps have a slow pulse.
 let port=vec3f(1.,.019,.004);
 let starboard=vec3f(.008,1.,.289);
 if(p.z< -130.&&p.y>26.&&p.y<44.){
  let wing=abs(vec3f(x,p.y,p.z)-vec3f(24.847,33.27,-140.707));
  let wingFace=max(wing.x-.231,max(wing.y-.134,wing.z-.412));
  let jaw=vec3f(x,p.y,p.z)-vec3f(.8,29.943,-178.438);
  let cover=min(max(.0,wingFace),max(.0,length(jaw)-.113));
  let light=mix(port,starboard,step(0.,p.x));
  let lens=1.-smoothstep(.0,.047,cover);
  glow+=light*(6.83*lens+.19*odDistressSpill(cover*cover,88.,1.44));
  let mast=vec3f(abs(x-15.43)-1.33,p.y-42.37,p.z+133.59);
  let rr=dot(mast,mast);
  let power=.16+.84*smoothstep(.09,.91,sin(t*3.731));
  glow+=port*power*(15.*(1.-smoothstep(.018,.081,rr))+.74*odDistressSpill(rr,13.,2.56));
  // Lit strip along the underside of the bridge visor.
  if(x>15.9&&p.z< -140.68&&p.y>32.2&&p.y<33.81){
   let teardrop=vec2f(p.y-33.22,p.z+142.01);
   let line=dot(teardrop,teardrop);
   let spaced=(fract((x-16.)*.412)-.5)/.412;
   let pool=odDistressSpill(line+spaced*spaced,9.,1.44);
   glow+=amber*(.022*odDistressSpill(line,15.,1.44)+.229*pool);
  }
 }
 if(p.z>122.&&p.y>47.){
  let m1=vec3f(x-12.66,p.y-57.59,p.z-127.14);
  let m2=p-vec3f(-22.5,49.916,153.1);
  let rs=min(dot(m1,m1),dot(m2,m2));
  let high=.19+.81*smoothstep(.0,.91,sin(t*3.731+.27));
  glow+=port*high*(19.*(1.-smoothstep(.038,.091,rs))+.81*odDistressSpill(rs,12.,4.));
 }
 // The recovery davits carry alternating outboard obstruction lamps.
 // Consecutive banks have different spacing on each side of the hull.
 if(x>29.12&&p.y>15.46&&p.y<17.78&&p.z> -122.8&&p.z<124.9){
  var lead=select(-117.,7.,p.z> -18.45);
  var pitch=select(18.,16.,p.z> -18.45);
  if(p.x<0.){
   lead=select(-117.,-60.,p.z> -69.5);
   pitch=select(19.,18.,p.z> -69.5);
  }
  let bank=round((p.z-lead)/pitch);
  let z=select(lead+pitch*bank,-10.,p.x>0.&&abs(p.z+10.)<8.5);
  let arm=vec3f(x-30.85,p.y-16.935,p.z-z-4.57);
  let d2=dot(arm,arm);
  let pulse=.29+.71*smoothstep(-.1,.92,sin(t*3.731-.42));
  let zone=select(.028,1.,abs(fract((z+27.)*.018)-.5)>.31);
  glow+=port*pulse*zone*(7.3*(1.-smoothstep(.016,.078,d2))+.45*odDistressSpill(d2,8.,1.44));
 }
 // Warm recessed downlights above the perimeter handrail and their
 // elongated pools on the teak. A shattered rail disconnects that circuit.
 if(x>23.&&x<28.14&&p.y>43.96&&p.y<45.34&&p.z>=-73.&&p.z<=173.58){
  let gap=p.x>0.&&p.z> -14.&&p.z< -7.&&odFrames[2].w>.5;
  var station=select(-73.,-39.,p.z>=-39.);
  var interval=select(34./13.,2.75,p.z>=-39.);
  if(p.z>=49.){station=49.;interval=124.58/46.;}
  else if(p.x>0.&&p.z>=-39.){
   station=select(select(-39.,-14.,p.z>=-14.),-7.,p.z>=-7.);
   interval=select(select(25./9.,7./3.,p.z>=-14.),2.8,p.z>=-7.);
  }
  let along=p.z-station;
  let dz=along-round(along/interval)*interval;
  let fixture=vec3f(x-27.55,p.y-44.91,dz);
  let r2=dot(fixture,fixture);
  let toe=vec2f((x-27.17)*1.06,dz*1.61);
  let falloff=1./(1.+dot(toe,toe));
  let down=smoothstep(.0,.59,-fixture.y)*max(.0,n.y);
  let bleed=falloff*falloff*down;
  let lens=3.28*odDistressSpill(r2,129.,1.21);
  if(!gap){glow+=amber*((.068+.37*base)*bleed+vec3f(lens));}
 }
 // Recessed aisle lamps at the actual stair treads. Their amber emission
 // reaches the adjacent stone but falls away before the next step.
 if(p.z< -81.&&p.z> -97.&&x<6.25&&p.y>34.&&p.y<44.12){
  let stepNo=floor((-p.z-81.)/.41);
  let front=p.z+81.+(stepNo+1.)*.41;
  let rise=p.y-(44.-.25*(stepNo+1.));
  let distance2=(front-.113)*(front-.113)+rise*rise;
  let edge=smoothstep(3.32,4.51,x);
  glow+=amber*(.07+.194*edge)/(1.+54.*distance2);
 }
 // Let a little warm spill linger on wet surfaces as the lamps go under.
 let response=dry+.12*wet*(1.-dry);
 return colour*(1.-.085*grade*wet)+grade*(vec3f(.54,.76,1.)*sheen+response*glow);
}
`;
