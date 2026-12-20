import {pen,letters,stock,gauges,cylinder} from './kit.js';
import {merge} from './runs.js';
// Paired hotel wings. Each heavy floor owns its light curtain wall,
// so removing a bearing carries the cladding and its sun blades with it.
const step=3.2,H=3,link=10,storeys=13;
function place(s,f,d,kind,floor,tag=''){
 const parts=gauges(d.take(),kind);
 for(const a of parts)if(a[6]===24||a[6]===55)a[8]=.058;
 // Join touching letter strokes and turned profiles only. Avoid a sort
 // on the hundreds of unique swept bands and stair parts.
 const assembled=kind==='sash'||tag==='Grand stair'?parts:stock(parts);
 const compact=kind==='fixture'||tag==='brass canopy'||tag==='Sky bar';
 return s.add(kind,compact?merge(assembled):assembled,f,floor,{bay:0,tag});
}
// The upper floors draw in under the raked roof. The maximum bow
// occurs just beneath the bridge, above the narrower arcade.
function arc(t){return 4.92+.65*Math.sin(Math.PI*t)-.89*t**6;}
function deck(s,f,i){
 const d=pen(f.x,.15+i*step,f.z);
 // The stairwell is a real cut through each diaphragm.
 // Both levels must meet the edge of the slab as the profile curves.
 const w=Math.max(arc((i+.5)/storeys),arc(Math.min(1,(i+1.5)/storeys)));
 d(-w,H,-6,w,step,-2.55,6);
 d(-w,H,2.55,w,step,6,6);
 for(const k of [-1,1]){
  const a=k*1.5,b=k*w;
  d(Math.min(a,b),H,-2.55,Math.max(a,b),step,2.55,6);
 }
 d.send(s,'slab',f,i+1,0);
 for(const u of [-3.2,3.2])for(const v of [-3.9,0,3.9]){
  d(u-.31,0,v-.31,u+.31,H,v+.31,6);
  d.send(s,'post',f,i,0,{strength:22e6});
 }
 // Switchback with 20 even risers. Each landing clears both flights.
 const dir=i%2?1:-1,x=dir*.75;
 for(let j=0;j<20;j++){
  const z=dir*(-2.55+j*.255),z1=z+dir*.255,y=(j+1)*.16;
  d(x-.75,y-.16,Math.min(z,z1),x+.75,y,Math.max(z,z1),9);
  if(j)d(x-.75,y-.18,Math.min(z,z1),x+.75,y-.16,Math.max(z,z1),11);
  if(j%3===0)d(dir*1.43-.027,y,(z+z1)*.5-.025,dir*1.43+.027,y+.77,(z+z1)*.5+.025,55);
  d(dir*1.43-.034,y+.77,Math.min(z,z1),dir*1.43+.034,y+.946,Math.max(z,z1),55);
 }
 place(s,f,d,'trim',i,'Grand stair');
}
function longFace(s,f,i,side,hand){
 const d=pen(f.x,.15+i*step,f.z,side),w=arc((i+.5)/storeys);
 for(let j=0;j<10;j++){
  const a=j*1.2-6;
  const door=!i&&j>=4&&j<6;
  if(!door){
   d(a,0,w-.08,a+.065,H,w+.038,33);
   d(a+.065,0,w-.04,a+1.2,H,w,47);
   // Staggered linen blinds behind the glass soften the repeated bays.
   if(i>1&&i!==link&&(i*7+j*3+side+hand)%11<2){
    const drop=.24+.095*((i+j*3)%6);
    d(a+.08,2.46-drop,w-.11,a+1.19,2.46,w-.085,39);
   }
  }
 }
 // Two clear-span outer sheets meet at the middle mullion. The
 // individual inner lites and their frames still break separately.
 if(i>0){
  d(-6,.12,w+.038,0,2.47,w+.075,47);
  d(0,.12,w+.038,6,2.47,w+.075,47);
 }
 place(s,f,d,'sash',i);
 // Deep bronze reveals against a continuous cobalt spandrel.
 d(-6,2.56,w+.085,6,step,w+.15,33);
 d(-6,2.47,w+.085,6,2.56,w+.16,55);
 d(-6,H+.09,w+.15,6,step,w+.21,55);
 // Thin turquoise ceramic frit at the sill catches light from the water.
 if(i>0)d(-6,.04,w+.076,6,.105,w+.092,62);
 // A pinched copper sail traces a compound curve up each wing.
 // Its broad face and standing seam are distinct pieces of stock.
 const orientation=hand*(side===3?1:-1);
 for(let j=0;j<6;j++){
  const t=(i+(j+.5)/6)/storeys,y=step*j/6;
  const a=orientation*(4.82-3.1*Math.sin(t*Math.PI)**2+1.37*Math.sin(2*Math.PI*t)-2.93*t**7);
  const width=.33+1.53*t**7+.37*Math.sin(t*Math.PI)**2;
  const rim=w+.46+.59*Math.sin(t*Math.PI)**2;
  d(a-width,y,w+.16,a+width,y+step/6,rim,55);
  const edge=a+orientation*(width-.17);
  d(edge-.17,y,rim,edge+.17,y+step/6,rim+.115,24);
 }
 const edge=-orientation*5.71;
 d(edge-.24,0,w+.085,edge+.24,H,w+.295,55);
 d(edge-.13,0,w+.295,edge+.13,step,w+.425,24);
 if(i===link||i===1||i===storeys-1){
  d(-6,2.81,w+.22,6,3.15,w+.42,55);
  d(-6,2.825,w+.42,6,2.87,w+.46,18);
 }
 place(s,f,d,'trim',i+1);
 if(!i){
  d(-2.56,2.62,w,2.56,2.78,w+1.42,55);
  d(-2.55,2.78,w,2.55,2.85,w+1.42,33);
  d(-1.53,2.55,w+1.08,1.53,2.62,w+1.24,18);
  d(-2.09,2.78,w+1.42,2.09,3.32,w+1.49,29);
  letters(d,'TWIN SPIRES',0,2.866,w+1.49,.05,18,2);
  place(s,f,d,'awning',1,'brass canopy');
 }
}
function endFace(s,f,i,side,hand){
 const d=pen(f.x,.15+i*step,f.z,side),w=arc((i+.5)/storeys);
 // Both promenade entries face the water. At the tenth floor the
 // inner ends open directly onto the skywalk at its own slab height.
 const through=i===link&&side===(hand>0?0:2);
 const gap=through?1.85:w;
 // The inner laminate is continuous behind the individual outer
 // panels. Stop both layers at the edge of the skywalk opening.
 d(-w,0,6,gap,H,6.0375,47);
 for(let j=0;j<8;j++){
  const a=-w+j*(gap+w)/8,b=-w+(j+1)*(gap+w)/8;
  d(a,0,6.0375,a+.06,H,6.155,33);
  if(i>0)d(a+.06,.12,6.105,b,2.46,6.145,47);
 }
 if(i>0)d(-w,.04,6.155,gap,.105,6.18,62);
 d(-w,2.46,6.155,gap,2.55,6.19,55);
 d(-w,2.55,6.155,gap,H,6.18,33);
 place(s,f,d,'sash',i);
 d(-w,H,6,w,step,6.16,33);
 d(-w,H+.0875,6.16,w,step,6.24,55);
 // Reserve the fine profile for the sweeping blade. The nearly
 // straight edge recedes by only 66 mm per floor.
 const sweep=hand*(side===0?1:-1);
 for(const k of [-1,1]){
  if(through&&k===1)continue;
  const sections=k===sweep?6:2;
  for(let j=0;j<sections;j++){
   const t=(i+(j+.5)/sections)/storeys;
   const bow=.21+3.1*t*(1-t);
   const y=step*j/sections;
   const a=k===sweep?k*(4.16-3.35*Math.sin(t*Math.PI)**2+1.08*Math.sin(2*Math.PI*t)-1.06*t**9):k*(4.4-.86*t);
   const width=k===sweep ? .39+1.08*t**5 : .31;
   d(a-width,y,6.19,a+width,y+step/sections,6.21+bow,55);
   const seam=a+k*(width-.15);
   d(seam-.15,y,6.21+bow,seam+.15,y+step/sections,6.31+bow,24);
  }
 }
 place(s,f,d,'trim',i+1);
}
function suites(s,f,i){
 const d=pen(f.x,.15+i*step,f.z);
 for(const e of [-1,1]){
  const z=e*5.08;
  if(i===link)continue;
  if(!i){
   d(-2.2,0,z-.43,2.2,1.03,z+.43,40);
   d(-2.32,1.03,z-.46,2.32,1.13,z+.46,28);
   for(const u of [-1.38,0,1.38]){
    d(u-.067,1.13,z-.05,u+.067,1.44,z+.05,55);
    d(u-.32,1.37,z-.056,u+.32,1.71,z+.056,29);
   }
  }else{
   d(-1.06,0,z-.76,1.06,.37,z+.76,40);
   d(-1.04,.37,z-.74,1.04,.6,z+.74,39);
   d(-1.055,.6,z-.4,1.055,.65,z+.4,i%3?33:35);
   for(const u of [-.5,.5])d(u-.39,.6,z+e*.52-.14,u+.39,.733,z+e*.52+.14,41);
   d(1.24,0,z-.3,1.87,.64,z+.3,9);
   d(1.51,.64,z-.045,1.59,1.06,z+.045,55);
   d(1.32,1.06,z-.2,1.78,1.37,z+.2,18);
  }
 }
 for(const e of [-1,1]){
  const u=e*3.98;
  d(u-.082,H-.072,-2.91,u+.082,H,2.91,(i+e)%3===0?50:18);
 }
 // Wayfinding is visible from both flights as you reach a landing.
 const side=i%2?-1:1;
 const z=3.9*side;
 d(-3.51,1.29,z-.046-side*.32,-2.89,1.84,z+.046-side*.32,33);
 place(s,f,d,'prop',i,'Hotel suite');
 const panel=pen(f.x-3.2,.15+i*step,z+f.z-side*.372,side>0?2:0);
 letters(panel,String(i).padStart(2,'0'),0,1.42,0,.04,18);
 place(s,f,panel,'fixture',i,'Level');
}
// The lounge faces the channel. Half the level remains a clear
// passage from the stair landing to the entrance of the skywalk.
function lounge(s,f,hand){
 const d=pen(f.x,.15+step*link,f.z,hand>0?0:2);
 d(-2.74,0,-5.22,2.74,.97,-4.62,40);
 d(-2.79,.97,-5.3,2.79,1.08,-4.5,28);
 d(-2.72,.88,-4.62,2.72,.93,-4.55,18);
 for(const x of [-2,-1,0,1,2]){
  cylinder(d,x,0,-3.83,.22,.05,29,6);
  d(x-.045,.05,-3.875,x+.045,.71,-3.785,55);
  cylinder(d,x,.71,-3.83,.233,.12,35,6);
  d(x-.024,2.32,-4.92,x+.024,H,-4.87,55);
  cylinder(d,x,2.22,-4.895,.23,.11,55,6);
  cylinder(d,x,2.14,-4.895,.145,.08,18,6);
  const a=x+0.14;
  d(a-.058,1.08,-5.1,a+.058,1.32,-4.984,x%2?35:33);
  d(a-.028,1.32,-5.07,a+.028,1.42,-5.014,x%2?35:33);
 }
 d(-1.84,1.39,-5.985,1.84,2.24,-5.93,29);
 letters(d,'SKY BAR',0,1.57,-5.93,.075,18);
 place(s,f,d,'prop',link,'Sky bar');
}
// The hotel sits on a pale, arcaded podium. Each street elevation
// belongs to the first floor so a broken support takes its cornice too.
function arcade(s,f,side){
 const d=pen(f.x,.15,f.z,side);
 const along=side%2===1,span=along?6.81:5.93;
 const depth=along?6.11:7.14,pitch=span*2/3;
 for(let j=0;j<=3;j++){
  const x=-span+j*pitch;
  d(x-.24,.28,depth-.52,x+.24,2.15,depth,28);
  d(x-.31,0,depth-.58,x+.31,.28,depth+.065,51);
  d(x-.32,2.15,depth-.57,x+.32,2.32,depth+.06,51);
  d(x-.28,2.32,depth-.52,x+.28,4.22,depth,28);
 }
 for(let j=0;j<3;j++){
  const x=-span+(j+.5)*pitch;
  const r=pitch/2-.28;
  for(let k=0;k<24;k++){
   const v=(k+.5)/12-1;
   const h=2.36+1.53*Math.sqrt(1-v*v);
   const a=x-r+k*r/12;
   d(a,h,depth-.52,a+r/12,4.22,depth,28);
  }
  d(x-.125,3.74,depth,x+.125,4.22,depth+.09,51);
 }
 d(-span-.32,4.22,depth-1.12,span+.32,4.4,depth+.12,51);
 d(-span-.36,4.4,depth-1.16,span+.36,4.59,depth+.17,28);
 d(-span-.26,4.59,depth-.14,span+.26,4.68,depth+.04,55);
 d(-span-.25,4.68,depth-.09,span+.25,5.33,depth-.03,10);
 d(-span-.26,5.33,depth-.12,span+.26,5.4,depth,55);
 for(let k=-4;k<=4;k++){
  const x=k*span/4;
  d(x-.035,4.68,depth-.02,x+.035,5.33,depth+.045,55);
 }
 place(s,f,d,'trim',1,'Seafront arcade');
}
function crown(s,f,hand){
 const d=pen(f.x,.15+storeys*step,f.z);
 // Raked roofline, rising away from the glass link. Leave a broad
 // walkable terrace just inside the double blade.
 for(const k of [-1,1]){
  for(let j=0;j<44;j++){
   const v=j/44,a=hand*(6-12*v),b=a-hand*12/44;
   const h=.56+(k===hand?4.4:8.45)*v**1.62+.7*v;
   const cap=.32+1.34*Math.sin(Math.PI*v)**1.35;
   const x=k*(4.34-.79*v*v);
   d(x-.18,0,Math.min(a,b),x+.18,h,Math.max(a,b),47);
   d(x-.4,h,Math.min(a,b),x+.4,h+cap,Math.max(a,b),55);
   d(x-.24,h+cap,Math.min(a,b),x+.24,h+cap+.16,Math.max(a,b),24);
   // The standing seam fans over the rake and disappears into the
   // cap. Follow the same mirrored coordinates as the copper below.
   if(v>.16&&v<.65){
    const low=Math.max(0,(v-.5)/.15)*h;
    const high=Math.min(1,(v-.16)/.18)*h;
    if(high>low){
     const inner=x+k*.18,outer=x+k*(.46+.25*(1-v));
     d(Math.min(inner,outer),low,Math.min(a,b),Math.max(inner,outer),high,Math.max(a,b),55);
    }
   }else if(!(j%6))d(x-.245,0,Math.min(a,b),x+.245,h,Math.min(a,b)+.076,33);
  }
 }
 for(let j=0;j<29;j++){
  const a=j*.25-3.625,v=.5-hand*(a+.125)/7.25;
  const h=5.66+4.05*v-1.19*Math.sin(Math.PI*v);
  const z=-hand*6;
  d(a,0,z-.07,a+.25,h,z+.07,47);
  d(a-.01,h,z-.23,a+.26,h+.48+1.03*Math.sin(Math.PI*v),z+.23,55);
  if(v<.35){
   const low=Math.max(0,(v-.25)/.1)*h;
   const high=(.22+.78*Math.min(1,v/.25))*h;
   if(high>low)d(a,low,z-.31,a+.25,high,z+.31,55);
  }else if(!(j%6))d(a-.045,0,z-.145,a+.045,h,z+.145,33);
 }
 for(const a of [-3.56,3.56]){
  const peak=hand*a<0?10.85:6.56;
  d(a-.155,0,-hand*6-.18,a+.155,peak,-hand*6+.18,55);
  d(a-.09,peak,-hand*6-.09,a+.09,peak+.2,-hand*6+.09,52);
 }
 d(-4.34,0,hand*5.93-.05,4.34,1.11,hand*5.93+.05,10);
 d(-4.37,1.11,hand*5.93-.09,4.37,1.19,hand*5.93+.09,55);
 place(s,f,d,'trim',storeys,'Sail crown');
}
function skywalk(s,f,hand){
 const d=pen(51.5,.15+step*link,5,hand>0?0:2);
 d(-1.41,-.25,-5.5,1.41,0,0,11);
 d(-1.38,2.82,-5.5,1.38,3,0,33);
 for(const e of [-1,1]){
  const a=e*1.56;
  for(let j=0;j<5;j++){
   const z=-5.5+j*1.1;
   d(a-.068,.29,z,a+.068,2.54,z+.08,55);
   d(a-.033,.29,z+.08,a+.033,2.54,z+1.1,10);
  }
  // The bridge rests on a pair of shallow haunches at each tower.
  // The glazed middle stays visually light behind the metal sill.
  for(let j=0;j<18;j++){
   const z=-5.5+j*5.5/18,drop=.39+.76*(1-j/18)**3;
   d(a-.15,-drop,z,a+.15,-.28,z+5.5/18,24);
  }
  d(a-.15,-.28,-5.5,a+.15,.17,0,55);
  d(a-.19,-.15,-5.5,a+.19,-.073,0,18);
  d(a-.18,2.67,-5.5,a+.18,3.06,0,55);
  d(a-.21,3.06,-5.5,a+.21,3.18,0,24);
  for(const side of [-1,1]){
   const bar=a+side*.12;
   d(bar-.05,.96,-5.5,bar+.05,1.015,0,55);
  }
  d(a-.12,.17,-5.5,a+.12,.29,0,62);
  d(a-.12,2.54,-5.5,a+.12,2.64,0,62);
  d(a-.14,2.64,-5.5,a+.14,2.67,0,18);
 }
 place(s,f,d,'awning',link,'Skywalk');
}
export function spires(s){
 for(const hand of [1,-1]){
  const f=s.frame(hand>0?'Twin Spires • North':'Twin Spires • South');
  f.x=51.5-hand*3.5;f.z=5-hand*11.5;f.fitted=true;
  for(let i=0;i<storeys;i++){
   deck(s,f,i);
   for(const side of [1,3])longFace(s,f,i,side,hand);
   for(const side of [0,2])endFace(s,f,i,side,hand);
   suites(s,f,i);
  }
  for(let side=0;side<4;side++)arcade(s,f,side);
  lounge(s,f,hand);crown(s,f,hand);skywalk(s,f,hand);
 }
}
