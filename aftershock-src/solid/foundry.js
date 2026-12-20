// The collision stock and casting share these original valve centres.
// This is the coordinate frame a cap keeps when it breaks free.
export const hydrants=[[5.41,-5.929],[-14,-5.875],[29.296,-5.772],[19.576,8.62],[7.79,9.62]];
export const kingHydrant=[-38.075,-38.075];
const centres=[...hydrants,kingHydrant].map(([x,z])=>{
 const a=(Math.round(x*80)/80).toFixed(4),b=(Math.round(z*80)/80).toFixed(4);
 return ` if(all(abs(p.xz-vec2f(${a},${b}))<vec2f(.36))){return vec3f(${a},.5625,${b});}`;
}).join('\n');

// A radial fit on the original chord ends only. Interior edges, dents
// and saw cuts retain their exact width. A sheet zero on the patrol
// car is a lens instead and has no cast iron or red enamel.
export const castings=`
fn valveDatum(p:vec3f)->vec3f{
${centres}
 return p;
}
fn fitValve(p:vec3f,lo:vec3f,hi:vec3f,key:u32)->vec3f{
 let c=valveDatum(p);
 let d=(p-c)*80.;
 let r=f32((key>>5u)&15u);
 let cap=(key&512u)!=0u;
 let u=select(0u,2u,select(c.z>0.,abs(d.x)>abs(d.z),cap));
 let v=select(2u-u,1u,cap);
 // The five bonnet rings all sample the same ten meridians.
 if(!cap&&lo.y>.78749&&hi.y<.91251){
  let row=round(5.*d[v]/r);
  let m=row+select(.5,-.5,p[v]==hi[v]);
  let edge=round(r*sqrt(max(0.,1.-m*m*.04)));
  if(abs(round(r*row*.2)-d[v])>.002||abs(edge-abs(d[u]))>.002){return p;}
  let h=d.y-18.;
  let reach=.0125*sqrt(max(0.,121.-h*h));
  var crown=p;
  crown[u]=c[u]+sign(d[u])*reach*cos(row*.314159265);
  crown[v]=c[v]+reach*sin(row*.314159265);
  return crown;
 }
 let z=round(d[v]);
 let mid=z+select(.5,-.5,p[v]==hi[v]);
 let extent=round(sqrt(max(0.,r*r-mid*mid)));
 if(abs(extent-abs(d[u]))>.002||abs(z-d[v])>.002){return p;}
 let lip=c[u]+sign(d[u])*.0125*sqrt(max(.0,r*r-z*z));
 var q=p;
 q[u]=select(min(lip,hi[u]),max(lip,lo[u]),p[u]==hi[u]);
 return q;
}
fn valvePaint(p:vec3f,n:vec3f,m:u32,key:u32,grit:f32,g:f32)->Finish{
 let d=p-valveDatum(p);
 if(m==55u){
  // Bronze darkens in the packing gland. Only the flats and shoulder
  // are regularly burnished by a wrench. Use the casting's rest frame.
  let high=p.y>.91;
  let shoulder=select(.37,smoothstep(.944,.969,p.y),high);
  let seat=select(.0,1.-smoothstep(.921,.938,p.y),high);
  let punch=(1.-smoothstep(.0055,.0091,length(d.xz)))*smoothstep(.967,.971,p.y);
  let fresh=clamp(.26+shoulder*.61+.24*grit-.45*seat-.92*punch,0.,1.);
  let alloy=mix(vec3f(.127,.059,.019),vec3f(.468,.245,.068),fresh);
  let metal=alloy*(1.+.24*g+.12*grit)*(1.-.71*punch);
  let shine=mix(vec3f(.19,.111,.047),vec3f(.586,.339,.134),fresh);
  return Finish(n,metal,vec3f(0.),shine,.437-.175*fresh+.137*punch);
 }
 var r=f32((key>>5u)&15u)*.0125;
 let cap=(key&512u)!=0u;
 let axle=select(1u,select(2u,0u,abs(d.x)>abs(d.z)),cap);
 var rad=d;rad[axle]=0.;
 let dome=!cap&&p.y>.78749&&p.y<.91251&&r>.061&&r<.139;
 if(dome){
  rad.y=p.y-.7875;r=.1375;
 }
 let dist=length(rad);
 let out=flightNormal(rad/max(.001,dist),(key>>13u)&8191u);
 var axis=vec3f(0.);axis[axle]=1.;
 let side=1.-smoothstep(.42,.83,abs(dot(n,flightNormal(axis,(key>>13u)&8191u))));
 let outer=select(side*step(-.02,dot(n,out)),1.,dome)*(1.-smoothstep(.008,.017,abs(r-dist)));
 // Precision profiles already carry the normals of the radiused
 // lip, shoulder and gasket. Preserve them on loose castings too.
 let fitted=(key&134217728u)!=0u;
 // A sphere has an analytic normal between the packed vertices too.
 // In particular the sun reflection must not trace the ring boundaries.
 let profile=select(n,out,fitted&&dome);
 let normal=select(normalize(mix(n,out,outer)),profile,fitted);
 let exposed=select(1.,.25,m==29u);
 let floorStain=1.-smoothstep(.15,.43,p.y);
 // A worn brass bonnet on the black iron standpipe. The gasket
 // and cap beneath its wrench boss retain their dark foundry finish.
 let brass=dome&&m==29u;
 let base=select(cityFxPaint[m].rgb,vec3f(.394,.204,.064),brass);
 let enamel=base*(.87+.20*grit+.14*g-.25*floorStain);
 // Paint rubs off at the outer edge of a flange or hose coupling.
 // The two ledges under the crown collect dark mineral streaks.
 let lip=min(abs(p.y-.7875),abs(p.y-.2375));
 let scuff=select(1.-smoothstep(.002,.019,lip),smoothstep(.069,.083,dist),cap);
 let chip=smoothstep(.61,.795,grit+.28*g+.19*scuff+.092*floorStain);
 let drip=1.-smoothstep(.005,.041,abs(p.y-.742));
 let paint=mix(enamel*(1.-drip*(.138+.17*grit)),vec3f(.089,.044,.025),chip*exposed);
 let rough=.28+.28*chip+.15*floorStain+select(.21,.0,m==32u||brass);
 return Finish(normal,paint,vec3f(0.),select(vec3f(.055),vec3f(.347,.226,.091),brass),rough);
}
`;
