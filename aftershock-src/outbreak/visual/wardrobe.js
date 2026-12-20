// Reuse the original strip joins and seams. The suit and far cut share
// an animated rig, but draw only the range used by the current camera.
import {wardrobe} from '../../games/tailor.js';
export const bodyCount=7588,farCount=948;
export function pattern(){
 const original=wardrobe(),plate=new Float32Array((bodyCount+farCount)*8);
 let cursor=0,head=false;
 for(let i=0;i<original.length;i+=8){
  const bone=original[i+3];
  if(bone>11)continue;
  if(bone===1){
   if(!head){cursor=sculpt(plate,cursor);head=true;}
   continue;
  }
  for(let k=0;k<8;k++)plate[cursor++]=original[i+k];
 }
 if(cursor!==bodyCount*8)throw Error('Street suit budget');
 if(distantCut(plate,cursor)!==plate.length)throw Error('Distant cut budget');
 adjust(plate);
 return plate;
}

// The far cut keeps every animated bone but drops the individual fingers,
// lapels and boot seams. Shared between outfit variants and both maps.
export function distantCut(out,at){
 function ring(joint,trim,sides,rows){
  function point(i,k){
   const [y,rx,rz,z=0]=rows[i];
   const a=2*Math.PI*k/sides,x=Math.cos(a),v=Math.sin(a);
   const lo=rows[Math.max(0,i-1)],hi=rows[Math.min(rows.length-1,i+1)];
   const ny=-((hi[1]-lo[1])*x*x+(hi[2]-lo[2])*v*v)/(hi[0]-lo[0]);
   const r=1/Math.sqrt(1+ny*ny);
   out[at++]=x*rx;out[at++]=y;out[at++]=z+v*rz;out[at++]=joint;
   out[at++]=x*r;out[at++]=ny*r;out[at++]=v*r;out[at++]=trim;
  }
  // The repeated endpoints connect bands without drawing between
  // them. The alternating pair preserves the original quad diagonal.
  for(let i=1;i<rows.length;i++){
   point(i,0);
   for(let k=0;k<=sides;k++){point(i,k);point(i-1,k);}
   point(i-1,sides);
  }
 }
 ring(0,0,10,[[-.082,0,0],[-.059,.175,.143],[.16,.169,.126],[.421,.193,.134],[.49,.209,.124],[.56,.117,.091],[.578,0,0]]);
 ring(1,3,9,[[-.123,.061,.063],[-.02,.065,.072],[.026,.075,.092,.013],[.098,.089,.109],[.173,.087,.099],[.214,.049,.067],[.225,0,0]]);
 for(let i=0;i<2;i++){
  const leg=2+3*i,arm=8+2*i;
  ring(leg,1,6,[[-.455,.073,.074],[-.31,.078,.082],[-.135,.09,.092],[.026,.072,.081]]);
  ring(leg+1,1,6,[[-.431,.054,.059],[-.318,.069,.063],[-.148,.075,.08],[.026,.074,.072]]);
  ring(leg+2,2,7,[[-.078,0,0],[-.072,.062,.135,.061],[-.016,.059,.14,.066],[.046,.05,.064],[.056,0,0]]);
  ring(arm,0,7,[[-.335,.054,.065],[-.227,.077,.079],[-.064,.086,.087],[.031,.076,.079],[.066,0,0]]);
  ring(arm+1,0,6,[[-.27,.048,.045],[-.189,.057,.062],[-.041,.068,.066],[.014,.064,.072]]);
  ring(arm+1,3,6,[[-.414,0,0],[-.361,.03,.043],[-.31,.031,.048],[-.244,.029,.034]]);
 }
 if(at>out.length)throw Error('Distant cut budget');
 return at;
}

