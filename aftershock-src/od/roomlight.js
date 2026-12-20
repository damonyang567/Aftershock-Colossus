import {bridgeFinish} from './lit/bridge.js';
import {barWGSL} from './lit/bar.js';
import {loungeWGSL} from './lit/lounge.js';
import {casinoDetail} from './lit/casino.js';
import {garageWGSL} from './lit/garage.js';
import {engineWGSL} from './lit/engine.js';
// All lights are in ship space. Reflect the view in the finish and intersect
// the ray with the actual fixture plane. No screen history or offscreen pass.
export const roomLightWGSL = `
${engineWGSL}
${bridgeFinish}
${barWGSL}
${loungeWGSL}
${casinoDetail}
${garageWGSL}
fn odRoomPool(q:vec2f)->f32{
  let a=1./(1.+dot(q,q));
  return a*a;
}
fn odRoomRepeat(x:f32,spacing:f32)->f32{
  return abs(x-spacing*round(x/spacing));
}
fn odRoomShine(q:f32,w:f32)->f32{
  let d=q/w;
  return 1./(1.+d*d);
}
// A tight contact edge inside the softer, 20 cm baked footprint.
fn odFootFalloff(gap:f32)->f32{
  return .34+.44*smoothstep(-.016,.095,gap)+.22*smoothstep(.015,.26,gap);
}
fn odFootRadius2(x:f32,z:f32)->f32{
  return x*x+z*z;
}
// Recover the colour separation between a cool skylight and a warm
// practical before the shared filmic shoulder desaturates the highlights.
fn odRoomResponse(c:vec3f,saturation:f32,shadow:f32,shoulder:f32)->vec3f{
  let y=max(.0,dot(c,vec3f(.2126,.7152,.0722)));
  let contrast=mix(shadow,shoulder,smoothstep(.043,.69,y));
  return max(vec3f(.0),mix(vec3f(y),c,saturation))*contrast;
}
`;
// The light of each room of od/plating.js by its name. One program lights
// a few of them: a phone's driver refuses one that holds them all.
const lamps={
dock:`
    let seaRim=smoothstep(7.,25.,p.x);
    let dz=odRoomRepeat(p.z-98.456,4.298);
    let dx=min(abs(p.x-20.82),abs(p.x-27.29));
    let lamps=odRoomPool(vec2f(dx,dz)*.61);
    let bounce=sin(p.x*1.32+sin(p.z*2.8+.46*t)+.57*t)+.81*cos(2.31*p.z-.81*t+sin(p.x*.85-.32*t));
    let ripple=odRoomShine(bounce,.114)*smoothstep(17.5,22.,p.x)*max(-n.y,.08);
    let marine=vec3f(.12,.88,.97);
    let sunlight=vec3f(.88,.93,1.)*(.22+.85*max(dot(n,vec3f(.79,.54,-.27)),0.))*seaRim;
    let gleam=pow(max(0.,dot(r,vec3f(.78,.49,-.38))),36.)*seaRim*gloss;
    let key=base*(sunlight+marine*(.095+.6*ripple)+honey*(.15+.51*lamps));
    let rim=vec3f(.51,.78,.9)*seaRim*.126*gloss*(1.-abs(dot(n,v)));
    return colour+key+rim+gleam*vec3f(1.3,1.09,.78);
`,
bar:`
    let waist=1.-smoothstep(3.48,5.9,abs(p.z-17.25));
    let lamp=odRoomPool(vec2f((p.x+14.98)*.78,odRoomRepeat(p.z-17.25,1.81)*.94));
    let shelf=odRoomPool(vec2f((p.x+17.73)*1.56,(p.y-46.23)*.83));
    let gl=p.xz+ray*(47.15-p.y);
    let star=odRoomPool(vec2f(gl.x+14.98,odRoomRepeat(gl.y-17.25,1.81))*2.85);
    let fill=honey*(base*(lamp*.9+shelf*1.42)+.089*shelf+up*gloss*.84*star);
    var contact=1.;
    if(abs(p.y-44.72)<.045){
      let dz=abs(p.z-17.25);
      let j=clamp(round(dz/1.025),0.,2.);
      var loc=vec2f(p.x+13.65,dz-j*1.025);
      if(dz>2.65){
        let turn=select(select(.34,.87,dz>3.91),1.4,dz>4.84);
        let basis=vec2f(cos(turn),sin(turn));
        let delta=vec2f(p.x+16.5,dz-2.35)-2.85*basis;
        loc=vec2f(dot(basis,delta),dot(vec2f(-basis.y,basis.x),delta));
      }
      let foot=length(abs(loc)-.215);
      let legs=1.-smoothstep(.016,.113,foot);
      let seat=1.-smoothstep(.18,.57,length(loc));
      let barFoot=max(0.,length(vec2f(p.x+16.5,max(0.,dz-2.35)))-2.05);
      let sill=1.-.56*(1.-smoothstep(.03,.43,barFoot));
      contact=(1.-.66*legs)*(1.-.42*seat)*sill;
    }
    let rim=select(0.,.14+.44*pow(1.-clamp(dot(n,v),0.,1.),3.),m==1u);
    let counterDist=length(vec2f(p.x+16.5,max(0.,abs(p.z-17.25)-2.35)));
    let top=odRoomShine(p.y-45.87,.064)*smoothstep(.97,1.44,counterDist)*(1.-smoothstep(2.45,2.56,counterDist));
    let alcove=odRoomShine(p.x+17.92,.53)*odRoomShine(p.y-46.63,1.11);
    let localShelf=odRoomShine(odRoomRepeat(p.y-45.68,.598),.079)*alcove;
    let edgeGlow=odRoomShine(p.y-45.68,.19)*odRoomShine(counterDist-2.11,.29);
    let sparkle=odRoomShine(odRoomRepeat(gl.y-17.25,1.81),.13)*odRoomShine(gl.x+14.89,.29);
    let apron=smoothstep(44.74,45.06,p.y)*(1.-smoothstep(45.37,45.88,p.y));
    let close=1.-smoothstep(.086,.37,odRoomRepeat(p.z-17.25,1.025));
    let seatAO=1.-.36*close*apron*odRoomShine(counterDist-2.11,.27);
    let strip=honey*(base*(.97*localShelf+.75*edgeGlow)+.19*edgeGlow+.078*localShelf+top*.87*sparkle);
    let litBar=(colour*(1.-.22*waist)+waist*(fill+strip+rim*vec3f(1.,.77,.41))*(1.-smoothstep(47.86,48.06,p.y)))*contact*seatAO;
    return odBarFinish(p,n,v,albedo,m,litBar);
`,
atrium:`
    // Project the curved roof's diamond lattice and the two sweeping ribs
    // along the sun vector, leaving the south gallery in soft open shade.
    let q=p.xz+vec2f(.75325,-.46753)*(48.64-p.y);
    let uv=(q+vec2f(0.,101.5))/vec2f(22.,28.);
    let ellipse=dot(uv,uv);
    let sunwell=1.-smoothstep(.78,1.045,ellipse);
    let vault=vec2f(q.x,q.y+101.5)*(1.+.102*min(2.,ellipse));
    let diag=min(odRoomRepeat(vault.x*.79+vault.y*.614,4.12),odRoomRepeat(vault.x*.79-vault.y*.614,4.12));
    let lattice=smoothstep(.044,.24,diag)*smoothstep(.62,1.06,abs(abs(vault.x)-9.24));
    let facing=max(0.,dot(n,vec3f(.563,.747,-.349)));
    let slant=1.-smoothstep(36.,48.,p.y);
    let glass=m==1u;
    let light=(.14+.86*lattice)*sunwell*facing*slant;
    var prism=vec3f(.0);
    if(p.y<34.42&&x<11.4&&p.z> -115.&&p.z< -91.){
      let glassQ=p.xz+vec2f(1.7,103.);
      let density=odRoomPool(glassQ/vec2f(5.8,6.6));
      let cell=odSoftField(glassQ*.942);
      let lens=odSoftField(glassQ*vec2f(2.31,2.78)+cell*3.16);
      let wave=sin(q.x*3.14+sin(q.y*2.83)+1.85*cell)+.76*sin(q.y*2.57-q.x*.87+lens*2.78);
      let line=vec3f(wave)+vec3f(-.115,.0,.115);
      let split=vec3f(.016)/(.016+line*line);
      prism=split*density*smoothstep(.13,.79,lens)*smoothstep(.33,.69,cell);
    }
    let gl=p.xz+ray*(48.64-p.y);
    let aperture=1.-smoothstep(.76,1.08,length((gl+vec2f(0.,101.5))/vec2f(22.,28.)));
    let shine=up*aperture*gloss*(.051+.14*odRoomShine(odRoomRepeat(gl.x+gl.y,4.32),.23));
    let translucence=select(1.,.34,glass);
    let glimmer=vec3f(.62,.89,1.)*prism*1.93*high;
    let lip=odRoomRepeat(p.y-38.34,5.);
    let gallery=odRoomShine(lip,.417)*smoothstep(13.78,16.98,x)*(1.-smoothstep(110.25,113.97,-p.z));
    let stairs=smoothstep(-97.26,-96.87,p.z)*(1.-smoothstep(-81.19,-80.79,p.z))*(1.-smoothstep(4.42,6.09,x));
    let nosing=odRoomShine(odRoomRepeat(p.z+81.01,.41),.056)*stairs;
    let windowDepth=clamp(22.01-p.x,0.,40.);
    let paneZ=p.z-.621*windowDepth;
    let paneY=p.y+windowDepth*.309;
    let sunGram=smoothstep(.038,.124+.01*windowDepth,odRoomRepeat(paneZ+81.1,3.731));
    let band=smoothstep(.0,.36,abs(paneY-39.55))*smoothstep(.015,.31,abs(paneY-43.82));
    let wash=(1.-smoothstep(47.1,47.92,paneY))*sunGram*band*smoothstep(-131.,-124.,paneZ);
    let side=wash*(.049+.81*max(.0,dot(n,vec3f(.821,.254,-.51))));
    let wall=1.-smoothstep(12.31,17.78,x);
    let glazing=(.64+.36*wall)*(.55+.45*lattice);
    let key=base*(vec3f(.74,.49,.31)*light+vec3f(.88,.54,.27)*side);
    let shade=mix(vec3f(.247,.319,.506),vec3f(.96,.95,.93),glazing);
    let exterior=mix(shade,vec3f(1.),smoothstep(41.27,47.77,p.y));
    let colourGlass=colour*mix(exterior,vec3f(.98),select(.0,1.,m==2u));
    let fill=honey*(base*(.85*gallery+.34*nosing)+vec3f(.065*gallery+.036*nosing));
    let filtered=colourGlass+translucence*(key+glimmer+vec3f(.67,.86,1.)*shine+fill);
    // Polished edges on the mobile and brass staircase pick up split
    // points of light from individual facets of the diamond canopy.
    let brightEdge=odRoomShine(1.-dot(r,vec3f(.572,.711,-.407)),.0026);
    let rimRing=odRoomShine(r.y-.039,.023)*odRoomShine(odRoomRepeat(r.z+.35*r.x,.284),.061);
    let gem=select(.0,1.,m==2u||m==1u);
    let prismatic=vec3f(1.,.846,.526)*(4.29*brightEdge+.63*rimRing)*gem;
    let glassSun=vec3f(1.,.74,.41)*odRoomShine(diag-.21,.036)*sunwell*high*.163;
    return odRoomResponse(filtered+prismatic+glassSun,1.405,.706,1.09);
`,
suite:`
    // Afternoon sun through the suite's starboard window bays, plus
    // ring pendants reflected by the polished floor around the silk rug.
    let dist=max(0.,24.-p.x);
    // The sill, half-height transom, full jamb and tied-back linen
    // curtains project at their actual widths. The low angle carries
    // the light onto the rug instead of losing it above the ceiling.
    let windowZ=p.z-dist*.476;
    let windowY=p.y+dist*.316;
    let tie=abs(windowY-38.62);
    let spread=.062+.009*dist;
    let edge=odRoomRepeat(windowZ+66.49,7.19);
    let curtain=.265+.254*min(3.82,tie)+.045*sin(13.*windowZ);
    let jamb=smoothstep(curtain-spread,curtain+spread,edge);
    let transom=smoothstep(.067,.141+spread,abs(windowY-40.31));
    let upper=mix(1.,smoothstep(.021,.086+spread,odRoomRepeat(windowZ+66.49,2.39667)),smoothstep(40.28,40.41,windowY));
    let gate=(1.-smoothstep(42.45,42.74,windowY))*jamb*transom*upper;
    let incidence=max(0.,dot(n,vec3f(.868,.274,-.414)));
    let sun=gate*(.12+3.68*incidence);
    let glow=odRoomPool((p.xz-vec2f(15.,-49.))/vec2f(4.5,4.5));
    let cove=odRoomPool(vec2f((p.x-16.)*.128,(p.z+55.)*.63));
    let reflected=length(p.xz+ray*(41.4-p.y)-vec2f(15.,-49.));
    let ring=odRoomShine(reflected-1.99,.17)+.6*odRoomShine(reflected-2.68,.16);
    let light=vec3f(1.12,.716,.397)*sun+vec3f(.31,.59,.78)*(.47/(1.+.033*dist*dist));
    let bed=odRoomPool((p.xz-vec2f(15.,-58.42))/vec2f(4.7,2.81))*odRoomShine(p.y-41.,2.);
    let sofa=p.xz-vec2f(15.,-49.);
    let radius=length(sofa);
    let couch=(1.-smoothstep(.61,1.12,abs(radius-3.54)))*(1.-smoothstep(-.14,.59,sofa.y))*(1.-smoothstep(2.49,3.19,sofa.x));
    let table=1.-smoothstep(.88,1.51,radius);
    let chair=1.-smoothstep(.51,1.,min(length(sofa-vec2f(1.47,3.31)),length(sofa-vec2f(3.02,2.43))));
    let foot=1.-.7*max(max(couch,table),chair)*(1.-smoothstep(37.04,37.14,p.y));
    let lamp=vec3f(15.,40.75,-49.)-p;
    let incident=max(0.,dot(n,lamp)*inverseSqrt(.001+dot(lamp,lamp)));
    let beam=glow*(.17+.87*incident);
    let beer=odRoomShine(p.z+56.9,.731)*odRoomShine(p.y-38.82,.73)*
      (1.-smoothstep(4.62,5.2,abs(p.x-15.29)));
    let viewHeight=dot(n,v);
    let glossRim=1.-clamp(viewHeight,.0,1.);
    let polished=gloss*(.21+.53*glossRim*glossRim);
    let burst=odRoomShine(1.-dot(r,vec3f(.868,.274,-.414)),.008)*gate;
    let toplight=odRoomShine(p.y-42.81,.85)*odRoomShine(p.x-22.95,.79);
    let suite=colour*vec3f(.73,.72,.72)+base*(light+honey*(beam+.47*cove+.86*bed+1.23*beer+.79*toplight))
      +honey*(up*ring*polished*.84+.035*beer+polished*burst*2.23);
    if(p.z< -54.65&&p.y>=39.96&&p.x>6.){
      // Warm reflected light from a pair of silk reading lamps. Place
      // the occlusion on the loft floor, never on the lower gallery.
      let half=select(-1.,1.,p.x>15.);
      let delta=vec3f(15.+half*2.55,41.42,-59.47)-p;
      let inv=inverseSqrt(.012+dot(delta,delta));
      let lampDir=delta*inv;
      let lightCone=smoothstep(-.52,.77,lampDir.y);
      let shadeFabric=1.-smoothstep(.28,.56,length(delta));
      let practical=odRoomPool(delta.xz*vec2f(.85,1.04))*odRoomShine(delta.y,1.15);
      let keyLight=max(.0,dot(n,lampDir));
      let wallPanel=odRoomShine(p.z+60.11,.51)*odRoomShine(p.y-42.87,.69)*
                    (1.-smoothstep(2.43,3.11,abs(p.x-15.)));
      let lum=odRoomShine(1.-dot(r,lampDir),.016)*practical*gloss;
      let bedCorner=abs(p.xz-vec2f(15.,-58.42))-vec2f(1.82,1.645);
      let boarding=abs(delta.xz)-vec2f(.515,.475);
      let cover=min(max(bedCorner.x,bedCorner.y),max(boarding.x,boarding.y));
      let floorAO=mix(.25,1.,smoothstep(-.09,.47,cover));
      let dark=1.-smoothstep(40.03,40.22,p.y);
      let lamps=honey*(base*(practical*(.22+keyLight*(1.47+1.84*lightCone))+wallPanel*1.7)
        +1.26*lum+.63*shadeFabric);
      let loft=colour*vec3f(.54,.61,.72)+base*(light*.68+honey*(.15+.27*bed));
      let rug=odRoomPool((p.xz-vec2f(15.,-58.42))*vec2f(.23,.32));
      let weave=odSoftField(p.xz*vec2f(79.,101.))-.5;
      let edgeLine=odRoomShine(abs(cover-.77),.036)+odRoomShine(abs(cover-.827),.014);
      let linen=1.+dark*(.234*weave-.179*edgeLine*rug);
      let lightPool=odRoomShine(p.y-40.735,.069)*practical;
      let silk=smoothstep(41.17,41.27,p.y)*(1.-smoothstep(41.73,41.82,p.y))*shadeFabric;
      let localLamps=lamps+honey*(.19*lightPool+.37*silk);
      return (loft+localLamps)*mix(1.,floorAO,dark)*linen;
    }
    return suite*foot;
`,
bridge:`
    let z=p.z+143.-.01814*p.x*p.x;
    let focus=max(0.,z);
    let pier=odRoomRepeat(p.x-.67*focus+.174,2.625);
    let sill=p.y+.367*focus;
    let path=clamp(p.z+139.84,0.,11.);
    let reveal=p.x-.67*path+4.53;
    let throughDoor=1.-smoothstep(.90,.995,abs(reveal));
    let doorCut=mix(1.,max(smoothstep(1.54,1.69,reveal),throughDoor),
                        smoothstep(-139.89,-139.71,p.z)*(1.-smoothstep(.97,1.46,reveal)));
    let window=(1.-smoothstep(32.37,32.86,sill))*smoothstep(29.69,29.88,sill)
               *smoothstep(.068,.173+.009*focus,pier)*clamp(doorCut,0.,1.);
    let hatch=throughDoor*smoothstep(-139.93,-139.63,p.z)*(1.-smoothstep(31.49,31.74,p.y+.367*path));
    let sourceDir=vec3f(-.533,.294,-.793);
    let rake=max(.0,dot(n,sourceDir));
    let sunLight=(max(window,hatch)*(.064+2.94*rake));
    let localBell=odRoomPool(vec2f(abs(p.x+4.53)-1.3,p.y-30.64)*vec2f(2.7,1.95))*odRoomShine(p.z+139.55,.57);
    let ceiling=odRoomShine(p.z+140.3-.037*p.x*p.x,.86)*smoothstep(32.05,32.4,p.y)*(1.-smoothstep(9.6,10.55,x));
    var contact=1.;
    if(n.y>.9&&abs(p.y-29.)<.016){contact=odBridgeFoot(p.x,p.z);}
    let helm=odRoomPool(vec2f(x*.35,(p.z+139.16)*1.56));
    let sconce=odRoomPool(vec2f((x-8.71)*.27,(p.z+113.59)*.62));
    let gl=p.xz+ray*(32.2-p.y);
    let curve=gl.y+142.3-.037*gl.x*gl.x;
    let strip=(odRoomShine(curve,.13)+odRoomShine(curve-1.21,.15))*(1.-smoothstep(9.,12.,abs(gl.x)));
    let consoleEdge=odRoomShine(p.z+138.6,.32)*(1.-smoothstep(2.31,2.75,x));
    // The rear of the console interrupts both sunlight and reflected
    // windows. Lit strips run along its brass toe rail at deck level.
    let deck=1.-smoothstep(29.036,29.11,p.y);
    let depth=max(.0,p.z+138.53);
    let cabinet=(1.-smoothstep(2.18,2.51,abs(p.x-.67*depth)))*smoothstep(-139.25,-138.51,p.z)*
                (1.-smoothstep(1.2,1.51,p.y-29.+depth*.367));
    let daylight=(1.-cabinet)*sunLight;
    let amber=vec3f(1.,.553,.237);
    let pin=odRoomShine(1.-dot(r,sourceDir),.0035);
    let reach=(focus+.2)/max(.03,-r.z);
    let pane=p.xy+r.xy*reach;
    let jamb=smoothstep(.047,.16+reach*.016,odRoomRepeat(pane.x+.17,2.625));
    let opening=smoothstep(.05,.21,-r.z)*smoothstep(29.69,29.98,pane.y)*
                (1.-smoothstep(32.31,32.77,pane.y))*jamb*(1.-smoothstep(10.,10.7,abs(pane.x)));
    let reflection=mix(vec3f(.066,.241,.31),vec3f(.88,.912,1.08),smoothstep(30.21,30.96,pane.y))*opening;
    let returnEdge=odRoomShine(abs(p.x)-2.43,.12)*(1.-smoothstep(.51,.84,abs(p.z+139.27)));
    let toe=max(consoleEdge,returnEdge)*odRoomShine(p.y-29.12,.223);
    let table=smoothstep(29.72,29.87,p.y)*(1.-smoothstep(29.87,30.52,p.y))*helm;
    let port=odRoomPool(vec2f((p.x+2.57)*.93,(p.z+139.44)*.71));
    let console=mix(vec3f(.57,.62,.72),vec3f(.87,.91,.99),smoothstep(29.25,30.07,p.y));
    let bridge=colour*mix(console,vec3f(.98),select(.0,1.,m==2u))
      +base*(amber*(daylight+.52*sconce+.16*consoleEdge+1.24*toe+.34*port)+skyBlue*helm*.218)
      +amber*(strip*up*gloss*.35+.126*toe+pin*2.24*window*gloss)+skyBlue*helm*.011;
    let polish=gloss*((.037+.136*table)+.08*deck)*reflection*(1.-.96*cabinet);
    let fittings=amber*(base+vec3f(.048))*(localBell*2.61+ceiling*.69);
    let helmColour=odHelmFinish(p,n,v,albedo,bridge+fittings+polish,m);
    return odRoomResponse(helmColour*contact,1.205,.688,1.05);
`,
vault:`
    // Recessed brass strips illuminate each shelf of ingots. The casino
    // lights spill through the circular doorway after the lock opens.
    let opening=clamp(odFrames[0].z,0.,1.);
    let fromDoor=vec3f(-6.76,18.96,.0)-p;
    let facing=max(.0,dot(n,fromDoor)*inverseSqrt(.01+dot(fromDoor,fromDoor)));
    let depth=p.x+5.9;
    let spill=opening*(.39+facing)*odRoomShine(depth,5.51);
    let shelf=odRoomRepeat(p.y-16.55,.91);
    let strip=odRoomShine(shelf,.118)*odRoomShine(abs(p.z)-1.76,.57);
    let rack=(1.-smoothstep(18.7,19.27,p.y))*smoothstep(16.49,16.75,p.y)*
      smoothstep(1.6,2.04,abs(p.z));
    let reflection=odRoomShine(r.y-.31+.19*r.x,.08);
    let edge=odRoomShine(r.y+.66*r.z+.23,.042);
    let coin=select(.0,1.,m==2u&&albedo.r>albedo.b*1.49);
    let bulb=odRoomShine(abs(p.z)-2.61,.26)*odRoomShine(p.y-19.47,.46);
    let lampPlane=p.xz+ray*(21.49-p.y);
    let ceilingStrip=odRoomShine(abs(lampPlane.y)-1.6,.187)*(1.-smoothstep(3.74,4.05,abs(lampPlane.x+1.5)));
    let brass=vec3f(1.,.53,.124);
    var steel=colour*.68+honey*(base*(.55*spill+.51*strip+.14*rack+1.22*bulb)
      +.142*spill*gloss*reflection+.094*bulb);
    if(p.y<16.027&&n.y>.86){
      let lampFoot=odRoomShine(abs(p.z)-1.86,.91);
      let wall=odRoomShine(p.x-2.65,.72);
      let grain=odSoftField(vec2f(p.x*4.43,p.z*62.3));
      let board=odRoomRepeat(p.z,.214);
      let seam=1.-smoothstep(.002,.011,board);
      let aperture=p.xy+r.xy*(2.58-p.x)/max(.035,r.x);
      let drawer=odRoomShine(odRoomRepeat(aperture.y-16.68,1.13),.073)*smoothstep(.08,.29,r.x);
      let contact=1.-.64*smoothstep(1.43,2.48,abs(p.z))-.26*wall;
      let film=vec3f(.19,.145,.099)*ceilingStrip+.026*drawer*brass;
      steel=(steel*(.74+.52*grain)+lampFoot*brass*.072+film)*contact*(1.-.48*seam);
    }
    if(coin>.5&&rack>.0){
      let local=odRoomRepeat(p.x+4.16,.86);
      let h=fract((p.y-16.55)/.91)*.91;
      let layer=select(h-.05,h-.34,h>.341);
      let mould=select(.29,.22,h>.341);
      let taper=clamp(layer/mould,.0,1.);
      let width=select(.39,.32,h>.341)*(1.-.16*taper);
      let crease=abs(abs(p.z)-2.22)-.407+.069*taper;
      let seam=min(abs(layer),abs(mould-layer));
      let pressed=select(seam,min(abs(local-width),abs(crease)),n.y>.91);
      let lip=odRoomShine(pressed,.008);
      let stamp=odRoomShine(abs(length(vec2f(local,(abs(p.z)-2.22)*.97))-.139),.006);
      let face=odRoomShine(layer,.034);
      let dark=.57+.36*smoothstep(.0,.08,layer);
      let texture=odSoftField(vec2f(p.x*82.+p.z*23.7,p.y*56.+p.z*71.7));
      let gold=brass*(.052+.79*reflection+.36*edge+.47*strip+.26*lip+.69*ceilingStrip);
      let hallmark=stamp*smoothstep(.86,.98,n.y);
      steel=(steel*.67+gold*rack)*dark*(.86+.21*texture-.49*hallmark-.33*face);
    }
    return steel;
`,
casino:`
    // Deep oxblood and warm indirect light from opal pendants; glints
    // across the wood follow the viewer past the chandelier.
    let pendant=odRoomPool((p.xz-vec2f(-15.61,2.14))/vec2f(4.31,5.3));
    let gaming=odRoomPool((p.xz-vec2f(-15.65,10.23))/vec2f(3.21,3.5));
    let booth=odRoomPool(vec2f((p.x+20.99)*.55,(p.z-odCasinoBooth(p.z))*.5));
    let neon=odRoomPool(vec2f((p.x+7.12)*.54,(p.z-8.5)*.162));
    let port=odRoomShine(p.x+26.,3.45);
    let gl=p.xz+ray*(21.6-p.y)-vec2f(-15.61,2.14);
    let ring=odRoomShine(length(gl)-1.82,.55);
    let cove=odRoomPool(vec2f((p.x+10.2-1.2*cos((p.z+17.)*.3))*.9,(p.y-23.45)*1.35));
    let warm=(.22+1.18*pendant+1.2*gaming+1.49*booth)*(.5+.5*high)+.88*cove;
    let column=odRoomPool(vec2f((p.x+19.7)*.65,odCasinoPillar(p.z)*.72))*odRoomShine(p.y-18.73,1.53);
    let reels=odRoomShine(p.x+7.14,.61)*odRoomShine(p.y-17.99,.88)*(1.-smoothstep(3.8,4.62,abs(p.z-8.5)));
    var shadow=1.;
    var lacquer=vec3f(0.);
    if(n.y>.9&&abs(p.y-16.)<.018){
      // Intersect the reflected view with the port windows, the nearest
      // column lamps, and the gilded cabinets on the opposite wall.
      let dx=max(.026,abs(r.x));
      let edgeDist=max(0.,p.x+25.9)/dx;
      let seaWindow=p.yz+r.yz*edgeDist;
      let portGlass=smoothstep(.08,.3,-r.x)*smoothstep(16.62,17.47,seaWindow.x)*(1.-smoothstep(26.,28.,seaWindow.x))
        *(1.-smoothstep(22.,24.,abs(seaWindow.y)))*smoothstep(.09,.55,odRoomRepeat(seaWindow.y,4.));
      let cabinet=p.yz+r.yz*max(0.,-7.12-p.x)/dx;
      let slot=odRoomShine(cabinet.x-18.05,.77)*(1.-smoothstep(3.82,4.63,abs(cabinet.y-8.5)))
        *(.24+.76*odRoomShine(odRoomRepeat(cabinet.y-4.95,1.42),.36))*smoothstep(.12,.37,r.x);
      let lampPlane=p.xz+ray*(18.73-p.y);
      let sconce=odRoomPool(vec2f((lampPlane.x+18.91)*1.31,odCasinoPillar(lampPlane.y)*.95));
      lacquer=up*gloss*(mix(vec3f(.18,.095,.038),vec3f(.16,.25,.33),smoothstep(18.,21.,seaWindow.x))*portGlass+honey*(.48*slot+.87*sconce));
      let rearDistance=(23.69-sign(r.z)*p.z)/max(.064,abs(r.z));
      let rear=p.xy+rearDistance*r.xy;
      let portLamp=odRoomShine(abs(rear.x+13.)-2.45,.21)*odRoomShine(rear.y-17.78,.89);
      let track=odRoomShine(rear.y-23.33,.29)*smoothstep(-25.81,-24.3,rear.x)*
        (1.-smoothstep(-8.74,-7.9,rear.x));
      let doorLintel=odRoomShine(rear.y-20.02,.159)*(1.-smoothstep(1.66,2.07,abs(rear.x+13.)));
      let lockRim=odRoomShine(length(cabinet-vec2f(18.8,.0))-2.85,.137);
      let slots=odRoomShine(odRoomRepeat(abs(cabinet.y)-7.35,5.01),.173)*odRoomShine(cabinet.x-18.68,1.09);
      let row=smoothstep(6.49,7.07,abs(cabinet.y))*(1.-smoothstep(22.31,23.35,abs(cabinet.y)));
      let returnLight=gloss*smoothstep(.012,.124,r.y);
      lacquer+=honey*returnLight*(.24*portLamp+.21*track+.16*doorLintel+
         smoothstep(.05,.25,r.x)*(.114*lockRim+.35*slots*row));
      shadow=odCasinoFoot(p.x,p.z);
    }
    let source=vec3f(-15.61,21.6,2.14)-p;
    let incident=source*inverseSqrt(.001+dot(source,source));
    let spec=dot(r,incident);
    let fleck=odRoomShine(1.-spec,.0027)*select(.024,1.,m==2u||m==1u);
    let facing=.36+.83*max(0.,dot(n,incident));
    let sunrim=odRoomShine(p.x+25.84,6.45)*(.32+.68*smoothstep(.08,.52,odRoomRepeat(p.z+1.2*(p.x+25.91),4.)));
    let soffit=gl+vec2f(15.61,-2.14);
    let downlights=odRoomPool(vec2f((soffit.x+10.)*1.46,odRoomRepeat(soffit.y,2.)*2.84))*up;
    let lock=p.yz-vec2f(18.932,.0);
    let door=odRoomPool(lock*vec2f(.26,.29))*odRoomShine(p.x+6.77,2.08);
    let lockFace=vec3f(-9.68,22.68,-1.91)-p;
    let loc=lockFace*inverseSqrt(.001+dot(lockFace,lockFace));
    let vaultKey=max(.0,dot(loc,n));
    let satin=odRoomShine(1.-dot(r,loc),.024);
    let wallDist=max(.0,-6.03-p.x);
    let fall=odRoomShine(wallDist,1.02);
    let sideLamp=fall*odRoomShine(abs(p.z)-3.55,.62)*odRoomShine(p.y-18.47,1.13);
    let wallLight=odRoomShine(odRoomRepeat(abs(p.z)-3.95,6.67),.544)
      *odRoomShine(p.y-18.84,1.19)*fall;
    let lampFace=odRoomShine(p.y-22.83,.37)*fall;
    let stripe=odRoomShine(p.y-23.46,.42)*odRoomShine(p.x+10.41-1.2*cos((p.z+17.)*.3),1.37);
    let ceilingFall=.49+.51*(1.-smoothstep(20.16,27.61,p.y));
    let curved=odRoomShine(odRoomRepeat(p.z+17.,2.),.53)*odRoomShine(p.x+10.08,1.4)*odRoomShine(p.y-23.35,1.33);
    let beamDir=vec3f(-.89,.246,-.386);
    let beamAt=p.z-.434*(p.x+26.);
    let jamb=smoothstep(.027,.136+.008*(p.x+26.),odRoomRepeat(beamAt,4.));
    let rimLight=max(.0,dot(n,beamDir))*jamb*port;
    let copper=vec3f(1.,.466,.153);
    let rimSpec=odRoomShine(1.-dot(r,beamDir),.003)*jamb*port;
    let goal=vec3f(-15.64,19.28,10.21)-p;
    let task=goal*inverseSqrt(.01+dot(goal,goal));
    let play=max(.0,dot(n,task))*gaming;
    let lamp=odRoomShine(1.-dot(r,task),.007)*gaming;
    let sheen=min(1.,gloss+.12);
    let wash=2.34*sideLamp+.92*wallLight+.89*lampFace+.94*stripe+1.37*curved;
    let bright=honey*base*(warm*facing*.89*ceilingFall+1.73*column+1.66*reels+.22*sunrim+wash+.52*play)
      +copper*(base*(rimLight*.89+door*vaultKey*2.21)+sheen*(.71*lamp+.97*satin*door+rimSpec*2.1));
    let casino=colour*mix(vec3f(.61,.53,.49)*ceilingFall,vec3f(.91,.89,.86),select(0.,1.,m==2u))
      +bright+base*skyBlue*(port*.23+neon*.14)
      +honey*(ring*.66*up*gloss+.054*cove+.104*reels+fleck*1.67+.63*downlights*gloss+.048*wash)
      +vec3f(.022,.013,.009)*neon;
    // The back wall is washed by three downward lamps set above the
    // double doors. The beams taper as they approach their bezels.
    let back=odRoomShine(abs(p.z)-23.68,1.32);
    let spread=.43+.36*clamp(23.54-p.y,.0,8.);
    let washCone=odRoomPool(vec2f(odRoomRepeat(p.x+12.98,4.76)/spread,(p.y-21.32)*.318));
    let lustre=honey*back*(.059+base*1.14)*washCone;
    let detailColour=odCasinoDetail(p,n,v,m,albedo,casino+lacquer+lustre);
    return odRoomResponse(detailColour*shadow,1.106,.972,1.142);
`,
hall:`
    let row=odRoomRepeat(p.z+29.8,9.22);
    let lamp=odRoomPool(vec2f((p.x-1.2)*.34,row*.31));
    let arcade=odRoomShine(p.x-1.2,6.54)*(.74+.26*smoothstep(.1,.58,row));
    let shop=odRoomShine(p.x-11.8,2.82);
    let gl=p.xz+ray*(31.-p.y);
    let bright=odRoomPool(vec2f((gl.x-1.2)*1.44,odRoomRepeat(gl.y+29.8,9.22)*1.44));
    var contact=1.;
    if(p.y<24.055){
      let starboard=p.x>0.;
      let startZ=select(-13.4,-19.,starboard);
      let spacing=select(13.7,14.,starboard);
      let k=clamp(round((p.z-startZ)/spacing),0.,3.);
      let trunk=select(-4.62+.3*cos(k*2.),4.7+.4*sin(k*2.),starboard);
      let plant=length(p.xz-vec2f(trunk,startZ+k*spacing));
      let tableZ=odRoomRepeat(p.z+12.55,14.);
      let dining=length(vec2f(p.x-6.41,min(tableZ,abs(tableZ-1.16))));
      let pots=1.-smoothstep(1.12,1.98,plant);
      let table=1.-smoothstep(.22,.74,dining);
      contact=1.-max(.71*pots,.52*table)-.109*odRoomShine(plant,2.6);
    }
    let canopy=1.-smoothstep(6.39,7.46,abs(p.x-1.2));
    let glass=canopy*smoothstep(32.05,33.58,p.y)*smoothstep(.23,.93,-n.y);
    let slope=vec2f(.38,-.24);
    let q=p.xz+slope*(33.75-p.y);
    let opening=1.-smoothstep(5.87,7.07,abs(q.x-1.2));
    let rib=smoothstep(.05,.32,odRoomRepeat(q.y+29.8,9.22));
    let transom=smoothstep(.017,.141,odRoomRepeat(q.x-1.2,1.91));
    let facing=max(.0,dot(n,vec3f(.347,.912,-.219)));
    let direct=opening*rib*transom*(.063+.72*facing);
    let green=m==6u&&albedo.g>albedo.r;
    let foliage=select(.0,1.,green);
    let soft=vec3f(.311,.464,.673);
    let lampZ=odRoomRepeat(p.z+23.5,13.);
    let counter=odRoomPool(vec2f((p.x-11.36)*.89,min(lampZ,abs(lampZ-3.))*.74))*odRoomShine(p.y-26.44,2.2);
    let sconce=odRoomPool(vec2f((p.x-10.01)*.89,odRoomRepeat(p.z+17.26,13.)*.91))*odRoomShine(p.y-26.54,1.98);
    let uplight=odRoomShine((abs(p.x-1.2)-8.97),.39)*odRoomShine(p.y-29.35,.81);
    let cove=counter*1.12+sconce*1.63+uplight;
    let edge=vec3f(.92,1.,.38)*foliage*(.22+.55*max(.0,-dot(n,vec3f(.347,.912,-.219))));
    let lantern=vec3f(1.,.61,.32)*(.87*lamp+.19*shop+cove)*(.19+.81*high);
    var hall=colour*.72+base*(lantern+soft*arcade*.47+direct*vec3f(.99,.87,.69)+edge)
      +honey*(.73*bright*up*gloss+.055*cove);
    if(glass>.001){
      // The milk-glass vault scatters daylight between the champagne ribs.
      let veil=sin(.47*p.x+.28*p.z)+.53*cos(.94*p.z-.3*p.x);
      let softSky=mix(vec3f(.111,.36,.557),vec3f(.74,.94,1.07),smoothstep(-1.3,1.73,veil));
      let clip=smoothstep(.13,.48,row)*smoothstep(.026,.23,odRoomRepeat(p.x-1.2,1.95));
      let transmitted=softSky*(.44+.46*clip)+honey*lamp*.5;
      hall=mix(hall,transmitted,glass*select(.0,.92,albedo.b>albedo.r+.054));
    }
    if(p.y<24.055){
      let rayGlass=p.xz+ray*(33.87-p.y);
      let reflectRib=odRoomRepeat(rayGlass.y+29.8,9.22);
      let frame=smoothstep(.08,.53,reflectRib)*(1.-smoothstep(5.2,7.66,abs(rayGlass.x-1.2)));
      let veneer=odSoftField(p.xz*vec2f(6.06,48.15))-.5;
      let along=odRoomRepeat(p.z+30.,65./144.);
      let close=1.-smoothstep(2.3,24.,distance(camera.at,p));
      let strip=select(.0,1.,m==4u);
      let seam=1.-smoothstep(.003,.014,along);
      let specular=up*gloss*(.058+.23*pow(1.-clamp(dot(n,v),0.,1.),3.));
      hall=hall*(1.+strip*close*(.229*veneer-.35*seam))+
          soft*frame*specular*(.69+.33*veneer);
      // Palm fronds project an irregular fan onto the stone beside each pot.
      let shadowP=p.xz+vec2f(2.21,-1.39);
      let left=shadowP.x<0.;
      let d=shadowP-vec2f(select(4.7,-4.62,left),select(-19.,-13.4,left));
      let f=vec2f(d.x,odRoomRepeat(d.y,select(14.,13.7,left)));
      let distanceToTrunk=length(f);
      if(distanceToTrunk<3.47){
        let theta=atan2(f.y+.0001,f.x);
        let leaves=abs(sin(theta*7.31+.28*distanceToTrunk+sin(theta*2.93)));
        let occluded=(1.-smoothstep(.11,.67,leaves))*(1.-smoothstep(2.01,3.41,distanceToTrunk));
        hall*=1.-.43*occluded;
      }
    }
    return hall*contact;
`,
salon:`
    if(abs(p.x-28.85)<.003&&p.y> -3.51&&p.y< -.29&&abs(p.z+67.5)<12.51){
      return odLoungeWindow(p,v,colour,t);
    }
    let rim=odRoomShine(p.x-28.79,6.64);
    let wave=sin(p.z*2.25+p.y*1.54+.51*t+sin(p.x*1.71+.31*t))+.86*cos(p.x*1.74+.29*t+sin(1.82*p.z-.45*t));
    let caustic=odRoomShine(wave,.102);
    let dz=abs(p.z+67.5);
    let lamp=odRoomPool(vec2f(p.x-20.95,dz-5.99)*.44)+odRoomPool(vec2f(p.x-11.45,dz-10.4)*.44);
    let gl=p.xz+ray*(-.31-p.y);
    let ring=odRoomShine(length(vec2f(gl.x-20.95,abs(gl.y+67.5)-5.99))-1.34,.17);
    let floorFade=1.-smoothstep(-3.945,-3.77,p.y);
    let booth=select(vec2f(11.45,10.4),vec2f(20.95,5.99),p.x>16.4);
    let seat=vec2f(p.x,dz)-booth;
    let ringShade=(1.-smoothstep(.42,.94,abs(length(seat)-1.81)))*smoothstep(-.7,.0,seat.x);
    let table=1.-smoothstep(.34,.98,length(seat));
    let floorContact=1.-floorFade*.64*max(ringShade,table);
    let delta=max(.01,28.85-p.x);
    let eyeDir=vec3f(.842,.367,-.395);
    let lens=odRoomRepeat(p.z+.286*delta+80.,5.);
    let gate=smoothstep(.076,.31,lens)*(1.-smoothstep(12.02,12.73,abs(p.z+.286*delta+67.5)));
    let shaft=gate*rim*(.077+.59*max(.0,dot(n,eyeDir)));
    let key=rim*(.19+.29*caustic)+shaft*(.57+.43*caustic);
    let oak=odRoomShine(p.z+51.01,1.56)*(1.-smoothstep(4.81,6.64,abs(p.x-18.24)));
    let shelf=oak*odRoomShine(odRoomRepeat(p.y+2.6,.58),.12);
    var salon=colour*vec3f(.51,.65,.77)+base*(honey*(.089+1.77*lamp+1.22*shelf+.48*oak)+vec3f(.12,.84,.96)*key)
      +honey*(gloss*up*ring*.68+.075*shelf)+vec3f(.008,.043,.067)*rim;
    if(p.y< -3.958&&n.y>.75&&m==8u){
      let reach=delta/max(.054,r.x);
      let h=p.yz+reach*r.yz;
      let paneHeight=smoothstep(-3.55,-3.29,h.x)*(1.-smoothstep(-.46,-.24,h.x));
      let bay=paneHeight*(1.-smoothstep(12.12,12.64,abs(h.y+67.5)))*
        smoothstep(.086,.38,odRoomRepeat(h.y+80.,5.))*smoothstep(.06,.31,r.x);
      let sea=mix(vec3f(.012,.09,.19),vec3f(.049,.65,.74),smoothstep(-2.81,-.4,h.x));
      let calm=odSoftField(p.xz*vec2f(6.93,2.38));
      let vein=odSoftField(vec2f(3.27*p.z+.46*p.x,4.09*p.x)+calm*.89);
      let wet=.34+.49*calm;
      let led=odRoomShine(h.x+3.71,.063)*(1.-smoothstep(12.13,12.6,abs(h.y+67.5)))*smoothstep(.02,.21,r.x);
      let tread=odRoomShine(min(odRoomRepeat(p.x-4.68,2.26),odRoomRepeat(p.z+84.3,2.24)),.024);
      salon=(salon*(.63+.36*vein)+sea*bay*wet*.73+honey*led*.28)*(1.-.35*tread);
    }
    return odLoungeFinish(p,n,v,albedo,m,salon*floorContact,t);
`,
engine:`
    let planeZ=odMillRow(p.z);
    let dz=abs(p.z-planeZ);
    let neon=odRoomPool(vec2f((x-6.45)*.36,dz*.45));
    let utility=odRoomPool(vec2f((x-10.8)*.38,dz*.51));
    let gauge=odRoomPool(vec2f((p.x+14.16)*1.47,(p.z-61.74)*1.15))*odRoomShine(p.y+.53,.86);
    let side=odRoomPool(vec2f((x-14.57)*.47,dz*.62))*odRoomShine(p.y+1.06,2.6);
    let gl=odMillCeiling(p,r);
    let bar=odRoomPool(vec2f(max(0.,abs(abs(gl.z)-10.8)-1.18)*2.3,odMillGap(gl.w)*3.1));
    let cool=vec3f(.19,.74,1.);
    let bank=select(-1.,1.,p.x>0.);
    let a=vec3f(6.45*bank,odMillLouvreY,planeZ)-p;
    let b=vec3f(10.8*bank,odMillLampY,planeZ)-p;
    let c=vec3f(14.57*bank,-1.06,planeZ)-p;
    let d=vec3f(-14.16,-.53,61.74)-p;
    let la=a*inverseSqrt(.012+dot(a,a));
    let lb=b*inverseSqrt(.012+dot(b,b));
    let lc=c*inverseSqrt(.012+dot(c,c));
    let ld=d*inverseSqrt(.012+dot(d,d));
    // The service lamp over the wheel lights both the cast rim and the
    // white gauge underneath it. A low red alarm unit returns in the oil.
    let panel=vec3f(-14.18,-.53,61.94)-p;
    let nearby=1./(.32+dot(panel,panel));
    let localDir=panel*inverseSqrt(max(.01,dot(panel,panel)));
    let key=max(0.,dot(localDir,n));
    let point=odRoomShine(1.-dot(localDir,r),.018);
    let blueFill=(.049+1.76*max(0.,dot(n,la)))*neon;
    let yellowFill=(.053+max(0.,dot(n,lb)))*utility+(.065+max(0.,dot(n,lc)))*side;
    let brassGlow=(.13+max(0.,dot(n,ld)))*gauge;
    let strip=odRoomShine(1.-dot(r,la),.006)*(.17+1.07*neon);
    let work=odRoomShine(1.-dot(r,lb),.005)*(.13+.87*utility)+odRoomShine(1.-dot(r,lc),.009)*side;
    let delta=abs(x-5.5);
    let trench=smoothstep(1.98,2.77,delta);
    let gasket=.58+.42*smoothstep(-4.9,-2.45,p.y+trench*1.56);
    let amber=vec3f(1.,.47,.168);
    let nearKey=nearby*(.085+1.68*key);
    let practical=mix(vec3f(.48,.55,.68),vec3f(1.),select(.0,.92,m==2u));
    var machinery=colour*practical+base*(cool*(.052+blueFill)+amber*(yellowFill*1.97+brassGlow*1.76+nearKey))
      +amber*(up*gloss*bar*.66+.026*side+work*gloss*2.85+point*nearby*gloss*1.9)
      +cool*(.006*neon+strip*gloss*2.68);
    // A narrow bay of light falls diagonally through each overhead grille.
    let shaftZ=p.z-(4.-p.y)*.34;
    let grating=odMillGap(shaftZ);
    let deltaX=x+(p.y-4.)*.48-6.45;
    let obscure=1.-smoothstep(1.14,2.67,abs(deltaX));
    let source=obscure*(1.-smoothstep(1.63,2.35,grating));
    let mask=.33+.67*smoothstep(.059,.19,odRoomRepeat(grating,.87));
    let portGlow=max(.0,dot(n,vec3f(-.41*bank,.868,-.296)));
    machinery+=source*mask*portGlow*(base*vec3f(.62,1.04,1.38)+vec3f(.012,.022,.036));
    if(p.y< -4.93&&n.y>.74){
      let ceiling=vec2f(abs(gl.x)-6.45,odMillGap(gl.y));
      let apertureLight=(1.-smoothstep(1.59,2.34,max(abs(ceiling.x),ceiling.y)));
      let slots=odRoomShine(odRoomRepeat(ceiling.y,.87),.27);
      let lampUV=p.xz+ray*(-1.06-p.y);
      let flame=odRoomPool(vec2f((abs(lampUV.x)-14.57)*1.11,odMillGap(lampUV.y)*.62));
      let marker=odRoomPool(vec2f((abs(lampUV.x)-15.55)*1.42,(lampUV.y-62.06)*.57));
      machinery+=up*(cool*apertureLight*(.058+.27*slots)+amber*.69*flame+vec3f(1.,.026,.007)*marker);
    }
    machinery*=gasket;
    // Analytic single scattering, restricted to the short column of
    // illuminated dust between this cathode bank and the visible surface.
    let hazeAt=clamp(dot(vec3f(-bank*8.4,1.32,planeZ)-p,v),0.,min(28.,distance(camera.at,p)));
    let dust=p+v*hazeAt;
    let col=vec2f(abs(dust.x)+(dust.y-4.)*.48-6.45,odMillGap(dust.z-(4.-dust.y)*.34));
    let veil=odRoomPool(col*.426)*smoothstep(-2.,2.54,dust.y)*smoothstep(1.,7.,hazeAt);
    machinery+=vec3f(.068,.16,.254)*veil;
    return odEngineWear(p,n,m,machinery,dz,gl);
`,
garage:`
    return odGarageLight(p,n,v,albedo,colour,m);
`
};
export const roomLight=(name,list)=>`
fn ${name}(room:u32,p:vec3f,n:vec3f,v:vec3f,albedo:vec3f,colour:vec3f,m:u32,t:f32)->vec3f{
  let base=albedo*select(1.,.15,m==2u);
  let honey=vec3f(1.,.54,.215);
  let skyBlue=vec3f(.29,.71,1.);
  let gloss=select(.34,1.,m==2u||m==1u||m==4u||m==8u||m==9u);
  let r=reflect(-v,n);
  let ray=r.xz/max(.09,r.y);
  let up=smoothstep(.06,.36,r.y)*smoothstep(.34,.96,n.y);
  let x=abs(p.x);
  let high=.26+.74*max(n.y,0.);
  ${list.map(one=>`if(room==${one.id}u){${lamps[one.name]}  }`).join('\n  ')}
  return colour;
}
`;
