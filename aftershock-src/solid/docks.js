// North Pier container interchange. The corner castings carry a stack,
// the doors and tin folds do not. Distances are in metres from the deck.
import {sign,hang} from './signFittings.js';
import {pen,letters,cylinder,stock} from './kit.js';
import {merge,properties} from './runs.js';

const deck=.15;
function load(s,x,z,turn,level,short,m,letter,port){
 const y=deck+2.6*level;
 const d=pen(x,y,z,turn),a=short?3.03:6.09;
 const strip=letter===41||letter===34?m:41;
 const fold=m===35?11:m===36?54:m===33?11:m===32?30:m;
 for(const side of [-1,1]){
  // Top and bottom rails, ISO corner castings, and the deep folds
  // of the weathering steel. Each corrugation is real cuttable stock.
  for(const p of [-1,1]){
   const u=(a-.09)*side,v=p*1.13;
   d(u-.09,0,v-.09,u+.09,.166,v+.09,11);
   d(u-.09,.166,v-.081,u+.09,2.454,v+.081,m);
   d(u-.09,2.454,v-.09,u+.09,2.6,v+.09,11);
   for(const t of [.061,2.51]){
    const j=p*1.227;
    d(u-.046,t,j-.01,u+.046,t+.041,j+.01,29);
   }
  }
  const along=(l,b,k,r,t,f,mat)=>d(l,b,side>0?k:-f,r,t,side>0?f:-k,mat);
  along(.18-a,0,1.073,a-.18,.154,1.214,m);
  along(.18-a,2.465,1.076,a-.18,2.6,1.214,m);
  along(.18-a,.154,1.102,a-.18,2.465,1.136,m);
  const n=short?20:41,w=(a*2-.36)/n;
  for(let j=0;j<n;j++){
   const c=.18-a+(j+.5)*w;
   along(c-.056,.156,1.137,c+.057,2.463,1.196,j%13===6&&side===-1?fold:m);
  }
  for(const u of [-a+.247,-.28,a-.807]){
   along(u,.032,1.214,u+.56,.077,1.239,22);
   along(u+.28,.032,1.24,u+.56,.077,1.257,32);
  }
  // Recessed locking bars and rim gaskets on one end. The panel starts
  // one cell behind the edge of the frame, including after rotation.
  if(side===1){
   d(a-.1,.023,-1.04,a-.055,2.544,1.04,29);
   for(const k of [-1,1]){
    const c=.521*k;
    d(a-.055,.136,c-.501,a-.021,2.434,c+.501,m);
    for(const h of [.335,.67,1.935,2.193])d(a-.021,h,c-.462,a+.002,h+.08,c+.462,m);
    for(const b of [c-.322,c+.322]){
     d(a+.007,.106,b-.031,a+.07,2.495,b+.031,54);
     for(const j of [.14,.602,1.746,2.324])d(a-.021,j,b-.056,a+.082,j+.103,b+.056,11);
     d(a+.07,.726,b-.026,a+.092,.77,b+.246,54);
    }
   }
   d(a+.015,1.663,.368,a+.043,2.117,.674,41);
   d(a+.043,1.835,.368,a+.057,1.925,.674,56);
  }else{
   d(-a+.021,.011,-1.04,-a+.065,2.56,1.04,m);
   for(let j=0;j<8;j++){const t=-1.01+.256*j;d(-a,.146,t,-a+.021,2.461,t+.104,m);}
  }
 }
 d(.083-a,.064,-1.071,a-.109,.168,1.071,8);
 d(.083-a,2.512,-1.07,a-.109,2.568,1.07,m);
 for(let i=0;i<(short?13:26);i++){
  const t=.206-a+i*.457;
  d(t,2.568,-1.07,t+.144,2.589,1.07,m);
 }
 let label;
 if(port){
  const p=short?.104:.146;
  const o=short?.09:-1.358;
  d(o-2.95*p*port.length-.12,.946,1.194,o+2.95*p*port.length+.12,.946+7*p+.181,1.209,m);
  label=sign(d,port,o,1.037,1.211,p,letter,1,.015);
 }
 const index=a-1.647;
 d(index,1.862,1.194,index+1.198,2.246,1.219,strip);
 for(let i=0;i<7;i++)d(index+.084+i*.148,1.942,1.219,index+.16+i*.148,2.173,1.236,letter);
 const runs=stock(d.take());
 // Pin the measured tare, including rails and wood. Nothing behind
 // the sheet metal counts as steel. Cut surfaces keep this gauge.
 const gauge=(short?2240:3890)/properties(runs).kg;
 for(const r of runs)r[8]=gauge;
 const cargo=s.add('cargo',runs,null,0,{tag:'North Pier • '+(port||'Freight')});
 return label?hang(s,cargo,turn,label):cargo;
}

function bollard(s,x,z){
 const d=pen(x,deck,z);
 d(-.54,0,-.32,.54,.112,.32,29);
 for(const i of [-.28,.28]){
  cylinder(d,i,.112,0,.158,.482,29,10);
  cylinder(d,i,.594,0,.219,.1,31,10);
  cylinder(d,i,.694,0,.167,.054,31,8);
 }
 d.send(s,'prop');
}

