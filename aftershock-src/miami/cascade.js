// Display only. The local simulation supplies pressure and flight times.
export const cascadeShader=`
fn miamiHead(age:f32)->f32{
 let clock=miamiWaves[13];
 let q=clock.x+64.-20.*age;
 let i=u32(q)&63u;
 let l=miamiWaves[14u+(i>>2u)][i&3u];
 if(20.*age<=fract(clock.x)){
  return mix(clock.y,l,20.*age/max(.00001,fract(clock.x)));
 }
 let j=(i+1u)&63u;
 return mix(l,miamiWaves[14u+(j>>2u)][j&3u],fract(q));
}
// Six joined facets around a body of water, and two smaller ribbons
// that tear away from its shoulders. Each travels along the ballistic
// arc of its own emission time. No new texture, particles or draw.
fn miamiFall(id:u32,vtx:u32)->VertexOutput{
 let mouth=miamiWaves[30u+id*2u];
 let flow=miamiWaves[31u+id*2u];
 let lane=vtx/42u;
 let index=clamp(vtx%42u,1u,40u)-1u;
 let strip=f32(index>>1u)/19.;
 let k=(lane+(index&1u))%6u;
 let spray=lane>=6u;
 let front=f32(index&1u)*2.-1.;
 let signX=select(-1.,1.,lane==7u);
 let seed=mouth.x*4.431+flow.x*2.11+mouth.z*1.381;
 let base=select(0.,.087+.042*sin(seed+signX),spray);
 let oldest=max(flow.z,flow.y-base);
 let age=mix(flow.z,oldest,strip);
 let launch=miamiWaves[13].z-age;
 let level=miamiHead(age);
 let floorJet=flow.x==0.;
 let end=abs(flow.x)>1.5;
 let depth=select(min(mouth.w,max(0.,level-mouth.z)),mouth.w,floorJet);
 let head=max(.0,level-flow.w);
 let wet=smoothstep(0.,.12,head);
 let pulse=seed+launch*6.4;
 let lump=sin(pulse*.48+age*.62);
 let eddy=sin(pulse*1.71+age*.75);
 let crest=sin(pulse*.94+seed);
 // Split the leading edge into tongues. The body narrows as it
 // accelerates, while the two aerated edges are blown farther apart.
 let bulb=smoothstep(0.,.119,max(0.,flow.y-age-base));
 let tail=select(smoothstep(0.,.13,age-flow.z),1.,flow.z<=0.);
 let flare=smoothstep(.018,.38,age);
 let speed=sqrt(19.62*max(.0,head-select(.39*max(0.,depth-1.27/13.),0.,floorJet)));
 let v=speed*(.99+.041*lump+.043*eddy-select(0.,.2+.13*signX,spray));
 let down=9.81*age;
 let axis=select(length(vec2f(v,down)),v+down,floorJet);
 let shrink=sqrt((.1+v)/(.1+axis));
 let wetWidth=select(.22+.78*sqrt(clamp(depth/mouth.w,0.,1.)),sqrt(clamp(head*.84,0.,1.)),floorJet);
 let thickness=(.43+.57*shrink)*mix(1.,.65+.35*wetWidth,flare);
 // Necks form between faster and slower packets. The separated
 // streamers fragment first, leaving windows back through to the sky.
 let neck=smoothstep(.81,2.72,age)*smoothstep(.2,.94,.67*eddy-.67*crest);
 let gain=bulb*tail*wet*(1.-select(.76,1.,spray)*neck);
 let radius=mouth.y*gain*(mix(1.,thickness,flare)+flare*(.099*eddy+.141*crest));
 let depthRadius=.5*depth*gain*mix(1.,shrink*(.89+.19*lump+.18*eddy),flare);
 // The cross section is vertical at a side breach. Turn it through
 // the arc to face the street as its horizontal speed gives way to g.
 var uv=array<vec2f,6>(vec2f(-1.,.03),vec2f(-.43,-.92),vec2f(.51,-.85),
                      vec2f(1.,.08),vec2f(.42,.93),vec2f(-.5,.87))[k];
 if(spray){uv=vec2f(signX*(.84+.135*front),.38*front);}
 let ripple=sin(2.15*pulse+uv.x*3.87+uv.y*2.15);
 let peel=select(.0,signX*(.39+.28*crest+.4*age),spray);
 let u=mouth.x+uv.x*radius+flare*(peel+.157*crest+.073*eddy+.102*ripple)*min(1.,2.3*mouth.y)*gain
        +age*(.13*lump+.19*crest);
 let height=select(41.95+mouth.z+.5*depth,41.95,floorJet);
 let side=select(select(-65.8,44.,end)+sign(flow.x)*select(1.95,8.29,end),mouth.z+mouth.w*.5,floorJet);
 let normal=uv.y*depthRadius;
 let spread=flare*gain*(.12*eddy+.19*crest+.18*ripple)*min(1.,2.*mouth.y);
 let rotation=select(vec2f(v,sign(flow.x)*down)/max(.01,axis),vec2f(0.,1.),floorJet);
 let dy=select(normal*rotation.x,-v*age,floorJet);
 let axial=select(sign(flow.x)*age*v+normal*rotation.y,age*.28*crest,floorJet);
 let y=max(-.29,height+dy-4.905*age*age+flare*(.065*ripple+.12*eddy)*gain);
 let z=side+axial+spread;
 var o:VertexOutput;
 o.at=select(vec3f(u,y,z),vec3f(z,y,u),end);
 o.bank=age;
 // Put the vertical component of the transported normal in the
 // unused fraction of the material tag, without another varying.
 let n=vec3f(uv.x,uv.y*rotation);
 let world=select(n,n.zyx,end);
 o.shape=vec4f(world.x,launch,world.z,select(5.5,7.5,spray)+.45*world.y);
 return o;
}

// Fold fine streaks through the larger pressure fronts. Both coordinates
// travel with the emitted water, so the bubbles stretch as it accelerates.
// Reuse the two capillary samples. Thin films see sky, dense water absorbs
// red light and broken water scatters nearly white light in the sun.
fn miamiFallColour(c:VertexOutput,dusk:f32)->vec4f{
 let p=c.at;
 let age=c.bank;
 let spray=c.shape.w>6.5;
 let n=vec3f(c.shape.x,(c.shape.w-select(5.5,7.5,spray))/.45,c.shape.z);
 let across=c.shape.x+.314*c.shape.z;
 let uv=vec2f(.298*across+.087*p.x+.049*p.z,.373*c.shape.y+.071*c.shape.z);
 let a=miamiPatch(uv);
 let b=miamiPatch(uv*vec2f(5.17,2.367)+.183*(a.xy-.5));
 let churn=smoothstep(.015,1.465,age);
 let crest=1.-smoothstep(.021,.29,a.w+.104*b.y);
 let streak=1.-smoothstep(.017,.214,b.w);
 let eye=normalize(camera.at-p);
 let normal=normalize(n+vec3f(.87,.64,.78)*(a.xyz-.5)+.519*(b.yzx-.5));
 let edge=1.-abs(dot(eye,normal));
 let air=smoothstep(.304,1.116,.364*churn+.417*edge+.366*a.z+.312*b.x+.21*crest+.237*streak+select(0.,.317,spray));
 let beam=abs(dot(normal,cityFxSun.xyz));
 let glint=smoothstep(.918,.998,dot(reflect(-eye,normal),cityFxSun.xyz));
 let jade=vec3f(.018,.096,.131)+vec3f(.139,.389,.417)*(.682*a.x+.439*b.z);
 let milk=vec3f(1.11,1.16,1.224)*(.315+.723*b.z+.466*a.x+.24*streak);
 let light=mix(jade,milk,air)*(.692+.48*beam)+vec3f(.691,.895,1.)*(crest*streak*.594+.146*edge);
 let night=light*vec3f(.034,.131,.204)+vec3f(.004,.024,.035)*(1.-churn);
 return vec4f(mix(light+glint*glint*vec3f(2.29,1.98,1.59),night,dusk),1.);
}
`;
