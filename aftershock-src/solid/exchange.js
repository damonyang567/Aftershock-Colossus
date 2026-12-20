// The arcade and the bonded sheds are freestanding cuttable structures.
// Keep the two service lanes open through each bay, including under the
// drums. The public street and pier slabs already supply their floors.
import {pen,cylinder,gauges,stock} from './kit.js';
import {raised} from './signmaker.js';
import {registerFruit,streetTray} from './harvest.js';
import {priceCard} from './priceCards.js';
import {mountTitle} from './clockwork.js';
import {canvasPieces,marketDrop} from './marketCanvas.js';

function pavilion(s,x,z,title,paint,wall,turn,h){
 const d=pen(x,.15,z,turn);
 const e=h-1.21;
 // Masonry piers, open entrance and rear delivery door. Window panes
 // stop one cell inside the reveals so there are no double surfaces.
 for(const side of [-1,1]){
  for(const end of [-1,1]){
   const u=side*4.18,v=end*3;
   d(u-.22,0,v-.22,u+.22,h,v+.22,wall);
   d(u-.28,0,v-.28,u+.28,.42,v+.28,20);
   d(u-.32,h-.21,v-.32,u+.32,h,v+.32,28);
  }
  const a=side*4.18;
  d(a-.1,0,-2.78,a+.1,1.16,2.78,wall);
  d(a-.1,e,-2.78,a+.1,h,2.78,wall);
  for(let k=0;k<=5;k++){
   const t=-2.75+1.1*k;
   d(a-.075,1.16,t-.03,a+.075,e,t+.03,11);
   if(k<5){
    const plate=d(a-.0125,1.16,t+.03,a+.0125,e,t+1.07,10);
    if(title==='PRODUCE'&&side<0)plate[10]=7;
   }
  }
  for(const v of [-3,3]){
   const l=side<0?-3.96:1.38,r=side<0?-1.38:3.96;
   d(l,0,v-.12,r,.84,v+.12,wall);
   d(l,.84,v-.17,r,.96,v+.17,28);
   const plate=d(l,.96,v-.025,r,e,v+.025,10);
   if(title==='PRODUCE'&&v>0)plate[10]=7;
   for(const t of [l,(l+r)*.5,r])d(t-.044,.96,v-.082,t+.044,e,v+.082,11);
  }
 }
 for(const v of [-3,3])d(-3.96,e,v-.17,3.96,h,v+.17,wall);
 d(-4.56,h,-3.4,4.56,h+.18,3.4,5);
 d(-4.61,h+.18,-3.44,4.61,h+.24,3.44,29);
 d(-4.46,e+.11,3.18,4.46,h-.08,3.36,paint);
 const legend=raised(d,title,0,e+.276,3.36,.675,.166,true);
 if(turn===2)shopFront(d,title,paint,e,h);
 else{
  d(-4.45,e-.11,3.12,4.45,e,4.06,paint);
  for(let k=0;k<5;k++)d(-4.18+k*1.73,e-.18,3.73,-2.82+k*1.73,e-.11,3.86,18);
 }
 const shop=s.add('prop',stock(gauges(d.take(),'prop')),null,0,{tag:title});
 mountTitle(s,shop,turn,legend,title==='PRODUCE'?canvasPieces(shop,x,z):[]);
 if(turn===2){shopGoods(s,d,title,paint);return;}
 // Cuttable stacks of packed timber with independently breakable bands.
 for(const side of [-1,1]){
  const p=pen(x,.15,z,turn),a=side*2.84;
  for(let j=0;j<3;j++){
   const y=j*.49;
   p(a-.78,y,-1,a+.78,y+.48,1,j%2?8:9);
   for(const v of [-.69,.69])p(a-.8,y,v-.035,a+.8,y+.48,v+.035,30);
  }
  s.add('prop',stock(p.take()),null,0,{tag:'Pallet'});
 }
}
// Canvas, the two open glazed leaves and the pendant lights are cut
// with the shell. All merchandise rests on its own removable furniture.
function shopFront(d,title,paint,e,h){
 const produce=title==='PRODUCE',fish=title==='FISH',coffee=title==='COFFEE';
 const cloth=produce?38:fish?33:coffee?46:60;
 const trim=coffee?24:55;
 // Front and return valances share the same pitched binding. The short
 // return shades the produce bins facing Eighth, away from the alley.
 function canopy(p,width,panels){
  const shade=(a,b,k,c,f,z,m)=>{
   const run=p(a,b,k,c,f,z,m);
   run[8]=.094;if(m===60)run[10]=6;
   if(produce&&k===4.5){
    // A deep fold occupies more cells but has the same areal weight
    // as the five-centimetre lap. Identify it by its binding finish.
    const axis=width<3?0:2;
    run[8]=.094*4/(run[axis+3]-run[axis]);run[10]=2;
   }
  };
  p(-width,e-.05,3.125,width,e+.075,3.2,29)[8]=.061;
  const top=e-.225;
  // Sew a striped border around the leading roll of the red canvas.
  // The last twenty centimetres turn down into the hanging valance.
  const courses=produce?11:13;
  for(let j=0;j<courses;j++){
   const y=e+.075-j*(produce?.0275:.025),z=3.2+j*.1;
   shade(-width,y-.05,z,width,y,z+.1,cloth);
  }
  p(-width,top-.125,4.375,width,top-.05,4.4625,29)[8]=.082;
  for(const u of [-width+.15,width-.2]){
   p(u,top-.125,3.1,u+.05,top-.0625,4.375,trim);
   p(u,top-.0625,3.15,u+.05,e-.05,3.2,29);
  }
  const pitch=width*2/panels;
  for(let j=0;j<panels;j++){
   const a=j*pitch-width,b=a+pitch;
   const band=coffee?46:fish?33:j%2?39:cloth;
   if(!produce){
    const bottom=top-(fish?.2625:coffee?.325:j%2?.3125:.3625);
    shade(a,bottom,4.5,b,top,4.5375,band);
    shade(a,bottom-.0375,4.5,b,bottom,4.55,band===39?cloth:39);
    continue;
   }
   // Each alternating panel is a cut of its own. The stock and
   // the fitted binding use the same drops at the centres of the cuts.
   const l=j?a+(j%2?1:-1)*pitch*.12:a;
   const r=j+1===panels?b:b+(j%2?-1:1)*pitch*.12;
   shade(l,top-.05,4.3,r,top,4.5,band);
   const cuts=j%2?2:3;
   for(let k=0;k<cuts;k++){
    const [drop,out]=marketDrop(width<3,j,(k+.5)/cuts);
    const bottom=top-drop,lip=4.525+Math.max(0,out);
    const x=l+(r-l)*k/cuts,X=l+(r-l)*(k+1)/cuts;
    const bound=cuts===3&&k===1;
    shade(x,bottom+(bound?.025:0),4.5,X,top,lip,band);
    if(bound)shade(x,bottom,4.5,X,bottom+.025,lip,39);
   }
  }
  if(fish||coffee)shade(-width,top-.1,4.5375,width,top-.0625,4.55,39);
 }
 canopy(d,4.425,fish||coffee?1:produce?13:19);
 if(produce)canopy((a,b,k,c,t,f,m)=>d(-f-1.125,b,a,-k-1.125,t,c,m),2.75,9);
 // Set the glass doors open against the reveals. The closest pull is
 // still more than 1.22 metres from the through path on each side.
 d(-1.375,2.275,2.925,1.375,2.3625,3.125,paint);
 d(-1.375,2.3625,2.99,1.375,e,3.0125,10);
 for(const side of [-1,1]){
  const leaf=(a,b,k,c,t,f,m)=>d(side<0?-c:a,b,k,side<0?-a:c,t,f,m);
  leaf(1.2875,0,2.9125,1.3625,e,3.125,paint);
  leaf(1.3125,.025,1.7125,1.375,.3125,2.9125,paint);
  leaf(1.3,.0875,1.7375,1.3125,.225,2.8875,trim);
  for(const z of [1.7125,2.8375])leaf(1.3125,.3125,z,1.375,2.25,z+.075,paint);
  leaf(1.3125,2.1625,1.7875,1.375,2.25,2.8375,paint);
  leaf(1.3375,.3125,1.7875,1.3625,2.1625,2.8375,10);
  leaf(1.25,.875,1.725,1.3125,1.275,1.775,trim);
  leaf(1.4,2.275,3.025,3.96,2.325,3.1125,paint);
  leaf(1.4,.7625,3.12,3.96,.825,3.175,trim)[8]=.095;
  leaf(1.4,.1625,3.12,3.96,.7625,3.15,paint)[8]=.086;
  leaf(1.4,.075,3.12,3.96,.1625,3.1875,29)[8]=.081;
  // A bracket carries a downlight just inside the front hem.
  const u=2.625*side;
  if(produce&&side<0){
   // The end light under the valance is the main bulb in this shell.
   // Its wide reflector throws light onto the handcart and its board.
   d(-4.375,e-.4625,4.15,-3.625,e-.35,4.4875,trim)[8]=.044;
   d(-4.3125,e-.5625,4.1875,-3.6875,e-.4625,4.45,18)[10]=4;
  }else{
   d(u-.3125,e-.4,4.3125,u+.3125,e-.35,4.4375,29);
   d(u-.26,e-.4375,4.3375,u+.26,e-.4,4.4125,fish?50:18)[10]=fish?0:4;
  }
  // Stepped brass shades and opal light over the window merchandise.
  const y=fish?2.7:2.4875;
  d(u-.025,y+.225,1.6125,u+.025,h,1.6625,29)[8]=.051;
  d(u-.1125,y+.125,1.525,u+.1125,y+.225,1.75,trim)[8]=.041;
  d(u-.2125,y+.075,1.425,u+.2125,y+.125,1.85,paint)[8]=.045;
  d(u-.25,y+.0375,1.3875,u+.25,y+.075,1.8875,trim)[8]=.046;
  d(u-.1875,y-.025,1.45,u+.1875,y+.0375,1.825,fish?50:18)[10]=fish?0:4;
 }
}

