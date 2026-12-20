// The room pass reads the same mask, openings and body transforms as
// exterior masonry. A single mesh is instanced for all nearby fittings.
export const roomVertex=/*wgsl*/`
struct RoomVertex {
 @location(0) corner:vec3f,@location(1) st:vec2f,
 @location(2) centre:vec4f,@location(3) extent:vec4f,
 @location(4) tint:vec2u,@location(5) details:vec2f
}
fn roomVertex(i:RoomVertex)->In{
 var v=i.corner*i.extent.xyz;
 if(i.details.y!=0.){
   let c=cos(i.details.y);let s=sin(i.details.y);
   v=vec3f(c*v.x-s*v.y,s*v.x+c*v.y,v.z);
 }
 let u=vec2f(i.centre.w,i.extent.w);
 let xz=vec2f(v.x*u.x-v.z*u.y,v.z*u.x+v.x*u.y);
 let p=i.centre.xyz+vec3f(xz.x,v.y,xz.y);
 return In(vec4f(p,i.details.x),i.st,i.tint);
}
@vertex fn roomShape(i:RoomVertex)->Out{return facadeVertex(roomVertex(i));}
@vertex fn roomShade(i:RoomVertex)->Shade{
 var v=facadeShadow(roomVertex(i));
 let k=i.tint.x>>24u;
 if(k==56u||k==58u||k==63u||k==67u||k==69u){v.clip=vec4f(0.,0.,2.,1.);}
 return v;
}
`;
export const painted=/*wgsl*/`
 if(k>=41u){
   let cell=h2(floor(masonryUV*6.));
   let q=clamp(uv,vec2f(0.),vec2f(1.));
   let edge=min(min(q.x,1.-q.x),min(q.y,1.-q.y));
   let dim=1.-smoothstep(45.,106.,dist);
   if(k==41u){
      // Interior plaster with a pale wash and a scuff line above the floor.
      let sand=noise(masonryUV*17.);
      rgb*=.919+.075*sand+.08*noise(masonryUV*1.2);
      if(abs(n.y)<.43){rgb*=.792+.208*smoothstep(0.,.108,q.y);}
   }
   if(k==42u){
     let t=vec2f(masonryUV.x*1.31,masonryUV.y*15.5);
     let grain=noise(t+noise(t*.44)*.56);
     rgb*=1.+(grain-.5)*.46*dim;
     spec=.054;
   }
   if(k==43u||k==50u||k==58u||k==65u){
      let link=u32(round(v.prop));
      let p0=masonryUV*select(vec2f(1.665),vec2f(.94,6.91),k==50u||k==65u||(k==58u&&(link&1u)!=0u));
      let ink=tileBorder(p0,vec2f(.015,.012)+pix*.5);
      rgb*=1.-.11*dim*min(1.,ink);
      rgb*=.946+.089*h2(floor(p0));
      spec=.086;
      if(k==58u){
         // Soft contact occlusion under the furniture. Repeat exactly the
         // tile or strip flooring in world coordinates through the shadow.
         // A contact shadow also requires a supporting deck. Clip it
         // against the deck in addition to the furniture's own holes.
         let deck=intact[link>>1u];
         if((deck&16u)==0u||((deck|v.damage.x)&57344u)!=0u){discard;}
         if((deck&7936u)!=0u&&margin(v.rest,vec2u(deck,16u))<0.){discard;}
         let falloff=smoothstep(.0,.146,edge);
         rgb*=1.-.37*falloff;
         spec*=1.-.72*falloff;
      }
   }
   if(k==44u){spec=.207;rgb*=.89+.18*angle;}
   if(k==45u){
      rgb*=.937+.112*h2(floor(masonryUV*138.));
      rgb*=.845+.155*smoothstep(.0,.12,edge);
   }
   if(k==46u&&abs(n.y)<.55){
      let index=floor(q.x*v.prop);
      let part=fract(q.x*v.prop);
      let tint=h2(vec2f(index,p.y*.00001+v.prop));
      let book=select(select(vec3f(.065,.116,.12),vec3f(.31,.076,.031),tint<.37),vec3f(.26,.236,.13),tint>.79);
      rgb=select(book*(.45+.87*h2(vec2f(index,4.52))),vec3f(.026,.021,.019),q.y>.71+.28*tint);
      rgb*=.46+.54*smoothstep(.03,.15,min(part,1.-part));
      if(part>.13&&part<.87&&(abs(q.y-.146)<.061||abs(q.y-.643)<.014)){rgb=vec3f(.692,.618,.457);}
   }
   if(k==47u){selfLit=rgb*mix(.86,1.22,night);}
   if(k==48u){
      let grid=floor(q*vec2f(14.,10.));
      let line=step(.661,h2(grid));
      rgb*=.48+.51*line+.11*sin(q.y*93.);
      if(edge<.025){rgb*=.31;}
      selfLit=rgb*1.05;
   }
   if(k==49u){
      let chalk=1.-smoothstep(.003,.01+pix*.08,abs(q.y-.5-.188*sin(q.x*16.)));
      let line=step(.97,fract(q.y*7.))*step(.24,h2(floor(q*vec2f(56.,7.))));
      let notes=select(chalk,line,q.x>.5);
      rgb*=.83+.24*noise(q*14.);
      rgb=mix(rgb,vec3f(.47,.55,.493),notes*dim*.55);
   }
   if(k==51u){
      let a=q*2.-1.;
      let court=vec2f(a.x*1.88,a.y);
      let lane=abs(abs(court.x)-1.182);
      let arcs=min(abs(length(court)-.213),abs(length(vec2f(lane,court.y))-.223));
      let key=abs(abs(court.y)-.305);
      let white=min(abs(court.x),min(arcs,min(lane+max(0.,abs(a.y)-.305),key+max(0.,1.182-abs(court.x)))));
      rgb*=.87+.184*h2(floor(masonryUV*vec2f(4.32,.684)));
      rgb=mix(rgb,vec3f(.87,.836,.698),1.-smoothstep(.003,.012,min(edge,white)));
      spec=.147;
   }
   if(k==52u){
      let sheen=.76+.24*noise(masonryUV*2.3+cam.time*.21);
      rgb*=sheen;spec=.24;
   }
   if(k==53u){
      rgb*=.64+.36*smoothstep(-1.,.854,sin(q.x*v.prop));
   }
   if(k==54u||k==66u){
      let j=u32(round(v.prop));
      let uv0=vec2f(f32(j%8u)*.125,f32(j/8u)*.03125);
      let loc=uv0+vec2f(.0005,.00015)+vec2f(q.x,1.-q.y)*vec2f(.124,.0309);
      let s0=textureSampleLevel(boards,inkSampler,loc,clamp(log2(max(.91,pix*67.)),0.,4.)).rgb;
      rgb=s0*s0;
      if(k==66u){selfLit=rgb*.913;}
   }
   if(k==67u){
     let d=q-.5;
     let f=length(d);
     if(f>.49){discard;}
     let tick=fract(atan2(d.y,d.x)*1.9098593+.047)<.094;
     let hand=abs(d.x+.489*d.y)<.012&&d.y>=-.084&&d.y<.291;
     let minute=abs(d.y-d.x*.255)<.01&&d.x>=-.037&&d.x<.341;
     rgb=select(vec3f(.81,.71,.508),vec3f(.041,.031,.023),f>.428||f<.031||hand||minute||(tick&&f>.35));
   }
   if(k==68u){
      let grain=cos(q.y*181.)*cos(q.x*316.);
      rgb*=.931+.055*grain+.014*noise(masonryUV*.51);
      selfLit=rgb*.791;
   }
   if(k==69u){
      let d=q-.5;
      let r=length(d);
      if(r>.492||r<.291){discard;}
      let c=abs(d);
      if(min(c.x,c.y)<.086){rgb=vec3f(.831,.824,.723);}
      rgb*=.63+.39*sqrt(clamp(1.-pow(abs(r-.396)*10.,2.),0.,1.));
   }
   if(k==70u){
      let number=u32(round(v.prop));
      let digit=select(number/10u,number%10u,q.x>=.5);
      let segments=array<u32,10>(63u,6u,91u,79u,102u,109u,125u,7u,127u,111u);
      let xy=vec2f((fract(q.x*2.)-.5)*1.9,(q.y-.5)*2.);
      let p0=abs(xy);
      let row=select(6u,select(3u,0u,xy.y>=.0),p0.y>.321);
      let vertical=select(select(4u,2u,xy.x>=.0),select(5u,1u,xy.x>=.0),xy.y>.0);
      let code=segments[min(9u,digit)];
      let a=(code&(1u<<row))!=0u&&abs(p0.y-select(.0,.645,row!=6u))<.083&&p0.x<.405;
      let b0=(code&(1u<<vertical))!=0u&&abs(p0.x-.325)<.083&&p0.y<.662;
      if(a||b0){rgb=vec3f(.013,.059,.063);}
   }
   if(k==71u){
      // A landscape on the small living-room monitor. No external video.
      let t=q.y;
      let far=.36+.19*noise(vec2f(q.x*7.,.43))+.061*sin(16.*q.x);
      let near=.256+.307*noise(vec2f(q.x*3.63,2.31));
      rgb=mix(vec3f(.938,.573,.251),vec3f(.124,.354,.469),smoothstep(.37,1.,t));
      if(length((q-vec2f(.703,.64))*vec2f(1.82,1.))<.101){rgb=vec3f(1.,.864,.574);}
      if(t<far){rgb=vec3f(.114,.296,.324);}
      if(t<near){rgb=vec3f(.033,.114,.137);}
      if(t<.207){rgb=vec3f(.12,.293,.349)+.11*noise(q*vec2f(8.,88.));}
      selfLit=rgb*.59;
   }
   if(k==55u){
     let grate=step(.4,fract(q.y*21.))*.16;
     let blink=step(.857,h2(floor(q*vec2f(23.,21.))))*step(.45,fract(q.x*23.));
     rgb+=grate*.12;selfLit=vec3f(.051,.62,.323)*blink;
   }
   if(k==56u){
      let fibre=abs(fract(q*vec2f(87.,11.))-.5);
      if(max(fibre.x,fibre.y)<.435){discard;}
   }
   if(k==57u){
      // Fritted glass. Broad exterior foliage and sky scatter through a
      // translucent diffuser instead of a copy of the exterior camera.
      let a=vec2f(q.x+v.prop*.914,q.y+.224*fract(v.prop*.318));
      let streak=noise(a*vec2f(122.,4.));
      let leaves=noise(a*vec2f(7.2,5.3))+.38*noise(a*vec2f(24.,33.));
      let line=.4+.266*noise(a*vec2f(4.49,2.6));
      let open=smoothstep(line-.196,line+.196,a.y+.418*(leaves-.628));
      let base=mix(vec3f(.203,.356,.253),vec3f(.68,.833,.84),open);
      let daylight=base*(.894+.071*streak+.087*leaves);
      let moon=mix(vec3f(.016,.035,.048),vec3f(.056,.089,.108),q.y);
      rgb=mix(daylight,moon,night);
      rgb*=.726+.274*smoothstep(.008,.155,edge);
      selfLit=daylight*.511*(1.-night)+moon*.71*night;
      spec=.131;
   }
   if(k==59u){
      // Classroom display with two traces, a grid and small status lights.
      let line=abs(fract(q*vec2f(13.,8.))-.5);
      let paper=mix(vec3f(.008,.025,.039),vec3f(.026,.088,.115),q.y);
      let grid=mix(paper,vec3f(.076,.129,.153),step(.485,max(line.x,line.y)));
      let f=.5+.231*sin(q.x*16.)*.76+.084*cos(q.x*34.);
      let g=.5+.215*sin(q.x*13.+1.38);
      let graph=mix(mix(grid,vec3f(.14,.742,.66),1.-smoothstep(.004,.012,abs(q.y-f))),
         vec3f(.929,.517,.174),1.-smoothstep(.004,.011,abs(q.y-g)));
      rgb=select(graph,vec3f(.026,.156,.185),q.y>.937);
      if(q.y>.956&&q.x<.15&&fract(q.x*30.)>.451){rgb=vec3f(.76,.649,.351);}
      selfLit=rgb*.62;
   }
   if(k==61u){
     let streak=fract(masonryUV.x*18.);
     rgb*=.88+.11*noise(masonryUV*vec2f(23.,.734))+.089*step(.114,streak);
     rgb*=1.-.083*step(.986,fract(masonryUV.x*.91));
   }
   if(k==62u){
     let arch=vec2f((q.x-.5)*2.,max(0.,q.y-.715)*3.51);
     if(dot(arch,arch)>1.){discard;}
     let frame=step(.91,length(arch))+step(.967,fract(q.x*4.));
     let glass=vec3f(.39,.552,.644)*(.86+.22*noise(q*17.));
     rgb=select(glass,vec3f(.064,.062,.053),frame>.5);
     selfLit=rgb*.49*(1.-night);
   }
   if(k==63u){
      let j=u32(round(v.prop));
      let loc=vec2f(f32(j%8u)*.125+.0005,f32(j/8u)*.03125+.00015)+vec2f(q.x,1.-q.y)*vec2f(.124,.0309);
      let letter=textureSampleLevel(boards,inkSampler,loc,clamp(log2(max(.9,pix*40.)),0.,4.)).r;
      if(letter<.312){discard;}
      rgb=vec3f(.014,.023,.023);
   }
   if(k==65u&&abs(n.y)>.78){
      let l=abs((q-.5)*vec2f(14.16,6.89));
      let edgeLine=min(abs(l.x-6.70),min(abs(l.x-5.94),abs(l.x-1.98)));
      let alley=min(abs(l.y-3.05),abs(l.y-2.59));
      let paint=min(max(alley,l.x-6.732),min(max(edgeLine,l.y-3.082),max(l.y,max(1.98-l.x,l.x-6.7))));
      let blur=clamp(pix*.91,.004,.087);
      let coverage=(1.-smoothstep(.023-blur,.023+blur,paint))*min(1.,.068/blur);
      rgb=mix(rgb,vec3f(.006,.111,.051),coverage);
   }
   // Indirect light from windows and overhead lamps, warmer than the sky.
   // This is limited to the interior batch and follows the day/night cycle.
   let wallLight=.17+.17*max(0.,n.y)+.096*smoothstep(0.,.28,edge);
   let bounceLight=vec3f(1.,.891,.727)*(wallLight+night*.114);
   selfLit+=rgb*bounceLight;
 }
`;