const crates=[[35,41,'BAY'],[32,34,''],[33,41,'ARGO'],[36,56,''],[30,34,''],[34,35,'COAST'],[33,41,''],[35,34,''],[32,41,'UNION']];
export function freightYard(s){
 const racks=[];
 function put(x,z,side,short,...types){
  const row=[];
  for(const i of types)row.push(load(s,x,z,side,row.length,short,...crates[i]));
  if(row.length>1)racks.push(row);
 }
 put(40.28,-85.53,0,false,0);
 put(51.16,-86.53,0,true,1,2);
 put(58.57,-86.53,0,true,7);
 put(36.83,-120.22,0,false,6,5);
 put(36.83,-123.19,0,false,7);
 put(52.69,-120.47,0,false,4,6,0);
 put(52.69,-123.47,0,false,3,2);
 put(56.16,-128.11,2,true,1);
 put(52.7,-146.25,0,false,2,4);
 put(13.87,-144.45,0,false,8);
 put(26.41,-144.45,0,false,6,3);
 put(-9.25,-98.19,1,false,4,0);
 put(-31.67,-92.88,0,false,6,2);
 put(-45.34,-92.88,0,false,0,4,3);
 put(-31.68,-96.22,0,false,8);
 put(-45.33,-96.22,0,false,2,6);
 put(-36.22,-125.52,1,false,1,7);
 for(const z of [-82.46,-91,-116.56,-126.89,-136.2,-146.1,-156.74])bollard(s,62.53,z);
 for(const x of [-53.51,-31.06,-9.83,9.68,29.95,48.65])bollard(s,x,-158.28);
 return racks;
}