// A pair of grocer's cases, one for preserves and one for bottles and
// provisions. The falling edge of each shelf carries a separate opal
// strip or a shaded tungsten lamp. All surfaces belong to the furniture.
function provisions(d,left,right,avenue,paint){
 const oak=9;
 const pack=(a,y,k,b,t,f,m)=>{
  const r=d(a,y,k,b,t,f,m);r[8]=.118;
  if(m===57||m===63||m===23||m===38||m===32||m===31)r[10]=5;
  return r;
 };
 d(left,0,1.1,right,.1375,1.625,40)[8]=.193;
 d(left,.1375,1.1,right,2.3,1.1375,avenue?35:40)[8]=.098;
 d(left,.1375,1.1375,right,1.,1.575,paint)[8]=.015;
 for(const x of [left,right-.0625])d(x,1.,1.1375,x+.0625,2.3,1.6375,oak)[8]=.317;
 for(const y of [1.,1.4,1.8,2.2]){
  d(left+.0625,y,1.1375,right-.0625,y+.05,1.7,oak)[8]=.273;
  if(y===1.)continue;
  // Set the diffuser ahead of the faces on the shelf. The cornice
  // shields direct glare but the products receive the working light.
  const l=y===2.2?right-.925:left+.125,r=y===1.4?left+.925:right-.125;
  const lamp=d(l,y-.0375,1.6125,r,y,1.6875,18);
  lamp[8]=.075;lamp[10]=y===1.8?4:3;
  d(left+.075,y-.025,1.6875,right-.075,y,1.7125,55)[8]=.048;
 }
 const jar=(x,y,front,w,h,m,paper)=>{
  pack(x-w,y,front-2*w,x+w,y+h,front,m);
  pack(x-w+.0125,y+h,front-2*w+.0125,x+w-.0125,y+h+.0375,front-.0125,paper===57?55:35);
  pack(x-w+.0125,y+.0375,front,x+w-.0125,y+h-.0375,front+.0125,paper);
 };
 const bottle=(x,y,z,h,m,band)=>{
  pack(x-.08125,y,z-.1625,x+.08125,y+h,z,m);
  pack(x-.0375,y+h,z-.1125,x+.0375,y+h+.0875,z-.05,m);
  pack(x-.05,y+h+.0875,z-.125,x+.05,y+h+.1125,z-.0375,55);
  pack(x-.06875,y+.0375,z,x+.06875,y+h-.025,z+.0125,band);
 };
 for(let i=0;i<3;i++){
  const y=1.05+.4*i;
  if(i===(avenue?2:1)){
   // Amber cider, dark green oil and taller clear lemonade bottles.
   for(let j=0;j<7;j++){
    if(j===(avenue?4:2))continue;
    bottle(left+.2375+j*.2625,y,1.55-(j%3)*.0375,.2-.025*(j%2),j<3?35:avenue?63:31,j<3?57:23);
   }
  }else if(i===(avenue?1:2)){
   for(let j=0;j<5;j++){
    const x=left+.2875+.3625*j;
    jar(x,y,1.49+.0375*(j%3),j===3?.1375:.1125,j<3?.175:.225,
     (avenue?[38,32,38,63,31]:[23,31,23,35,35])[j],j===3?23:57);
   }
  }else{
   // Folded paper bags with a pressed top, in two uneven groups.
   for(let j=0;j<5;j++){
    const x=left+.1125+j*.375;
    const h=y+.2125+.0375*(j%3),z=1.55-(j%2)*.0625;
    pack(x,y,1.1875,x+.2875,h,z,j<2?63:57);
    pack(x+.0375,h,1.3125,x+.25,h+.0375,1.3875,j<2?9:46);
    if(j!==3)pack(x+.05,y+.0375,z,x+.2375,y+.1375,z+.0125,j<2?57:35);
   }
  }
 }
}

