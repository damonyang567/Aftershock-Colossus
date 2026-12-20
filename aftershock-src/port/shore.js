import {office,keelHouse} from './riverside.js';
// The opposite shore is a freight terminal. It occludes a second
// district on the higher ground, with VHF relays on the crest.
const zinc=[.233,.257,.262],lead=[.081,.104,.122],rust=[.326,.093,.034],
 bone=[.689,.654,.581],primer=[.572,.133,.037],red=[.954,.041,.019,2],
 concrete=[.37,.346,.291],foil=[.586,.601,.583],tar=[.026,.035,.044],
 redlead=[.288,.049,.025],lamp=[.997,.615,.232,2];
const cargo=[[.473,.094,.038],[.614,.301,.034],[.022,.163,.175],[.054,.118,.164],[.336,.361,.346],[.394,.057,.038]];
function crane(d,x,z,h,angle){
 const {box,steel,rail,tube}=d;
 const c=Math.cos(angle),s=Math.sin(angle);
 const p=(u,y,v=0)=>[x+c*u-s*v,y,z+s*u+c*v];
 // Walking frame. The hoist rides above the quay on two rails.
 for(const k of [-1,1]){
  const a=p(0,h*.48,k*2.577);
  for(const m of [-1,1]){
   const t=p(5.19*m,.767,k*4.764);
   box(...t,2.635,1.241,3.62,lead);
   steel(t,a,1.037,primer,1.111);
   rail(p(5.19*m,1.32,k*4.764),p(0,h*.332,-k*2.577),.386,rust);
  }
  steel(p(-6,.98,k*4.764),p(6,.98,k*4.764),.691,primer);
 }
 box(x,h*.48,z,10.84,1.176,7.12,primer);
 tube(p(0,h*.48+.524),p(0,h*.48+1.217),3.17,lead,10);
 box(...p(-1.84,h*.48+2.496),6.411,2.747,4.091,bone);
 box(...p(1.69,h*.48+3.14),3.39,1.533,3.004,lead);
 const point=(t,j,k)=>p(1.9+31.83*t,h*.48+3.3+t*(h*.52-4)+j*1.551,k*(1.05-.41*t));
 for(const k of [-1,1]){
  const end=p(-6.23,h*.8,k*1.713);
  for(const j of [0,1])steel(point(0,j,k),point(1,j,k),.303,primer);
  steel(p(0,h*.48+3,k*1.951),end,.492,primer);
  steel(p(-7.77,h*.48+1.13,k*1.935),end,.327,rust);
  rail(end,point(1,1,k),.137,lead);
  rail(end,point(.58,1,k),.129,lead);
  for(let i=0;i<15;i++)rail(point(i/15,i%2,k),point((i+1)/15,1-i%2,k),.168,rust);
  lineCable(k);
  function lineCable(side){
   const end=point(.987,0,side);
   rail(end,[end[0],h*.45,end[2]],.128,lead);
  }
 }
 for(let i=1;i<=9;i++)rail(point(i/9,0,-1),point(i/9,0,1),.221,primer);
 box(...point(1,1,0),1.145,.83,1.191,bone);
 box(...p(33.36,h*.444),2.51,.939,1.778,lead);
 box(...p(-6.23,h*.8),.39,.466,.394,red);
 box(...p(-5.22,h*.482+2),3.382,3.14,4.21,zinc);
}
function terminal(d,r){
 const {box,tube,rail}=d;
 // Submerged skirt, scuffed piles and dock lights at the far end.
 box(128.17,-.199,-307.351,195.4,3.671,25.17,concrete);
 box(126.02,1.502,-294.653,188.69,.351,.411,zinc);
 for(let i=0;i<27;i++){
  const x=36.58+6.89*i;
  box(x,-.56,-294.283,.536,4.17,.423,tar);
  if(i%4===0){
   rail([x,1.53,-295],[x,11.14,-295],.208,zinc);
   box(x,11.194,-295,2.544,.484,.312,lamp);
  }
 }
 for(let row=0;row<3;row++)for(let j=0;j<20;j++){
  const count=1+Math.floor(r()*(row?4:2)),x=34+j*10.52,z=-302.81-row*4.61;
  for(let k=0;k<count;k++){
   const col=cargo[Math.floor(r()*cargo.length)];
   box(x,2.975+k*2.673,z,10.22,2.531,2.451,col);
  }
 }
 crane(d,93,-301.8,42.11,1.917);crane(d,119,-301.8,38.88,1.157);crane(d,193,-301.1,36.41,1.918);
 // The sloped hoppers and intake gallery sit over the last sidings.
 for(let i=0;i<7;i++){
  const p=138.21+i*5.836;
  tube([p,.71,-324.17],[p,26.171,-324.17],2.816,concrete,10);
  tube([p,26.172,-324.17],[p,28.287,-324.17],2.94,zinc,10,.812);
 }
 box(155.57,29.37,-324.17,37.94,2.186,2.839,zinc);
 box(176.2,17.202,-324.17,7.64,34.53,9.708,foil);
 box(175.13,34.942,-324.17,10.16,1.144,10.665,lead);
 for(const x of [49,56]){
  tube([x,-1,-348],[x,41.8,-348],2.394,concrete,10,1.291,true,false);
  for(let j=0;j<5;j++)tube([x,41.8+j*3.5,-348],[x,45.3+j*3.5,-348],1.291,j%2?bone:redlead,10,1.291,false,j===4);
  box(x,59.69,-348,.555,.45,.495,red);
 }
}
function quarters(d,r){
 const facade=[[.222,.153,.117],[.378,.328,.278],[.213,.224,.207],[.096,.174,.218],
  [.322,.364,.393],[.236,.177,.113],[.201,.211,.203],[.316,.307,.291],[.154,.217,.237]];
 for(let k=0;k<3;k++){
  const z=-361-k*112;
  let x=-312+21*r();
  while(x<644){
   const a=13+r()*22,b=11+r()*26,u=x+a*.5,w=z-r()*58;
   const dist=1.097*Math.exp(-(((u-22+k*11)/122)**2))+.807*Math.exp(-(((u-308)/131)**2));
   const l=7+Math.floor((.3+r()*.731)*(5+10*k+(dist*(6+11*k))));
   const h=Math.max(5,Math.round(l*.812))*3.381;
   const id=Math.floor(r()*facade.length);
   const color=[...facade[id],10+id];
   const setback=r()>.42&&l>14;
   const mast=r()>.77?4+r()*19:0;
   // Keep the exchange's foundations and the radio station lot clear.
   const reserved=Math.abs(u+136)<17.1+a*.5&&Math.abs(w+479)<16.2+b*.5||
    Math.abs(u-415)<28+a*.5&&Math.abs(w+521)<22.7+b*.5;
   if(!reserved){
    const plan=Math.abs(Math.round(u*17+w*7))%8;
    const form=k===2&&u>6&&u<24?1:k===2&&u>217&&u<237?0:plan;
    const glass=form===1||form===2;
    const finish=glass&&h>82?(form===1?[.067,.154,.193,19]:[.173,.253,.286,14]):color;
    office(d,u,w,a,b,h,finish,form,setback,mast);
   }
   x+=a+3.8+r()*15.18;
  }
 }
 keelHouse(d);
}
// A new split crown above the eastern landings. The outside ribbons
// continue through the wind gap. They also catch the late side light.
function exchange({box,steel,face,rail}){
 const x=415,z=-521;
 const blue=[.052,.132,.187,19],silver=[.394,.425,.435],dark=[.093,.167,.207,13];
 for(const s of [-1,1]){
  const w=s===1?21.336:25.719,h=s===1?157.398:133.83;
  const u=x+s*(w*.5+1.116),v=z+s*4.39;
  box(u,h*.5,v,w,h,34.85,blue);
  const a=u-w*.5,b=u+w*.5,y=h+3.78,f=v+17.423,g=v-17.423;
  face([a,h,f],[b,h,f],[b,y,f],[a,y+13.73,f],dark);
  face([a,h,g],[b,h,g],[b,y,g],[a,y+13.73,g],dark);
  face([a,h,g],[a,h,f],[a,y+13.73,f],[a,y+13.73,g],blue);
  face([b,h,g],[b,h,f],[b,y,f],[b,y,g],blue);
  face([a,y+13.73,f],[b,y,f],[b,y,g],[a,y+13.73,g],silver);
  for(const k of [a,b]){
   const top=k===a?y+13.73:y;
   for(const w of [f,g])box(k,top*.5,w,1.311,top,1.34,silver);
  }
  steel([a,y+13.73,f],[b,y,f],1.419,silver,1.319);
  for(let i=0;i<3;i++)box(u,44.87+i*32.313,v,w+.495,1.163,35.573,lead);
  box(a,y+14.183,f,.626,.838,.656,red);
 }
 box(x,84,z,9.416,8.718,16.614,zinc);
 box(x,62,z,9.416,6.33,18.79,dark);
 // The radio relay is offset from the ridge of the older warehouses.
 const a=-136,b=-479;
 box(a,45.39,b,33.21,90.78,30.91,[.254,.216,.168,12]);
 box(a,95.11,b,21.71,8.68,24.186,zinc);
 for(const j of [-1,1])rail([a+4*j,99,b],[a,129,b],.907,lead);
 rail([a,101,b],[a,138,b],.654,zinc);
 box(a,138,b,.916,1.226,.858,red);
}
function eastEnd(d,r){
 const {box,tube}=d;
 // The southern prospect has a lower profile, so the mill remains
 // visible across the basin, even at street level.
 for(let k=0;k<3;k++){
  let z=-309+19*r();
  while(z<310){
   const w=17+21*r(),depth=12+18*r(),x=331+58*k+12*r(),u=z+depth*.5;
   const l=3+Math.floor((7+k*7+14*Math.exp(-(((u-71)/69)**2)))*(.197+.769*r()));
   const h=l*3.381;
   const tint=r();
   const c=tint<.26?[.093,.143,.161,13]:tint<.64?[.314,.227,.17,12]:[.233,.232,.233,16];
   const plan=(Math.floor(113*tint)+k)%8;
   office(d,x,u,w,depth,h,c,plan,h>59&&tint<.624);
   z+=depth+3.1+18*r();
  }
 }
 for(const z of [-176,-164,-152]){
  tube([305,-2,z],[305,41,z],2.393,concrete,8,1.469,true,false);
  for(let i=0;i<4;i++)tube([305,41+i*3.45,z],[305,44.45+i*3.45,z],1.469,i%2?bone:redlead,8,1.469,false,i===3);
  box(305,55.1,z,.58,.641,.731,red);
 }
 box(303.3,9.51,-164,28,21.4,41,[.341,.147,.081,10]);
}
export function shore(d){
 let n=4118;
 const r=()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);
 terminal(d,r);quarters(d,r);exchange(d);eastEnd(d,r);
 // Close the street grid behind the transfer apron and the eastern
 // works. The far hill skirt rises through the back of this ground.
 const works=[.087,.082,.074,23],y=-.044;
 d.face([-610,y,-355],[355,y,-355],[355,y,-749],[-610,y,-749],works);
 d.face([355,y,355],[738,y,355],[738,y,-749],[355,y,-749],works);
 d.face([-610,y,355],[-355,y,355],[-355,y,-355],[-610,y,-355],works);
 // Use the same triangle budget as the old six rows. The backs of
 // folds join at shared vertices. The altitude at the foot of a gully
 // controls how much of the marine layer sits in front of the trees.
 const line=[],width=198;
 const bell=t=>Math.exp(-t*t);
 for(let i=0;i<=width;i++){
  const x=-811+1670*i/width;
  const row=[];
  for(let j=0;j<=4;j++){
   const u=x+2.51*r(),t=Math.max(0,1-(Math.abs(u-40)/810)**6);
   const bend=11*Math.sin(u*.032+j*.64)+5*Math.cos(u*.077-j*.832);
   const h=u-j*8+bend;
   const spine=48*bell((h+395)/178)+26*bell((h-528)/128);
   const valley=Math.abs(Math.sin(.046*h+.64*Math.sin(.119*h)));
   const crag=9*valley+3.7*Math.sin(.121*h+j)+.9*Math.cos(.276*h)+3.6*r();
   const crest=34+spine+12*Math.sin(.015*h+j*.72)+7*Math.cos(.03*h-j*.19)+crag;
   const y=-8+t*[0,.36,.76,.94,1][j]*crest;
   const z=-645-63*j-12.3*r()-bend;
   row.push([u,y,z]);
  }
  line.push(row);
 }
 // Estimate the same normal at a vertex regardless of which of its
 // six incident triangles is being drawn. The crests retain parallax.
 const field=line.map((row,i)=>row.map((p,j)=>{
  const l=line[Math.max(0,i-1)][j],h=line[Math.min(width,i+1)][j];
  const a=row[Math.max(0,j-1)],b=row[Math.min(4,j+1)];
  const dx=h[0]-l[0],dy=h[1]-l[1],dz=h[2]-l[2];
  const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
  const x=dy*w-dz*v,y=dz*u-dx*w,z=dx*v-dy*u;
  const len=Math.hypot(x,y,z);
  const exposed=Math.min(1,Math.max(0,.5+.057*(2*p[1]-l[1]-h[1])));
  return [p,[exposed,j*.25,r(),24],[x/len,y/len,z/len]];
 }));
 for(let i=1;i<=width;i++)for(let j=1;j<=4;j++){
  const a=field[i-1][j-1],b=field[i][j-1],c=field[i][j],e=field[i-1][j];
  d.slope(a,b,c);d.slope(a,c,e);
 }
}
