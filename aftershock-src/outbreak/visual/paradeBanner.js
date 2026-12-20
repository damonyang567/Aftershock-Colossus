// Original festival/ink.js banner. Reserve one pixel per face only if
// supported. Native text takes over when the drawing surface is unavailable.
export const schema='bool',local=true,pointerEvents='none';
export const vertexCount=6,instances=2,detailRange=[1,1];
export const pipeline={cullMode:'none',depthWriteEnabled:false,blend:{
 color:{srcFactor:'one',dstFactor:'one-minus-src-alpha'},alpha:{srcFactor:'one',dstFactor:'one-minus-src-alpha'}
}};
export const bands=new Float32Array(16);
export const buffers={obParadeBanner:bands};
const honey='#ffda39';
function reserve(){
 if(typeof OffscreenCanvas==='undefined')return null;
 try{return new OffscreenCanvas(1,1);}catch{return null;}
}
const a=reserve(),b=reserve(),surface=[a,b],drawn=[null,null],retry=[0,0],brush=[null,null];
export const textures=a&&b?{obParadeNorth:{source:a},obParadeSouth:{source:b}}:{};
function paint(pen,s){
 pen.fillStyle='#20172a';pen.fillRect(0,0,640,176);
 pen.fillStyle=s.next?honey:s.color;pen.fillRect(0,0,640,10);pen.fillRect(0,166,640,10);
 pen.textAlign='center';pen.font='900 70px Arial, sans-serif';
 pen.fillText(s.name.toUpperCase()+'   '+s.cost,320,81,600);
 pen.fillStyle='#fff6d4';pen.font='bold 39px Arial, sans-serif';
 pen.fillText(s.seconds+'s  ·  '+s.passes+'× LURE / WAVE'+(s.next?'  ·  STREAK '+s.next:''),320,140,608);
}
export function bannerPaint(i,s){
 if(!a||!b||retry[i]&&performance.now()<retry[i])return false;
 try{
  const c=surface[i];
  if(!brush[i]||brush[i].isContextLost?.()===true){
   brush[i]=c.getContext('2d');drawn[i]=null;
  }
  if(!brush[i]||brush[i].isContextLost?.()===true)throw Error('ink');
  if(s===drawn[i])return true;
  if(c.width!==640)c.width=640;if(c.height!==176)c.height=176;
  if(c.width!==640||c.height!==176)throw Error('banner');
  paint(brush[i],s);
  if(brush[i].isContextLost?.()===true)throw Error('ink');
  drawn[i]=s;retry[i]=0;return true;
 }catch{brush[i]=drawn[i]=null;retry[i]=performance.now()+500;return false;}
}
const swatch=a&&b?'select(textureSample(obParadeNorth,linearSampler,c.uv),textureSample(obParadeSouth,linearSampler,c.uv),c.face>1.5)':'vec4f(0.)';
export const shader=`
var<storage,read> obParadeBanner:array<vec4f>;
struct VertexOutput {at:vec3f,uv:vec2f,face:f32}
fn vertex(v:VertexInput,k:Thing,id:u32)->VertexOutput{
 var c:VertexOutput;let i=v.vertexIndex;
 let loc=obParadeBanner[2u*id];let side=obParadeBanner[2u*id+1u];
 if(loc.w<=0.){c.at=camera.at-camera.forward;return c;}
 let f=vec2f(select(-.5,.5,i==1u||i==3u||i==4u),select(-.5,.5,i==2u||i>=4u));
 c.at=loc.xyz+camera.right*f.x*loc.w+camera.up*f.y*side.x;
 c.uv=vec2f(f.x+.5,.5-f.y);c.face=side.y;return c;
}
fn castShadow(c:VertexOutput)->bool{return false;}
fn fragment(c:VertexOutput)->vec4f{
 let ink=${swatch};return vec4f(ink.rgb*ink.a,ink.a);
}
`;
