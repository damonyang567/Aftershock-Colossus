// Meridian service yards. Local +z faces away from the wall. The pavement
// sits at 15 cm, below the shop floors and the brownstones' raised parlors.
import {pen,cylinder,letters,stock} from './kit.js';
import {merge,S,writeRun} from './runs.js';

const at=(x,z,side)=>pen(x,.15,z,side);
const signs=[-1,1];
const thickness={
 11:.0025,29:.0025,30:.0025,           // steel and iron
 24:.0015,36:.0015,54:.0015,55:.0075, // conduit, cases and valve
 32:.004,33:.004,35:.004,56:.004,      // enamelled skins
 22:.0006,23:.0006                     // reflective film
};

// Keep folded stock solid to the shot, but charge it only for the sheet.
// Mitre the fittings before combining adjacent runs. In particular, no
// invisible second volume of fuel lives under a hoop or a warning label.
function fit(s,d,tag,kind='prop',pitch=0){
 const rows=d.take();
 for(const a of rows){
  if(a[8]!=null)continue;
  const gauge=thickness[a[6]];
  if(gauge)a[8]=Math.min(1,gauge/(S*Math.min(a[3]-a[0],a[4]-a[1],a[5]-a[2])));
 }
 const n=s.add(kind,merge(stock(rows)),null,0,{tag});
 // The surface-net pass follows the remaining stock through a local cut.
 if(pitch){n.stock=true;n.surface=pitch;}
 return n;
}

// A flattened base, off-centre shoulders and two ears above a gathered
// neck. Each sack rests on the paving or the load inside the skip.
function sack(s,d,x,y,z,lean){
 const skin=lean<0?37:56,w=y?.1875:.2375,h=y&&lean>0?.41:.5;
 // Unequal chords pick out the folds pulled up towards the knot. Use
 // the same creases on successive courses, fading out at the foot.
 let bottom=0;
 for(const [top,scale,shift] of [[.09,.76,0],[.25,.97,0],[.48,1,1],
  [.65,.91,1],[.8,.76,2],[.9,.57,4],[1,.29,5]]){
  const r=w*scale,c=x+lean*shift*.0125;
  for(let i=-4;i<4;i++){
   const v=(i+.5)/4,a=r*Math.sqrt(1-v*v);
   const tuck=i%3===0?Math.min(.025,a*.3):0;
   d(c-a+tuck,y+h*bottom,z+r*i/4,c+a-(i===1?.0125:0),y+h*top,z+r*(i+1)/4,skin);
  }
  bottom=top;
 }
 const u=x+lean*.0625;
 d(u-.05,y+h,z-.05,u+.05,y+h+.0375,z+.05,lean<0?23:38);
 for(const a of signs){
  const v=u+a*.05;
  d(v-.0375,y+h+.0375,z-.05,v+.0375,y+h+(a===lean?.1375:.1),z+.05,skin);
  d(v+a*.0375-.0375,y+h+.075,z-.0375,v+a*.0375+.0375,y+h+.1125,z+.025,skin);
 }
 const bag=d.take();
 for(const a of bag)a[8]=a[6]===56?.029:.064;
 const n=s.add('prop',merge(stock(bag)),null,0,{tag:'Tied trash bag'});
 n.stock=true;n.surface=.03125;
}

