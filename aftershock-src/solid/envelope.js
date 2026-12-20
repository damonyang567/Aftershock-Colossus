import {foyer} from './marquee.js';
import {pen,sash} from './kit.js';
import {hotelBay,hotelPier,hotelCap} from './meridian.js';
import {hash} from './matter.js';
import {cell,S} from './runs.js';
import {windowBlinds} from './suites.js';
// Round a shared origin before adding one-cell profiles. At half-cell
// ties the opposite face can arrive a few ulps below the same grid line.
const datum=n=>cell(n+1e-10)*S;
// Window units replace the bottom of a selected double-hung sash.
// The side closures bear on the sill. Case, brackets and coil share
// the existing removable sash, including when the room breaks away.
function windowUnit(d,left,right,y,compact){
 const a=left+(compact?.1125:.0375),b=right-(compact?.05:.0625);
 const top=y+(compact?.3125:.375),face=compact?.4875:.6;
 const coat=compact?54:34;
 d(left,y,.0375,a,top,.075,36)[8]=.047;
 d(b,y,.0375,right,top,.075,36)[8]=.047;
 d(a,y,-.075,b,top,face,coat)[8]=compact?.082:.074;
 d(a+.025,y+.025,face,b-.025,top-.025,face+.0125,29)[8]=.093;
 const fins=compact?4:5;
 for(let j=0;j<fins;j++){
  const lip=y+.05+j*.0625;
  d(a+.025,lip,face+.0125,b-.025,lip+.0125,face+.0375,compact?36:54)[8]=.116;
 }
 const rib=compact?a+.175:b-.1625;
 d(rib,y+.025,face+.0375,rib+.025,top-.025,face+.05,coat)[8]=.092;
 for(let k=0;k<2;k++){
  const x=k?b-.0875:a+.05;
  d(x,y-.05,.125,x+.0375,y,face-.025,11)[8]=.16;
  d(x,y-.2,.282,x+.0375,y-.05,.32,11)[8]=.16;
 }
 // A gap behind the return admits air to the coil on both sides.
 d(a-.0125,y+.05,.2375,a,top-.0625,face-.0625,11)[8]=.078;
 d(b,y+.05,.2375,b+.0125,top-.0625,face-.0625,11)[8]=.078;
 return top;
}
// The mill and depot use five steel casements. The three centre lights
// over a loading door have no sill or bars below the transom. Dimension
// the masonry and the frames from the same six jambs, including the
// outside pair, so none of the iron has to be cut back out of the wall.
function factoryBay(site,f,d,w,h,level,bay,door){
 const a=.45,b=w-a,head=h-.25,top=head-.2375,sill=.925,rail=.0375;
 const pitch=(b-a-rail)/5,mid=door?2.425:(sill+top-rail)*.5;
 const mill=f.name==='Linen Mill';
 d(.2375,0,-.175,a,head,.1375,26);
 d(b,0,-.175,w-.2375,head,.1375,26);
 d(a,top,-.175,b,head,.2,mill?25:20);
 for(let k=0;k<(door?2:1);k++){
  const x=k?a+4*pitch+rail:a,X=door&&!k?a+pitch:b;
  d(x,0,-.1375,X,sill,.0875,26);
  d(x,sill-.075,.0875,X,sill,.2,20);
 }
 d.send(site,'wall',f,level,bay);
 for(let j=0;j<=5;j++){
  const x=a+j*pitch,base=!door||j===0||j===5?sill:j===1||j===4?0:mid;
  d(x,base,-.075,x+rail,top,.05,29);
 }
 for(let j=0;j<5;j++){
  const x=a+j*pitch+rail,X=a+(j+1)*pitch;
  d(x,top-rail,-.0625,X,top,.05,29);
  d(x,mid,-.0625,X,mid+rail,.025,29);
  if(door&&j>0&&j<4){
   if(j!==2){
    const u=j===1?x:X-.0625;
    d(u,0,-.825,u+.0625,mid,.025,29);
   }
   continue;
  }
  d(x,sill,-.0625,X,sill+rail,.05,29);
  // A continuous face strap bears on two glazing bars and the
  // transom. The stepped profile casts a shadow on both rows of glass.
  const c=(x+X)*.5,lo=(sill+rail+mid)*.5,hi=(mid+top)*.5;
  d(c-.0125,sill+rail,.025,c+.0125,top-rail,.05,29);
  d(x,lo-.0125,.0125,X,lo+.0125,.025,29);
  d(x,hi-.0125,.0125,X,hi+.0125,.025,29);
 }
 // Bars first, then cuttable panes, as in sash(). All joins above
 // are disjoint by construction, so no subtraction scratch is needed.
 for(let j=0;j<5;j++){
  const x=a+j*pitch+rail,X=a+(j+1)*pitch;
  if(!door||j===0||j===4)d(x,sill+rail,-.0125,X,mid,.0125,47);
  d(x,mid+rail,-.0125,X,top-rail,.0125,mill?10:47);
 }
 d.send(site,'sash',f,level,bay);
}
// One bay of the building envelope. The units stay separate through the
// loader; a window, its sash, a sill and the pier beside it do not share
// a damage value. Distances here are present-day building dimensions.
function panel(site,f,d,w,h,i,level,bay,style,entrance,light,rand,side,stairBay){
 if(style===3)return factoryBay(site,f,d,w,h,level,bay,entrance);
 const classic=style===0,cottage=style===2;
 const e=cottage?.1875:.2375,wall=cottage?7:classic?28:6;
 const head=h-.25;
 if(cottage){
  const cafe=f.name==='Central Coffee',canopy=cafe&&!level&&side===2;
  const wide=entrance?.7:.825,low=entrance?0:.775,top=entrance?2.425:2.5625;
  const a=w*.5-wide,b=w*.5+wide,front=canopy?.1375:.15;
  d(e,0,-.13,a,head,front,wall);d(b,0,-.13,w-e,head,front,wall);
  d(a,top,-.13,b,head,front,wall);
  if(low>0)d(a,0,-.13,b,low,front,wall);
  if(entrance){
   d(e,0,.15,a-.146,.105,.195,26);d(b+.146,0,.15,w-e,.105,.195,26);
  }else d(e,0,front,w-e,.105,.195,26);
  // The coffee shop's projecting sign occupies the lintel mouldings.
  // Its back sits directly on the masonry when the canopy is stripped.
  if(!canopy){
   d(a-.175,top,.15,b+.175,top+.175,.25,28);
   d(a-.1125,top+.175,.15,b+.1125,top+.225,.2875,41);
  }
  if(entrance){
   d(a-.146,0,.15,a,top,.242,28);d(b,0,.15,b+.146,top,.242,28);
   d(a-.3,top+.225,.15,b+.3,top+.3,.775,43);d(a-.25,top+.15,.2875,b+.25,top+.225,.7125,41);
   d(a,0,.15,b,.045,.44,28);
   d(a,2.12,-.02,b,2.2,.1,41);d(a,2.2,.02,b,top,.045,10);
   d(b-.056,.045,-1.17,b,2.11,.1,35);
   for(let j=0;j<3;j++)d(b-.087,.14+j*.63,-1.09,b-.056,.63+j*.63,.01,56);
   d(b-.15,.9875,-1.0625,b-.0875,1.05,-.95,55);
   d(a-.515,1.53,.15,a-.34,1.905,.31,29);d(a-.495,1.59,.31,a-.36,1.86,.345,18);
   d(a-.412,.96,.15,a-.35,1.12,.21,24);
   d.send(site,'wall',f,level,bay);
   return;
  }
  d(a-.11,low-.13,front,b+.11,low,.282,28);
  // King Street faces south, the coffee shop north. Both turn east
  // onto the avenue. The westmost south bay is the stair landing.
  const blinds=!stairBay&&(side===(cafe?2:0)||side===1&&(!cafe||i!==level));
  // A projecting rain hood above a dark kitchen exhaust. Terminate
  // below the sill of the uncooled room on the gable elevation.
  if(level&&side===1&&i===(cafe?0:1)){
   const u=w*.5+(cafe?.325:-.3875);
   d(u-.192,.235,.15,u+.192,.521,.2,29)[8]=.059;
   d(u-.213,.521,.15,u+.213,.57,.365,36)[8]=.039;
   d(u-.213,.464,.365,u+.213,.57,.3875,36)[8]=.052;
   for(let j=0;j<3;j++){
    const y=.2875+.075*j;
    d(u-.175,y,.2,u+.175,y+.025,.25,54)[8]=.132;
   }
  }
  if(blinds){
   d(.2375,0,-.175,w-.2375,.125,-.13,40);
   d(.2375,.125,-.1625,w-.2375,.15,-.13,9);
  }
  d.send(site,'wall',f,level,bay);
  const mid=w*.5,meeting=low+.7125,curtain=cafe&&side===1&&i===level;
  d(a,low,.0125,a+.075,top,.125,41);
  d(mid-.0375,low,.0125,mid+.0375,top,.125,41);
  d(b-.075,low,.0125,b,top,.125,41);
  let hung=false,leftBase=low+.075,rightBase=leftBase;
  for(let k=0;k<2;k++){
   const x0=k?mid+.0375:a+.075,x1=k?b-.075:mid-.0375;
   // Butt the rails to each stile. The head returns into the room
   // far enough to carry the fabric, clear of the glass underneath.
   d(x0,low,.075,x1,low+.075,.125,41);
   if(curtain&&!level)d(x0,meeting,-.0625,x1,meeting+.075,.05,41);
   else d(x0,meeting,.075,x1,meeting+.075,.125,41);
   d(x0,top-.075,blinds?.075:-.0625,x1,top,.125,41);
   // The two different floor plans leave different windows free.
   // Keep the same random draws for every blind and every room.
   const cooled=level&&(cafe?
    (side===1&&i===1&&k===1||side===2&&i===1&&k===0||side===0&&i===0&&k===1):
    (side===0&&i===1&&k===1||side===1&&i===0&&k===0||side===3&&i===0&&k===0));
   const base=cooled?windowUnit(d,x0,x1,low+.075,k===0):low+.075;
   if(k)rightBase=base;else leftBase=base;
   if(rand()>.42){
    const draw=rand();
    if(blinds)continue;
    // Street-level cafe curtains hang from the meeting rail. Above,
    // a sleeping room can draw one side while the other admits light.
    // Reuse the original piece of linen and never cover the cooler.
    if(curtain){
     if(hung)continue;
     const line=level?d(a+.1125,low+.1125,-.0625,mid-.05,top-.075,-.0375,39):
      d(a+.1,low+.1375,-.0625,b-.1,meeting,-.0375,39);
     line[8]=.068;line[10]=7;hung=true;
    }else{
     // Keep the west-facing shade above the courtyard tree.
     const drop=.132+(level?!cafe&&side===3?.352:1.373:.935)*draw;
     const hem=Math.max(base+.054,top-drop);
     const line=d(x0,hem,-.0625,x1,top-.075,-.0375,draw<.437?39:46);
     line[8]=.089;line[10]=draw<.437?7:6;
    }
   }
  }
  d(a+.075,leftBase,.05,mid-.0375,top-.075,.075,10);
  d(mid+.0375,rightBase,.05,b-.075,top-.075,.075,10);
  d.send(site,'sash',f,level,bay);
  if(blinds)windowBlinds(site,f,d,level,bay,side,a+.075,b-.075,low+.45,top,cafe&&!level?'cafe':'home');
  return;
 }
 const lobby=level===0;
 if(classic&&lobby&&f.name==='Meridian Hotel'){
  foyer(site,f,d,w,h,bay,entrance,side);
  // Follow the actual doorway schedule, including the Eighth Avenue
  // pair and its alternative entrance in the first round.
  if(side<2&&!entrance&&!stairBay)windowBlinds(site,f,d,level,bay,side,.525,w-.525,.5,h-.3875,'hotel');
  return;
 }
 if(classic&&!lobby&&f.name==='Meridian Hotel')return hotelBay(site,f,d,w,h,level,bay,rand,side);
 const bottom=lobby?0:classic?.735:.55;
 const lintel=lobby?.13:classic?.26:.125;
 const top=head-lintel,bar=classic?55:11;
 const wing=classic?(lobby?.21:.36):.05;
 const a=e+wing,b=w-e-wing,tint=classic?10:47;
 d(e,0,-.18,a,head,.14,wall);d(b,0,-.18,w-e,head,.14,wall);
 d(a,top,-.18,b,head,.14,wall);
 if(bottom>0){
  d(a,0,-.14,b,bottom,.0875,classic?51:36);
  if(classic){
   d(a,0,.09,b,.475,.115,35);
   for(let j=0;j<9;j++){
    const x=a+(b-a)*(j+.5)/9;
    d(x-.03,.08,.115,x+.03,.438,.135,55);
   }
   d(e,bottom-.147,.135,w-e,bottom-.072,.236,28);
   d(e,bottom-.072,.088,w-e,bottom,.30,28);
   d(e,top+.025,.14,w-e,top+.109,.237,28);
   if(level>1)d(w*.5-.143,top-.046,.107,w*.5+.143,head,.172,28);
  }else{
   d(a,bottom-.075,.0875,b,bottom,.2,54);
   d(a,.0375,.0875,b,.0875,.15,54);
  }
 }
 if(classic&&lobby){
  d(e,0,.14,a,.47,.242,20);d(b,0,.14,w-e,.47,.242,20);
  if(!entrance)d(a,0,-.067,b,.124,.13,20);
 }
 const reveal=d.send(site,'wall',f,level,bay);
 // The public entry is on the south elevation. Keep the west
 // switchback and the whole glazed door bay free, including the leaves.
 const blinds=style===1&&!stairBay&&!entrance&&(side===0||side===3);
 const n=lobby?4:3,rail=lobby?.075:.0625;
 // Place both office jambs inside the reveal at full section. The
 // older stone surround still needs trimming against its keystone.
 const left=classic?a:a+rail*.5,wd=(w-2*left)/n;
 const sill=lobby?(entrance?0:.124):bottom;
 const mid=lobby?2.375:classic?top-.52:top-.4125;
 for(let j=0;j<=n;j++){
  if(lobby&&entrance&&j===2)continue;
  const x=left+wd*j;
  d(x-rail*.5,sill,-.072,x+rail*.5,top,.053,bar);
  if(classic)d(x-rail*.31,sill,.053,x+rail*.31,top,.079,55);
 }
 for(let j=0;j<n;j++){
  const aa=left+wd*j+rail*.5,bb=left+wd*(j+1)-rail*.5;
  // One continuous transom over both open leaves. There is no centre
  // stile here, so a pair of inset half-lights would leave a slot.
  const pair=lobby&&entrance&&(j===1||j===2);
  if(pair){
   const u=j===1?aa:bb-.0625,grip=j===1?u+.0625:u-.05;
   d(u,0,-wd+.0875,u+.0625,mid,.025,55);
   d(grip,1.025,-wd+.1125,grip+.05,1.1875,-wd+.1625,29);
   if(j===2)continue;
  }
  const end=pair?left+3*wd-rail*.5:bb;
  d(aa,top-rail,-.065,end,top,.054,bar);
  d(aa,mid,!lobby&&!blinds?-.1375:-.0625,end,mid+rail,.05,bar);
  if(!pair){
   d(aa,sill,-.065,bb,sill+rail,.051,bar);
   if(!lobby&&rand()>.49){
    const draw=rand(),cloth=rand();
    if(!blinds){
     let reach=draw>.84?mid-sill-.12:.14+draw*1.34;
     let linen=cloth>.3;
     if(style===1){
      // The office facing the afternoon sun lowers its shades farther.
      // Adjacent pulls follow the same room, with a little slack at the
      // hem. Keep every shade and its rail separate from the glass.
      const close=hash(bay,level,side+31);
      const drop=.68*close+.24*draw+(side===0?.19:side===3?.066:0);
      reach=Math.min(mid-sill-.12,.12+2.15*drop*drop);
      linen=hash(bay,level,51)+.18*cloth>.49;
     }
     const shade=d(aa,mid-reach,-.155,bb,mid,-.117,linen?39:46);
     if(style===1)shade[10]=6;
     d(aa,mid-reach-.037,-.163,bb,mid-reach,-.115,54);
    }
   }
  }
 }
 for(let j=0;j<n;j++){
  const x=left+wd*j+rail*.5,pair=lobby&&entrance&&j===1;
  if(pair)j++;
  const X=left+wd*(j+1)-rail*.5;
  if(!pair)d(x,sill+rail,-.0125,X,mid,.0125,tint);
  d(x,mid+rail,-.0125,X,top-rail,.0125,tint);
 }
 if(classic)sash(site,d,f,level,bay,reveal);
 else d.send(site,'sash',f,level,bay);
 if(blinds)windowBlinds(site,f,d,level,bay,side,a+.075,b-.075,sill+.075,top,'office');
 if(classic&&lobby&&light){
  for(const x of [e+.077,w-e-.077]){
   d(x-.079,1.565,.14,x+.079,2.37,.206,29);
   d(x-.055,1.654,.206,x+.055,2.27,.292,18);
   for(let j=0;j<3;j++)d(x-.075,1.64+.29*j,.206,x+.075,1.671+.29*j,.31,55);
  }
  d.send(site,'trim',f,level,bay);
 }
}
// One frontage owns the outside corner, the other stops against its
// back. A negative back insets the return on the roof side of a parapet.
function course(d,w,i,count,side,y,Y,back,front,m){
 const turn=side&1?back:front;
 d(i?0:-turn,y,back,i===count-1?w+turn:w,Y,front,m);
}
function cap(site,f,d,w,h,i,count,side,l,bay,style,top){
 const classic=style===0,cottage=style===2,industrial=style===3;
 const n=classic?28:cottage?41:industrial?26:6;
 const end=classic?.39:.3125;
 course(d,w,i,count,side,h-.25,h,.2375,end,n);
 if(classic){
  d(0,h-.245,end,w,h-.195,end+.04,51);
  d(0,h-.096,end,w,h-.057,end+.046,28);
  d(0,h-.057,end,w,h,end+.090,28);
 }
 if(top){
  if(cottage){
   course(d,w,i,count,side,h-.1,h,end,.55,41);
  }else{
   // Seat the parapet on both slab and fascia, with a projecting
   // folded coping. A released length stays joined along its toe.
   course(d,w,i,count,side,h,h+.5625,classic?-.125:-.025,classic?.15:.25,n);
   course(d,w,i,count,side,h+.5625,h+.6375,classic?-.15:-.075,classic?.2375:.3,classic?28:54);
   if(classic){
    d(0,h,.15,w,h+.155,.59,51);
    d(0,h+.155,.15,w,h+.235,.67,28);
    d(0,h+.425,.15,w,h+.48,.208,28);
    for(let a=.14;a<w-.04;a+=.245)d(a-.06,h-.19,.39,a+.06,h-.095,.536,28);
   }
  }
 }
 d.send(site,'trim',f,l+1,bay);
}
export function exterior(site,f,x,z,nx,nz,w,h,level,style,rand,last){
 if(style!==0){x=datum(x);z=datum(z);}
 const y=.15+h*level;
 for(let side=0;side<4;side++){
  const count=side%2?nz:nx;
  for(let i=0;i<count;i++){
   const u=side===0?i:side===1?nx:side===2?nx-i:0;
   const v=side===0?nz:side===1?nz-i:side===2?0:i;
   const bay=(side===0?i:side===1?nx-1:side===2?nx-i-1:0)+nx*(side===0?nz-1:side===1?nz-i-1:side===2?0:i);
   const entry=level===0&&(side===0&&i===Math.floor(count/2)||(side===1&&i===1&&style===0));
   const d=pen(x+u*w,y,z+v*w,side);
   panel(site,f,d,w,h,i,level,bay,style,entry,level===0,rand,side,bay===nx*Math.floor(nz/2));
   if(style===0&&f.name==='Meridian Hotel'){
    hotelCap(d,w,h,i,count,side,level,last);
    d.send(site,'trim',f,level+1,bay);
   }else cap(site,f,d,w,h,i,count,side,level,bay,style,last);
  }
 }
}
export function pier(site,f,x,y,z,h,bay,level,style,sides){
 if(style!==0){x=datum(x);z=datum(z);}
 const d=pen(x,y,z),e=style===2?.1875:.2375;
 d(-e,0,-e,e,h-.25,e,style===2?7:6);
 d.send(site,'post',f,level,bay,{strength:style===2?3.3e6:style===0?6.75e6:7e6});
 for(const side of sides){
  const a=pen(x,y,z,side);
  const classic=style===0,house=style===2;
  if(classic&&f.name==='Meridian Hotel'){
   hotelPier(a,e,h,level,side,sides);
  }else if(classic){
   a(-e,0,e,e,h-.25,e+.173,28);
   for(let j=-1;j<=1;j++){
    const u=j*.121;
    a(u-.034,.28,e+.173,u+.034,h-.56,e+.205,51);
   }
   a(-.316,0,e+.173,.316,.208,e+.31,level?51:20);
   a(-.292,.208,e+.173,.292,.29,e+.22,28);
   a(-.324,h-.52,e+.173,.324,h-.42,e+.265,51);
   a(-.36,h-.42,e+.173,.36,h-.25,e+.33,28);
   if(!level){
    a(-e,.29,e+.17,e,.66,e+.25,20);
    a(-.273,.66,e+.17,.273,.721,e+.288,55);
   }
  }else if(house&&sides.length===1){
   // Quoins turn the actual corners only. An intermediate pier is
   // continuous brick, with a strapped service riser at the gable.
   // The joist reaches .2375 m beyond the centre of the pier.
   // Carry only the thin face of the brick across its exposed end.
   // The cafe sign and awning occupy the full face above their seat.
   const canopy=!level&&side===2&&f.name==='Central Coffee';
   a(-e,0,e,e,canopy?2.474:h-.45,.25,7);
   if(!canopy)a(-e,h-.45,.2375,e,h-.25,.25,7);
   if(side===1){
    a(-.025,0,.25,.025,h-.25,.2875,36)[8]=.108;
    for(let j=0;j<2;j++){
     const v=j?h-.6875:.4125;
     a(-.0625,v,.25,-.025,v+.0375,.2875,29)[8]=.077;
     a(.025,v,.25,.0625,v+.0375,.2875,29)[8]=.077;
     a(-.0625,v,.2875,.0625,v+.0375,.3,29)[8]=.12;
    }
   }
  }else if(house){
   // Alternate which face turns the corner. Recess the brick between
   // projecting buff courses without leaving air cuts between blocks.
   const pitch=(h-.25)/10,next=sides.includes((side+1)&3);
   const canopy=!level&&side===2&&f.name==='Central Coffee';
   for(let k=0;k<10;k++){
    const out=e+(k===9?.0625:k%2?.05:.0875);
    const inside=canopy&&k>=8?-.0875:e;
    const left=next?-inside:k%2?-out:-e,right=next?(k%2?e:out):inside;
    a(left,k*pitch,e,right,(k+1)*pitch,out,k%2?7:25);
   }
  }else{
   const right=sides.includes((side+1)&3)?e+.075:e;
   a(-e,0,e,right,h-.25,e+.075,style===1?6:26);
   a(-e,.075,e+.075,-e+.0375,h-.25,e+.0875,style===1?54:30);
   a(right-.0375,.075,e+.075,right,h-.25,e+.0875,style===1?54:30);
  }
  a.send(site,'trim',f,level,bay);
 }
}
