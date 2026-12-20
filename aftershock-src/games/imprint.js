// A conservation game. Everything in the tray, including the buried
// shell, is solid material. No mesh, progress map or image of a fossil
// is sent to the renderer. This file uses only the public engine API.
import {model,precision} from '../solid/index.js';
const tau=Math.PI*2,step=precision*2;
const round=y=>Math.round(y/step)*step;
const clip=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const lo=[-.3875,-.303125],hi=[.3875,.303125];
const {sin,cos,sqrt,atan2}=Math;
function grain(x,z){
 return .354*sin(7.63*x+2.38*z+1.25*cos(z*4.12))+.314*sin(4.83*x-8.78*z)+
  .194*cos(12.84*z-1.87*x)+.138*sin(18.82*x+11.21*z+.53*sin(15*z));
}
// Logarithmic whorls, bifurcating ribs, a raised lip at the opening
// and an irregular mineralised core. The tiny whorls overlap slightly.
function whorl(x,z){
 const u=x+.037,v=(z+.006)*1.03,r=sqrt(u*u+v*v);
 let sweep=(.954-atan2(v,u)+tau)%tau;
 const fine=grain(12.8*u,12.8*v);
 const curl=.139;
 let R=.182* Math.exp(-curl*sweep);
 for(let turn=0;turn<5;turn++){
  const a=(r/R-1)/.429+.012*fine;
  if(a<1&&a> -1){
   const lip=clip(1-sweep/.108);
   const phase=38*sweep+1.18*a*a-.64*a+1.275*sin(4*sweep)+.43*sin(9*sweep);
   const rib=(1+cos(phase))*.5;
   const branch=(1+sin(phase*2+1.16*a+2.14))*.5;
   const hump=sqrt(1-a*a),sc=sqrt(R/.18);
   const fold=(rib*rib*.0106+branch*.0038*clip(.68+a))*(1-lip);
   const crown=(.0253+.0101*sc+fold+.0059*fine)*hump;
   const height=.0045+(.0028+crown+lip*(.0067-.017*hump))*sc;
   const m=a<-.87||a>.934?45:rib>.829&&a>-.63&&turn<2?21:20;
   return {height,m};
  }
  sweep+=tau;R*=.417542;
 }
 if(r<.007)return {height:.007,m:45};
}
function specimen(l){
 const base=model(),fossil=model(),cap=model();
 // Sample each position once, then cast three adjacent layers from
 // the same planes. The cover can be milled without recooking the bed.
 const floor=[],shell=[],crust=[];
 const N=Math.round((hi[0]-lo[0])/step),K=Math.round((hi[1]-lo[1])/step);
 for(let k=0;k<K;k++)for(let i=0;i<N;i++){
  const x=lo[0]+(i+.5)*step,z=lo[1]+(k+.5)*step;
  const a=x-.028*z,b=z+.151*x;
  const broad=grain(x*1.27,z*1.27),fine=grain(11.4*x,11.4*z);
  const grit=grain(x*32,z*32);
  const cut=Math.max(Math.abs(a*2.85+.72*b),Math.abs(b*3.93-.46*a),
   (a*2.16-b*3.04)*.901,(-a*2.11+b*3.15)*.894,
   -(a*1.93+b*3.37)*.903,(a*2.52+b*2.672)*.917);
  const edge=1-cut+.086*broad+.035*grain(x*3.75,z*3.75)+.016*fine;
  const j=k*N+i;if(edge<.006)continue;
  const flake=clip(1-edge*7.5);
  const bed=round(.814+.0067*broad+.0031*fine+.0015*grit-.024*flake-.014*x);
  const low=round(.764+clip(1-edge*13)*.015+.003*broad);
  floor[j]=[low,bed,51];
  const cast=whorl(x,z);
  const crown=cast?round(bed+cast.height):bed;
  if(cast&&crown>bed)shell[j]=[bed,crown,cast.m];
  // An oblique bedding plane is already open on the broken face.
  // Outcrops and seams follow the same field on both sides of a cut.
  const seam=(x+z*.361-.013)+.051*grain(x*2.98,z*2.98)+.012*fine;
  const height=round(.025+.009*broad+.006*grain(x*4.56,z*4.56)+.003*grit+.052*clip((seam+.102)*5.61)-.033*flake);
  const roof=round(bed+height);
  if(roof>crown)crust[j]=[crown,roof,28];
 }
 for(const [tag,cast,rows] of [['bed',base,floor],['shell',fossil,shell],['matrix',cap,crust]]){
  let i=0;cast.layers(lo,hi,step,()=>rows[i++]);
  l.add(tag,cast,{surface:step,blend:tag==='shell'});
 }
}
function bench(l){
 // Cabinetmaker's bench, felt-lined tray, scale and positioning stops.
 const wood=model(),tray=model(),rule=model(),clamps=model();
 for(let k=-19;k<19;k++){
  const z=k*.164;
  wood.box([-5.18,.621,z],[5.18,.731,z+.163],k%3?40:8);
 }
 l.add('bench',wood);
 tray.box([-.525,.731,-.3625],[.525,.748,.3625],29);
 tray.box([-.519,.748,-.357],[.519,.7625,.357],46);
 for(const s of [-1,1]){
  tray.box([s*.52-.005,.747,-.3625],[s*.52+.005,.786,.3625],55);
  tray.box([-.515,.747,s*.3575-.005],[.515,.786,s*.3575+.005],55);
  tray.box([s*.516-.005,.74,-.365],[s*.516+.005,.787,-.329],11);
  tray.box([s*.516-.005,.74,.329],[s*.516+.005,.787,.365],11);
 }
 l.add('tray',tray);
 rule.box([-.474,.763,-.211],[-.43,.768,.213],54);
 for(let j=0;j<=80;j++){
  const z=.2-.005*j;
  const w=j%10===0?.028:j%2===0?.014:.007;
  rule.box([-.43-w,.768,z],[-.43,.770,z+.0015625],j%20?56:32);
 }
 l.add('scale',rule);
 for(const s of [-1,1]){
  const x=s*.372,z=s*.139;
  clamps.box([x-.039,.764,z-.023],[x+.039,.791,z+.023],29);
  clamps.box([x-.025,.791,z-.013],[x+.025,.798,z+.013],54);
  clamps.box([x-.011,.798,z-.011],[x+.011,.802,z+.011],55);
  clamps.box([x-.002,.802,z-.01],[x+.002,.804,z+.01],56);
 }
 l.add('stops',clamps);
}
function stylus(l,x,z,n){
 const handle=model(),steel=model();
 const high=.776;
 // A turned wooden handle and a ground steel tip. The flats and the
 // ferrule are separate materials, and share the same contact shape.
 const start=z-.098;
 handle.layers([x-.021,start],[x+.021,z+.156],precision,(u,v)=>{
  const p=(v-start)/.254;
  const w=.008+.0078*sqrt(1-(2*p-1)**2)+.0015*cos(p*10);
  const a=w*w-(u-x)**2;if(a<=0)return;
  const b=sqrt(a);
  return [high-b,high+b,p<.067||p>.974?55:p<.101||p>.92&&p<.934?29:n===11?40:9];
 });
 l.add('handle'+n,handle,{surface:precision});
 steel.layers([x-.008,start-.090625],[x+.008,start],precision,(u,v)=>{
  const d=clip((v-start+.090625)/.071),w=.001+.004*d;
  if(Math.abs(u-x)>=w)return;
  const f=sqrt(w*w-(u-x)**2);
  return [high-f,high+f,54];
 });
 l.add('nib'+n,steel,{surface:precision});
}
function build(level){
 bench(level);stylus(level,.44,-.034,11);stylus(level,.478,.036,7);specimen(level);
}
function exposed(w){
 const a=w.state.cast,b=w.survey('matrix',step),shell=w.survey('shell',step);
 const x=Math.round((a.origin[0]-b.origin[0])/step);
 const z=Math.round((a.origin[1]-b.origin[1])/step);
 let all=0,open=0;
 for(let k=0;k<a.height;k++)for(let i=0;i<a.width;i++){
  const y=a.top[k*a.width+i];
  if(y===-Infinity)continue;
  all++;
  const surface=shell.top[k*a.width+i];
  if(surface!==-Infinity&&(i+x<0||i+x>=b.width||k+z<0||k+z>=b.height||b.top[(k+z)*b.width+i+x]<=surface))open++;
 }
 const q=w.state;
 q.clear=open/all;q.intact=(w.measure('shell')?.kg||0)/q.original;
 q.outcome=q.intact<.9?-1:q.clear>=.95?1:0;
}
function start(w){
 const s=w.state;
 s.original=w.measure('shell').kg;s.cast=w.survey('shell',step);s.count=0;exposed(w);
}
function action(w,e){
 if(w.state.outcome||e.tool<0||e.tool>2)return;
 if(!(Math.abs(e.x)<.43&&Math.abs(e.z)<.335&&e.y>=.735&&e.y<.958))return;
 const brush=e.tool===1,depth=brush?.019:0,radius=[.021,.044,.064][e.tool];
 const at=[e.x,e.y-depth,e.z];
 const opt={spacing:step,seed:e.seed,collect:true,object:brush?'matrix':['matrix','shell','bed']};
 const delta=[e.ox-e.x,e.oy-e.y,e.oz-e.z];
 if(brush&&e.alt&&Math.abs(e.ox)<.43&&Math.abs(e.oz)<.335&&e.oy>=.735&&e.oy<.958&&Math.hypot(...delta)<.24)
  opt.from=[e.ox,e.oy-depth,e.oz];
 const hit=w.sculpt(at,radius,opt);
 if(!hit.volume)return;
 w.effect(25,[e.x,e.y,e.z],radius,hit.changed.includes('shell')?24:28,opt.from?delta:[0,0,0]);
 w.state.count++;exposed(w);
}
export const imprint={id:3,build,start,action,lastAction:2,
 floor:0,
 materials:{
  28:{name:'Soft limestone',color:0xac9e85,density:2080,resistance:.51,dust:1.24,roughness:.86},
  51:{name:'Marl',color:0x746653,density:2290,resistance:1.09},
  20:{name:'Mineralised shell',color:0x87583c,density:2690,roughness:.59,failure:2.1},
  21:{name:'Calcite rib',color:0xa67a55,density:2710,roughness:.51,failure:1.9},
  45:{name:'Iron-rich seam',color:0x543623,density:3100,roughness:.71,failure:1.8}
 },
 palette:{55:0xb68346,46:0x213439,40:0x73482c,8:0x83583c,9:0xce9a58},
 status:w=>({clear:w.state.clear,intact:w.state.intact,result:w.state.outcome,strokes:w.state.count,grams:(w.inventory()[28]?.kg||0)*1000})};
