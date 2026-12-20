// Stock cut to a pair of double-hung openings. Positive Z points
// out of the bay. All profiles are on the same grid as the bricks.
import {gauges,sash,stock} from './kit.js';
import {windowBlinds} from './suites.js';

function cooler(s,f,d,l,bay,x,X,y,height){
 // The sheet-metal jacket, inset coil, louvres and supporting feet
 // form a single removable unit. Keep the compact units shallow.
 const compact=height<.35,depth=compact?.425:.55,top=y+height;
 const jacket=d(x,y,-.1125,X,top,depth,54);jacket[8]=.058;
 d(x+.025,y+.025,depth,X-.025,top-.025,depth+.0125,11);
 for(let h=y+.05;h<top-.0375;h+=.0375){
  d(x+.025,h,depth+.0125,X-.025,h+.0125,depth+.025,36)[8]=.19;
 }
 for(const u of [x+.0625,X-.1125])d(u,y-.075,.3625,u+.05,y,depth,11);
 if(!compact){
  for(const u of [x+.15,X-.1625])d(u,y+.025,depth+.025,u+.0125,top-.025,depth+.0375,54);
  for(const u of [x-.0125,X])for(let j=0;j<4;j++){
   const z=.275+j*.05;
   d(u,y+.075,z,u+.0125,top-.0625,z+.025,11)[8]=.1;
  }
 }
 d.send(s,'prop',f,l,bay);
}

// Fractions of the window covered by the shades on King Street.
// A zero is an open view, a negative number a pair of tied curtains.
const shades=[[.065,.89,.47,.18,.86,-1],[.12,-1,.56,.21,0,.46],[.67,.36,-1,.81,.18,-1]];
function dress(d,x,X,low,top,index,shade,drop,l,street){
 const n=street?shades[l-1][index]:shade>.53?.12+.65*drop:shade<.29?-1:0;
 if(n>0){
  const hem=top-(top-low)*n;
  const blind=d(x,hem,-.0625,X,top,-.0375,46);
  if(index===1||(index+l)%3!==2)blind[10]=6;
  blind[8]=.16;
  d(x,hem-.025,-.0625,X,hem,-.025,41);
 }else if(n<0){
  const bottom=low+.07;
  for(const side of [0,1]){
   const width=side?.15+shade*.21:.31-shade*.17;
   for(let j=0;j<4;j++){
    const pos=side?X-width*(j+1)/4:x+width*j/4;
    const out=j%2?-.025:-.05;
    d(pos,bottom+.0125*((j+side)%3),out-.0375,pos+width/4,top,out,l===3?46:39)[8]=.13;
   }
  }
 }
}

export function walkup(s,f,d,l,bay,w,h,t,r,street){
 const end=w*.5-.2125,low=.625,top=h-.6625,half=.5625;
 const brick=t.wall,stone=28;
 d(-end,0,-.1125,end,low,.2,brick);
 d(-end,top,-.1125,end,h-.25,.2,brick);
 let u=-end;
 for(let j=0;j<2;j++){
  const c=(j-.5)*1.875,x=c-half,X=c+half;
  d(u,low,-.1125,x,top,.2,brick);u=X;
  // A projecting sill with a water drip, a built-up lintel
  // in two pieces and the slightly proud centre key.
  d(x-.0875,low-.15,.2,X+.0875,low-.05,.325,stone);
  d(x-.0875,low-.05,.2,X+.0875,low,.3625,stone);
  for(const side of [-1,1]){
   const a=side<0?x-.1375:c+.125,b=side<0?c-.125:X+.1375;
   d(a,top,.2,b,top+.225,.30625,stone);
   d(a,top+.225,.2,b,top+.25,.3375,51);
  }
  d(c-.125,top-.0125,.2,c+.125,top+.3125,.3625,stone);
 }
 d(u,low,-.1125,end,top,.2,brick);
 const reveal=s.add('wall',stock(gauges(d.take(),'wall')),f,l,{bay});
 for(let j=0;j<2;j++){
  const c=(j-.5)*1.875,x=c-half,X=c+half;
  // Consume the same shade choices as the other bays. A new blind
  // in one apartment must not reshuffle the rest of the building.
  const shade=r(),drop=shade>.47?r():0;
  const index=2*(bay%3)+j;
  const unit=street?(l===1&&(index===1||index===4)||l===2&&index===5||l===3&&index===0):shade<.11;
  const tin=(index+l)%4===0?54:41;
  const compact=unit&&(index===1||index===5);
  const ax=c-(compact?.125:.3375),bx=c+(compact?.4:.3625);
  const height=compact?.2875:.375;
  const base=low+(unit?height:0),join=(low+top)*.5+(unit?.125:0);
  const a=x+.075,b=X-.075;
  // Dark exterior jamb and narrow, separately glazed meeting rails.
  for(const v of [x,X-.0375])d(v,low,-.0875,v+.0375,top,.1375,29);
  for(const v of [x+.0375,X-.075])d(v,low,-.025,v+.0375,top,.0875,tin);
  d(a,top-.0625,-.0875,b,top,.1125,29);
  d(a,base,-.05,b,base+.05,.0875,tin);
  d(a,join-.0375,-.0125,b,join+.025,.1125,tin);
  d(a,base+.05,.0125,b,join-.0375,.0375,10);
  d(a,join+.025,.0625,b,top-.0625,.0875,10);
  if(unit){
   for(const [left,right] of [[a,ax],[bx,b]]){
    d(left,low,.0375,right,base,.0625,54);
    for(let u=left+.0375;u<right-.025;u+=.0625)d(u,low,.0625,u+.0125,base,.075,36);
   }
  }
  // Keep the tied panels and clear escape lights from the street
  // schedule. Replace only the longer roller shades.
  const blinds=street&&shades[l-1][index]>.4;
  if(!blinds)dress(d,a,b,base+.05,top-.0625,index,shade,drop,l,street);
  sash(s,d,f,l,bay,reveal);
  if(blinds)windowBlinds(s,f,d,l,bay,j,a,b,base+.05,top,'home');
  if(unit)cooler(s,f,d,l,bay,ax,bx,low,height);
 }
}