// The short leg of the Eighth Avenue case is a juice counter behind
// the front glass. A continuous kickboard and butcher block turn the
// corner. Urns, taps, cup stacks and light are all removable stock.
function juiceCounter(draw){
 const d=(a,b,k,c,t,f,m)=>draw(a,b,k+.35,c,t,f+.35,m);
 const thin=(...args)=>{
  const a=d(...args);a[8]=.061;return a;
 };
 // Bridge to the rear of the cabinet, clear of the open door leaf.
 for(const [a,b,k,f] of [[-3.3125,-2.85,.825,1.8375],[-3.3125,-1.4875,1.8375,2.4]]){
  thin(a,0,k,b,.125,f,40);
  d(a,.125,k,b,.9625,f,35)[8]=.016;
  d(a,.9625,k,b,1.0375,f,9)[8]=.47;
 }
 for(const x of [-3.3125,-1.5625])thin(x,1.0375,1.8375,x+.075,2.3125,1.9375,35);
 thin(-3.3125,2.3125,1.8375,-1.4875,2.3875,2.475,35);
 thin(-3.2375,2.275,2.325,-1.5625,2.3125,2.4,18)[10]=3;
 thin(-3.3125,2.2625,2.425,-1.4875,2.3125,2.475,55);
 for(const [x,m,h] of [[-2.4875,23,.5],[-1.75,38,.3875]]){
  // One deep steel drip tray under each tap. A coloured lever sits
  // above the downward-facing brass nozzle, in front of the urn.
  thin(x-.2375,1.0375,1.875,x+.2375,1.0875,2.5,54);
  thin(x-.1875,1.0875,1.9125,x+.1875,1.475,2.3125,56);
  thin(x-.0375,1.3875,2.3125,x+.0375,1.45,2.4375,55);
  thin(x-.025,1.3375,2.3875,x+.025,1.3875,2.4375,55);
  thin(x-.025,1.45,2.4,x+.025,1.55,2.4375,m)[10]=5;
  const spun=(r,y,t,n,c)=>{
   cylinder((...args)=>{
    const a=thin(...args);
    if(n===m){a[8]=.41;a[10]=5;}
   },x,y,2.1125,r,t,n,c);
  };
  spun(.225,1.475,.05,54,5);
  spun(.2125,1.525,h,m,7);
  spun(.225,1.525+h,.05,54,5);
  spun(.15,1.575+h,.0375,55,3);
  thin(x-.05,1.6125+h,2.0625,x+.05,1.6625+h,2.1625,56);
  thin(x-.09375,1.65,2.325,x+.09375,1.75,2.3375,57)[10]=5;
 }
 // Splayed paper rims, staggered as the stacks are used up.
 for(const [z,h] of [[1.9875,.3375],[2.2375,.225]]){
  const x=-2.8625;
  thin(x-.075,1.0375,z-.075,x+.075,1.0375+h,z+.075,57);
  for(let i=0;i<3;i++){
   const y=1.0375+h+.0125*i;
   thin(x-.0875,y,z-.0875,x+.0875,y+.0125,z+.0875,i===1?38:39);
  }
 }
}

