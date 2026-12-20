// Far bank. The western gallery cantilevers out over a stone arcade.
// A low profile leaves the ridge and the twin towers clear from the bay.
const travertine=[.82,.71,.54],ivory=[.91,.86,.72],shade=[.24,.155,.093],
 terra=[.47,.116,.047],stone=[.37,.32,.256],oak=[.32,.143,.057],
 dark=[.031,.041,.045],bronze=[.39,.237,.093],glass=[.035,.146,.19,1],
 glow=[.94,.54,.19,2],pool=[.018,.58,.64,1],reef=[.011,.31,.395,1];
// The hotel is seen from the valley. Wall-mounted pieces need only the
// exposed surfaces. Full-depth returns at the ends retain their shadows.
function west(d,x,y,z,h,w,c){
 d.face([x,y,z-w*.5],[x,y,z+w*.5],[x,y+h,z+w*.5],[x,y+h,z-w*.5],c);
}
function endPanel(d,x,y,z,w,h,c){
 d.face([x,y,z],[x+w,y,z],[x+w,y+h,z],[x,y+h,z],c);
}
function trim(d,x,y,z,w,h,span,c){
 west(d,x,y,z,h,span,c);
 for(const sign of [-1,1])endPanel(d,x,y,z+sign*span*.5,w,h,c);
}
function wing(d,x,y,z,rooms,floors){
 const {box,face,rail}=d,span=rooms*4.2;
 for(let l=0;l<floors;l++){
  const a=x+l*1.33,b=y+l*3.65;
  trim(d,a,b,z,8.7,3.58,span,travertine);
  west(d,a+8.7,b,z,3.58,span,travertine);
  west(d,a-.11,b+.23,z,3.14,span-.27,dark);
  west(d,a-2.23,b+.27,z,.91,span,[.125,.259,.249,1]);
  box(a-.16,b+.07,z,4.4,.31,span+.92,ivory);
  west(d,a-2.37,b+.213,z,.16,span+.92,bronze);
  rail([a-2.24,b+1.25,z-span*.5],[a-2.24,b+1.25,z+span*.5],.098,bronze);
  for(let i=0;i<rooms;i++){
   const v=z-span/2+i*4.2+2.1;
   for(let j=-1;j<=1;j++){
    const w=v+j*1.26,m=(l*2+i+j+1)%7;
    face([a-.14,b+.21,w-.58],[a-.14,b+.21,w+.58],[a-.14,b+3.27,w+.58],[a-.14,b+3.27,w-.58],m===0?glow:m===1?shade:glass);
   }
   trim(d,a-.945,b+.18,v-2.01,.97,3.38,.215,ivory);
   west(d,a-2.265,b+.24,v-2,1.01,.075,dark);
   if((i+l)%3===1){
    trim(d,a-2.155,b+.27,v,.53,.52,2.86,terra);
    box(a-1.9,b+.96,v,.71,.4,2.94,[.098,.21,.037]);
   }
  }
  for(const side of [-1,1]){
   const v=z+side*(span/2+.062);
   endPanel(d,a+.64,b+.665,v+side*.085,5.94,2.31,glass);
   for(let k=0;k<5;k++){
    const u=a+.69+1.48*k;
    endPanel(d,u-.087,b+.62,v+side*.125,.175,2.4,bronze);
   }
   box(a+3.61,b+.54,v,6.49,.21,.61,ivory);
  }
  box(a+3.17,b+3.55,z,11.96,.29,span+1.29,ivory);
  west(d,a-2.67,b+3.27,z,.14,span+.87,oak);
 }
 const top=y+floors*3.65,r=x+(floors-1)*1.33+3.19;
 for(const sign of [-1,1]){
  const e=r+sign*5.84,l=z-span*.5-.52,h=z+span*.5+.52;
  face([e,top,l],[e,top,h],[r,top+1.57,h-2.33],[r,top+1.57,l+2.33],terra);
  face([r-5.84,top,sign<0?l:h],[r+5.84,top,sign<0?l:h],[r,top+1.57,sign<0?l+2.33:h-2.33],null,[.36,.076,.025]);
 }
 box(r,top+1.59,z,.29,.19,span-3.56,terra);
 for(const side of [-1,1]){
  const end=z+side*(span/2+.52);
  for(const dir of [-1,1])rail([r+dir*5.84,top+.04,end],[r,top+1.61,end-side*2.33],.18,[.62,.18,.072]);
 }
}
function parasol(d,x,y,z,j){
 const {face,rail}=d;
 rail([x,y,z],[x,y+2.88,z],.097,oak);
 const edge=i=>[x+1.72*Math.cos(i*.5235987756),y+2.39,z+1.72*Math.sin(i*.5235987756)];
 for(let i=0;i<12;i++){
  const a=edge(i),b=edge(i+1),c=i%2?ivory:j%2?terra:[.024,.28,.239];
  face(a,b,[x,y+2.95,z],null,c);
  face(a,b,[b[0],b[1]-.19,b[2]],[a[0],a[1]-.19,a[2]],c);
 }
 for(const v of [-.79,.79]){
  const seat=[x+.17,y+.33,z+v-.39],end=[x+.17,y+.33,z+v+.39];
  face(seat,end,[x-1.61,y+.33,z+v+.39],[x-1.61,y+.33,z+v-.39],ivory);
  face(seat,end,[x+.86,y+.82,z+v+.39],[x+.86,y+.82,z+v-.39],travertine);
  for(const a of [-1.36,-.06])west(d,x+a,y,z+v,.32,.155,bronze);
 }
}
// Flowering vines over the parapets. A folded fan casts its own shadow
// and the trailing clusters vary in length between adjacent piers.
function cascade(d,x,y,z,seed){
 west(d,x-.04,y-.235,z,.29,2.64,[.058,.14,.031,27]);
 for(let j=-3;j<=3;j++){
  const k=seed+j*2.27,a=z+j*.35,h=.61+.41*Math.cos(k)+.7*(1-Math.abs(j)/3);
  const apex=[x-.27,y+.31+.21*Math.sin(k),a];
  const left=[x,y-.21,a-.36],right=[x,y-.21,a+.36],tip=[x-.14,y-h,a+.19*Math.sin(k)];
  d.face(left,apex,right,tip,j%2?[.033,.137,.029]:[.103,.23,.034]);
  d.face([x-.33,y-.15,a-.24],[x-.35,y+.24*Math.sin(k),a+.03],[x-.32,y-.27,a+.25],[x-.24,y-h*.79,a-.14],j%2?[.66,.025,.155]:[.39,.009,.103]);
 }
}
function fanPalm(d,x,y,z,h){
 const o=[x-.74,y+h,z+.37];
 d.tube([x,y,z],o,.23,oak,6,.14,false,false);
 for(let j=0;j<13;j++){
  const a=j*2.4+z,c=Math.cos(a),s=Math.sin(a),r=j%3===0?1.68:2.52;
  const v=(l,w,b)=>[o[0]+l*c-w*s,o[1]+b,o[2]+l*s+w*c];
  const u=v(.57*r,.39,.84),t=v(.57*r,-.39,.84),p=v(r,0,j%3===0?1.15:-.62+.49*Math.sin(j));
  const mid=v(.57*r,0,1.13);
  for(const q of [u,t]){
   d.face(o,q,mid,null,[.101,.231,.042]);
   d.face(mid,q,p,null,j%2?[.036,.13,.032]:[.066,.19,.031]);
  }
 }
}
// Awnings shade the upper galleries. Each stripe folds over a scalloped
// hem, keeping the striped edge visible from far below the hotel.
function awning(d,x,y,z,i){
 for(let k=0;k<7;k++){
  const a=z-1.82+k*.52,c=k%2?ivory:i%3?[.034,.237,.206]:[.67,.106,.046];
  const p=[x-1.77,y-.58,a],q=[x-1.77,y-.58,a+.52];
  d.face([x+.39,y,a],[x+.39,y,a+.52],q,p,c);
  d.face(p,q,[x-1.78,y-.89,a+.26],null,c);
 }
}
// Drapes of ivy root at the lower balcony rails and spill over the
// masonry. Alternate growing tips and deep leaves break up the edges.
function ivy(d,x,y,z,seed){
 for(let k=0;k<9;k++){
  const a=z+(k-4)*.39,r=seed+2.27*k;
  const h=(1.7+1.24*Math.cos(r)+1.04*Math.sin(1.61*seed))*(1-.12*Math.abs(k-4))+.95;
  const u=x-.23-.19*Math.cos(k),v=a+.37*Math.sin(r);
  const top=[x+.42,y+.39+.36*Math.cos(r),a],l=[u,y-.23,a-.53],b=[u-.14,y-.41,a+.39];
  const tip=[u+.12,y-h,v];
  d.face(l,top,b,null,[.107,.21,.036,27]);
  d.face(l,b,tip,null,k%3?[.036,.109,.022,27]:[.071,.17,.029,27]);
  d.face([u-.07,y-.35,a-.28],[u-.23,y-.19,a+.24],[u-.21,y-h*.71,v+.17],null,k%4===0?[.56,.017,.121]:[.055,.163,.034,27]);
 }
}
function arcade(d,x,y,z,bays){
 const {box,face}=d;
 const w=4.38*bays;
 box(x+4.3,y-10.2,z,6.7,20,w,stone);
 for(let i=0;i<=bays;i++){
  const v=z-w/2+i*4.38;
  trim(d,x-.91,y-20.8,v,1.82,20.48,.69,travertine);
  trim(d,x-1,y-2.655,v,2,.31,1,ivory);
  if(i%2===0)cascade(d,x-1.47,y+.16,v,i+z);
  if(i===bays)continue;
  if((i+z)%3!==0)awning(d,x,y-2.72,v+2.19,i+Math.floor(i/3));
  ivy(d,x-1.12,y-13.75,v+1.28,i+z);
  if(i%3===1)ivy(d,x-1.12,y-9.62,v+.38,i*3);
  // Recessed gallery suites sit in the shadow of the stone arches.
  for(let floor=0;floor<3;floor++){
   const b=y-5.86-floor*4.04;
   const pane=(u,h,l,r,c)=>face([u,b,l],[u,b,r],[u,b+h,r],[u,b+h,l],c);
   for(let j=0;j<4;j++){
    const a=v+.45+.89*j,m=(i*3+floor*5+j)%11;
    pane(x+.84,3.39,a,a+.81,m===1?[.79,.398,.13,2]:m<4?[.089,.224,.231,1]:glass);
   }
  }
  for(let k=0;k<10;k++){
   const arc=j=>[x-.91,y-2.49+1.85*Math.sin(j*Math.PI/10),v+2.19-1.85*Math.cos(j*Math.PI/10)];
   const a=arc(k),b=arc(k+1);
   face(a,b,[b[0],y-.3,b[2]],[a[0],y-.3,a[2]],travertine);
   // The crown of the recess receives less reflected light than the jambs.
   const light=.68+.32*Math.abs(Math.cos((k+.5)*Math.PI/10));
   face(a,b,[x+.92,b[1],b[2]],[x+.92,a[1],a[2]],shade.map(v=>v*light));
  }
 }
 for(let floor=0;floor<3;floor++){
  const b=y-5.86-floor*4.04;
  west(d,x+.89,b,z,3.62,w,dark);
  west(d,x-.74,b,z,1.02,w,[.056,.135,.134,1]);
  west(d,x-.81,b+1.024,z,.092,w,bronze);
  box(x,b,z,2.22,.29,w+.83,ivory);
  west(d,x-1.065,b-.38,z,.24,w+.69,stone);
  if(floor===1)for(let j=1;j<bays;j+=3)cascade(d,x-1.24,b+.39,z-w/2+j*4.38,j);
 }
 for(const sign of [-1,1]){
  const edge=z+sign*(w*.5+.04);
  for(let j=0;j<3;j++){
   const b=y-5.86-j*4.04;
   endPanel(d,x+.845,b-.15,edge+sign*.075,6.91,.3,travertine);
   for(let k=0;k<3;k++){
    const u=x+1.31+2.06*k;
    face([u,b+.35,edge],[u+1.68,b+.35,edge],[u+1.68,b+3.32,edge],[u,b+3.32,edge],(j+k)%4===1?[.177,.105,.042]:glass);
    endPanel(d,u+.783,b+.27,edge+sign*.055,.114,3.09,bronze);
   }
  }
 }
 box(x+3.81,y-.18,z,10.34,.48,w+1.1,ivory);
}
// The lower garden has spreading olive crowns, with three uneven
// overlapping lobes per trunk. Keep all leaf surfaces on foliage shading.
function olive(d,x,y,z,h,seed){
 const fork=[x-.56,y+h*.53,z+.37];
 d.rail([x,y-.33,z],fork,.39,shade);
 for(let j=0;j<3;j++){
  const a=seed+2.39*j,s=h*(j===2?.091:.166);
  const u=x-.53+s*Math.cos(a),v=z+.39+s*Math.sin(a),b=y+h*(.61+.106*j);
  d.rail(fork,[u,b,v],.196,oak);
  const r=h*(.212+.037*Math.sin(a)),t=[u+.27,b+r*.75,v],base=[u,b-r*.69,v-.27];
  const p=(k,high)=>{
   const q=a+Math.PI*k/3+(high?.33:0),e=r*(1+.16*Math.sin(q*3+seed))*(high?.73:1);
   return [u+e*Math.cos(q),b+r*((high?.48:-.11)+.17*Math.cos(q*2)),v+e*Math.sin(q)];
  };
  for(let k=0;k<6;k++){
   const m=p(k,false),n=p(k+1,false),l=p(k,true),f=p(k+1,true);
   d.face(l,t,f,null,[.104+.022*j,.203+.045*Math.cos(seed+k),.032+.007*j,27]);
   d.face(m,l,f,n,[.061+.017*j,.137+.041*Math.sin(a+k),.027,27]);
   d.face(m,n,base,null,[.037,.088+.013*j,.023,27]);
  }
 }
}
function cypress(d,x,y,z,h){
 d.tube([x,y,z],[x,y+h*.4,z],.155,shade,5,.097,false,false);
 d.tube([x,y+h*.11,z],[x,y+h*.37,z],.34,[.02,.062,.027,27],7,.82,false,false);
 d.tube([x,y+h*.37,z],[x,y+h,z],.82,[.044,.114,.031,27],7,.035,false,false);
}
export function resort(d,height){
 const {box,face}=d;
 const y=34.5;
 // Terrace straddles the slope, above the flood line.
 arcade(d,91.6,y,-15,12);
 box(102.8,y-8.5,-15,12.8,16.98,53.45,stone);
 box(101.34,y-.21,-15,20.22,.43,53.78,travertine);
 wing(d,100.8,y,-15,11,3);
 for(const sign of [-1,1]){
  const z=-15+sign*34;
  arcade(d,98.1,35.55,z,3);
  box(108.41,28.36,z,8.66,14.32,13.96,stone);
  wing(d,103,35.55,z,3,2);
 }
 // The pool runs down the outside of the terrace. A curved lip sweeps
 // away from the arcade and stops flush against the two sun decks.
 const pt=(k,t)=>[90.55-1.04*Math.sin(k*Math.PI/20),y+t,-26+k*1.1];
 for(let k=0;k<20;k++){
  const a=pt(k,.46),b=pt(k+1,.46);
  face(a,b,[95.6,y+.46,b[2]],[95.6,y+.46,a[2]],pool);
  face(pt(k,-1.08),pt(k+1,-1.08),b,a,reef);
  d.rail(pt(k,-1.12),pt(k+1,-1.12),.14,ivory);
  d.rail(a,b,.075,[.35,.88,.9]);
 }
 for(const z of [-26,-4])box(93.06,y+.16,z,5.27,.62,.21,ivory);
 box(95.68,y+.15,-15,.23,.65,22.23,ivory);
 for(let i=0;i<6;i++)parasol(d,97.83,y+.05,-25.45+i*4.18,i);
 for(const sign of [-1,1]){
  const v=-15+sign*19;
  for(let i=0;i<3;i++)parasol(d,93.27,y+.05,v-4.02+i*4.02,i);
  for(let i=0;i<4;i++)cypress(d,97.42,y,v-5.4+i*3.6,5.26+.85*Math.cos(i*3));
 }
 for(const z of [-40,-30,0,10])fanPalm(d,91.28,y,z,4.73+.68*Math.sin(z));
 for(let i=0;i<9;i++){
  const z=-52+i*9.1,x=82.7+2.25*Math.cos(i*1.14);
  fanPalm(d,x,height(x,z)-.58,z,7.71+1.43*Math.cos(z));
 }
 for(let i=0;i<21;i++){
  const z=-57+i*4.09+.65*Math.cos(i),x=(i<4||i>16?92.5:87.6)+1.63*Math.sin(i*2.1);
  olive(d,x,height(x,z)-.42,z,8.96+2.17*Math.sin(i*2.14),i*1.71);
 }
}
