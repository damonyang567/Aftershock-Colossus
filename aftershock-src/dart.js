import {lathe} from './games/tube.js';

// Append one Longshot to the regular projectile profile. Tool updates
// draw it in seven consecutive 2,016-vertex pages. The last page has
// a degenerate tail and is never sampled by a standard round.
export function longProfile(mesh,offset){
 let cursor=offset;
 function add(x,y,z,nx,ny,nz,paint,edge,part=0){
  mesh[cursor++]=x;mesh[cursor++]=y;mesh[cursor++]=z;mesh[cursor++]=paint+part*16;
  mesh[cursor++]=nx;mesh[cursor++]=ny;mesh[cursor++]=nz;mesh[cursor++]=edge;
 }
 const {turn,block}=lathe({vertex(x,y,z,nx,ny,nz,p,e,part){add(x,y,z+.5,nx,ny,nz,p,e,part);}},true);
 // The shell, fuze collar and exit bell share a profile. Bands replace
 // sections of the turned skin so that no marking can overlap a face.
 turn(0,0,[[0,0,13],[.018,.034,13],[.067,.067,13],[.093,.077,3],[.111,.081,4],
  [.224,.123,4],[.315,.147,4],[.39,.157,2],[.4,.157,3],[.407,.162,5],
  [.462,.162,1],[.478,.162,4],[.646,.162,3],[.65,.155,1],[.66,.155,3],[.665,.163,4],
  [1.076,.163,3],[1.084,.16,1],[1.098,.16,3],[1.105,.163,4],
  [1.243,.163,6],[1.37,.163,4],[1.391,.163,6],[1.42,.163,3],[1.425,.167,1],
  [1.445,.167,3],[1.454,.162,1],[1.678,.162,3],[1.697,.151,3],[1.733,.147,1],
  [1.741,.14,3],[1.776,.14,1],[1.782,.131,3],[1.797,.131,1],[1.849,.119,9],
  [1.883,.12,3],[1.96,.145,3],[1.97,.147,1],[1.996,.147,3],[2.007,.138,9],
  [2.007,.124,8],[1.978,.116,8],[1.88,.077,8],[1.87,0]],1,32);
 function panel(a,b,c,d,id,part){
  const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],u=c[0]-a[0],v=c[1]-a[1],w=c[2]-a[2];
  let nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u;
  const h=-1/Math.max(.0000001,Math.hypot(nx,ny,nz));nx*=h;ny*=h;nz*=h;
  for(const q of [a,b,c,c,b,d])add(q[0],q[1],q[2],nx,ny,nz,id,q[3],part);
 }
 // Each span is lofted from a succession of airfoil sections, with
 // a rolled leading edge, distinct spar, hinge line and a sharp flap.
 function wing(angle,sections,part){
  const u=Math.cos(angle),v=Math.sin(angle);
  const profile=[[0,0,.72],[.045,.54,.21],[.28,1,0],[.757,.54,0],[.765,.43,.21],[.783,.51,0],
   [1,.09,.48],[1,-.09,.48],[.783,-.51,0],[.765,-.43,.21],[.757,-.54,0],[.28,-1,0],[.045,-.54,.21]];
  let prev,coat;
  for(const [span,start,chord,thick,rise,id] of sections){
   const row=profile.map(([k,b,e])=>{
    const h=rise+b*thick;
    return [u*span-v*h,v*span+u*h,start+k*chord,e];
   });
   if(prev){
    for(let j=0;j<row.length;j++){
     const k=(j+1)%row.length;
     const ink=j===4||j===8?1:j===6?3:j===0||j===12?3:coat;
     panel(prev[j],row[j],prev[k],row[k],ink,part);
    }
   }
   prev=row;coat=id;
  }
  // Close the end rib. The root is embedded in the fuselage.
  for(let j=0;j<6;j++)panel(prev[j],prev[j+1],prev[(13-j)%13],prev[12-j],coat,part);
 }
 for(const sign of [-1,1]){
  const angle=sign>0?0:Math.PI;
  wing(angle,[[.121,.7,.505,.041,.022*sign,3],[.206,.747,.472,.039,.022*sign,4],
  [.57,1.018,.316,.027,.026*sign,4],[.623,1.062,.286,.024,.029*sign,1],
  [.659,1.094,.267,.023,.032*sign,4],[.687,1.13,.243,.022,.033*sign,6],
  [.828,1.266,.151,.014,.057*sign,6],[.855,1.304,.104,.01,.066*sign,3]],1);
  turn(sign*.134,.034,[[.619,0,1],[.691,.039,3],[.721,.043,1],[.973,.038,1],[1.094,.012,3],[1.096,0]],3,10);
  // The telemetry strip terminates at a shrouded beacon.
  block(sign*.077,.135,1.139,.024,.03,.42,1,.25);
  block(sign*.077,.152,1.286,.014,.007,.072,7);
 }
 for(let i=0;i<4;i++){
  const a=Math.PI*(i*.5+.25);
  wing(a,[[.112,1.426,.327,.029,0,1],[.204,1.506,.266,.021,0,4],
  [.33,1.636,.183,.015,0,6],[.398,1.703,.139,.011,0,6],[.417,1.733,.105,.009,0,3]],2);
  const x=Math.cos(a)*.144,y=Math.sin(a)*.144;
  turn(x,y,[[1.31,0,3],[1.396,.032,1],[1.727,.032,3],[1.787,.022,1],[1.791,0]],3,10);
 }
 for(let j=0;j<12;j++){
  const a=j*Math.PI/6;
  turn(Math.cos(a)*.139,Math.sin(a)*.139,[[1.739,.01,3],[1.774,.01,1],[1.776,0]],3,6);
 }
 return cursor;
}
