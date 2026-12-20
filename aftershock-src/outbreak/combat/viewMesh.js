import {stock} from './viewStock.js';
import {lathe} from '../../games/tube.js';

// One immutable local mesh. Codes select the frame, joint and finish.
// Armour, uniforms and flashes stay out of the physical world.
export const layout={obAxis:"float32x3",obTint:"float32x3",obPart:"float32x3"};
const steel=[.046,.056,.061],rubber=[.009,.011,.012],leather=[.027,.022,.017],cloth=[.047,.056,.041];
const copper=[.405,.165,.052],satin=[.183,.205,.204],teal=[.009,.127,.116],lamp=[0,0,0];
export function buildView(m){
 const {xyz,rows,corners}=stock();
 function emit(x,y,z,nx,ny,nz,paint,frame,part,finish){
  m.vertex(.5*x,.5*y,.5*z,nx,ny,nz,paint[0],paint[1],paint[2],frame,part,finish);
 }
 for(let i=0;i<corners.length;i++){
  const row=3*corners[i],v=3*rows[row],n=3*rows[row+1],c=3*rows[row+2];
  const p=i>=7770,j=p?i-7770:i;
  // Register the exported grip origin to cameraLayer's pupil, muzzle and magazine.
  const scale=p?1.07:1.18,x=xyz[v]*scale,y=xyz[v+1]*scale-(p?.079:.075);
  const z=xyz[v+2]*scale-(p?.093:.131);
  const mag=p?(j>=4164&&j<4338||j>=4452):j>=7566;
  // The two charging bars travel with the bolt, not the fixed guide rails.
  const slide=p?(j>=1356&&j<3936):(j>=5298&&j<5322||j>=7434&&j<7530);
  const coat=p?(j>=1356&&j<1692||j>=1884&&j<2550||j>=2604&&j<3354):
   (j>=186&&j<258||j>=3186&&j<4086||j>=4302&&j<5160||j>=5484&&j<6306);
  const glow=p?(j>=3444&&j<3492||j>=4452):j>=7758;
  m.vertex(x*.5,y*.5,z*.5,xyz[n],xyz[n+1],xyz[n+2],xyz[c],xyz[c+1],xyz[c+2],
    +p,mag?1:slide?2:0,glow?2:coat?1:0);
 }
 // Outbreak props.js. Inlaid metal follows the back of the arched
 // sight and the split lozenge on the moving slide. All units are mm.
 function stroke(frame,x,y,z,u,v,width,ink,finish=0){
  const d=.5*width/Math.hypot(u-x,v-y),dx=(v-y)*d,dy=(x-u)*d;
  for(const j of [0,1,2,2,1,3]){
   const s=j&1?1:-1;
   emit(((j&2?u:x)+s*dx)*.001,((j&2?v:y)+s*dy)*.001,z*.001,0,0,1,ink,frame,frame===1?2:0,finish);
  }
 }
 for(const s of [-1,1]){
  const arc=[[45,126],[44,137],[41,146],[36,153],[29,158],[20,160.5],[9,162]];
  for(let i=1;i<arc.length;i++){
   const [x,y]=arc[i-1],[u,v]=arc[i];
   stroke(0,s*x,y,-185.6,s*u,v,1.15,i<3?copper:satin);
  }
  stroke(0,s*45,109,-185.5,s*45,124,2.65,copper);
  for(let i=0;i<3;i++)stroke(0,s*43,106-i*3,-185.5,s*(47-i),106-i*3,1.1,satin);
  stroke(1,s*1.2,21,-11.5,s*7.4,32,2.1,copper);
  // Recessed rear dots, separate from the brighter front post.
  const pin=lathe({vertex(x,y,z,nx,ny,nz){
   emit(x,y,z+.5,nx,ny,nz,satin,1,2,5);
  }},true);
  pin.turn(s*.024,.074,[[-.039,.00335],[-.0387,0]],0,10);
 }
 stroke(0,-17,91,-166.5,-10,91,2.6,steel,2);
 // A tapered, six-sided Gale vane has a metal shoulder and a narrow
 // light inset. Reserve zero paint for that inset on these gated faces.
 // The back is embedded in the handguard. Spend the saved faces on sights
 // and the Comet's rear power cell instead of hidden pad bevels.
 const profile=[[-1,-.56],[-.72,-1],[.83,-1],[1,.42],[.70,1],[-.84,1]];
 for(const frame of [0,1])for(let i=0;i<7;i++)for(const side of [-1,1]){
  const x=frame?.041:.039,y=frame?.027:.012,z=(frame?-.245:-.52)+i*(frame?.017:.029);
  const h=(frame?.021:.035)*(.72+.28*Math.sin((i+.5)*Math.PI/7)),d=frame?.006:.01;
  function point(t,u,offset,ink,ny=0,nz=0){
   const nx=(ny||nz) ? .24 : 1,len=Math.hypot(nx,ny,nz);
   emit(side*(x+offset),y+t*h,z+u*d-.24*t*h,side*nx/len,ny/len,nz/len,ink,frame,frame?2:0,10+i);
  }
  for(let j=0;j<6;j++){
   const a=profile[j],b=profile[(j+1)%6];
   const dy=(b[0]-a[0])*h,dz=(b[1]-a[1])*d-.24*dy,len=Math.hypot(dy,dz);
   for(const k of [0,1,2,2,1,3]){
    const p=k&1?b:a;
    point(p[0],p[1],k&2?.006:-.006,j===2?copper:rubber,dz/len,-dy/len);
   }
   if(j>0&&j<5)for(const p of [profile[0],a,b])point(p[0],p[1],.006,steel);
  }
  for(const k of [0,1,2,2,1,3])point(k&1?.66:-.66,k&2?.33:-.33,.0064,lamp);
 }
 // Turn the emitter rings, sword hilt and brass around their bore axes.
 function tool(frame,part){
  return {vertex(x,y,z,nx,ny,nz,finish){
   const paint=finish===0?rubber:finish===6?copper:finish===7?teal:steel;
   emit(x,y,z+.5,nx,ny,nz,paint,frame,part,finish===6?0:finish===7?1:finish===8?6:finish);
  }};
 }
 const comet=lathe(tool(3,0),true);
 comet.turn(0,.025,[[-.381,.014,2],[-.376,.039,6],[-.362,.042,0],[-.352,.038,2],
  [-.345,.039,1],[-.332,.04,2],[-.325,.041,1],[-.312,.042,2],[-.305,.043,6],[-.29,.047],[-.28,.038]],7,18);
 // energyView.js porthole. A copper lip surrounds the radiating cell,
 // below the open channel between the two irons.
 comet.turn(0,.015,[[-.083,.054],[-.058,.060],[-.020,.054],[.016,.048,0],[.024,.045,6],
  [.029,.040,6],[.028,.035,2],[.029,.032,0],[.026,.028,8],[.038,.016,8],[.041,0]],7,24);
 for(let j=-5;j<=5;j++){
  const a=.447*j,x=Math.sin(a),y=Math.cos(a),r=j%3?38:36;
  stroke(3,x*r,15+y*r,29.3,x*40.6,15+y*40.6,j%3?1.6:2.8,satin,j%3?0:2);
 }
 const sword=lathe(tool(2,0),true);
 sword.turn(0,-.029,[[-.123,0],[-.121,.051],[-.116,.059],[-.108,.059],[-.105,.023],[.121,.023],[.124,.026],[.129,0]],1,24);
 for(let i=0;i<11;i++){
  const z=-.093+i*.02;
  sword.turn(0,-.029,[[z-.01,.022],[z,.026],[z+.01,.022]],i%3?0:2,12);
 }
 // Sample the donor Tideglass cutting edge and form its spine and bevels.
 function section(t,k){
  const y=-.029+.04*t*t+.026*t**15,z=-.099-.76*t;
  const f=1-.96*t**24;
  return [[0,y,z],[.004*f,y+.013*f,z],[.002*f,y+.031*f,z],[-.002*f,y+.031*f,z],[-.004*f,y+.013*f,z]][k];
 }
 for(let i=0;i<32;i++)for(let j=0;j<5;j++){
  const u=section(i/32,j),v=section(i/32,(j+1)%5),a=v[1]-u[1],b=u[0]-v[0],d=Math.hypot(a,b);
  for(const k of [0,1,2,2,1,3]){
   const p=section((i+(k>>1))/32,(j+(k&1))%5);
   emit(...p,a/d,b/d,0,[.13,.18,.22],2,0,j===0||j===4?2:1);
  }
 }
 // Elliptical sections around each knuckle and wrist use the same construction
 // as games/tube.js. The support hand travels separately with the magazine.
 function glove(part,knots,colour,sides=12){
  let last;
  for(let j=0;j<knots.length;j++){
   const [x,y,z,w,h]=knots[j],row=[];
   for(let i=0;i<=sides;i++){
    const a=i*Math.PI*2/sides,c=Math.cos(a),s=Math.sin(a);
    const u=knots[Math.max(0,j-1)],v=knots[Math.min(knots.length-1,j+1)];
    const nx=c/w,ny=s/h,nz=-(nx*(v[0]-u[0]+c*(v[3]-u[3]))+ny*(v[1]-u[1]+s*(v[4]-u[4])))/(v[2]-u[2]);
    const len=Math.hypot(nx,ny,nz);
    row.push([x+c*w,y+s*h,z,nx/len,ny/len,nz/len]);
    if(j&&i)for(const q of [last[i-1],last[i],row[i-1],row[i-1],last[i],row[i]])
     emit(...q,colour,4,part,3);
   }
   last=row;
  }
 }
 for(const side of [1,-1]){
  const part=side===1?4:3;
  glove(part,[[0,0,-.051,.022,.032],[0,0,-.036,.044,.049],[0,-.004,.007,.056,.061],
   [.011*side,-.012,.047,.054,.054],[.025*side,-.021,.068,.041,.047]],leather);
  glove(part,[[.021*side,-.017,.051,.045,.048],[.026*side,-.024,.067,.053,.052],
   [.037*side,-.035,.081,.052,.054],[.046*side,-.039,.088,.046,.045]],rubber);
  glove(part,[[.031*side,-.031,.07,.046,.045],[.048*side,-.045,.095,.061,.06],
   [.056*side,-.051,.105,.057,.057],[.064*side,-.058,.11,.063,.061],
   [.193*side,-.216,.304,.091,.084],[.235*side,-.283,.42,.092,.089]],cloth);
  for(let i=0;i<4;i++){
   const y=.033-i*.024;
   glove(part,[[-.031*side,y,-.067,.006,.009],[-.009*side,y,-.062,.029,.013],
    [.02*side,y,-.044,.029,.013],[.036*side,y,-.014,.016,.012],[.041*side,y,.008,.009,.008]],leather,8);
  }
  glove(part,[[-.031*side,.034,-.064,.008,.012],[-.039*side,.033,-.019,.016,.018],
    [-.024*side,.018,.022,.022,.024],[.011*side,-.003,.039,.024,.023]],rubber,10);
 }
 // props.js casing. Turn the primer, extractor groove, shoulder and
 // blackened mouth as one continuous shell around the donor's Y axis.
 const brass=[.738,.397,.065],rim=[.546,.27,.054],groove=[.153,.063,.015];
 lathe({vertex(x,y,z,nx,ny,nz,ink){
  emit(x,y,z+.5,nx,ny,nz,ink,5,5,4);
 }},true).turn(0,0,[[-.0244,0,[.753,.462,.133]],[-.024,.005,rim],[-.024,.009,rim],
  [-.021,.009,groove],[-.021,.007,groove],[-.018,.007,groove],[-.018,.009],
  [.013,.0085,[.451,.209,.032]],[.017,.0065],[.024,.0065],[.024,.0056,[.017,.01,.004]],
  [.0244,0]],brass,8,1);
}
