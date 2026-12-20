// Suspended blown glass catches three distinct sources, including the long
// warm gallery light. A silvered edge separates the glass from the blue sky.
export const atriumWGSL=`
fn odAtriumGlass(p:vec3f,n:vec3f,v:vec3f,base:vec3f,env:vec3f,m:u32,shade:f32,t:f32)->vec3f{
 if(m==0u){return select(vec3f(.25,.28,.31),vec3f(.011,.027,.041),base.r<.055);}
 let face=clamp(dot(n,v),0.,1.);
 let edge=1.-face;
 let rim=edge*edge*(.16+.84*edge);
 let r=reflect(-v,n);
 let cyan=smoothstep(.085,.31,base.b-base.r);
 let gold=smoothstep(.1,.35,base.r-base.b);
 let core=mix(vec3f(.55,.72,.82),vec3f(.001,.145,.273),cyan);
 let dye=mix(core,vec3f(.84,.395,.094),gold);
 let body=select(.92,1.23,m==5u);
 let bend=.47+.53*smoothstep(-.58,.7,n.y-.36*n.x+.18*n.z);
 let transmission=(dye*(.43+.82*bend)+.54*base)*body;
 let horizon=smoothstep(-.21,.18,r.y);
 let reflected=mix(vec3f(.024,.162,.215),vec3f(.51,.81,1.24),horizon)+.32*env;
 let silver=mix(vec3f(.89,.95,1.),vec3f(1.,.67,.235),gold);
 let reflectedEdge=select(.136,.77,m==2u);
 let opacity=reflectedEdge+(.82-reflectedEdge)*rim;
 let axis=dot(r,vec3f(.572,.761,-.308));
 let spot=exp2((min(axis,1.)-1.)*191.);
 let sunfleck=spot*(1.-.75*shade);
 let heat=sin(.76*p.x+.93*p.y+.13*t);
 let gallery=abs(r.y+.23*r.x-.168*r.z+.16*heat);
 let cove=1.-smoothstep(.013,.049,gallery);
 let roof=1.-smoothstep(.014,.079,abs(r.y+.74*r.z-.63));
 let white=vec3f(1.,.943,.836);
 return mix(transmission,silver*reflected,opacity)+white*(.34*rim+5.3*sunfleck+.96*roof)
  +vec3f(1.,.69,.31)*cove*(1.+.8*rim);
}
`;
