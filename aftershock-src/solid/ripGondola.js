import {pen,stock,gauges,letters,bench} from './kit.js';
import {merge} from './runs.js';

// Heights are the running surface of the haul ropes. Both tracks and
// every carrier use the same profile, including the sag between towers.
const supports=[[-74,10.5],[-50,20],[-9,16],[17,6.5]];
function elevation(z){
 for(let i=1;i<supports.length;i++){
  const [a,h]=supports[i-1],[b,H]=supports[i];
  if(z>b)continue;
  const t=(z-a)/(b-a);
  return h+(H-h)*t-4*t*(1-t)*(b-a)*.037;
 }
 return 6.5;
}
function piece(s,d,tag,metal=false){
 const runs=stock(gauges(d.take(),'prop'));
 if(metal)for(const r of runs)if(r[6]===31||r[6]===29||r[6]===56)r[8]=.073;
 return s.add('prop',merge(runs),null,0,{tag});
}
function capsule(s,x,z,id,docked){
 const d=pen(x,elevation(z)-4.2,z,1);
 // Pressed yellow shell, rolled corners, blue glass and black rubber base.
 for(const [y,t,w,b,m] of [[0,.12,1.27,.92,37],[.12,.21,1.39,1.01,31],[.21,.28,1.47,1.08,31],[2.48,2.59,1.47,1.08,31],[2.59,2.68,1.39,1.01,31],[2.68,2.73,1.29,.94,56]]){
  d(-w,y,-b+.15,w,t,b-.15,m);
  for(const k of [-1,1])d(-w+.15,y,k*b-.075-.075*k,w-.15,t,k*b+.075-.075*k,m);
 }
 for(const k of [-1,1]){
  const a=k*1.43;
  for(const [lo,hi,m] of [[.28,.83,31],[.83,.88,41],[.88,1,33],[2.34,2.48,31]])d(a-.04,lo,-.93,a+.04,hi,.93,m);
  // Divide the windscreen at the gasket instead of burying it in the glass.
  for(const v of [-.89,0,.89])d(a-.06,1,v-.042,a+.06,2.34,v+.042,56);
  for(const v of [-.445,.445]){
   d(a-.04,1,v-.403,a+.04,2.1,v+.403,10);
   d(a-.04,2.1,v-.403,a+.04,2.34,v+.403,47);
  }
  for(const e of [-1,1]){
   const u=k*1.32,v=e*.93;
   d(u-.085,.28,v-.08,u+.085,2.48,v+.08,29);
  }
  const b=k*1.03;
  const open=docked&&k>0;
  for(const [l,r] of open?[[-1.32,-.44],[.44,1.32]]:[[-1.32,1.32]]){
   d(l,.28,b-.045,r,.83,b+.045,31);
   d(l,.83,b-.045,r,.88,b+.045,41);
   d(l,.88,b-.05,r,1,b+.05,33);
   d(l,2.34,b-.05,r,2.48,b+.05,31);
  }
  for(let i=-1;i<=1;i++){
   if(open&&!i)continue;
   const u=.88*i;
   d(u-.386,1,b-.02,u+.386,2.1,b+.02,10);
   d(u-.386,2.1,b-.02,u+.386,2.34,b+.02,47);
   for(const side of [-1,1])d(u+.413*side-.027,1,b-.05,u+.413*side+.027,2.34,b+.05,56);
  }
  // Satin trim, waist stripe and inset running lights on each end.
  const end=k*1.49;
  d(end-.02,.31,-.92,end+.02,.39,.92,33);
  d(end-.02,2.32,-.92,end+.02,2.38,.92,56);
  for(const v of [-.69,.69]){
   d(end-.02,.59,v-.105,end+.02,.72,v+.105,29);
   d(k*1.53-.02,.61,v-.077,k*1.53+.02,.70,v+.077,k>0?18:32);
  }
  const edge=k*1.10;
  for(const side of [-1,1]){
   const u=.88*side;
   d(u-.44,.31,edge-.025,u+.44,.39,edge+.025,33);
   d(u-.44,2.32,edge-.025,u+.44,2.38,edge+.025,56);
  }
  if(!docked||k<0){
   d(-.44,.31,edge-.025,.44,.39,edge+.025,33);
   d(-.44,2.32,edge-.025,.44,2.38,edge+.025,56);
   d(-.021,.39,edge-.025,.021,2.32,edge+.025,29);
   d(-.133,.82,edge-.058,-.078,1.18,edge+.058,54);
  }
  d(a*.74,.28,-.87,a*.74+.09,.65,.87,11);
  d(a*.74-.21,.65,-.87,a*.74+.21,.76,.87,33);
 }
 letters(d,'0'+id,-.89,.48,1.075,.044,29,1,.025);
 d(-.85,2.73,-.32,.85,2.83,.32,11);
 d(-.09,2.83,-.085,.09,4.12,.085,11);
 d(-.22,2.83,-.16,.22,3.02,.16,36);
 d(-.18,3.93,-.15,.18,4.11,.15,29);
 for(const u of [-.44,.44]){
  // Align the two grip jaws with the local slope of the haul rope.
  const grip=4.2+elevation(z-u)-elevation(z);
  d(Math.min(0,u)-.08,Math.min(grip-.15,4),-.12,Math.max(0,u)+.08,Math.max(grip-.05,4.10),.12,29);
  d(u-.11,grip-.05,-.13,u+.11,grip+.13,.13,11);
  for(const k of [-1,1])d(u-.069,grip-.025,k*.15-.02,u+.069,grip+.097,k*.15+.02,54);
 }
 d(-.64,2.43,-.12,.64,2.48,.12,18);
 piece(s,d,'Heights gondola '+id,true);
}
// Low, glazed machine house under a floating limestone cornice.
// The outer troughs spill flowering vines down the two end elevations.
function crown(d,roof){
 const y=roof+.32;
 d(-3.33,y,-2.59,3.33,y+.19,2.59,28);
 // A hollow lantern lets the mountains show through the clerestory.
 for(const k of [-1,1]){
  d(-3.19,y+.19,k*2.39-.03,3.19,y+1.55,k*2.39+.03,47);
  d(k*3.16-.03,y+.19,-2.36,k*3.16+.03,y+1.55,2.36,10);
 }
 d(-3.33,y+1.55,-2.57,3.33,y+1.67,2.57,8);
 d(-3.52,y+1.67,-2.73,3.52,y+1.77,2.73,55);
 d(-3.6,y+1.77,-2.81,3.6,y+1.95,2.81,41);
 for(const k of [-1,1]){
  for(let i=-4;i<=4;i++)d(i*.79-.04,y+.19,k*2.46-.04,i*.79+.04,y+1.55,k*2.46+.04,8);
  for(let i=-3;i<=3;i++)d(k*3.23-.04,y+.19,i*.77-.04,k*3.23+.04,y+1.55,i*.77+.04,8);
  d(-4.8,y,k*4.36-.07,4.8,y+.16,k*4.36+.07,28);
  d(k*4.43-.39,y,-4.27,k*4.43+.39,y+.32,4.27,28);
  for(let i=0;i<14;i++){
   const v=-3.89+i*.595,u=k*4.47,drop=(i*7+3)%9*.115;
   d(u-.41,y+.32,v-.293,u+.41,y+.57+drop*.34,v+.293,i%3?14:58);
   if(i%3===0)continue;
   d(k*4.94-.065,y+.19-drop,v-.18,k*4.94+.065,y+.49,v+.18,42);
   d(k*5.05-.05,y+.31-drop,v-.113,k*5.05+.05,y+.48-drop,v+.1,i%4===1?39:38);
  }
 }
}
function terminal(s,z,h,label){
 const roof=h+1.86,y=h-4.2,d=pen(-27,0,z,1);
 for(const u of [-4.25,4.25])for(const a of [-3.61,3.61]){
  d(u-.23,.15,a-.23,u+.23,roof,a+.23,28);
  d(u-.37,.15,a-.37,u+.37,.68,a+.37,20);
  d(u-.32,y+.12,a-.32,u+.32,y+.28,a+.32,55);
 }
 d(-4.67,y-.32,-4.17,4.67,y,4.17,6);
 d(-4.83,roof,-4.43,4.83,roof+.23,4.43,28);
 d(-4.83,roof+.23,-4.43,4.83,roof+.32,4.43,43);
 for(const k of [-1,1]){
  d(-4.39,y-.065,k*3.17-.064,4.39,y+.0125,k*3.17+.064,23);
  d(-4.37,roof-.28,k*1.8-.16,4.37,roof,k*1.8+.16,11);
  for(const u of [-.4,.4])d(u-.09,h+.12,k*1.8-.21,u+.09,roof-.28,k*1.8+.21,11);
  for(let i=-3;i<=3;i++)d(i-.35,roof-.12,k*3.4-.06,i+.35,roof,k*3.4+.06,18);
 }
 d(-4.53,roof-1.23,4.13,4.53,roof,4.33,33);
 d(-4.6,roof-1.28,4.11,4.6,roof-1.23,4.39,31);
 letters(d,label,0,roof-.98,4.33,.088,41,1,.05);
 for(let i=-8;i<=8;i++){
  const u=.49*i;
  d(u-.026,y,-4.11,u+.026,y+.98,-4.05,11);
  if(Math.abs(i)>3)d(u-.026,y,4.61,u+.026,y+.98,4.68,11);
 }
 d(-4.33,y+.98,-4.12,4.33,y+1.04,-4.04,55);
 for(const k of [-1,1]){
  const u=2.92*k;
  d(u-1.24,y+.98,4.59,u+1.24,y+1.04,4.69,55);
 }
 // Glass windbreak and amber cornice on the closed end, visible from the bay.
 const end=z>0?-4.6:4.6;
 d(end-.058,y,-3.73,end+.058,y+.21,3.73,33);
 d(end-.045,y+.21,-3.73,end+.045,y+1.14,3.73,10);
 d(end-.068,y+1.14,-3.73,end+.068,y+1.21,3.73,55);
 d(end-.12,roof-.43,-4.34,end+.12,roof,4.34,33);
 d(end-.13,roof-.54,-4.34,end+.13,roof-.43,4.34,31);
 for(let i=-3;i<=3;i++)d(end-.07,y+.21,i*1.2-.036,end+.07,y+1.14,i*1.2+.036,55);
 // Bronze fins tie the edge of the canopy back to the glazed room above.
 for(const side of [-1,1]){
  for(let j=0;j<6;j++){
   const v=side*(2.98+j*.22);
   d(end-.104,roof-1.23,v-.038,end+.104,roof-.54,v+.038,55);
  }
 }
 crown(d,roof);
 piece(s,d,'Heights station');
 // Stairs run along the waterside, then turn onto the platform.
 const stairs=pen(-27,0,z,1),side=z<0?-1:1;
 const n=Math.ceil((y-.15)/.18);
 for(let i=0;i<n;i++){
  const a=side*(4.815+.29*i),top=y-(y-.15)*i/n;
  stairs(a-.145,Math.max(.15,top-.32),3.02,a+.145,top,4.72,21);
  stairs(a-.145,top,4.63,a+.145,top+.037,4.71,23);
  stairs(a-.145,top+.88,4.63,a+.145,top+.95,4.71,55);
  stairs(a-.034,top,4.64,a+.034,top+.91,4.7,11);
  if(i%7===4)stairs(a-.12,.15,3.1,a+.12,top-.32,4.58,6);
 }
 stairs(-4.67,y-.24,4.17,4.67,y,4.72,21);
 piece(s,stairs,'Station approach');
 const p=pen(-27,.15,z,1);
 // Roadside garden with stone coping and tapered Italian cypress.
 // Leave the open boarding face and quay-side stair clear.
 for(const k of [-1,1]){
  const u=k*3.54;
  p(u-.66,0,-4.87,u+.66,.46,-3.89,51);
  p(u-.69,.46,-4.89,u+.69,.55,-3.87,28);
  p(u-.58,.55,-4.8,u+.58,.59,-3.98,2);
  p(u-.09,.59,-4.61,u+.09,1.23,-4.43,15);
  for(let i=0;i<10;i++){
   const w=.39+Math.min(i,2)*.055-Math.max(i-3,0)*.067;
   const c=u+.055*Math.sin(i*2.4);
   const depth=Math.min(w,.325);
   p(c-w,1.19+i*.48,-4.52-depth,c+w,1.67+i*.48,-4.52+depth,i%3?42:14);
   if(i>1&&i<8){
    const side=i%2?1:-1;
    p(c+side*w-.078,1.29+i*.48,-4.69,c+side*w+.078,1.57+i*.48,-4.42,14);
   }
  }
  for(let i=0;i<5;i++){
   const a=u-.47+i*.23;
   p(a-.11,.59,-4.37,a+.11,.83,-4.15,i%2?58:14);
   p(a-.075,.83,-4.33,a+.075,.94,-4.2,i%3?38:39);
  }
 }
 piece(s,p,'Station cypresses');
 bench(p,-2.24,0,-2.1,2.48);
 piece(s,p,'Platform bench');
 if(z>0)return;
 // Glass ticket office with a brass pass-through and a lit fascia.
 p(.17,0,-3.16,3.35,.88,-.66,33);
 p(.09,.88,-3.24,3.43,.98,-.56,55);
 for(const a of [.24,3.28])for(const b of [-3.08,-.74])
  p(a-.08,.98,b-.08,a+.08,2.04,b+.08,35);
 p(.32,.98,-3.08,3.2,2.04,-3.03,47);
 for(const a of [.24,3.28])p(a-.026,.98,-3,a+.026,2.04,-.82,10);
 for(const a of [.32,2.21])p(a,.98,-.76,a+.99,2.04,-.71,10);
 p(1.31,1.36,-.76,2.21,2.04,-.71,10);
 p(.1,2.04,-3.21,3.42,2.44,-.52,33);
 p(.03,2.44,-3.28,3.49,2.52,-.38,28);
 letters(p,'TICKETS',1.76,2.1,-.52,.038,18,1,.025);
 piece(s,p,'Ticket counter');
 if(z<0){
  for(const a of [-2.83,-1.44,0,1.44,2.83]){
   p(a-.15,y-1.13,2.4,a+.15,y-.47,2.68,8);
   p(a-.085,y-1.38,2.45,a+.085,y-1.13,2.62,18);
  }
  piece(s,p,'Pendant lamps');
 }
}
function pylon(s,z,h){
 const d=pen(-27,0,z);
 d(-.91,.15,-1,.91,.58,1,6);
 d(-.55,.58,-.64,.55,1.1,.64,20);
 d(-.33,1.1,-.35,.33,h-.47,.35,11);
 for(let i=0;i<6;i++)d(-.33-i*.145,h-1.37+i*.15,-.24,.33+i*.145,h-1.22+i*.15,.24,36);
 d(-2.55,h-.47,-.33,2.55,h-.17,.33,11);
 for(const side of [-1,1]){
  const a=side*1.8;
  d(a-.16,h-.17,-.77,a+.16,h-.095,.77,54);
  for(let k=-2;k<3;k++)d(a-.1,h-.095,k*.29-.115,a+.1,h,k*.29+.115,29);
  for(let i=-2;i<=2;i++){
   const rim=a+side*.132;
   d(rim-.032,h-.134,i*.29-.1,rim+.032,h+.034,i*.29+.1,36);
   d(a+side*.18-.016,h-.103,i*.29-.048,a+side*.18+.016,h-.017,i*.29+.048,31);
  }
  d(side*2.4-.069,h-.17,-.069,side*2.4+.069,h+.08,.069,52);
 }
 for(const u of [-.23,.23])d(u-.032,.74,.39,u+.032,h-.22,.456,54);
 for(let y=1;y<h-.32;y+=.32)d(-.26,y,.35,.26,y+.044,.44,54);
 piece(s,d,'Gondola mast');
}
export function gondola(s){
 terminal(s,-74,10.5,'THE HEIGHTS');terminal(s,17,6.5,'BAY LINE');
 pylon(s,-50,20);pylon(s,-9,16);
 let id=0;
 for(const x of [-28.8,-25.2]){
  for(let z=-74;z<17;z+=7){
   const d=pen(x,0,z);
   // The nearly level centre span needs fewer steps for the same vertical tolerance.
   const grade=Math.max(Math.abs(elevation(z+3.5)-elevation(z)),Math.abs(elevation(z+7)-elevation(z+3.5)));
   const steps=Math.max(15,Math.ceil(grade*19));
   for(let i=0;i<steps;i++){
    const a=i*7/steps,b=(i+1)*7/steps,l=elevation(z+a),r=elevation(z+b);
    d(-.041,Math.min(l,r)-.042,a,.041,Math.max(l,r)+.042,b,29);
   }
   piece(s,d,'Track rope',true);
  }
  for(const z of x< -27?[-63,-38,-15,6]:[-74,-53,-26,1,17])capsule(s,x,z,++id,z===-74||z===17);
 }
}
