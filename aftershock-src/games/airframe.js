// Rescue 41. All dimensions are metres relative to the turbine mast.
// Hull rows, glazing, landing skids and control surfaces can be cut away.
// Weigh the actual shells so a row has the same inertia after a breach.
import {pen,letters} from '../solid/kit.js';
import {mass} from '../solid/runs.js';
export const pad=[-17.875,13.175,15.375];
export const rotor=[.026,1.6375,0],fan=[-6.525,.875,.166];
export const pod=[1.4625,-.475,1.4625];
const white=34,red=32,blue=33,dark=56,glass=47,silver=54,coal=29;
export const stations=[[-2.59,.17,.29,.16],[-2.36,.33,.261,.297],[-1.72,.637,.134,.632],
  [-1.27,.811,.034,.823],[-.78,.912,-.032,.916],[.64,.941,-.054,.958],
  [1.207,.926,-.079,.911],[1.884,.803,-.143,.768],[2.223,.667,-.191,.58],
  [2.527,.433,-.23,.373],[2.695,.241,-.257,.171],[2.768,.087,-.27,.063]];
export function aircraft(site){
 const d=pen(...pad);
 // Formed stock 31 carries the row index of the cuttable cabin.
 // Its laminated return shares the same curvature. Other fittings
 // use finish 29 and stay on their original solid.
 function sheet(x,y,z,X,Y,Z,m,key){
  const a=d(x,y,z,X,Y,Z,m);
  if(a&&key)a[10]=2048+key;
 }
 function left(x,y,z,X,Y,Z,m,key){sheet(x,y,-Z,X,Y,-z,m,key);}
 function pair(x,y,z,X,Y,Z,m,key){sheet(x,y,z,X,Y,Z,m,key);left(x,y,z,X,Y,Z,m,key);}
 function strut(x,y,z,X,Y,Z,m,w=.045,n=12){
  for(let i=0;i<n;i++){
   const f=i/n,g=(i+1)/n;
   const a=x+(X-x)*f,b=y+(Y-y)*f,c=z+(Z-z)*f;
   const A=x+(X-x)*g,B=y+(Y-y)*g,C=z+(Z-z)*g;
   d(Math.min(a,A)-w,Math.min(b,B)-w,Math.min(c,C)-w,
     Math.max(a,A)+w,Math.max(b,B)+w,Math.max(c,C)+w,m);
  }
 }
 // Loft the cabin from stations. Broad curved roof, square sliding
 // doors, wraparound chin windows, narrower tail gearbox.
 let lo=0;
 const pitch=.0875;
 for(let j=0;j<61;j++){
  const x=-2.59+pitch*j,X=x+pitch,t=x+pitch*.5;
  while(lo<stations.length-2&&stations[lo+1][0]<t)lo++;
  const L=stations[lo],R=stations[lo+1],k=(t-L[0])/(R[0]-L[0]);
  const mix=n=>L[n]+(R[n]-L[n])*k;
  const w=mix(1),e=mix(2),r=mix(3);
  for(let q=-10;q<10;q++){
   const a=(q+.5)*.1,y=e+q*.1*r,Y=y+.1*r;
   const z=w*Math.pow(Math.max(.001,1-Math.pow(Math.abs(a),2.51)),.426);
   if(z<.026)continue;
   const post=Math.abs(t-.77)<.053||Math.abs(t+.616)<.05||Math.abs(t-1.802+.29*y)<.054;
   const cockpit=t>.82&&y>-.343+(t-1.22)*.056&&y<.684-(t-1.13)*.076;
   const side=t>-.976&&y>-.039&&y<.599&&t<.74;
   const g=(side||cockpit)&&!post;
   const stripe=y>-.52&&y<-.277&&t<1.942;
   const m=g?glass:post&&y>-.245?dark:stripe?red:y<-.55?dark:y>.649?white:t>1.85?dark:white;
   const inner=Math.max(.002,z-(g?.029:.081));
   if(y<e-r*.812||y>=e+r*.764||z<=.114||t< -1.92||t>2.63){
    sheet(x,y,-z,X,Y,z,m,31+32*(q+10));
   }else{
    pair(x,y,inner,X,Y,z,m,31+32*(q+10));
    if(y<-.112&&t<-.89)sheet(x,y,-inner,X,Y,inner,y<-.54?17:11,31+32*(q+10));
   }
   if(g&&t>1.798&&t<2.687&&z>.14){
    // The inner laminate laps the next row instead of resting on
    // a single shared edge at the tightest turn of the nose.
    const z0=Math.max(.029,z-.056);
    pair(x,y,z0,X,Y,z+.009,glass,30+32*(q+10));
   }
  }
 }
 // Bulkheads and avionics under the glass.
 d(-1.197,-.69,-.717,-1.11,.576,.717,coal);
 d(-.964,-.789,-.721,1.892,-.653,.721,dark);
 d(1.78,-.56,-.719,2.291,-.189,.719,coal);
 d(2.377,-.272,-.033,2.734,.092,.033,dark);
 pair(.72,-.653,.114,1.25,-.324,.628,37);
 pair(.655,-.406,.14,.764,.259,.613,46);
 pair(.71,.192,.196,.863,.49,.468,37);
 pair(.98,-.361,.21,1.397,.026,.551,33);
 pair(1.121,.026,.26,1.381,.307,.516,56);
 pair(1.281,.119,.2375,1.414,.216,.531,11);
 for(const sign of [-1,1]){
  const c=(x,y,z,X,Y,Z,m)=>sign>0?d(x,y,z,X,Y,Z,m):left(x,y,z,X,Y,Z,m);
  c(-.644,-.616,.863,-.603,.533,.927,blue);
  c(.724,-.497,.854,.762,.559,.92,blue);
  c(-.791,-.232,.906,.728,-.18,.95,silver);
  c(-.592,-.119,.916,-.358,-.073,.973,dark);
  c(.84,-.433,.858,1.056,-.395,.939,dark);
  c(-1.168,-.611,.692,.824,-.567,.831,red);
  c(-1.4625,-.526,.63,-1.207,.234,.77,red);
  c(-.753,-.391,.929,.734,-.362,.952,white);
  // Tubular skids and raised noses.
  c(-1.945,-1.46,1.042,1.784,-1.355,1.135,dark);
  c(-1.129,-1.476,1.041,-.765,-1.46,1.143,silver);
  c(.781,-1.476,1.041,1.139,-1.46,1.144,silver);
  strut(1.73,-1.41,1.09*sign,2.213,-1.196,1.09*sign,dark,.049,9);
  for(const x of [-1.028,1.115]){
   strut(x,-.71,.536*sign,x,-1.383,1.095*sign,coal,.044,14);
   c(x-.077,-1.44,.99375,x+.077,-1.265,1.165,silver);
  }
  c(-1.231,-.939,.932,1.04,-.889,1.023,silver);
  c(-1.039,-.913,.587,-.956,-.803,.988,11);
  c(.896,-.913,.567,.979,-.803,.988,11);
  // Turbine nacelles, cooling louvers, exhaust rings.
  c(-1.611,.671,.111,.396,.989,.602,white);
  c(-1.467,.989,.185,.292,1.131,.533,red);
  c(-1.661,.735,.214,-1.286,1.043,.553,11);
  c(-1.824,.766,.245,-1.646,1.014,.52,silver);
  c(-1.851,.801,.273,-1.822,.989,.49,dark);
  c(-.938,.736,.602,-.127,.976,.636,coal);
  for(let i=0;i<10;i++)c(-.92+i*.075,.771,.635,-.89+i*.075,.951,.655,11);
  c(.321,.738,.177,.489,.959,.571,dark);
  c(-1.44,.059,.693,-1.228,.131,.7875,sign>0?52:53);
 }
 // Seven open tubes per pod. Cut the web between each pair of bores
 // from the same stock as the shell, with raised bands on the outside.
 const [nose,cy,cz]=pod,back=nose-1.575;
 const bands=[[back,.075,silver],[.175,.1,dark],[.85,.1,dark],[nose-.2,.075,red],[nose-.075,.075,silver]];
 for(let j=-8;j<8;j++){
  const y=cy+j*.025,Y=y+.025,h=Math.abs((j+.5)*.025);
  const w=Math.sqrt(.2*.2-h*h);
  const bore=Math.sqrt(Math.max(0,.05*.05-(h<.05?h:h-.125)**2));
  let edge=-w;
  if(bore>0)for(const center of h<.05?[-.125,0,.125]:[-.0625,.0625]){
   pair(back,y,cz+edge,nose,Y,cz+center-bore,blue);
   edge=center+bore;
  }
  pair(back,y,cz+edge,nose,Y,cz+w,blue);
  for(const [x,len,m] of bands){
   pair(x,y,cz-w-.0125,x+len,Y,cz-w,m);
   pair(x,y,cz+w,x+len,Y,cz+w+.0125,m);
  }
 }
 for(const [x,len,m] of bands){
  pair(x,cy+.2,cz-.075,x+len,cy+.2125,cz+.075,m);
  pair(x,cy-.2125,cz-.075,x+len,cy-.2,cz+.075,m);
  if(m===dark){
   pair(x,cy-.0375,.80,x+len,cy+.0375,cz-.2125,11);
   pair(x-.025,cy-.075,.838,x+len+.025,cy+.075,.97,silver);
  }
 }
 // Tapered tail, stabilisers and fin. Paint is part of each section.
 for(let j=0;j<52;j++){
  const f=j/52,x=-2.211-j*.0875,y=.267+.493*f,h=.274-.162*f,w=.279-.183*f;
  const m=j>41?red:white;
  d(x-.0875,y-h,-w,x,y-.025,w,m);
  d(x-.0875,y-.025,-w,x,y+.043,w,red);
  d(x-.0875,y+.043,-w,x,y+h,w,m);
 }
 d(-5.473,.582,-1.339,-4.794,.666,1.339,dark);
 pair(-5.502,.529,1.319,-4.814,.835,1.366,red);
 for(let j=0;j<32;j++){
  const y=.106+j*.0625,x=-6.079-y*.392;
  d(x-.292,y,-.08,x+.328,y+.0625,.08,j<5||j>=23&&j<27?white:red);
 }
 d(-7.164,2.106,-.081,-6.527,2.164,.081,11);
 d(-6.985,2.165,-.045,-6.797,2.242,.045,52);
 d(-6.67,.784,-.147,-6.402,1.016,.229,coal);
 d(-6.609,.823,.221,-6.431,.942,.272,silver);
 // Main gearbox, swash plate and rotor spider.
 d(-.346,.792,-.291,.353,1.16,.291,coal);
 d(-.198,1.143,-.172,.232,1.279,.172,54);
 d(-.064,1.245,-.088,.114,1.603,.088,11);
 d(-.263,1.401,-.233,.307,1.476,.233,54);
 d(-.164,1.536,-.186,.215,1.68,.186,coal);
 d(-.044,1.681,-.077,.112,1.756,.077,18);
 for(const sign of [-1,1])strut(-.186,1.21,.111*sign,.001,1.602,.195*sign,54,.022,7);
 // Chin searchlight, rescue winch, aerials, and the unit number.
 d(1.546,-.996,-.302,1.841,-.791,.193,coal);
 d(1.643,-1.085,-.176,1.921,-.855,.085,11);
 d(1.736,-1.109,-.157,1.941,-1.066,.044,18);
 d(-.616,.656,.626,-.443,.911,1.215,coal);
 d(-.644,.593,1.124,-.412,.846,1.315,23);
 d(-.564,.213,1.201,-.52,.652,1.245,11);
 d(-.547,-1.303,-.027,-.508,-.854,.027,11);
 strut(-1.586,.644,0,-1.95,1.332,0,11,.017,12);
 d(-1.817,-.142,.719,-.906,.342,.8,white);
 letters(d,"41",-1.33,-.081,.8,.05,56,1,.025);
 const runs=d.take();let kg=0;
 for(const a of runs)kg+=mass(a);
 for(const a of runs){
  a[8]=2912/kg;
  if(!a[10]&&[white,red,blue,dark,silver,coal,11].includes(a[6]))a[10]=2048+29;
 }
 const n=site.add('vehicle',runs,null,0,{tag:'Rescue 41'});
 n.aircraft=true;
 return n;
}
