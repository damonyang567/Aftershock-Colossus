import {lip,railEnds} from './balcony.js';
import {wingGlass} from './hull.js';
import {slideGlass} from './slides.js';
import {windscreen} from './windscreen.js';

// One optical sheet in each opening of the ship.
export function panes(){
 // Fill the upload directly. The current hull has 1,238 panes.
 // Grow for new openings and trim any unused corners before upload.
 const pi=Math.PI;
 let v=new Float32Array(1238*16),used=0;
 function sheet(a,b,c,d,kind){
  if(used===v.length){
   const more=new Float32Array(v.length+256*16);more.set(v);v=more;
  }
  // The flume supplies a smooth normal at each corner of the clear
  // acrylic. Preserve it in the existing fourth word, with no extra fetch.
  for(const q of [a,b,c,d]){
   let code=kind;
   if(kind===5){
    const r=63/Math.hypot(q[3],q[4],q[5]);
    code=2097152+(64+Math.round(r*q[3]))+128*(64+Math.round(r*q[4]))+16384*(64+Math.round(r*q[5]));
   }
   v[used++]=q[0];v[used++]=q[1];v[used++]=q[2];v[used++]=code;
  }
 }
 function wall(a,b,lo,hi,kind){
  sheet([a[0],lo,a[1]],[b[0],lo,b[1]],[a[0],hi,a[1]],[b[0],hi,b[1]],kind);
 }
 // The atrium ribs alternate by half a bay as they converge on the crown.
 const rim=[];
 for(let i=0;i<=16;i++)rim.push([-22*Math.cos(i*pi/16),-104-26*Math.sin(i*pi/16)]);
 for(const sign of [1,-1]){
  const side=[[22,-99],[22,-94],[22,-90],[22,-85],[22,-81],[19.6,-75.4],[14,-73],[5,-73]];
  if(sign<0)side.reverse();
  for(const q of side)rim.push([sign*q[0],q[1]]);
 }
 function node(i,k){
  const a=rim[i%rim.length],b=rim[(i+1)%rim.length],t=k%2*.5;
  const u=k*pi/14,r=Math.cos(u);
  return [(a[0]+(b[0]-a[0])*t)*r,48.64+9.36*Math.sin(u),-101.5+(a[1]+(b[1]-a[1])*t+101.5)*r];
 }
 for(let i=0;i<rim.length;i++){
  const a=rim[i],b=rim[(i+1)%rim.length],z=(a[1]+b[1])*.5;
  if(z<=-81&&z!==-92)wall(a,b,34.8,47.67,1);
  for(let k=0;k<7;k++){
   const j=i+k%2;
   sheet(node(i,k),node(i+1,k),node(j,k+1),node(j+1,k+1),2);
  }
 }
 // Recessed step lights and both central bridge landings remain clear.
 for(const sign of [-1,1]){
  const stair=(i,h)=>[sign*(4.5+1.5*(i/40)**3),44-.25*i+h,-81-.41*i];
  for(let j=0;j<10;j++){
   if(j===4||j===5)continue;
   const a=j*4,b=a+4;
   sheet(stair(a,.22),stair(b,.22),stair(a,.942),stair(b,.942),0);
  }
  for(const z of [-87.56,-90.84])wall([sign*4.73,z],[sign*(z===-87.56?15.38:15.75),z],39.055,39.942,0);
  for(const y of [39,44])for(let i=0;i<lip.length-1;i++){
   const [a,b]=railEnds(y,i);
   wall([sign*a[0],a[1]],[sign*b[0],b[1]],y+.055,y+.942,0);
  }
 }
 // Forward-raked wheelhouse windows, each in its own swept reveal.
 for(let i=-4;i<4;i++){
  sheet(windscreen(i,.839),windscreen(i+1,.839),windscreen(i,3.55),windscreen(i+1,3.55),3);
 }
 function rail(x,z,X,Z,n,kind=0){
  const at=i=>[x+(X-x)*i/n,z+(Z-z)*i/n];
  for(let i=0;i<n;i++)wall(at(i+.018),at(i+.982),44.234,45.014,kind);
 }
 for(const sign of [-1,1]){
  const x=sign*27.55;
  rail(x,-73,x,-39,13);
  rail(x,49,x,173.58,46);
  if(sign<0)rail(x,-39,x,49,32);
  else {
   rail(x,-39,x,-14,9);rail(x,-14,x,-7,3,4);rail(x,-7,x,49,20);
  }
  rail(-19+sign*3.061,-65,-19+sign*3.061,-46.91,7);
 }
 rail(-27.55,173.58,27.55,173.58,21);
 rail(-22.06,-46.91,-15.94,-46.91,3);
 for(let j=0;j<5;j++){
  const z=-24.42+1.92*j;
  wall([17.55,z+.06],[17.55,z+1.86],44.196,44.97,0);
 }
 // Clear glass between the ten brass uprights of the lift.
 for(let k=0;k<10;k++){
  const point=i=>[-13+1.6*Math.cos(i*pi*.2),-94+1.6*Math.sin(i*pi*.2)];
  wall(point(k),point(k+1),34.2,47.6,6);
 }
 // Bronze laminate follows the port salon's actual steel crossbars.
 const levels=[16.11,17,20,23.98,27.95];
 for(let k=1;k<levels.length;k++)for(let z=-24;z<24;z+=4)
  wall([-25.9,z],[-25.9,z+4],levels[k-1],levels[k],7);
 wingGlass(sheet);
 slideGlass(sheet,5);
 return used===v.length?v:v.slice(0,used);
}
