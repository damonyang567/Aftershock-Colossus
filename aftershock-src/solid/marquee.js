import {gauges,pen,sash,stock} from './kit.js';
import {seams} from './seams.js';
import {U} from './runs.js';

// A folded sheet carries one gauge of metal across its projected area.
// Adjacent steps of a curved sheet have no web between them.
function sheet(a,axis,thickness){
 a[8]=Math.min(1,thickness*U/(a[axis+3]-a[axis]));
 return a;
}
function fit(d,kind){
 return seams(stock(gauges(d.take(),kind)));
}

// Small cast Roman capitals. Stroke widths and side bearings are in
// fortieths of the cap height. Coalesce consecutive equal cross sections
// so even the smooth portions of a bowl only cost one strip per step.
const widths={M:43,E:29,R:34,I:15,D:35,A:37,N:39,H:37,O:37,T:32,L:28};
function capital(d,c,x,y,z,h,m,step=1){
 const u=h/40,w=widths[c];
 const snap=v=>Math.round(v/step)*step;
 function cast(a,b,p,q){
  if(p<=a||q<=b)return;
  if(step===1){
   const r=d(x+u*(a-w*.5),y+b*u,z,x+u*(p-w*.5),y+q*u,z+.05,m);
   if(m===55)r[10]=5;
   return;
  }
  // The cast face is half a metre high. Its 40-unit design aligns
  // exactly to the lattice. Retain thinner serifs on the finer grid.
  const l=Math.floor(a),k=Math.floor(b),r=Math.ceil(p),t=Math.ceil(q);
  const strip=d(x+u*(l-w*.5),y+k*u,z,x+u*(r-w*.5),y+t*u,z+.05,m);
  strip[0]+=a-l;strip[1]+=b-k;strip[3]+=p-r;strip[4]+=q-t;strip[10]=5;
 }
 function stem(a,t=5,base=true,top=true){
  cast(a,base?2:0,a+t,top?38:40);
  if(base)cast(a-3,0,a+t+3,2);
  if(top)cast(a-3,38,a+t+3,40);
 }
 function slant(x0,y0,x1,y1,t){
  for(let j=y0;j<y1;){
   const a=snap(x0+(x1-x0)*(j+step*.5-y0)/(y1-y0));
   let q=j+step;
   while(q<y1&&snap(x0+(x1-x0)*(q+step*.5-y0)/(y1-y0))===a)q+=step;
   cast(a,j,a+t,q);j=q;
  }
 }
 function bowl(left,cy,rx,ry,side){
  let lo=-1,hi=-1,at=cy-ry;
  for(let j=at;j<=cy+ry;j+=step){
   const v=j+step*.5-cy;
   const a=snap(rx*Math.sqrt(Math.max(0,1-(v/ry)**2)));
   const b=snap((rx-5)*Math.sqrt(Math.max(0,1-(v/(ry-2))**2)));
   if(j===at||a!==hi||b!==lo){
    if(j>at)cast(left+side*(side<0?hi:lo),at,left+side*(side<0?lo:hi),j);
    at=j;lo=b;hi=a;
   }
  }
 }
 if(c==='H'||c==='M'||c==='N'){
  stem(3,c==='H'?5:3);stem(w-8,c==='N'?3:5);
  if(c==='H')cast(8,19,w-8,22);
  if(c==='N')slant(w-10,0,4,40,5);
  if(c==='M'){slant(20,0,4,40,5);slant(21,0,w-8,40,3);}
 }else if(c==='T'){
  stem(13,6,true,false);cast(0,37,w,40);
  cast(0,32,2,37);cast(w-2,32,w,37);
 }else if(c==='E'||c==='L'){
  stem(3);
  if(c==='E'){
   cast(8,37,27,40);cast(25,32,27,37);cast(8,19,21,22);cast(21,16,23,25);
  }
  cast(8,0,w,3);cast(w-3,3,w,9);
 }else if(c==='A'){
  slant(2,2,17,40,3);slant(30,2,16,40,5);
  cast(0,0,10,2);cast(25,0,37,2);cast(10,13,26,16);
 }else if(c==='I')stem(5);
 else if(c==='O'){bowl(18,20,18,20,-1);bowl(18,20,18,20,1);}
 else if(c==='D'||c==='R'){
  stem(3);
  const rad=c==='R'?11:20;
  cast(8,38,16,40);cast(8,40-rad*2,16,42-rad*2);
  bowl(16,40-rad,c==='R'?14:18,rad,1);
  if(c==='R'){slant(27,2,14,19,5);cast(27,0,34,2);}
 }
}
function nameplate(d,z){
 let at=-2.2;
 for(const c of 'MERIDIAN'){
  const w=widths[c]*.0125;
  capital(d,c,at+w*.5,3.125,z,.5,55,.25);
  at+=w+.1875;
 }
}
// The housing is hollow. Six through-bolts connect its steel spine to
// the corner pier. Both rails, the two returns and each raised letter
// leave with the panel if its last bracket pulls out.
export function sign(s,f,u,y,v,l,bay){
 const d=pen(u,y,v),points=[];
 for(const z of [-.25,.2125])d(-.65,.1,z,.65,6.4,z+.0375,29);
 for(const x of [-.65,.6125])d(x,.1,-.2125,x+.0375,6.4,.2125,30);
 d(-.6125,3.225,-.2125,.6125,3.275,.2125,29);
 d(-.625,.10,.25,.625,6.40,.3,32);
 for(const i of [-1,1]){
  const x=i*.6;
  d(x-.025,.1,.3,x+.025,6.4,.3375,55);
  d(x-.0125,.175,.3375,x+.0125,6.325,.35,24);
  for(let j=0;j<10;j++)d(x-.0125,.3+j*.65,.35,x+.0125,.3375+j*.65,.3625,55);
 }
 for(const j of [0,6.4]){
  d(-.675,j,-.2625,.675,j+.0375,.3375,55);
  d(-.675,j+.075,-.2625,.675,j+.1,.3375,55);
  d(-.725,j+.0375,-.30,.725,j+.075,.375,30);
 }
 for(let j=0;j<5;j++)capital(d,'HOTEL'[j],0,5.3-j*1.25,.3,.9,18);
 for(const h of [.55,3.25,5.95]){
  d(-.3375,h-.125,-.50,.3375,h+.125,-.4375,29);
  for(const i of [-1,1]){
   const a=i*.15;
   d(a-.05,h-.0625,-.95,a+.05,h+.0625,-.25,29);
   d(a-.075,h-.1,-.4375,a+.075,h+.1,-.3625,30);
   points.push({point:[u+a,y+h,v-.95],strength:14600});
  }
 }
 const panel=s.add('fixture',fit(d,'fixture'),f,l,{bay,tag:'illuminated sign'});
 panel.shoes=points;
}

