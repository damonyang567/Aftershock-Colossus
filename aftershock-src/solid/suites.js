// The guest-room fixtures sit in the light that comes through the
// street wall. Each item is stock in the room, including the folds,
// the lining and the shade. Removing its support can pull it down.
import {pen,gauges} from './kit.js';
import {hash} from './matter.js';
import {venetianBlinds} from './windowKit.js';

// Survey House, from the first office floor to the roof. Three bays
// face the street and two face the avenue, either side of the stairs.
// Split rollers stop at the mullions. A pair of curtains can meet
// anywhere on its track. Leave the desk-controlled Venetians at null.
const surveyScreens=[
 [{pull:[.79,.38]},null,{vanes:.41,right:true},{pull:[.33,.62]},{pull:[.16]}],
 [null,{pull:[.16,.61],slats:true},{pull:[.78]},{vanes:.57},null],
 [{pull:[.13]},{curtains:[.14,.48]},null,null,{pull:[.71,.46]}],
 [{pull:[.86,.44,.18],slats:true},{pull:[.28,.88],linen:true},null,
  {pull:[.53]},{curtains:[.39,.09]}]
];
function officeScreen(d,l,bay,side,x,X,sill,rail,survey,light,angle){
 // The four-light shop offices have the same track but split down
 // the middle. Reuse their lift and tilt draws for independent pulls.
 const plan=survey?surveyScreens[l-1]?.[side===3?(bay===0?3:4):bay-6]:
  light<.53&&angle>.56?{pull:[.86-1.31*light,.19+.73*angle],slats:l===2}:null;
 if(!plan)return false;
 const cloth=plan.linen||l===1||l===3?39:46;
 if(plan.curtains){
  // Each pleat shares a full cell of depth with the next. Keep the
  // whole heading on the track, clear of both sash and room partition.
  for(let edge=0;edge<2;edge++){
   const reach=(X-x)*plan.curtains[edge];
   const count=Math.ceil(reach/.175),step=reach/count;
   for(let i=0;i<count;i++){
    const a=edge?X-(i+1)*step:x+i*step;
    const z=i%2?-.15:-.1375;
    const fold=d(a,sill+.0625+.025*(i%2),z,a+step,rail,z+.025,cloth);
    fold[8]=.043;fold[10]=7;
   }
  }
  return true;
 }
 if(plan.vanes){
  // Each hanging blade has a leading and trailing face, an angled
  // section and a little zinc weight sewn into its lower pocket.
  const pitch=.15,count=Math.round((X-x)*plan.vanes/pitch);
  const low=sill+.0875;
  for(let i=0;i<count;i++){
   const a=plan.right?X-.1625-i*pitch:x+.0375+i*pitch;
   const near=plan.right?-.1125:-.125,far=plan.right?-.125:-.1125;
   d(a,low,near,a+.0625,rail,near+.025,cloth)[8]=.039;
   d(a+.0625,low,far,a+.125,rail,far+.025,cloth)[8]=.039;
   d(a,low-.0375,-.1375,a+.125,low,-.0875,54)[8]=.036;
  }
  return true;
 }
 const pull=(a,b,amount,right)=>{
  // Fabric unrolls from the cassette. Leave the chain free of the
  // cloth and its metal bottom rail all the way down to the toggle.
  const head=rail-.0875,y=head-amount*(head-sill-.1);
  d(a,head,-.175,b,rail,-.0875,54)[8]=.044;
  const panel=d(a+.0375,y,-.125,b-.0375,head,-.1125,cloth);
  panel[8]=.064;
  if(plan.slats)panel[10]=6;
  d(a+.0375,y-.0375,-.15,b-.0375,y,-.1,54)[8]=.061;
  const u=right?b-.025:a+.0125,t=head-(right?1.2125:1.375);
  d(u,t,-.1375,u+.0125,head,-.125,41)[8]=.12;
  d(u-.0125,t-.075,-.15,u+.025,t,-.1125,55)[8]=.075;
 };
 const [drop,other,last]=plan.pull;
 const centre=(x+X)*.5;
 if(other===undefined)pull(x,X,drop,bay%2);
 else if(last===undefined){
  const join=centre+(survey?(drop>other?-.5625:.5625):0);
  pull(x,join-.0125,drop,false);
  pull(join+.0125,X,other,true);
 }else{
  pull(x,centre-.575,drop,false);
  pull(centre-.55,centre+.55,other,false);
  pull(centre+.575,X,last,true);
 }
 return true;
}