function shopGoods(s,d,title,paint){
 const produce=title==='PRODUCE',fish=title==='FISH',bakery=title==='BAKERY';
 const coffee=title==='COFFEE',flowers=title==='FLOWERS';
 function send(tag,layout){
  const runs=gauges(d.take(),'furniture');
  for(const a of runs)if(a[6]===18&&!a[10])a[10]=4;
  const node=s.add('furniture',stock(runs),null,0,{tag});
  if(layout!==undefined)registerFruit(s,node,layout);
 }
 // Two walk-around cases behind the glazing. Keep sightlines between
 // the goods, and leave room behind both to get to the delivery door.
 const packets=produce?[32,31,35,23,38]:flowers?[35,41,62,38,39]:
  fish?[33,54,34,62,35]:bakery?[63,39,9,57,40]:[40,46,63,35,57];
 for(const side of [-1,1]){
  const x=side*2.75,left=x-1.025,right=x+1.025;
  if(produce){
   // The case on the short return faces Eighth Avenue. Both backboards
   // face into the shop. The centre aisle and both door swings stay free.
   const casePen=side<0?(a,b,k,c,t,f,m)=>d(-1.6875-f,b,a+2.9,-1.6875-k,t,c+2.9,m):d;
   provisions(casePen,left,right,side<0,paint);
   if(side<0)juiceCounter(d);
   send(title+' shelves');
   continue;
  }
  const rail=fish?54:coffee?40:9;
  for(const u of [left,right-.075])d(u,0,1.125,u+.075,2.3,1.625,rail)[8]=fish?.039:.3;
  d(left,.1,1.0875,right,2.3,1.125,fish?34:40)[8]=fish?.056:.217;
  d(left+.075,.1375,1.125,right-.075,1.,1.575,paint)[8]=.012;
  d(left,1.,1.125,right,1.0625,1.7,rail)[8]=fish?.048:.375;
  // Caddies, labelled jars, paper sacks and trays in staggered rows.
  for(let row=0;row<3;row++){
   const y=1.0625+row*.4;
   d(left+.075,y+.3625,1.125,right-.075,y+.4,1.675,rail)[8]=fish?.069:.427;
   if(row===2)d(left+.1,y+.325,1.5875,right-.1,y+.3625,1.65,fish?50:18);
   for(let i=0;i<6;i++){
    const k=(i+2*row+(side>0?3:0))%5;
    if(k===2&&i===row+1)continue;
    const a=left+.1375+.3*i,b=a+.2375;
    const top=y+.1625+.0375*((i+3*row+(side>0?1:0))%4);
    d(a,y,1.2375,b,top,1.5125,packets[k])[8]=.046;
    d(a+.025,y+.05,1.5125,b-.025,y+.125,1.525,k===3?paint:57);
    if((row+i)%3===1)d(a+.025,top,1.2625,b-.025,top+.0375,1.4875,fish?54:55)[8]=.067;
   }
  }
  send(title+' shelves');
 }
 if(produce){
  // Stagger the stock both in height and in depth. Each outside
  // display has its own lamps, independent from the cases inside.
  orchard(d,-3.2,.925,31,23,1,0);
  send('Orchard crate',0);
  orchard(d,-2.15,.7125,32,38,0,1);
  send('Orchard crate',1);
  handcart(d,-4.375);
  send('Orchard crate',6);
  const side=(a,b,k,c,t,f,m)=>d(-f-1.1,b,a,-k-1.1,t,c,m);
  orchard(side,-.75,.7875,35,3,0,2);
  send('Eighth Avenue fruit',2);
  orchard(side,.375,1.,23,3,-1,3);
  send('Eighth Avenue fruit',3);
 }
 if(flowers){
  for(const x of [-3.275,-2.5,2.71]){
   // Rolled zinc buckets, folded bouquets and tall loose blooms.
   d(x-.225,0,3.525,x+.225,.1,3.975,29)[8]=.041;
   d(x-.2,.1,3.55,x+.2,.6,3.95,35)[8]=.04;
   d(x-.2375,.6,3.5125,x+.2375,.6625,3.9875,54)[8]=.092;
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
    const u=x+(i-1)*.145,z=3.75+(j-1)*.145,y=.88+((i*3+j*2)%5)*.0875;
    d(u-.0375,.6625,z-.0375,u+.0375,y,z+.0375,42);
    d(u-.1,y-.15,z-.05,u+.1,y-.0625,z+.05,i===1?14:58);
    d(u-.075,y,z-.075,u+.075,y+.1375,z+.075,[38,23,39,32][(i+j+(x>0?1:0))%4])[8]=.12;
   }
   send('Cut flowers');
  }
 }
 if(fish||bakery){
  for(const x of [-2.7125,2.7125]){
   const a=x-.9625,b=x+.9625;
   const edge=fish?54:55;
   d(a+.075,0,3.4375,b-.075,.15,4.0125,29)[8]=.029;
   d(a,.15,3.375,b,.8,4.075,fish?33:40)[8]=.029;
   d(a,.8,3.35,b,.875,4.1,edge)[8]=.057;
   d(a+.05,.875,3.4,b-.05,.975,4.05,fish?34:9)[8]=.157;
   for(const u of [a,b-.05])d(u,.875,3.375,u+.05,1.3125,4.1,edge);
   d(a+.05,.875,4.05,b-.05,1.3125,4.075,10);
   d(a,1.3125,3.375,b,1.3375,4.1,10);
   d(a,1.3375,4.0375,b,1.3875,4.1125,edge);
   d(a+.05,1.2625,3.3875,b-.05,1.3125,3.45,fish?50:18);
   for(let j=0;j<2;j++)for(let i=0;i<4;i++){
    const u=x+(i-1.5)*.4375,z=3.575+j*.275;
    if(fish){
     d(u-.1375,.975,z-.075,u+.1375,1.0625,z+.075,54)[8]=.081;
     d(u-.2,.9875,z-.0875,u-.1375,1.0375,z+.0875,33)[8]=.072;
     d(u-.1125,1.0625,z-.035,u+.0875,1.0875,z+.035,36)[8]=.083;
     d(u+.0875,1.025,z+.075,u+.1125,1.05,z+.0875,29);
    }else{
     d(u-.175,.975,z-.08125,u+.175,1.0625,z+.08125,63)[8]=.114;
     d(u-.1375,1.0625,z-.0625,u+.1375,1.1125,z+.0625,9)[8]=.13;
     for(const k of [-.075,.0625])d(u+k,1.1125,z-.05,u+k+.025,1.125,z+.05,39);
    }
   }
   send(fish?'Fish on ice':'Bread case');
  }
 }
 if(coffee){
  // A twin-group machine with two hoppers, a steam wand and a cup
  // rail. Two stools stand on the public side of the serving ledge.
  d(1.775,0,2.,3.65,.975,2.7,40)[8]=.058;
  d(1.7125,.975,1.95,3.7125,1.05,2.775,28)[8]=.31;
  d(2.075,1.05,2.0875,3.35,1.15,2.7,54)[8]=.067;
  d(2.075,1.15,2.0875,3.35,1.6,2.25,29)[8]=.059;
  d(2.075,1.6,2.0875,3.35,1.8125,2.6875,24)[8]=.026;
  for(const u of [2.4,3.025]){
   d(u-.1375,1.8125,2.2125,u+.1375,2.0875,2.5,40);
   d(u-.1625,2.0875,2.1875,u+.1625,2.125,2.525,54);
   d(u-.1,1.5,2.375,u+.1,1.6,2.625,54);
   d(u+.1,1.5125,2.4375,u+.25,1.55,2.4875,29);
   d(u-.075,1.15,2.425,u+.075,1.3,2.575,34);
   d(u+.075,1.2125,2.4625,u+.125,1.2625,2.5375,34);
  }
  d(3.2625,1.275,2.585,3.2875,1.6,2.61,54);
  send('Espresso machine');
  d(-3.9,.9625,3.225,-1.55,1.0375,3.675,40)[8]=.47;
  for(const u of [-3.45,-2.]){
   d(u-.0375,0,3.3125,u+.0375,.9625,3.3875,29)[8]=.067;
   d(u-.075,1.0375,3.3875,u+.075,1.2125,3.5375,57);
   d(u-.0875,1.2125,3.375,u+.0875,1.25,3.55,29);
  }
  send('Coffee bar');
  for(const u of [-3.35,-2.1]){
   d(u-.2,0,3.86,u+.2,.05,4.26,29)[8]=.075;
   d(u-.05,.05,4.01,u+.05,.675,4.11,55)[8]=.05;
   d(u-.2,.675,3.86,u+.2,.75,4.26,8);
   d(u-.225,.75,3.835,u+.225,.825,4.285,46);
   send('Counter stool');
  }
 }
}

