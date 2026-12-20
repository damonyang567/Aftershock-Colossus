export const cartOrigin=[-2.725,.15,-6.85];
// All contact wear and lacquer grain stay in the original case or tube
// coordinates. A moving fragment keeps the same highlights and trim.
export const porterFinish=`
fn porterCoat(local:vec3f,n:vec3f,m:u32,key:u32,px:f32)->Finish{
 let p=local-vec3f(${cartOrigin.join(',')});
 let part=key&15u;
 let uv=p.xy+p.z*vec2f(.318,.623);
 let grain=cloudN(uv*17.1)-.5;
 let a=max(.0005,px*.58);
 let right=p.x>0.;
 let x=abs(p.x)-.2125;
 let top=select(.925,1.0875,right);
 if(m==55u){
  // Sealed spun brass. Contact polishes the broad upright, while dark
  // residue survives at the two socket joints and inside the ferrules.
  let joint=pressLine(min(abs(p.y-.267),abs(p.y-.331)),.0038,a);
  let tarnish=clamp(.24+.53*grain+.28*(1.-smoothstep(.28,.49,p.y))+.37*joint,0.,.82);
  let gold=mix(vec3f(.427,.232,.066),vec3f(.153,.072,.021),tarnish);
  let shine=mix(vec3f(.554,.358,.137),vec3f(.271,.164,.064),tarnish);
  return Finish(n,gold*(1.-.52*joint),vec3f(0.),shine,.205+.223*tarnish);
 }
 if(part==3u){
  // Piping runs around the side return. The two front pieces have
  // turned corners and a fine line of saddle stitching inside the welt.
  let foot=p.y-.25;let end=min(foot,top-p.y);
  let lip=vec2f(.1875-abs(x),end);
  let corner=.04-length(max(vec2f(.04)-lip,vec2f(0.)));
  let front=smoothstep(.129,.149,abs(p.z));
  let welt=pressLine(corner-.017,.005,a)*front;
  let join=pressLine(abs(p.z)-.107,.005,a);
  let thread=pressLine(corner-.029,.0015,a)*front;
  let stitch=mix(.58,step(.42,fract((x+p.y)*68.)),1.-smoothstep(.002,.009,a));
  let guard=1.-smoothstep(.058,.071+a,length(vec2f(lip.x,1.23*lip.y)));
  let leather=select(vec3f(.021,.081,.126),vec3f(.339,.037,.021),right);
  var colour=leather*(1.+.217*grain)*(.51+.49*smoothstep(-.008,.071,foot));
  colour=mix(colour,vec3f(.032,.014,.009),max(.76*guard,max(.79*welt,.73*join)));
  colour=mix(colour,vec3f(.644,.453,.198),.78*thread*stitch);
  return Finish(n,colour,vec3f(0.),vec3f(.046+.035*guard),.509-.16*guard+.06*grain);
 }
 if(part==2u&&m==38u){
  let inset=min(.55-abs(p.x),.2875-abs(p.z));
  let border=pressLine(inset-.025,.004,a);
  let felt=vec3f(.234,.012,.017)*(.941+.27*grain-.57*border);
  return Finish(n,felt,vec3f(0.),vec3f(.023),.917);
 }
 if(m==40u){
  return Finish(n,vec3f(.062,.025,.012)*(1.+.21*grain),vec3f(0.),vec3f(.048),.463);
 }
 let hub=m==54u||m==11u;
 let paint=select(vec3f(.012,.014,.018),vec3f(.106,.115,.123),hub);
 return Finish(n,paint*(1.+.124*grain),vec3f(0.),select(vec3f(.033),vec3f(.29),hub),select(.82,.315,hub));
}
`;