// The pen is the facade's own, with +Z out. Seat a separate, cuttable
// track on the lintel. The wand clears the fabric, and even
// the deepest box pleat stops short of the guest rooms' curtain track.
export function windowBlinds(site,f,d,l,bay,side,x,X,sill,top,style,drop=0){
 const key=Math.round(f.x*80)+4*bay+side,light=hash(key,l,735);
 const angle=hash(key,l,736),tilt=(angle<.5?-1:1)*(.27+.54*Math.abs(2*angle-1));
 const office=style==='office',hotel=style==='hotel';
 const lift=!l?.79+.12*light:hotel?.81-.49*drop-.13*light:office?.36+.48*light:.5+.37*light;
 const slat=office?54:hash(key,l,737)<.26?9:41;
 const cloth=style==='cafe'?38:office?46:hash(key,l,738)<.42?46:39;
 const rail=top-.05,hem=rail-(office?.075:hotel?.1625:.1125);
 d(x,rail,-.2,X,top,-.0875,office?54:40)[8]=.115;
 const survey=office&&l>0&&f.name==='Survey House';
 if(office&&l>0&&officeScreen(d,l,bay,side,x,X,sill,rail,survey,light,angle)){
  d.send(site,'trim',f,l+1,bay,{tag:'Venetian blinds'});
  return;
 }
 if(survey){
  // Match the desk orientations in rooms.js. Screens facing the glass
  // need a longer drop. A desk side-on to it can keep the view.
  const glare=(hash(bay,l,41)<.44)===(side===3);
  const open=glare?.08+.88*light*light:.54+.46*Math.min(1,light*1.55);
  const pitch=hash(key,l,737)<.45?0:tilt;
  const draw=(a,b,lift,tilt)=>venetianBlinds(d,a,sill,b,rail,-.0875,.0625,{lift,tilt},slat,46);
  if(hash(bay,l,43)<.29){
   // Opposing desks have independent pulls. Split at a mullion and
   // keep both cassettes on the original cuttable headrail.
   const left=hash(bay,l,42)<.5;
   const joint=(x+X)*.5+(left?-.5625:.5625),high=.85+.15*hash(key,l,738);
   draw(x,joint-.0125,left?high:open,left?0:pitch);
   draw(joint+.0125,X,left?open:high,left?pitch:0);
  }else draw(x,X,open,pitch);
 }else venetianBlinds(d,x,sill,X,rail,-.0875,.0625,{lift,tilt},slat,46);
 // Contrast piping, a short return over each tape and a recessed
 // central panel. The valance hangs on the room side of the slats.
 const edge=office?.075:.1375;
 const panel=(a,b,y,z)=>{
  const fold=d(a,y,z,b,rail,z+.025,cloth);
  fold[8]=.066;fold[10]=7;
  d(a,y-.025,z,b,y,z+.025,office?54:hotel?55:41)[8]=.068;
 };
 panel(x,x+edge,hem-.05,-.2125);
 panel(x+edge,X-edge,hem,-.2);
 panel(X-edge,X,hem-.05,-.2125);
 d.send(site,'trim',f,l+1,bay,{tag:'Venetian blinds'});
}

// Spun lamp brass uses the gauge of a light fitting, even when it
// rides on the same carrier as a heavy bureau or a ceiling cornice.
function brass(d,...box){
 gauges([d(...box,55)],'fixture');
}
function shade(d,x,y,z,lit){
 for(let k=0;k<8;k++){
  const r=(15-k)/80;
  const a=d(x-r,y+.0375*k,z-r,x+r,y+.0375*(k+1),z+r,lit?18:46);
  // Three cells high and one cell narrower at either end of the
  // course. Keep the course and its vertical phase through a cut.
  a[8]=.057;a[10]=2048+28+(k+(a[1]%3)*8)*32;
 }
}

// Full-height version of the turned bedside light. The shade uses
// the same formed surface as the reading lamps, down to the cut ends.
export function floorLamp(d,x,z,key){
 const y=1.325+.2*hash(key,17,4);
 brass(d,x-.15,0,z-.15,x+.15,.0375,z+.15);
 d(x-.1125,.0375,z-.1125,x+.1125,.0875,z+.1125,40);
 brass(d,x-.025,.0875,z-.025,x+.025,y-.1,z+.025);
 d(x-.05,y-.1,z-.05,x+.05,y,z+.05,35)[8]=.16;
 shade(d,x,y,z,hash(key,17,5)>.23);
 brass(d,x-.025,y+.3,z-.025,x+.025,y+.35,z+.025);
}

