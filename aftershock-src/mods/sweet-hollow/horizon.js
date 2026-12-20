// Outside the playable lots. Coordinates are metres, +X east, +Z south.
// One foliage run here describes the bounds of a whole crown. The skyline
// packet sends these to the same cutout, light and reflection passes as leaves.
import {pen,cylinder} from '../../solid/kit.js';
import {cell,S,subtract} from '../../solid/runs.js';
import {sequence} from '../../solid/matter.js';
import {sine,cosine} from '../../solid/scalar.js';

const grade=.15,centre=5;
const bend=t=>3.125+t*(.25+.00086*t);
function ground(d){
 // Meet the four edges of the destructible sod without a second sheet
 // beneath it. Carry the west road round the bend until it disappears.
 d(-300,-.5,-300,300,grade,-60,3);
 d(-300,-.5,60,300,grade,300,3);
 d(75,-.5,-60,300,grade,60,3);
 // Match both the centre and tangent of the last stretch of playable
 // asphalt. Use shorter chords where the walk is still close to the eye.
 for(let t=0;t<108;){
  const next=Math.min(108,t+(t<18?.375:t<48?.75:1.5));
  const x=-65-next,X=-65-t,z=cell(bend(t===0?0:(t+next)*.5))*S;
  d(x,-.5,-60,X,grade,z-9.625,3);
  d(x,-.5,z-9.625,X,grade,z-8,21);
  d(x,-.5,z-8,X,grade,z-6,3);
  d(x,-.5,z-6,X,0,z+6,4);
  d(x,-.5,z+6,X,grade,z+8,3);
  d(x,-.5,z+8,X,grade,z+9.625,21);
  d(x,-.5,z+9.625,X,grade,60,3);
  t=next;
 }
 d(-300,-.5,-60,-173,grade,60,3);
}

// A few groups of houses on the next street. Stations run along each
// side of the court, in the local X of pen(). Keep a dip in the trees
// in front of them, so mostly the slate, hips and chimney pots show.
const streets=[
 [-108,-88,-24,39,58,112],
 [-103,-49,-28,54,74,117],
 [-115,-53,-34,18,84,104],
 [-103,-82,-17,63,86]
];
function roof(d,u,r){
 const z=146+5*r(),w=6.1+r()*1.8,b=4.7+r()*1.3,y=5.9+1.8*r();
 const tile=r()<.63?43:r()<.6?13:40,hip=r()<.44,end=r()<.36;
 const rise=2.85+1.38*r(),steps=16;
 const siding=r()<.5?27:51,front=z-b+.44;
 d(u-w+.44,grade,front,u+w-.44,y,z+b-.44,siding);
 // Blue-grey sash and a light sill in the shadow of the eaves.
 for(const k of [-1,0,1]){
  const x=u+k*w*.58;
  d(x-.71,y-2.31,front-.14,x+.71,y-.58,front,33);
  d(x-.81,y-2.45,front-.23,x+.81,y-2.31,front,41);
  d(x-.71,y-1.5,front-.18,x+.71,y-1.4,front-.14,41);
 }
 d(u-w,y,z-b,u+w,y+.19,z+b,41);
 for(let i=0;i<steps;i++){
  const t=i/steps,h=y+.19+rise*t;
  const a=w-t*(end?w-.36:hip?b*.72:0),c=b-t*(end?0:b-.36);
  const top=h+rise/steps;
  if(end){
   d(u-a,h,z-c,u-a+.46,top,z+c,tile);
   d(u+a-.46,h,z-c,u+a,top,z+c,tile);
   d(u-a+.46,h,front,u+a-.46,top,z+c-.44,siding);
  }else d(u-a,h,z-c,u+a,top,z+c,tile);
 }
 const cap=y+.19+rise,pot=cap+1.05+r()*.88;
 const x=u+(end?0:(r()<.5?-1:1)*1.5),v=z+(end?2:0);
 d(x-.49,cap,v-.39,x+.49,pot,v+.39,26);
 d(x-.59,pot,v-.49,x+.59,pot+.18,v+.49,20);
 // Irregular garden trees screen most of the walls on the uphill lots.
 for(const k of [-1,0,1]){
  const a=u+k*5.6;
  d(a-2.75,grade,134.5,a+2.75,y-1.8+3.7*r(),139.8,r()<.25?42:14);
 }
}

// Four splayed legs and a central riser carry a pale steel tank.
// The lower bowl, rolled lip, blue belt and shallow cap share end planes.
function waterTower(d){
 const x=269,z=-31;
 for(let i=0;i<12;i++){
  const y=grade+(29.5-grade)*i/12,Y=grade+(29.5-grade)*(i+1)/12;
  const a=4.95-i*.19;
  for(const hand of [-1,1])for(const side of [-1,1]){
   const u=x+hand*a,v=z+side*a;
   d(u-.27,y,v-.27,u+.27,Y,v+.27,36);
  }
  if(i===4||i===8)for(const k of [-1,1]){
   const u=x+k*a,v=z+k*a;
   d(u-.12,y,z-a+.27,u+.12,y+.24,z+a-.27,36);
   d(x-a+.27,y,v-.12,x+a-.27,y+.24,v+.12,36);
  }
  // Diagonal ties between the two pairs of legs, in opposite directions
  // on the near and far faces. Stop each one at the inside of a column.
  if(i>=8)for(const k of [-1,1]){
   const start=i===8?y+.24:y;
   for(let j=0;j<6;j++){
    const t=(6*(i-8)+j+.5)/24;
    const u=x+k*a,v=z+k*((1-t)*3.16-t*2.59);
    d(u-.12,start+j*(Y-start)/6,Math.max(z-a+.27,v-.16),
      u+.12,start+(j+1)*(Y-start)/6,Math.min(z+a-.27,v+.16),36);
   }
  }
 }
 cylinder(d,x,grade,z,.84,29.5-grade,36,6);
 let y=29.5;
 for(const [radius,h,m] of [[4.6,.65,36],[5.65,.78,54],[6.55,.87,54],[7.15,1,54],
  [7.55,.28,36],[7.34,3.96,41],[7.34,.55,33],[7.34,.78,41],[7.61,.24,54],
  [7.12,.42,36],[5.94,.4,36],[4.43,.38,36],[2.62,.3,36],[.79,.73,54]]){
  cylinder(d,x,y,z,radius,h,m,16);
  y+=h;
 }
}