// The street head had separate brows, pupils, lips and a hairpiece.
// Spend its same 2,380 vertices on a closed surface. Each row describes
// the height, half-width, rear depth and facial depths at fixed stations
// in millimetres. The projection, the shadows and the suit use this frame.
function sculpt(out,at){
 const station=[0,5,10,15,20,26,31,37,44,51,59,68,76];
 const rows=[
  [-99, 0, 18,-18,-18,-18,-18,-18,-18,-18,-18,-18,-18,-18,-18,-18],
  [-91,62, 79, 21, 21, 21, 20, 20, 19, 18, 17, 15, 12,  7, -2,-22],
  [-54,57, 74, 27, 27, 26, 26, 25, 24, 23, 21, 18, 15, 10,  3,-18],
  [-27,53, 69, 39, 39, 38, 38, 37, 35, 34, 31, 29, 25, 19, 10,-12],
  [-15,51, 69, 49, 49, 48, 47, 45, 43, 41, 38, 34, 30, 23, 14, -9],
  [ -7,51, 68, 72, 71, 70, 66, 62, 55, 49, 44, 39, 34, 26, 17, -6],
  [  0,55, 72, 85, 85, 83, 81, 77, 69, 61, 54, 48, 39, 30, 20, -3],
  [  9,57, 77, 89, 89, 88, 85, 80, 74, 68, 61, 53, 45, 35, 22, -1],
  [ 19,61, 80, 87, 87, 86, 84, 81, 76, 70, 64, 55, 46, 37, 23,  0],
  [ 26,63, 83, 94, 94, 92, 88, 84, 77, 71, 66, 58, 48, 38, 23,  0],
  [ 32,64, 85, 92, 92, 90, 87, 84, 78, 73, 67, 60, 51, 39, 24,  0],
  [ 38,65, 87, 96, 96, 94, 91, 86, 80, 75, 69, 62, 53, 42, 26,  1],
  [ 45,67, 90, 94, 95, 93, 90, 86, 82, 77, 71, 64, 55, 43, 28,  1],
  [ 52,68, 92, 95, 96, 94, 92, 88, 85, 80, 74, 68, 58, 46, 29,  1],
  [ 56,69, 94,104, 99, 95, 96, 89, 86, 82, 77, 70, 61, 48, 29,  1],
  [ 59,70, 95,111,105,101,102, 92, 88, 84, 80, 73, 64, 50, 30,  1],
  [ 64,71, 96,117,115,107,104, 94, 89, 86, 83, 76, 66, 53, 32,  1],
  [ 68,72, 97,116,113,106,100, 93, 90, 87, 84, 78, 69, 55, 32,  1],
  [ 73,73, 99,111,107, 99, 94, 92, 90, 88, 85, 80, 71, 56, 33,  1],
  [ 79,74,100,105,101, 92, 88, 86, 86, 85, 83, 79, 69, 55, 32,  0],
  [ 83,74,101,102, 98, 90, 86, 85, 87, 88, 86, 80, 67, 52, 32,  0],
  [ 86,74,102,101, 97, 90, 85, 86, 89, 90, 87, 80, 66, 51, 32,  0],
  [ 91,74,103,100, 97, 90, 85, 87, 89, 90, 87, 80, 66, 51, 32,  0],
  [ 96,75,104,101, 99, 94, 91, 90, 90, 89, 87, 82, 70, 54, 33,  1],
  [104,76,105,103,102, 99, 98, 97, 96, 93, 91, 86, 76, 59, 35,  1],
  [116,77,106,103,102,101,100, 98, 96, 93, 91, 85, 74, 56, 34,  1],
  [137,77,108, 98, 98, 97, 96, 94, 92, 89, 85, 79, 70, 55, 36, -2],
  [163,73,104, 85, 85, 84, 83, 82, 80, 77, 74, 68, 60, 47, 29, -5],
  [190,59, 90, 60, 60, 59, 58, 57, 55, 52, 49, 44, 37, 28, 15, -9],
  [207,34, 60, 30, 30, 29, 29, 28, 27, 25, 23, 20, 16, 10,  2,-13],
  [213, 0, 15,-15,-15,-15,-15,-15,-15,-15,-15,-15,-15,-15,-15,-15]
 ];
 function loft(rings,trim,side){
  const n=rings[0].length;
  for(let j=0;j<rings.length;j++)for(let k=0;k<n;k++){
   const row=rings[j],a=row[(k+n-1)%n],b=row[(k+1)%n];
   const p=rings[Math.max(0,j-1)][k],q=rings[Math.min(j+1,rings.length-1)][k];
   const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2];
   const u=q[0]-p[0],v=q[1]-p[1],w=q[2]-p[2];
   const nx=v*z-w*y,ny=w*x-u*z,nz=u*y-v*x,d=Math.hypot(nx,ny,nz);
   const blend=side?Math.min(1,Math.max(0,1-(row[k][0]*side-.069)/.008)):0;
   const ax=(d?nx/d:side*(j?1:-1))*(1-blend)+side*blend;
   const ay=(d?ny/d:side?0:j?1:-1)*(1-blend);
   const az=(d?nz/d:0)*(1-blend);
   const inv=1/Math.hypot(ax,ay,az);
   row[k].push(1,ax*inv,ay*inv,az*inv,trim);
  }
  function point(a){out.set(a,at);at+=8;}
  for(let j=1;j<rings.length;j++){
   const row=rings[j],last=rings[j-1];
   point(row[0]);
   for(let k=n;k>=0;k--){point(row[k%n]);point(last[k%n]);}
   point(last[0]);
  }
 }
 const skull=rows.map(([y,w,back,...z],j)=>{
  const row=[];
  // Soften the side of the cheek into the nape. The eye and nose
  // are shaped independently from the nearly circular braincase.
  if(j>=7&&j<=24){
   const u=(y-9)/95;
   w=57+19*u*(2-u);
   back=77+u*(40-12*u);
   z[12]=-1+u*(6-5*u);
  }
  for(let i=0;i<=12;i++){
   const x=station[i]*w/76;
   const jaw=j>=4&&j<=13?Math.min(1,(14-j)*.19)*11*(i/12)**2:0;
   const lid=j>=20&&j<=22?(x-30)*.052*Math.max(0,1-Math.abs(x-30)/32):0;
   const cord=j>0&&j<6?Math.max(0,1-Math.abs(x-38-.286*y)/12):0;
   row.push([-x*.001,(y+jaw+lid)*.001,(z[i]+2.45*cord)*.001]);
  }
  for(let i=1;i<8;i++){
   const t=Math.PI*i/8,c=Math.cos(t);
   row.push([-w*c*.001,y*.001+(row[12][1]-y*.001)*Math.abs(c),(z[12]-(back+z[12])*Math.sin(t))*.001]);
  }
  for(let i=12;i>=1;i--)row.push([-row[i][0],row[i][1],row[i][2]]);
  return row;
 });
 loft(skull,3,0);
 for(const side of [-1,1]){
  const ear=[[54,0,0],[65,23,12],[76,29,15],[82,24,12],[79,17,8],[73,0,0]].map(([x,h,d])=>
   Array.from({length:15},(_,i)=>{
    const a=i*Math.PI*2/15,c=Math.cos(a),s=-side*Math.sin(a);
    return [side*(x+c*h*.129-s*d*.106)*.001,(67+c*h)*.001,(-8+s*d*(1+.13*c)-c*h*.156)*.001];
   }));
  loft(ear,13,side);
 }
 return at;
}

