// Beyond the playable seawall. All the steel below is a true section,
// including in the district shadow, shop fronts and river. The working
// crane, cars, signal bridge and track in the yard remain separate.
const under=[.034,.046,.051],blue=[.068,.124,.137],enamel=[.479,.123,.048],
 rust=[.227,.081,.039],ivory=[.617,.584,.439],deck=[.308,.315,.304],
 zinc=[.199,.238,.244],lamp=[.933,.523,.216,2],glass=[.113,.155,.183,1],
 rubber=[.013,.019,.022],coal=[.073,.084,.087],red=[.866,.036,.011,2];

function luffingCrane({box,steel,rail,tube}){
 const x=-7.77,z=-174.65,h=24.76;
 box(x+.075,.7,z+.025,6.37,1.4,6.37,deck);
 // Four legs and a single zig-zag on each side of the tower.
 const leg=(i,k)=>[x+1.04*(i===0||i===3?-1:1),1.4+k*(h-1.4)/8,z+1.04*(i<2?-1:1)];
 for(let j=0;j<4;j++){
  const next=(j+1)%4;
  steel(leg(j,0),leg(j,8),.257,rust);
  for(let i=0;i<8;i++){
   rail(leg(j,i),leg(next,i),.138,zinc);
   steel(leg(i%2?j:next,i),leg(i%2?next:j,i+1),.146,enamel);
  }
 }
 box(x-.09,h+.481,z,6.02,.962,4.362,rust);
 box(x+.142,h+1.86,z+1.052,2.273,1.796,1.754,ivory);
 box(x+.182,h+2.488,z+1.977,2.017,.761,.096,glass);
 box(x+.1,h+2.88,z+1.101,2.656,.244,2.082,enamel);
 for(let j=0;j<3;j++)box(x-2.03,h+1.294+j*.689,z-.738,1.64,.653,2.043,deck);
 // The hoist narrows toward the head sheave. Three chords and
 // staggered webs show daylight right through both faces of the jib.
 function station(i,k){
  const t=i/21,w=1-.59*t;
  const a=k===2?0:k===1?-w:w;
  return [x+24.1*t+a*.73,h+3.6+32.87*t-a*.516,z-5.97*t+(k===2?-1.54:.671)*w];
 }
 for(let k=0;k<3;k++){
  const p=station(0,k);
  steel([x+(k===1?-1.06:1.21),h+.864,p[2]],p,.308,rust);
  steel(p,station(21,k),.205,enamel);
  const m=(k+1)%3;
  for(let i=0;i<21;i++){
   const a=station(i,i%2?m:k),b=station(i+1,i%2?k:m);
   rail(a,b,.113,i>18?ivory:rust);
  }
 }
 const cap=station(21,0),hook=[cap[0],h+8.28,cap[2]];
 for(const a of [-.145,.145]){
  rail([cap[0],cap[1],cap[2]+a],[hook[0],hook[1],hook[2]+a],.067,under);
  const back=[x-1.98,h+5.733,z+7*a];
  rail(back,station(17,1),.065,under);
  steel([x+1.343,h+.872,z+8*a],back,.179,rust);
 }
 box(...hook,.68,1.02,.61,enamel);
 box(hook[0],hook[1]-.43,hook[2],.703,.205,.664,under);
 tube(station(21,1),cap,.38,rust,7);
 box(cap[0],cap[1]+.468,cap[2],.218,.284,.223,red);
}

function shed(d,z,n,tint){
 const {face,box,rail}=d;
 // The coping ends at 181.81 m. Leave a service lane between these
 // small transfer sheds and the existing stone buildings at 188 m.
 const a=183.39,b=187.35,h=4.71;
 const length=n*5.46,mid=z+length*.5;
 box(185.03,.218,mid,4.56,.427,length+.35,deck);
 box(185.57,2.067,mid,3.238,3.27,length-.108,coal);
 for(let i=0;i<n;i++){
  const p=z+i*5.46,q=p+5.46,j=p+2.73;
  const l=[a,h,p],r=[a,h,q],t=[a,h+1.72,q-.68];
  const L=[b,h,p],R=[b,h,q],T=[b,h+1.72,q-.68];
  face(l,L,T,t,i%2?blue:zinc);face(t,T,R,r,glass);
  face(l,t,r,null,tint);face(R,T,L,null,tint);
  rail(l,t,.145,under);rail(t,T,.133,zinc);
  box(a+.047,4.169,j,.103,1.027,5.412,blue);
  box(a-.019,4.08,j,.05,.575,4.948,glass);
  box(183.697,2.043,p+.115,.573,3.18,.23,tint);
  box(183.866,1.929,j,.168,2.967,4.781,i%3===1?under:tint);
  if(i%3!==1)for(let k=0;k<4;k++)box(183.77,.856+k*.673,j,.034,.053,4.624,zinc);
  for(const s of [-1,1]){
   const y=j+s*2.108;
   rail([a-.91,3.44,y],[a-.07,4.544,y],.061,under);
   box(183.344,.85,y,.154,.85,.164,i%2?ivory:enamel);
  }
  if(i%2===0)box(183.49,3.392,j,.25,.119,1.679,lamp);
 }
 box(183.343,3.552,mid,1.71,.16,length+.16,zinc);
 box(182.474,3.492,mid,.058,.277,length+.218,tint);
}
export function quay(d){
 d.part(0);
 luffingCrane(d);
 shed(d,-99.48,6,blue);shed(d,-55.63,4,rust);shed(d,-24.51,3,blue);shed(d,2.25,6,rust);
 const {box,rail,tube}=d;
 // Recessed gate lamps, rubber rubbing tyres and a ladder in the
 // open berths give the eye a continuous scale along the tide line.
 for(let j=0;j<19;j++){
  const z=31.2-j*7.84;
  if(j%3===1){
   const y=8.83+.62*(j%2);
   tube([182.214,.115,z],[182.214,y,z],.112,under,6,.077);
   rail([182.214,y,z],[180.429,y-.16,z],.118,under);
   box(180.514,y-.278,z,.784,.174,.374,zinc);
   box(180.514,y-.397,z,.686,.068,.308,lamp);
  }
  if(j%5===2){
   for(const k of [-1,1])rail([181.003,-1.341,z+k*.387],[181.003,.817,z+k*.387],.072,enamel);
   for(let k=0;k<6;k++)rail([181.003,-1.014+k*.327,z-.382],[181.003,-1.014+k*.327,z+.382],.064,ivory);
  }else{
   tube([181.185,-.584,z],[180.756,-.584,z],.519,rubber,9);
   tube([180.754,-.584,z],[180.713,-.584,z],.256,coal,8);
  }
 }
}
