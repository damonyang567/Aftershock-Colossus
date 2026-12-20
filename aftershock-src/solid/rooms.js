import {sign,hang} from './signFittings.js';
import {pen,letters} from './kit.js';
import {stairStock} from './stairRails.js';
import {hash} from './matter.js';
import {readingLamp,pendant,drapes,framedPrint,bookshelf,rug,mug,floorLamp,herbs} from './suites.js';
const stairWest=.42;
export function slab(site,f,x,y,z,w,h,i,j,nx,nz,l,style,last,stairs,west=0,pocket=0){
 const d=pen(x,y,z),a=i>west?0:-.2375,b=j?0:-.2375,c=i+1===nx?w+.2375:w,e=j+1===nz?w+.2375:w;
 const bay=i+j*nx,top=last?43:style===0?48:style===2?9:style===3?5:45;
 function layer(x0,z0,x1,z1){
  d(x0,h-.25,z0,x1,h-.224,z1,12);
  if(style===2)d(x0,h-.224,z0,x1,h-.038,z1,8);
  else{
   // Two thin layers of tension steel under the neutral axis. Each
   // bar replaces its exact volume of concrete. A drill hit or a tear
   // through the slab exposes the actual stock embedded in it.
   d(x0,h-.224,z0,x1,h-.20,z1,6);
   for(let axis=0;axis<=1;axis++){
    const y=h-.20+axis*.0125,lo=axis?z0:x0,hi=axis?z1:x1;
    let v=lo;
    const band=(p,q,m)=>axis?d(x0,y,p,x1,y+.0125,q,m):d(p,y,z0,q,y+.0125,z1,m);
    for(let j=lo+.121;j<hi-.041;j+=.246){
     band(v,j,6);band(j,j+.0125,11);v=j+.0125;
    }
    if(v<hi)band(v,hi,6);
   }
   d(x0,h-.175,z0,x1,h-.038,z1,6);
  }
  d(x0,h-.038,z0,x1,h,z1,top);
 }
 if(stairs){
  layer(a,b,c,.02);layer(a,.02,stairWest,e);layer(stairWest,w-.85,c,e);layer(w-.69,.02,c,w-.85);
 }else layer(a,b,c,e);
 // Joists in the older walk-up stop at the brick pier instead of
 // projecting through its outside face into the decorative course.
 if(j>0){
  if(stairs){
   d(pocket||a,h-.44,-.163,stairWest,h-.25,.163,style===2?8:6);
   d(w-.69,h-.44,-.163,pocket?w-pocket:c,h-.25,.163,style===2?8:6);
  }else d(pocket||a,h-.44,-.163,pocket?w-pocket:c,h-.25,.163,style===2?8:6);
 }
 if(i>west)d(-.149,h-.423,pocket||b,.149,h-.25,pocket?w-pocket:e,style===2?8:6);
 d.send(site,'slab',f,l+1,bay);
}
function stairs(site,f,d,w,h,bay,l){
 const count=10,step=h/(2*count),tread=(w-1.69)/count;
 const hotel=f.name==='Meridian Hotel';
 // A switchback with a through opening and two landings. No teleport.
 for(let j=0;j<count;j++){
  const z=w-.85-(j+1)*tread,y=(j+1)*step;
  for(let i=0;i<2;i++){
   const left=i?1.95:.59,back=i?h-y+step:y;
   // The flights ascend in opposite directions. A rebated nose
   // covers the downhill lip and stops at the landing on the turn.
   const near=i?z+.0375:z,far=i?z+tread:z+tread-.0375;
   d(left,back-Math.max(.185,step+.0125),z,left+1.15,back-.0375,z+tread,5);
   d(left,back-.0375,near,left+1.15,back,far,5);
   if(i)d(left,back-.0375,j===count-1?z:z-.025,left+1.15,back,near,54);
   else d(left,back-.0375,far,left+1.15,back,z+tread+.025,54);
   const u=i?left:left+1.1;
   if(hotel){
    if(j%2===0)d(u+.01,back,z+tread*.5-.01875,u+.045,back+.88,z+tread*.5+.01875,29);
   }else if(j<count-1){
    d(u,back+.84,z,u+.052,back+.921,z+tread+.018,8);
    if(j+1<count-1){
     const bottom=i?back-step:back;
     d(u,bottom+.921,z-.01875,u+.052,bottom+step+.84,z+.01875,8);
    }
    if(j%2===0)d(u+.01,back,z+.052,u+.045,back+.84,z+.086,29);
   }
  }
 }
 d(.58,h*.5-.15,.05,3.1,h*.5,.84,5);
 d(.58,0,.05,.642,h*.5-.15,.112,11);d(3,0,.05,3.062,h*.5-.15,.112,11);
 if(hotel){
  // Run the lining between the piers, flush with the slab edge. Recess
  // the sconce so a walker following the wall clears the bronze caps.
  d(.187,0,.2375,stairWest,h-.25,1.6,49);
  d(.187,0,1.875,stairWest,h-.25,w-.2375,49);
  // Continue across the landing pier under the joist. Otherwise the
  // player can snag the end of the lining when turning for the next flight.
  d(.2375,0,w-.2375,stairWest,h-.25,w-.163,49);
  d(.2375,0,w-.163,stairWest,h-.44,w+.163,49);
  if(!l)d(.2375,0,w+.163,stairWest,h-.25,w+.45,49);
  d(.187,0,1.6,stairWest,1.975,1.875,49);
  d(.187,2.625,1.6,stairWest,h-.25,1.875,49);
  d(.187,1.975,1.6,.255,2.625,1.875,49);
  d(.255,1.975,1.6,.3,2.625,1.875,35)[8]=.12;
  for(const y of [2.025,2.525])d(.3,y,1.625,stairWest,y+.05,1.85,55)[8]=.08;
  d(stairWest-.1,2.075,1.65,stairWest,2.525,1.825,18)[10]=4;
  // Both handrails stop one tread short of the half landing.
  const front=w-.85,turn=front-(count-1)*tread,base=.88+step*.5;
  const rails=[
   [1.7125,base,front,1.7125,base+(count-1)*step,turn,.05,8,1],
   [1.975,base+(count+1)*step,turn,1.975,base+h,front,.05,8,1]
  ];
  site.add('stair',stairStock(d,rails),f,l,{bay});return;
 }
 d(.187,0,.015,.255,h-.25,w-.31,49);
 d(.255,1.01,1.37,.29,1.89,2.1,35);
 d.send(site,'stair',f,l,bay);
}
function chair(d,x,z,y=0,dir=1,m=35){
 for(const u of [-1,1])for(const w of [-1,1]){
  const a=x+u*.205,b=z+w*.18;
  d(a-.024,y,b-.024,a+.024,y+.42,b+.024,40);
 }
 d(x-.265,y+.42,z-.232,x+.265,y+.50,z+.235,m);
 d(x-.253,y+.50,z+dir*.195-.04,x+.253,y+.932,z+dir*.195+.04,m);
}
// Four casters, pressed arms and a gas lift. Keep the whole assembly
// inside the old chair footprint even when desks face each other.
function taskChair(d,x,z,m){
 for(const sign of [-1,1]){
  const a=sign*.2;
  d(x+a-.0375,0,z-.0375,x+a+.0375,.0625,z+.0375,37)[8]=.48;
  d(x-.0375,0,z+a-.0375,x+.0375,.0625,z+a+.0375,37)[8]=.48;
  const near=sign<0?-.2375:.0375;
  d(x-.0375,.0625,z+near,x+.0375,.1125,z+near+.2,11)[8]=.057;
 }
 d(x-.2375,.0625,z-.0375,x+.2375,.1125,z+.0375,11)[8]=.057;
 d(x-.0375,.1125,z-.0375,x+.0375,.4125,z+.0375,54)[8]=.19;
 d(x-.2625,.4125,z-.225,x+.2625,.5,z+.2,37)[8]=.12;
 d(x-.0625,.5,z+.1125,x+.0625,.65,z+.175,11)[8]=.057;
 d(x-.2375,.65,z+.125,x+.2375,.925,z+.2,m)[8]=.071;
 d(x-.175,.725,z+.2,x+.175,.775,z+.225,54)[8]=.113;
 for(const a of [x-.225,x+.225]){
  d(a-.0125,.5,z-.025,a+.0125,.6625,z+.025,54)[8]=.16;
  d(a-.0375,.6625,z-.1375,a+.0375,.7,z+.1125,37)[8]=.31;
 }
}
function casework(d,x,z,h,w,mat=40){
 d(x,0,z,x+w,h,z+.452,mat);
 for(let k=0;k<3;k++){
  const y=h*(k+.5)/3;
  d(x+.018,y-h*.148,z+.452,x+w-.018,y+h*.145,z+.483,8);
  d(x+w*.39,y+h*.052,z+.483,x+w*.61,y+h*.104,z+.531,55);
 }
 d(x-.043,h,z-.03,x+w+.043,h+.056,z+.53,28);
}
function bedroom(site,f,d,w,h,bay,l,r,suite,exterior){
 const key=l*19+bay,accent=r()>.45?35:33;
 // A low return under a real exterior sill, a full partition and
 // a 1.19 m doorway facing the hall. Stop the skirting at the jamb.
 d(.25,0,.2375,.35,h-.25,w-1.0375,49);
 d(.35,0,.1875,w-1.45,exterior?.55:h-.25,.3,49);
 if(!exterior)d(w-1.45,2.16,.1875,w-.26,h-.25,.3,49);
 d(.35,0,.3,.4,.125,w-1.0375,40);
 d(.35,.125,.3,.3875,.15,w-1.0375,9);
 d(.4,0,.3,w-1.45,.125,.3375,40);
 d(.35,0,w-1.0375,.3875,h-.25,w-.975,40);
 if(exterior||key%3===0)framedPrint(d,.35,1.9375,key);
 else{
  // The print and its brass picture lamps can be seen through the
  // street window. Keep artwork off exterior glazing on the far row.
  const wall=(a,b,c,A,B,C,m)=>d(c,b+.275,a,C,B+.275,A,m);
  framedPrint(wall,.3,1.4875,key);
  for(const x of [.725,2.25]){
   d(x-.0625,1.4375,.3,x+.0625,1.825,.35,55)[8]=.067;
   d(x-.05,1.4875,.35,x+.05,1.775,.4125,key%2?18:39)[8]=.07;
  }
 }
 if(!exterior&&f.name==='Meridian Hotel'){
  // Inset enamel numerals read left-to-right from the corridor.
  const centre=w-1.7125;
  d(centre-.1625,1.35,.1625,centre+.1625,1.5375,.1875,55)[8]=.071;
  d(centre-.1375,1.375,.15,centre+.1375,1.5125,.1625,35)[8]=.09;
  const plaque=(a,y,b,A,Y,B,m)=>d(centre-A,y,.15-B,centre-a,Y,.15-b,m);
  letters(plaque,String((l+1)*100+bay%4+1),0,1.4,0,.0125,41,1,.0125);
 }
 d.send(site,'wall',f,l,bay,{tag:'Bedroom partition'});

 // Headboard, upholstered insets, welt and a turned-back duvet.
 // Shell fractions model the slatted base, spring core and soft fill.
 d(.55,.125,.3,2.425,1.15,.4125,8)[8]=.14;
 for(const x of [.6125,1.5125])d(x,.7875,.4125,x+.85,1.0875,.45,46);
 d(.5875,0,.4125,2.375,.2875,2.575,40)[8]=.051;
 d(.575,.2875,.4125,2.4,.6125,2.625,39)[8]=.14;
 for(const x of [.675,1.5375]){
  const z=.4625+.0375*hash(key,x*80,26);
  d(x,.6125,z,x+.7625,.7125,z+.475,39)[8]=.114;
  d(x+.05,.7125,z+.05,x+.7125,.775,z+.425,39)[8]=.114;
 }
 d(.5375,.6125,1.0125,2.425,.725,2.625,39)[8]=.061;
 d(.5375,.725,1.0125,2.425,.7625,1.225,41)[8]=.075;
 d(.525,.725,2,2.4375,.7625,2.4125,accent)[8]=.066;
 for(const z of [2.0375,2.35])d(.525,.7625,z,2.4375,.775,z+.025,39);
 d.send(site,'furniture',f,l,bay,{tag:'Guest bed'});
 // Leave the entire penthouse extraction area free for the contract.
 if(w>=3.93&&!(l===5&&bay===10)){
  rug(d,.5625,2.65,2.45,Math.min(w-1.1125,3.0625),key);
  d.send(site,'furniture',f,l,bay,{tag:'Bedside rug'});
 }
 if(!suite){
  if(f.name==='Central Coffee'&&bay===2){
   // A light writing table takes the bureau's place. The brass arm
   // lifts its shade above the cooler in the double-hung window.
   for(const x of [2.596,3.174])d(x,0,.407,x+.059,.725,.859,40);
   d(2.655,.458,.421,3.174,.725,.833,8);
   d(2.552,.725,.388,3.292,.78,.898,28);
   d(2.596,.78,.538,2.854,.821,.818,55)[8]=.183;
   d(2.685,.821,.643,2.757,2.025,.716,35)[8]=.092;
   d(2.685,2.025,.643,2.757,2.069,1.656,55)[8]=.171;
   d(2.539,1.751,1.376,2.897,2.025,1.739,18)[8]=.14;
  }else{
   // Move the bureau to the far end in rooms entered from the hall.
   const place=exterior?d:(a,y,b,A,Y,B,m)=>d(a-1.75,y,w-B,A-1.75,Y,w-b,m);
   casework(place,2.55,.375,.5625,.675);
   readingLamp(place,2.8875,.6185,.625,bay,l);
   if(hash(l,bay,12)>.215)mug(place,3.1,.6185,.7625);
  }
 }
 d.send(site,'furniture',f,l,bay);
}
function consoleDesk(site,f,x,y,z,w,bay,l,side){
 const d=pen(side?x+w:x,y,z+w,side);
 // Alternate the writing desk between the piers, the picture
 // window and a corner. Keep the aisle to the bed open.
 const seat=hash(l,bay,9);
 const u=seat<.29?1.045+seat*.43:seat>.67?w-1.12-(1.-seat)*.458:1.634+(seat-.29)*1.73;
 // Put the drawer pulls on the room side of the bureau.
 const inward=(l,b,near,r,t,far,m)=>d(l,b,-far,r,t,-near,m);
 casework(inward,u-.446,.531,.793,.892);
 // The same four pieces make a book, a travel radio or a row of
 // guidebooks. Set them opposite the lamp, within the bureau top.
 const vault=l===5&&bay===10;
 const mirror=!vault&&hash(l,bay,514)<.46;
 const place=mirror?(a,b,c,A,B,C,m)=>d(2*u-A,b,c,2*u-a,B,C,m):d;
 readingLamp(place,u,.849,-.80,bay,l);
 const cover=l%2?40:35,choice=vault?0:hash(l,bay,338);
 if(choice>.676){
  place(u+.193,.849,-.931,u+.433,1.027,-.775,40);
  place(u+.207,.87,-.775,u+.347,1.005,-.757,29)[8]=.102;
  place(u+.362,.962,-.775,u+.417,.996,-.747,41);
  place(u+.366,.884,-.775,u+.403,.926,-.742,55)[8]=.118;
 }else if(choice>.318){
  const tones=[35,40,57,33];
  for(let k=0;k<4;k++){
   const t=u+.193+k*.055;
   place(t,.849,-.905,t+.055,1.04+.143*hash(l,bay,231+k),-.701,tones[k])[8]=.314;
  }
 }else{
  place(u+.199,.849,-.989,u+.404,.863,-.637,cover);
  place(u+.199,.863,-.989,u+.219,.899,-.637,cover);
  place(u+.219,.863,-.981,u+.397,.899,-.644,57);
  place(u+.199,.899,-.989,u+.404,.912,-.637,cover);
 }
 d.send(site,'furniture',f,l,bay,{tag:'writing desk'});
}
function office(site,f,room,w,h,bay,l,r){
 const finish=r()>.51?9:41;
 // Share the desk run and cable direction within a suite. Some teams
 // sit back to back, some across the light. Keep the street door clear.
 const across=l>0&&hash(bay,l,41)<.44;
 const turn=hash(bay,l,42)<.5,opposed=hash(bay,l,43)<.29;
 for(let j=0;j<2;j++){
  const x=.42+j*1.44;
  const reverse=turn!==(opposed&&j===1);
  const shift=Math.round((hash(bay,l,44+j)-.5)*(l?68:12))/80;
  const d=(a,y,b,A,Y,B,m)=>{
   const near=(reverse?w-B:b)+shift,far=(reverse?w-b:B)+shift;
   return across?room(near,y,a,far,Y,A,m):room(a,y,near,A,Y,far,m);
  };
  d(x,0,1.58,x+.12,.74,2.27,54)[8]=.052;
  d(x+1.10,0,1.58,x+1.22,.74,2.27,54)[8]=.052;
  d(x,.74,1.52,x+1.22,.81,2.342,finish)[8]=.48;
  // The foot, arm, bezel and glass share their contact planes on
  // both desk orientations. Some screens are asleep after hours.
  d(x+.4375,.81,1.65,x+.7625,.835,1.925,11)[8]=.081;
  d(x+.5625,.835,1.7,x+.6375,1.2125,1.7875,54);
  d(x+.275,.9625,1.7875,x+.9375,1.3625,1.85,56)[8]=.083;
  d(x+.325,1.275,1.775,x+.8875,1.3,1.7875,37);
  const display=r(),on=display>.27;
  d(x+.3,1,1.85,x+.9125,1.35,1.8625,on?33:56)[8]=.094;
  if(on){
   d(x+.3,1.3,1.8625,x+.9125,1.35,1.875,display>.55?62:36)[8]=.044;
   d(x+.3375,1.05,1.8625,x+.475,1.275,1.875,54)[8]=.044;
   for(let k=0;k<3;k++){
    const q=hash(l,bay,50+k+j);
    if(display>.55){
     const u=x+.5375+k*.1125;
     d(u,1.05,1.8625,u+.0875,1.1+.17*q,1.875,k===1?39:62)[8]=.05;
    }else{
     const y=1.0875+k*.0625;
     d(x+.525,y,1.8625,x+.7125+.15*q,y+.025,1.875,57);
    }
   }
  }
  d(x+.35,.81,2.025,x+.85,.835,2.175,37);
  d(x+.4875,.835,2.1375,x+.7,.8475,2.1625,54)[8]=.1;
  d(x+.95,.81,2.0375,x+1.025,.8475,2.15,56);
  d(x+.095,.81,1.746,x+.267,.872,2.072,57);
  if(hash(bay,l,63+j)>.3)mug(d,x+1.025,.81,1.8,j?34:35);
  taskChair(d,x+.61,2.69,finish===9?35:33);
 }
 room.send(site,'furniture',f,l,bay,{tag:'Survey desk and chair'});
 if(r()>.49){
  room(.175,0,.2375,.2375,1.575,w-1.25,49);
  room(.175,1.575,.2375,.25,1.6375,w-1.25,54);
  room(.2375,0,.2375,.275,.1125,w-1.25,40);
  bookshelf(room,.2375,1.1875,.65,bay+17*l);
  room.send(site,'wall',f,l,bay,{tag:'Office library'});
 }
}
function lobby(site,f,d,w,h,bay,l,i,j,nx,nz,r){
 const reception=j===0&&i===Math.floor(nx/2);let name;
 if(reception){
  d(.2375,0,.18,w-.2375,2.92,.31,8);
  d(.3,.23,.31,w-.3,2.55,.362,35);
  name=sign(d,'MERIDIAN',w*.5,1.64,.362,.057,55,1);
  for(const u of [.3,w-.3375])d(u,.23,.362,u+.0375,2.55,.3875,55);
  // A shallow picture light reaches the lettering behind the counter.
  const c=w*.5;
  for(const x of [c-.6,c+.6])d(x-.025,2.4,.362,x+.025,2.45,.6125,55)[8]=.09;
  d(c-.8,2.375,.6125,c+.8,2.475,.7625,55)[8]=.053;
  d(c-.7625,2.3375,.625,c+.7625,2.375,.7375,18)[10]=4;
  // A veneered carcass, thin bronze toe kick and stone overhang.
  d(.14,.17,1.61,w-.14,1.125,2.28,8)[8]=.072;
  d(.14,0,1.61,w-.14,.17,2.28,55)[8]=.012;
  for(let k=0;k<21;k++)d(.174+k*.187,.179,2.28,.247+k*.187,1.125,2.311,40);
  d(.055,1.125,1.525,w-.055,1.225,2.3875,28)[8]=.23;
  // Check-in terminal, service bell and the open guest ledger.
  d(.6125,1.225,1.775,1,1.25,2.025,56);
  d(.775,1.25,1.9,.85,1.4625,1.9625,54);
  d(.475,1.35,1.825,1.125,1.725,1.9,56);
  d(.5,1.375,1.8125,1.1,1.7,1.825,33);
  d(2,1.225,2.075,2.225,1.25,2.3,40);
  for(let k=0;k<4;k++){
   const r=.0875-.0125*k,y=1.25+k*.025;
   d(2.1125-r,y,2.1875-r,2.1125+r,y+.025,2.1875+r,55)[8]=.09;
  }
  d(2.0875,1.35,2.1625,2.1375,1.3875,2.2125,55);
  d(3,1.225,1.775,3.575,1.25,2.15,40);
  for(const a of [3.0125,3.3])d(a,1.25,1.7875,a+.2625,1.2875,2.1375,57);
  d(3.275,1.25,1.9,3.3,1.3,2.175,38);
  mug(d,1.35,1.225,1.8125);
 }else if(i!==Math.floor(nx/2)&&j!==1){
  const m=r()>.45?35:46;
  d(.55,0,.675,2.825,.275,1.5625,40);
  d(.55,.275,.675,2.825,.95,.8875,m);
  for(const a of [.5375,2.625])d(a,.275,.8875,a+.2125,.75,1.5625,m);
  for(let k=0;k<3;k++){
   const a=.75+.625*k;
   d(a,.275,.8875,a+.6125,.5,1.5625,m);
  }
  for(const a of [.8,2.2])d(a,.5,.8875,a+.3375,.8375,1.05,bay%2?39:38)[8]=.12;
  floorLamp(d,2.9375,2.1125,bay);
  d.send(site,'furniture',f,l,bay,{tag:'Lobby lounge'});
  rug(d,.6,1.6625,2.7,2.825,bay);
  d.send(site,'furniture',f,l,bay,{tag:'Lounge rug'});
  d(.9125,.375,1.9625,2.4375,.4625,2.6875,9);
  for(const a of [.975,2.325])d(a,.025,2.025,a+.0625,.375,2.6375,29);
  d(1.125,.4625,2.125,1.425,.5,2.475,57);
  d(1.125,.5,2.125,1.425,.5125,2.475,bay%2?35:33);
  d(1.15,.5125,2.15,1.4,.525,2.2125,57);
  mug(d,2.0625,.4625,2.25);
  chair(d,1.76,3.145,0,1,46);
 }else if(i===Math.floor(nx/2)&&j===nz-1){
  // The runner stops before the revolving door's swept area.
  rug(d,.45,.175,w-.475,w-1.3,bay);
 }
 const counter=d.send(site,'furniture',f,l,bay,{tag:reception?'Hotel check-in':'Lobby furniture'});
 if(reception)hang(site,counter,0,name);
}
function cafeTable(d,bay){
 d(.7,.7125,.825,1.875,.775,1.6125,9);
 d(1.2375,.05,1.1625,1.3375,.7125,1.2625,29)[8]=.117;
 d(1.025,0,.95,1.55,.05,1.475,29)[8]=.17;
 chair(d,1.275,.525,0,-1,40);
 chair(d,1.275,1.95,0,1,40);
 d(.85,.775,1,1.125,.7875,1.275,34)[8]=.19;
 mug(d,.9875,.7875,1.1375);
 if(bay%2)mug(d,1.6,.775,1.3625,35);
 else{
  d(1.3125,.775,1.125,1.7125,.8,1.425,57);
  d(1.35,.8,1.15,1.675,.8125,1.225,33);
 }
 herbs(d,1.475,.775,.975);
}
// Only formerly empty street rooms use the nook. The partition's
// doorway starts beyond the lamp and the full cross aisle stays free.
export function readingNook(site,f,d,bay,l,partition){
 const key=bay+19*l;
 if(partition){
  if(key%2)framedPrint(d,.125,1.3,key);
  else bookshelf(d,.125,1.3375,.5625,key);
  d.send(site,'wall',f,l,bay,{tag:'Apartment wall fittings'});
 }
 if(hash(key,Math.round(f.x*80),91)<.36){
  // Some tenants use the light for a writing table. Turn the chair
  // away from the glass and leave the same aisle behind the desk.
  for(const x of [.4875,1.9125])d(x,0,.525,x+.075,.7375,1.125,40);
  d(.4375,.7375,.475,2.0375,.8125,1.175,9);
  readingLamp(d,.875,.8125,.8125,bay,l);
  d(1.125,.8125,.725,1.5,.85,1.075,57);
  d(1.1625,.85,.7625,1.425,.8625,.8,33);
  mug(d,1.7875,.8125,.9375);
  chair(d,1.325,1.6,0,1,46);
  d.send(site,'furniture',f,l,bay,{tag:'Apartment writing table'});
  return;
 }
 // A club chair facing into the room and a low side table.
 const m=hash(key,8,2)>.5?46:35;
 d(.65,0,.825,1.325,.2375,1.65,40);
 const cover=m===35?.017:.29;
 d(.5,.2375,.75,.6875,1.0125,1.725,m)[8]=cover;
 d(.6875,.2375,.8875,1.4125,.5,1.5875,m)[8]=cover;
 for(const z of [.75,1.5875])d(.6875,.2375,z,1.4125,.6625,z+.1375,m)[8]=cover;
 d(.6875,.5,.975,.8375,.9125,1.5,key%2?39:38);
 d(.85,0,1.975,1.275,.4375,2.3625,40);
 d(.8125,.4375,1.9375,1.3125,.4875,2.4,9);
 if(key%3===1)herbs(d,1.0625,.4875,2.1625);
 else if(key%3)mug(d,1.0625,.4875,2.1625);
 else{
  d(.9,.4875,2,1.1625,.5375,2.325,57);
  d(.8875,.5375,1.9875,1.175,.55,2.3375,33);
 }
 floorLamp(d,.5,2.125,key);
 d.send(site,'furniture',f,l,bay,{tag:'Window reading nook'});
 rug(d,1.4875,.775,2.275,2.3,key);
 d.send(site,'furniture',f,l,bay,{tag:'Reading rug'});
}
function store(site,f,d,w,h,bay,l,rand){
 for(let k=0;k<2;k++){
  const x=.45+k*2.25;
  for(let j=0;j<2;j++)for(let i=0;i<2;i++){
   const z=1.05+j*.94,y=i*.9;
   d(x,y,z,x+1.05,y+.9,z+.89,8);
   for(const q of [0,.922])d(x+q,y,z+.89,x+q+.128,y+.9,z+.945,9);
   d(x+.21,y+.317,z+.893,x+.676,y+.563,z+.914,57);
  }
 }
 d.send(site,'furniture',f,l,bay);
}
export function interior(site,f,x,y,z,w,h,i,j,nx,nz,l,style,hasStairs,rand){
 const bay=i+j*nx,d=pen(x,y,z);
 const suite=style===0&&l>0&&(i+1===nx||j+1===nz);
 if(hasStairs){stairs(site,f,d,w,h,bay,l);return;}
 const landing=l>0&&i===0&&j===Math.floor(nz/2)&&w>=3.93;
 if(style===0&&l===0)lobby(site,f,d,w,h,bay,l,i,j,nx,nz,rand);
 else if(!landing&&(style===0||style===2)&&l>0&&(j===0||j===nz-1))bedroom(site,f,d,w,h,bay,l,rand,suite,j===0);
 else if(!landing&&style===1&&(j===0||j===nz-1||i===nx-1)&&!(l===0&&j===nz-1&&i===Math.floor(nx/2)))office(site,f,d,w,h,bay,l,rand);
 else if(!landing&&style===3&&!(l===0&&j===nz-1&&i===Math.floor(nx/2)))store(site,f,d,w,h,bay,l,rand);
 else if(!landing&&style===2){
  if(f.name==='Central Coffee'&&i===nx-1&&!j){
   // Leave a customer aisle between the glass and the coffee counter.
   // The two end panels carry the stone top and the espresso machine.
   const counter=pen(x+w-1.42,y,z+w,1);
   for(const u of [1.138,2.723])counter(u,0,-.878,u+.075,.784,-.426,40);
   counter(1.095,.784,-.9,2.841,.84,-.349,28);
   counter(1.449,.84,-.843,2.011,1.171,-.447,54)[8]=.088;
   counter(1.481,.877,-.447,1.979,1.137,-.421,29)[8]=.097;
   counter(1.613,1.171,-.776,1.815,1.345,-.565,56)[8]=.082;
   counter(2.246,.84,-.792,2.417,1.046,-.625,34)[8]=.145;
   counter(2.246,1.046,-.792,2.417,1.071,-.625,40);
   counter(1.5,1.171,-.5375,1.9625,1.2125,-.45,11);
   for(const u of [1.25,2.6])mug(counter,u,.84,-.6125);
   counter.send(site,'furniture',f,l,bay,{tag:'Espresso bar'});
   chair(d,1.134,1.136,0,-1,40);
  }else if(j!==nz-1||i!==Math.floor(nx/2)){
   if(f.name==='Central Coffee')cafeTable(d,bay);
   else{
    casework(d,.48,.52,.784,1.66);
    readingLamp(d,.925,.84,.7625,bay,l);
    mug(d,1.875,.84,.925);
    chair(d,2.16,2.08);
   }
  }
  d.send(site,'furniture',f,l,bay,{tag:f.name==='Central Coffee'?'Coffee shop':'Sitting room'});
 }
 if(suite){
  consoleDesk(site,f,x,y,z,w,bay,l,j+1===nz?0:1);
  if(j+1===nz)drapes(site,f,x,y,z,w,h,0,bay,l);
  if(i+1===nx)drapes(site,f,x,y,z,w,h,1,bay,l);
  // Consume the replaced ceiling light's original draw so this room
  // cannot change the deterministic fit-out in the rest of the block.
  rand();return;
 }
 if(style===0&&l===0&&(j+1===nz||i+1===nx)){
  pendant(d,w,h);
  d.send(site,'trim',f,l+1,bay,{tag:'pendant'});
  return;
 }
 if(style===0&&l===0){
  d(w*.5-.029,h-.63,w*.5-.029,w*.5+.029,h-.25,w*.5+.029,55);
  d(w*.5-.385,h-.77,w*.5-.385,w*.5+.385,h-.63,w*.5+.385,55);
  d(w*.5-.326,h-.814,w*.5-.326,w*.5+.326,h-.77,w*.5+.326,18);
 }else{
  // Keep a continuous lighting grid within each row of offices.
  // Unoccupied rooms retain their dark diffusers after sunset.
  const cross=style===1&&hash(j,l,48)<.47;
  // Consume the usual draw even where the hall light is always on.
  const dark=rand()>.55;
  const hall=f.name==='Meridian Hotel'&&j===Math.floor(nz/2)&&i===1;
  const lamp=dark&&!hall?34:style===1&&hash(j,l,49)>.28?50:18;
  const u=cross?.178:.61,v=cross?.61:.178;
  const a=cross?.15:.57,b=cross?.57:.15;
  d(w*.5-u,h-.315,w*.5-v,w*.5+u,h-.25,w*.5+v,54);
  d(w*.5-a,h-.339,w*.5-b,w*.5+a,h-.315,w*.5+b,lamp);
 }
 d.send(site,'trim',f,l,bay);
}