function orchard(p,x,h,colour,other,lamp,layout){
 const rail=[9,35,40,8][layout];
 for(const a of [-.4625,.4])for(const b of [3.35,3.975])
  p(x+a,0,b,x+a+.0625,h-.05,b+.0625,40);
 // A shallow galvanized flat for squash, a low boarded tomato box,
 // a strapped orange crate and the pear packer's narrow cedar boards.
 const slats=layout===2?2:layout===3?4:3;
 for(let j=0;j<slats;j++){
  const step=.5625/slats,y=h-.6375+j*step,t=y+step-(layout===2?.05:.025);
  const paint=layout===2?(j?40:54):layout===1?(j===1?8:35):layout===3?(j===2?9:8):9;
  if(layout===1&&j===2){
   // Leave a real grip in the top board beside the tomato price.
   p(x-.475,y,4.0375,x+.475,y+.05,4.075,paint)[8]=.096;
   p(x-.475,y+.05,4.0375,x+.15,t-.05,4.075,paint)[8]=.096;
   p(x+.375,y+.05,4.0375,x+.475,t-.05,4.075,paint)[8]=.096;
   p(x-.475,t-.05,4.0375,x+.475,t,4.075,paint)[8]=.096;
  }else p(x-.475,y,4.0375,x+.475,t,4.075,paint)[8]=paint===54?.027:paint===35?.096:.33;
  for(const u of [-.4875,.4625])p(x+u,y,3.35,x+u+.025,t,4.0375,layout===2?40:9)[8]=.43;
 }
 if(layout===0||layout===2){
  for(const k of [-.4625,.4125]){
   const y=h-(layout===0?.6375:.3875);
   p(x+k,y,4.075,x+k+.05,h,4.1,layout===0?30:54)[8]=.058;
   for(const v of [y+.05,h-.0875])p(x+k+.0125,v,4.1,x+k+.0375,v+.025,4.1125,29)[8]=.11;
  }
 }
 p(x-.475,h-.05,3.3375,x+.475,h,4.075,8)[8]=.42;
 // The hand-worn edge has a short repaired section and a lower bite.
 const notch=lamp?-.225:.175;
 p(x-.475,h,4.0375,x+notch,h+.075,4.075,rail)[8]=.28;
 p(x+notch,h,4.0375,x+notch+.0875,h+.0375,4.075,8)[8]=.28;
 p(x+notch+.0875,h,4.0375,x+.475,h+.0625,4.075,9)[8]=.28;
 streetTray(p,x,h,3.975,colour,other,layout);
 if(lamp>0){
  // One orange has rolled against the foot of the rack.
  const fallen=p(x-.4625,0,4.0375,x-.3375,.125,4.1625,31);
  fallen[8]=.089;fallen[10]=5;
 }
 const offset=[.0875,-.1,.15,-.125][layout];
 priceCard(p,x+offset,h-[.45,.425,.3875,.4875][layout],4.075,layout);
 if(lamp<0){
  // A return box with an open handhold, stowed on the lower rack.
  p(x-.4,.05,3.4125,x+.4,.0875,4.2,8)[8]=.44;
  for(const a of [-.4,.375])p(x+a,.0875,3.475,x+a+.025,.3125,4.1625,9)[8]=.43;
  p(x-.4,.0875,4.1625,x+.4,.1875,4.2,9)[8]=.37;
  for(const a of [-.4,.125])p(x+a,.1875,4.1625,x+a+.275,.2625,4.2,9)[8]=.37;
  p(x-.4,.2625,4.1625,x+.4,.3125,4.2,9)[8]=.37;
 }
 if(lamp){
  // Swung over the front lip so the fruit and price both catch the
  // warm source. The lamp comes away if the clamp is shot off.
  const a=x+lamp*.4375;
  p(a-.025,h,3.3375,a+.025,1.975,3.3875,29)[8]=.083;
  p(a-.025,1.975,3.3375,a+.025,2.025,4.35,29)[8]=.083;
  p(a-.175,1.9125,4.225,a+.175,1.975,4.425,55)[8]=.045;
  p(a-.275,1.875,4.175,a+.275,1.9125,4.475,35)[8]=.053;
  p(a-.2375,1.8,4.2,a+.2375,1.875,4.45,18);
 }
}

