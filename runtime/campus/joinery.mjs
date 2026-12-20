// Detail at typical shoulder/eye distance. Profile coordinates are metres
// for the slats and repetitions for a balustrade, lattice or fanlight.
export const joinery=/*wgsl*/`
 if(k==30u){
   let g=noise(masonryUV*vec2f(26.,.95));
   rgb*=.78+.30*g+.055*sin(masonryUV.x*86.+13.*g);
   spec=.061;
 }
 if(k==31u||k==33u){
   let pitch=select(10.,14.,k==33u);
   let corn=fract(uv.y*pitch);
   let f=smoothstep(.0,.21,corn)*(1.-smoothstep(.87,1.,corn));
   let slat=.41+.73*f+.22*smoothstep(.5,.85,corn);
   let edge=min(min(uv.x,abs(uv.x-v.prop)),uv.y);
   rgb*=mix(.86,slat,smoothstep(.029,.069,edge)*(1.-smoothstep(.033,.116,pix)));
 }
 if(k==32u||k==34u){
   let page=fract(uv);
   let q=abs(page-.5);
   let mask=select(min(abs(q.x+q.y-.287),min(abs(q.x-.34),abs(q.y-.345))),min(q.x*.42,q.y),k==34u);
   let metal=1.-smoothstep(.032,.062+.25*pix,mask);
   if(k==34u&&q.x<.34&&q.y<.442){discard;}
   rgb*=.35+.69*metal;
   if(k==32u){
     rgb=mix(rgb,vec3f(.027,.063,.073),.72*(1.-metal));
     rgb*=.77+.23*step(.035,q.y);
   }
 }
 if(k==35u){
   let d=masonryUV*vec2f(4.5,9.4);
   rgb*=1.+(.073*(h2(floor(d))-.5)-.16*min(1.,tileBorder(d,vec2f(.04))))*(1.-smoothstep(.023,.099,pix));
 }
 if(k==36u){
   let g=reflect(-V,n);
   let clouds=noise(g.xz*8.4+vec2f(3.,1.6)*g.y);
   let q=fract(uv);
   let edges=abs(q-.5);
   let rail=smoothstep(.471-.11*pix,.49+.17*pix,max(edges.x,edges.y));
   let blind=step(.69,h2(floor(uv)+v.prop))*step(.33,q.y);
   let gloss=pow(max(0.,dot(light.sun.xyz,g)),106.);
   rgb=rgb*(.65+.32*clouds+.33*angle)+vec3f(.073,.11,.15)*smoothstep(-.19,.38,g.y)*clouds;
   rgb=mix(rgb,vec3f(.24,.256,.221),blind*(.38+.04*sin(uv.y*96.)));
   rgb=mix(rgb+gloss*.51,vec3f(.042,.06,.065),rail);
   selfLit=night*(1.-rail)*vec3f(.82,.59,.33)*step(.72,h2(floor(uv)+v.prop+93.));
   spec=.33;
 }
 if(k==37u){
   let q=uv-.5;let r=length(q);
   let ring=smoothstep(.47,.49,r)+1.-smoothstep(.021,.034,abs(r-.419));
   let dark=mix(.48,.11,smoothstep(.20,.43,r))+.076*sin(115.*r);
   let ray=abs(fract((atan2(q.x,q.y+.00001)+r)*1.12)-.5);
   rgb*=mix(.96,dark+.17*step(.21,ray),1.-clamp(ring,0.,1.));
 }
 if(k==38u){
   let q=fract(uv);
   let r=h2(floor(uv)+14.13);
   let bars=smoothstep(.419,.487,max(abs(q.x-.5),abs(q.y-.5)));
   let glass=select(select(vec3f(.036,.209,.15),vec3f(.081,.245,.49),r>.25),select(vec3f(.67,.074,.031),vec3f(.84,.48,.06),r>.75),r>.5);
   let tint=mix(glass,vec3f(.048,.088,.079),.65);
   rgb=mix(tint,vec3f(.031,.024,.016),bars);
   selfLit=tint*(1.-bars)*(.066+night*.83);
   spec=.17;
 }
`;
