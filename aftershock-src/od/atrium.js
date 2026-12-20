import {lip,outer,railEnds} from './balcony.js';
import {bridgeOpening} from './wheelhouseStair.js';
// The observation salon. The two aft galleries meet the pool terrace at 44 m.
export function draw(g) {
 const pi = Math.PI, sin = Math.sin, cos = Math.cos, tau = pi * 2;
 const stone = 'stone', warm = '#ead5b0:8', bronze = '#ae763c:2';
 function rail(a,b) {
  // Seamless tube on the stair. On the balcony use a narrow edge return.
  if(Math.abs(a[1]-b[1])<.01){
   const u=[a[0],a[1]-.06,a[2]],v=[b[0],b[1]-.06,b[2]];
   bar(a,b,.047,'gold');bar(u,v,.045,'brass');g.quad(a,b,v,u,'brass');
  }
  const low=[a[0],a[1]-.93,a[2]], end=[b[0],b[1]-.93,b[2]];
  bar(low,end,.047,'chrome');
  const [x,y,z]=a,cap=y+(Math.abs(y-b[1])<.01?0:.072);
  g.quad([x-.037,cap,z],[x+.037,cap,z],[x+.037,y-.93,z],[x-.037,y-.93,z],'brass');
  g.quad([x,cap,z-.037],[x,cap,z+.037],[x,y-.93,z+.037],[x,y-.93,z-.037],'brass');
 }
 function wall(a,b,h,k,m) {
  g.quad([a[0],h,a[1]],[b[0],h,b[1]],[b[0],k,b[1]],[a[0],k,a[1]],m);
 }
 function bar(a,b,r,m) {
  const d = Math.hypot(b[0]-a[0],b[2]-a[2]) || 1;
  const x = (b[2]-a[2])*r/d, z = (a[0]-b[0])*r/d;
  g.quad([a[0]+x,a[1],a[2]+z],[b[0]+x,b[1],b[2]+z],[b[0]-x,b[1],b[2]-z],[a[0]-x,a[1],a[2]-z],m);
 }
 function disk(x,z,y,r,h,m,n=16,r2=r) {
  // Omit the base only on plaques and fixtures fixed to the floor.
  const point=(i,R,Y)=>[x+R*cos(tau*i/n),Y,z+R*sin(tau*i/n),cos(tau*i/n),(r-r2)/h,sin(tau*i/n)];
  const first=[x+r2,y+h,z],foot=[x+r,y,z];
  let a=point(0,r,y),b=point(0,r2,y+h);
  for(let j=1;j<=n;j++){
   const c=point(j,r,y),d=point(j,r2,y+h);
   g.quad(a,c,d,b,m);
   if(j>1&&j<n){
    g.tri(first,b,d,m);
    if(y>34.5&&((x===-13&&z===-94)||h<.11))g.tri(foot,a,c,m);
   }
   a=c;b=d;
  }
 }
 function ring(x,z,y,r,w,m,n=32) {
  for(let i=0;i<n;i++){
   const a=tau*i/n,b=tau*(i+1)/n;
   g.quad([x+r*cos(a),y,z+r*sin(a)],[x+r*cos(b),y,z+r*sin(b)],
    [x+(r-w)*cos(b),y,z+(r-w)*sin(b)],[x+(r-w)*cos(a),y,z+(r-w)*sin(a)],m);
  }
 }
 // Travertine over the bridge roof. The corners outside the glazing are open deck.
 bridgeOpening(g,false);
 // The marble finish draws all tile joints. The contrasting edge trim
 // belongs to the floor instead of the individual slabs.
 for(const s of [-1,1]){
  bar([s*5.5,34.009,-98.5],[s*5.5,34.009,-112.5],.023,'#b17a35:2');
  bar([s*5.65,34.009,-98.5],[s*5.65,34.009,-112.5],.012,'#e9bf7b:2');
 }
 // Continuous curved window wall. Keep the viewing bands clear over the ocean.
 const rim=[];
 for(let i=0;i<=16;i++)rim.push([-22*cos(i*pi/16),-104-26*sin(i*pi/16)]);
 for(const s of [1,-1]){
  const side=[[22,-99],[22,-94],[22,-90],[22,-85],[22,-81],[19.6,-75.4],[14,-73],[5,-73]];
  if(s<0)side.reverse();
  for(const v of side)rim.push([s*v[0],v[1]]);
 }
 const n=rim.length;
 for(let i=0;i<n;i++) {
  const a=rim[i],b=rim[(i+1)%n],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
  const dx=b[0]-a[0],dz=b[1]-a[1],span=Math.hypot(dx,dz);
  const aft=z===-73,door=aft&&Math.abs(x)<1,side=Math.abs(x)===22&&z===-92;
  // The header is a continuous bent extrusion. No internal end caps.
  const point=(u,v,h)=>[a[0]+(dx*u-dz*v)/span,h,a[1]+(dz*u+dx*v)/span];
  const shell=(u,v,lo,hi)=>g.quad(point(u,v,lo),point(u,v,hi),point(u,-v,hi),point(u,-v,lo),'#59452f:2');
  for(const t of [-1,1]){
   const v=t*.085;
   shell(t*.075,.085,34,47.95);
   g.quad(point(-.075,v,34),point(.075,v,34),point(.075,v,47.95),point(-.075,v,47.95),'#59452f:2');
   const q=t*.32,h=48.25+t*.39;
   g.quad(point(-.035,q,47.86),point(span+.035,q,47.86),point(span+.035,q,48.64),point(-.035,q,48.64),'#f6f0e5:9');
   g.quad(point(-.035,-.32,h),point(span+.035,-.32,h),point(span+.035,.32,h),point(-.035,.32,h),t>0?'white':'ivory');
  }
  wall(a,b,47.72,47.87,'brass');
  wall(a,b,47.65,47.72,'#ffc478:5');
  if(!side){
   wall(a,b,34,34.47,'ivory');
   wall(a,b,34.47,34.56,'brass');
   wall(a,b,34.56,34.81,'chrome');
   wall(a,b,39.47,39.62,'steel');
   wall(a,b,43.74,43.95,'chrome');
   if(!aft)wall(a,b,47.58,47.72,'chrome');
   if(z < -81)wall(a,b,39.62,39.66,'brass');
  }
  if(aft||z>-81){
   wall(a,b,34.81,43.74,'walnut');
   if(!door)wall(a,b,43.95,47.72,'glass');
  }
  if(side) {
   wall(a,b,37.6,47.72,'glass');
   g.box(x,37.56,z,.29,.25,4,'brass');
  }else if(!door) {
   // Short boxes follow the forward curve without clipping the exterior terrace.
   const parts=i<16&&i%4!==0?2:1;
   for(let j=0;j<parts;j++)g.solid(a[0]+dx*(j+.5)/parts,41,a[1]+dz*(j+.5)/parts,
    Math.abs(dx)/parts+.13,14,Math.abs(dz)/parts+.13,11,'',false,[dx/parts,dz/parts]);
  }else{
   g.solid(0,39,-73,10,10,.16);
   g.box(0,47.52,-73,10,.3,.48,'light');
  }
 }
 // Diagonal glazing bars meet on alternating half-bays, like a cut gemstone.
 function roof(i,k){
  const a=rim[i%n],b=rim[(i+1)%n],t=k%2*.5;
  const u=k*pi/14,r=cos(u);
  return [(a[0]+(b[0]-a[0])*t)*r,48.64+9.36*sin(u),-101.5+(a[1]+(b[1]-a[1])*t+101.5)*r];
 }
 const roofBars=[];
 for(let k=0;k<7;k++)for(let i=0;i<n;i++){
  const a=roof(i,k),b=roof(i+1,k),c=roof(i+(k%2),k+1);
  if(k>=4){
   roofBars.push(a,b,a,c);
   if(k<6)roofBars.push(b,c);
  }
  // Clear roof lights. A polished edge catches the sun along each rib.
  const ra=[a[0],a[1]-.08,a[2]], rb=[b[0],b[1]-.08,b[2]];
  if(k<4)g.quad(a,b,rb,ra,'steel');
  if(k<4 && i%4===0)g.quad(a,c,[c[0],c[1]-.08,c[2]],ra,'chrome');
  bar(a,b,.081,'#67717d:2');bar(a,c,.082,'#735939:2');if(k<6)bar(b,c,.082,'#434449:2');
 }
 // Hollow porcelain flying ribs with a tapered keel. One cross-section
 // travels along the entire bow so the foot, crown and tail stay tangent.
 const rib=[[17.45,34,-124.6],[16.7,39.85,-124.6],[15.89,45.1,-124.27],
  [15.26,48.7,-123.35],[14.4,51.95,-121.92],[13.23,54.4,-119.4],[11.78,56.4,-115.7],
  [10.4,57.93,-111.7],[9.4,58.94,-107.6],[8.7,59.46,-103.5],[8.4,59.57,-99],
  [8.6,59.04,-94.4],[9.1,58.25,-90.3],[9.9,57.35,-86],[10.8,56.1,-82],
  [11.75,54.6,-78.1],[12.5,52.2,-75],[12.9,49.35,-72.97],[13,44,-72.95]];
 for(const s of [-1,1]){
  function arch(i,h,w,nx,ny){
   const a=rib[Math.max(i-1,0)],b=rib[Math.min(i+1,rib.length-1)];
   const dy=b[1]-a[1],dz=b[2]-a[2],length=Math.hypot(dy,dz);
   const [x,y,z]=rib[i];
   const scale=.95+.24*cos(pi*i/18)**2;
   // The return folds flush against the aft curtain wall, clear of both walks.
   if(i>=17)h*=.132;
   return [s*(x+w*scale),y+h*dz/length,z-h*dy/length,s*nx,ny*dz/length,-ny*dy/length];
  }
  const profile=[[.24,-1.24,-.72,.69],[.24,1.24,.72,.69],[-.16,1.54,1,0],
   [-1.26,.98,.68,-.73],[-1.62,.59,.32,-.95],[-1.62,-.59,-.32,-.95],[-1.26,-.98,-.68,-.73],[-.16,-1.54,-1,0]];
  for(let a=0;a<rib.length-1;a++){
   const b=a+1;
   for(let j=0;j<8;j++){
    const u=profile[j],v=profile[(j+1)%8];
    g.quad(arch(a,...u),arch(b,...u),arch(b,...v),arch(a,...v),j===4?'ivory':j===2||j===6?'pearl':'white');
   }
   for(const dir of [-1,1]){
    g.quad(arch(a,-1.63,dir*.36,0,-1),arch(b,-1.63,dir*.36,0,-1),
     arch(b,-1.63,dir*.5,0,-1),arch(a,-1.63,dir*.5,0,-1),'#cba96f:2');
   }
  }
 }
 // Swept arch over the piano stairs, tapering into the gallery at each end.
 const opening=(i,r,w,n,d)=>{
  const t=i*pi/28,c=cos(t),a=sin(t);
  return [c*(17.25+r),39+a*(14.04+r),-98.85+2.45*c+w,c*n,a*n,d];
 };
 const curve=[[-.74,-.41,-.74,-.68],[-.74,.41,-.74,.68],[-.54,.66,0,1],
  [.52,.66,.64,.8],[.74,.39,.91,.43],[.74,-.39,.91,-.43],[.52,-.66,.64,-.8],[-.54,-.66,0,-1]];
 for(let i=0;i<28;i++){
  for(let j=0;j<8;j++){
   const a=curve[j],b=curve[(j+1)%8];
   g.quad(opening(i,...a),opening(i+1,...a),opening(i+1,...b),opening(i,...b),j<2?'ivory':'white');
  }
  g.quad(opening(i,-.749,.09,-1,0),opening(i+1,-.749,.09,-1,0),opening(i+1,-.749,.21,-1,0),opening(i,-.749,.21,-1,0),'#e8ae5d:2');
 }
 // The lit marble stair has 40 shallow rises. Both sides flare into the salon.
 g.box(0,43.67,-77,33.4,.66,8,'#ecd9c2:8');
 g.solid(0,43.67,-77,33.4,.66,8);
 for(let i=0;i<39;i++){
  const z=-81-(i+.5)*.41,y=44-(i+1)*.25,w=9+3*(i/39)**3;
  const l=-w/2,r=w/2,f=z-.205,b=z+.205;
  g.quad([l,y,f],[r,y,f],[r,y,b],[l,y,b],i>=29?'#b0a399:8':i%3?'#beb3a6:8':'#b6afa4:8');
  g.quad([l,y,f],[r,y,f],[r,y-.25,f],[l,y-.25,f],stone);
  g.quad([l,y-.32,f],[r,y-.32,f],[r,y-.07,b],[l,y-.07,b],'ivory');
  g.solid(0,y-.16,z,w,.32,.41);
  // Warm light catches the upper edge of each recessed step nosing.
  bar([l,y+.014,f+.081],[r,y+.014,f+.081],.026,i<28?'#d5a46f:5':'#ad8f6a:5');
  g.quad([-w/2,y-.052,z-.207],[w/2,y-.052,z-.207],[w/2,y-.012,z-.207],[-w/2,y-.012,z-.207],'#eabd80:5');
 }
 for(const s of [-1,1]){
  const point=(i,h)=>[s*(4.5+1.5*(i/40)**3),44-.25*i+h,-81-.41*i];
  for(let j=0;j<10;j++){
   const a=j*4,b=a+4;
   if(j===4||j===5)continue;
   g.quad(point(a,-.48),point(b,-.48),point(b,.22),point(a,.22),'pearl');
   g.quad(point(a,.22),point(b,.22),point(b,.45),point(a,.45),'glass');
   rail(point(b,.98),point(a,.98));

   for(let k=a;k<b;k+=2){
    const pos=point(k+1,.43);
    g.solid(pos[0],pos[1],pos[2],.19,1.26,.82);
   }
  }
  // A round handrail returns around the stairwell and along the gallery.
  // Intermediate posts rise from a recessed bronze sill.
  const upper=[[s*9,45.014,-81],[s*5.35,45.014,-81]];
  for(let j=0;j<=7;j++){
   const t=j*pi/14;
   upper.push([s*(4.9-.4*sin(t)),45.014-.173*(1-cos(t))**1.5,-81-.4*(1-cos(t))]);
  }
  for(let i=2;i<=14;i+=3)upper.push(point(i,1.068));
  upper.push(point(15.84,1.068),[s*4.61,40.94,-87.56],[s*4.73,39.976,-87.56]);
  g.line(upper,.046,'#d6a459:2',8);
  const lower=[[s*4.73,39.976,-90.84],[s*4.824,39.21,-90.84]];
  for(const i of [24.23,28,32,36,40])lower.push(point(i,1.068));
  g.line(lower,.047,'#d6a459:2',6);
  g.solid(s*6.75,44.50,-81,4.5,1,.15);
  for(let j=0;j<3;j++){
   const x=s*(4.89+j*1.41);
   g.tube([x,44,-81],[x,45.012,-81],.029,'brass',5);
  }
  // A pair of short bridges lets visitors turn off at the halfway landing.
  g.box(s*10.22,38.78,-89.2,11.18,.44,3.28,'#e7dcd3:8');
  g.solid(s*10.32,38.78,-89.2,11.4,.44,3.28);
  for(const z of [-87.56,-90.84]){
   rail([s*4.73,39.98,z],[s*15.72,39.98,z]);
   wall([s*4.73,z],[s*15.72,z],39,39.26,'glass');
   g.solid(s*10.2,39.48,z,10.93,.96,.12);
  }
  // Two levels of bow-fronted balconies, with an open view down to the piano.
  for(const y of [39,44]){
   if(y===39){g.box(s*10.6,38.67,-77,12.2,.66,8,'ivory');g.solid(s*10.6,38.67,-77,12.2,.66,8);}
   for(let i=0;i<lip.length-1;i++){
    const a=lip[i],b=lip[i+1],u=[s*a[0],a[1]],v=[s*b[0],b[1]];
    const q=(a,h)=>[s*a[0],y+h,a[1]];
    wall(u,v,y-.6,y,'pearl');wall(u,v,y-.66,y-.6,'light');
    wall(u,v,y-.71,y-.66,'brass');wall(u,v,y,y+.055,'brass');
    if(i>1){
     const offset=(t,h)=>[s*(t[0]+.19),y+h,t[1]];
     g.quad(q(a,-.71),q(b,-.71),offset(b,-.81),offset(a,-.81),'#cc8d45:2');
     g.quad(offset(a,-.81),offset(b,-.81),offset(b,-.68),offset(a,-.68),'#ffb852:5');
    }
    const [start,finish]=railEnds(y,i);
    wall([s*start[0],start[1]],[s*finish[0],finish[1]],y,y+.26,'glass');
    if(y!==44||i!==0)rail(q(start,.98),q(finish,.98));
    if(i>0){
     const end=(z)=>[s*outer(z),y,z];
     const c=end(a[1]),d=end(b[1]);
     g.quad(q(a,0),q(b,0),d,c,warm);
     g.quad(q(a,-.66),q(b,-.66),[d[0],y-.66,d[2]],[c[0],y-.66,c[2]],'oak');
     if(i===lip.length-2){
      wall(v,[d[0],d[2]],y-.7,y,'ivory');
      wall(v,[d[0],d[2]],y-.7,y-.64,'#ffb55d:5');
      rail(q(b,.98),[d[0],y+.98,d[2]]);
     }
    }
   }
   // This slot bounds the whole profiled slab for the damage mask.
   g.solid(s*15.47,y-.33,-96.5,12.94,.66,31,11,'Atrium balcony');
   g.box(s*19.1,y-.35,-79,4.8,.7,4,'pearl');g.solid(s*19.1,y-.35,-79,4.8,.7,4);
   // Aft corner fillet where each curved window returns to the landing.
   // Both the surface and the support follow the short diagonal glass wall.
   const corner=[[16.7,-77],[20.26,-77],[19.6,-75.4],[16.7,-74.15]];
   const atCorner=(i,d)=>[s*corner[i][0],y+d,corner[i][1]];
   g.quad(atCorner(0,0),atCorner(1,0),atCorner(2,0),atCorner(3,0),warm);
   g.quad(atCorner(0,-.66),atCorner(1,-.66),atCorner(2,-.66),atCorner(3,-.66),'oak');
   g.solid(s*18.47,y-.33,-76.17,3.58,.66,1.73);
   g.solid(s*18.15,y-.33,-74.77,2.94,.66,1.33);
  }
  for(const z of [-86,-99,-108]){
   disk(s*18.5,z,34,.57,10,'ivory',9,.44);
   disk(s*18.5,z,38.18,.65,.14,'brass',7);
   disk(s*18.5,z,43.18,.65,.14,'light',7);
   g.solid(s*18.5,39,z,1,10,1);
  }
 }
 // Mixed broad-leaf planters tumble down behind the rail. A raised
 // midrib and two folded sides catch the daylight on every leaf.
 function hanging(x,y,z,w,h,count,turn){
  for(let j=0;j<count;j++){
   const a=j*2.399963+turn+x*.37,c=cos(a),d=sin(a),k=(j+.5)/count;
   const r=h*(.42+.55*sin(j*7.26+z*.11)**2);
   const u=x+w*(k-.5)*cos(turn),v=z-w*(k-.5)*sin(turn);
   // Face the tallest sprays toward the salon, away from the walking line.
   const rise=h*(.48+.55*cos(j*.37+x*.49)**2)*(turn===0&&d>-.17?.61:1);
   const width=h*(.052+.028*sin(a*.46)**2);
   const drop=h*(.27+.72*sin(j*1.17+.23*x)**2);
   const blade=(t,s)=>{
    const b=s*width*sin(t*pi),q=t*t,L=r*(t*.37+.63*q);
    const pitch=2.12*rise-2.*(1.12*rise+drop)*t;
    const run=r*(.37+1.26*t);
    const sweep=r*.21*sin(t*pi)*cos(j*7);
    return [u+L*c+(sweep+b)*d,y+2.12*rise*t-(1.12*rise+drop)*q-b*.4*cos(j*3.3),v+L*d-(sweep+b)*c,
     -pitch*c+s*.26*d,run,-pitch*d-s*.26*c];
   };
   const paint=j%23===6?'#e04d1b:9':j%9===3?'#b9c443:6':j%3?'#437f24:6':'#70a535:6';
   const a1=blade(.283,-1),a2=blade(.283,1),b1=blade(.562,-1),b2=blade(.562,1);
   const c1=blade(.797,-.86),c2=blade(.797,.86);
   g.tri(blade(0,0),a1,a2,paint);g.quad(a1,b1,b2,a2,paint);
   g.quad(b1,c1,c2,b2,paint);g.tri(c1,blade(1,0),c2,paint);
  }
 }
 for(const s of [-1,1]){
  // Bowed, rail-mounted jardinieres face into the salon. Their leaves curl
  // over the outboard rim, leaving the full width of each gallery walk clear.
  const edge=[[14.9,-85.4],[15.7,-89],[15.9,-96],[15,-103],[14.7,-108],[15.24,-109]];
  for(let i=1;i<edge.length;i++){
   const p=(k,r,h)=>[s*(edge[k][0]-r),44+h,edge[k][1]];
   const strip=(a,h,b,k,m)=>g.quad(p(i-1,a,h),p(i,a,h),p(i,b,k),p(i-1,b,k),m);
   strip(.07,.11,.47,.11,'brass');
   strip(.47,.11,.58,.61,'#fff2d4:9');
   strip(.58,.61,.58,.675,'#dca056:2');
   strip(.58,.675,.07,.675,'#392d1d:4');
   strip(.07,.675,.07,.11,'ivory');
   if(i===1||i===edge.length-1){
    const j=i===1?0:i;
    g.quad(p(j,.07,.11),p(j,.47,.11),p(j,.58,.675),p(j,.07,.675),'ivory');
   }
  }
  for(let n=0;n<11;n++){
   const phi=2.39996*n+.41*s,z=-86.34-2.15*n+.21*sin(3*phi);
   let i=1;
   while(i<edge.length-1&&z<edge[i][1])i++;
   const [a,b]=edge[i-1],[c,d]=edge[i];
   const x=a+(c-a)*(z-b)/(d-b)-.31;
   // Tuck the foliage back behind the panoramic lift.
   const reach=s<0&&Math.abs(z+94)<3.2?.48:1;
   const at=(r,h,l)=>[s*(x-reach*r),44.675+h,z+l];
   const f=1.05+.24*cos(phi*3.1)+(n<3?.97:n===3?.43:0);
   // Shaded fans beneath arching palm crowns. Turn the blade at the tip
   // and bank the edges toward the midrib to break up the sky reflections.
   for(let j=0;j<8;j++){
    const t=phi+j*2.39996,k=sin(t),r=.36+.53*cos(t)**2;
    const run=1.53*k,rise=f*(1.35+.78*cos(t*2.47)),bend=.76+.64*sin(t*3.6);
    const leaf=(q,side)=>{
     const w=side*(.11+.12*sin(t*2)**2),u=q*(.54+.46*q);
     const h=q*(rise*1.94-q*(rise+bend)),slope=1.94*rise-2*q*(rise+bend);
     return [...at(u*r+w*k,h-.36*w,run*u-w*r),
      s*(r*slope-side*.66*k),(.54+.92*q)*(r*r+run*run),-run*slope-side*.53*r];
    };
    const col=j===4&&n%3===1?'#df5426:9':j%3===0?'#67992d:6':j%3===1?'#28632c:6':'#477f24:6';
    const l=leaf(.335,-1),r1=leaf(.335,1),l2=leaf(.69,-.86),r2=leaf(.69,.86);
    g.tri(leaf(0,0),l,r1,col);g.quad(l,l2,r2,r1,col);g.tri(l2,leaf(1,0),r2,col);
   }
   // A trailing spray of overlapping heart-shaped leaves at the rim.
   const vine=t=>at(.31+.22*sin(t*2.37),-.03-t*(.66+.71*cos(phi)**2),.49*cos(phi)+.22*sin(t*5+phi));
   for(let j=0;j<8;j++){
    const u=j/8,r=(j%2?1:-1)*(.19-.082*u),v=vine(u+.08);
    g.quad(vine(u),[v[0]-s*.04,v[1]+.018,v[2]+r],vine(u+.18),
     [v[0]+s*.029,v[1]-.02,v[2]-r*.24],j%3?'#487b25:6':'#83a536:6');
   }
   // Slit palm fronds. Neighbouring leaflets meet along the curved stem.
   if(n%4!==3&&n!==4){
    const dir=sin(phi)>.05?1:-1;
    const spine=(t,u)=>at(.52*t+u*.28, f*t*(3.47-2.22*t)-.37*Math.abs(u),dir*(1.34*t-u*.25));
    for(let j=0;j<9;j++){
     const t=j/9;
     for(const side of [-1,1]){
      const w=side*(.09+.53*sin(pi*(t+.054)));
      g.tri(spine(t,0),spine(t+1/9,0),spine(t+.22,w),side<0?'#46792b:6':'#74a137:6');
     }
    }
   }
  }
  const x=s*7.77,w=4.51,z=-90.9;
  g.box(x,39.31,z,w,.68,.39,'#dcc9aa:8');
  g.box(x,39.67,z,w+.038,.055,.43,'#ffcb72:2');
  bar([x-w*.48,39.701,z],[x+w*.48,39.701,z],.163,'#493124:4');
  hanging(x,39.705,z,w,1.45,50,0);
  // Upright fans fill the gaps between the trailing leaves. Pale folded
  // margins face the skylight, the deep green undersides face the walk.
  for(let j=-1;j<=1;j++)for(let k=0;k<7;k++){
   const a=k*2.39996+j*1.52+s*.89,c=cos(a),d=sin(a);
   const u=x+j*1.36,v=z+.075*sin(k*4.7),y=39.7;
   const h=1.04+.21*cos(3.6*j+s)-.089*k+.105*sin(k*2.21);
   const r=.39+.068*k+.09*cos(a*3),w=.117+.048*cos(k*3.27+j)**2;
   const reach=d>0?.59:1;
   const leaf=(l,rise,side,n)=>[u+r*l*c+w*side*d,y+rise,v+reach*(r*l*d-w*side*c),
    -n*c+side*.49*d,1,-n*d-side*.49*c];
   const foot=leaf(.05,0,0,2.3),ridge=leaf(.56,h*.81+.19,0,.47);
   const tip=leaf(1,h-.17,0,-.83);
   for(const side of [-1,1]){
    const edge=leaf(.61,h*.81+.106,side,.37);
    g.quad(ridge,foot,edge,tip,k===1?'#8cae30:6':side===1?'#396520:6':'#51852b:6');
   }
  }
  // Bronze shoes and matching light along the long open run of the landing.
  for(const i of [1,2,3,4,5,6,7]){
   const x=s*(4.73+1.371*i);
   for(const z of [-87.56,-90.84]){
    const v=.034;
    g.quad([x-v,39.18,z],[x+v,39.18,z],[x+v,39.956,z],[x-v,39.956,z],'#bd8949:2');
   }
  }
 }
 // Panoramic elevator with an openwork bronze cage.
 for(const y of [34,38.76,39,43.76,44,47.6])disk(-13,-94,y,1.68,.18,'#c5904e:2',12);
 disk(-13,-94,47.82,1.46,.14,'#ddeef6:1',12,1.56);
 for(let j=0;j<10;j++){
  const a=j*tau/10,b=(j+1)*tau/10;
  const v=[-13+1.6*cos(a),-94+1.6*sin(a)],w=[-13+1.6*cos(b),-94+1.6*sin(b)];
  g.box(v[0],40.99,v[1],.093,13.69,.093,'#7a491d:2',-a);
  const rail=(p,r)=>[-13+(p[0]+13)*r,-94+(p[1]+94)*r];
  for(const y of [34.96,37.44,39.33,41.9,43.9,46.92]){
   wall(rail(v,1.024),rail(w,1.024),y,y+.055,'#efcd8c:2');
  }
  if(j===0||j===3||j===5||j===8){
   const l=rail(v,.86);
   g.box(l[0],41,l[1],.085,13.8,.085,'#243443:2');
  }
  wall(rail(v,.84),rail(w,.84),39.41,39.63,'#38231a:2');
  wall(rail(v,.84),rail(w,.84),43.2,43.46,'#463023:2');
  wall(v,w,39.2,39.5,'gold');wall(v,w,43.5,43.6,'light');
  wall(v,w,34.25,34.93,'#ab6d2b:2');wall(v,w,46.98,47.56,'#ab6d2b:2');
  wall(v,w,34.94,35.03,'light');wall(v,w,46.88,46.96,'light');
 }
 g.solid(-13,41,-94,3.2,14,3.05,11,'Atrium elevator');
 // The brass compass rose under the mobile.
 ring(0,-105,34.025,4.55,.085,'brass',48);
 ring(0,-105,34.024,4.35,.037,bronze,48);
 // Neighbouring facets meet on the same radial edge, without overlapping.
 const waist=1.06*Math.tan(pi/16);
 for(let i=0;i<16;i++){
  const a=i*pi/8,c=cos(a),d=sin(a),r=i%2?1.6:i%4?3.45:4.42;
  const tip=[r*c,34.028,-105+r*d],o=[0,34.028,-105];
  for(const s of [-1,1])g.tri(o,tip,[1.06*c-s*waist*d,34.028,-105+1.06*d+s*waist*c],s>0?'#dda951:2':'#542e14:2');
 }
 // A single streaming school. Sweep an oval equator and nose shoulder
 // with shared smooth normals so every glass body carries a continuous glint.
 g.tag(5);
 const shades=['#008da8:9','#12b6d5:9','#d7e8ef:9','#047993:9','#0093b7:9','#e4cfa2:9','#32adbc:9'];
 for(let i=0;i<112;i++){
  const t=(i+.5)/112,theta=t*5.15-.34,h=i*2.39996;
  const r=.48+1.26*t,x=6.47*sin(theta)-2.46*t-1.23+r*cos(h),z=-109.5+13.9*t+r*sin(h*1.34);
  const y=38.61+10.04*t+sin(h)*(.44+1.08*t),size=.98+.46*sin(i*13.8)**2+.43*t;
  const dx=33.32*cos(theta)-2.46+3.1*sin(h),dz=13.9+2.54*cos(h);
  const len=Math.hypot(dx,dz),c=dx/len,d=dz/len;
  const climb=Math.min(.51,10.5/len)+.083*sin(h);
  const ca=1/Math.sqrt(1+climb*climb),sa=climb*ca;
  const fish=(u,v,w,nx,ny,nz)=>{
   const l=ca*u-sa*v,r=ca*nx-sa*ny;
   return [x+size*(c*l-d*w),y+size*(ca*v+sa*u),z+size*(d*l+c*w),
    c*r-d*nz,ca*ny+sa*nx,d*r+c*nz];
  };
  // Mouth, shoulders and belly share a curved spine. Each blown tail
  // catches the light at a different angle as the school changes course.
  const near=t>.68,n=near?6:4,m=shades[i%7],bend=.067*sin(h*1.77),roll=.23*cos(h);
  const head=fish(.517,.013,0,1,.035,0),tail=fish(-.377,.008,bend,-1,0,.12);
  const section=(j,u,v,w,nx,offset=0)=>{
   const a=j*tau/n+roll,l=cos(a),k=sin(a);
   return fish(u,.008+l*v,offset+k*w,nx,.82*l,k);
  };
  const first=section(0,.084,.138,.1,-.072);
  let a=first,u=section(0,.35,.094,.074,.38),q=near?section(0,-.278,.045,.036,-.24,bend*.58):null;
  const start=u,root=q;
  for(let j=1;j<=n;j++){
   const b=j===n?first:section(j,.084,.138,.1,-.072);
   const v=j===n?start:section(j,.35,.094,.074,.38);
   g.tri(head,u,v,m);g.quad(u,v,b,a,m);
   if(near){
    const r=j===n?root:section(j,-.278,.045,.036,-.24,bend*.58);
    g.quad(a,b,r,q,m);g.tri(q,r,tail,m);q=r;
   }else g.tri(a,b,tail,m);
   a=b;u=v;
  }
  // The swept fork is one ribbon, twisted away from the tail root.
  const notch=fish(-.491,.01,1.36*bend,-.19,.11,1);
  for(const s of [-1,1]){
   const knee=fish(-.458,.01+.086*s,1.22*bend+.016*s,.1,.16*s,1);
   const tip=fish(-.634,.015+.163*s,1.96*bend+.051*s,.18,.56*s,1);
   g.tri(tail,knee,notch,m);g.tri(knee,tip,notch,i%5?'#c2e3e8:2':'gold');
   if(near){
    // Swept pectoral and dark cobalt bead, set just outside the shoulder.
    g.tri(fish(.154,.011,.081*s,.18,-.4,s),fish(.095,-.041,.077*s,.1,-.5,s),
     fish(-.064,-.091,.157*s,-.11,-.83,s),'#b4e0ec:2');
    const eye=(u,v)=>fish(u,v,(.078-(u-.288)*.099)*s,.19,.15,s);
    g.quad(eye(.275,.023),eye(.307,.049),eye(.336,.023),eye(.307,-.002),'#153347:0');
   }
  }
  if(i%6===1){
   // Anchor the wire to the nearest glazing bar on the faceted roof.
   const pt=first;
   let best=Infinity,anchor;
   for(let j=0;j<roofBars.length;j+=2){
    const a=roofBars[j],b=roofBars[j+1],dx=b[0]-a[0],dz=b[2]-a[2];
    const u=pt[0]-a[0],v=pt[2]-a[2];
    const f=Math.max(0,Math.min(1,(u*dx+v*dz)/(dx*dx+dz*dz)));
    const dist=(u-f*dx)**2+(v-f*dz)**2;
    if(dist<best){
     best=dist;
     anchor=[a[0]+dx*f,a[1]+(b[1]-a[1])*f,a[2]+dz*f];
    }
   }
   g.quad(pt,[pt[0]+.011,pt[1],pt[2]],[anchor[0]+.011,anchor[1],anchor[2]],anchor,'#616979:0');
  }
 }
 g.tag(0);
 // The piano and its lid are one object, separate from the stepped dais.
 disk(0,-117,34,3.98,.085,'#8e531e:2',28);
 disk(0,-117,34.085,3.82,.08,'#ffbb68:5',28);
 disk(0,-117,34.165,3.72,.135,warm,28);
 g.solid(0,34.15,-117,6,.3,6);
 g.tag(6);
 // The long side of the concert grand faces the stairs. Keep its moving
 // parts in the same local frame so the bench travels with it in a list.
 {
  const yaw=-pi*11/30,c=cos(yaw),s=sin(yaw);
  const P=(x,h,z)=>[c*x+s*z,h,-117-s*x+c*z];
  const block=(x,h,z,w,t,d,m)=>g.box(...P(x,h,z),w,t,d,m,yaw);
  const ebony='#0b1017:9',pin='#d69e50:2',keys='#fff8e8:9';
  const curve=[[-1.05,1.29],[1.05,1.29],[1.05,.58],[1.015,.37],[.925,.2],
   [.724,-.049],[.605,-.302],[.54,-.731],[.504,-1.095],[.43,-1.375],[.272,-1.639],
   [.04,-1.814],[-.261,-1.889],[-.57,-1.858],[-.84,-1.719],[-.997,-1.47],[-1.05,-1.12]];
  const body=([x,z],h)=>P(x,h,z);
  // The lid swings about its straight bass-side hinge. A narrow gold
  // bevel catches light along its outside edge above the bronze plate.
  const cover=([x,z],h)=>P((x+1.05)*.882-1.05,35.427+(x+1.05)*.471+h,z);
  g.piano?.(P,curve,cover);
  for(let i=0;i<curve.length;i++){
   const a=curve[i],b=curve[(i+1)%curve.length];
   g.quad(body(a,35.04),body(b,35.04),body(b,35.378),body(a,35.378),ebony);
   g.quad(body(a,35.378),body(b,35.378),body(b,35.399),body(a,35.399),pin);
   g.tri(P(0,35.358,0),body(a,35.358),body(b,35.358),'#9c5921:2');
   g.tri(P(0,35.04,0),body(a,35.04),body(b,35.04),ebony);
   g.quad(cover(a,0),cover(b,0),cover(b,.051),cover(a,.051),'#24190f:9');
   g.tri(cover([0,0],0),cover(a,0),cover(b,0),ebony);
   g.tri(cover([0,0],.051),cover(a,.051),cover(b,.051),ebony);
  }
  // Fanned string courses and the three cast ribs of the harp.
  for(let i=0;i<26;i++){
   const t=i/25;
   bar(P(-.9+1.8*t,35.367,1.123),P(-.75+1.19*t,35.367,-1.52+1.21*t*t),.005,i<7?'#ee9952:2':'#f8d388:2');
  }
  for(const x of [-.72,.02,.7])bar(P(x,35.378,1.139),P(.6*x-.19,35.378,-1.29+.53*x),.037,'gold');
  g.tube(P(.69,35.36,.6),cover([.88,.74],0),.028,ebony,5,.02);
  for(const [x,z] of [[-.91,1.07],[.91,1.07],[-.34,-1.57]]){
   const [u,,v]=P(x,0,z);
   disk(u,v,34.3,.074,.105,pin,6,.081);
   disk(u,v,34.405,.078,.661,ebony,7,.115);
  }
  // Pedal lyre with three separate brass toes.
  for(const x of [-.144,.144])block(x,34.787,1.055,.048,.535,.084,ebony);
  block(0,34.518,1.055,.385,.075,.129,ebony);
  for(const x of [-.092,0,.092]){
   const tip=(w,z,h)=>P(x+w,h,z);
   g.quad(tip(-.026,1.115,34.52),tip(.026,1.115,34.52),tip(.036,1.332,34.48),tip(-.036,1.332,34.48),'gold');
   g.quad(tip(-.036,1.332,34.48),tip(.036,1.332,34.48),tip(.036,1.332,34.454),tip(-.036,1.332,34.454),pin);
  }
  block(0,35.085,1.44,2.1,.185,.36,ebony);
  block(0,35.205,1.44,1.96,.065,.34,keys);
  // A0 through C8. Leave the B–C and E–F seams clear.
  for(let i=0;i<51;i++){
   const x=-.98+(i+1)*1.96/52;
   bar(P(x,35.239,1.291),P(x,35.239,1.61),.0016,'#604c40:9');
   if(i%7===1||i%7===4)continue;
   const l=x-.011,r=x+.011;
   bar(P(x,35.265,1.29),P(x,35.265,1.465),.011,ebony);
   g.quad(P(l,35.237,1.465),P(r,35.237,1.465),P(r,35.265,1.465),P(l,35.265,1.465),ebony);
   for(const u of [l,r])g.quad(P(u,35.237,1.29),P(u,35.237,1.465),P(u,35.265,1.465),P(u,35.265,1.29),ebony);
  }
  block(0,34.82,2.23,1.23,.17,.55,'#241d1c:11');
  for(const x of [-.49,.49])for(const z of [2.045,2.415])block(x,34.54,z,.078,.48,.078,ebony);
 }
 g.tag(0);
 // Curved cocktail lounges with velvet upholstery and brass plinths.
 for(const s of [-1,1])for(const z of [-102,-114]){
  const x=s*(z===-102?10:11.6);
  disk(x,z,34,.31,.61,'brass',8,.11);disk(x,z,34.61,.87,.092,'ivory',12);
  disk(x,z,34.7,.13,.35,'gold',6,.24);
  ring(x,z,34.704,.867,.054,'brass',12);
  for(let j=0;j<9;j++){
   const u=x+.23*cos(j*2.4),v=z+.23*sin(j*2.4),y=35.15+.19*cos(3*j);
   g.tri([x,35.01,z],[u-.12,y,v],[u+.13,y+.1,v+.12],j%2?'leaf':'coral');
   g.tri([x,35.08,z],[u,y,v+.13],[u,y+.19,v-.13],j%3?'coral':'ivory');
  }
  g.solid(x,34.35,z,1.5,.7,1.5);
  for(const dir of [-1,1]){
   const color=dir>0?'#d74f33:11':'#fff1db:10';
   const pt=(t,r,h)=>[x+dir*s*cos(t)*r,34+h,z+sin(t)*r,dir*s*cos(t),0,sin(t)];
   for(let i=0;i<6;i++){
    const a=(i-3)*.31,b=a+.31;
    const section=[[1.56,.03],[1.56,.405],[1.65,.53],[2.19,.53],[2.29,1.01],[2.51,.97],[2.54,.028]];
    for(let j=0;j<6;j++){
     const l=section[j],u=section[j+1];
     g.quad(pt(a,l[0],l[1]),pt(b,l[0],l[1]),pt(b,u[0],u[1]),pt(a,u[0],u[1]),color);
    }
    g.quad(pt(a,2.542,.002),pt(b,2.542,.002),pt(b,2.542,.10),pt(a,2.542,.10),'#946022:2');
    if(i===0||i===5){
     const t=i===0?a:b;
     for(let j=1;j<6;j++)g.tri(pt(t,2.54,.028),pt(t,section[j-1][0],section[j-1][1]),pt(t,section[j][0],section[j][1]),color);
    }
   }
   g.solid(x+dir*s*1.84,34.47,z,1.15,.94,3.45);
  }
 }
 // Small flowering plumerias in flared porcelain tubs.
 for(const s of [-1,1])for(const z of [-108,-120]){
  const x=s*(z===-108?12.4:8.4);
  disk(x,z,34,1.28,1.03,'ivory',12,1.51);disk(x,z,35.03,1.52,.09,'brass',12);
  disk(x,z,35.12,1.38,.04,'#493124:4',12);
  // Tussocks soften the plinths and catch narrow highlights from above.
  for(let i=0;i<28;i++){
   const a=i*2.39996+x,c=cos(a),d=sin(a),r=.72+.49*sin(i*1.9)**2;
   const ox=x+r*c,oz=z+r*d;
   const tip=[ox+c*.28,35.33+.25*cos(i*2.1)**2,oz+d*.28];
   const root=[ox-c*.35,35.15,oz-d*.35];
   for(const t of [-1,1])g.tri(root,[ox+d*t*.17,35.35,oz-c*t*.17],tip,i%7===0?'#a2bf37:6':i%3?'#456722:6':'#759332:6');
  }
  g.solid(x,34.65,z,2.6,1.3,2.6);
  // Three tapering limbs fork into nine rosettes. The crown opens toward
  // the windows on each tree, with shorter upright shoots on the inside.
  const phase=x*.63+z*.39,wood='#765136:4',fork=[x+.13*s,36.39,z+.08];
  g.tube([x,35.13,z],fork,.24,wood,7,.17);
  const greens=['#739535:6','#567e2e:6','#4f772b:6','#3e6923:6','#376323:6','#284e20:6'];
  for(let j=0;j<3;j++){
   const heading=phase+j*tau/3;
   const joint=[fork[0]+.93*cos(heading),37.65+.29*sin(j+phase),fork[2]+.93*sin(heading)];
   g.tube(fork,joint,.145,wood,5,.092);
   for(let l=-1;l<=1;l++){
    const f=phase+j*4.37+l*2.14,a=heading+l*.68+.11*sin(f);
    const r=(l===0?1.04:2.15)+.29*cos(1.7*f);
    const u=x+r*cos(a),v=z+r*sin(a),y=39.41-.36*r+.33*cos(f)+.14*sin(x);
    const shoot=[u,y,v];
    g.tube(joint,shoot,.082,wood,3,.037);
    // Curled lanceolate leaves. Two cross-sections carry the twist of the
    // blade, with a rounded shoulder and a narrow drooping outer end.
    for(let k=0;k<13;k++){
     const b=a+k*2.39996+.36*sin(f+k),c=cos(b),d=sin(b);
     const L=.9+.53*sin(2.78*k+f)**2,half=.147+.07*cos(4*b)**2;
     const rise=.82-.108*k+.18*sin(k*1.72+f),bow=.31+.13*cos(f+k);
     const twist=.37*sin(3.47*k+f),curve=.19*cos(k+f*2);
     const blade=(t,w)=>{
      const cross=w*half+curve*t*t,tilt=-(rise+4*bow*(1-2*t))/L;
      const roll=.52*w-twist*t;
      return [u+t*L*c-cross*d,y+t*rise+4*bow*t*(1-t)+w*half*twist*t,v+t*L*d+cross*c,
        tilt*c-roll*d,1,tilt*d+roll*c];
     };
     const p=blade(.32,-.76),q=blade(.32,.76),h=blade(.71,-1),i=blade(.71,1);
     const tint=greens[Math.min(5,Math.floor((k+1.6+1.55*cos(k+f))*.39))];
     g.tri(blade(0,0),p,q,tint);
     g.quad(p,h,i,q,tint);
     g.tri(h,blade(1,0),i,tint);
     if(k!==0)continue;
     // A pinwheel of cream petals stands just above the first leaf.
     const bud=blade(.71,0),angle=.54+.23*sin(f),size=.21+.057*sin(f*4);
     const petal=(t,bend,R)=>{
      const X=R*cos(t),Z=R*sin(t);
      return [bud[0]+X,bud[1]+bend*cos(angle)-Z*sin(angle),bud[2]+bend*sin(angle)+Z*cos(angle)];
     };
     for(let n=0;n<5;n++){
      const t=f+n*tau/5;
      g.quad(bud,petal(t-.56,.046,size*.73),petal(t-.13,.092,size),petal(t+.52,.059,size*.72),
       n%2?'#fff0ca:5':'#fff9e2:9');
     }
    }
   }
  }
 }

 // Banks of cream leather dining chairs along the seaward windows and gallery.
 // The shell curves in one continuous line from the seat to its rolled back.
 function setting(x,z,h,yaw){
  const c=cos(yaw),d=sin(yaw);
  const at=(u,v,w)=>[x+c*u-d*w,h+v,z+c*w+d*u];
  const table=(a,r,y)=>at(r*cos(a),y,r*sin(a));
  for(let k=0;k<10;k++){
   const a=tau*k/10,b=tau*(k+1)/10;
   if(k>0&&k<9)g.tri(table(0,.53,.74),table(a,.53,.74),table(b,.53,.74),'stone');
   g.quad(table(a,.53,.74),table(b,.53,.74),table(b,.5,.66),table(a,.5,.66),'gold');
  }
  g.tube(at(0,0,0),at(0,.67,0),.185,'brass',5,.078);
  for(const s of [-1,1]){
   const seat=(a,r,y)=>{
    const p=at(s*(1+.41*r*cos(a)),y,.42*r*sin(a));
    return [p[0],p[1],p[2],c*s*cos(a)-d*sin(a),.16,c*sin(a)+d*s*cos(a)];
   };
   for(let k=0;k<6;k++){
    const a=(k-3)*pi/3,b=a+pi/3;
    g.tri(at(s,.48,0),seat(a,1,.48),seat(b,1,.48),'fabric');
    g.quad(seat(a,1,.48),seat(b,1,.48),seat(b,.7,0),seat(a,.7,0),'#e4c8a6:11');
    if(k>0&&k<5)g.quad(seat(a,1,.48),seat(b,1,.48),seat(b,1.13,.98),seat(a,1.13,.98),'fabric');
   }
   g.solid(x+c*s,h+.44,z+d*s,.69,.88,.69);
  }
  g.solid(x,h+.37,z,.89,.74,.89);
 }
 for(const s of [-1,1]){
  for(const i of [0,1,2]){
   const a=.24+.34*i;
   setting(s*19.3*sin(a),-104-23.35*cos(a),34,s*a);
  }
  for(const y of [39,44])setting(s*19.3,-103.5,y,pi/2);
 }
 // Sculptural bird-of-paradise leaves at the stairhead. The brushed collar,
 // ceramic body and the soils are visible even when seen from the top deck.
 for(const s of [-1,1])for(const z of [-80.08,-92.6]){
  const h=z<-90?34:44,x=s*(h===34?7.16:9.98);
  const base=h;
  const rise=h===34?1.06:.83;
  disk(x,z,base,.67,rise,'stone',10,.93);
  disk(x,z,base+rise,.95,.14,'brass',10);
  const soil=i=>[x+.85*cos(tau*i/10),base+rise+.146,z+.85*sin(tau*i/10)];
  for(let i=1;i<9;i++)g.tri(soil(0),soil(i+1),soil(i),'#493124:4');
  g.solid(x,base+rise*.5,z,1.48,rise,1.48);
  for(let k=0;k<19;k++){
   const a=k*2.399+s,c=cos(a),d=sin(a),r=.60+.346*sin(k*.32)**2;
   const q=base+rise+.14,top=q+1.72-.052*k,b=[x+.14*c,q,z+.14*d];
   const m=[x+r*.6*c,top,z+r*.6*d],end=[x+r*c,top-.52-.13*cos(k),z+r*d];
   for(const t of [-1,1]){
    const e=[m[0]-.19*t*d,top-.13,m[2]+.19*t*c];
    g.quad(m,b,e,end,k%7===0?'coral':(k+t)%3?'leaf':'leaf2');
   }
  }
 }
}
