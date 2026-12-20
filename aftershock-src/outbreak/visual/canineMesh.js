// A single strip. The short draw ends after the silhouette, teeth and eyes.
// Each station belongs to a moving pivot, so the skin between consecutive
// stations bends continuously, even across the loin and the hocks.
export const hip=0,loin=1,chest=2,head=3,jaw=4,ears=5,tail=6,tip=7,legs=8;
export const shortCount=928,fullCount=1574;
export function canineMesh(){
 const vertices=new Float32Array(fullCount*8);
 let cursor=0;
 function point(p){vertices.set(p,cursor);cursor+=8;}
 // Coordinates in mm about each pivot. Longitudinal rings lie in XY,
 // limb rings in XZ. Slope biases the normals along the taper. Tilt
 // raises the outside of each brow. Duplicate ends isolate parts.
 function loft(vertical,sides,material,rows){
  let last,first=true;
  const turn=(vertical&&rows[1][2]>rows[0][2]?-2:2)*Math.PI/sides;
  const start=sides%2?Math.PI*.5:0;
  for(const [joint,x,y,z,w,h,slope=0,tilt=0] of rows){
   const row=[];
   for(let i=0;i<sides;i++){
    const t=start+i*turn,c=Math.cos(t),s=Math.sin(t);
    const u=w*c,v=h*s+tilt*c;
    const nx=w?c-s*tilt/w:0,ny=h?s*w/h:0;
    const inv=1/Math.sqrt(nx*nx+ny*ny+slope*slope);
    row.push([(x+u)*.001,(y+(vertical?0:v))*.001,(z+(vertical?v:0))*.001,joint,
     nx*inv,(vertical?slope:ny)*inv,(vertical?ny:slope)*inv,material]);
   }
   if(last){
    if(first)point(last[0]);
    first=false;
    for(let i=0;i<=sides;i++){point(last[i%sides]);point(row[i%sides]);}
   }
   last=row;
  }
  point(last[0]);
 }
 const hide=0,ash=1,black=2,ivory=3,coal=4,ember=5,gum=6;
 // Croup, hollow flank, deep brisket, withers and ruff. The neck
 // narrows beneath the cheek instead of joining the snout.
 loft(false,8,hide,[
  [hip,0,19,-196,0,0,-8],[hip,0,6,-120,136,145,-.69],
  [hip,0,0,-10,172,184],[loin,0,0,-64,128,134,.18],
  [chest,0,13,-192,165,199,-.46],[chest,0,-3,-47,201,245,-.12],
  [chest,0,2,90,192,249,.19],[chest,0,50,179,155,202,.38],
  [head,0,-37,-94,142,155,.32],[head,0,-28,20,108,107,.71]
 ]);
 loft(false,5,hide,[
  [tip,0,-56,-126,0,0,-6],[tip,0,-4,-22,30,33,-.31],
  [tail,0,0,0,46,48,-.15],[hip,0,57,-138,68,71,-.24]
 ]);
 // Brow, stop, tapered muzzle and nose leather.
 loft(false,10,ash,[
  [head,0,5,-145,62,78,-1.3],[head,0,6,-52,157,152,-.31],
  [head,0,0,59,154,142,.26],[head,0,0,142,117,92,.65],
  [head,0,-15,211,100,68,.19],[head,0,-13,310,71,45,.27]
 ]);
 loft(false,6,black,[
  [head,0,-14,278,68,44,-.64],[head,0,-8,332,82,62,.38],[head,0,-4,358,0,0,9]
 ]);
 loft(false,6,hide,[
  [jaw,0,1,-38,58,44,-.54],[jaw,0,-26,58,93,51],
  [jaw,0,-23,237,76,41,.18],[jaw,0,-21,279,0,0,8]
 ]);
 for(let k=-1;k<=1;k+=2){
  loft(true,5,hide,[
   [ears,91*k,0,0,76,54,-.4],[ears,113*k,94,0,54,35,.25],[ears,151*k,223,-19,0,0,6]
  ]);
  loft(false,6,coal,[
   [head,98*k,29,109,45,24,-1,14*k],[head,105*k,31,153,47,25,.27,15*k],
   [head,91*k,27,184,0,0,6]
  ]);
  loft(true,5,ivory,[
   [head,69*k,-43,258,24,24,0],[head,65*k,-174,237,0,0,-5]
  ]);
 }
 for(let i=0;i<4;i++){
  const b=legs+4*i,fore=i>=2;
  // Scapula or haunch, elbow or stifle, carpus or hock, then
  // the long sloping metatarsal. The pad keeps its own pitch.
  loft(true,5,hide,[
   [b,0,126,0,0,0,6],[b,0,16,0,fore?91:111,fore?108:142,.19],
   [b,0,-111,0,fore?74:91,fore?84:117,-.23],
   [b+1,0,0,0,fore?59:68,fore?60:78,-.23],
   [b+2,0,0,0,42,fore?46:54,-.12],[b+3,0,5,-6,36,38,-.19]
  ]);
  loft(false,5,black,[
   [b+3,0,1,-55,0,0,-5],[b+3,0,2,3,67,64,-.2],
   [b+3,0,-6,88,69,54,.26],[b+3,0,-9,131,0,0,6]
  ]);
 }
 const short=cursor/8;

 // The palate stays between the upper fangs as the tongue and lower
 // teeth travel with the mandible.
 loft(false,6,gum,[
  [head,0,-81,93,74,19,-.5],[head,0,-71,204,87,17,.09],[head,0,-52,288,56,9,.7]
 ]);
 loft(false,6,gum,[
  [jaw,0,7,4,69,21,-.6],[jaw,0,12,157,77,17,.02],[jaw,0,9,249,62,9,.86]
 ]);
 for(let k=-1;k<=1;k+=2){
  loft(false,6,black,[
   [head,108*k,67,37,37,31,-.57,13*k],[head,108*k,68,121,54,25,.25,20*k],
   [head,71*k,50,182,0,0,4]
  ]);
  loft(true,4,gum,[
   [ears,93*k,23,44,42,10,0],[ears,141*k,183,7,0,0,3]
  ]);
  for(let i=0;i<3;i++){
   const z=208-i*33,x=(84+i*4)*k;
   loft(true,4,ivory,[[head,x,-53,z,15,16],[head,x,-116+i*7,z-9,0,0,-5]]);
  }
  loft(true,5,ivory,[[jaw,54*k,-9,225,20,21],[jaw,51*k,76,218,0,0,5]]);
  // Tapered ember seams wrap around the ribcage. Stagger the broken
  // tips to follow its hollow rear edge and the sweep of the shoulder.
  for(let i=0;i<4;i++){
   const z=89-66*i,x=202-4*(i-1)**2;
   loft(true,4,ember,[
    [chest,k*(x-68),168-i*11,z-43,0,0,5],
    [chest,k*x,36-i*9,z,13,14],
    [chest,k*(x-41),-131+i*13,z+27,0,0,-6]
   ]);
  }
  for(let i=0;i<4;i++){
   const pad=legs+4*i+3;
   loft(false,4,ivory,[[pad,k*26,-11,100,14,15,-.1],[pad,k*26,-31,155,0,0,5]]);
  }
 }
 for(let i=0;i<5;i++){
  const b=i<3?chest:i===3?loin:hip;
  const y=[199,208,169,103,143][i],z=[112,0,-118,8,-24][i];
  loft(true,5,i%2?ember:ash,[
   [b,0,y,z,47,61],[b,0,y+68,z-52,33,39,.39],[b,0,y+102,z-127,0,0,4]
  ]);
 }
 if(short!==shortCount||cursor!==vertices.length)
  throw Error('Canine strip budget '+short+' / '+cursor/8);
 return vertices;
}
