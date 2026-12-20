// Port gallery, two decks high. A continuous brass inlay runs from the
// roulette salon to the gallery stair. The vault's moving leaf is tag 7.
export function draw(g){
 const pi=Math.PI, tau=2*pi, co=Math.cos, si=Math.sin;
 const cream='#ecd6b6', red='#99331a:11', port='#471518:11', ink='#0e1020:10', bronze='#985930:2';
 const box=(...p)=>g.box(...p), q=(...p)=>g.quad(...p);
 function wall(x,y,z,w,h,d,m){
  box(x,y,z,w,h,d,m);
  g.solid(x,y,z,w,h,d);
 }
 // A swept moulding, with a different finish on each step of its profile.
 function sweep(x,y,z,profile,n,start=0,end=tau,axisX=false){
  function point(p,a,dr,dh){
   const u=p[0]*co(a),v=p[0]*si(a);
   return axisX?[x+p[1],y+u,z+v,-dr,dh*co(a),dh*si(a)]:[x+u,y+p[1],z+v,dh*co(a),-dr,dh*si(a)];
  }
  for(let k=1;k<profile.length;k++){
   const a=profile[k-1],b=profile[k],dr=b[0]-a[0],dh=b[1]-a[1];
   for(let i=0;i<n;i++){
    const u=start+(end-start)*i/n,v=start+(end-start)*(i+1)/n;
    if(!a[0])g.tri(point(a,u,dr,dh),point(b,u,dr,dh),point(b,v,dr,dh),b[2]);
    else if(!b[0])g.tri(point(a,u,dr,dh),point(a,v,dr,dh),point(b,v,dr,dh),b[2]);
    else if(a[3]||b[3]){
     // Carry a continuous highlight around the rolled edge of the armrest.
     const prev=profile[k-2],next=profile[k+1];
     const ar=a[3]&&prev?b[0]-prev[0]:dr,ah=a[3]&&prev?b[1]-prev[1]:dh;
     const br=b[3]&&next?next[0]-a[0]:dr,bh=b[3]&&next?next[1]-a[1]:dh;
     q(point(a,u,ar,ah),point(a,v,ar,ah),point(b,v,br,bh),point(b,u,br,bh),b[2]);
    }else q(point(a,u,dr,dh),point(a,v,dr,dh),point(b,v,dr,dh),point(b,u,dr,dh),b[2]);
   }
  }
 }
 function floor(x,y,z,w,d,m){
  q([x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2],m);
 }
 function panel(x,y,z,h,d,m){
  q([x,y-h/2,z-d/2],[x,y+h/2,z-d/2],[x,y+h/2,z+d/2],[x,y-h/2,z+d/2],m);
 }
 // The port openings are left glazed with thin mullions, without an opaque pane.
 wall(-11.5,15.84,0,29,.32,48,'#714d36:4');
 wall(-17,28.65,0,18,.30,48,'#a58a70');
 g.solid(-25.94,22.25,0,.12,12.5,48);
 for(let z=-24;z<=24;z+=4)box(-25.90,22.25,z,.16,12.48,.13,'black');
 for(const y of [16.11,17,20,23.98,27.95])box(-25.89,y,0,.15,.115,48,'steel');
 for(const s of [-1,1]){
  const z=s*23.89;
  wall(-20.5,19.88,z,11,7.76,.22,'#ae8b6a');
  wall(-4,19.88,z,14,7.76,.22,'#ae8b6a');
  wall(-13,19.88,z,4,7.76,.22,'walnut');
  for(const dir of [-1,1]){
   box(-13+dir*.955,17.96,z-s*.132,1.865,3.91,.037,'darkglass');
   box(-13+dir*1.63,17.96,z-s*.157,.036,3.91,.018,'brass');
   box(-13+dir*2.45,17.78,z-s*.18,.16,1.32,.2,'light');
  }
  const button=(dx,dy)=>[-13+dx,20.32+dy,z-s*.285];
  g.tri(button(-.15,-.095),button(0,.102),button(.15,-.095),'light');
  box(-17,23.33,z-s*.19,17.8,.09,.13,'#ffb465:5');
  box(-17,23.54,z-s*.16,17.8,.3,.18,'brass');
  wall(-17,26.12,z,18,4.76,.22,cream);
  for(const x of [-15,-11])box(x,18.06,z-s*.14,.21,4.12,.25,'brass');
  box(-13,20,z-s*.16,4,.10,.26,'light');
  box(-13,20.32,z-s*.15,4.5,.35,.24,'walnut');
  for(const x of [-24,-21,-18,-9]){const pin=(a,b)=>[x+a,19.96+b,z-s*.24];q(pin(-.045,-3.9),pin(.045,-3.9),pin(.045,3.9),pin(-.045,3.9),'brass');}
 }
 // Close the difference in height between the gallery arch and casino soffit.
 box(-8.04,29.21,0,.12,1.48,48,'walnut');
 box(-8.14,28.55,0,.12,.11,47.95,'light');
 for(const x of [-18.7,-8])floor(x,16.012,0,.078,47,'brass');
 // The chevron floorboards and millimetre joints are resolved in the finish.
 // Shallow curved brass ribbons frame the carpeted seating bays.
 for(const base of [-17.3,-10.6]){
  const p=(i,w)=>[base+w+.66*co(i*.55),16.01,i*1.5-23.25];
  for(let i=0;i<31;i++)q(p(i,0),p(i+1,0),p(i+1,.12),p(i,.12),'gold');
 }
 // Wave-fronted mezzanine, satin brass cap, warm cove and a contiguous landing.
 const edge=z=>z<=-17?-9:-10.20+1.2*co((z+17)*.30);
 for(let i=0;i<24;i++){
  const a=-24+i*2,b=a+2,x0=edge(a),x1=edge(b);
  const v=(x,y,z)=>[x,y,z];
  q(v(x0,24,a),v(x1,24,b),v(-8,24,b),v(-8,24,a),'oak');
  q(v(x0,23.36,a),v(x1,23.36,b),v(-8,23.36,b),v(-8,23.36,a),'walnut');
  // Warm lower lip and recessed lamps washed across the curved soffit.
  q(v(x0+.08,23.34,a),v(x1+.08,23.34,b),v(x1+.14,23.34,b),v(x0+.14,23.34,a),'light');
  const down=(x0+x1)/2+.58;
  sweep(down,23.35,a+1,[[0,-.018],[.089,-.018,'light'],[.12,-.015,'brass']],5);
  for(const [l,h,m] of [[23.36,23.43,'brass'],[23.43,23.51,'light'],[23.51,23.56,'#512714:2'],[23.56,23.94,'stone'],[23.94,24,'gold']]){
   q(v(x0,l,a),v(x1,l,b),v(x1,h,b),v(x0,h,a),m);
  }
  const dz=x1-x0,len=Math.hypot(dz,2),cx=(x0+x1)/2;
  g.solid((cx-8)/2,23.68,a+1,-8-cx,.64,2);
  if(a!==-22&&a!==-20){
   box(cx,25.08,a+1,.105,.105,len+.025,'brass',Math.atan2(dz,2));
   q(v(x0,24.13,a),v(x1,24.13,b),v(x1,24.18,b),v(x0,24.18,a),'brass');
   box(x0,24.52,a,.065,1.065,.065,bronze);
   g.solid(cx,24.55,a+1,.10,1.1,2);
  }
 }
 box(-9,24.53,-22,.07,1.045,.07,bronze);
 for(let i=0;i<32;i++){
  const x=-24+(i+.5)*15/32,y=16+(i+1)/4;
  // Only the riser, tread and outside cheeks are exposed. The continuous
  // lining under the flight replaces one underside per step.
  g.solid(x,y-.13,-20,15/32,.26,3.85);
  const a=x-15/64,b=x+15/64;
  floor(x,y,-20,15/32,3.85,cream);
  panel(a,y-.125,-20,.25,3.85,'#896850:4');
  for(const s of [-1,1]){
   const z=-20+1.925*s;
   q([a,y,z],[b,y,z],[b,y-.26,z],[a,y-.26,z],'#ae8854:2');
  }
  floor(x-.18,y+.008,-20,.065,3.84,'brass');
  if(i%4===0)for(const s of [-1,1])box(x,y+.5,-20+s*1.91,.065,1,.065,'brass');
 }
 q([-24,15.992,-21.925],[-9,23.74,-21.925],[-9,23.74,-18.075],[-24,15.992,-18.075],'walnut');
 for(const s of [-1,1]){
  box(-16.5,20.99,-20+s*1.91,17,.095,.10,'brass',0,0,Math.atan2(8,15));
  box(-16.5,19.75,-20+s*1.90,17,.23,.14,'walnut',0,0,Math.atan2(8,15));
 }
 // A real walk-in strongroom with a machined, round opening.
 for(const s of [-1,1]){
  wall(-5.84,19.86,s*13.35,.32,7.72,21.30,'walnut');
  wall(-1.5,19.78,s*2.91,8.4,7.56,.3,'steel');
  for(let j=0;j<12;j++){const v=s*(4.05+1.67*j);panel(-6.035,19.65,v,7.3,.13,'#2e1711:4');panel(-6.04,19.65,v,7.3,.047,'brass');}
  // Channel-set opal sconces and fluted wall panels continue past the vault.
  for(const z of [7.35,12.36,17.37,22.38]){
   if(s===1&&z<13) continue;
   for(let k=-3;k<=3;k++)panel(-6.044,19.60,s*z+k*.125,6.48,.077,k===0?'brass':'#331b16:4');
   panel(-6.06,18.68,s*z,1.93,.33,'brass');
   panel(-6.08,18.68,s*z,1.7,.19,'#ffb465:5');
  }
  panel(-6.055,22.81,s*13.35,.064,21.2,'#ffb465:5');
  box(-6.095,16.20,s*13.35,.19,.38,21.29,'brass');
  box(-6.115,19.15,s*3.55,.20,6.3,.73,'stone');
  box(-6.255,18.48,s*3.55,.15,1.42,.28,'brass');
  panel(-6.34,18.48,s*3.55,1.21,.22,'light');
 }
 wall(-5.84,22.66,0,.32,2.12,5.4,'walnut');
 wall(2.80,19.76,0,.4,7.52,5.6,'steel');
 box(-1.50,21.67,0,8.36,.16,5.53,'steel');
 for(const z of [-1.6,1.6])box(-1.5,21.54,z,7.7,.10,.23,'light');
 function lock(profile,n=32){sweep(0,18.8,0,profile,n,0,tau,true)}
 // Close the square corners around the circular passage.
 for(let i=0;i<32;i++){
  const a=i*tau/32,b=(i+1)*tau/32;
  const corner=(t,r)=>[-6.01,18.8+r*co(t),r*si(t)];
  const limit=t=>2.8/Math.max(Math.abs(co(t)),Math.abs(si(t)));
  q(corner(a,2.65),corner(b,2.65),corner(b,limit(b)),corner(a,limit(a)),bronze);
 }
 const iron='#314152:2',blued='#152333:2';
 // A deep lined barrel, with an illuminated throat and a stepped strike plate.
 lock([[2.78,-5.72],[2.78,-4.91,iron],[2.65,-4.91,'steel'],[2.65,-5.08,iron],[2.65,-5.15,'#ffcc84:5'],[2.65,-5.82,iron],[2.65,-5.94,'brass'],[2.65,-6.46,blued],[2.72,-6.58,'brass'],[3.01,-6.58,'chrome'],[3.08,-6.44,'brass'],[3.08,-6.03,iron]]);
 // The roller track reaches the full travel of the sliding door.
 box(-6.29,22.035,-2.865,.56,.34,10.63,iron);
 box(-6.58,22.105,-2.865,.055,.121,10.66,'chrome');
 box(-6.59,21.905,-2.865,.06,.067,10.66,'brass');
 for(let i=0;i<20;i++){
  const a=i*tau/20,y=18.8+2.865*co(a),z=2.865*si(a);
  sweep(0,y,z,[[.092,-6.58],[.11,-6.632,'steel'],[.087,-6.69,'brass'],[0,-6.69,'gold']],5,0,tau,true);
 }
 // Bullion shelves and staggered ingots remain when the door is torn away.
 function ingot(x,y,s,w,h){
  const base=(a,b)=>[x+w*a,y,s*(2.22+b*.409)];
  const cap=(a,b)=>[x+w*a*.84,y+h,s*(2.22+b*.338)];
  q(cap(-1,-1),cap(1,-1),cap(1,1),cap(-1,1),'gold');
  q(base(-1,-1),base(1,-1),cap(1,-1),cap(-1,-1),'gold');
  for(const a of [-1,1])q(base(a,-1),base(a,1),cap(a,1),cap(a,-1),'gold');
 }
 for(const s of [-1,1]){
  for(const y of [17.385,18.295,19.558]){
   box(-1.15,y,s*2.715,6.88,.055,.11,'#ffc360:5');
  }
  for(const y of [16.55,17.46,18.37]){
   box(-1.15,y,s*2.22,6.9,.10,1,'brass');
   for(let i=0;i<8;i++){
    const x=-4.16+i*.86;
    ingot(x,y+.05,s,.39,.29);
    if((i+y*9)%3>1)ingot(x,y+.34,s,.32,.22);
   }
  }
  for(const x of [-4.5,2.15])box(x,17.53,s*2.53,.14,3.06,.14,'steel');
  g.solid(-1.15,17.5,s*2.22,6.9,3,1);
 }
 for(let i=-2;i<=2;i++)for(let j=0;j<4;j++){
  panel(2.58,16.65+j*1.13,i*1.05,1.05,1.0,iron);
  panel(2.56,16.68+j*1.13,i*1.05,.09,.33,'brass');
  panel(2.55,16.52+j*1.13,i*1.05,.054,.47,'chrome');
  panel(2.55,16.78+j*1.13,i*1.05+.36,.11,.1,blued);
 }
 g.tag(7);
 // Rollers, suspension arms and locking mechanism all travel with the leaf.
 for(const s of [-1,1]){
  const z=s*1.1;
  box(-6.805,21.595,z,.435,1.27,.43,iron);
  box(-7.038,21.61,z,.054,1.065,.185,'brass');
  sweep(0,22.055,z,[[.26,-6.607],[.26,-7.08,blued],[.2,-7.14,'chrome'],[.102,-7.14,iron],[0,-7.165,'gold']],8,0,tau,true);
 }
 lock([[0,-6.0525],[2.50,-6.0525,'steel'],[2.63,-6.153,'brass'],[2.63,-6.5416,iron],[2.63,-6.6086,'gold'],[2.63,-6.7895,iron],[2.49,-6.89,'chrome'],[2.38,-6.89,'steel'],[2.30,-6.8967,'gold'],[2.21,-6.7694,blued],[0,-6.7694,iron]]);
 lock([[0,-6.7694],[.8,-6.7694,'steel'],[.80,-6.9838,'brass'],[.66,-7.0508,'chrome'],[.53,-7.0508,iron],[.53,-7.1245,'steel'],[0,-7.1245,'gold']],20);
 for(let i=0;i<10;i++){
  const a=tau*i/10;
  const pin=r=>[-6.9135,18.8+co(a)*r,si(a)*r];
  box(-6.8324,18.8+1.856*co(a),1.856*si(a),.134,.58,.452,blued,0,a);
  box(-6.9282,18.8+1.855*co(a),1.855*si(a),.234,.216,.501,'brass',0,a);
  g.tube(pin(.76),pin(2.36),.113,'gold',8);
  g.tube(pin(1.959),pin(2.30),.177,'chrome',6);
  const head=(u,v)=>[-7.1359,18.8+(.4+u)*co(a)-v*si(a),(.4+u)*si(a)+v*co(a)];
  q(head(-.052,-.03),head(.052,-.03),head(.052,.03),head(-.052,.03),'chrome');
 }
 // Raised five-spoke handwheel, clear of the radial bolt housings.
 lock([[.639,-7.2049],[.698,-7.2505,'brass'],[.675,-7.3154,'gold'],[.587,-7.3154,'chrome'],[.574,-7.2351,iron],[.639,-7.2049,'brass']],24);
 lock([[.237,-7.1178],[.237,-7.3175,iron],[.199,-7.367,'chrome'],[0,-7.367,'brass']],12);
 for(let i=0;i<5;i++){
  const a=tau*i/5+.29;
  const spoke=r=>[-7.2652,18.8+r*co(a),r*si(a)];
  g.tube(spoke(.18),spoke(.627),.053,'gold',5,.073);
 }
 g.tag(0);
 // The roulette wheel has a separate sloped race, pockets, spindle, baize
 // and upholstered rail. The green zero and red/black pockets are inlaid.
 function roulette(x,z){
  const y=16.97;
  sweep(x,y,z,[[.91,-.97],[.91,-.86,'brass'],[.65,-.76,'walnut'],[.65,-.27,'walnut'],[1.71,-.205,'brass'],[1.78,-.17,'#361a15:4'],[1.78,-.055,'#57210d:4'],[1.79,-.032,'gold'],[1.777,.012,'#452216:4'],[1.748,.048,'gold'],[1.69,.089,'#f2dfc9:11',1],[1.602,.105,'#f2dfc9:11',1],[1.53,.078,'#e8d4bd:11',1],[1.48,.012,'brass'],[0,.012,'#175553:10']],48);
  g.solid(x,16.51,z,3.1,1.03,3.1);
  const cx=x-.266,cz=z+.02;
  sweep(cx,y,cz,[[.816,.012],[.816,.049,'gold'],[.802,.074,'#30130c:4'],[.794,.164,'#5e2519:4'],[.786,.195,'gold'],[.713,.211,'#58250e:4'],[.68,.189,'gold'],[.635,.132,'#251312:4'],[.609,.134,'#451e12:4']],40);
  const polar=(a,r,h)=>[cx+r*co(a),y+h,cz+r*si(a)];
  // Smooth the reflections across each conical band, keeping bevels sharp.
  const turned=(p,slope)=>{
   const u=p[0]-cx,v=p[2]-cz;
   return [...p,-slope*u,Math.hypot(u,v),-slope*v];
  };
  const pocket=(i,r,h)=>polar(tau*i/37,r,h);
  // Preserve the engraving die's pitch and slope. Each plaque ends
  // just above the retaining wall, clear of the ball.
  const plaque=(i,r)=>pocket(i,r,.112+(r-.435)*.121053);
  const lip=i=>pocket(i,.412,.119);
  for(let j=0;j<37;j++){
   const a=j,b=j+.913,c=j+1;
   const enamel=j===0?'#10865c:10':j%2?'#dc180c:9':'#10151a:9';
   const A=lip(a),B=lip(b),C=lip(c);
   const D=plaque(a,.487),E=plaque(b,.487),F=plaque(c,.487);
   const innerL=pocket(a+.042,.419,.097),innerR=pocket(b-.042,.419,.097);
   const outerL=pocket(a+.042,.481,.097),outerR=pocket(b-.042,.481,.097);
   // Four bevels rise from each inset bed. Neighbouring wells share
   // a gold fret which continues between the numbers in darker brass.
   q(innerL,innerR,outerR,outerL,j===0?'#07553f:10':j%2?'#8b1011:9':'#080d16:9');
   q(A,B,innerR,innerL,bronze);
   q(outerL,outerR,E,D,'#744021:2');
   q(A,innerL,outerL,D,'brass');
   q(innerR,B,E,outerR,'gold');
   q(B,C,F,E,'gold');
   q(D,E,plaque(b,.591),plaque(a,.591),enamel);
   q(E,F,plaque(c,.591),plaque(b,.591),'brass');
  }
  // Stitch the 74 alternating plaque and fret edges to each turned
  // moulding in angular order, without a second surface underneath.
  function binding(n,r,h,edge){
   let i=0,j=0;
   const index=k=>Math.floor(k/2)+(k%2)*.913;
   const p=edge(0),slope=(y+h-p[1])/(r-(p[0]-cx));
   const rim=k=>turned(polar(tau*k/n,r,h),slope);
   const seam=k=>turned(edge(index(k)),slope);
   let a=rim(0),b=seam(0);
   while(i<n||j<74){
    const advance=i<n&&(j===74||(i+1)*37<=index(j+1)*n);
    const next=advance?rim(++i):seam(++j);
    g.tri(a,b,next,'gold');
    if(advance)a=next;
    else b=next;
   }
  }
  binding(40,.609,.134,i=>plaque(i,.591));
  binding(36,.392,.124,lip);
  // Twelve swept rays of veneer with a fine tapered brass inlay.
  // Two facets of twist bring the inner edge back onto the spindle.
  const veneer=(i,k)=>{
   const t=k/3;
   return turned(polar(tau*(i+2*t)/36,.392-.207*t,.124+.041*t),-.041/.207);
  };
  for(let i=0;i<36;i+=3){
   for(let k=0;k<3;k++){
    const a=veneer(i,k),b=veneer(i,k+1);
    const e=veneer(i+1,k),f=veneer(i+1,k+1);
    const c=veneer(i+2,k),d=veneer(i+2,k+1);
    const l=k===0?e:veneer(i+1.096,k),r=k===2?f:veneer(i+1.096,k+1);
    q(a,e,f,b,'#78331a:4');
    if(k===0)g.tri(e,r,f,'brass');
    else if(k===2)g.tri(e,l,f,'brass');
    else q(e,l,r,f,'brass');
    q(l,c,d,r,'#511d11:4');
    q(c,veneer(i+3,k),veneer(i+3,k+1),d,'#602610:4');
   }
  }
  sweep(cx,y,cz,[[.185,.165],[.099,.211,'gold'],[.057,.249,'brass'],[.043,.392,'gold'],[.067,.426,'brass'],[.052,.459,'gold'],[0,.47,'brass']],36);
  // A polished silver ball seats on the flat bed of black 28.
  const ball=pocket(32.4565,.45,.120);
  g.ell(...ball,.023,.023,.023,'#ecf6ff:2',10,6);
  // Alternating diamond deflectors sit against the eight corresponding race facets.
  for(let j=0;j<8;j++){
   const a=(5*j+.5)*tau/40,turn=j%2;
   const v=(u,t,h)=>{
    const r=.6575*co(pi/40)+u*.618-h*.786;
    return [cx+r*co(a)-t*si(a),y+.1605+u*.786+h*.618,cz+r*si(a)+t*co(a)];
   };
   const w=turn?.027:.012,l=turn?.012:.031;
   const rim=[v(w,0,-.0006),v(0,-l,-.0006),v(-w,0,-.0006),v(0,l,-.0006)];
   for(let k=0;k<4;k++)g.tri(rim[k],rim[(k+1)%4],v(0,0,.014),'chrome');
  }
  for(let k=0;k<2;k++){
   const a=k*pi/2+.27;
   const tip=s=>[cx+s*.164*co(a),y+.385,cz+s*.164*si(a)];
   g.tube(tip(-1),tip(1),.012,'brass',6);
   for(const s of [-1,1])g.ell(...tip(s),.026,.028,.026,'gold',6,3);
  }
  // Gold-ruled playing grid on the side nearest the player.
  floor(x+.812,y+.017,z-.022,.6,1.76,'brass');
  const reds=[1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36];
  for(let j=0;j<12;j++)for(let k=0;k<3;k++)floor(x+.625+k*.188,y+.019,z-.82+j*.145,.18,.137,reds.includes(1+k+3*j)?'#a53520':'#142b29');
  const zero=(w,d,h,m)=>{
   const v=(s,t)=>[x+.812+s*(w-.112*t),y+h,z-.902-d*t];
   q(v(-1,1),v(1,1),v(1,0),v(-1,0),m);
  };
  zero(.3,.138,.017,'brass');
  zero(.278,.127,.019,'#10865c:10');
  floor(x+.812,y+.017,z+.921,.594,.126,'brass');
  for(let j=0;j<3;j++)floor(x+.625+j*.188,y+.019,z+.921,.18,.109,'#12473b:10');
  // Nine stacks in two staggered ranks, grouped by denomination.
  const chips=['#cd3014:9','#ffdfb5:9','#162849:9'];
  for(let row=0;row<2;row++)for(let j=0;j<5-row;j++){
   const h=.012+.0145*(row?[6,7,9,8][j]:[9,11,10,13,12][j]);
   const px=x-.17+j*.144+row*.072,pz=z+1.045+.153*row+.012*si(j*1.9);
   const chip=chips[[0,0,1,1,2,0,1,1,2][j+5*row]];
   sweep(px,y,pz,[[.063,.012],[.063,h,chip],[.056,h+.003,chip],[0,h+.003,chip]],12);
  }
  // Three countersunk drinks holders inset into the baize.
  for(const a of [-.32,.378,1.89]){
   const px=x+1.338*co(a),pz=z+1.338*si(a);
   sweep(px,y,pz,[[.10,.012],[.094,.035,'gold'],[.073,.035,'brass'],[.069,.014,bronze],[0,.014,'#160e0a:9']],10);
  }
  for(const a of [-.18,-.86,-1.56,-2.30,2.15]){
   const px=x+2.12*co(a),pz=z+2.12*si(a);
   chair(px,pz,a);
  }
 }
 // The upholstered back curves around the occupant, held by a bronze welt.
 function chair(x,z,a){
  sweep(x,16,z,[[.312,0],[.31,.05,'brass'],[.083,.105,bronze],[.069,.54,'brass'],[.329,.571,'gold'],[.352,.636,'#d2a87e:11',1],[.318,.708,'#f2debc:11',1],[0,.708,'#ebd3b4:11']],a===pi?7:10);
  const p=(t,r,h)=>[x+r*co(a+t),16+h,z+r*si(a+t),co(a+t),-.082,si(a+t)];
  const trim=(t,r,h)=>[x+r*co(a+t),16+h,z+r*si(a+t)];
  for(const side of [-1.2,1.2]){const h=1.17+.124*co(side*1.26);q(trim(side,.313,.638),trim(side,.357,.609),trim(side,.405,h),trim(side,.353,h),'brass');}
  const panels=a===pi?6:10;
  for(let i=0;i<panels;i++){
   const u=2.4*(i/panels-.5),v=u+2.4/panels,h=1.17+.124*co(u*1.26),k=1.17+.124*co(v*1.26);
   q(p(u,.313,.638),p(v,.313,.638),p(v,.353,k),p(u,.353,h),'#efdcc2:11');
   // A narrow oxblood welt follows the arch of the cream leather backs.
   const welt=(t,H)=>p(t,.405-.048*.016/(H-.609),H-.016);
   const left=a===pi?p(u,.405,h):welt(u,h),right=a===pi?p(v,.405,k):welt(v,k);
   q(p(u,.357,.609),p(v,.357,.609),right,left,'#deb891:11');
   if(a!==pi)q(left,right,p(v,.405,k),p(u,.405,h),'#682b20:11');
   q(trim(u,.353,h),trim(v,.353,k),trim(v,.393,k+.014),trim(u,.393,h+.014),'#ffe5c8:11');
   q(trim(u,.393,h+.014),trim(v,.393,k+.014),trim(v,.405,k),trim(u,.405,h),'gold');
  }
 }
 roulette(-15.65,10.23);
 // Each bank carries a different combination of reel strips. Read from
 // the bottom up, the third machine has three sevens on its payline.
 const symbols=['012201312','201330212','132000321','311013232','120231002','302123012'];
 for(let i=0;i<6;i++){
  const z=4.95+i*1.42;
  const cab=['#241018:9','#0b2229:9','#1b1527:9'][i%3];
  box(-6.59,17.37,z,1.01,2.74,1.27,cab,0,0,0,.047);
  box(-7.235,17.05,z,.51,.17,1.32,'brass');
  // Project the bezel, paper strips, payline and artwork onto the same
  // sloped plane. Recessed channels separate the three printed reels.
  const face=(u,h,relief=0)=>[-7.116+(h-18.67)*.134-relief,h,z+u];
  const plate=(u,h,w,d,r,m)=>q(face(u-w,h-d,r),face(u+w,h-d,r),face(u+w,h+d,r),face(u-w,h+d,r),m);
  plate(0,17.97,.58,.70,0,'brass');
  plate(0,17.97,.542,.655,.007,cab);
  plate(0,17.93,.487,.424,.014,'#eda143:5');
  for(let k=-1;k<=1;k++){
   plate(k*.31,17.93,.146,.409,.02,'#311721:9');
   for(let j=-1;j<=1;j++){
    const cy=17.93+j*.265,u=k*.31;
    plate(u,cy,.137,.127,.025,j===0?'#fff5db:9':'#d9c6ad:9');
    const d=(a,b,h=0)=>face(u+a,cy+b,.029+.002*h);
    const icon=symbols[i][(j+1)*3+k+1];
    const navy='#081329:9',paper='#fff6de:9',green='#09633a:9';
    function fruit(a,b,w,h,n,m){
     const v=t=>d(a+w*co(t*tau/n+.25),b+h*si(t*tau/n+.25),1);
     for(let t=1;t<n-1;t++)g.tri(v(0),v(t),v(t+1),m);
     g.tri(d(a-.56*w,b+.23*h,2),d(a-.09*w,b+.64*h,2),d(a-.42*w,b-.09*h,2),paper);
    }
    if(icon==='0'){
     q(d(-.086,.09),d(.086,.09),d(.086,.044),d(-.086,.044),'#bd0616:9');
     q(d(.086,.044),d(.024,.044),d(-.064,-.091),d(-.002,-.091),'#bd0616:9');
    }else if(icon==='1'){
     fruit(0,-.019,.076,.077,7,'#55118a:9');
     q(d(-.006,.049,2),d(.021,.098,2),d(.087,.098,2),d(.045,.057,2),green);
    }else if(icon==='2'){
     const rect=(l,b,r,t,h,m)=>q(d(l,b,h),d(r,b,h),d(r,t,h),d(l,t,h),m);
     if(j===1){
      for(const s of [-1,1])rect(-.098,s*.039-.028,.098,s*.039+.028,0,navy);
     }else{
      rect(-.11,-.062,.11,.062,0,navy);
      for(const a of [-.066,0,.066]){
       rect(a-.026,-.041,a+.026,.041,1,paper);
       rect(a-.009,.006,a+.009,.024,2,navy);
      }
      rect(-.075,-.025,-.057,-.009,2,navy);
      g.tri(d(-.039,-.013,2),d(-.039,.013,2),d(-.051,0,2),navy);
      rect(-.009,-.042,.009,-.011,2,navy);
      g.tri(d(.057,-.042,2),d(.085,-.042,2),d(.057,-.004,2),navy);
     }
    }else{
     for(const s of [-1,1]){
      const a=s*.052;
      q(d(a-.011,-.019),d(a+.011,-.019),d(.024,.078),d(.004,.078),green);
      fruit(a,-.037,.051,.054,6,s===1?'#de091b:9':'#a50428:9');
     }
     g.tri(d(.022,.069,1),d(-.079,.052,1),d(-.045,.103,1),green);
    }
   }
  }
  for(const t of [-1,1]){
   plate(t*.521,17.98,.01,.645,.014,'#fbb060:5');
   g.tri(face(t*.519,17.872,.038),face(t*.519,17.988,.038),face(t*.443,17.93,.038),'#bc0015:9');
   const rib=(h,u)=>face(t*u,h,.038);
   q(rib(18.66,.573),rib(18.66,.614),rib(17.15,.614),rib(17.15,.573),'gold');
   q(rib(18.66,.614),[-7.085,18.66,z+t*.614],[-7.085,17.15,z+t*.614],rib(17.15,.614),cab);
   plate(t*.301,18.492,.138,.012,.014,'gold');
  }
  plate(0,17.4,.39,.04,.021,'darkglass');
  plate(0,18.492,.135,.075,.015,'brass');
  plate(0,18.492,.122,.062,.019,'#182133:9');
  for(let j=0;j<11;j++){
   const arc=(t,r,d=0)=>[-7.116+d,18.67+r*si(pi*t/11),z+r*co(pi*t/11)];
   q(arc(j,.604),arc(j+1,.604),arc(j+1,.604,.38),arc(j,.604,.38),bronze);
   q(arc(j,.558),arc(j+1,.558),arc(j+1,.604),arc(j,.604),'brass');
   g.tri([-7.116,18.67,z],arc(j,.558),arc(j+1,.558),j%2?(i%3===1?'#0e685f:9':i%3===2?'#674796:9':'#d87427'):(i%3===1?'#132f33:9':i%3===2?'#332135:9':'#7f2130'));
   g.tri([-7.124,18.67,z],arc(j+.16,.42,-.008),arc(j+.84,.42,-.008),j%2?'light':'gold');
  }
  box(-6.969,18.7,z,.29,.119,1.24,'brass');
  panel(-7.495,17.055,z,.128,1.245,'#2c1410');
  panel(-7.501,17.092,z,.033,1.07,'#fc9650:5');
  panel(-7.104,16.185,z,.024,1.15,'#fa8749:5');
  // Inclined black console and individual illuminated, chamfered keys.
  const consolePt=(u,t,h=0)=>[-7.484+.208*t,17.135+.158*t+h,z+u];
  q(consolePt(-.612,0),consolePt(.612,0),consolePt(.612,1),consolePt(-.612,1),cab);
  for(const t of [-1,1])g.tri(consolePt(t*.612,0),consolePt(t*.612,1),[-7.276,17.135,z+t*.612],'brass');
  for(let k=0;k<5;k++){
   const mid=(k-2)*.218,w=k===4?.10:.086;
   const v=(j,h)=>consolePt(mid+(j===0||j===3?-1:1)*(w-h*.46),j<2?.11+h*1.8:.69-h*1.8,h);
   for(let j=0;j<4;j++){
    const b=(j+1)%4;
    q(v(j,0),v(b,0),v(b,.032),v(j,.032),'brass');
   }
   q(v(0,.032),v(1,.032),v(2,.032),v(3,.032),['#ed2213:5','#f69f43:5','#dfd8a1:5','#f69f43:5','#56c4c7:5'][k]);
  }
  chair(-8.06,z,pi);
 }
 g.solid(-6.75,17.46,8.50,1.50,2.92,8.48);
 g.solid(-8.06,16.57,8.50,.68,1.14,7.8);
 // Curved banquettes over dark circular carpets facing the open gallery.
 for(const z of [-10.3,-.45,9.4,18.3]){
  const x=-20.99;
  sweep(x,16,z,[[0,.014],[3.40,.014,ink],[3.46,.014,'gold'],[3.77,.014,'#10243b:10']],16);
  const profile=[[1.55,.014],[1.55,.18,bronze],[1.49,.43,red],[1.57,.58,'#d0593b:11'],[2.15,.58,red],[2.28,1.09,port],[2.36,1.2,red],[2.55,1.20,'#d96843:11'],[2.64,1.11,red],[2.64,.014,port]];
  sweep(x,16,z,profile,11,1.49,4.77);
  for(const angle of [1.49,4.77]){
   const end=profile.map(([r,h])=>[x+r*co(angle),16+h,z+r*si(angle)]);
   for(let j=5;j<13;j++)g.tri(end[4],end[j%10],end[(j+1)%10],red);
  }
  g.solid(x-2.1,16.56,z,1.04,1.12,3.69);
  for(const s of [-1,1])g.solid(x-.66,16.56,z+s*2.05,1.78,1.12,1.0);
  sweep(x,16,z,[[.50,.014],[.46,.68,bronze],[.81,.71,'brass'],[.81,.795,'gold'],[0,.795,cream]],10);
  g.solid(x,16.41,z,1.31,.82,1.31);
  sweep(x,16,z,[[.165,.797],[.177,.835,'gold'],[.127,1.094,'#ffbf6c:5'],[.137,1.135,'brass'],[0,1.134,'#fbae53:5']],7);
 }
 // Twin sets of marble columns. Each has a brass planter and hand-shaped foliage.
 for(const z of [-14.9,5.08,15.01]){
  const x=-19.70;
  sweep(x,16,z,[[.84,0],[.84,.63,'brass'],[.71,.77,'gold'],[.71,3.59,'stone'],[.714,3.68,'brass'],[.71,6.6,'stone'],[.72,6.72,'brass'],[.72,11.68,'stone'],[.95,11.99,'brass'],[1.04,12.5,'stone']],16);
  for(const a of [0,1.57,-1.57]){
   box(x+.72*co(a),18.73,z+.72*si(a),.15,1.41,.312,'brass',-a);
   box(x+.787*co(a),18.73,z+.787*si(a),.13,1.166,.204,'light',-a);
  }
  g.solid(x,22.25,z,1.37,12.5,1.37);
  const p=x+1.65;
  sweep(p,16,z,[[.50,0],[.65,.93,'brass'],[.66,1.02,'gold'],[0,1.02,'walnut']],10);
  // Bird-of-paradise blossoms and their rolled bracts punctuate the dark leaves.
  for(let j=0;j<4;j++){
   const a=2.4*j+z,h=2.25+.27*si(5.1*j),r=.32+.08*(j%3);
   const bloom=(t,d,b)=>[p+co(a)*t-si(a)*d,16+b,z+si(a)*t+co(a)*d];
   const bud=bloom(r,0,h);
   q(bloom(0,-.019,.96),bloom(.03,.016,.96),bloom(r,.018,h),bud,'#426515:6');
   for(let k=0;k<3;k++){
    const shoulder=bloom(r+.124,.042*(k-1),h+.101);
    const tip=bloom(r+.26-.095*k,.09*(k-1),h+.092*k+.134);
    g.tri(bud,shoulder,tip,k===0?'#d33605:9':'#ff9607:9');
    g.tri(shoulder,bloom(r+.054,.061*(k-1),h+.028),tip,k===0?'#b92203:9':'#ffce1d:9');
   }
  }
  for(let j=0;j<22;j++){
   const a=j*2.4,h=1.55+.177*(j%7)+.145*si(j*.7),r=.61+.124*(j%6);
   const leaf=(t,d,l)=>[p+co(a)*t-si(a)*d,16+l,z+si(a)*t+co(a)*d];
   const base=leaf(.07,0,1),end=leaf(r,.083*si(j*4.21),h-.15-.105*(j%4));
   const n=.099+.019*(j%4),dark=['#255023:6','#336324:6','#0c3a22:6'][j%3],bright=['#6ea22c:6','#328f35:6','#4e8615:6'][j%3];
   const mid=leaf(r*.44,0,h+.064),l=leaf(r*.43,-n,h),b=leaf(r*.43,n,h);
   const tip=leaf(r*.79,.035,h-.014*(j%4)),u=leaf(r*.78,-n*.83,h-.077),v=leaf(r*.78,n*.78,h-.097);
   g.tri(base,l,mid,dark);
   g.tri(base,mid,b,bright);
   q(mid,l,u,tip,dark);
   q(mid,tip,v,b,bright);
   g.tri(tip,u,end,dark);
   g.tri(tip,end,v,bright);
  }
 }
 // Brass window boxes hang on the salon side of the guardrail so a
 // player walking the upper gallery never crosses their foliage.
 for(const z of [-10,-6,8,14]){
  const x=edge(z)-.236;
  box(x+.136,24.84,z,.356,.093,.345,'brass');
  sweep(x,24,z,[[.216,.828],[.294,1.10,'brass'],[.295,1.135,'gold'],[0,1.135,'walnut']],7);
  for(let j=0;j<8;j++){
   const a=j*2.4,r=.288+.068*(j%3),h=1.28+.139*(j%4);
   const leaf=(t,d,l)=>[x+.58*co(a)*t-si(a)*d-.26*t,24+l,z+si(a)*t+co(a)*d];
   const base=leaf(.04,0,1.122),end=leaf(r,0,h-.085),l=leaf(r*.62,-.117,h),k=leaf(r*.62,.094,h-.022);
   g.tri(base,l,end,j%2?'#286123:6':'#3c7227:6');g.tri(base,end,k,'#6a982b:6');
  }
 }
 // Teardrop pendant chandelier. All stems reach the overhead ceiling.
 for(let i=0;i<11;i++){
  const a=i*2.4,r=1.05+(i%4)*.46,x=-15.61+co(a)*r,z=2.14+si(a)*r,h=20.04+.51*i;
  box(x,(28.50+h+.49)/2,z,.032,28.50-h-.49,.032,'#40312a:2');
  // Hand-blown amber shades. Continuous normals keep the reflected
  // pin-lights in motion as the player circles the table.
  const t=.326+.024*(i%3);
  g.ell(x,h,z,t,.425,t,'#ba5828:1',10,6);
  sweep(x,h,z,[[.107,.392],[.088,.463,'gold'],[.041,.52,'brass']],6);
 }
}