// Inner and outer distance, then the height in a hollow and its variation
// along the ridge. The first two belts are thickets with open glades.
const belts=[[82,95,2.1,4],[96,114,4.1,6.1],[115,134,6.4,7.7],
 [163,182,10.6,8.8],[187,208,13.2,10],[216,249,17,11]];
// Each side owns its clockwise corner. Adjacent strips share only the
// boundary plane, including where two ridges turn a corner.
function grove(d,side,layer,farRuns,town){
 const [near,far,low,rise]=belts[layer],r=sequence(2883+side*971+layer*37);
 const phase=side*5.38+layer*1.74;
 for(let left=-near;left<far-4;){
  const width=Math.min(far-left,layer===0?3.1+4.7*r():4.2+r()*(layer===1?7.6:12.6));
  const u=left+width*.5;
  left+=width+.12+r()*.91;
  const depth=Math.min(far-near,width*(.66+.38*r()));
  const z=near+depth*.5+(far-near-depth)*r();
  // Local +X on the west is +Z. Leave the curving road clear.
  if(side===3&&near<178&&Math.abs(u-bend(z-70))<10+width*.5+depth*.24)continue;
  const swell=.5+.28*sine(.043*u+phase)+.16*cosine(.091*u-phase)+.06*sine(.17*u);
  if(layer===0&&(swell<.28||r()<.23))continue;
  let h=(low+swell*rise)*(layer===0?.38+1.03*r():.74+.43*r());
  if(layer===1&&r()<.32)h*=.55;
  if(layer===1||layer===2)for(const house of streets[side]){
   const distance=Math.abs(u-house*z/149);
   if(distance<15)h*=.63+.37*distance/15;
  }
  // The water district stands on the eastern rise beyond the last pines.
  if(side===1&&Math.abs(u-.115*z)<15)h=Math.min(h,2+.077*z);
  const pine=width<10&&r()<.24+.28*swell&&h>.94*width;
  h=pine?Math.min(h*1.12,3.25*width):Math.min(h,2.1*width);
  const tone=pine?42:r()<.29+.18*swell?58:14;
  const w=Math.min(h*1.08,width*(pine?.38+.1*r():.49)),v=Math.min(h,depth*.49);
  const root=grade+(h-grade)*(layer===0?0:pine?.055:.1+.15*r());
  if(root>grade)d(u-.16,grade,z-.16,u+.16,root,z+.16,15);
  const crown=d(u-w,root,z-v,u+w,h,z+v,tone),tree=d.take();
  // Keep each distant tree whole. A clipped crown can leave its trunk
  // in the dining terrace or its leaves inside a furnished room.
  if(town&&crown[0]<town[3]&&crown[3]>town[0]&&crown[2]<town[5]&&crown[5]>town[2])continue;
  farRuns.push(...tree);
 }
}

// The last fold of ground is continuous behind the trunks, including
// across the west road's vanishing point. Shafts of light through the
// upper boughs can see sky, gaps under the canopy see a wooded slope.
function ridge(d,side){
 const r=sequence(7059+side*411);
 // Lower growth hides the feet of the older trees. Give the west bend
 // a second stand of pitch pine between the verge and the far ridge.
 for(let u=-209;u<210;){
  const w=Math.min(215-u,5+r()*7),h=3+r()*6;
  d(u,grade,209,u+w,h,215,r()<.26?42:14);
  u+=w+.3;
 }
 if(side===3)for(let u=-48;u<67;u+=5.3)
  d(u,grade,182.5,u+5,3.4+7.5*r(),186.5,r()<.45?42:14);
 for(let u=-280;u<288;){
  const end=288-u<16?288:u+6+r()*7,x=(u+end)*.5;
  const h=2.3+.55*sine(x*.05+side)+1.3*r();
  d(u,grade,280,end,h,288,59);
  d(u,h,280,end,h+8+10*r(),288,r()<.33?42:14);
  u=end;
 }
}

export function suburbanHorizon(town){
 const land=pen();
 const far=[],removed=[];
 ground(land);
 for(const a of land.take())if(town)subtract(a,town,far,removed);else far.push(a);
 waterTower(land);far.push(...land.take());
 for(let side=0;side<4;side++){
  const d=pen(centre,0,0,side),r=sequence(6623+side*119);
  for(const u of streets[side])roof(d,u,r);
  far.push(...d.take());
  for(let i=0;i<belts.length;i++)grove(d,side,i,far,town);
  ridge(d,side);
  far.push(...d.take());
 }
 return far;
}