// A low pile over a dark bound edge. Bands are set into the weave
// alongside each other. Only two cells from floor to top.
export function rug(d,x,z,X,Z,key){
 const m=hash(key,21,1)>.53?38:46;
 d(x,0,z,X,.0125,Z,48);
 let u=x+.05;
 for(const [end,mat] of [[x+.125,m],[x+.1625,39],[X-.1625,48],[X-.125,39],[X-.05,m]]){
  d(u,.0125,z+.0375,end,.025,Z-.0375,mat)[8]=.39;
  u=end;
 }
}

// A stepped ceramic profile, exposed coffee and an open loop handle.
// Use whole cells at the joins even on a reversed or quarter-turned desk.
export function mug(d,x,y,z,m=34){
 d(x-.0375,y,z-.05,x+.0375,y+.0875,z+.05,m)[8]=.21;
 for(const v of [-.05,.0375])d(x-.0375,y+.0875,z+v,x+.0375,y+.1125,z+v+.0125,m);
 for(const u of [-.05,.0375])d(x+u,y,z-.0375,x+u+.0125,y+.1125,z+.0375,m)[8]=.32;
 d(x-.0375,y+.0875,z-.0375,x+.0375,y+.1,z+.0375,40);
 for(const v of [.0125,.075])d(x+.05,y+v,z-.0125,x+.0875,y+v+.0125,z+.0125,m);
 d(x+.0875,y+.0125,z-.0125,x+.1,y+.0875,z+.0125,m);
}

// Fresh stems in a flared earthenware pot, small enough for a table.
export function herbs(d,x,y,z){
 d(x-.0625,y,z-.0625,x+.0625,y+.1375,z+.0625,13)[8]=.22;
 d(x-.075,y+.1375,z-.075,x+.075,y+.1625,z+.075,13)[8]=.28;
 for(let k=-1;k<=1;k++){
  const u=x+.0625*k,top=y+(k===0?.425:k>0?.3375:.2875);
  d(u-.0125,y+.1625,z-.0125,u+.0125,top,z+.0125,35)[8]=.025;
  d(u-.05,top,z-.05,u+.05,top+.0625,z+.05,k?42:58);
 }
}

// A walnut picture rail on the room side of a partition. Cut-paper
// silhouettes, skyline and setting sun sit on a recessed cream mat.
export function framedPrint(d,x,z,key){
 const level=1.55,land=hash(key,73,1)>.53;
 const paint=(u,y,v,Y,depth,m)=>d(x+depth,y,z+u,x+depth+.0125,Y,z+v,m);
 paint(-.6,1.15,.6,2.025,0,40);
 paint(-.5625,1.1875,.5625,1.9875,.0125,55)[8]=.10;
 paint(-.5375,1.2125,.5375,1.9625,.025,57);
 paint(-.4625,1.3,.4625,level,.0375,land?35:33)[8]=.08;
 paint(-.4625,level,.4625,1.875,.0375,land?63:45)[8]=.08;
 paint(.225,1.7,.35,1.825,.05,land?39:38);
 for(let j=0;j<5;j++){
  const u=-.4625+j*.125;
  paint(u,level-.0375,u+.125,level+.05+.2*hash(key,73,5+j),.05,j%2?40:land?35:33)[8]=.12;
 }
 paint(.175,1.4375,.3875,1.4625,.05,39);
}

// Open-ended shelf with clothbound spines, foil labels and two
// horizontal volumes. The brackets and books meet the same board.
export function bookshelf(d,x,y,z,key){
 d(x,y,z,x+.1625,y+.0375,z+1.125,9);
 for(const u of [.1,.975])d(x,y-.125,z+u,x+.125,y,z+u+.05,40);
 const tones=[35,38,33,57,40,63,46];
 let u=z+.05;
 for(let k=0;k<7;k++){
  const end=u+.0625+.0375*hash(key,k,31),top=y+.225+.125*hash(key,k,32);
  const m=tones[(k+key)%tones.length];
  d(x,y+.0375,u,x+.15,top,end,m)[8]=m===57?1:.14;
  if(k%3===1)d(x+.15,top-.075,u,x+.1625,top-.05,end,57);
  u=end;
 }
 for(let k=0;k<2;k++){
  const base=y+.0375+k*.0625,a=z+.7375+k*.05;
  d(x,base,a,x+.15,base+.05,a+.25,57);
  d(x,base+.05,a,x+.1625,base+.0625,a+.25,k?35:40)[8]=.12;
 }
}