function dumpster(s,d,paint,number){
 // Swivelling wheels, forks, skids and a hollow pressed-steel body.
 const wheel=(l,b,k,h,t,f,m)=>d(b,k,l,t,f,h,m);
 for(const k of signs){
  const x=k*.725;
  for(const z of [-.3375,.3375]){
   cylinder(wheel,z,x-.0375,.075,.075,.075,37,12);
   for(const a of [x-.0625,x+.0375])d(a,.0625,z-.0375,a+.025,.15,z+.0375,11);
   d(x-.075,.0625,z-.0125,x+.075,.0875,z+.0125,54);
  }
  d(x-.0875,.15,-.4625,x+.0875,.2,.4625,30)[7]=11;
 }
 d(-.9,.2,-.475,.9,.2375,.475,11);
 for(const k of signs){
  const z=k*.45,x=k*.875;
  d(-.9,.2375,z-.025,.9,1.125,z+.025,paint);
  d(x-.025,.2375,-.425,x+.025,1.125,.425,11);
  // Open fork sleeves. The rusty bottom plate is visible end-on.
  const a=k<0?-1.05:.9;
  for(const y of [.6,.8125])d(a,y,-.475,a+.15,y+.0375,.475,y===.6?30:11);
  const b=k<0?a:a+.1125;
  d(b,.6375,-.475,b+.0375,.8125,.475,paint);
  for(const v of [.3375,.85]){
   const u=k*v;
   d(u-.0375,.2375,.475,u+.0375,1.125,.525,11);
   d(u-.025,.2625,.525,u+.025,.3375,.5375,30);
  }
  d(-.95,1.125,z-.075,.95,1.2,z+.075,11);
  d(x-.075,1.125,-.375,x+.075,1.2,.375,11);
  d(x-.0625,1.0125,.475,x+.0625,1.075,.55,23);
  d(k*.5625-.125,1.1625,-.575,k*.5625+.125,1.2625,-.5,30);
 }
 // Either ribbed lid can be folded back against its hinge.
 const hand=paint===33?-1:1;
 const lid=(a,b,c,A,B,C,m)=>hand>0?d(a,b,c,A,B,C,m):d(-A,b,c,-a,B,C,m);
 lid(-.95,1.2,-.525,-.0125,1.25,.5375,37)[8]=.18;
 lid(.0125,1.2,-.5625,.95,2.2125,-.5125,37)[8]=.18;
 for(let i=0;i<5;i++){
  const x=.0875+i*.2;
  lid(-x-.025,1.25,-.425,-x+.025,1.2875,.4625,56);
  lid(x-.025,1.275,-.5125,x+.025,2.1375,-.475,56);
 }
 lid(-.625,1.25,.4125,-.35,1.3,.5,11);
 // Scraped enamel, a stamped carting number and two reflective strips.
 d(-.2375,.575,.475,.2375,.925,.5,34)[8]=.06;
 d(-.2375,.7875,.5,.2375,.925,.5125,11);
 letters(d,'NYC',0,.8125,.5125,.0125,22,1,.0125);
 letters(d,number,0,.5875,.5,.025,56,1,.0125);
 for(const k of signs){
  d(k*.2-.0125,.6625,.5,k*.2+.0125,.6875,.5125,29);
  d(k*.6375-.175,.5,.475,k*.6375+.175,.525,.5,paint)[7]=13;
 }
 d(-.9,.2375,.475,.9,.2625,.5,30)[7]=16;
 for(const x of [-.75,.425]){
  d(x,.8625,.475,x+.325,.9375,.4875,22);
  d(x+.0875,.8625,.4875,x+.2375,.9375,.5,32);
  for(let j=0;j<5;j++){
   const u=x+j*.0625,t=.275+.0125*((j*7+Number(number)+(x<0?1:0))%5);
   d(u,.2625,.475,u+.0625,t,.4875,j===1?11:30)[7]=j*3;
  }
 }
 // Light, compressed cardboard under the exposed bags.
 lid(.025,.2375,-.425,.85,1.025,.425,46)[8]=.22;
 for(const x of [.05,.175,.3])lid(x,1.025,-.4,x+.1,1.1875,-.275,57)[8]=.18;
 fit(s,d,'Steel dumpster '+number);
 sack(s,d,hand*.2375,1.025,.1625,-hand);
 sack(s,d,hand*.5875,1.025,-.1625,hand);
}

// Four-way entry block pallets. Each one is separate, including its
// stringer boards, so the forks and spaces between deck boards stay open.
function pallets(s,d,count){
 for(let j=0;j<count;j++){
  const x=[0,.05,-.025,.0125][j],z=j%2?.025:-.025,y=j*.175;
  for(const u of [-.525,0,.525]){
   d(x+u-.075,y,z-.475,x+u+.075,y+.025,z+.475,8)[7]=j?5:14;
   for(const v of [-.4,0,.4])d(x+u-.0625,y+.025,z+v-.0625,x+u+.0625,y+.125,z+v+.0625,8);
   d(x+u-.075,y+.125,z-.475,x+u+.075,y+.15,z+.475,9);
   d(x+u-.0375,y+.05,z+.4625,x+u+.0375,y+.1,z+.475,j%2?33:63)[8]=.12;
  }
  for(let i=-3;i<=3;i++){
   const v=z+.1375*i,l=x-.6+(i===2&&j===count-1?.1125:0);
   const half=i%2?.05:.0625;
   d(l,y+.15,v-half,x+.6,y+.175,v+half,(i+j)%3?9:8)[7]=((i+3)*5+j*3)%12;
   if(j===count-1)for(const a of [l+.05,x+.525])d(a,y+.175,v-.0125,a+.025,y+.1875,v+.0125,30);
  }
  fit(s,d,'Shipping pallet');
 }
}

