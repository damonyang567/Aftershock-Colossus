// Give Spawn an actual short draw for distant actors. Both properties
// live on the same local thing and only one is enabled at a time.
import {farCount} from './wardrobe.js';
import {skin} from './skin.js';
// Read the suit and rig registered by actors.js. Re-exporting buffers
// here gives this folder a second binding, but send() transfers the
// GPU-only suit just once, including the distant strip at its end.
import {textures as actorTextures} from '../actors.js';
export const textures=actorTextures;
export const schema='bool';
export const local=true;
export const pointerEvents='none';
export const bounds=[4.8,4.8,4.8];
export const pipeline={topology:'triangle-strip'};
export const vertexCount=farCount;

// Keep the shared animated rig, wardrobe warnings and packed wound decoder.
// The short draw reads the original portrait while the head spans enough pixels.
function distantSkin(source){
 const start=source.indexOf('fn fragment(');
 const grain=source.indexOf('let grain=',start);
 const cloth=source.indexOf('dye=wardrobePattern(',grain);
 const light=source.indexOf('let key=sunlit(',cloth);
 const end=source.indexOf('\n}',light);
 // During a live update the shared skin can arrive before this material.
 if(start<0||grain<start||cloth<grain||light<cloth||end<light)return source;
 return source.slice(0,grain)+`
 // The compact strips are wound outwards, but the elbows and knees
 // are open. Shade the lining cheaply instead of cutting holes through
 // bent limbs. Keep the shared dpdy above this nonuniform branch.
 if(!c.frontFacing){return vec4f(c.dye.rgb*vec3f(.16,.15,.17),1.);}
 // Match the projected-size handoff in actors.js. Broad stains follow the
 // cloth in rest space without the five noise hashes or subpixel flecks.
 let range=length(camera.at-c.at);
 let pitch=range*camera.fov/max(1.,camera.resolution.y);
 let fade=smoothstep(.012,.033,pitch);
 let spots=fract(uv*vec2f(4.51,7.39)+uv.yx*vec2f(-3.2,1.9))-.5;
 let grain=(.32-1.8*dot(spots,spots))*(1.-fade);
 let scar=.5+grain;
 let ridge=2.*grain;
 var dye:vec3f;
 var glow=vec3f(0.);
 if(c.mark.x==1.){
  let ax=abs(c.q.x);let y=c.q.y;let front=smoothstep(.012,.067,c.q.z);
  // A one-pixel tent shares each ember between neighbouring samples
  // as the head bobs. Fade it away as the two sockets become one pixel.
  let eye=vec2f(ax-.031,y-.086);
  let pin=max(vec2f(0.),1.-abs(eye)/max(.0084,pitch));
  let ember=pin.x*pin.y*(1.-smoothstep(.028,.073,pitch));
  let alive=1.-smoothstep(.0,.12,c.mark.w);
  glow=mix(vec3f(.124,.108,.069),vec3f(1.52,.315,.047),min(1.,fade*2.5))*(ember*front*alive);
  let socket=1.-smoothstep(.0001,.00115,dot(eye,eye));
  let jaw=1.-smoothstep(.009,.024,abs(y-.029)+ax*.42);
  let tile=u32(c.details.y)&3u;
  let hair=smoothstep(.122,.159,y-.55*min(0.,c.q.z-.04));
  let skull=select(hair,hair*(1.-smoothstep(.0,.056,c.q.z)),tile==0u);
  let flesh=handPigment(tile)*(.85-.68*skull)*(.55+.45*smoothstep(-.046,.025,y));
  dye=flesh*(1.-front*(.86*socket+.81*jaw));
  // The same 320 px studies and eye centres as feverFace. At this
  // resolution a single mip covers the cheek, hair fibres and pores.
  if(fade<1.&&front>0.&&textureDimensions(fallenFace,0).x>4u&&textureNumLayers(fallenFace)>=4u){
   let guide=array<vec4f,4>(vec4f(169.,134.,43.,233.),vec4f(166.,143.,42.,237.),
    vec4f(168.,126.,44.,231.),vec4f(168.,130.,42.,225.))[tile];
   let faceUV=guide.xy+vec2f(c.q.x*guide.z/.031,(.086-y)*(guide.w-guide.y)/.054);
   let coords=clamp(faceUV,vec2f(49.,6.),vec2f(276.,305.))/320.;
   let portrait=textureSampleLevel(fallenFace,repeatSampler,coords,i32(tile),min(4.,pitch*300.)).rgb;
   dye=mix(dye,portrait,front*(1.-fade)*(1.-skull)*smoothstep(-.01,.027,y));
  }
  let stain=smoothstep(.65,.83,scar+.21*c.mark.y+.12*max(0.,ridge));
  dye=mix(dye,vec3f(.093,.008,.005),stain*.075);
 }else{
  `+source.slice(cloth,light)+`
 let dark=nightfall();
 var key=0.;
 if(dark<1.){key=sunlit(c.at,n)*sunlightPower()*(1.-dark);}
 // Retain the clear and clouded sky averages and the dominant vertical
 // gradient. At full night the solar shadow taps contribute nothing.
 let over=cloudCover();
 let dome=mix(vec3f(.2,.27,.39),vec3f(.9,.93,.96),over*over);
 let fill=dome*((.78-.61*dark)*(.98+.92*n.y+.14*n.z))+vec3f(.21,.16,.14);
 let direct=max(0.,dot(cityFxSun.xyz,n)+.12)*vec3f(1.67,1.45,1.25)*key;
 // actorDaylight's reflected horizon. Let the moon rake across forearms
 // and the crown of the head, with a warmer key until the sun goes down.
 let dusk=obGlow();
 let side=dot(n,obKeyLight());
 let facing=clamp(dot(n,v),0.,1.);
 let rim=1.-facing;
 let grazing=rim*rim;
 let sweep=clamp((2.*facing+.36)*n.y-v.y+.5,0.,1.);
 let cool=vec3f(.128,.173,.243)*(.19+1.84*sweep);
 let bank=mix(vec3f(.186,.247,.371),vec3f(1.28,.56,.204),dusk);
 let flank=clamp(.25+.82*side,0.,1.);
 let edge=(cool+bank*flank*(.57+.71*rim))*(.014+.17*grazing*grazing);
 let sheen=mix(vec3f(.048,.0544,.064)*grazing*rim,edge,fade);
 // The same thin ground layer follows a deck or raised street. Sink feet
 // into it first, leaving the head and reaching hands clear. The flash,
 // torch and real atmospheric extinction still apply in the existing draw.
 let low=1.-smoothstep(-.83,.19,c.at.y-at_y(c.thing));
 let mist=fade*clamp((range-7.)*.055,0.,1.);
 let air=mix(vec3f(.032,.067,.105),vec3f(.157,.083,.089),dusk);
 let sky=(fill+direct)*(vec3f(1.)-vec3f(.77,.67,.54)*fade);
 let localLight=firelight(c.at,n)+.3183098862*obShotLight(c.at,n);
 let body=dye*(sky+localLight)+sheen+glow;
 return vec4f(aerial(mix(body,air,mist*(.018+.68*low)),c.at),1.);`+source.slice(end);
}
export const shader=distantSkin(skin(true));