// A recessed ceiling, an open jacket above it and folded returns keep the
// canopy light enough for a pair of brass standards and the wall ledger.
export function porteCochere(s,f,u,y,v,w,bay){
 const d=pen(u,y,v),a=4.05,z=2.275,back=.5375,edge=z-.05;
 // Fold the roofing, soffit, wall ledger and transverse webs separately.
 sheet(d(-4,2.8,back,4,2.8375,edge,29),1,.0018);
 sheet(d(-4,3.7375,back,4,3.775,edge,29),1,.0021);
 d(-4,3.0125,back,4,3.1125,back+.075,29);
 // A larger central downlight throws a pool of amber onto the threshold.
 d(-.275,2.6875,1.325,.275,2.75,1.775,55)[10]=6;
 d(-.225,2.6625,1.375,.225,2.6875,1.725,18)[10]=4;
 for(let j=-3;j<=3;j++){
  const x=j*1.275;
  sheet(d(x-.05,2.8375,back+.075,x+.05,3.7375,edge,29),0,.0045);
  d(x-.025,2.75,back,x+.025,2.8,edge,55);
 }
 for(let j=0;j<6;j++){
  const x=(j-2.5)*1.275;
  for(const k of [1.075,1.8125]){
   d(x-.1375,2.7625,k-.1375,x+.1375,2.8,k+.1375,55)[10]=6;
   d(x-.0875,2.7375,k-.0875,x+.0875,2.7625,k+.0875,18)[10]=4;
  }
 }
 // Front fascias and the two perpendicular returns carry the same
 // moulding, shadow reveal and bright drip lip around both corners.
 const fascia=(b,t,q,m)=>{
  const outer=a+q,at=z+q;
  const front=d(-outer,b,edge,outer,t,at,m);
  const sides=[d(-outer,b,back,-4,t,edge,m),d(4,b,back,outer,t,edge,m)];
  if(m===55){
   sheet(front,1,.004);
   for(const r of sides)sheet(r,1,.004);
  }
 };
 fascia(2.775,2.85,.0875,55);
 fascia(2.85,2.9375,.0125,29);
 fascia(2.9375,2.975,.05,55);
 fascia(2.975,3.7625,.025,35);
 fascia(3.7625,3.8,.075,55);
 fascia(3.80,3.8875,.125,29);
 fascia(3.8875,3.925,.1875,55);
 for(const h of [3.0375,3.6875])d(-4,h,z+.025,4,h+.0125,z+.05,55);
 for(let j=-15;j<=15;j++){
  const x=j*.25;
  d(x-.025,2.8625,z+.0125,x+.025,2.9125,z+.0375,j%2===0?18:55);
 }
 nameplate(d,z+.025);
 for(const i of [-1,1]){
  // A cast monogram picks up either approach along the side street.
  const atSide=(edge+back)*.5;
  const turn=(l,b,k,r,t,h,m)=>i<0
   ?d(-a-h,b,atSide+l,-a-k,t,atSide+r,m)
   :d(a+k,b,atSide-r,a+h,t,atSide-l,m);
  capital(turn,'M',0,3.125,.025,.5,55);
  for(const h of [3.0375,3.6875])turn(-.8,h,.025,.8,h+.0125,.05,55);
  for(const p of [-.55,.55])turn(p-.1375,3.3625,.025,p+.1375,3.3875,.0625,55);
  const x=i*3.225;
  d(x-.5125,3.3625,z+.025,x+.5125,3.3875,z+.0625,55);
  for(let j=-2;j<=2;j++){
   const span=(3-Math.abs(j))*.0375;
   d(x-span,3.35+.05*j,z+.0625,x+span,3.4+.05*j,z+.0875,55);
  }
  // Through-rods seat in the stone fascia, inward of the outer piers.
  const px=i*w*.5;
  d(px-.1375,2.8625,.4125,px+.1375,3.075,back,29);
  d(px-.1,2.775,back,px+.1,3.075,.8625,29);
  const p=i*3.75,at=1.6125;
  d(p-.05,.6,at-.05,p+.05,2.5,at+.05,55)[10]=6;
  d(p-.075,2.5,at-.075,p+.075,2.6,at+.075,55);
  d(p-.05,2.6,at-.05,p+.05,2.675,at+.05,55);
  d(p-.125,2.675,at-.125,p+.125,2.8,at+.125,55);
  planter(d,p,at);
 }
 s.add('awning',fit(d,'awning'),f,0,{bay,tag:'brass canopy'});
}
function planter(d,x,z){
 // The standard seats in a tapered steel planter below the topiary.
 for(let k=0;k<5;k++){
  const r=.225+.0125*k;
  d(x-r,k*.1,z-r,x+r,k*.1+.1,z+r,29)[8]=.034;
 }
 d(x-.3,.5,z-.3,x+.3,.55,z+.3,55);
 d(x-.275,.55,z-.275,x+.275,.6,z+.275,29);
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++){
  const k=i*i+j*j;if(k>5)continue;
  const a=x+.15*i,b=z+.15*j;
  d(a-.075,.6,b-.075,a+.075,1.125-k*.05,b+.075,58);
 }
}
function lantern(d,x){
 // The thin brass stays meet the glass at its edges. The two opal
 // lights share an open cage, cast hood and turned bottom finial.
 d(x-.075,1.325,.1375,x+.075,2.2,.2125,29);
 d(x-.05,1.7,.2125,x+.05,1.8375,.3125,55);
 for(const [b,t] of [[1.4875,1.9625],[2,2.05]]){
  const glass=d(x-.1125,b,.3125,x+.1125,t,.5375,18);
  glass[8]=.145;glass[10]=4;
  for(const dx of [-.125,.125])for(const z of [.3125,.5375]){
   d(x+dx-.0125,b,z-.0125,x+dx+.0125,t,z+.0125,29);
  }
 }
 for(const h of [1.45,1.9625,2.05]){
  const r=h>2?.1625:.1375;
  sheet(d(x-r,h,.425-r,x+r,h+.0375,.425+r,55),1,.0035);
 }
 for(let j=0;j<4;j++){
  const r=.175-j*.0375;
  sheet(d(x-r,2.0875+j*.0375,.425-r,x+r,2.125+j*.0375,.425+r,29),1,.0033);
  sheet(d(x-r,1.4125-j*.0375,.425-r,x+r,1.45-j*.0375,.425+r,29),1,.0033);
 }
 d(x-.025,1.25,.4,x+.025,1.3,.45,55);
 d(x-.025,2.2375,.4,x+.025,2.3375,.45,55);
}
function drum(draw,x){
 function d(l,b,k,r,t,f,m){
  const a=draw(l,b,k,r,t,f,m);
  if(m===55&&a)a[10]=6;
  return a;
 }
 // The front arc of the revolving door. Open lock-off wings leave a
 // full 1.275 m clear passage, from the pavement to the reception desk.
 const radius=1.125,edge=.8125;
 for(let j=0;j<36;j++){
  const a=(j-18)/16,b=a+.0625,k=(a+b)*.5;
  const z=.05+Math.sqrt(Math.max(0,radius*radius-k*k));
  const left=.05+Math.sqrt(Math.max(0,radius*radius-a*a));
  const right=.05+Math.sqrt(Math.max(0,radius*radius-b*b));
  const low=Math.max(.05,Math.min(left,right)-.0625);
  // Match all three courses to the same rolling radius. The two
  // projecting lips are separate stock so a cut can shear one away.
  sheet(d(x+a,2.2375,.05,x+b,2.2875,z+.025,55),1,.0025)[10]=7;
  sheet(d(x+a,2.2875,.05,x+b,2.575,z,55),2,.003)[10]=7;
  sheet(d(x+a,2.575,.05,x+b,2.625,z+.05,55),1,.002)[10]=7;
  if(Math.abs(k)<edge)continue;
  sheet(d(x+a,0,low,x+b,.2875,z,55),2,.003);
  d(x+a,.2875,low+.0125,x+b,2.175,z-.0125,10);
  sheet(d(x+a,2.175,low,x+b,2.2375,z,55),2,.003);
 }
 for(const i of [-1,1]){
  const p=x+i*.725;
  // A continuous outside stile closes the gap to the curved glazing.
  // Stop each flat pane at its own rebated edge, clear of the hinge.
  const outer=p+(i<0?-.0875:.05);
  d(outer,0,.675,outer+.0375,2.2375,.9125,55);
  d(p-.05,0,.0375,p+.05,.225,.9125,55);
  d(p-.05,2.125,.0375,p+.05,2.2375,.9125,55);
  d(p-.05,.225,.0375,p+.05,2.125,.1375,55);
  d(p-.0375,.9875,.1375,p+.0375,1.0625,.9125,55);
  d(p-.0125,.225,.1375,p+.0125,.9875,.9125,10);
  d(p-.0125,1.0625,.1375,p+.0125,2.125,.9125,10);
  d(p-.0875,0,.9125,p+.0875,2.2375,.975,55);
  d(p-.0875,.8125,.975,p+.0875,.8625,1.0375,55);
  d(p-.0875,1.2125,.975,p+.0875,1.2625,1.0375,55);
  d(p-.01875,.7625,1.0375,p+.01875,1.3125,1.075,55);
 }
 sheet(d(x-.6375,0,.2,x+.6375,.025,.975,55),1,.003);
 d(x-.6375,.025,.2625,x+.6375,.0375,.9125,20);
 // Brass-edged coir mat, flush with its narrow surround.
 d(x-.85,0,.975,x+.85,.0125,1,55);
 d(x-.85,0,2.05,x+.85,.0125,2.075,55);
 d(x-.85,0,1,x-.825,.0125,2.05,55);
 d(x+.825,0,1,x+.85,.0125,2.05,55);
 d(x-.825,0,1,x+.825,.0125,2.05,48);
 d(x-.825,2.625,.05,x+.825,2.7375,.25,29);
 d(x-.4375,2.2,.3125,x+.4375,2.2375,.75,29);
 d(x-.3875,2.175,.3625,x+.3875,2.2,.7,18)[10]=4;
}