// Each length of iron follows a single tread. Its cutting envelope
// contains the whole incline. Use the section of the real sloping
// tube for mass rather than filling its bounding prism with iron.
function incline(d,x,y,X,Y,z,thickness){
 const a=d(x,Math.min(y,Y),z,X,Math.max(y,Y)+thickness,z+thickness,29);
 const b=a[3]-a[0],v=a[4]-a[1],t=a[5]-a[2];
 a[8]=.0035*80*(4*t-.0035*320)*Math.hypot(b,v-t)/(b*v*t);
 a[10]=Y>y?5:6;
}

export function ironwork(s,f,d,l,bay,h){
 // The first landing only serves the stair's lower bay. Higher up
 // a narrow rear passage connects each window to the open stairwell.
 const left=l===1?.2625:-1.825,right=1.825;
 const front=1.55;
 for(const x of [left,right-.0625,.8125])d(x,.025,.3,x+.0625,.1125,front,29);
 d(left,.0375,front,right,.15,front+.075,29);
 d(left,.0375,.2,right,.1125,.3,29);
 for(let z=.325;z<1.55;z+=.1375){
  d(left,.1125,z,z<.525||l===1?right:left+.675,.15,z+.05,29);
  if(z>=.525&&l>1)d(.2625,.1125,z,right,.15,z+.05,29);
 }
 // Outside guard and end returns. Their edges meet the guard below
 // the wall head, with an open gap at each successive stair.
 const n=Math.round((right-left)/.146);
 for(let i=0;i<=n;i++){
  const x=left+(right-left-.025)*i/n;
  d(x,.15,front+.025,x+.025,1.075,front+.05,29);
 }
 // Weld the kicker to the outside of the pickets. Passing through
 // them cuts it into dozens of tiny independent pieces per landing.
 d(left,.25,front+.05,right,.2875,front+.0875,29);
 d(left,1.075,front,right,1.125,front+.0625,29);
 for(const x of [left,right-.05]){
  if(l>1||x>0){
   for(let j=0;j<9;j++)d(x+.0125,.1125,.3875+j*.1375,x+.0375,1.075,.4125+j*.1375,29);
   d(x,1.075,.3875,x+.05,1.125,front,29);
   d(x,.15,front,x+.05,1.075,front+.025,29);
  }
 }
 if(l>1){
  // Two strings and the guard rails share the pitch of the treads.
  const n=16,run=2.4/n,step=h/n;
  for(let j=0;j<n;j++){
   const x=-1.15+j*run,X=x+run,y=.15-j*step,Y=y-step;
   d(x,Y,.6375,X,Y+.05,1.3125,11);
   for(const z of [.55,1.3125]){
    incline(d,x,y-.0625,X,Y-(j===n-1?0:.0625),z,.0875);
    const inner=z<1,edge=inner?z-.025:z+.0875;
    incline(d,x,y+.875,X,Y+.875,inner?z:z+.05,.0375);
    if(!(j%2))d(x,y-.0125,edge,x+.025,y+.9,edge+.025,29);
    if(j===n-1)d(X-.025,Y,edge,X,Y+.925,edge+.025,29);
   }
  }
 }
 d.send(s,'trim',f,l,bay);
}

// The wall crossing the front of the terrace is toothed into the
// shortened jamb of the return. The cap ends at the taller brick pier.
export function lowRoof(s,f,d,l,bay,w,t,side,j,nz){
 const a=w*.5;
 const from=side===0?-a-.2:side===2?-a+.2125:-a+(j===0?.2:0);
 const to=side===0?a-.2125:side===2?a+.2:a-(j===nz-1?.2:0);
 d(from,0,-.2,to,1.0875,.2,t.wall);
 d(from,1.0875,-.2,to,1.15,.225,51);
 d(from,1.15,-.2,to,1.2,.2375,29);
 d.send(s,'trim',f,l,bay);
}
