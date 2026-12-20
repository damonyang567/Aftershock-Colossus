// The Meridian's stone is bonded to the wall. Each three-light window
// is a separate, recessed bronze unit. A hit can remove the glazing,
// the sash, or the load-bearing post behind the fluted pier.
import {sash} from './kit.js';
import {hash} from './matter.js';
import {windowBlinds} from './suites.js';

// Each group gives the left, picture and right shade drops in tenths.
// Read the four street bays followed by the three avenue bays, uphill.
// Leave the heist window clear, and keep the original room random stream.
const street=[
 ['000','183','310','002','140','978','003'],
 ['650','001','943','105','670','200','988'],
 ['012','840','306','000','012','759','401'],
 ['970','005','207','899','031','251','003'],
 ['001','481','000','103','724','005','593']
];
function linenDrop(side,level,bay,j){
 const slot=side===0?bay-8:4+(11-bay)/4;
 const drop=Number(street[level-1]?.[slot]?.[j]||0);
 const r=hash(bay+side*100,level,j+53);
 if(!drop||j!==1&&r<.186)return 0;
 return drop*.1+.045*(r-.5);
}

export function hotelBay(site,f,d,w,h,level,bay,rand,side){
 const e=.2375,a=.5375,b=w-a,head=h-.25,top=h-.45,sill=.55;
 const decorated=level===1||level===5;
 // Limestone returns and stepped arrises throw a real shadow across
 // the recessed jambs. A through cut exposes the thickness of the wall.
 for(const left of [true,false]){
  const edge=(u,y,z,v,Y,Z,m)=>d(left?u:w-v,y,z,left?v:w-u,Y,Z,m);
  edge(e,0,-.175,a,head,.1875,28);
  // On the two shorter elevations, finish the deep returns with a
  // single sandstone fillet. The long fronts retain their stepped
  // mouldings. Both profiles meet the same recessed window frame.
  if(side&1){
   edge(e,0,.1875,.325,head,.3625,28);
   edge(.325,sill,.1875,.4625,top,.3625,28);
   edge(.4625,sill,.1875,a,top,.3625,51);
  }else{
   edge(e,0,.1875,.325,head,.3,28);
   edge(.425,sill,.1875,a,top,.2375,51);
   edge(.4625,sill,.2375,a,top,.2875,28);
   edge(.5,sill,.2875,a,top,.325,51);
  }
 }
 d(a,top,-.175,b,head,.1875,28);
 d(.325,top,.1875,w-.325,top+.05,.325,51);
 d(.325,top+.05,.1875,w-.325,head,.25,28);
 // The enamelled frieze sits between two water tables. Only the
 // main string courses run right out over the piers.
 d(a,0,-.175,b,.375,.125,51);
 d(a,0,.125,b,.05,.225,28);
 d(a,.05,.125,b,.325,.15,35);
 d(a,.325,.125,b,.375,.2375,28);
 const count=decorated?11:9;
 // Retrofitted guest-room cooling follows the service stacks. Recess
 // the removable grille between the original ribs and the sill above.
 const cooled=side===0&&bay===9||side===1&&(bay===7||bay===11&&level<4);
 const centre=w*.5;
 for(let i=0;i<=count;i++){
  const x=a+.025+(b-a-.05)*i/count;
  if(cooled&&Math.abs(x-centre)<.605)continue;
  d(x-.025,.05,.15,x+.025,.325,.1875,decorated?51:55);
 }
 if(cooled){
  const u=centre-.5875,v=centre+.5875;
  d(u,.05,.15,v,.325,.2,level<3?54:36)[8]=.092;
  d(u+.025,.075,.2,v-.025,.3,.2125,29)[8]=.083;
  for(const h of [.125,.2,.275])d(u+.025,h,.2125,v-.025,h+.0125,.2375,54)[8]=.14;
  d(centre-.0125,.075,.2375,centre+.0125,.3,.25,36)[8]=.17;
 }
 d(a,.375,-.175,b,sill,.1875,28);
 d(.325,.375,.1875,w-.325,.4625,.25,51);
 d(.325,.4625,.1875,w-.325,sill,.4,28);
 if(decorated){
  d(.325,.2875,.2375,.5375,.375,.3125,28);
  d(w-.5375,.2875,.2375,w-.325,.375,.3125,28);
  d(.425,.075,.1875,a,.275,.225,51);
  d(b,.075,.1875,w-.425,.275,.225,51);
 }
 const wall=d.send(site,'wall',f,level,bay);
 // A broad picture light between two operable double hung sashes.
 // Keep the bright metal bead small compared to the iron surround.
 // Use the original picture light's shade schedule to set the blind.
 // The contract needs a completely open centre pane in the penthouse.
 const blinds=side<2&&!(level===5&&bay===10);
 const rails=[a,a+.075,1.35,1.45,w-1.45,w-1.35,b-.075,b];
 for(let j=0;j<8;j+=2){
  const x=rails[j],X=rails[j+1];
  d(x,sill,-.075,X,top,.075,29);
  d(x+.0125,sill,.075,x+.0375,top,.1,55);
 }
 for(let j=0;j<3;j++){
  const x=rails[2*j+1],X=rails[2*j+2];
  d(x,sill,-.075,X,sill+.075,.075,29);
  d(x,top-.075,-.075,X,top,.075,29);
  d(x,sill+.05,.075,X,sill+.075,.1,55);
  if(j===1)d(x,sill+.075,-.0125,X,top-.075,.0125,10);
  else{
   d(x,sill+.075,-.0125,X,1.7375,.0125,10);
   d(x,1.7375,-.05,X,1.7875,.05,29);
   d(x,1.7875,-.0125,X,top-.075,.0125,10);
  }
  // Preserve the room furnishing sequence as sash profiles change.
  const equipped=rand()>.49;
  const amount=equipped?rand():0;
  const linen=equipped&&rand()>.3?39:46;
  if(blinds&&j===1)continue;
  if(side<2){
   const fall=linenDrop(side,level,bay,j);
   if(fall>0){
    const bottom=top-.075-fall*(top-sill-.15);
    // Seat the roller against the bronze head. The fabric otherwise
    // floats one cell clear of both the sash and the lintel.
    d(x+.0125,top-.05,-.125,X-.0125,top-.0125,-.075,29)[8]=.1;
    const shade=d(x+.0125,bottom,-.1125,X-.0125,top-.05,-.0875,46);
    shade[10]=6;shade[8]=.072;
    d(x+.0125,bottom-.025,-.125,X-.0125,bottom,-.0875,40)[8]=.52;
   }
  }else if(equipped){
   const bottom=top-.075-(.14+amount*1.42);
   d(x,bottom,-.1125,X,top-.0125,-.075,linen);
   d(x,bottom-.025,-.125,X,bottom,-.075,40);
  }
 }
 sash(site,d,f,level,bay,wall);
 if(blinds){
  // Where an outer light already has linen, finish the slats at
  // its bronze mullion. Unshaded lights share one continuous blind.
  const left=linenDrop(side,level,bay,0)?rails[3]:rails[1];
  const right=linenDrop(side,level,bay,2)?rails[4]:rails[6];
  windowBlinds(site,f,d,level,bay,side,left,right,sill+.075,top,'hotel',linenDrop(side,level,bay,1));
 }
}