// A two-wheel market barrow at the outer pier. The handles carry a
// framed slate, with a shallow tray of greens sitting under the offer.
function handcart(d,x){
 const p=(a,b,k,c,t,f,m)=>d(x+a,b,k,x+c,t,f,m);
 for(const u of [-.3875,.3125]){
  p(u,0,3.8375,u+.075,.3,3.9875,37)[8]=.32;
  for(const k of [3.7625,3.9875])p(u,.075,k,u+.075,.225,k+.075,37)[8]=.32;
  const hub=u<0?u-.025:u+.075;
  p(hub,.1125,3.875,hub+.025,.1875,3.95,54)[8]=.12;
  p(u+.0125,.3,3.9,u+.0625,.45,3.9375,54)[8]=.073;
  p(u,0,3.375,u+.075,1.9125,3.45,9);
  p(u-.0125,1.9125,3.3625,u+.0875,2.,3.4625,40);
 }
 p(-.45,.45,3.45,.45,.5125,4.125,8)[8]=.38;
 for(const u of [-.45,.4125])p(u,.5125,3.45,u+.0375,.7625,4.125,9)[8]=.54;
 for(const k of [3.45,4.0875])for(const y of [.5125,.65]){
  const slat=p(-.4125,y,k,.4125,y+.1125,k+.0375,63);
  slat[8]=.167;slat[10]=5;
 }
 for(let j=0;j<2;j++)for(let i=0;i<4;i++){
  const a=(i-1.5)*.2,z=3.65+j*.2625,t=.825+.05*((i*3+j)%4);
  p(a-.075,.5125,z-.075,a+.075,t-.15,z+.075,39)[8]=.175;
  p(a-.0875,t-.15,z-.1,a+.0875,t,z+.1,(i+j)%2?14:58);
  p(a-.075,t,z-.05,a+.0375,t+.0625,z+.075,i%2?58:42);
 }
 p(-.4375,1.05,3.45,.4375,1.8875,3.5,9)[8]=.25;
 p(-.3875,1.1,3.5,.3875,1.8375,3.525,56)[8]=.065;
 priceCard(p,0,1.55,3.525,7);
 p(-.325,1.525,3.525,.325,1.55,3.5375,23)[8]=.078;
 priceCard(p,0,1.125,3.525,6);
}