export function readingLamp(d,x,y,z,bay,l){
 const light=hash(l,bay,12);
 if(light<.215){
  // A leather valise on the bureau instead of a lamp.
  d(x-.351,y,z-.142,x+.146,y+.157,z+.142,40);
  d(x-.34,y+.157,z-.139,x+.136,y+.217,z+.139,40);
  for(const u of [-.253,.021])brass(d,x+u,y+.217,z-.139,x+u+.031,y+.231,z+.139);
  return;
 }
 const lamp=hash(l,bay,451);
 const stem=l===5&&bay===10?.338+.199*lamp:.246+.372*lamp;
 brass(d,x-.127,y,z-.105,x+.127,y+.025,z+.105);
 d(x-.098,y+.025,z-.081,x+.098,y+.055,z+.081,35);
 brass(d,x-.072,y+.055,z-.072,x+.072,y+.069,z+.072);
 d(x-.053,y+.069,z-.053,x+.053,y+.157,z+.053,35);
 brass(d,x-.062,y+.157,z-.062,x+.062,y+.176,z+.062);
 brass(d,x-.014,y+.176,z-.014,x+.014,y+stem,z+.014);
 shade(d,x,y+stem,z,light>.39);
 brass(d,x-.019,y+stem+.30,z-.019,x+.019,y+stem+.333,z+.019);
}
export function pendant(d,w,h){
 const x=w*.5,y=h-.25,z=w*.632;
 // An opal-glass lantern with a flared brass gallery and a second
 // diffuser underneath. The narrow ribs sit clear of the glass.
 function layer(r,top,bottom,lit=false){
  if(!lit)return brass(d,x-r,y-bottom,z-r,x+r,y-top,z+r);
  const a=d(x-r,y-bottom,z-r,x+r,y-top,z+r,18);
  a[8]=.065;a[10]=4;
 }
 layer(.107,0,.052);
 layer(.017,.052,.3375);
 layer(.085,.3375,.3625);
 layer(.163,.3625,.3875);
 layer(.225,.3875,.4125);
 layer(.1875,.4125,.70,true);
 for(const side of [-1,1])for(const edge of [-1,1]){
  const u=.1625*side,v=.2*edge;
  brass(d,x+u-.0125,y-.70,z+v-.0125,x+u+.0125,y-.4125,z+v+.0125);
  brass(d,x+v-.0125,y-.70,z+u-.0125,x+v+.0125,y-.4125,z+u+.0125);
 }
 layer(.225,.70,.725);
 layer(.159,.725,.775,true);
 layer(.043,.775,.794);
}
export function drapes(site,f,x,y,z,w,h,side,bay,l){
 const d=pen(side?x+w:x,y,z+w,side),top=h-.3375;
 // The rail bears on the soffit above this room. The two panels overlap
 // in depth at the pleats but each is a single layer of physical fabric.
 d(.447,top,-.3625,w-.447,h-.25,-.2375,40)[8]=.32;
 brass(d,.47,top+.0125,-.2375,w-.47,top+.0375,-.221);
 // Some rooms have one panel over the desk, others have both
 // drawn almost shut. Keep the penthouse sight line undisturbed.
 const key=bay*2+side,shade=hash(l,key,40);
 const vault=l===5&&bay===10;
 const arrangement=hash(l,key,822);
 for(let bank=0;bank<2;bank++){
  const draw=hash(l,key,169+bank);
  const gathered=.29+draw*draw*(shade<.21?1.15:.606);
  const folds=Math.round(gathered/.088);
  const pulled=bank===0?arrangement<.28:arrangement>.61&&arrangement<.84;
  // A right-hand return on the east elevation faces the doorway.
  // Stack those pleats beyond the jamb and stop at the centre seam.
  const jamb=side&&bank?.7:.46;
  const reach=vault?gathered:Math.min(w*.5-jamb,arrangement>.875?1.44+.17*draw:
   pulled?.94+.882*draw:.197+.341*draw);
  // Spreading a panel reuses its pleats. Gathered fabric needs fewer.
  const count=vault?folds:Math.min(folds,Math.ceil(reach/.146),7),step=reach/count;
  const hem=.069+hash(l,key,567+bank)*.113;
  for(let j=0;j<count;j++){
   const a=jamb+j*step,b=a+step;
   // A spread panel has shallower pleats than the stacked lining.
   const depth=vault?.04:.025;
   const offset=j%2===0?-.266:vault?-.291:-.2785;
   const line=d(bank?w-b:a,hem+hash(l*53+bank,key,j)*.04,offset-depth,
    bank?w-a:b,top,offset,shade>.79?46:39);
   line[8]=.052;line[10]=7;
  }
 }
 d.send(site,'trim',f,l+1,bay,{tag:'window drapes'});
}