// A stone course returns around each corner once. The two orthogonal
// faces share only their edge, including the projecting roof mouldings.
export function hotelCap(d,w,h,i,count,side,level,top){
 const course=(base,high,front,m,back=.2375)=>{
  const turn=(side&1)?back:front;
  d(i?0:-turn,h+base,back,i===count-1?w+turn:w,h+high,front,m);
 };
 // The belt between guest rooms stops at the shafts. Only the
 // lobby, top guest floor and crown wrap over the entire colonnade.
 if(level>0&&level<4){
  const a=.2375,b=w-a;
  d(a,h-.25,a,b,h-.175,.3125,51);
  d(a,h-.175,a,b,h-.05,.275,28);
  d(a,h-.05,a,b,h,.3125,28);
  return;
 }
 const large=level===0||level===4;
 course(-.25,-.2,large?.4125:.325,51);
 course(-.2,-.0875,large?.3875:.3,28);
 course(-.0875,-.05,large?.4375:.3375,51);
 course(-.05,0,large?.45:.3625,28);
 if(!top)return;
 // The projecting modillion cornice has recessed coffers between
 // brackets. Its coping turns the corner above the parapet.
 course(0,.10,.3875,51,-.1125);
 course(.10,.275,.35,28,-.1125);
 course(.275,.325,.675,51,-.1125);
 course(.325,.425,.7375,28,-.1125);
 course(.425,.475,.8,28,-.1125);
 course(.475,.725,.3875,51,-.1125);
 course(.725,.8125,.475,28,-.15);
 for(let k=0;k<8;k++){
  const x=(k+.5)*w/8;
  d(x-.08125,h+.0125,.3875,x+.08125,h+.125,.5375,28);
  d(x-.09375,h+.125,.35,x+.09375,h+.2125,.6125,28);
  d(x-.125,h+.2125,.35,x+.125,h+.275,.7,28);
 }
 // Sections of raised parapet retain a stepped silhouette from below.
 if(i===0||i===count-1){
  const x=i===0?w-.7125:0;
  d(x,h+.8125,-.1125,x+.7125,h+.9875,.35,51);
  d(x,h+.9875,-.15,x+.7125,h+1.0625,.425,28);
 }
 for(const x of [.165,w-.165]){
  d(x-.1,h-.2,.3,x+.1,h-.0875,.425,51);
 }
}