// Derrick 09. The hook clears the tower by one full bay. The boom
// ends in two parallel rails with enough room to pass the tackle.
export const gear={x:35.55,y:30.15,z:-99.275,back:50.55,length:27.5,radius:.9125};
function iron(d,x,y,u,v,z,h){
 const a=d(x,Math.min(y,v),z,u,Math.max(y,v)+h,z+h,29);
 // Set the web gauge from the true length of the inclined member.
 const l=a[3]-a[0],r=a[4]-a[1],t=a[5]-a[2];
 a[8]=.83*Math.hypot(l,r-t)*4*t/(l*r*t);
 a[10]=v>y?5:6;
}
function crane(s){
 const d=pen(),legs=[];
 const a=52.8,b=59.7,ends=[-107.025,-99.275],e=-103.15;
 for(const x of [a,b])for(const z of ends){
  d(x-1.28,deck,z-1.28,x+1.28,.92,z+1.28,6);
  d(x-.74,.92,z-.74,x+.74,1.127,z+.74,29);
  for(const i of [-1,1])for(const j of [-1,1]){
   const u=x+i*.596,v=z+j*.596;
   d(u-.061,1.127,v-.061,u+.061,1.22,v+.061,36);
  }
  for(let k=0;k<7;k++){
   const h=1.125+k*4.125;
   d(x-.4375,h,z-.425,x+.4375,h+3.9125,z+.425,k?31:11)[8]=.042;
   d(x-.475,h+3.9125,z-.46,x+.475,h+4.125,z+.46,k?63:31)[8]=.18;
   if(!k)for(let j=0;j<5;j++){
    const y=h+j*.527+.083;
    for(let k=0;k<7;k++){
     const t=x-.4375+k*.125,j=y+k*.043;
     d(t,j,z+.425,t+.125,j+.236,z+.45,31);
    }
   }
  }
  legs.push(s.add('cargo',d.take(),null,0,{tag:'Derrick 09 • foot'}));
 }
 // A welded truss, drive box, upper machinery platform and cab.
 for(const z of ends){
  for(let j=0;j<6;j++){
   const y=5.2375+4.125*j;
   d(a+.4375,y-.23,z-.166,b-.4375,y,z+.166,31)[8]=.113;
   iron(d,a+.4375,y+(j%2?3.725:0),b-.4375,y+(j%2?0:3.725),z-.094,.188);
  }
  d(32.3125,30,z-.46,62.25,30.72,z+.46,31)[8]=.076;
  d(32.3125,32.75,z-.256,62.25,33.013,z+.256,31)[8]=.14;
  for(let i=0;i<14;i++){
   const x=32.3125+i*2.1375;
   d(x,30.72,z-.119,x+.15,32.75,z+.119,31)[8]=.141;
   iron(d,x+.15,30.72+(i%2?1.892:0),x+2.1375,30.72+(i%2?0:1.892),z-.067,.134);
  }
  d(62.092,30.72,z-.125,62.25,32.75,z+.125,31)[8]=.148;
  d(56.08,33.013,z-.175,56.42,38.15,z+.175,11)[8]=.16;
  iron(d,32.682,33.013,56.08,37.933,z-.06,.119);
  iron(d,56.42,37.933,61.962,33.013,z-.06,.119);
  d(56.097,38.15,z-.15,56.402,38.324,z+.15,52);
  for(const x of [32.65,38.72,44.75,50.75,62.06])d(x-.086,33.012,z-.09,x+.086,33.192,z+.09,18);
 }
 for(const x of [a,b]){
  for(let j=0;j<6;j++){
   const y=5.2375+4.125*j;
   d(x-.156,y-.225,ends[0]+.425,x+.156,y,ends[1]-.425,11)[8]=.145;
  }
  d(x-.386,30,ends[0]+.46,x+.386,30.72,ends[1]-.46,31)[8]=.077;
 }
 d(55.975,37.88,ends[0]+.175,56.525,38.15,ends[1]-.175,11)[8]=.145;
 // Guard rails, trolley rail, counterweight, hoist drum and wind shield.
 for(const x of [32.625,35.55,41.15,47.42,61.91]){
  d(x-.224,30.062,ends[0]+.46,x+.224,30.55,ends[1]-.46,31)[8]=.106;
 }
 d(34.81,29.6,ends[0]-.56,36.29,30,ends[1]+.565,11)[8]=.127;
 for(const x of [35.55,44.23,52.64,59.53]){
  for(const z of ends)d(x-.24,29.677,z+.193,x+.24,29.98,z+.43,18);
 }
 d(58.72,30.72,ends[0]+.335,62.19,31,ends[1]-.335,56)[8]=.141;
 for(let i=0;i<4;i++){
  const h=31+.58*i;
  d(58.824,h,ends[0]+.455,62.051,h+.519,ends[1]-.455,i===3?31:6)[8]=.59;
 }
 d(47.3,29.73,-98.83,58.21,30.01,-97.3,11)[8]=.066;
 for(let j=0;j<12;j++){
  const x=47.37+j*.975;
  d(x,30.01,-97.41,x+.057,31.212,-97.35,31);
 }
 for(const y of [30.611,31.209])d(47.37,y,-97.408,58.172,y+.044,-97.351,31);
 d(47.354,27.1,-100.43,50.863,27.413,-97.418,11)[8]=.154;
 d(47.354,29.474,-100.43,50.863,29.73,-97.418,31)[8]=.151;
 for(const x of [47.425,48.528,49.638,50.735]){
  for(const z of [-100.3,-97.543])d(x-.064,27.413,z-.071,x+.064,29.474,z+.071,31)[8]=.26;
 }
 for(const z of [-100.308,-97.52]){
  d(47.495,27.413,z-.026,50.69,27.923,z+.026,31);
  d(47.495,27.923,z-.026,50.69,29.474,z+.026,47)[8]=.24;
 }
 for(const x of [47.405,50.767]){
  d(x-.043,27.413,-100.23,x+.043,27.922,-97.613,31);
  d(x-.027,27.922,-100.23,x+.029,29.474,-97.613,47)[8]=.24;
 }
 d(49.418,27.412,-99.417,50.208,28.274,-98.621,56)[8]=.114;
 d(47.547,27.414,-100.131,48.17,28.244,-97.634,11)[8]=.169;
 d(37.049,30.052,-98.813,45.686,31.447,-98.71,31)[8]=.1;
 letters(d,'NORTH 09',41.354,30.282,-98.7,.135,56,1,.027);
 // Dressed stock ends at the cheek of the first box beam.
 const boom=s.add('cargo',stock(d.take(),legs.flatMap(l=>l.runs)),null,0,{tag:'Derrick 09 • gantry'});
 return {legs,boom};
}

// Twelve-and-a-half millimetre bearing surfaces under the forged eye.
// A surface net follows the same cells after a rocket or a bore cut.
function hammer(s){
 const {x,y,z,back,radius:r,length}=gear;
 const centre=y-Math.sqrt(length*length-(back-x)*(back-x));
 const d=pen(back,centre,z);
 // A strip is one chord of the actual sphere. Never make an empty
 // layer solid just because it shares the same bounding volume.
 const sections=32,step=2*r/sections;
 for(let i=0;i<sections;i++)for(let j=0;j<sections;j++){
  const b=i*step-r,k=j*step-r,yy=b+step*.5,v=k+step*.5;
  const r2=r*r-yy*yy-v*v;if(r2<=0)continue;
  const t=Math.sqrt(r2);
  d(-t,b,k,t,b+step,k+step,Math.abs(yy)>.272&&Math.abs(yy)<.393?31:29);
 }
 cylinder(d,0,r,0,.319,.166,11,10);
 cylinder(d,0,r+.166,0,.24,.217,31,10);
 cylinder(d,0,r+.383,0,.155,.111,11,8);
 const ball=s.add('cargo',merge(d.take()),null,0,{tag:'Derrick 09 • breaker'});
 ball.surface=.053;ball.stock=true;ball.blend=true;
 return ball;
}

export function docks(s){
 const racks=freightYard(s),beam=crane(s),ball=hammer(s);
 return {...beam,ball,racks};
}
