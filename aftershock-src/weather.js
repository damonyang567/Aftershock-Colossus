import {send} from './send.js';
import {bindHurtWash} from './outbreak/injury.js';
import {bindPulse} from './outbreak/camera/lensPulse.js';
import {waterLens} from './games/waterLens.js';
import {roundSeconds} from './games/rounds.js';
import {zombiesFor} from './games/entry.js';
import {circuits} from './games/risers.js';
import {Storm,lightning} from './games/squall.js';
import {silverLight} from './silver.js';
import {Mirror} from './mirror.js';
import {SKY_WORDS} from './solid/limits.js';
import {state as s} from './state.js';
// The page's own copy of the sky's volume. Who blocks it is kept in the
// surface worker (daylight.js), which says the words that changed.
const volume=new Uint32Array(SKY_WORDS),airVolume=new Uint32Array(0),air=new Mirror(airVolume,volume);
const cityLights=new Float32Array(0);
// Reduce the neutral overcast fill in mixed weather. The sun curve below
// keeps the existing mixed-sky key and trims the peak on white walls.
const brokenLevel=Math.fround(.28);
const front=new Storm();
const skyState=()=>s.storm?1:s.brokenSky?brokenLevel:s.overcast?1:0;
// A partial window image is valid for this display only. Permit it
// only if the next step will refresh the mirrors under every possible
// sky selection, including a switch to rain or to a clear sky.
function anotherView(){
 const v=levels[4];return +(v!==0&&v!==1);
}
// Keep the extra mode word beyond the outage rows. Neither a repair
// nor fifty simultaneous light changes can overwrite this room's sky.
const outbreakWord=20+circuits*8;
const airWord=outbreakWord+16;
const shoreWord=airWord+8;
const levels=new Float32Array(shoreWord+4);levels[4]=skyState();levels[5]=anotherView();
// Weather can run before lineup sets the mode or stage switches maps.
// Seed the first sky and its reflections from the room, even without a wave.
const survivalSky=()=>!!s.zombies||typeof room!=='undefined'&&zombiesFor(room?.name);
if(survivalSky()){
 levels[outbreakWord]=1;
 levels[0]=outbreakNight(s.outbreak?.time);
}
// The last two rows hold the air and sky coefficients for the current
// weather. Keep these outside the outage and survival ranges.
let meridian=s.game===2&&!levels[outbreakWord],coast=s.game===102&&!levels[outbreakWord];
function ease(a,b,x){
 const f=Math.max(0,Math.min(1,(x-a)/(b-a)));
 return f*f*(3-2*f);
}
function setAir(){
 const night=levels[0],cover=levels[4];
 const day=meridian?Math.min(1,Math.max(0,(Math.fround(.65)-night)*2.5)):0;
 const fair=day*(1-cover*cover)*(1-levels[6]);
 // Leave upper-air perspective on long views. A dry street needs
 // much less suspended moisture in the first hundred metres.
 levels[airWord]=levels[outbreakWord]?0:Math.fround(1-night)*Math.fround(1-cover);
 levels[airWord+1]=.0112-.0086*fair;
 levels[airWord+2]=.00024-.00014*fair;
 levels[airWord+3]=10.9-2.67*fair;
 // A thinner optical column leaves blue gaps between clouds. Keep
 // the solar disc and its corona independent of the cloud exposure.
 levels[airWord+4]=.124+.084*fair;
 const gain=Math.fround(3.86)+Math.fround(Math.fround(4.36)*cover);
 levels[airWord+5]=gain*(1-.19*fair);
 levels[airWord+6]=12.7-2.32*fair;
 levels[airWord+7]=3.14+1.63*fair;
 // Lower cloud bases retain a little scattered sunlight after the
 // street has fallen into shade. Rain and night extinguish it.
 levels[shoreWord+3]=0;
 if(coast){
  const bright=(1-cover*cover)*(1-levels[6]);
  const amber=(.174+.826*ease(.045,.56,night))*(1-ease(.56,.941,night))*bright;
  levels[shoreWord+3]=amber;
  // The photographic coast doesn't need the other maps' cloud fit.
  // Use those same two rows for scattering and extinction. The signed
  // slope distinguishes this table even when night or rain hides the sun.
  // A thin layer of salt spray sits under a longer, cooler column.
  const day=1-night,humid=1-bright;
  levels[airWord]=Math.LOG2E*(.00000088-.00000022*night);
  levels[airWord+1]=-Math.LOG2E*(.000083+.00136*night+.000106*humid);
  levels[airWord+2]=Math.LOG2E*(.000202+.000292*night+.000193*humid);
  levels[airWord+3]=(1.22-cover*(.369+.825*cover))*(day+.17*amber);
  // Keep the blue-side shadows cool as the west lights up. The warm
  // return is directional, so it doesn't tint every tower at dusk.
  levels[airWord+4]=.251*day+.016*night+.066*amber;
  levels[airWord+5]=.475*day+.031*night+.003*amber;
  levels[airWord+6]=.746*day+.072*night+.093*amber;
  levels[airWord+7]=.647-.32*amber;
 }
}
setAir();
bindPulse(levels,outbreakWord+1);
// A power outage occupies only the first six of its eight words.
// Keep the wound layer and the coverage of fixed walls in padding,
// independent of the lamp, muzzle and outage count.
bindHurtWash(levels,26);
let tone=0;
export const buffers={airVolume,cityLights,cityFxWeather:levels,stormFilaments:lightning};
// The edits of this step, for the worker. 'whole': it has none of the
// city, or another one: it is told all that stands.
const edits=new Map(),landed=[];
let whole=true,placed=null,outages=null,told=null,postLights=null;
export function resetLight(){whole=true;edits.clear();}
export function changeLight(id,raw){if(!whole)edits.set(id,raw);}
export function lightLanded(q){landed.push(q);}
// Lay what came since the last step: whether the street looks another way.
export function lightTake(){
 if(!landed.length)return false;
 for(const {air:a,lamps:b,place} of landed){
  if(a)for(let i=0,from=0;i<a.at.length;from+=a.at[i+1],i+=2)air.put(a.words,from,a.at[i],a.at[i+1]);
  if(place){
   // Publish the same centre that the lamp worker just finished. The
   // probe pass tracks word 17, so a lateral or vertical move must
   // invalidate the previous lighting volume just like a change of Z.
   levels[17]=place.length>3?1000+(place[0]+480)*1024+place[1]+(place[3]*65536):place[1];
   levels[3]=+(place[2]===4);
   levels[shoreWord]=place[0];levels[shoreWord+1]=place[3]||0;levels[shoreWord+2]=place[1];
   gpu.writeBuffer(levels);
  }
  if(b){
   const words=new Float32Array(b.words.buffer);
   // The worker handed over this buffer. A single span owns it all,
   // so the GPU can take it directly, even when the span starts mid-table.
   if(b.at.length===2&&b.at[1]===words.length)gpu.writeBuffer(cityLights,b.at[0],b.at[1],words);
   else for(let i=0,from=0;i<b.at.length;from+=b.at[i+1],i+=2)send(cityLights,words,from,b.at[i+1],b.at[i]-from);
  }
 }
 landed.length=0;air.upload();
 return true;
}
function electricity(next){
 if(next===outages)return;
 if(next&&outages&&next.length===outages.length){
  let j=0;while(j<next.length&&next[j]===outages[j])j++;
  if(j===next.length)return;
 }
 outages=next;
 const count=next?next.length/6:0;
 levels[16]=count;
 for(let i=0;i<count;i++){
  const k=20+8*i;
  for(let j=0;j<6;j++)levels[k+j]=next[i*6+j];
 }
 gpu.writeBuffer(levels,0,20+count*8);
}
// The lens follows the full pose. Its six-metre spill changes the
// lighting grid only after a visible move, or on disconnect/reconnect.
function shiftedPosts(next){
 if(next===postLights)return false;
 if(!next||!postLights||next.length!==postLights.length)return true;
 for(let i=0;i<next.length;i+=4){
  const x=next[i+1]-postLights[i+1],y=next[i+2]-postLights[i+2],z=next[i+3]-postLights[i+3];
  if(next[i]!==postLights[i]||x*x+y*y+z*z>.0144)return true;
 }
 return false;
}
// 'parts': every patch that stands, by its number. 'worker' gives the thread
// that keeps the light.
let east=48,north=0,base=0;
const cityLight=[0,0,2],southLight=[0,76,2],waterLight=[12,-102,4];
function coastLights(){
 const p=mainCamera?.at;
 if(p){
  // A generous overlap keeps a moving camera over the same field.
  // Centres land on whole lamp and probe cells on both device sizes.
  if(Math.abs(p.x-east)>30)east=Math.round(p.x/48)*48;
  if(Math.abs(p.z-north)>30)north=Math.round(p.z/48)*48;
  if(p.y>base+24||p.y<base+6)base=Math.max(p.y<-.25?-8:0,Math.round((p.y-15)/16)*16);
 }
 if(placed?.[0]===east&&placed[1]===north&&placed[3]===base)return placed;
 return [east,north,2,base];
}
export function lightUpdate(parts,worker){
 electricity(s.status?.outages||null);
 silverLight(levels[0],levels[4]);
 // The helper gets a clone. Keep the last successful location here
 // so a quiet step needs neither a message nor a string key.
 const place=s.game===102?coastLights():s.waterfront?waterLight:s.south?southLight:cityLight;
 const posts=s.status?.wiredPosts||null,shifted=whole||shiftedPosts(posts);
 if(!whole&&!edits.size&&placed===place&&told===outages&&!shifted)return;
 const word={light:true,reset:whole};
 if(whole||placed!==place)word.place=place;
 if(whole||told!==outages)word.outages=outages;
 if(shifted)word.posts=posts;
 // Start the helper before reserving the entire street a second time.
 // A failed allocation must not consume a light change or a fresh sky.
 let target,ids,ends,words;
 const list=whole?parts:edits;
 let n=0,i=0;
 for(const p of list.values())n+=(whole?p.raw:p)?.length||0;
 try{
  target=worker();
  ids=new Int32Array(list.size);ends=new Int32Array(list.size);
  words=new Uint32Array(n);
 }catch(error){
  if(error?.name==='RangeError'||error?.name==='QuotaExceededError')return;
  throw error;
 }
 n=0;
 for(const [id,p] of list){
  const raw=whole?p.raw:p;
  ids[i]=id;if(raw){words.set(raw,n);n+=raw.length;}
  ends[i++]=n;
 }
 try{target.postMessage({...word,ids,ends,words},[ids.buffer,ends.buffer,words.buffer]);}
 catch(error){
  if(error?.name==='RangeError'||error?.name==='QuotaExceededError')return;
  throw error;
 }
 if(word.posts!==undefined)postLights=posts;
 placed=place;told=outages;edits.clear();whole=false;
}
// The opening and final stretch hold the original day and night looks.
// Sample room time directly, including after reconnects or a long frame.
export function roundNight(now){
 const u=Math.min(1,Math.max(0,(now%roundSeconds-20)/(roundSeconds-65)));
 return u*u*(3-2*u);
}
// The wave clock stops with a solo pause and is shared by a joining
// guest. Dusk never cycles back to daylight in a long survival run.
export function outbreakNight(elapsed){
 const t=Number.isFinite(elapsed)?Math.max(0,Math.min(1,elapsed/132)):0;
 return .54+.46*t*t*(3-2*t);
}
let reflectedTone=0,stormTone=0;
export function step(dt){
 const afterglow=levels[11]>.024;
 const rain=front.advance(s,dt,volume,levels,typeof me!=="undefined"&&!!me?.reduceMotion);
 const survival=survivalSky();
 const switched=levels[outbreakWord]!==+survival;
 levels[outbreakWord]=+survival;
 if(switched&&!survival)levels.fill(0,outbreakWord+12,outbreakWord+16);
 // Manual light wins over powder and plasma, as in Last Ride Out.
 // The lamp uses the spare W after the lens, even with the launcher up.
 const lamp=+(survival&&!!s.zLamp&&!s.zExit&&!s.hidden&&!s.loading&&!s.syncing&&
   !s.pendingReset&&s.outbreak?.phase!=='lost'&&
   !!s.outbreak?.players?.some(p=>p.id===s.outbreak.localId&&p.hp>0&&!p.away&&!p.flightOwner));
 const lampChanged=levels[outbreakWord+11]!==lamp;
 levels[outbreakWord+11]=lamp;
 const dusk=survival?outbreakNight(s.outbreak?.time):s.game!==3?roundNight(s.roundTime??time.now):0;
 s.night=dusk>=.65;
 const stormTarget=s.storm ? .713 : 0;
 stormTone+=(stormTarget-stormTone)*(1-Math.exp(-dt*4));
 if(Math.abs(stormTone-stormTarget)<.001)stormTone=stormTarget;
 const q=survival?dusk:dusk+(1-dusk)*stormTone;
 // Only invalidate the cached bounce when the change is visible. The sky,
 // lamps and directly lit surfaces fade continuously. A round's dusk crosses
 // that twice a second for minutes: the mirrors follow it at the clouds' pace,
 // and at once only where the light changes by a twentieth in a second.
 const drifts=reflectedTone!==q,fast=Math.abs(tone-q)>.05*dt;
 const shifted=switched||Math.abs(reflectedTone-q)>=.003||((q===0||q===1)&&reflectedTone!==q);
 if(shifted){reflectedTone=q;s.roundShade=q;}
 const scan=+(s.scan&&!s.hidden&&!s.playing&&!s.help);
 const phase=Math.floor(time.now*4)%144;
 const weather=skyState();
 // Keep the moving sky and its reflections live without mistaking
 // the rounded f32 cloud fraction for a new lighting change.
 s.skyMotion=weather===brokenLevel||drifts;
 s.lightShift=lampChanged||switched||shifted&&fast||levels[4]!==weather||afterglow||levels[11]>.024;
 // The lobby's picture reaches the glass some frames after the world
 // does. What is behind it is dark until then: no sky before the city
 // is here, and no street before the lobby opens on it.
 const shown=!s.ready||s.entering?0:s.lobby&&s.lobby.waiting!==false?1:2;
 const depth=waterLens(s,dt,time.now);
 if(levels[19]!==depth){
  levels[19]=depth;gpu.writeBuffer(levels,19,1);
 }
 // The glass adds its background over whatever fraction of a scene
 // is transparent. Fixed walls used to pass the entire blue background
 // through. Leave just 1/32 of the alpha range to identify a reusable
 // sample under glazing, well above half-float rounding. Retain the
 // existing blue fill at night, aboard ship and in survival.
 const fixed=Math.fround(!survival&&(s.game===2||s.game>=100)?(31/32)*Math.min(1,Math.max(0,1.5-2*q)):0);
 const street=s.game===2&&!survival,beach=s.game===102&&!survival;
 if(meridian===street&&beach===coast&&!switched&&!lampChanged&&!rain&&tone===q&&levels[27]===fixed&&levels[1]===scan&&levels[2]===phase&&levels[4]===weather&&levels[18]===shown)return;
 meridian=street;coast=beach;
 // A passing shower has left a partial reflective layer. Storm
 // simulation still owns the water, lightning and drying curve.
 levels[7]=coast?.47+.53*front.film:front.film;
 levels[27]=fixed;
 levels[18]=shown;
 levels[4]+=(weather-levels[4])*(1-Math.exp(-dt*4.7));
 if(Math.abs(levels[4]-weather)<.001)levels[4]=weather;
 levels[5]=anotherView();
 levels[2]=phase;
 levels[1]=scan;
 tone=q;
 levels[0]=tone;setAir();gpu.writeBuffer(levels);
}
export const shader=`
var<storage,read> airVolume:array<vec4u>;
var<storage,read> cityLights:array<vec4f>;
var<storage,read> cityFxWeather:array<vec4f>;
fn linePower(p:vec3f)->bool{
 let count=u32(cityFxWeather[4].x);
 for(var k=0u;k<count;k++){
  let b=cityFxWeather[5u+2u*k];
  let span=cityFxWeather[6u+2u*k];
  if(all(p.xz>=b.xy)&&all(p.xz<b.zw)&&p.y>=span.x&&p.y<span.y){return false;}
 }
 return true;
}
fn nightfall()->f32{return cityFxWeather[0].x;}
fn fixedWallCoverage()->f32{return cityFxWeather[6].w;}
fn obHurtWash()->f32{return cityFxWeather[6].z;}
fn obJetWindow()->vec4f{return cityFxWeather[${outbreakWord/4+1}];}
fn obJetCentre()->vec2f{return cityFxWeather[${outbreakWord/4}].zw;}
fn obJetPaint()->vec3f{return cityFxWeather[${outbreakWord/4+2}].xyz;}
fn zombieNight()->bool{return cityFxWeather[${outbreakWord/4}].x>.5;}
// Last Ride Out blocks.bwSpotFrom, using the existing weather page.
// Only the front camera illuminates the local shooter's view.
fn obSpotFrom(p:vec3f,n:vec3f,torch:bool,energy:vec4f)->vec3f{
 if(!torch&&energy.w<=0.){return vec3f(0.);}
 let angle=select(1.28,.44,torch);
 let reach=select(5.,43.,torch);
 let light=select(energy,vec4f(1.,.846873232,.610495571,120.),torch);
 let offset=.14*mainCamera.right-.12*mainCamera.up;
 let direction=normalize(mainCamera.forward*5.-offset);
 let delta=mainCamera.at+offset-p;
 let distance2=max(.0001,dot(delta,delta));
 if(distance2>=reach*reach){return vec3f(0.);}
 let incident=delta*inverseSqrt(distance2);
 let spot=smoothstep(cos(angle),cos(angle*.25),-dot(incident,direction));
 let cutoff=clamp(1.-pow(distance2/(reach*reach),2.),0.,1.);
 let falloff=light.w*spot*cutoff*cutoff/max(.01,pow(distance2,.775));
 return light.rgb*falloff*max(0.,dot(n,incident));
}
fn obShotLight(p:vec3f,n:vec3f)->vec3f{
 if(!isMainCamera||!zombieNight()){return vec3f(0.);}
 let torch=cityFxWeather[${outbreakWord/4+2}].w>.5;
 return obSpotFrom(p,n,torch,cityFxWeather[${outbreakWord/4+3}]);
}
fn obLensPulse()->f32{return cityFxWeather[${outbreakWord/4}].y;}
fn cityHere()->f32{return min(1.,cityFxWeather[4].z);}
// A mirror may take its picture before the city is shown, and it keeps it.
fn citySky()->f32{return select(1.,cityHere(),isMainCamera);}
fn cityStreet()->f32{return max(0.,cityFxWeather[4].z-1.);}
fn downpour()->f32{return cityFxWeather[1].z;}
fn wetFilm()->f32{return cityFxWeather[1].w;}
fn lightningFlash()->f32{return cityFxWeather[2].w;}
fn stormTime()->f32{return cityFxWeather[3].x;}
// Both the lens on the street and the spray above it use the same
// drop, identified in world space. Moving the eye cannot restart it.
fn rainStrike(cell:vec2f,cycle:f32)->vec3f{
 let t=cycle+cityFxHash(cell+vec2f(9.28,-.34));
 let key=cell+floor(t)*vec2f(41.6,59.07);
 return vec3f(.392*vec2f(cityFxHash(key),cityFxHash(key+.374)),fract(t));
}
fn cloudCover()->f32{return cityFxWeather[1].x;}
fn coastGold()->f32{return cityFxWeather[${shoreWord/4}].w;}
fn airCoefficients()->vec4f{return cityFxWeather[${airWord/4}];}
fn coastScatter()->vec4f{return cityFxWeather[${airWord/4+1}];}
fn sunlightPower()->f32{
 let sky=cloudCover();
 return 1.22-sky*(.369+.825*sky);
}

// A finite air mass at grazing angles. The shorter wavelengths rise
// first. Extra aerosol warmth is confined to the solar azimuth.
fn weatherDome(y:f32,sunward:f32,slope:f32)->vec3f{
 let air=(1.-y)/(1.+slope*y);
 let haze=vec3f(.637,.691,.533)+vec3f(.518,.173,-.104)*sunward;
 // Residual aerosol scattering peaks between the hazy horizon and
 // the zenith. The slope already follows daylight and cloud cover,
 // returning to 3.14 at night, in heavy weather and on other maps.
 let column=(slope-3.14)*(1.-air)*(.33+1.695*air);
 let dome=vec3f(.029,.155,.489)+air*mix(vec3f(.19,.538,.876),haze,air);
 return dome+vec3f(.061,-.003,-.043)*column;
}

// Keep the atlas and its reflection on the same bearing. The clear
// and overcast exposures occupy opposite halves of one texture.
fn weatherOvercast(on:vec2f,longitude:f32,angle:f32)->vec3f{
 let uv=vec2f(fract(longitude-1.9021*.15915494),.5+clamp(.466-angle*.289,.004,.468));
 let mist=textureSampleLevel(stratus,linearSampler,uv,0.).rgb;
 if(mist.g<.00002){return earlyLight(weatherRay(on));}
 let grey=mist*mist*(16.9-5.08*mist);
 let veil=grey*vec3f(.936,1.234,1.589)*(.777+.266*smoothstep(.006,.242,angle));
 let rain=downpour();
 if(rain<=0.){return veil;}
 let d=weatherRay(on);
 let belt=d.xz/(max(.0,d.y)+.093);
 let at=vec2f(.073,-.026)*stormTime();
 // Warp the wind field with the fine relief already in the atlas.
 let greySky=dot(grey,vec3f(.272,.6,.128));
 let q=cloudN(belt*1.57+at*1.54+greySky*.12);
 let cloud=smoothstep(.148,.941,q*.782+.218*greySky/(.91+greySky));
 let vapour=mix(vec3f(.21,.292,.361),vec3f(.919,1.107,1.208),cloud);
 let heavy=vec3f(.607,.794,.956)*pow(max(.01,greySky),1.814)*vapour;
 return mix(veil,mix(vec3f(.614,.761,.844),heavy,smoothstep(.017,.29,d.y)),rain);
}
// Shared by the sky and its reflection. A circular cap keeps the
// two angular scales equal at the zenith. Rotate the lower bank into
// the avenue only below the cap, so it cannot streak above the towers.
// Both curves keep the photographed sun at (.5, .1792) on the coast.
fn skyPlateUV(longitude:f32,angle:f32,solar:f32,incidence:f32,day:f32)->vec2f{
 if(cityFxSun.x>0.){
  let pole=1.-angle*.63661977;
  let p2=pole*pole;
  // The low cloud bank sits over the Keys. Keep the solar disc
  // fixed as the opposite horizon reveals the lower cumulus folds.
  let radius=.217+mix(.119*pole,.156522704*p2*p2*p2,incidence);
  let turn=mix(.078,.099*(1.-solar),smoothstep(.27,.73,pole));
  return vec2f(fract(.92*.15915494-longitude+turn),max(.002,pole*radius));
 }
 let rise=angle-.557;
 let arc=select(.218+angle*1.41800718,1.00783+rise*.55530516,rise>0.);
 let soft=max(0.,1.-abs(rise)*3.45);
 let bend=arc+.43135101*day*abs(rise)*soft*soft;
 let altitude=mix(.218+angle*.861212,bend,incidence);
 return vec2f(fract(longitude+.134*.15915494),clamp(.5-altitude*.31830989,.002,.43));
}
// The photograph's red and green channels rise toward white cloud.
// Use one continuous response from clear air through dense vapour.
fn coastRadiance(tap:vec3f,y:f32,sunward:f32,amber:f32)->vec3f{
 let low=1.-smoothstep(.068,.375,y);
 let h=(1.-y)/(1.+3.45*y);
 // Long paths through sea spray reduce the contrast of the lowest
 // cloud deck. At grazing incidence this curve meets miamiOffing.
 let blue=vec3f(.044,.169,.546)+h*(vec3f(.253,.6,1.156)+h*vec3f(.261,.01,-.677));
 let belt=(1.-smoothstep(.014,.615,y))*(.64+sunward);
 let air=mix(blue,blue*vec3f(1.16,.809,.805)+vec3f(.78,.237,.155)*belt,amber);
 // The cloud can only add light to the background at a given height.
 // The green channel preserves the sunlit folds inside the bank.
 let signal=.77*tap.r+.23*tap.g-.229*sunward;
 // A broad shoulder keeps the shaded cloud folds below the
 // bright edges in both the water and the unobstructed sky.
 let column=smoothstep(.173,.604,signal)*(.025+2.47*tap.g);
 let veil=smoothstep(.003,.134,y)*(1.-smoothstep(.754,.977,y));
 let day=vec3f(1.374,1.256,1.136)+vec3f(1.32,.796,.34)*low;
 let scatter=mix(day,vec3f(4.08,1.384,.401),amber);
 return air+scatter*(column*veil);
}
// In mixed weather the sun softens before the overcast plate appears.
// The common Miami setting therefore needs only the clear photograph.
fn skyCoverWeight(cover:f32)->f32{return smoothstep(${brokenLevel},1.,cover);}
fn weatherBank(on:vec2f,y:f32,mu:f32)->vec3f{
 if(textureDimensions(stratus).x<=2u){return earlyLight(weatherRay(on));}
 let angle=asin(y);
 let longitude=-on.x*.15915494;
 let cover=cloudCover();
 if(cover>=1.){return weatherOvercast(on,longitude,angle);}
 let uv=skyPlateUV(longitude,angle,mu,smoothstep(-.21,.957,mu),1.-nightfall());
 let tap=textureSampleLevel(stratus,linearSampler,uv,0.).rgb;
 if(tap.g<.00002){return earlyLight(weatherRay(on));}
 let hot=max(0.,mu);
 let sunward=hot*hot*hot*hot;
 var sky=vec3f(0.);
 if(cityFxSun.x>0.){
  sky=coastRadiance(tap,y,sunward,coastGold());
 }else{
  let optics=cityFxWeather[${airWord/4+1}];
  let dome=weatherDome(y,sunward,optics.w);
  // Red separates neutral vapour from blue air. Green resolves relief
  // inside clouds. Roll off the baked solar glare before adding the disk.
  // Thin the optical column toward the pole, where all longitudes
  // meet. The measured contours break up the opening above the player.
  let column=tap.r-optics.x-1.93*max(0.,y-.876);
  let cloud=clamp(column*optics.y,0.,1.)*smoothstep(.014,.19,y);
  let q=tap.g*tap.g;
  let rim=clamp((tap.g-.25)*2.84,0.,1.)*(.62+.38*sunward);
  let tint=vec3f(.793,.868,1.21)+vec3f(.462,.167,-.411)*rim;
  let diffuse=q*(optics.z/(.92+(4.25+6.2*sunward)*q));
  sky=mix(dome,tint*diffuse,cloud);
 }
 if(cover<=${brokenLevel}){return sky;}
 return mix(sky,weatherOvercast(on,longitude,angle),skyCoverWeight(cover));
}
// Squared chord length is 2(1-cos(theta)). The inverse cube is the
// forward lobe of Henyey-Greenstein with g about .866. Keep the softer
// inner corona separate from the half-degree photosphere.
fn weatherHalo(chord:f32)->vec3f{
 let mie=inverseSqrt(1.+48.*chord);
 let corona=1./(1.+1450.*chord);
 let disc=1.-smoothstep(.000011,.000038,chord);
 let gold=vec3f(1.,.816,.519)*(1.106*mie*mie*mie+1.84*corona);
 return (gold+vec3f(25.,22.6,18.7)*disc)*max(0.,sunlightPower()-.026);
}

// Capsize's sky has no atlas. Keep the condensation height, longitudinal
// periods and windward shoulders of the banks reflected in the lagoon.
// Their signed relief supplies both the normal and the thin optical edge.
fn weatherTrade(d:vec3f)->vec3f{
 let y=d.y;
 let east=dot(d.xz,vec2f(.8496,-.5274));
 let face=max(0.,east);
 let toward=face*face;
 var sky=weatherDome(y,toward*toward,3.14);
 if(y>.011&&y<.55){
  let shell=d.xz*(23.1-20.7*y);
  let broad=cloudN(shell*.49+vec2f(13.86,-2.7));
  let pebble=cloudN(shell*1.53+vec2f(.47,-1.56)+broad*.69);
  let rolls=cloudN(shell*3.95+pebble*.81);
  let noise=cloudN(shell*10.62+rolls*.81);
  let erosion=.17*(broad-.5)+.153*(pebble-.5)+.088*(rolls-.5)+.048*(noise-.5);
  let h=y+.154*erosion;
  let lon=atan2(d.x,d.z)*.159154943+.5;
  let bank=odBankRelief(vec2f(lon*19.+.11*(pebble-.5)+.045*(rolls-.5)+.15,(h-.056)*3.99),19.);
  let towers=odBankRelief(vec2f(lon*57.-.19+.056*(noise-.5),(h-.079-.117*bank.x-.059*broad)*8.15),57.);
  let cap=towers.x*(.265+.735*smoothstep(.11,.72,bank.x+.39*(broad-.5)));
  let side=smoothstep(-.1,.1,cap-bank.x);
  let normal=mix(bank.yz,towers.yz,side);
  let shape=mix(bank.x,cap,side);
  let mask=shape+.93*erosion*min(1.,6.*shape)-.143;
  let base=h-.054-.017*broad-.016*pebble;
  let density=smoothstep(-.04,.051,mask)*smoothstep(-.022,.035,base);
  let facing=dot(d.xz,vec2f(.5274,.8496));
  let slope=.84*normal.y+.54*normal.x*facing+.17*east;
  let lit=clamp(.42+.71*slope+1.17*erosion+.21*(rolls-.5),0.,1.);
  let rim=(1.-smoothstep(.0,.21,mask))*lit*(.46+1.24*toward);
  let under=vec3f(.306,.378,.607)+vec3f(.251,.269,.318)*smoothstep(.0,.15,base);
  let white=vec3f(.494,.608,.87)+vec3f(2.35,2.07,1.47)*lit*lit;
  let cloud=mix(under,white,smoothstep(-.014,.108,base+.069*slope))*(.912+.161*noise);
  let far=smoothstep(.33,.68,.55*broad+.45*pebble+erosion)*smoothstep(.012,.066,h)*(1.-smoothstep(.071,.132,h));
  sky=mix(sky,vec3f(1.33,1.405,1.62),far);
  sky=mix(sky,cloud+vec3f(1.25,1.01,.674)*rim,density*(1.-smoothstep(.33,.55,y)));
 }
 if(y>.12){
  let p=d.xz*(3.27/(y+.152));
  let wind=vec2f(.73*p.x+.68*p.y,.68*p.x-.73*p.y);
  let ice=cloudN(wind*vec2f(1.66,.49)+vec2f(7.17,4.67));
  var wisp=.5;
  if(y<.6){wisp=mix(cloudN(wind*vec2f(6.84,1.48)+ice*1.4),.5,smoothstep(.42,.6,y));}
  let lace=smoothstep(.528,.837,.62*ice+.38*wisp)*smoothstep(.12,.43,y);
  sky=mix(sky,vec3f(1.35,1.42,1.607),(.137-.11*smoothstep(.23,.57,y))*lace);
 }
 if(downpour()>.001){return mix(sky,panorama(d,0.),downpour());}
 return sky;
}

// The moving evening front replaces the daylight bank as the ship
// settles. Its bearing follows the same track as the lamps and sea.
fn weatherFront(d:vec3f,sink:f32)->vec3f{
 let sun=odEveningSun(sink);
 let beam=clamp(dot(d,sun),0.,1.);
 let band=exp(-d.y*6.9);
 let veil=exp(-abs(d.y-sun.y)*12.);
 let axis=clamp(dot(d.xz,normalize(sun.xz))*inverseSqrt(max(1.e-8,dot(d.xz,d.xz))),0.,1.);
 let square=axis*axis;
 let glow=square*square*square*square;
 let horizon=mix(vec3f(.219,.272,.344),vec3f(2.41,.454,.073),glow);
 let upper=mix(vec3f(.019,.042,.085),vec3f(.244,.099,.067),glow);
 let back=mix(upper,horizon,band)+vec3f(3.12,.935,.173)*glow*veil;
 let wind=vec2f(.022,-.004)*camera.time;
 let q=d.xz*vec2f(1.131,1.728)/(.096+d.y)+vec2f(17.31,-13.9)+wind;
 let soft=odSquall(q*.608);
 let wrack=odSquall(q*2.71+soft*1.75);
 let micro=cloudN(q*64.34+wrack*2.6);
 let layer=.78*soft+.22*wrack+.052*(micro-.5)-(.249+.143*glow+.22*glow*glow*glow*glow+.11*band);
 let shade=smoothstep(-.082,.079,layer)*smoothstep(.006,.18,d.y);
 let gap=1.-smoothstep(.0,.18,abs(layer));
 let silver=vec3f(3.7,1.03,.22)*glow*(.16+1.18*veil)*gap*gap;
 let mass=mix(vec3f(.009,.019,.038),vec3f(.16,.183,.269),clamp(.89-2.87*layer+.72*(wrack-.5)+.15*(micro-.5),0.,1.));
 let lit=mass+vec3f(.83,.27,.084)*glow*band*(.63+wrack);
 var sky=mix(back,lit+silver,shade);
 let streaks=cloudN(vec2f(242.*d.x+92.*d.z+19.*d.y,d.y*2.71)+wind);
 let shower=smoothstep(.48,.68,soft-.29*(d.y-.24))*(1.-smoothstep(.08,.32,d.y))*(1.-glow);
 sky=mix(sky,vec3f(.113,.142,.169),.78*shower*(.54+.46*streaks));
 let edge=vec3f(1.,.452,.117)*(.0158/(.00229+(1.-beam))+.143*glow);
 let disc=vec3f(34.,21.,8.)*smoothstep(.999908,.999982,beam);
 let slit=exp(-abs(d.y-sun.y)*184.)*pow(beam,21.);
 return sky+(edge+disc+vec3f(1.3,.44,.087)*slit)*(1.-.867*shade);
}

fn weatherLagoon(ray:vec3f,trim:vec4f)->vec3f{
 let d=vec3f(ray.x,max(0.,ray.y),ray.z);
 let storm=smoothstep(.1,12.,trim.x);
 var bank=vec3f(0.);
 if(storm<.9999){bank=weatherTrade(d);}
 if(trim.x>.1){bank=mix(bank,weatherFront(d,trim.x),storm);}
 let axis=ray-normalize(vec3f(.58,.77,-.36));
 let sun=weatherHalo(dot(axis,axis))*(1.-smoothstep(.1,9.,trim.x));
 let lagoon=mix(bank+sun,bank*vec3f(.018,.034,.072),nightfall());
 let ocean=mix(vec3f(.002,.034,.067),vec3f(.031,.225,.296),smoothstep(-.36,.96,ray.y));
 return mix(lagoon,ocean,smoothstep(2.55,6.4,trim.w));
}

// Retain the survival clock, celestial bodies and twilight radiance.
// A single relief lights each cloud's violet base and sunward edge.
// High wisps reuse the same weather cells as the lower bank.
fn weatherTwilight(ray:vec3f)->vec3f{
 let d=vec3f(ray.x,max(0.,ray.y),ray.z);
 let y=d.y;
 let fire=obGlow();
 let night=smoothstep(.664,.937,nightfall());
 let cover=cloudCover();
 let sunset=fire*(1.-.77*cover);
 var sky=obDuskReflection(d);
 let pixel=max(.00023,camera.fov/max(1.,camera.resolution.y));
 if(night>.005&&y>.057){sky+=obStarlight(d,pixel)*night*smoothstep(.057,.293,y);}
 let moon=obLunar();
 let lunar=clamp(dot(d,moon),0.,1.);
 if(lunar>.99955&&moon.y>-.022){sky+=obMoonFace(d,moon,pixel)*smoothstep(-.02,.075,moon.y);}
 let sun=obSolar();
 let sunward=clamp(dot(d,sun),0.,1.);
 if(sunward>.99945&&sun.y>-.024){
  let dist=length((d-sun)*vec3f(1.,1.066,1.));
  let disc=1.-smoothstep(.014-.59*pixel,.014+.59*pixel,dist);
  sky+=vec3f(22.,11.72,3.01)*disc*sunset*smoothstep(-.022,.047,sun.y);
 }
 let roll=1.-fire+.66*night;
 let sweep=vec2f(.19,-.35)*roll;
 let shell=d.xz*(22.36-17.1*y)+sweep;
 let broad=cloudN(.44*shell+vec2f(7.31,-2.53));
 let axis=max(0.,dot(d.xz,vec2f(.49,-.872)));
 let west=axis*axis*axis*axis;
 if(y>.004&&y<.46){
  let halo=1./(1.+76.*(1.-sunward));
  let ice=1./(1.+125.*(1.-lunar));
  let wisps=cloudN(shell*1.63+vec2f(.7,.5)*broad);
  let grain=cloudN(shell*4.71+wisps*.83);
  let edge=.28*(broad-.5)+.21*(wisps-.5)+.102*(grain-.5);
  let h=y+.116*edge;
  let flank=(atan2(d.x,d.z)*.159154943+.5)*17.+.32*(wisps-.5)+.094*(grain-.5)+.056*roll;
  let base=odBankRelief(vec2f(flank,(h-.015-.035*broad)*5.54),17.);
  let cap=odBankRelief(vec2f(3.*flank-.57,(h-.067-.096*base.x-.032*broad)*8.22),51.);
  let tower=cap.x*(.32+.68*smoothstep(.07,.66,base.x));
  let shape=max(base.x*.66,tower);
  let mask=shape+(edge+.19*(wisps-.38))*min(1.,9.*shape)-.182-.29*halo-.12*ice+.121*cover;
  let slant=mix(base.yz,cap.yz,smoothstep(-.13,.12,tower-base.x));
  let tilt=slant.x*dot(d.xz,vec2f(.872,.49));
  let light=clamp(.44+.41*slant.y+.28*tilt+.83*edge+.23*(grain-.5),0.,1.);
  let rim=1.-smoothstep(.0,.235,mask);
  let inside=mix(vec3f(.112,.083,.211),vec3f(.009,.017,.043),night)*(.57+.98*light);
  let warm=vec3f(.637,.175,.038)*(.19+.83*west)*(.24+.94*light);
  let silver=vec3f(1.49,.565,.107)*sunset*(.27+.83*west+halo)*(.38+.76*light);
  let cool=vec3f(.112,.176,.268)*night*(.23+.82*ice)*(.37+light);
  let bank=inside+sunset*warm+(silver+cool)*rim*rim;
  let opacity=smoothstep(-.074,.061,mask)*smoothstep(.012,.077,h)*(1.-smoothstep(.298,.45,h));
  sky=mix(sky,bank,opacity);
 }
 if(y>.102){
  let plane=d.xz/(.147+y);
  let wind=vec2f(.84*plane.x+.54*plane.y,.54*plane.x-.84*plane.y);
  let q=wind*vec2f(1.36,4.92)+vec2f(13.4,3.76)+sweep;
  let high=cloudN(q+vec2f(0.,.84*broad));
  let tendril=cloudN(q*vec2f(2.62,3.91)+high*1.4);
  let veil=smoothstep(.49,.856,.61*high+.29*tendril+.10*broad)*smoothstep(.102,.266,y);
  let cool=mix(vec3f(.211,.217,.369),vec3f(.023,.047,.105),night);
  sky=mix(sky,cool+sunset*vec3f(.758,.207,.046)*(.38+.68*west),.56*veil);
 }
 let overcast=mix(vec3f(.219,.233,.277),vec3f(.034,.05,.085),night);
 return mix(sky,overcast*(.559+1.112*broad),cover*(.32+.51*cover))+vec3f(.56,.713,1.)*lightningFlash();
}

// lib/sky supplies Mercator longitude and height. Recover a full
// direction only for the ship, survival sky, rain or initial atlas load.
fn weatherRay(on:vec2f)->vec3f{
 return normalize(vec3f(sin(on.x),sinh(clamp(on.y,-10.,10.)),-cos(on.x)));
}
fn skyOnMap(on:vec2f)->vec3f{
 let trim=rayShift[2];
 if(zombieNight()){
  var ray=weatherRay(on);
  if(trim.w>=.5){ray=odWorldDir(ray,trim.xyz);}
  let evening=weatherTwilight(ray);
  if(trim.w<=2.55){return evening*citySky();}
  let deep=mix(vec3f(.002,.018,.046),vec3f(.017,.102,.167),smoothstep(-.36,.96,ray.y));
  return mix(evening,deep,smoothstep(2.55,6.4,trim.w))*citySky();
 }
 if(trim.w>=.5){return weatherLagoon(odWorldDir(weatherRay(on),trim.xyz),trim)*citySky();}
 // Inverse Mercator. The horizontal ray length and its height share
 // a denominator. The azimuth is measured from -Z by the sky library.
 let t=exp(-max(0.,on.y));
 let inv=1./(1.+t*t);
 let y=(1.-t*t)*inv;
 let mu=-cos(on.x+select(-.134,.92,cityFxSun.x>0.));
 // Read the uniform components separately for Metal's packed vec3 layout.
 let sun=cityFxSun.y*y+length(vec2f(cityFxSun.x,cityFxSun.z))*mu*(2.*t*inv);
 let bank=weatherBank(on,y,mu);
 let lit=bank+weatherHalo(max(0.,2.-2.*sun));
 var color=mix(lit,bank*vec3f(.012,.023,.044)+vec3f(.001,.003,.016),nightfall());
 if(lightningFlash()>0.){
  let beam=normalize(cityFxWeather[2].xyz);
  let a=max(0.,dot(vec2f(sin(on.x),-cos(on.x)),beam.xz)*(2.*t*inv)+beam.y*y);
  let a4=a*a*a*a;let a8=a4*a4;let a16=a8*a8;
  let flare=lightningFlash()*(.281+1.38*a4*a+3.65*a16*a16);
  color+=vec3f(.56,.713,1.)*(bank+.19)*flare;
 }
 return color*citySky();
}

fn cityLightOrigin()->vec3f{return cityFxWeather[${shoreWord/4}].xyz;}
fn blockColumn(p:vec3f)->vec4u{
 let outer=abs(p.z)>=48.;
 let xz=vec2i(floor(p.xz*select(2.6666667,2.,outer)))+select(vec2i(128),vec2i(128,select(352,-96,p.z>=48.)),outer);
 if(any(xz<vec2i(0))||any(xz>vec2i(255,select(255,127,p.z>=48.)))){return vec4u(0u);}
 return airVolume[u32(xz.x+256*xz.y)+select(0u,select(65536u,131072u,p.z>=48.),outer)];
}
fn coverAt(p:vec3f)->f32{
 if(p.y>=select(32.,64.,abs(p.z)>=48.)){return 0.;}
 if(p.y<0.){return 1.;}
 let col=blockColumn(p);
 let y=u32(p.y*select(4.,2.,abs(p.z)>=48.));
 return f32((col[y>>5u]>>(y&31u))&1u);
}
fn exposedToSky(p:vec3f)->f32{
 let col=blockColumn(p);
 let y=u32(max(0.,p.y*select(4.,2.,abs(p.z)>=48.)));
 let i=vec4u(0u,32u,64u,96u);
 let mask=select(vec4u(0xffffffffu)<<clamp(vec4u(y)-min(i,vec4u(y)),vec4u(0u),vec4u(31u)),vec4u(0u),i+32u<=vec4u(y));
 return select(1.,0.,any((col&mask)!=vec4u(0u)));
}
// Angular extent of the first eave seen from a surface. A sign
// thirty metres above a window removes a sliver of the upper hemisphere,
// while the same sign at arm's length shelters most of it.
fn canopyOpening(p:vec3f,reach:f32)->f32{
 let cell=select(.25,.5,abs(p.z)>=48.);
 let start=max(0.,p.y/cell);
 let y=u32(start);
 let base=vec4u(0u,32u,64u,96u);
 let dist=vec4u(y)-min(base,vec4u(y));
 let bits=blockColumn(p)&(vec4u(0xffffffffu)<<min(dist,vec4u(31u)));
 let above=select(base+countTrailingZeros(bits),vec4u(160u),(bits==vec4u(0u))|(dist>=vec4u(32u)));
 let first=min(min(above.x,above.y),min(above.z,above.w));
 let h=max(0.,(f32(first)-start)*cell);
 return select(h*h/(h*h+reach*reach),1.,first>=128u);
}
// A point sun can use one hard visibility column. An overcast sky
// is a distributed source. Filter first-hit aperture in world metres,
// so a vehicle moving off its parking spot leaves no square footprint.
// The four columns share the same height mask and tile. Read them
// once, then locate the first occupied 32-cell slab before counting
// its low bits. No angular sample is blended until the first-hit
// heights have been converted into the original aperture fractions.
fn firstEave(col:vec4u)->u32{
 let left=select(col.y,col.x,col.x!=0u);
 let right=select(col.w,col.z,col.z!=0u);
 let first=select(right,left,left!=0u);
 let base=select(select(96u,64u,col.z!=0u),select(32u,0u,col.x!=0u),left!=0u);
 return base+countTrailingZeros(first);
}
fn openGroup(k:u32,mask:vec4u,start:f32,cell:f32,reach:f32)->vec4f{
 let a=airVolume[k]&mask;
 let b=airVolume[k+1u]&mask;
 let c=airVolume[k+256u]&mask;
 let d=airVolume[k+257u]&mask;
 let first=vec4u(firstEave(a),firstEave(b),firstEave(c),firstEave(d));
 let h=max(vec4f(0.),(vec4f(first)-start)*cell);
 return select(h*h/(h*h+reach*reach),vec4f(1.),first>=vec4u(128u));
}
fn filteredCanopy(p:vec3f,reach:f32)->f32{
 let k=select(.375,.5,abs(p.z)>=48.);
 let st=p.xz/k-.5;
 let u=fract(st);let v=(floor(st)+.5)*k;
 let outer=abs(p.z)>=48.;
 let xz=vec2i(floor(st))+select(vec2i(128),vec2i(128,select(352,-96,p.z>=48.)),outer);
 if(all(xz>=vec2i(0))&&all(xz<vec2i(255,select(255,127,p.z>=48.)))){
  let cell=select(.25,.5,outer);
  let start=max(0.,p.y/cell);
  let y=u32(start);let row=vec4u(0u,32u,64u,96u);
  let shift=vec4u(y)-min(row,vec4u(y));
  let mask=select(vec4u(0u),vec4u(0xffffffffu)<<min(shift,vec4u(31u)),shift<vec4u(32u));
  let i=u32(xz.x+256*xz.y)+select(0u,select(65536u,131072u,p.z>=48.),outer);
  let a=openGroup(i,mask,start,cell,reach);
  return mix(mix(a.x,a.y,u.x),mix(a.z,a.w,u.x),u.y);
 }
 // At the seam either half of the filter may be in the other
 // district, with its own horizontal and vertical cell sizes.
 let c=vec3f(v.x,p.y,v.y);
 let dx=vec3f(k,0.,0.);let dz=vec3f(0.,0.,k);
 return mix(mix(canopyOpening(c,reach),canopyOpening(c+dx,reach),u.x),
   mix(canopyOpening(c+dz,reach),canopyOpening(c+dx+dz,reach),u.x),u.y);
}
fn skylight(p:vec3f,n:vec3f)->vec2f{
 let q=p+n*.436;
 let sky=.28*exposedToSky(q)+.18*(exposedToSky(q+vec3f(.72,.29,.52))+exposedToSky(q+vec3f(-.52,.29,.72))+exposedToSky(q+vec3f(.52,.29,-.72))+exposedToSky(q+vec3f(-.72,.29,-.52)));
 let t=select(vec3f(0.,1.,0.),vec3f(1.,0.,0.),abs(n.y)>.91);
 let b=normalize(cross(t,n));let a=cross(n,b);
 let occ=coverAt(q+a*.65)+coverAt(q-a*.65)+coverAt(q+b*.65)+coverAt(q-b*.65);
 return vec2f(sky,clamp(1.-.132*occ,.37,1.));
}
// Same compressed fringe as daylight.js. The central 32 m retain
// the original 2 m grid, including the Meridian window lookup.
fn fixtureCell(p:vec3f)->vec3i{
 let q=p-cityLightOrigin();
 let st=(q.xz+clamp(q.xz,vec2f(-32.),vec2f(32.)))*.25;
 let y=q.y*mix(.5,.25,cityFxWeather[0].w);
 return vec3i(floor(vec3f(st.x,y,st.y)))+vec3i(24,0,24);
}
// Evaluate nearby fixtures together. Distance, incidence and intervening
// material control their contribution. The index only selects a list,
// so crossing a cell boundary no longer changes the key light outright.
fn fixtureLight(p:vec3f,n:vec3f,lamp:vec4f)->vec3f{
 let v=lamp.xyz-p;
 let r2=dot(v,v);
 let blue=lamp.w<0.;
 let range=select(19.36,35.7,blue);
 if(r2>range){return vec3f(0.);}
 let incidence=dot(n,v*inverseSqrt(.0001+r2));
 let toward=mix(.105,1.,max(0.,incidence));
 let shell=1.-smoothstep(range*.312,range,r2);
 let diffuser=1.-.57*smoothstep(.44,1.59,-v.y);
 var gain=abs(lamp.w)*toward*shell*diffuser/(1.+r2*.58);
 if(gain<.0011){return vec3f(0.);}
 if(r2>.58){
  let start=p+n*.297;
  let a=(start-probeCorner())/probeSpan();
  let d=(lamp.xyz-start)/probeSpan();
  let c=textureSampleLevel(lightSources,linearSampler,a+d*.273,0.).a;
  let b=textureSampleLevel(lightSources,linearSampler,a+d*.517,0.).a;
  let e=textureSampleLevel(lightSources,linearSampler,a+d*.744,0.).a;
  let obstruction=max(b,max(c,e));
  gain*=1.-.936*smoothstep(.58,4.33,r2)*smoothstep(.173,.912,obstruction);
 }
 // Each red channel is already indexed as its own current lamp.
 // A blown letter stops contributing to the backing and brass.
 if(cityFxPaint[196].x==102.&&lamp.w==.29&&abs(lamp.x-35.944)<.029&&abs(lamp.z+3.)<.36){
  let field=shell/(1.+r2*9.5);
  return vec3f(6.47,.305,.082)*(gain*field);
 }
 let hue=select(vec3f(1.42,.79,.34),vec3f(.78,1.06,1.28),blue);
 return gain*hue;
}
fn localLighting(p:vec3f,n:vec3f)->vec3f{
 let k=fixtureCell(p);
 if(any(k<vec3i(0))||any(k>=vec3i(48,16,48))){return vec3f(0.);}
 let base=u32(k.x+48*k.z+2304*k.y)*6u;
 var incoming=vec3f(0.);
 for(var j=0u;j<6u;j++){
  let lamp=cityLights[base+j];
  if(lamp.w==0.){break;}
  incoming+=fixtureLight(p,n,lamp);
 }
 return mix(.22,1.08,nightfall())*incoming;
}
`;