// At the street corner an inlaid, engaged column turns from one
// frontage into the next. The projecting shaft, collar, carved capital
// and granite foot can all break away from their concrete core.
export function hotelPier(d,e,h,l,side,sides){
 const hero=sides.length===2&&sides.includes(0)&&sides.includes(1);
 // Positive local X is the direction of the next clockwise facade.
 const outside=sides.includes((side+1)&3);
 const course=(low,high,out,m)=>{
  d(-e,low,e,outside?out:e,high,out,m);
 };
 if(!hero){
  // A four-storey ashlar shaft. Keep the geometry in floor-length
  // sections so that striking its foot does not also erase its head.
  if(l>0&&l<5){
   const low=l===1?.4125:0,high=l===4?h-.65:h;
   if(l===1){
    course(0,.15,.425,51);
    course(.15,.2375,.4625,28);
    course(.2375,.35,.4,28);
    course(.35,.4125,.425,51);
   }
   course(low,high,.3625,28);
   if(l===4){
    course(high,high+.0875,.4,51);
    course(high+.0875,high+.275,.425,28);
    course(high+.275,high+.3375,.475,51);
    course(high+.3375,h-.25,.5,28);
    for(const x of [-.1625,0,.1625]){
     d(x-.0625,high+.0875,.425,x+.0625,high+.275,.45,28);
     d(x-.0375,high+.1875,.45,x+.0375,high+.275,.475,28);
    }
   }
   return;
  }
  const stone=l?28:20;
  course(0,.1625,.4125,stone);
  course(.1625,.2125,.4375,stone);
  course(.2125,.275,.4,28);
  course(.275,h-.55,.3625,28);
  for(const x of [-.2,.15])d(x,.275,.3625,x+.05,h-.55,.3875,51);
  course(h-.55,h-.475,.3875,51);
  course(h-.475,h-.325,.4125,28);
  course(h-.325,h-.25,.45,28);
  for(const x of [-.1625,0,.1625])d(x-.05,h-.45,.4125,x+.05,h-.35,.4625,51);
  return;
 }
 const base=l===0,capital=l===0||l===3||l===5;
 const foot=base?.525:l===1?.6:(l===2||l===3)?0:.1625;
 // The sculpted top of the long shaft sits directly below the sign.
 const end=l===1||l===2?h:l===3?3*h-8.35:h-(capital?.6375:.375);
 if(foot){
  course(0,foot-.0875,.4625,base?20:28);
  course(foot-.0875,foot-.0375,.4875,base?55:51);
  course(foot-.0375,foot,.4375,28);
 }
 // A broad corner rebate and sandstone inlays replace the narrow
 // sawtooth ridges that flashed between light and shadow from the
 // street. The profile below is specified in 12.5 mm increments.
 const rib=(u,v,r,m=28)=>d(u/80,foot,e,v/80,end,r/80,m);
 rib(-1,1,32,51);
 for(const [u,v,r,m] of [[1,7,32,28],[7,9,32,51],[9,15,32,28],[15,17,32,51],[17,19,32,28]]){
  rib(u,v,r,m);rib(-v,-u,r,m);
 }
 if(outside){
  rib(19,23,32);
  rib(23,25,32,51);
  rib(25,27,32);
  rib(27,32,27);
 }
 if(end===h)return;
 course(end,end+.05,.425,51);
 if(!capital){course(end+.05,h-.25,.45,28);return;}
 course(end+.05,end+.1125,.4625,28);
 // Carve a leaf-and-bead capital in positive relief. Use one piece
 // each for the base, cupped leaf, spreading tips and projecting crown.
 const rise=l===3?.475:.3125;
 course(end+.1125,end+rise,.425,51);
 const members=outside?7:5;
 for(let k=0;k<members;k++){
  const x=(k-2)*.1,low=end+.1125,high=end+rise;
  d(x-.0375,low,.425,x+.0375,high,.475,28);
  d(x-.025,low+.0625,.475,x+.025,high,.5125,28);
  if(l===3){
   const notch=high-(k%2?.175:.1125);
   d(x-.0375,notch,.5125,x+.0375,notch+.05,.5375,28);
   d(x-.025,notch+.05,.5125,x+.025,notch+.0875,.5625,28);
  }
 }
 const ledge=l===3?end+.6:h-.25;
 course(end+rise,ledge,.55,28);
 if(l===3){
  course(ledge,h-.25,.425,28);
  course(h-.25,h-.15,.45,51);
  course(h-.15,h-.0875,.5,28);
  course(h-.0875,h,.4125,28);
 }
}
