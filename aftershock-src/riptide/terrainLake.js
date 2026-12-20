// The reservoir is at 42 metres. Successive headlands reach across
// the lake from alternate sides, leaving a continuous channel up-valley.
const clamp=t=>Math.max(0,Math.min(1,t));
function ease(t){t=clamp(t);return t*t*(3-2*t);}
// The longest branches point down-valley. Fans of broken boughs
// twist around the same bent leader, with shorter growth on the lee side.
function fir(d,p,h,rng){
 const [x,y,z]=p,w=h*(.21+.104*rng()),lean=(rng()-.37)*.105*h;
 const tint=rng()<.24?[.131,.195,.054]:rng()<.63?[.036,.117,.072]:[.062,.124,.041];
 const light=(.79+.58*rng())*(.89+.16*Math.sin(.15*x+.094*z)+.14*ease((y-42)/28)),a=rng()*6.283;
 const paint=b=>tint.map(c=>c*light*b).concat(27);
 const top=[[x+lean,y+h,z+.037*h],paint(1.65),[0,1,0]];
 const root=[[x,y-.16*h,z],paint(.29),[0,1,0]];
 // Beyond the chapel the lake can only be seen end-on. Orient the two
 // widest sprays toward opposite banks and omit the hidden back spray.
 const near=z>-250;
 for(let k=0;k<(near?3:2);k++){
  const ang=near?a+k*2.094+.27*rng():k*3.14159+.74*(rng()-.5),cs=Math.cos(ang),sn=Math.sin(ang);
  const scale=w*(.84+.37*rng());
  const core=[[x+.38*lean,y+h*.46,z],paint(.43),[.8*cs,.6,.8*sn]];
  let prev=root;
  const boughs=near?3:2;
  for(let i=0;i<boughs;i++){
   const t=i/boughs;
   const height=.058+.759*t+.086*rng();
   for(let j=0;j<2;j++){
    const r=scale*(1-t*.74)*((j?.15:.87)+.24*rng());
    const twist=(rng()-.5)*(j?.26:.65)*w;
    const up=height+j*.62/boughs;
    const tip=[[x+lean*up+cs*r-sn*twist,y+h*up,z+sn*r+cs*twist+.037*h*up],
      paint((.71+.57*up+.29*rng())*(j?1.19:.88)),[.94*cs,.34,.94*sn]];
    d.slope(core,prev,tip);
    prev=tip;
   }
  }
  d.slope(core,prev,top);
 }
}
function headland(d,side,height,rng){
 const rows=[];
 let spent=0;
 // Keep the entire foreground shoreline, then join every second
 // sample across the long stretch behind the islets.
 for(let i=0;i<=98;i+=i<32?1:2){
  const z=-152-i*4,a=z+116*side;
  // Each ridge falls along a different bearing. The two shores are
  // deliberately out of phase so the far shore hides around a bend.
  const spur=(center,width)=>Math.exp(-(((z+center)/width)**2));
  const lobe=side<0?.68*spur(181,16)+.91*spur(259,29)+1.08*spur(374,39)+.8*spur(504,31):
   .88*spur(213,24)+.67*spur(297,16)+1.13*spur(440,40);
  const spurHead=side<0?spur(370,23)+.78*spur(247,19):.82*spur(207,21)+spur(452,26);
  const distant=ease((-z-314)/51);
  const front=ease((-z-152)/22);
  const shore=63-front*(6+24*lobe+13*spurHead+3*Math.sin(a*.115)+2*Math.cos(a*.23)+2*rng());
  const high=height(67*side,z)+2;
  const peak=73+39*lobe+9*Math.sin(z*.052)+4*rng();
  const row=[];
  for(let j=0;j<=9;j++){
   const u=j/9;
   const x=side*(shore+(68-shore)*u+distant*(104*u*u));
   const band=.72*Math.sin(a*.102+u*4.93)+.32*Math.cos(.331*a-u*8.73);
   const knoll=Math.sin(u*3.142)*(.46*band+.29*rng());
   const shelf=Math.sin(u*Math.PI)*(11*spurHead+3.4*Math.sin(13*u+.068*a)+1.8*band);
   const fold=16*spurHead*ease(u/.29)*(1-ease((u-.29)/.54));
   const base=(high-40)*Math.pow(u,1.15)+knoll*6;
   const back=(peak-40)*Math.pow(u,1.48)+knoll*15;
   const y=40+(base*(1-distant)+back*distant+.48*fold+.54*shelf)*ease((-z-150)/6);
   const stone=clamp(.74-u*3.2+.65*knoll+.41*band+.24*rng()+.32*Math.cos(.063*z+u*16));
   const c=[.059+.292*stone,.121+.176*stone,.059+.176*stone];
   // Damp rock at the waterline gives way to warmer upper shelves.
   const lum=(.82+.19*rng()+.18*Math.sin(.083*a+u*7))*(.62+.35*ease((y-41)/6)+.15*ease((y-51)/24));
   row.push([[x,y,z],c.map(t=>t*lum).concat(25)]);
  }
  rows.push(row);
 }
 // Low tilted beds of slate interrupt the strand. Draw them as connected
 // ledges rather than duplicating the silhouette of the knoll behind.
 for(const start of (side>0?[11,18,36]:[7,24,30])){
  let last=null;
  for(let k=0;k<=10;k++){
   const i=start+(k>>1),a=rows[i][0][0],b=rows[i+1][0][0];
   const w=Math.sin(k*.314159);
   const z=a[2]+(b[2]-a[2])*.5*(k%2),tilt=Math.sin(z*.93+side);
   const x=a[0]+(b[0]-a[0])*(k%2)*.5+side*(1-3*w+tilt*.61);
   const h=41.17+w*(2.41+1.17*tilt+.54*Math.cos(z*.34));
   const ring=[[x,40,z],[x+side*.34,h-.58,z],[x+side*1.21,h,z+.25],[x+side*5.34,h+.76,z+.39],[x+side*5.61,40,z+.4]];
   if(last){
    const c=.81+.12*tilt;
    for(let j=0;j<4;j++){
     const m=[[.127,.109,.088],[.271,.224,.171],[.334,.289,.213],[.105,.087,.06]][j];
     d.face(last[j],ring[j],ring[j+1],last[j+1],m.map(t=>t*c).concat(25));
    }
   }
   last=ring;
  }
 }
 for(let i=0;i<rows.length;i++)for(let j=0;j<=9;j++){
  const row=rows[i],v=row[j];
  const a=row[Math.max(0,j-1)][0],b=row[Math.min(9,j+1)][0];
  const c=rows[Math.max(0,i-1)][j][0],e=rows[Math.min(rows.length-1,i+1)][j][0];
  const nx=(a[1]-b[1])/(b[0]-a[0]),nz=(c[1]-e[1]+nx*(c[0]-e[0]))/(e[2]-c[2]);
  const u=1/Math.hypot(nx,1,nz);
  v.push([nx*u,u,nz*u]);
  if(!i||!j)continue;
  const p=rows[i-1][j-1],q=rows[i-1][j],r=row[j-1];
  d.slope(p,q,v);d.slope(p,v,r);
  // At the far saddle the main watershed ends. Close the edge down
  // to the shoreline so a low angle cannot see beneath the ridge.
  if(j===9&&v[0][2]<-310){
   const a=q[0],b=v[0];
   const foot=p=>[p[0]+side*(66+16*Math.cos(.081*p[2])),39,p[2]+61];
   d.face(a,b,foot(b),foot(a),[.097,.137,.073,25]);
  }
  const cost=q[0][2]>-250?21:10;
  if(spent+cost>1910||rng()>.213+.189*Math.sin(i*.385+j*.79)+.094*Math.cos(i*.17-j*.49)||v[0][1]<44)continue;
  const t=.16+.68*rng(),s=rng()*(1-t);
  const point=v[0].map((value,k)=>value*t+q[0][k]*s+p[0][k]*(1-s-t));
  if(point[1]>43.3){fir(d,point,4.15+rng()*7.83,rng);spent+=cost;}
 }
}
// A white campanile and copper spire mark the little landing.
function chapel(d,x,y,z){
 const plaster=[.86,.774,.58],stone=[.462,.405,.304],roof=[.353,.09,.046],verdigris=[.045,.175,.156],slit=[.028,.029,.023];
 const {box,face}=d;
 box(x,y-.61,z,10.5,1.2,7.55,stone);
 box(x,y+2.05,z,8.25,4.2,5.37,plaster);
 for(const side of [-1,1]){
  const end=x+side*4.1;
  face([end,y+4,z-2.69],[end,y+4,z+2.69],[end,y+6,z],null,plaster);
  const e=z+side*3.08;
  face([x-4.5,y+3.92,e],[x+4.5,y+3.92,e],[x+4.5,y+6.17,z],[x-4.5,y+6.17,z],roof);
  for(const u of [-2.7,-.76,1.18]){
   box(x+u,y+2.29,z+side*2.69,.74,1.77,.084,slit);
   box(x+u,y+2.29,z+side*2.74,.41,1.42,.054,[.47,.248,.069,2]);
  }
 }
 const t=x+3.4,b=z+1.27;
 box(t,y+1.26,b+1.51,1.32,2.65,.15,slit);
 box(t,y+1.14,b+1.61,1.11,2.41,.12,[.204,.091,.039]);
 box(t,y+2.69,b+1.56,1.79,.24,.38,stone);
 for(const u of [-1,1])box(t+.73*u,y+1.29,b+1.57,.185,2.65,.25,stone);
 // The steps descend through the retaining wall to a timber landing.
 for(let i=0;i<16;i++)box(t,y-.81-i*.331,z+3.69+i*.499,1.96,1.51,.52,stone);
 for(const u of [-1,1]){
  const post=t+.91*u;
  d.rail([post,y+.78,z+3.69],[post,y-4.185,z+11.175],.094,slit);
  for(let i=0;i<=15;i+=3)d.rail([post,y-i*.331-.14,z+3.69+i*.499],[post,y-i*.331+.78,z+3.69+i*.499],.084,slit);
 }
 box(t,42.54,z+14.69,2.44,.31,6.9,[.217,.109,.066]);
 for(const u of [-1,1])for(const k of [12,14.8,17.55])box(t+1.08*u,41.51,z+k,.21,3.52,.21,[.09,.046,.021]);
 box(t,y+4.12,b,2.95,8.34,2.95,plaster);
 box(t,y+8.16,b,3.38,.39,3.38,stone);
 for(const u of [-1,1])for(const v of [-1,1])box(t+1.17*u,y+9.37,b+1.17*v,.54,2.44,.54,plaster);
 box(t,y+10.72,b,3.45,.46,3.45,plaster);
 d.tube([t,y+9.12,b],[t,y+9.98,b],.68,[.26,.15,.044],8,.34);
 d.tube([t,y+10.92,b],[t,y+11.91,b],2.32,verdigris,8,1.27);
 d.tube([t,y+11.91,b],[t,y+16.5,b],1.27,verdigris,8,.07);
 d.rail([t,y+16.3,b],[t,y+17.83,b],.122,stone);
 d.rail([t-.47,y+17.38,b],[t+.47,y+17.38,b],.13,stone);
}
function islet(d,x,z,r,h,rng,landmark){
 let prev;
 const phase=rng()*5,n=landmark?23:16;
 for(let j=0;j<4;j++){
  const ring=[];
  for(let i=0;i<n;i++){
   const a=i*2*Math.PI/n;
   const s=r*[1.17,1,.83,.51][j]*(1+(.162*Math.cos(a*4+phase)+.091*Math.sin(a*7)+.182*rng())*(1-j*.21));
   const y=j===0?40:42+h*[0,.097,.76,1][j]+(rng()-.54)*(j===2?2.3:.67);
   const p=[x+s*Math.cos(a)+s*.19*Math.sin(a),y,z+s*.75*Math.sin(a)];
   if(landmark&&p[2]>z+2){
    const notch=1-ease((Math.abs(p[0]-x-3.4)-2.1)/3);
    p[1]=Math.min(p[1],42+h-.29-.67*(p[2]-z-3.69)+7*(1-notch));
   }
   ring.push(p);
   if(j===2&&rng()<.76&&(!landmark||p[2]<z+2))fir(d,p,3.8+4.5*rng(),rng);
  }
  if(prev)for(let i=0;i<n;i++){
   const k=(i+1)%n,lum=.91+.24*Math.sin(i*3.21)+.15*Math.cos(i*1.836);
   const col=[[0,0,0],[.448,.41,.31],[.296,.271,.219],[.114,.159,.065]][j];
   d.face(prev[i],prev[k],ring[k],ring[i],col.map(t=>t*lum).concat(j===3?0:25));
  }
  prev=ring;
 }
 for(let i=0;i<n;i++)d.face(prev[i],prev[(i+1)%n],[x,42+h,z],null,[.137,.188,.067]);
 if(landmark)chapel(d,x,42+h+.42,z);
}
export function lake(d,height){
 let seed=916243;
 const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 headland(d,-1,height,rng);headland(d,1,height,rng);
 // Keep the chapel landing fixed when changing the forest density.
 seed=1287917496;
 islet(d,-19,-219,12.9,5.54,rng,true);
 islet(d,24,-316,7.6,3.3,rng,false);
 islet(d,15,-327,4.6,2.55,rng,false);
}