// A recessed iron grille over an open brick throat. Keep the louvers,
// inner copper riser, clinker soldiers and blackened cap cuttable.
function vent(s,d){
 d(-.4,0,-.25,.4,.1,.25,20);
 d(-.3625,.1,-.225,.3625,.7,-.1375,26);
 for(const a of [-.3625,.2625])d(a,.1,-.1375,a+.1,.7,.225,7);
 d(-.2625,.1,.125,.2625,.25,.225,7);
 d(-.2625,.6,.125,.2625,.7,.225,26);
 for(let i=0;i<5;i++){
  const y=.2625+i*.0625;
  d(-.2625,y,.125,.2625,y+.025,.2,29);
  d(-.2625,y-.0125,.2,.2625,y+.0125,.2375,30);
 }
 cylinder(d,0,.1,0,.1125,.475,24,10,.075);
 cylinder(d,0,.575,0,.1375,.0625,30,10,.075);
 for(const k of signs){
  const z=k*.2,x=k*.325;
  d(-.3875,.7,z-.0625,.3875,.775,z+.0625,26)[7]=19;
  d(x-.0625,.7,-.1375,x+.0625,.775,.1375,26)[7]=14;
 }
 for(let i=-4;i<=4;i++)d(i*.0625-.0125,.7375,-.1375,i*.0625+.0125,.775,.1375,29);
 fit(s,d,'Brick steam vent');
}

// A zinc service cabinet on two wall cleats. The risers turn back
// into the masonry at both ends. Dials face out along the local z axis.
function meters(s,d,count,head=2.875){
 const r=count*.1625;
 for(const y of [1.25,1.75])d(-.1375,y,0,.1375,y+.075,.0625,30);
 d(-r,1.175,.0625,r,1.9,.2,36);
 d(-r-.025,1.9,.0375,r+.025,1.9375,.25,11);
 d(-r,1.1875,.2,r,1.2375,.225,29);
 const face=(l,b,k,h,t,f,m)=>d(l,k,b,h,f,t,m);
 for(let i=0;i<count;i++){
  const x=(i+.5)*.325-r;
  d(x-.15,1.2625,.2,x+.15,1.875,.225,54);
  d(x-.1125,1.3125,.225,x+.1125,1.3875,.25,11);
  d(x-.0625,1.3375,.25,x+.05,1.3625,.2625,i?22:23);
  cylinder(face,x,.225,1.625,.1375,.0625,29,22);
  cylinder(face,x,.2875,1.625,.1125,.05,36,18);
  cylinder(face,x,.3375,1.625,.0875,.0125,34,14);
  d(x-.05,1.625,.35,x+.05,1.6625,.3625,56);
  for(const u of [-.0375,0,.0375])d(x+u-.0125,1.5875,.35,x+u+.0125,1.6125,.3625,11);
  d(x+.0875,1.45,.25,x+.1125,1.55,.275,24);
  d(x+.075,1.4125,.2375,x+.125,1.4625,.2875,32);
  const u=(i-(count-1)*.5)*.0875;
  for(const [b,t] of [[.625,1.175],[1.9375,head-i*.1125]]){
   const y=b<1?b:t-.0625;
   d(u-.025,b,.075,u+.025,t,.125,i===1?24:36);
   d(u-.025,y,0,u+.025,y+.0625,.075,29);
   for(const v of [b+.075,t-.1125])d(u-.0375,v,.0625,u+.0375,v+.0375,.1375,11);
  }
 }
 for(const y of [.95,2.175])d(-.1625,y,0,.1625,y+.0375,.15,36);
 fit(s,d,'Electric meter bank and conduit','trim');
}

function bumper(s,d){
 d(-.2125,.525,0,.2125,1.3,.0625,30);
 for(const k of signs){
  const u=k*.175;
  d(u-.0375,.5625,.0625,u+.0375,1.2625,.15,11);
  for(const y of [.6,1.175])d(u-.025,y,.15,u+.025,y+.05,.175,54);
 }
 // Laminated rubber with a recessed seam between each pair of pads.
 d(-.1375,.5625,.0625,.1375,1.2625,.1625,37);
 for(let i=0;i<7;i++){
  const y=.5625+i*.1;
  d(-.1375,y,.1625,.1375,y+.0875,.2125,37);
 }
 d(-.2125,1.3,0,.2125,1.4125,.0875,23);
 for(let j=0;j<4;j++)for(let i=0;i<3;i++){
  const u=j*.1+i*.025-.2125;
  d(u,1.3+i*.0375,.0875,u+.05,1.3375+i*.0375,.1,56);
 }
 fit(s,d,'Loading dock bumper','trim');
}

