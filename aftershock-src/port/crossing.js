// East Channel Bridge. A pair of weathered tied arches over the
// shipping lane, built well beyond the working limits of North Pier.
const enamel=[.091,.203,.199],under=[.041,.089,.085],rail=[.188,.299,.297],
 shoe=[.12,.129,.118],concrete=[.286,.26,.226],cap=[.431,.409,.357],
 soot=[.067,.076,.083],zinc=[.246,.248,.226],lamp=[1.,.481,.121,2],
 stripe=[.711,.621,.406],rust=[.326,.142,.055],stop=[.914,.042,.012,2];
export function crossing({steel,box,tube,rail:line,part,face,join}){
 const mid=123,z=-241,deck=21.4;
 const zAt=x=>z+.083*(x-mid);
 const site=(x,y,d=0)=>[x,y,zAt(x)+d];
 function span(a,b,y,q,d,w,c,h=w){steel(site(a,y,d),site(b,q,d),w,c,h);}
 for(const s of [-1,1]){
  // Ice noses, a high water mark and dark sills below the bearings.
  for(const [reach,height]of [[72,deck],[100,deck-1.12],[131,deck-5.31],[163,deck-9.7]]){
   const x=mid+s*reach;
   box(x,.17,zAt(x),6.11,1.48,23.44,shoe);
   box(x,1.05,zAt(x),5.72,.37,22.98,concrete);
   for(const d of [-7.89,7.89]){
    const u=zAt(x)+d;
    box(x,height*.5-.18,u,3.62,height-2.7,4.66,concrete);
    box(x,height*.5-.18,u+2.348,2.39,height-3.12,.11,cap);
    box(x,height-2.01,u,4.69,.92,5.41,cap);
    box(x,height-1.38,u,2.89,.59,3.76,shoe);
   }
   box(x,height-3.03,zAt(x),2.51,1.96,14.3,concrete);
  }
 }
 const arch=(t,side,lower=0)=>site(mid+t*72,22.91+(1-t*t)*(41.4-3.05*lower)-lower*1.46,side*(8.66-.65*(1-t*t)));
 // Sweep the four box girders along the exact parabola. Both
 // segments use the same section at a splice, with just two end
 // plates on an entire rib. No interpenetrating caps at the knuckles.
 function ribbon(s,lower,w,h,coat){
  let last=null;
  for(let j=-14;j<=14;j++){
   const t=j/14,p=arch(t,s,lower);
   const dy=-2*t*(41.4-3.05*lower),dz=.083*72+s*1.3*t;
   const xz=Math.hypot(72,dz),length=Math.hypot(xz,dy);
   const r=[-dz/xz,0,72/xz],up=[-dy*r[2]/length,xz/length,dy*r[0]/length];
   const corner=(u,v)=>p.map((a,k)=>a+.5*(w*r[k]*u+h*up[k]*v));
   const next=[corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1)];
   if(last)join(last,next,coat);
   else face(...next,coat);
   last=next;
  }
  face(...last,coat);
 }
 const top=[...enamel,4],foot=[...under,4],web=[...rail,4],wash=[.624,.854,.966,2];
 for(const side of [-1,1]){
  ribbon(side,0,1.09,.96,top);ribbon(side,1,.742,.642,foot);
  for(let j=0;j<28;j++){
   const a=j/14-1,b=(j+1)/14-1;
   const l=arch(a,side),r=arch(b,side),low=arch(a,side,1),high=arch(b,side,1);
   line(j&1?l:low,j&1?high:r,.446,web);
   if(j>=2&&j<=26&&!(j&1)){
    const p=low[2]+.449*side;
    // The uplighter sits on the outside of the lower flange.
    line([low[0]-.179,low[1]+.266,p],[low[0]+.179,low[1]+.266,p],.203,wash);
   }
   if(j>0){
    line(l,low,.373,top);
    const tie=site(l[0],deck-.35,side*8.56);
    line(tie,low,.173,zinc);
    box(tie[0],deck+.223,tie[2],.377,1.515,.452,enamel);
   }
   if(side===1&&j>1&&j<27){
    const opp=arch(a,-side);
    if(j%2===0)steel(l,opp,.373,enamel,.71);
    line(j&1?opp:l,j&1?r:arch(b,-side),.299,under);
   }
  }
  const crown=arch(0,side);
  tube(crown,[crown[0],crown[1]+1.61,crown[2]],.107,zinc,5);
  box(crown[0],crown[1]+1.676,crown[2],.46,.38,.472,stop);
 }
 const levels=[[-181,.08],[-163,11.7],[-131,16.09],[-100,20.28],[-72,deck],[72,deck],[100,20.28],[131,16.09],[163,11.7],[181,.08]];
 for(let j=1;j<levels.length;j++){
  const x0=levels[j-1][0]+mid,x1=levels[j][0]+mid;
  const y0=levels[j-1][1],y1=levels[j][1];
  span(x0,x1,y0-.666,y1-.666,0,17.06,soot,1.313);
  span(x0,x1,y0+.036,y1+.036,0,.45,stripe,.054);
  for(const s of [-1,1]){
   const k=s*8.64;
   span(x0,x1,y0-.69,y1-.69,k,.694,enamel,1.83);
   span(x0,x1,y0-1.59,y1-1.59,k,.919,rail,.151);
   span(x0,x1,y0+.45,y1+.45,k,.428,concrete,.65);
   line(site(x0,y0+1.16,k),site(x1,y1+1.16,k),.179,rail);
   const sections=Math.ceil((x1-x0)/4.34);
   for(let i=0;i<sections;i++){
    const t=(i+.36)/sections,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t;
    line(site(x,y-1.53,k+s*.371),site(x,y+1.22,k+s*.371),.159,i%8?rail:rust);
   }
  }
 }
 for(let j=-8;j<=8;j++){
  const x=mid+j*16.93,s=j%2?1:-1;
  const n=levels.findIndex(q=>q[0]>=x-mid);
  const [a,u]=levels[n-1],[b,v]=levels[n];
  const y=u+(v-u)*(x-mid-a)/(b-a);
  line(site(x,y+.16,7.88*s),site(x,y+6.71,7.88*s),.176,zinc);
  line(site(x,y+6.71,7.88*s),site(x,y+7.31,5.15*s),.137,zinc);
  box(x,y+7.34,zAt(x)+5.134*s,.378,.279,1.324,lamp);
 }
 // The lorries pass behind the masonry at either end of the bridge.
 const colours=[[.601,.594,.539],[.294,.054,.031],[.324,.359,.4],[.106,.152,.207],[.655,.258,.05]];
 for(let i=0;i<15;i++){
  const s=i%2?1:-1,trailer=i%4===1||i===6,base=1.69+Math.floor(i/2)%2*3.41;
  // Fixed ordering within a lane, so fast vehicles never pass through slow ones.
  part((s===1?2:3)+((Math.floor(i/4)*.25+(i%4)*.116+.087*Math.sin(11.45*i)+.062)%1));
  const length=trailer?10.41:4.38,w=trailer?2.45:1.91,d=base*s,l=length*.5;
  box(0,.471,d,length,.54,w,soot);
  if(trailer){
   box(-s*1.12,2.044,d,length-2.27,2.81,w,colours[i%5]);
   box(s*(l-1.074),1.601,d,2.08,2.33,w,stripe);
   box(s*(l-.915),2.123,d,1.891,.76,w+.022,soot);
  }else{
   box(0,.877,d,length,.54,w,colours[i%5]);box(-.13,1.326,d,2.776,.47,w*.92,soot);
   box(-.184,1.614,d,2.486,.14,w*.953,colours[i%5]);
  }
  // Surface-mounted twin headlamps and brake light lenses. Match
  // both heights to the visible end panels, including the high box.
  for(const k of [-.72,.72])for(const end of [-1,1]){
   const x=s*end*(l+.011),a=d+k;
   const y=trailer?1.052:.91;
   face([x,y-.096,a-.182],[x,y+.096,a-.182],[x,y+.096,a+.182],[x,y-.096,a+.182],end>0?wash:stop);
  }
 }
 part(0);
}
