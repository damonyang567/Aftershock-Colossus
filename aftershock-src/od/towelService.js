// Pool-deck towel lockers against the outboard rail. Their open corner
// faces away from the arrival group, beyond the end of the sunbeds.
// Art and damageable volumes use the same metres and the same origins.
export function towelService(g,solid){
 for(const [origin,sign] of [[13.15,1],[-18.65,-1]]){
  // A continuous 1.2 m passage on the aft side serves the Rivet
  // case along the railing. Keep the pool-side face in its old place.
  const scale=sign>0?.605:1,X=x=>24.95+(x-24.95)*scale;
  const z=u=>origin+sign*u;
  const panel=(x,y,u,w,h,d,paint,m=9)=>{
   solid?.(X(x),44+y,z(u),w*scale,h,d,m);
   g?.box(X(x),44+y,z(u),w*scale,h,d,paint);
  };
  panel(26.025,1.24,0,2.275,2.48,.125,'walnut');
  panel(24.95,1.24,1.44,.125,2.48,2.755,'walnut');
  panel(27.1,1.24,2.025,.125,2.48,3.925,'teak');
  panel(26.025,2.55,1.98,2.475,.14,4.26,'navy');
  panel(26.925,1.125,3.375,.225,2.25,1.125,'navy');
  if(!g)continue;
  // Vertical staves with a light-catching return on the opening side.
  // The grooves are the underlying walnut, not overlapping coplanar faces.
  const post=(x,h,u,w,b,d,m)=>g.box(X(x),44+h,z(u),w*scale,b,d,m);
  const pt=(x,h,u)=>[X(x),44+h,z(u)];
  const timber=['#bc8050:4','#ca925e:4','#b67a47:4','#d39b6c:4','#c58a51:4'];
  for(let i=0;i<16;i++){
   const p=.08+i*.168,q=p+.153,t=timber[(7*i+2)%5];
   g.quad(pt(24.869,.16,p),pt(24.869,.16,q),pt(24.869,2.36,q),pt(24.869,2.36,p),t);
   g.quad(pt(24.869,.16,q),pt(24.888,.16,q+.014),pt(24.888,2.36,q+.014),pt(24.869,2.36,q),'#885231:4');
  }
  for(let i=0;i<12;i++){
   const x=24.99+i*.173,t=timber[(3*i+1)%5];
   g.quad(pt(x,.16,-.074),pt(x+.159,.16,-.074),pt(x+.159,2.36,-.074),pt(x,2.36,-.074),t);
  }
  for(const [y,b,paint] of [[.092,.184,'navy'],[.198,.027,'brass'],[2.356,.16,'navy'],[2.255,.03,'gold']]){
   post(24.87,y,1.38,.066,b,2.83,paint);
   post(26.025,y,-.08,2.285,b,.042,paint);
  }
  for(const [x,u] of [[24.94,0],[24.94,2.75],[27.1,.005],[27.1,3.94]]){
   post(x,1.235,u,.17,2.47,.17,'#805032:4');
   for(const h of [.1,2.35])post(x,h,u,.184,.14,.184,'brass');
  }
  // Double-slope striped marine canvas, a hemmed scallop along each eave.
  const fabric=sign===1?'#087b82:10':'#174c69:10';
  for(let i=0;i<14;i++){
   const a=-.15+i*4.26/14,b=a+4.26/14,t=i%2?'#fff0ce:10':fabric;
   for(const x of [24.762,27.288]){
    g.quad(pt(x,2.624,a),pt(x,2.624,b),pt(26.025,2.733,b),pt(26.025,2.733,a),t);
    const l=pt(x,2.428,a),r=pt(x,2.428,b);
    g.quad(pt(x,2.625,a),l,r,pt(x,2.625,b),t);
    g.quad(l,pt(x,2.372,a+.072),pt(x,2.372,b-.072),r,t);
   }
  }
  for(const u of [-.15,4.11]){
   g.tri(pt(24.762,2.623,u),pt(27.288,2.623,u),pt(26.025,2.733,u),'ivory');
   post(26.025,2.494,u,2.533,.042,.016,'brass');
  }
  // Raised enamel roundel on the inboard face. A folded bath sheet over
  // a rail reads as a towel, with no lettering or station-style prompts.
  const disc=(x,w,r,paint)=>g.tube(pt(x,1.32,1.38),pt(x-w,1.32,1.38),r,paint,16);
  disc(24.866,.026,.416,'brass');disc(24.84,.012,.374,'navy');
  post(24.814,1.458,1.38,.023,.034,.535,'brass');
  post(24.804,1.316,1.38,.032,.324,.307,'ivory');
  post(24.785,1.21,1.38,.009,.031,.31,'teal');
  post(24.785,1.256,1.38,.009,.012,.31,'teal');
  // Roll ends and return shelves recessed into the rear cabinet.
  // The solid backing continues into solid oak sides and the rail wall.
  for(const h of [.648,1.025,1.402]){
   post(26.77,h,3.375,.16,.042,1.11,'teak');
   for(let j=0;j<4;j++){
    const u=2.983+j*.26,c=(j+h>3.2)?'#48b5b0:10':'#fff2da:10';
    g.tube(pt(26.822,h+.139,u),pt(26.696,h+.139,u),.113,c,8);
    g.tube(pt(26.695,h+.139,u),pt(26.69,h+.139,u),.056,'#e2cda6:10',7);
   }
  }
  post(26.78,1.805,3.375,.105,.05,1.105,'brass');
  post(26.748,1.772,3.375,.032,.015,1.004,'light');
 }
}