// Each red vessel owns its own fuel. The stock engine schedules a second
// blast on a cut through 17, including a rifle bore through the placard.
function fuel(s,d,bottle=false){
 const r=bottle?.175:.275,mid=bottle?.325:.45;
 // Lay the decal into the outermost 25 mm of each matching chord. It
 // wraps the cylinder, even at the points of the diamond on a small tank.
 const across=(l,b,k,h,t,f,m)=>d(k,b,l,f,t,h,m);
 const half=bottle?4:6;
 for(let i=-half;i<half;i++){
  const x=i*.025,v=x+.0125,w=(half+.5-Math.abs(i+.5))*.025;
  const z=Math.sqrt(r*r-v*v);
  if(Math.abs(i+.5)<1){
   d(x,mid-.025,z-.025,x+.025,mid+(bottle?.05:.075),z,56);
   d(x,mid-.075,z-.025,x+.025,mid-.05,z,56);
  }
  d(x,mid-w,z-.025,x+.025,mid+w,z,22);
 }
 if(bottle){
  cylinder(d,0,0,0,.15,.075,30,10);
  // The lighter liquid, headspace and tare together weigh less than
  // an equal volume of the engine's standard drum fuel.
  const lpg=(...args)=>{across(...args)[8]=.6;};
  for(const [y,R,h] of [[.075,.15,.05],[.125,r,.4],[.525,.15,.05],[.575,.1,.05]])
   cylinder(lpg,0,y,0,R,h,17,Math.round(R*80));
  // A brass valve protected by a slotted collar.
  cylinder(d,0,.625,0,.05,.1125,55,6);
  d(-.075,.7375,-.025,.075,.775,.025,29);
  for(const x of [-.1125,.075])d(x,.6,-.05,x+.0375,.8125,.05,32);
  d(-.1125,.775,-.0875,.1125,.825,-.05,32);
 }else{
  // Rolled chimes and ribs. The two bungs sit proud of a recessed head.
  cylinder(across,0,0,0,.3,.05,30,24);
  cylinder(across,0,.05,0,r,.825,17,22);
  for(const y of [.25,.6])cylinder(across,0,y,0,.3,.05,32,24,.25);
  cylinder(across,0,.825,0,.3,.075,11,24,.25);
  for(const k of signs){
   cylinder(d,k*.15,.875,0,k<0?.05:.0375,.0375,54,6);
   d(k*.15-.025,.9125,-.0125,k*.15+.025,.925,.0125,29);
  }
 }
 const n=fit(s,d,bottle?'Propane cylinder':'Fuel drum','prop',.025);
 // A moved, worn or breached vessel always uses the original volume
 // mesh. Keep the exact unmarked stock for the standing one.
 const blank=n.barrel=new Uint32Array(n.count*4);let i=0;
 for(const a of n.peek()){writeRun(blank,i,a);i+=4;}
}

export function alleyLife(s){
 // East Arcade's rear faces +X. Both shop doors are on the short
 // returns. Build the centre drum first. The solver uses the first
 // breached fuel part as the origin of the next blast in the row.
 dumpster(s,at(53.575,-16.6,1),35,'28');
 sack(s,at(53.425,-15.225,1),0,0,0,1);
 meters(s,at(52.8125,-18.45,1),2);
 vent(s,at(53.3,-19.225,1));
 fuel(s,at(53.425,-22.775,1));
 fuel(s,at(53.5,-20.775,1));
 fuel(s,at(53.4,-20.075,1));
 pallets(s,at(53.65,-21.8,1),3);
 fuel(s,at(53.45,-24.6,1));
 fuel(s,at(53.675,-23.925,1));

 // Keep the north end of the stair wing clear. The west freight gate
 // of King Street Steam Works opens towards it across the narrow yard.
 dumpster(s,at(-63.85,-40.975,3),33,'41');
 sack(s,at(-63.775,-42.35,3),0,0,0,-1);
 meters(s,at(-63.15,-38.775,3),3,2.55);
 vent(s,at(-63.5125,-37.25,3));
 for(const z of [-39.6125,-37.9375])bumper(s,at(-63.15,z,3));
 pallets(s,at(-63.875,-38.8,3),4);
 // The last clerestory clears the eastern end of the steam plant.
 fuel(s,at(-45.425,-36.975,2));
 fuel(s,at(-44.725,-37.1,2));
 fuel(s,at(-45.1,-37.675,2),true);
 for(const x of [-45.925,-44.25])bumper(s,at(x,-36.4,2));

 // Harbor Market's two stair windows have solid spandrels. Stop west
 // of the low arch and keep both end arcades open to pedestrians.
 dumpster(s,at(-60.675,46.425,0),35,'06');
 sack(s,at(-59.325,46.15,0),0,0,0,-1);
 pallets(s,at(-58.3,46.375,0),3);
 fuel(s,at(-57.2,46.175,0));
 fuel(s,at(-56.5,46.225,0));
 fuel(s,at(-56.875,46.825,0),true);

 // South Brownstones. Use the brick between the rear openings, above
 // the planters. Only the two closed end gardens take ground fittings.
 for(const x of [-25.5,-16.5,-5,4])meters(s,at(x,64.125,2),2);
 fuel(s,at(-24.575,63.85,2),true);
 fuel(s,at(-24.125,63.825,2),true);
 vent(s,at(2.875,63.8,2));
}