// The lighted vestibule and the dark shop windows share the same
// stone jambs and the same cuttable sash interface as the floors above.
export function foyer(s,f,d,w,h,bay,entrance,side){
 if(entrance&&side===1&&s.eighthDoor)return s.eighthDoor(s,f,d,w,h,bay);
 const e=.2375,a=.45,b=w-a,mid=w*.5,door=entrance&&side===0;
 const top=h-.3875,head=h-.25;
 for(const i of [-1,1]){
  const x=i<0?e:b;
  d(x,0,-.18,x+a-e,head,.1375,28);
  d(x,0,.1375,x+a-e,.45,.25,20);
  d(x,.45,.1375,x+a-e,.5125,.2375,55);
 }
 d(a,top,-.18,b,head,.1375,28);
 if(!entrance)d(a,0,-.1375,b,.125,.1375,20);
 const reveal=d.send(s,'wall',f,0,bay);
 const low=entrance?0:.125,sill=entrance?.175:.5,transom=door?2.625:2.3625;
 const edges=door?[a,mid-1.125,mid+1.125,b]:entrance?[a,mid-.975,mid+.975,b]:[a,mid-.6875,mid+.6875,b];
 for(const t of edges){
  d(t-.05,low,-.075,t+.05,top,.05,entrance?55:29);
  d(t-.025,low,.05,t+.025,top,.0875,55);
 }
 for(let j=0;j<3;j++){
  const l=edges[j]+.05,r=edges[j+1]-.05;
  d(l,top-.075,-.075,r,top,.05,29);
  d(l,transom,-.075,r,transom+.0875,.075,entrance?55:29);
  d(l,transom+.0875,-.025,r,top-.075,0,10);
  if(entrance&&j===1){
   if(door){drum(d,mid);continue;}
   for(const i of [-1,1]){
    const x=mid+i*.8875;
    d(x-.0375,0,-.8125,x+.0375,.2,.05,55);
    d(x-.0375,transom-.1,-.8125,x+.0375,transom,.05,55);
    d(x-.0375,.2,-.8125,x+.0375,transom-.1,-.7125,55)[10]=6;
    d(x-.0375,.2,-.05,x+.0375,transom-.1,.05,55);
    d(x-.0125,.2,-.7125,x+.0125,transom-.1,-.05,10);
    d(x-.1,1.075,-.7875,x+.1,1.125,-.7375,55);
   }
   continue;
  }
  d(l,low,-.075,r,sill,.05,entrance?55:29);
  d(l,sill,-.025,r,transom,0,10);
  if(!entrance){
   d(l,.425,.05,r,.475,.0875,55);
   d(l+.05,.175,.05,r-.05,.375,.0625,56);
   d(l,transom-.025,0,r,transom,.0375,55);
  }
 }
 sash(s,d,f,0,bay,reveal);
 if(entrance){
  lantern(d,a-.025);lantern(d,b+.025);
 }else{
  for(const p of [a-.0875,b+.0875]){
   d(p-.0875,.5125,.1375,p+.0875,top,.2,29);
   d(p-.025,.6125,.2,p+.025,top-.125,.225,55);
  }
 }
 s.add('trim',fit(d,'trim'),f,0,{bay});
}
