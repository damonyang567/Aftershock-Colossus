import {tailor} from './crewShape.js';

// Neutral sculpt in millimetres. Each horizontal section records height,
// half-width, rear depth and the facial surface at thirteen landmarks,
// from the central profile across the orbits to the ear. Keeping the
// bridge, alae, lip edges and lids on this same surface avoids seams
// under raking light. The back of each ring rounds over the occiput.
const across=[0,5,10,15,21,27,32,38,45,52,60,68,74];
const sculpt=[
 [1391,64,69, 43,43,42,41,40,39,37,35,32,28,22,12,-4],
 [1483,56,66, 54,53,52,50,47,45,42,40,38,34,27,14,-4],
 [1497,55,68, 67,66,65,62,58,53,48,44,41,37,29,16,-3],
 [1504,56,70, 80,79,76,73,68,62,55,49,43,37,28,16,-2],
 [1513,57,73, 87,86,85,82,77,71,63,54,46,38,30,19, 0],
 [1523,61,77, 88,88,87,84,80,75,68,60,52,43,34,21, 1],
 [1530,63,80, 87,87,86,84,81,76,70,64,56,47,36,22, 1],
 [1537,65,83, 94,94,92,88,83,77,71,66,59,50,38,23, 1],
 [1542,65,85, 94,94,92,89,84,78,73,67,61,52,40,25, 1],
 [1546,66,87, 97,97,95,91,86,80,75,69,63,54,42,26, 1],
 [1553,67,89, 95,96,94,91,86,82,77,71,65,56,44,27, 1],
 [1560,68,91, 96,97,95,93,88,85,80,74,68,59,47,28, 1],
 [1565,69,92,104,99,96,96,90,86,82,77,71,62,49,29, 1],
 [1569,70,94,111,105,101,102,92,88,84,80,74,65,51,30,1],
 [1575,71,96,117,115,107,104,94,89,86,83,77,68,54,31,1],
 [1580,72,97,118,116,109,101,94,91,88,85,80,71,57,33,1],
 [1586,73,98,115,112,103, 96,93,92,90,87,82,73,59,35,2],
 [1595,74,100,109,105, 96, 91,90,90,89,87,82,73,59,35,2],
 [1603,74,101,104,100, 92, 87,86,86,86,84,80,71,57,34,2],
 [1608,74,102,102, 99, 91, 86,86,88,89,86,80,68,54,33,2],
 [1612,74,102,101, 98, 90, 85,87,89,90,87,81,67,54,32,2],
 [1617,74,103,100, 98, 91, 86,88,90,91,88,82,68,53,32,2],
 [1622,75,104,101, 99, 94, 91,90,90,90,88,83,71,55,33,2],
 [1629,75,105,102,101, 99, 98,97,96,94,92,87,76,60,35,2],
 [1636,76,106,102,101,100, 99,98,97,95,93,87,76,60,35,2],
 [1648,77,107,100,100, 99, 98,97,96,94,91,85,73,57,34,2],
 [1663,77,107, 98, 98, 97, 96,95,93,91,88,82,71,56,33,2],
 [1687,75,103, 91, 91, 90, 89,88,86,84,80,74,64,50,31,2]
];
const sample=[
 [0,1,2,3,4,5,6,7,8,9,10,11,12],
 [0,3,6,9,11,12],[0,6,10,12],[0,7,12]
];
const rings=[
 null,[0,2,4,8,12,14,17,20,23,25,27],[0,3,8,14,20,25,27],[0,3,12,20,26]
];
const pair=[-1,1],nearRow=[[.46,.75],[.63]];
const {sin,cos,abs,PI}=Math;
function drawHead(m,sheet,tier){
 const grid=[],indices=sample[tier],rear=[8,6,4,4][tier];
 for(const row of rings[tier]||sculpt.keys()){
  const f=sculpt[row],y=f[0],w=f[1],depth=f[2],edge=-f[15];
  const a=[];
  for(const k of indices){
   const x=across[k]*w/74;
   let h=y;
   // The underside of the jaw inclines towards the ears, the corners
   // of the mouth turn down slightly and the upper lid follows the eye.
   if(row>=2&&row<=11)h+=Math.min(1,(12-row)*.22)*8*(x/w)**2;
   if(row>=7&&row<=10)h-=Math.min(1,(x/23)**2)*1.4;
   if(row>=19&&row<=21)h+=(x-30)*.052*Math.max(0,1-abs(x-30)/32);
   a.push([x*.001,h*.001,-f[k+3]*.001+(row===0?.024*(1.-(x/w)**2):0)]);
  }
  const front=a.length;
  for(let j=1;j<rear;j++){
   const t=PI*j/rear;
   a.push([w*cos(t)*.001,y*.001+(a[front-1][1]-y*.001)*abs(cos(t)),(edge+(depth-edge)*sin(t))*.001]);
  }
  for(let j=front-1;j>0;j--)a.push([-a[j][0],a[j][1],a[j][2]]);
  if(row===1&&tier<2){
   // Neck muscles run from the sternum up behind the ears. Each column
   // uses the same topology so there is no cap or seam beneath the jaw.
   for(const t of nearRow[tier]){
    const neck=a.map((p,k)=>{
     const b=grid[0][k],x=b[0]+(p[0]-b[0])*t,y=b[1]+(p[1]-b[1])*t,z=b[2]+(p[2]-b[2])*t;
     const drift=.014+.039*t;
     const muscle=Math.exp(-(((abs(x)-drift)*80)**2))*Math.max(0,.92-z*17);
     const inset=sin(PI*t);
     const larynx=Math.exp(-((x*83)**2)-(((t-.767)*8)**2));
     return [x*(1.-.056*inset)+Math.sign(x)*.002*muscle,y,z+.007*inset-.003*muscle-.005*larynx];
    });
    grid.push(neck);
   }
  }
  grid.push(a);
 }
 if(tier>=2){sheet(grid,104);return;}
 // Keep the complete sculpt for the baked shadow key and for normals
 // at the brim. Only omit quads fully above the padded liner at output.
 // The distant shell has no liner, so it keeps the entire head.
 const buried=p=>p[1]+.30*p[2]>1.634;
 const cut=tailor({vertex(x,y,z,id,j,nx,ny,nz){
  if(id>=104)m.vertex(x,y,z,id,j,nx,ny,nz);
 }},5);
 cut.sheet(grid,(j,k)=>{
  const a=grid[j],b=grid[j+1],r=(k+1)%a.length;
  return buried(a[k])&&buried(a[r])&&buried(b[k])&&buried(b[r])?-1:104;
 });
}
export function crewHelmet(m,tier){
 const {loft,panel,line,web,sheet}=tailor(m,5);
 const near=tier===0,mid=tier===1;
 drawHead(m,sheet,tier);
 const n=[20,12,8,6][tier];
 // A short rescue shell, high cut at the ears with an extended rear
 // cradle. The exposed forehead plane sits behind a narrow carbon lip.
 const dome=near?[
  [1.65,.082,.11,.005,37],[1.653,.093,.116,.004,29],[1.66,.096,.12,.004,23],
  [1.68,.097,.121,.004,23],[1.707,.093,.116,.004,23],[1.733,.083,.103,.005,23],
  [1.754,.065,.081,.004,23],[1.766,.044,.054,.004,23],[1.771,.023,.028,.004,23],[1.773,0,0,.004]
 ]:mid?[[1.649,.084,.109,.004,37],[1.661,.097,.121,.004],[1.707,.094,.118,.004],[1.746,.073,.091,.004],[1.768,.037,.044,.004],[1.774,0,0,.004]]:
 [[1.649,.09,.116,.005],[1.704,.096,.12,.005],[1.75,.073,.088,.004],[1.773,0,0,.004]];
 const shell=tier<2?dome.map(()=>[]):null;
 loft(0,0,dome,23,n,.94,1,(p,a,i,s,z)=>{
  const drop=Math.max(0,(1.747-p[1])*10.5);
  p[1]-=drop*(.024+.03*z+.011*Math.max(0,z));
  p[2]-=.004*drop*Math.max(0,-z);
  if(shell)shell[i].push(p);
  return p;
 });
 if(tier>=2)return;
 // Follow the actual shell triangles. Inset padding at the temples
 // meets the skull under the overhang, including at oblique angles.
 const lining=shell[0].map(([x,y,z])=>[x*.82,y-.006,z*.83]);
 sheet([lining,shell[0]],37);
 const steps=near?8:2;
 function along(a,b,u){return a.map((v,k)=>v+(b[k]-v)*u);}
 function onRim(x,y){
  let a;
  for(let j=1;j<shell.length;j++){
   const row=shell[j];let k=1;
   while(k<n/4&&row[k][0]<abs(x))k++;
   const b=along(row[k-1],row[k],(abs(x)-row[k-1][0])/Math.max(.0001,row[k][0]-row[k-1][0]));
   if(a&&b[1]>=y)return [x,y,along(a,b,(y-a[1])/(b[1]-a[1]))[2]-.00245];
   a=b;
  }
  return [x,y,-.113];
 }
 // At middle detail the shell changes slope at 1.709 m. Put a
 // matching crease in the patch so the crown cannot cover the digits.
 const badge=(near?[-.5,0,.5]:[-.5,.3125,.5]).map(h=>Array.from({length:steps+1},(_,i)=>onRim(.064*(i/steps-.5),1.698+.034*h)));
 sheet(badge,66,false);
 if(near){
  const rim=shell[2].map(([x,y,z])=>[x*1.006,y,z*1.006]);
  line([...rim,rim[0]],.00183,37,4);
 }
 for(const s of pair){
  // The helix rolls forward into the tragus. A recessed concha keeps
  // the ear attached to the head from a three-quarter rear camera.
  if(near){
   const ear=[];
   for(const [x,w,r] of [[68,11,25],[77,15,31],[83,14,29],[84,11,25],[79,7,18],[77,0,0]]){
    const ring=[];
    for(let j=0;j<9;j++){
     const t=2*PI*j/9,dy=-r*sin(t);
     const sweep=s*(-w*cos(t))*(1.+dy*.009);
     ring.push([s*(x+dy*.081+.209*sweep)*.001,1.591+dy*.001,.002+sweep*.001+dy*.00017]);
    }
    ear.push(ring);
   }
   sheet(ear,105);
  }
  // Two branches of woven webbing close under the jaw. The lower
  // strap bridges the throat in front of the fitted neoprene seal.
  const mount=[[.08,1.649,-.048],[.07,1.608,-.037],[.065,1.564,-.033],[.059,1.536,-.037],[.044,1.511,-.044],[.029,1.5,-.062],[0,1.495,-.069]];
  const strap=values=>values.map(([x,y,z])=>[x*s,y,z]);
  const run=strap(near?mount:[mount[0],mount[3],mount[4],mount[6]]);
  const webbing=run.map(([x,y,z],j)=>{
   const a=j/(run.length-1);
   // Roll the tape from the cheek onto the underside of the chin.
   // The shallow crown keeps a visible edge when viewed head-on.
   return [-1,0,1].map(r=>[x+s*(.002+.0038*r+.0014*(1-r*r))*(1-a*a),
    y-a*(r*.0054+.0012*(1-r*r)),z+r*.0074-.0015*(1-r*r)]);
  });
  sheet(webbing,(j,k)=>k?29:56,false,s>0);
  if(!near)continue;
  web(strap([[.087,1.629,.041],[.07,1.577,.034],[.068,1.552,.003],[.061,1.54,-.035]]),.014,37,[s,0,0]);
  panel(.064*s,1.547,-.036,.022,.023,.008,37,6,-s*1.2,.44);
  panel(.067*s,1.548,-.037,.014,.012,.006,61,5,-s*1.2,.42);
  // Raise the rail off the shell between bevels. Keep the original
  // crown and liner grids intact for their baked contact shadows.
  function wrap(j,t,r){
   const k=(n+s*j)%n,a=Math.floor(t);
   const [x,y,z]=along(shell[a][k],shell[a+1][k],t-a);
   return [x*r,y,z*r];
  }
  const rail=[[2.66,.996],[2.83,1.045],[3.46,1.045],[3.62,.996]].map(([h,r])=>
   [3,4,5,6,7,8].map(j=>wrap(j,h,j===3||j===8?.995:r)));
  sheet(rail,j=>j===1?29:37,false,s<0);
  // Each rear marker has a short amber tab and a cut at the centre.
  const tape=[3.94,4.26].map(h=>{
   const a=[6,7,8,9,10].map(j=>wrap(j,h,1.014));
   a[4]=along(a[3],a[4],.81);
   return a;
  });
  sheet(tape,(j,k)=>k===0?55:54,false,s<0);
  for(const j of [4,7]){
   // Countersunk hex fittings share the same two rings and one pole.
   const [x,y,z]=wrap(j,3.15,1.046),a=2*PI*j/n,u=cos(a),v=sin(a);
   const fitting=[[.0067,-.001],[.0051,.0027],[0,.001]].map(([r,d])=>
    Array.from({length:6},(_,i)=>{
     const t=PI*i/3,b=r*cos(t);
     return [x+s*(b*u+d*v),y+r*sin(t),z+b*v-d*u];
    }));
   sheet(fitting,k=>k?37:61,true,s<0);
  }
  const rib=[wrap(1,4.61,.985),wrap(1,5,1.),wrap(2,6,1.),wrap(3,7,1.),wrap(5,8,1.),wrap(7,7,1.),wrap(8,6,1.),wrap(9,5,.984)];
  rib[0].push(.0001);rib[7].push(.0001);
  line(rib,.0021,23,4);
 }
 if(!near)return;
 // The microphone is offset past one corner of the mouth, clear of
 // both cheeks. Its clip and the cable have independent silhouettes.
 panel(-.092,1.649,-.039,.04,.023,.013,37,7,1.27);
 line([[-.096,1.652,-.033],[-.102,1.635,-.013],[-.1,1.602,-.013],[-.096,1.571,-.043],[-.081,1.552,-.082],[-.054,1.544,-.102],[-.042,1.543,-.106]],.0024,61,5);
 panel(-.037,1.543,-.107,.024,.012,.011,37,7,.19,.68);
}
