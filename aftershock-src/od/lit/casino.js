// Finishes unique to the casino. The gaming cloth and the lacquered floor
// stay in passenger-deck coordinates while the whole ship lists.
export const casinoDetail = `
// The staircase displaces a booth and leaves a gap in the column lights.
// Reflections and floor contacts use the same three marble bases.
fn odCasinoPillar(z:f32)->f32{
 return min(abs(z+14.9),min(abs(z-5.08),abs(z-15.01)));
}
fn odCasinoBooth(z:f32)->f32{
 return select(select(-10.3,-.45,z> -5.375),select(9.4,18.3,z>13.85),z>4.475);
}
fn odCasinoFoot(x:f32,z:f32)->f32{
 if(x< -17.2){
  let end=odCasinoPillar(z);
  if(end<1.11){
   let column=sqrt(odFootRadius2(x+19.7,end))-.84;
   let pot=sqrt(odFootRadius2(x+18.05,end))-.50;
   return odFootFalloff(min(column,pot));
  }
 }
 if(x> -8.7&&abs(z-8.5)<4.46){
  let bay=min(5.,max(0.,round((z-4.95)/1.42)));
  let dz=abs(z-4.95-1.42*bay);
  let cabinet=max(abs(x+6.59)-.505,dz-.635);
  let stool=sqrt(odFootRadius2(x+8.06,dz))-.312;
  return odFootFalloff(min(cabinet,stool));
 }
 let u=x+15.65;
 let v=z-10.23;
 if(abs(u)>2.7||abs(v)>2.7){return 1.;}
 // Compare squared distances first. Only the nearest chair needs a root.
 let east=min(odFootRadius2(u-2.086,v+.380),odFootRadius2(u-1.383,v+1.607));
 let west=min(odFootRadius2(u+1.413,v+1.581),odFootRadius2(u+1.16,v-1.774));
 let seat=sqrt(min(min(east,west),odFootRadius2(u-.023,v+2.12)))-.312;
 let table=sqrt(odFootRadius2(u,v));
 let canopy=.59+.41*smoothstep(1.22,2.18,table);
 return min(canopy,odFootFalloff(min(table-.91,seat)));
}
// A three by five engraving die. Use only inside the inset number plaques.
fn odCasinoLabel(loc:vec2f,id:u32)->f32{
 let single=id<10u;
 let at=vec2f(loc.x+select(select(2.,-2.,loc.x>0.),0.,single),loc.y);
 if(any(abs(at)>=vec2f(1.5,2.5))){return 0.;}
 let alphabet=array<u32,10>(31599u,29850u,29671u,31207u,18925u,31183u,31695u,9383u,31727u,31215u);
 let digit=select(id/10u,id%10u,single||loc.x>0.);
 let cell=vec2u(at+vec2f(1.5,2.5));
 return f32((alphabet[digit]>>(cell.y*3u+cell.x))&1u);
}
fn odCasinoDetail(p:vec3f,n:vec3f,v:vec3f,m:u32,base:vec3f,c:vec3f)->vec3f{
 let nd=clamp(dot(n,v),.001,1.);
 let r=reflect(-v,n);
 let warm=vec3f(1.,.535,.194);
 let eye=length(camera.at-p);
 let aa=eye*.00146;
 let col=c;
 if(p.y<16.018&&n.y>.8&&m==4u){
  // Matched herringbone veneers: alternate growth axes, cut, pores and
  // a rubbed clear coat. Joints fade when they subtend less than a pixel.
  let row=(p.x+18.67)*.69;
  let fold=abs(fract(row*.5)*2.-1.);
  let grainZ=(p.z+fold*1.35)*4.66;
  let plank=vec2f(floor(row),floor(grainZ));
  let seed=odTeakHash(plank);
  let local=vec2f(1.44*fract(row),.215*fract(grainZ));
  let coarse=odSoftField(local*vec2f(1.48,18.)+seed*19.);
  let fibre=odSoftField(local*vec2f(7.25,81.5)+vec2f(seed*11.,.67*coarse));
  let ridge=2.*coarse+2.2*fibre+local.y*141.+sin(local.x*5.8+seed*13.)*1.84;
  let fine=1.-smoothstep(.004,.029,aa/max(.24,nd));
  let cut=min(min(local.x,1.44-local.x),min(local.y,.215-local.y));
  let seam=(1.-smoothstep(.0001,.0035+aa,cut))*(.0035/(.0035+aa));
  let brash=(seed-.5)*.34+(coarse-.5)*.32+fine*((fibre-.5)*.34+.057*sin(ridge));
  let k=(-6.61-p.x)/max(.05,r.x);
  let yz=p.yz+k*r.yz+vec2f(brash*.21,brash*.17);
  let arc=length(yz-vec2f(18.8,0.));
  let brass=odRoomShine(arc-2.82,.28)*smoothstep(.06,.33,r.x)*smoothstep(16.9,17.85,yz.x);
  let daylight=(1.-smoothstep(22.,24.,abs(yz.y)))*odRoomShine(odRoomRepeat(yz.y-3.55,7.1),.23)*odRoomShine(yz.x-18.6,1.44);
  let sheen=.9+.36*brash;
  let polish=warm*(.082*brass+.128*daylight*smoothstep(.0,.3,r.x));
  return (col*vec3f(.95,1.056,1.18)*(1.+brash)+polish*sheen)*(1.-.54*seam);
 }
 // The suspended amber glass picks up each ceiling ribbon as a reflection,
 // with a hot incandescent core and a thin internal caustic on the rim.
 if(m==1u&&length(p.xz-vec2f(-15.61,2.14))<3.1&&p.y>19.35&&p.y<26.3){
  let core=odRoomShine(1.-nd,.038);
  let rim=odRoomShine(nd-.195,.079);
  let strip=odRoomShine(r.y-.28+r.z*.22,.026)+.81*odRoomShine(r.x+.39,.031);
  let glint=odRoomShine(1.-dot(r,vec3f(-.277,.848,-.451)),.008);
  let flare=odRoomShine(odRoomRepeat(atan2(n.x,n.z),.523599),.038)*(1.-smoothstep(.28,.73,abs(n.y)));
  return col*.18+vec3f(1.,.261,.029)*(.046+1.77*rim+1.38*strip+1.29*core)+warm*(3.8*core*core+7.6*glint+1.25*flare);
 }
 let table=p.xz-vec2f(-15.65,10.23);
 let dist=length(table);
 if(dist<1.81&&p.y>16.548&&p.y<17.51){
  let wheel=table-vec2f(-.266,.02);
  let radius=length(wheel);
  let h=p.y-16.97;
  // Project a pixel onto the surface before filtering the fine print.
  let footprint=aa/max(.23,nd);
  let fine=1.-smoothstep(.002,.009,footprint);
  // Both staggered ranks share the mesh's five baked Z offsets.
  var occlusion=0.;
  if(table.y>.948&&table.y<1.302&&table.x>-.264&&table.x<.502&&(m==10u||m==9u)){
   let ranks=array<f32,5>(1.045,1.056356,1.037658,1.038392,1.056615);
   let pair=clamp(round((table.x+vec2f(.17,.098))/.144),vec2f(0.),vec2f(4.,3.));
   let front=table-vec2f(-.17+.144*pair.x,ranks[u32(pair.x)]);
   let rear=table-vec2f(-.098+.144*pair.y,ranks[u32(pair.y)]+.153);
   let d=select(front,rear,dot(rear,rear)<dot(front,front));
   let ring=length(d);
   occlusion=.72*(1.-smoothstep(.054,.073,ring));
   if(m==9u&&ring<.064&&h>.011){
    // Twin inserts wrap over the bevel and meet the top chip's seal.
    let layer=(h-.012)/.0145;
    let groove=abs(layer-round(layer));
    let lip=1.-smoothstep(.025,.22+.24*(1.-fine),groove);
    let cap=smoothstep(.35,.9,abs(n.y));
    var inlay=0.;
    if(ring>.039){
     let angle=odRoomRepeat(atan2(d.y,d.x)+floor(layer-.25*cap)*.038,1.04719755);
     let bar=1.-smoothstep(.044,.073+12.*footprint,abs(angle-.115));
     inlay=smoothstep(.039,.044,ring)*mix(.22,bar,fine);
    }
    let face=odRoomShine(abs(ring-.031)-.004,.0015);
    let pip=1.-smoothstep(.014,.016+footprint,abs(d.x)+.78*abs(d.y));
    let foil=vec3f(1.07,.86,.54);
    let insert=select(foil,vec3f(.105,.045,.024),base.g>.47);
    let clay=mix(col*.86,insert,.81*inlay+.74*cap*pip*fine);
    return clay*(1.-.65*lip*(1.-cap)*fine)+foil*cap*face*.58*fine;
   }
  }
  if(m==10u&&h<.015){
   // Woven lozenges under the ink and champagne double rules.
   let nap=odSoftField(table*vec2f(183.,244.))-.5;
   let edge=odRoomShine(dist-1.445,.071)+odRoomShine(radius-.814,.059);
   let band=min(abs(dist-1.404),abs(radius-.897));
   let line=odRoomShine(band-.012,.0028+.38*footprint);
   let tile=abs(fract(table*vec2f(11.,7.)+.5)-.5);
   let weave=odRoomShine(tile.x+tile.y-.5,.037);
   let grain=1.+fine*(nap*.39+.112*weave);
   let felt=col*vec3f(.66,.88,1.09)*(1.-.54*edge)*grain;
   return (felt+warm*(.49*line*fine))*(1.-occlusion);
  }
  if(abs(h-.019)<.0008&&abs(table.x-.813)<.287&&table.y> -1.031&&table.y<.978){
   // Clipped keylines and paired pips clear the digits on every plaque.
   let zero=table.y< -.901;
   let payout=table.y>.86;
   let grid=(table-vec2f(.531,-.8925))/vec2f(.188,.145);
   let cell=select((fract(grid)-.5)*vec2f(.188,.145),table-vec2f(.812,-.9655),zero);
   let pos=select(cell,vec2f(cell.x,table.y-.921),payout);
   let q=abs(pos);
   let width=select(.09,.278+.88189*(table.y+.902),zero);
   let margin=vec2f(width,select(select(.0685,.0545,payout),.0635,zero))-q;
   let cut=min(min(margin.x,margin.y),.7071*(margin.x+margin.y-.014));
   let rule=odRoomShine(cut-.008,.0014+.32*footprint);
   let pip=abs(q.x-select(.066,.119,zero))+.68*q.y;
   let diamond=1.-smoothstep(.006,.009+footprint,pip);
   let number=select(1u+u32(grid.x)+3u*u32(max(0.,grid.y)),0u,zero);
   let glyph=select(pos,vec2f(pos.x+select(.029,-.029,pos.x>0.),pos.y),payout);
   let label=odCasinoLabel(glyph*vec2f(81.,72.),select(number,select(2u,1u,pos.x>0.),payout));
   let dots=select(0.,1.-smoothstep(.003,.005+footprint,max(q.x,abs(q.y-.012))),payout);
   let ink=max(label,dots)*(1.-smoothstep(.004,.012,aa));
   let field=col*(.59+.12*smoothstep(.0,.024,cut));
   return mix(field,vec3f(.81,.632,.346),max(ink,fine*(.46*rule+.79*diamond)));
  }
  if((m==9u||m==10u)&&radius>.429&&radius<.634&&abs(h-.112-(radius-.435)*.121053)<.001){
   let pocket=fract(atan2(wheel.y,wheel.x)*.15915494)*37.;
   let sequence=array<u32,37>(0u,32u,15u,19u,4u,21u,2u,25u,17u,34u,6u,27u,13u,36u,11u,30u,8u,23u,10u,5u,24u,16u,33u,1u,20u,14u,31u,9u,22u,18u,29u,7u,28u,12u,35u,3u,26u);
   let label=odCasinoLabel(vec2f((.455-fract(pocket))*9.6,(radius-.534)*59.),sequence[min(36u,u32(pocket))]);
   return mix(col*.84,vec3f(1.64,1.4,.92),label*(1.-smoothstep(.004,.009,aa)));
  }
  if(m==4u||m==11u||m==2u){
   let strip=odRoomShine(r.y-.16-r.x*.17,.03)+odRoomShine(r.y+.275+r.z*.12,.026);
   let slot=odRoomShine(odRoomRepeat(r.x+.037*p.y,.425),.037)*odRoomShine(r.y,.48);
   let streak=odRoomShine(r.x-.49,.076)*odRoomShine(r.y,.71);
   let rim=1.-nd;
   let glint=strip*.51+slot*.96+streak*.48;
   if(m==11u){
    // Ten stitches per rail facet. Correct chord sag on the 48-sided sweep.
    let turn=atan2(table.y,table.x)*.15915494;
    let facet=(fract(turn*48.)-.5)*.13089969;
    let seatRadius=dist*(1.00214567-.501073*facet*facet);
    let channel=abs(seatRadius-1.6315)-.0735;
    let welt=odRoomShine(channel,.0045+.27*min(.012,footprint));
    let seam=odRoomShine(channel+.009,.0022+.28*footprint);
    let pebbles=odSoftField(table*172.)-.5;
    let stitch=1.-smoothstep(.21,.39,abs(fract(turn*480.)-.5));
    let nap=1.+.21*pebbles*fine-.47*welt*(.4+.6*fine)-.19*seam*fine;
    let gloss=odRoomShine(r.y-.71,.19);
    let thread=seam*stitch*fine;
    return col*vec3f(.78,.83,.926)*nap+vec3f(1.,.865,.629)*(.15*glint+.31*rim*rim+.16*gloss+.54*thread);
   }
   let shell=odSoftField(vec2f(radius*83.,p.y*171.)+n.xz*1.7)-.5;
   let highlight=select(.24,1.73,m==2u);
   let leaf=odRoomShine(r.y-.307+.15*r.x,.02)*odRoomShine(r.x+.39,.318);
   let ridged=odRoomShine(odRoomRepeat(p.y,.067),.004);
   let pattern=select(1.-.32*ridged+.10*sin(580.*h+2.4*shell),1.,m==2u);
   return col*(.692+shell*.45)*pattern+vec3f(1.,.62,.265)*(glint*highlight+.056*rim+1.12*leaf);
  }
 }
 if(n.y< -.91&&p.y>28.43){
  // Recessed ribbon ceiling with a dim reveal and warm pin lights.
  let delta=abs(p.x+16.27+2.45*sin(.242*p.z));
  let cove=odRoomShine(delta-3.41,.035+.43*aa);
  let rim=odRoomShine(delta-3.41,.42);
  let pin=odRoomPool(vec2f(delta-2.81,odRoomRepeat(p.z+.87,2.07))*7.7);
  let returnEdge=odRoomShine(delta-3.58,.083);
  return col*(.58+.22*smoothstep(3.48,3.68,delta)-.45*returnEdge)+warm*(2.74*cove+.089*rim+2.11*pin);
 }
 if(n.y< -.89&&abs(p.y-23.36)<.057){
  let edge=p.x+10.2-1.2*cos((p.z+17.)*.30);
  let rib=odRoomRepeat(edge,.117);
  let spot=odRoomPool(vec2f(edge-.58,odRoomRepeat(p.z-1.,2.))*2.82);
  return col*(.32+.73*smoothstep(.001,.029,rib))+warm*(.21*spot+.046*odRoomShine(rib-.02,.011));
 }
 if(abs(p.z)>23.471&&abs(n.z)>.9&&p.y<23.25&&p.x< -7.07&&m!=2u&&m!=1u){
  let slat=odRoomRepeat(p.x+13.,.137);
  let panel=odRoomRepeat(p.x+13.,2.125);
  let raised=odRoomShine(panel-.068,.02);
  let fade=1.-smoothstep(15.,48.,eye);
  let bulb=odRoomShine(p.y-22.89,.96)*odRoomShine(panel-.6,.43);
  return col*(.54+.32*smoothstep(.007,.038,slat)*fade)+warm*(.34*raised+.227*bulb);
 }
 if(m==8u&&abs(n.y)<.89){
  let z=select(p.z,p.x,abs(n.x)<.5);
  let uv=vec2f(z+.64*p.y,p.y-.32*z);
  let vein=odSoftField(uv*vec2f(1.86,.686));
  let layer=odSoftField(uv*vec2f(5.7,1.68)+1.7*vein);
  let seam=odRoomShine(vein-.473+.31*(layer-.5),.027+.36*aa);
  let glare=odRoomShine(r.x+.42+r.z*.25,.117)*odRoomShine(r.y,.46);
  let highlight=odRoomShine(r.y-.381-.14*r.z,.052);
  return col*vec3f(.715,.789,.872)*(.85+.28*vein+.142*(layer-.5)-.218*seam)+vec3f(1.,.711,.472)*(.17*glare+.114*highlight);
 }
 if(m==4u&&p.x> -7.16&&p.y>16.3&&abs(n.x)>.71){
  let rib=odRoomRepeat(p.z,.119);
  let flute=smoothstep(.00,.045,rib);
  let sheen=odRoomShine(rib-.019,.007);
  let halo=odRoomShine(odRoomRepeat(p.z-2.34,5.01),.53)*odRoomShine(p.y-18.79,1.61);
  return col*(.43+.62*flute)+warm*(.031*sheen+.083*halo)*(1.-smoothstep(12.,34.,eye));
 }
 if(m==10u&&abs(p.y-16.014)<.0015&&p.x< -17.17){
  let booth=vec2f(p.x+20.99,p.z-odCasinoBooth(p.z));
  let d=length(booth);
  let a=atan2(booth.y,booth.x);
  let wind=sin(d*8.92+.72*cos(a*9.));
  let wave=sin(3.*wind+a*17.+d*1.58);
  let trim=odRoomShine(d-3.24,.018)+odRoomShine(d-3.08,.019);
  let curves=odRoomShine(wave+.34*sin(13.*a),.134);
  let contact=smoothstep(.39,.78,d)*(.31+.69*smoothstep(.04,.45,abs(d-2.11)+smoothstep(-.2,.42,booth.x)));
  return (col*.14+vec3f(.005,.017,.044)+warm*(.37*trim+.118*curves))*contact;
 }
 if(p.x> -7.53&&p.x< -7.08&&p.z>4.29&&p.z<12.76&&p.y>16.21&&p.y<19.38){
  let dz=odRoomRepeat(p.z-4.95,1.42);
  let fan=length(vec2f(dz,p.y-18.67));
  let strip=odRoomShine(dz-.54,.022);
  if(abs(p.y-17.93)<.409&&dz<.478&&p.x> -7.158){
   let reel=odRoomRepeat(p.y-17.93,.265);
   let glint=odRoomShine(reel-.065,.016);
   let chrome=odRoomShine(odRoomRepeat(dz,.31)-.139,.013);
   let curve=1.-smoothstep(.012,.14,reel);
   return col*(.49+.37*curve)+vec3f(1.,.787,.496)*(.167*glint+.57*chrome);
  }
  let disk=odRoomShine(fan-.46,.017)*step(18.671,p.y);
  let bulb=odRoomShine(odRoomRepeat(atan2(p.y-18.67,dz),.2244),.026);
  let bezel=smoothstep(17.162,17.29,p.y)*(1.-smoothstep(18.49,18.67,p.y));
  let port=odRoomShine(abs(p.y-17.4)-.033,.008)*(1.-smoothstep(.0,.46,dz));
  return col*.74+warm*(disk*(.32+3.5*bulb)+.52*strip*bezel+.74*port);
 }
 if(m==11u&&p.y<17.34){
  let penumbra=.43+.44*max(0.,n.y)+.23*max(0.,-n.x);
  let side=odRoomShine(r.x-.392-.16*r.z,.156);
  let lip=odRoomShine(p.y-16.659,.011);
  let grain=odSoftField((p.xz+vec2f(.276,.82)*p.y)*99.)-.5;
  let edge=odRoomShine(r.y-.21+.14*r.z,.076);
  let warmFill=odRoomShine(p.y-17.15,.29);
  var upholstery=col*penumbra*(1.-.46*lip+.174*grain+.50*warmFill);
  if(p.x> -18.46&&p.x< -12.8&&p.z>7.49&&p.z<12.99&&p.y>16.69){
   let back=smoothstep(16.72,16.89,p.y);
   let rolled=odRoomShine(p.y-17.18,.14);
   let seam=odRoomShine(p.y-16.809,.009);
   let welt=odRoomShine(p.y-16.777,.011);
   let nap=odRoomShine(odRoomRepeat(p.x*.9+p.z*.76,.149),.013);
   upholstery*=mix(vec3f(1.),vec3f(.99,.66,.48)*(.76+.32*rolled-.43*seam-.24*nap),back);
   upholstery+=vec3f(.067,.043,.02)*welt;
  }
  if(p.x< -20.13){
   let d=vec2f(p.x+20.99,p.z-odCasinoBooth(p.z));
   let channel=odRoomShine(odRoomRepeat(atan2(d.y,d.x),.14279967),.009);
   upholstery*=1.-.69*channel;
  }
  return upholstery+vec3f(1.,.693,.407)*(.173*pow(1.-nd,3.)+.266*edge+.094*side);
 }
 return col;
}
`;