export function exchange(s){
 // Face the southern market back toward the main corner. Keep Eighth
 // Avenue and the rocket car starting grid clear down the middle.
 for(const [x,name,paint,wall,h] of [[-23,'FLOWERS',35,25,4.22],[-12,'FISH',33,7,4.78],[-1,'PRODUCE',32,26,4.22],[24.5,'BAKERY',35,7,4.51],[34.35,'COFFEE',33,25,4.51]]){
  pavilion(s,x,58.55,name,paint,wall,2,h);
 }
 // West of the container lanes, two opposing loading docks and a
 // grain battery leave a straight fire lane through the freight yard.
 pavilion(s,-51,-120,'IMPORTS',33,26,1,6.4);
 pavilion(s,-51,-133,'EXPORTS',35,7,1,6.4);
 pavilion(s,-25,-134,'CUSTOMS',32,25,3,5.25);
 for(const x of [-54,-48,-42,-29,-23]){
  const p=pen(x,.15,-145),h=x< -40?14.6:9.4;
  cylinder(p,0,0,0,2.56,.46,5,16);
  cylinder(p,0,.46,0,2.33,h,36,20,2.24);
  for(const y of [1.1,h-2,h-.35])cylinder(p,0,y,0,2.39,.18,32,20,2.33);
  for(let j=0;j<4;j++)cylinder(p,0,h+.46+j*.24,0,2.42-.56*j,.24,54,16);
  cylinder(p,0,h+1.42,0,.41,.61,11,8);
  s.add('prop',stock(gauges(p.take(),'prop')),null,0,{tag:'Grain silo'});
 }
}
