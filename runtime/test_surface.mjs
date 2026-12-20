// node runtime/test_surface.mjs. Reference math for the visibility pass.
import assert from 'node:assert/strict';
import {computeViewProjection} from './draw.mjs';
import {compose} from './render.mjs';
import {lightingSource} from './colossus/surface.mjs';
import {readFileSync} from 'node:fs';
const add=(a,b)=>a.map((n,i)=>n+b[i]);
const scale=(a,b)=>a.map(n=>n*b);
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
const near=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let seed=137095;
const r=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
let checks=0;
const verify=(label,yes,detail='')=>{
  assert.ok(yes,label+' '+detail);console.log('[PASS]',label,detail);checks++;
};
let error=0,rayError=0,subpixel=0,visible=0;
function project(cam,p){
 const m=new Float32Array(computeViewProjection(cam));
 const w=(i)=>m[i]*p[0]+m[i+4]*p[1]+m[i+8]*p[2]+m[i+12];
 return [w(0)/w(3),w(1)/w(3),w(3)];
}
// Check both coordinates of the full-screen ray and the linear range
// against the actual WebGPU view projection for arbitrary roll-free views.
for(let k=0;k<3000;k++){
 const yaw=r()*Math.PI*2,pitch=(2*r()-1)*1.46;
 const cp=Math.cos(pitch),sp=Math.sin(pitch),cy=Math.cos(yaw),sy=Math.sin(yaw);
 const at=[r()*490-245,r()*120-16,r()*790-395];
 const forward=[sy*cp,sp,cy*cp],right=[-cy,0,sy],up=[-sy*sp,cp,-cy*sp];
 const fov=.78+r()*.9,aspect=.54+r()*2.1;
 const cam={at,forward,up,right,fov,aspect,near:.02,far:2500};
 const angle=Math.tan(fov*.5);
 const ray=(u,v)=>add(forward,add(scale(right,u*angle*aspect),scale(up,v*angle)));
 const depth=.17+710*r(),p=add(at,scale(ray(2*r()-1,2*r()-1),depth));
 const [u,v,d]=project(cam,p);
 rayError=Math.max(rayError,near(add(at,scale(ray(u,v),d)),p));
 // Compare the area bound of each pair of opposing rectangular faces to
 // the projected quad area. The values in the decision are squared pixels.
 const half=[.00625+12*r(),.00625+r()*6,.00625+10*r()];
 const radius=Math.hypot(...half)+.015;
 if(depth<radius+.1)continue;
 const focal=900/angle;
 for(let i=0;i<3;i++){
   const j=(i+1)%3,h=(i+2)%3;
   const bound=4*half[j]*half[h]*(Math.abs(p[i]-at[i])+half[i])*focal*focal/(depth-radius)**3;
   let sum=0;const pts=[];
   for(const [a,b] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
     const q=p.slice();q[i]+=(at[i]>p[i]?1:-1)*half[i];q[j]+=a*half[j];q[h]+=b*half[h];
     const [x,y]=project(cam,q);pts.push([900*aspect*x,900*y]);
   }
   for(let k=0;k<4;k++){
     const [x,y]=pts[k],[u,v]=pts[(k+1)%4];sum+=x*v-y*u;
   }
   const area=Math.abs(sum*.5);
   error=Math.max(error,(area-bound)/Math.max(1,area));
   if(bound<.196)subpixel++;
   if(area>=.196)visible++;
 }
}
verify('range and screen ray recover the same world point',rayError<.00025,rayError);
verify('projection estimate never drops a larger face',subpixel>0&&visible>8200&&error<1e-4,JSON.stringify({subpixel,visible,error}));
let packs=0;
for(let body=0;body<8192;body++)for(const mat of [1,7,41,50,76,127])for(let axis=0;axis<3;axis++)for(const high of [0,1]){
 const tag=axis|(mat<<2)|(high<<9)|(body<<10);
 assert.equal(tag&3,axis);assert.equal(tag>>2&127,mat);
 assert.equal(tag>>9&1,high);assert.equal(tag>>>10,body);packs++;
}
verify('body, face, sign and materials fit an unsigned word',packs===294912,packs);
let peak=0;
for(let t=0;t<4000;t++){
 const tex=Array.from({length:16},()=>r()>.5?1:0),x=r(),y=r();
 const sample=(x,y)=>{
   const i=clamp(Math.floor(x),0,2),j=clamp(Math.floor(y),0,2);
   const a=x-i,b=y-j,k=j*4+i;
   return ((1-a)*tex[k]+a*tex[k+1])*(1-b)+((1-a)*tex[k+4]+a*tex[k+5])*b;
 };
 let nine=0,four=0;
 for(const i of [0,1,2])for(const j of [0,1,2])nine+=sample(x+i,y+j);
 const rule=v=>[[1/(2-v),2-v],[2+v/(1+v),1+v]];
 for(const [a,w] of rule(x))for(const [b,z] of rule(y))four+=w*z*sample(a,b);
 peak=Math.max(peak,Math.abs(nine-four)/9);
}
verify('four bilinear comparisons reproduce the nine-tap sun filter',peak<1e-12,peak);
const prelude=readFileSync(new URL('./prelude.wgsl',import.meta.url),'utf8');
const resources=new Set([...prelude.matchAll(/var\s*<[^>]*>\s+([\w$]+)\s*:/g)].map(m=>m[1]));
const {masonry}=await import('../aftershock-src/stone.js');
const source=compose({name:'moving',shader:masonry('moving')},prelude,resources).source;
const lighting=lightingSource(source);
// A reversed pair of constant edges broke every submitted frame in Edge
// 131 while the HTML shell continued to update an apparently healthy FPS.
for(const file of ['draw.mjs','render.mjs']){
 const text=readFileSync(new URL('./'+file,import.meta.url),'utf8');
 const ramps=[...text.matchAll(/\bsmoothstep\s*\(\s*([-+.0-9]+)[fh]?\s*,\s*([-+.0-9]+)[fh]?\s*,/g)];
 verify(file+' contains only ascending literal smoothstep bounds',ramps.length>0&&ramps.every(v=>Number(v[1])<Number(v[2])),ramps.length);
}
const ramp=(low,high,value)=>{const t=clamp((value-low)/(high-low),0,1);return t*t*(3-2*t);};
let falloff=0;
for(const [lo,hi] of [[0,.18],[.05,.75]])for(let i=-1000;i<=1000;i++){
 const v=i/1000;
 falloff=Math.max(falloff,Math.abs(ramp(lo,hi,-v)-ramp(-lo,-hi,v)));
}
verify('Atmospheric fog and underside shadow keep their curves',falloff<1e-6&&lighting.includes('smoothstep(0.05, 0.75, -nGeo.y)'),falloff);
verify('material code and original phase marks reach the lighting pass',lighting.includes('let detail=log2')&&
 lighting.includes('fn lightVisibleFace')&&lighting.includes('frag_lighting')&&lighting.includes('dynLights.scars')&&lighting.includes('cityFxFrames[body]'));
verify('bad lighting entry points select the fallback',(()=>{try{lightingSource('invalid')}catch{return true}return false})());
console.log(checks+' projected surface checks passed.');
