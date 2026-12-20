// Shops and walk-ups on the next set of frontages. Same joints,
// bearing checks and material cuts as the larger buildings. Timber
// floors bear on masonry piers. The storefront is independent of them.
import {sign,hang} from './signFittings.js';
import {walkup,ironwork,lowRoof} from './walkup.js';
import {pen,sash,stock,gauges} from './kit.js';
import {slab,interior,readingNook} from './rooms.js';
import {windowBlinds} from './suites.js';
import {sequence} from './matter.js';
import {delicatessen,deliInterior,marketDetails,dressDeli} from './deli.js';

function escape(s,f,d,l,bay,w,h){
 const a=w*.43;
 for(const z of [.24,1.234])d(-a,.03,z-.043,a,.139,z+.034,29);
 for(let i=0;i<14;i++){
  const u=(i/13*2-1)*a;
  d(u-.016,.113,.19,u+.016,.157,1.251,29);
  d(u-.016,.116,1.201,u+.016,1.07,1.233,29);
 }
 d(-a,1.055,1.17,a,1.109,1.256,29);
 for(const side of [-1,1]){
  const u=a*side;
  d(u-.031,.14,.192,u+.031,.184,1.246,29);
  d(u-.027,1.023,.182,u+.027,1.082,1.227,29);
  for(const z of [.24,.476,.728,.955])d(u-.016,.126,z,u+.016,1.059,z+.031,29);
 }
 if(l===1){
  for(const u of [-a+.16,-a+.728])d(u-.02,-1.59,1.24,u+.02,1.053,1.31,29);
  for(let i=0;i<9;i++)d(-a+.136,-1.523+i*.294,1.251,-a+.75,-1.489+i*.294,1.29,29);
 }else{
  // Steps butt into the stringers. Match the pitch of the rail to
  // the rise so the cast iron stays continuous when the landing falls.
  for(let i=0;i<15;i++){
   const x=-a+.23+i*(w*.705/15),y=.157-h*(i+1)/15;
   d(x,y,.475,x+w*.052,y+.046,1.1625,11);
   for(const z of [.4125,1.1625]){
    d(x,y-.053,z,x+.221,y+.213,z+.0625,29);
    if(z>.5||i===0||i===14)d(x,y+.176,z,x+.03,y+1.06,z+.03,29);
    d(x,y+.918,z,x+.237,y+.918+h/15,z+.055,29);
   }
  }
 }
 d.send(s,'trim',f,l,bay);
}
function store(s,f,d,l,bay,w,h,t,door,draw,side){
 const edge=w*.5-.2125;
 const y=h-.956;
 // Cast metal portal, recessed stone threshold and separate transoms.
 d(-edge,0,-.078,edge,.079,.207,20);
 for(const p of [-edge,edge-.116])d(p,.07,-.162,p+.116,y,.185,t.frame);
 d(-edge,y,-.16,edge,h-.25,.143,t.wall);
 d(-edge,y-.022,.142,edge,y+.602,.274,t.paint);
 d(-edge,y+.6,.094,edge,y+.671,.354,29);
 d(-edge,y-.044,.192,edge,y+.029,.321,55);
 const reveal=s.add('wall',stock(gauges(d.take().reverse(),'wall')),f,l,{bay});
 const left=-edge+.116,right=edge-.116;
 if(door){
  // An opening the player can walk through, including an offset leaf.
  d(left,0,-.144,-.746,.336,.116,20);d(.746,0,-.144,right,.336,.116,20);
  for(const i of [-1,1]){const a=i*.714;d(a-.041,.07,-.016,a+.041,y,.106,t.frame);}
  d(-.68,2.217,.0,.684,2.294,.111,t.frame);
  d(-.687,2.296,.039,.68,y,.061,10);
  d(left,.336,.013,-.754,y,.042,47);d(.754,.336,.013,right,y,.042,47);
  d(-.736,.072,-1.121,-.678,2.238,-1.068,55);d(-.73,.076,-1.067,-.708,2.2,-.025,10);
  d(-.773,.95,-1.02,-.663,1.19,-.948,55);
 }else{
  d(left,0,-.168,right,.329,.176,t.paint);
  const cells=t.shop===2?4:3;
  for(let k=0;k<cells;k++){
   const u=left+(right-left)*k/cells,v=left+(right-left)*(k+1)/cells;
   d(u,.329,-.001,u+.045,y,.076,t.frame);
   d(u+.045,.329,.021,v,y,.046,t.shop===2?47:10);
  }
  d(left,y-.44,.05,right,y-.392,.1,t.frame);
 }
 sash(s,d,f,l,bay,reveal);
 if(draw){
  const pitch=Math.min(.061,(w-.75)/(draw.length*6));
  const name=sign(d,draw,0,y+.298-pitch*3.5,.276,pitch,18,1,.031);
  hang(s,d.send(s,'trim',f,l,bay),side,name);
 }
 if(!door&&t.shop===1){
  for(let j=0;j<6;j++)d(-edge-.142,y-.028-j*.077,.224+j*.188,edge+.151,y+.062-j*.077,.426+j*.188,t.paint);
  d(-edge-.14,y-.61,1.32,edge+.15,y-.41,1.375,t.paint);
  d(-edge-.14,y-.61,1.375,edge+.15,y-.574,1.4,39);
  d.send(s,'awning',f,l,bay);
 }
}

