// The skyline is surveyed in angular metres (one radian = 500 m).
// Each watershed has its own pass, spurs and snow line. Keeping the
// summits offset leaves parallax between the ranges from the air.
const sat=t=>Math.max(0,Math.min(1,t));
function grain(i,s){
 let x=Math.imul(i,15731)+s;
 x=Math.imul(x^(x>>>16),0x7feb352d);
 x=Math.imul(x^(x>>>15),0x846ca68b);
 return ((x^(x>>>16))>>>0)/4294967296;
}
function ridge(u,s){
 const i=Math.floor(u),t=u-i;
 return grain(i,s)*(1-t)+grain(i+1,s)*t;
}
const divides=[
 [-245,194,-193,159,-167,192,-135,181,-84,215,-67,202,-53,207,-13,169,10,180,22,175,58,221,67,216,88,236,105,209,119,213,164,173,188,193,218,181,245,195],
 [-245,155,-201,184,-160,161,-128,178,-111,171,-96,156,-82,162,-65,142,-43,136,-26,148,-18,145,4,170,17,174,29,190,43,173,55,171,73,154,94,150,118,173,141,158,152,163,186,193,204,178,224,183,245,162],
 [-245,114,-203,125,-155,96,-124,115,-100,111,-79,104,-42,72,-11,63,17,69,64,80,95,105,119,111,145,132,190,104,215,123,245,110]
];
function skyline(u,b,s){
 const v=divides[b];
 if(Math.abs(u)>245){
  const weight=sat((Math.abs(u)-245)/36);
  const flank=113+77*ridge(u/84,s)+25*ridge(u/43,s+5)-(b===2?45:0);
  return flank*weight+(u<0?v[1]:v[v.length-1])*(1-weight);
 }
 let i=2;
 while(u>v[i])i+=2;
 return v[i-1]+(v[i+1]-v[i-1])*(u-v[i-2])/(v[i]-v[i-2]);
}
function pass(d,b,N,H){
 const salt=[3151,463,177][b],rows=[];
 const radius=[623,440,316][b],span=[161,169,128][b];
 for(let i=0;i<=N;i++){
  const row=[],k=i/N*2-1;
  // Concentrate samples in the cove. The two outer shoulders are
  // mostly hidden and need only enough points to shape the horizon.
  const theta=k*(.436+k*k*(.293+.936*k*k*k*k));
  const u=theta*500,divide=skyline(u,b,salt);
  const high=divide+9*(ridge(u/12,salt+9)-.5)+3*(ridge(u/4.7,salt+11)-.5);
  const low=.5*divide+.25*(skyline(u-26,b,salt)+skyline(u+26,b,salt));
  const edge=sat((1.64-Math.abs(theta))/.47);
  for(let j=0;j<=H;j++){
   // Flare each spur outwards as it descends. Neighbouring gullies
   // share a fall line, so ice streams over the shoulder diagonally.
   const v=j/H,t=v*(1.48-.48*v),fall=1-t;
   const drift=(27*Math.sin(5*theta+salt)+13*Math.sin(15*theta+salt))*fall+
    (9*Math.cos(20*theta+salt)+4*Math.sin(36*theta))*Math.sin(fall*4.2);
   const a=theta+drift*(1-.65*fall*fall)/500;
   const fold=u+fall*(14+10*Math.sin(11*theta+salt))+5*Math.sin(8*fall+7*theta);
   const ravine=ridge((u+63*fall+5*Math.sin(11*fall))/16,salt+112)-.5;
   const rib=1-Math.abs(2*ridge(fold/13,salt+3)-1);
   const flute=1-Math.abs(2*ridge((fold+fall*13)/5.5,salt+7)-1);
   const spur=ridge(fold/38,salt+2)-.5;
   // Short cap ridges merge into a more continuous lower snowfield.
   const crest=low+(high-low)*t*t*t;
   // Sculpt broad, sunlit shelves near the divide and taper relief down
   // to the lake. Fine grain comes from the rock material, not the mesh.
   const shear=Math.sin(Math.PI*t);
   const shelf=ridge((fold-36*fall)/22,salt+51)-.5;
   const relief=(21*spur+5*(rib-.5)+2.3*(flute-.5)+13*shelf+16*ravine)*shear;
   const extra=b===2?112*sat((Math.abs(a)-.26)*2.3):0;
   const depth=radius+extra+t*span+12*Math.sin(8*a+salt)+7*Math.sin(15*a)+
    4*Math.sin(24*theta+3*t)+shear*(10*spur+2*rib+8*ravine);
   const h=-9+edge*((crest+9)*t+relief);
   const line=[174,144,161][b]+25*spur+33*(rib-.5)+18*(flute-.5)+31*shelf+29*ravine;
   row.push({p:[Math.sin(a)*depth,h,-Math.cos(a)*depth],
    snow:(h-line)*.067+.19,grade:.79+.26*spur+.15*rib+.06*flute+.18*ravine});
  }
  rows.push(row);
 }
 for(let i=0;i<=N;i++)for(let j=0;j<=H;j++){
  const q=rows[i][j],p=q.p;
  const a=rows[Math.max(i-1,0)][j].p,b1=rows[Math.min(i+1,N)][j].p;
  const c=rows[i][Math.max(0,j-1)].p,e=rows[i][Math.min(H,j+1)].p;
  const x=b1[0]-a[0],y=b1[1]-a[1],z=b1[2]-a[2],u=e[0]-c[0],v=e[1]-c[1],w=e[2]-c[2];
  const nx=y*w-z*v,ny=z*u-x*w,nz=x*v-y*u,len=Math.hypot(nx,ny,nz)||1;
  const n=[nx/len,ny/len,nz/len];
  const ice=sat(Math.min(1.16,q.snow)+(n[1]-.65)*3.6);
  const aspect=sat(.54-.72*n[0]+.19*n[1]);
  const granite=sat((p[1]-57)*.024);
  const stone=[.019+.096*granite,.058+.073*granite,.054+.119*granite];
  const hue=stone.map((base,k)=>{
   const rock=base*q.grade*(.51+.72*aspect);
   const cap=[.21,.36,.56][k]+[.79,.598,.359][k]*aspect;
   const color=rock+(cap-rock)*ice;
   return color+[.35,.045,0][b]*([.28,.416,.573][k]-color)*(1-.43*ice);
  });
  q.vertex=[p,[...hue,26],n];
 }
 for(let i=1;i<=N;i++)for(let j=1;j<=H;j++){
  const a=rows[i-1][j-1].vertex,b0=rows[i][j-1].vertex,c=rows[i][j].vertex,e=rows[i-1][j].vertex;
  if((i+j)%2){d.slope(a,b0,c);d.slope(a,c,e);}
  else{d.slope(a,b0,e);d.slope(e,b0,c);}
 }
}
export function alps(d){
 pass(d,0,240,12);
 pass(d,1,320,23);
 pass(d,2,220,8);
}
