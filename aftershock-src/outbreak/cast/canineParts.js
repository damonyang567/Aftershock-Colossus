// Reuse the two hide LODs, spines and light. No private meshes, materials
// or extra passes. Colours are resolved once, including the two shader
// tags for scored hide (negative green) and the live eye coals (red > 3).
import {Color} from './joints.js';
import {caninePose,solveCanine} from './canineMotion.js';

const {sin,cos}=Math;
const coal=new Color().setRGB(3.65,1.12,.19);
const crust=new Color(0x41323a);
crust.g=-crust.r;
const hide=new Color(0x312d35),soot=new Color(0x1b1922),ash=new Color(0x554549),nose=new Color(0x120f17);
const enamel=new Color(0xf0d5a3),teeth=new Color(0xd5b892),claw=new Color(0xac8868);
const ember=new Color(0xff531c),cinder=new Color(0x853b28),blue=new Color(0x42deff);
const flare=new Color(0xfff9be),flame=new Color(0xffbd28),core=new Color(0xfff7ea);

// All callbacks belong to strains(). They synchronously consume the
// transform before the next piece reuses its joint.
export function canineParts(spine,light,form,bone,region){
 const q=caninePose();
 function prepare(a,flinch){return solveCanine(q,a,flinch);}
 function draw(a,bulk,near){
  const skin=a.dead?hide:crust,heat=a.dead?cinder:a.outrider?blue:a.breakRun?flare:ember;
  const cx=q.chestX,cy=q.chestY,cz=q.chestZ,hx=q.hipX,hy=q.hipY,hz=q.hipZ;
  const roll=-.19*q.bank;
  // The tucked loin overlaps both the deep heart girth and the croup.
  form(bulk,skin,cx,cy,cz,.199,.248,.332,.105+.114*q.flex,0,roll);
  form(bulk,soot,.5*(cx+hx),q.loinY,.5*(cz+hz),.133,.142,.317,.085*q.flex,0,roll);
  form(bulk,hide,hx,hy,hz,.164,.184,.204,-.16,0,roll);
  bone(skin,cx,cy+.035,cz+.03,q.headX,q.headY+.005,q.headZ-.026,.153,.162);
  const tail=hz-.325;
  bone(hide,hx,hy+.043,hz-.092,q.tailX,q.tailY,tail,.063,.066);
  bone(ash,q.tailX,q.tailY,tail,q.tipX,q.tipY,tail-.223,.038,.041);
  form(spine,soot,q.tipX,q.tipY-.036,tail-.268,.037,.099,.029,-1.99,0,-q.bank*.46);
  // Low guard hairs trace the arch, without a row of tall horns.
  for(let i=0;i<3;i++){
   const f=i*.38;
   form(spine,i===1?ash:hide,cx+(hx-cx)*f,cy+.227+f*(hy-cy-.078-.047*q.flex),
    cz+.037+f*(hz-cz),.049,.09-.013*i,.069,-.95,0,roll);
  }
  for(let i=0;i<4;i++){
   const p=q.legs[i],fore=i>=2,k=i===1||i===2?1:-1;
   region('leg',k);
   if(fore)bone(skin,cx+.117*k,cy+.148,cz-.043,p.sx,p.sy,p.sz,.084,.12);
   bone(hide,p.sx,p.sy,p.sz,p.kx,p.ky,p.kz,fore?.079:.104,fore?.087:.132);
   bone(ash,p.kx,p.ky,p.kz,p.x,p.wy,p.wz,fore?.049:.056,fore?.052:.064);
   bone(soot,p.x,p.wy,p.wz,p.x,p.y,p.z,.039,.043);
   form(bulk,soot,p.x,p.y,p.z+.029,.062,.051,.096,.34*p.lift);
   if(near)for(let toe=-1;toe<=1;toe+=2)
    form(spine,claw,p.x+toe*.023,p.y-.012,p.z+.107,.012,.038,.012,1.78);
  }
  region('torso',0);
  for(let k=-1;k<=1;k+=2){
   for(let i=0;i<(near?3:2);i++){
    const z=cz+.026-i*.084;
    form(light,heat,cx+k*(.194-i*.012),cy+.019-i*.012,z,.012,.085-i*.008,.009,-.47,k*.14,roll);
   }
   if(a.breakRun&&!a.dead){
    const fold=a.breakRun.fire?1.34:.31+.09*sin(a.phase);
    form(light,flame,k*.17,q.headY+.22,-.12,.081,.41,.075,-fold,0,-k*.34);
    form(light,core,k*.17,q.headY+.22,-.1,.049,.44,.06,-fold,0,-k*.34);
   }
  }

  region('head',0);
  const x=q.headX,y=q.headY,z=q.headZ,pitch=q.pitch;
  const up=cos(pitch),dip=sin(pitch),jaw=pitch+q.jaw;
  // Keep the hinge, upper teeth and ear roots in the pitched skull's
  // frame. Only the mandible and its hot inner edge swing at the hinge.
  form(bulk,skin,x,y,z,.155,.148,.191,pitch);
  form(bulk,ash,x,y-.018*up-.182*dip,z-.018*dip+.182*up,.102,.076,.156,pitch);
  form(bulk,nose,x,y-.014*up-.314*dip,z-.014*dip+.314*up,.078,.054,.054,pitch);
  const hingeY=y-.086*up-.053*dip,hingeZ=z-.086*dip+.053*up;
  const lowerY=sin(jaw),lowerZ=cos(jaw);
  form(bulk,hide,x,hingeY-.123*lowerY,hingeZ+.123*lowerZ,.081,.038,.152,jaw);
  form(light,heat,x,hingeY+.028*lowerZ-.135*lowerY,hingeZ+.028*lowerY+.135*lowerZ,.072,.015,.115,jaw);
  const rake=pitch-.38-.89*q.pin;
  const earY=y+.091*up+.083*dip+.085*cos(rake),earZ=z+.091*dip-.083*up+.085*sin(rake);
  for(let k=-1;k<=1;k+=2){
   // Seat the base of each tapered ear inside the crown at every rake.
   form(spine,hide,x+.095*k,earY,earZ,.076,.149,.046,rake,0,-k*.25);
   if(near)form(bulk,soot,x+.103*k,y+.06*up-.095*dip,z+.06*dip+.095*up,.061,.042,.096,pitch,k*.29,-k*.34);
   form(light,a.dead?cinder:coal,x+.102*k,y+.025*up-.147*dip,z+.025*dip+.147*up,.045,.022,.032,pitch,k*.49,k*.27);
   form(spine,enamel,x+.072*k,y-.096*up-.246*dip,z-.096*dip+.246*up,.022,.066,.019,3.03+pitch);
   if(near)for(let i=0;i<2;i++){
    const at=.196-i*.038;
    form(spine,teeth,x+.086*k,y-.084*up-at*dip,z-.084*dip+at*up,.015,.037,.014,3+pitch);
   }
  }
 }
 return {prepare,draw};
}