function windows(s,f,d,l,bay,w,h,t,r,front,street){
 if(t.market&&front)return walkup(s,f,d,l,bay,w,h,t,r,street);
 const edge=w*.5-.2125;
 const low=.724,top=h-.749;
 const metal=t.frame,brick=t.wall;
 const pair=t.shop!==2;
 const span=pair?.284*w:edge*1.72;
 d(-edge,0,-.117,edge,low,.194,brick);
 d(-edge,top,-.117,edge,h-.25,.194,brick);
 let from=-edge;
 for(let j=0;j<(pair?2:1);j++){
  const mid=pair?(j-.5)*w*.419:0,x=mid-span*.5,X=mid+span*.5;
  d(from,low,-.117,x,top,.194,brick);from=X;
  d(x-.083,low-.112,.148,X+.083,low,.361,t.band);
  d(x-.126,top,.188,X+.126,top+.179,.286,t.band);
  if(front&&pair&&t.shop===1){
   d(mid-.1,top-.026,.286,mid+.1,top+.272,.364,28);
  }
 }
 d(from,low,-.117,edge,top,.194,brick);
 const reveal=s.add('wall',stock(gauges(d.take().reverse(),'wall')),f,l,{bay});
 for(let j=0;j<(pair?2:1);j++){
  const mid=pair?(j-.5)*w*.419:0,x=mid-span*.5,X=mid+span*.5;
  for(const u of [x,X-.061])d(u,low,-.045,u+.061,top,.078,metal);
  const shade=r(),unit=front&&pair&&shade<.11;
  const glass=t.shop===2?47:10;
  if(unit){
   // The pane sits on the air conditioner, with two short returns.
   d(x+.061,low,0,mid-.362,low+.345,.025,glass);
   d(mid+.362,low,0,X-.061,low+.345,.025,glass);
  }
  d(x+.061,unit?low+.345:low,0,X-.061,top,.025,glass);
  const rail=t.shop===2?top-.441:(low+top)*.5;
  d(x,rail-.0375,.0375,X,rail+.025,.1,metal);
  const count=pair?1:4;
  for(let b=1;b<count;b++){
   const u=x+b*(X-x)/count;
   d(u-.025,low,.025,u+.025,top,.0625,metal);
  }
  // A pair has one Venetian and one linen shade. Alternate sides up
  // the building, consuming exactly the old roller shade's random draw.
  const blinds=street&&(!pair||j===(l+bay)%2);
  const drop=shade>.47?.13+.83*r():0;
  if(drop&&!blinds)d(x+.068,top-(top-low)*drop,-.062,X-.068,top,-.033,shade>.84?46:39);
  sash(s,d,f,l,bay,reveal);
  if(blinds)windowBlinds(s,f,d,l,bay,j,x+.075,X-.075,low+(unit?.4125:.075),top,pair?'home':'office');
  if(unit){
   d(mid-.362,low,-.093,mid+.362,low+.345,.51,34);
   d(mid-.314,low+.04,.51,mid+.314,low+.299,.533,11);
   for(let k=0;k<4;k++)d(mid-.32,low+.067+k*.057,.533,mid+.32,low+.086+k*.057,.546,54);
   d.send(s,'prop',f,l,bay);
  }
 }
}
function roof(s,f,d,l,bay,w,t,front){
 const a=w*.5;
 d(-a,0,-.15,a,.638,.2,t.wall);
 d(-a,.638,-.175,a,.745,.2375,t.band);
 if(front){
  // Run the metal drip just beyond the stone fascia and step the
  // cornice back to the parapet. No metal face shares the stone plane.
  d(-a,-.225,.35,a,.0125,.3875,t.band);
  d(-a,-.1125,.3875,a,.0125,.45,29);
  d(-a,.0125,.2,a,.18,.475,t.band);
  for(let i=0;i<8;i++){
   const x=-a+(i+.5)*w/8;
   d(x-.0625,-.3375,.35,x+.0625,-.1125,.425,t.band);
  }
 }
 d.send(s,'trim',f,l,bay);
}
// The 212.5 mm half-width of the pier fits the opening exactly.
function shopFloors(s,f,x,z,nx,nz,w,h,floors,side,t,seed){
 const name=f.name;
 const r=sequence(seed),X=x+nx*w,Z=z+nz*w,terrace=.15+h*floors;
 for(let l=0;l<floors;l++){
  // The low wing of King Street ends at a roof terrace. Keep the
  // original bay numbers above it for the slabs directly underneath.
  const y=.15+l*h,top=l===floors-1,west=t.market&&l>=2?1:0;
  for(let j=0;j<=nz;j++)for(let i=west;i<=nx;i++){
   const bay=Math.min(nx-1,i)+nx*Math.min(nz-1,j);
   const d=pen(x+i*w,y,z+j*w);
   d(-.2125,0,-.2125,.2125,h-.25,.2125,t.wall);
   d.send(s,'post',f,l,bay,{strength:t.shop===2?6.85e6:4.28e6});
  }
  for(let j=0;j<nz;j++)for(let i=west;i<nx;i++){
   const last=top||(t.market&&l===1&&i===0);
   const stairs=!last&&i===(t.market&&l?1:0)&&j===1;
   const a=x+i*w,b=z+j*w;
   slab(s,f,a,y,b,w,h,i,j,nx,nz,l,t.shop===2?3:2,last,stairs,west,t.market?.2125:0);
   if(!l&&j===nz-1&&i<2&&name==='Lincoln Market'){
    // Keep the upper rooms' deterministic furnishing stream unchanged.
    r();deliInterior(s,f,pen(a,y,b),i+nx*j,i);
   }else if(!l&&side===2&&j===0&&i===nx-1-Math.floor(nx*.5)){
    // Keep the north-facing storefront entrance bay clear of casework.
    const d=pen(a,y,b),bay=i+nx*j;
    d(w*.5-.644,h-.343,w*.5-.116,w*.5+.644,h-.25,w*.5+.116,54);
    d(w*.5-.597,h-.371,w*.5-.10,w*.5+.597,h-.343,w*.5+.10,r()>.57?34:t.shop===2?50:18);
    d.send(s,'trim',f,l,bay);
   }else if(stairs||!l&&i===1||l&&j===0&&i===0){
    interior(s,f,a,y,b,w,h,i,j,nx,nz,l,t.shop===2?1:2,stairs,r);
   }else{
    const d=pen(a,y,b),bay=i+nx*j;
    if(!l){
     // Stock the space *between* the boards. The front lip, backs
     // and staggered bundles no longer occupy the same solid block.
     d(.375,0,.6,w-.725,.125,1.1375,40);
     d(.375,.125,.6,w-.725,1.9625,.65,8);
     const pitch=(w-1.2)/5;
     for(let u=0;u<=4;u++){
      const base=.125+.45*u;
      d(.375,base,.65,w-.725,base+.0375,1.1625,41);
      if(u===4)break;
      for(let k=0;k<5;k++){
       const x=.425+pitch*k;
       const box=d(x,base+.0375,.65,x+pitch-.025,base+.3+.05*((u+k+bay)%3),1.0625,[9,40,46,35,57][(k+u)%5]);
       box[8]=.13;
      }
     }
     d.send(s,'furniture',f,l,bay,{tag:'Shop shelves'});
    }else{
     const landing=j===1&&(i===0||t.market&&i===1);
     const partition=i>west&&(j+l)%2&&!landing;
     if(partition){
      d(.025,0,.225,.125,h-.423,w-1.575,49);
      d(.025,2.16,w-1.575,.125,h-.423,w-.2375,49);
      d(.125,0,.225,.1625,.125,w-1.575,40);
      d.send(s,'wall',f,l,bay,{tag:'Apartment partition'});
     }
     const street=side===0?j===nz-1:side===1?i===nx-1:j===0;
     if(street&&!landing)readingNook(s,f,d,bay,l,partition);
    }
    d(w*.5-.644,h-.343,w*.5-.116,w*.5+.644,h-.25,w*.5+.116,54);
    d(w*.5-.597,h-.371,w*.5-.10,w*.5+.597,h-.343,w*.5+.10,r()>.57?34:t.shop===2?50:18);
    d.send(s,'trim',f,l,bay);
   }
  }
  for(let k=0;k<4;k++){
   const num=k%2?nz:nx,front=k===side,exposed=front||k===(side+1)%4||(west===1&&k===3);
   for(let j=0;j<num;j++){
    if(west&&(k===0&&j===0||k===2&&j===num-1))continue;
    const u=(j+.5)*w;
    const a=k===0?x+u:k===1?X:k===2?X-u:x+west*w,b=k===0?Z:k===1?Z-u:k===2?z:z+u;
    const i=k===0?j:k===1?nx-1:k===2?nx-1-j:west;
    const v=k===0?nz-1:k===1?nz-1-j:k===2?0:j;
    const bay=i+nx*v,d=pen(a,y,b,k);
    if(!l&&exposed){
     const door=front&&j===Math.floor(num*.5);
     const label=front?t.sign[j]:(j===0?t.sign[0]:'');
     if(front&&name==='Lincoln Market'){
      delicatessen(s,f,d,bay,j,t);marketDetails(s,f,d,bay,j);
     }else store(s,f,d,l,bay,w,h,t,door,label,k);
    }else if(!exposed&&(!l||k===(side+2)%4&&j%2===1)){
     d(-w*.5+.2125,0,-.13,w*.5-.2125,h-.25,.157,t.wall);
     d.send(s,'wall',f,l,bay);
    }else windows(s,f,d,l,bay,w,h,t,r,exposed,front);
    // The slab projects 19 grid cells, two past the pier. Start the
    // fascia at its edge so the two soffits never share a footprint.
    // Turn the course at the two outside corners. The front pieces
    // cover the ends of both side returns, right up to the drip edge.
    const start=t.market&&j===(k===0?west:0),end=t.market&&j===num-1-(k===2?west:0);
    const rim=k%2?.2375:.35,drip=k%2?.35:.4125;
    d(-w*.5-(start?rim:0),h-.25,.2375,w*.5+(end?rim:0),h,.35,t.shop===2?43:t.wall);
    if(t.shop!==2)d(-w*.5-(start?drip:0),h-.21,.35,w*.5+(end?drip:0),h-.141,.4125,t.band);
    d.send(s,'trim',f,l+1,bay);
    if(front&&j===1&&l&&t.shop!==2){
     if(t.market)ironwork(s,f,d,l,bay,h);
     else escape(s,f,d,l,bay,w,h);
    }
    if(top)roof(s,f,pen(a,terrace,b,k),floors,bay,w,t,exposed);
    if(t.market&&l===1&&i===0)lowRoof(s,f,pen(a,y+h,b,k),l+1,bay,w,t,k,j,nz);
   }
  }
 }
}
function building(s,name,x,z,nx,nz,w,h,floors,side,t,seed){
 const f=s.frame(name);
 f.fitted=true;f.x=x+nx*w*.5;f.z=z+nz*w*.5;
 s.storeys(f,()=>shopFloors(s,f,x,z,nx,nz,w,h,floors,side,t,seed));
 const terrace=.15+h*floors;
 const a=pen(f.x+(t.market?.58:-1.14),terrace,f.z-.742);
 a(-1.12,0,-.86,1.12,2.51,.87,t.wall);a(-1.23,2.51,-.95,1.23,2.68,.966,29);
 a(-.458,0,.87,.458,2.208,.922,11);a(-.32,.881,.916,-.22,.963,.968,54);
 a.send(s,'wall',f,floors,Math.floor(nx/2)+nx*Math.floor(nz/2));
 for(const u of [-1,1]){
  const b=pen(f.x+u*(nx*w*.5-1.21)+(t.market&&u<0?w:0),terrace,f.z-.46*nz*w);
  b(-.313,0,-.37,.313,1.86,.37,t.wall);
  b(-.39,1.86,-.462,.39,2.011,.462,t.band);
  for(const p of [-.163,.163])b(p-.086,2.011,-.098,p+.086,2.41,.098,30);
  b.send(s,'trim',f,floors,u>0?nx-1:0);
 }
 return f;
}
export function frontages(s){
 const deli={shop:1,wall:26,paint:35,frame:41,band:51,sign:['DELI','LINCOLN','MARKET']};
 const pharmacy={shop:0,wall:7,paint:33,frame:29,band:28,sign:['+','PHARMACY','DRUGS','+']};
 const iron={shop:2,wall:25,paint:29,frame:11,band:43,sign:['PAPER','PRINTING','BINDING']};
 const diner={shop:1,wall:25,paint:32,frame:41,band:28,sign:['CAFE','PARK','DINER']};
 const shop={shop:0,wall:26,paint:63,frame:29,band:51,sign:['KEYS','HARDWARE','TOOLS']};
 const cream={shop:2,wall:28,paint:35,frame:55,band:20,sign:['EXCHANGE','BANK','TRUST']};
 dressDeli(s,building(s,'Lincoln Market',-26.68,-49.797,3,3,4.2,3.39,4,0,{...deli,market:true,wall:25},432));
 building(s,'Park Pharmacy',-12.272,-49.147,4,3,4.131,3.23,5,0,pharmacy,531);
 building(s,'Seventh Press',-50.035,-23.351,2,3,4.87,3.757,3,1,iron,532);
 building(s,'West Hardware',-49.791,8.379,2,3,4.78,3.298,3,1,shop,634);
 building(s,'Exchange Bank',21.32,-49.04,4,3,4.049,3.986,3,0,cream,156);
 building(s,'Park Diner',21.05,36.814,4,3,4.11,3.511,2,2,diner,259);
 building(s,'King Apartments',-26.194,37.018,4,3,4.203,3.391,4,2,shop,347);
 building(s,'Garden Market',-7.56,37.179,3,3,4.12,3.213,2,2,deli,933);
}