// Pull the padded jacket closer to the skeleton without moving the
// sockets. The same profile controls the distant cut. Fingers, hands,
// trousers and shoes retain every original coordinate and normal.
function adjust(out){
 for(let i=0;i<out.length;i+=8){
  const b=out[i+3],m=out[i+7],x=out[i],y=out[i+1],z=out[i+2];
  if(b!==0&&b<8||b===0&&m===1||b>=8&&m===3)continue;
  let sx,sz,nx=out[i+4],ny=out[i+5],nz=out[i+6];
  if(b===0){
   if(m===10){
    // A folded collar, with the tips meeting below the throat.
    const front=Math.min(1,Math.max(0,(z+.005)*14));
    const dip=Math.max(0,.024-.28*Math.abs(x));
    sx=.662;sz=z>0?1.144:.572;
    out[i+1]=.557+.48*(y-.536)-dip*front;
    ny/=.48;
    if(dip>0)nx-=ny*.28*front*Math.sign(x);
    if(front>0&&front<1)nz+=ny*14*dip;
   }
   else{
    const shoulder=Math.max(0,1-Math.abs(y-.48)*7.1);
    const shell=Math.min(1,Math.max(0,(y-.076)*9.));
    sx=1-.04*shell*(1-shoulder);sz=1-.073*shell*(1-shoulder);
    if(y>.513&&z>0)sz*=1-.266*Math.min(1,(y-.513)*19)*Math.max(0,1-48*x*x);
   }
  }else if(b&1){
   const cuff=Math.max(0,1-Math.abs(y+.257)*17.);
   sx=.829+.084*cuff;sz=.831+.081*cuff;
  }else{
   const socket=Math.max(0,1-Math.abs(y+.014)*9.);
   sx=.80+.113*socket;sz=.815+.082*socket;
  }
  out[i]=x*sx;out[i+2]=z*sz;
  nx/=sx;nz/=sz;
  const inv=1/Math.hypot(nx,ny,nz);
  out[i+4]=nx*inv;out[i+5]=ny*inv;out[i+6]=nz*inv;
 }
}
