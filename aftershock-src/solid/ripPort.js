// The old quay. Local +z faces the water, local +x runs south.
// Ground floor passages connect the promenade to the inland road.
import {pen,letters,gauges,stock} from './kit.js';
const H=3.35,cap=3.15;
function add(s,d,f,kind,l,bay=0,tag=''){
 return s.add(kind,stock(gauges(d.take(),kind)),f,l,{bay,tag});
}
// The lower return of each shutter catches the weather. Expose a few
// timber edges between the painted louvres, with wear changing per bay.
function louvre(shade,course){
 if(course%13===0)return shade===40?8:43;
 if(course%7===0)return shade===35?33:shade===33?35:40;
 return shade;
}
function opening(s,f,d,u,l,front,wall,shade,balcony){
 const v=front?0:-6.55;
 const face=(a,b,c,A,B,C,m)=>d(u+a,b,v+(front?c:-C),u+A,B,v+(front?C:-c),m);
 const wide=!l&&front,pass=!l&&u<0||balcony;
 const w=wide?1.18:.74,h=pass?0:wide?.5:.74;
 for(const e of [-1,1]){
  const a=e<0?-1.63:w+.05,b=e<0?-w-.05:1.63;
  face(a,0,-.135,b,cap,.135,wall);
  face(e*w-.05,h,-.135,e*w+.05,2.49,.18,28);
 }
 face(-w-.05,2.49,-.135,w+.05,cap,.135,wall);
 face(-w-.05,0,-.135,w+.05,h,.135,wall);
 face(-w-.16,2.49,.135,w+.16,2.64,.235,28);
 if(h)face(-w-.13,h-.1,.135,w+.13,h,.27,28);
 add(s,d,f,'wall',l,u<0?0:1);
 if(!pass){
  face(-.032,h,-.03,.032,2.49,.07,41);
  face(-w+.05,1.93,-.03,w-.05,2,.07,41);
  face(-w+.05,h,-.025,w-.05,2.49,.0125,front?10:47);
  add(s,d,f,'sash',l,u<0?0:1);
 }
 if(l){
  for(const e of [-1,1]){
   const a=e*1.102;
   face(a-.29,h+.08,.135,a+.29,2.45,.209,shade);
   if(front)for(const y of [h+.19,2.30])face(a-.24,y,.209,a+.24,y+.05,.286,29);
   const blades=h?5:7;
   if(front)for(let i=0;i<blades;i++){
    const y=h+.285+(1.91-h)*i/(blades-1);
    const wear=i+7*l+(u<0?3:0)+(e<0?4:0);
    face(a-.25,y,.209,a+.25,y+.09,.258,louvre(shade,wear));
   }
  }
  add(s,d,f,'trim',l,u<0?0:1);
 }
 if(!balcony)return;
 face(-1.5,-.17,.32,1.5,0,1.21,28);
 for(const a of [-1.29,1.29]){
  face(a-.09,-.43,.135,a+.09,-.17,.94,51);
  face(a-.03,.94,.22,a+.03,1.01,1.17,29);
 }
 const count=shade===33?12:10;
 for(let j=0;j<=count;j++){
  const a=2.73*(j/count-.5);
  face(a-.022,0,1.105,a+.022,.93,1.145,29);
 }
 for(const y of [.12,.93])face(-1.4,y,1.145,1.4,y+.075,1.18,29);
 // The planter is offset toward the pier and planted in unequal clusters.
 const seed=shade+3*l+(u>0?1:0),left=seed%2?-1.22:-.13;
 const span=seed%3?1.35:1.05;
 face(left,.68,1.18,left+span,.925,1.415,seed%3?13:7);
 for(let j=0;j<7;j++){
  const a=left+j*span/7,b=1.025+((seed+j*5)%7)*.035;
  face(a,.925,1.18,a+span/7,b,1.45+.045*(j%3),j%3?58:42);
  if((j+seed)%4)face(a+.018,b,1.23,a+span/7-.01,b+.09,1.43,seed%5?38:39);
  else face(a,.74+(j%3)*.057,1.45+.045*(j%3),a+.095,b,1.62,42);
 }
 add(s,d,f,'trim',l,u<0?0:1);
}
function shop(s,f,d,sign,color){
 const board=sign==='VINO'?40:sign==='BELLA'?33:35;
 d(-3.29,2.67,.135,3.29,3.13,.24,board);
 letters(d,sign,0,2.734,.24,.045,41,2,.025);
 // Tailored canvas spans. Some shops have a pair of solid blinds
 // while the wider striped canopies carry a scalloped linen valance.
 const paired=sign==='POSTA'||sign==='VINO';
 const stripes=paired?2:sign==='RIVA'?17:sign==='PANE'?11:13;
 const reach=paired?1.28:sign==='BELLA'?1.47:1.65;
 for(let i=0;i<stripes;i++){
  const a=-3.3+i*6.6/stripes+(paired?.12:0);
  const b=-3.3+(i+1)*6.6/stripes-(paired?.12:0);
  const m=paired||!(i%2)?color:39;
  for(let j=0;j<5;j++){
   const z=.18+j*reach/5,y=2.59-.081*j;
   d(a,y,z,b,y+.092,z+reach/5,m);
  }
  const edge=.18+reach,hem=paired?2.15:i%2?2.1125:2.075;
  d(a,hem,edge,b,2.31,edge+.05,m);
  if(paired)d(a,hem-.045,edge,b,hem,edge+.05,39);
 }
 add(s,d,f,'awning',0,0,'quay canopy');
 // A bar with brass foot rail, stocked wall shelves and hanging lamps.
 d(-.77,0,-4.83,1.45,1,-4.26,40);
 d(-.88,1,-4.94,1.56,1.09,-4.15,28);
 d(-.81,.16,-4.13,1.46,.21,-4.07,55);
 for(let j=0;j<3;j++){
  const y=1.1+j*.48;
  d(-.83,y,-6.41,1.86,y+.06,-6.13,8);
  for(let i=0;i<9;i++){
   if((i+j+sign.length)%5===0)continue;
   const a=-.76+i*.29;
   d(a,y+.06,-6.34,a+.11,y+.26,-6.22,[35,24,34][(i+j)%3]);
   d(a+.028,y+.26,-6.315,a+.081,y+.36,-6.245,35);
  }
 }
 for(const u of [-.48,.98]){
  d(u-.025,2.38,-4.45,u+.025,cap,-4.4,29);
  d(u-.15,2.29,-4.56,u+.15,2.41,-4.29,55);
  d(u-.07,2.2,-4.49,u+.07,2.29,-4.36,18);
 }
 add(s,d,f,'furniture',0);
}
function upstairs(s,f,d,l,color){
 d(-3.39,0,-4.89,-1.62,.31,-2.74,8);
 d(-3.4,.31,-4.89,-1.61,.57,-2.74,39);
 d(-3.4,.57,-4.3,-1.61,.64,-2.74,color);
 for(const a of [-3.32,-2.49])d(a,.57,-4.79,a+.73,.69,-4.42,41);
 d(-3.44,0,-4.98,-1.58,1.01,-4.89,40);
 d(-.87,0,-6.4,.78,2.25,-5.87,8);
 for(const u of [-.15,.06])d(u,1.12,-5.87,u+.05,1.34,-5.8,55);
 d(-.58,2.97,-2.16,.18,cap,-1.77,18);
 add(s,d,f,'furniture',l);
}
function house(s,z,floors,sign,render,shade,color,x){
 const f=s.frame('Porto '+sign);f.fitted=true;f.x=x+3.275;f.z=z;
 for(let l=0;l<floors;l++){
  const d=pen(x,.15+H*l,z,3),top=l===floors-1&&sign!=='CAFFE';
  // A limestone plinth, lime-washed upper storeys and a painted frieze.
  // Keep the bands continuous from the quay around the visible end.
  const wall=l?render:sign==='VINO'?25:28;
  const frieze=render===63?12:render===27?51:sign==='RIVA'?63:27;
  for(const u of [-3.66,0,3.66])for(const v of [0,-6.55]){
   d(u-.2,0,v-.2,u+.2,cap,v+.2,wall);
   d.send(s,'post',f,l,u>0?1:0,{strength:8.8e6});
  }
  for(const u of [-1.83,1.83]){
   const leftBalcony=sign==='RIVA'||sign==='LIMONE'||(sign!=='POSTA'&&l%2===0);
   opening(s,f,d,u,l,true,wall,shade,l>0&&(l===1||(u<0)===leftBalcony));
   opening(s,f,d,u,l,false,wall,shade,false);
  }
  // Cut full-depth reveals into the end walls. Both sides are visible
  // across the alleys, with dressed limestone facing the bay approach.
  for(const e of [-1,1]){
   const side=(a,y,v,b,t,w,m)=>d(e>0?a:-b,y,v,e>0?b:-a,t,w,m);
   if(!l)side(3.51,0,-6.35,3.805,.29,-.2,20);
   side(3.51,l?0:.29,-6.35,3.78,.74,-.2,wall);
   side(3.51,2.42,-6.35,3.78,2.85,-.2,wall);
   side(3.51,2.85,-6.35,3.78,cap,-.2,frieze);
   let start=-6.35;
   for(const v of [-5.46,-3.27,-1.15]){
    side(3.51,.74,start,3.78,2.42,v-.53,wall);
    start=v+.53;
    side(3.68,.74,v-.53,3.721,2.42,v+.53,47);
    side(3.78,.635,v-.64,3.93,.74,v+.64,28);
    side(3.721,.74,v-.04,3.78,2.42,v+.04,41);
    side(3.78,2.42,v-.64,3.865,2.56,v+.64,28);
    for(const q of [-.94,.54]){
     side(3.78,.76,v+q,3.844,2.405,v+q+.4,shade);
     if(e>0){
      const wear=Math.round(10*(v+q))+5*l;
      side(3.844,.79,v+q,3.866,.886,v+q+.4,louvre(shade,wear));
      side(3.844,2.255,v+q,3.866,2.346,v+q+.4,43);
     }
    }
    if(e>0&&l)side(3.78,2.56,v-.112,3.89,2.825,v+.112,41);
   }
   side(3.51,.74,start,3.78,2.42,-.2,wall);
   side(3.87,cap,-6.76,3.95,H,.21,41);
   side(3.78,2.804,-6.35,3.844,2.85,-.2,41);
   add(s,d,f,'wall',l,e<0?0:1);
  }
  if(l){
   for(const a of [-3.46,.2]){
    d(a,2.85,.135,a+3.26,cap,.184,frieze);
    d(a,2.804,.135,a+3.26,2.85,.214,41);
   }
  }
  // Alternating long and short stone quoins, and bougainvillea
  // trained up a different pier on alternate houses.
  for(const e of [-1,1]){
   for(let j=0;j<7;j++){
    const a=j%2?3.445:3.26;
    const stone=!l&&j===0?20:!l&&j===1?51:(j+e+l+shade)%7===0?27:28;
    d(e>0?a:-3.87,.45*j,.2,e>0?3.87:-a,.45*j+.425,.275,stone);
   }
  }
  if(sign!=='POSTA'&&sign!=='PANE'){
   const dir=shade===35?1:-1;
   const salt=sign.charCodeAt(0)+l*11;
   // Vines track the stone pier, widening into sprays near the light.
   // A few exposed stretches of woody stem break up the foliage.
   for(let j=0;j<10;j++){
    const y=j*.335,k=(salt+j*7)%17;
    const a=dir*(3.54+(k%5-2)*.055),r=.095+((k*3)%7)*.046;
    const depth=.375+r*.48;
    d(a-r,y,.275,a+r,y+.335,depth,k===2?15:k%3?42:14);
    if(k===2||k===8)continue;
    const reach=Math.min(r*1.38,.11+(k%4)*.133);
    const inner=a-dir*reach;
    d(inner-r*.64,y+.045,depth,inner+r*.64,y+.292,depth+.16,k%4?58:14);
    if(k%3!==1)d(inner-.083,y+.152,depth+.16,inner+.084,y+.287,depth+.246,k%5?38:39);
   }
  }
  add(s,d,f,'trim',l);
  d(-3.87,cap,-6.76,0,H,.21,8);d.send(s,'slab',f,l+1,0);
  if(top)d(0,cap,-6.76,3.87,H,.21,8);
  else{
   d(0,cap,-6.76,2.02,H,.21,8);
   d(2.02,cap,-6.76,3.87,H,-5.45,8);
   d(2.02,cap,-1.31,3.87,H,.21,8);
   d(3.35,cap,-5.45,3.87,H,-1.31,8);
  }
  d.send(s,'slab',f,l+1,1);
  d(-3.88,cap,.21,3.88,H,.32,41);
  d(-3.88,cap,-6.88,3.88,H,-6.76,28);
  d.send(s,'trim',f,l+1,0);
  if(!top){
   for(let j=0;j<18;j++){
    const y=H*(j+1)/18,v=-1.31-.23*j;
    d(2.02,H*j/18,v-.23,3.35,y,v,8);

   }
   add(s,d,f,'stair',l,1);
  }
  if(l)upstairs(s,f,d,l,color);else shop(s,f,d,sign,color);
 }
 const p=pen(x,.15+H*floors,z,3);
 // The cafe has a roof garden. The other roofs vary their pitch,
 // ridge length, and courses of fired clay along the waterfront.
 if(sign==='CAFFE'){
  // The existing stair continues onto the terrace through this opening.
  p(-3.95,0,-6.88,2.02,.12,.33,45);
  p(2.02,0,-6.88,3.95,.12,-5.45,45);
  p(2.02,0,-1.31,3.95,.12,.33,45);
  p(3.35,0,-5.45,3.95,.12,-1.31,45);
  p(1.93,1.05,-5.45,2.01,1.12,-1.31,29);
  for(let i=0;i<20;i++)p(1.94,.12,-5.45+i*.21,2,1.05,-5.4+i*.21,29);
  for(const v of [-5.03,-1.36]){
   p(-2.96,.12,v-.32,-2.32,.68,v+.32,13);
   p(-3.03,.68,v-.39,-2.25,.8,v+.39,7);
   p(-2.7,.8,v-.06,-2.57,1.48,v+.06,15);
   for(let j=0;j<9;j++){
    const r=.57-.025*(j-4)**2;
    p(-2.64-r,1.25+j*.136,v-r,-2.64+r,1.386+j*.136,v+r,j%3?14:58);
   }
  }
  for(const e of [-1,1]){
   const a=e*3.79;
   p(a-.09,.12,-6.78,a+.09,.82,.23,12);
   for(const v of [-6.06,-.66]){
    p(a*.77-.085,.61,v-.085,a*.77+.085,2.91,v+.085,40);
    p(a*.77-.32,.12,v-.32,a*.77+.32,.61,v+.32,13);
   }
  }
  for(const v of [-6.6,.05]){
   p(-3.7,.12,v-.11,3.7,.83,v+.11,12);
   p(-3.89,.83,v-.155,3.89,.915,v+.155,28);
   const beam=v<0?-6.06:-.66;
   p(-3.32,2.91,beam-.1,3.32,3.07,beam+.1,8);
  }
  for(let j=0;j<18;j++){
   const a=-3.12+j*.36;
   p(a,3.07,-6.84,a+.12,3.22,.28,40);
   if(j%4!==2)p(a,3.22,-6.6,a+.36,3.29,-1.72,39);
   const y=.58-(j%4)*.14;
   p(a,y,.207,a+.35,1.06+(j%3)*.13,.59,j%3?42:58);
   p(a+.05,y+.06,.59,a+.25,y+.245,.68,j%2?38:39);
  }
 }else{
  const pitch=sign==='POSTA'?.089:sign==='PANE'?.048:.065;
  const hip=sign==='VINO'||sign==='POSTA'?.052:.144;
  for(let i=0;i<24;i++){
   const a=i*.144,y=i*pitch,w=4.05-i*hip;
   // No contrasting stripes across an entire pitch. The sun-bleached
   // caps just overlap each course at its two waterfront hips.
   p(-w,y,-6.91+a,w,y+pitch,.36-a,13);
   for(const e of [-1,1]){
    const u=e*(w-hip*.47);
    p(u-hip*.48,y+pitch,.232-a,u+hip*.48,y+pitch+.064,.36-a,i%6===2?13:7);
   }
  }
  const ridge=4.13-23*hip;
  p(-ridge,24*pitch,-3.56,ridge,24*pitch+.1,-3,7);
  const top=1.2+14*pitch;
  p(-2.75,.47,-4.59,-2.22,top,-4.01,render);
  p(-2.82,top,-4.65,-2.15,top+.14,-3.95,28);
  p(-2.62,top+.14,-4.5,-2.34,top+.5,-4.15,13);
 }
 // An open lookout crowns the southern corner, visible above the
 // striped awnings from passing boats. Bronze ribs cap its tiled spire.
 if(sign==='RIVA'){
  const cup=(a,b,c,A,B,C,m)=>p(a+1.13,b,c-3.3,A+1.13,B,C-3.3,m);
  cup(-1.47,.59,-1.47,1.47,2.04,1.47,27);
  cup(-1.65,2.04,-1.65,1.65,2.25,1.65,28);
  cup(-1.51,2.25,-1.51,1.51,2.57,1.51,12);
  for(const i of [-1,1])for(const j of [-1,1]){
   const a=1.25*i,b=1.25*j;
   cup(a-.28,2.57,b-.28,a+.28,2.75,b+.28,28);
   cup(a-.21,2.75,b-.21,a+.21,4.82,b+.21,12);
   cup(a-.285,4.82,b-.285,a+.285,5.03,b+.285,28);
  }
  for(const e of [-1,1]){
   const v=e*1.31;
   for(let j=-5;j<=5;j++){
    const w=j*.17;
    cup(w-.025,2.57,v-.032,w+.025,3.28,v+.032,29);
    cup(v-.032,2.57,w-.025,v+.032,3.28,w+.025,29);
   }
   cup(-1.04,3.28,v-.05,1.04,3.36,v+.05,55);
   cup(v-.05,3.28,-1.04,v+.05,3.36,1.04,55);
  }
  cup(-1.52,5.03,-1.52,1.52,5.25,1.52,12);
  cup(-1.67,5.25,-1.67,1.67,5.38,1.67,55);
  for(let i=0;i<22;i++){
   const r=1.72-.076*i,h=5.38+.109*i;
   cup(-r,h,-r,r,h+.109,r,13);
   for(const e of [-1,1])for(const q of [-1,1]){
    const u=e*(r+.047),v=q*(r-.047);
    cup(u-.047,h,v-.047,u+.047,h+.109,v+.047,55);
   }
  }
  cup(-.043,7.778,-.043,.043,8.86,.043,55);
  cup(-.13,8.04,-.13,.13,8.3,.13,55);
  cup(.043,8.46,-.034,.85,8.82,.034,38);
 }
 add(s,p,f,'trim',floors);
}
export function port(s){
 const row=[['LIMONE',3,12,35,38],['POSTA',4,63,33,60],['VINO',3,27,35,38],['BELLA',4,12,33,62],['CAFFE',2,27,35,38],['PANE',3,63,40,60],['RIVA',4,12,35,38]];
 for(let j=0;j<row.length;j++){
  const [name,n,wall,shutter,canvas]=row[j];
  house(s,-74.7+j*8.9,n,name,wall,shutter,canvas,24.1+(j%3)*.26);
 }
}
