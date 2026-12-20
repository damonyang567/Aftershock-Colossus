import {floorPen,fit,doorway,type,bay,pot} from './craft.js';
import {floorHeight as H,club} from './plan.js';
import {hash} from '../solid/matter.js';
import {dress} from './terrace.js';
import {sailDeck,bows,marquee,finials,ribAt,blade,letter,porch} from './streamline.js';

const ceiling=H-.225;
function ribbon(s,f,i,face,half,z,modern){
 const d=floorPen(f,i,face),front=!face,accent=f.style==='loft'?43:f.style==='villa'?13:41;
 const sail=f.style==='sail',gallery=front&&modern&&f.style!=='glass'&&i&&(!sail||i!==club&&i!==club-1);
 if(sail&&gallery)return sailDeck(s,f,i);
 // The south return is part of the same continuous slab as the veranda.
 if(sail&&face===4-f.side&&i!==club&&i!==club-1)return;
 // Where the pool meets the swimming level, don't run a balcony across
 // the walkway. The handrails on the bridge meet the returns instead.
 if(doorway(f,i)&&front)return;
 const depth=gallery?1.14:front?.49:.23;
 const cap=modern?34:accent;
 const split=front&&f.style==='theatre'&&i>1;
 const lip=(w,y0,v,y1,r,m)=>{
  if(!split||r<=z+.22)d(-w,y0,v,w,y1,r,m);
  else{
   d(-w,y0,v,-1.045,y1,r,m);d(1.045,y0,v,w,y1,r,m);
   if(v<z+.22)d(-1.045,y0,v,1.045,y1,z+.22,m);
  }
 };
 d(-half-.022,-.215,z,half+.022,.017,z+.11,cap);
 if(!i){
  d(-half,ceiling-.16,z,half,ceiling,z+.065,55);
 }else if(front||modern){
  const height=modern?.21:.135,r=depth*.7;
  // A straight back edge meets the facade, only the nose is turned.
  lip(half+.12,-height,z+.11,0,z+depth*.74+.09,cap);
  const n=front?9:3;
  for(let j=0;j<n;j++){
   const u=j/n,v=(j+1)/n,l=half+.12-r*(1-Math.sqrt(1-((u+v)/2)**2));
   lip(l,-height,z+depth*.74+.09+u*depth*.28,0,z+depth*.74+.09+v*depth*.28,cap);
  }
  if(front)d(-half+.28,-height-.045,z+.18,half-.28,-height,z+.215,modern?55:accent);
 }else d(-half,-.15,z+.11,half,0,z+.25,accent);
 if(gallery){
  const edge=z+depth-.07;
  for(const e of [-1,1]){
   const x=e*(half-.41);
   d(x-.026,0,z+.11,x+.026,.947,edge,10);
   d(x-.044,.947,z+.11,x+.044,1.005,edge,55);
  }
  const count=Math.round(half*.9),width=(half-.41)*2/count;
  for(let j=0;j<count;j++){
   const x=-half+.41+j*width;
   d(x+.013,0,edge,x+width-.013,.947,edge+.0375,10);
  }
  d(-half+.36,.947,edge-.023,half-.36,1.005,edge+.071,55);
 }
 fit(s,f,d,i,'trim','Ribbon balcony',1,true);
}
// The casing owns the joint. Each light stops at a jamb or sill. Glass,
// curtains and ornaments are separate from every neighbouring storey.
// A dark anodized backing takes the breadth of a pressure bar out of
// the reflection. The polished projecting blades and edge posts keep
// their own finish. Stock, gauge and breakable joints stay the same.
function backing(row,treated){
 // Reserve the upper condition bits for the coating. The six soot
 // bits stay writable. A crushed member takes the real pressure mark.
 if(treated&&row)row[7]=5<<8;
}
function wall(s,f,i,face){
 const front=face===0,back=face===2,ends=face%2;
 const width=ends?f.b:f.a,z=ends?f.a:f.b,half=width-(ends?.18:0);
 if(front&&i&&f.style==='deco')return bows(s,f,i);
 const modern=['sail','glass','terrace'].includes(f.style),loft=f.style==='loft';
 const d=floorPen(f,i,face),paint=back&&!modern?12:f.paint;
 // Modern curtain walls have a single deep extrusion at each joint.
 // The lobby and passages retain their separate door frames.
 const curtain=modern&&i&&(!front||f.style==='glass');
 const exposed=curtain&&!(f.style==='sail'&&face===4-f.side);
 const dark=modern&&i>0&&!(f.style==='sail'&&i===club);
 // An opaque, blue-grey backpan behind the floor edge. Keep the actual
 // white veranda, slab nose, corner columns and hotel plaster exposed.
 const frit=dark&&curtain&&f.style!=='terrace';
 const br=modern?54:loft?29:55,post=curtain?.125:modern?.075:loft?.19:.27;
 const panes=ends?Math.max(4,Math.round(half/1.56)*2):8;
 const entrance=!ends&&(!i||front&&doorway(f,i));
 const link=front&&doorway(f,i);
 const sill=modern?.105:i?loft?.77:.69:.23;
 const top=modern?3.17:loft?2.87:2.795;
 const outside=z-.18;
 let limit=link?3.44:entrance?1.89:0;
 const n=panes/2-(entrance?1:0);
 for(const sign of [-1,1]){
  const start=limit,end=half;
  const pitch=(end-start)/n;
  for(let j=0;j<n;j++){
   const u=start+j*pitch,v=u+pitch;
   const a=sign===1?u:-v,b=sign===1?v:-u;
   const left=a+((sign<0&&j===n-1||sign>0&&j===0&&entrance)?post:post*.5);
   const right=b-((sign>0&&j===n-1||sign<0&&j===0&&entrance)?post:post*.5);
   const split=bay((a+b)*.5),bayID=ends?(face===1?2:0):back?2-split:split;
   // At the west bar, butt the fixed sidelight directly against the
   // low guard. Keep the full-height glass right up to the original
   // firing slot, without three opaque jambs over the sightline.
   if(link&&f.side===1&&sign===1&&j<2){
    if(!j)continue;
    const seam=a-post*.5;
    d(seam,0,outside,right,.0375,z,55)[10]=6;
    d(seam,.0375,z-.1,right,3.1125,z-.075,10);
    d(seam,3.1125,z-.1375,right,top,z-.0375,55)[10]=6;
    d(seam,top,outside,right,ceiling,z,paint);
    d(right,0,outside,b,ceiling,z,br);
    fit(s,f,d,i,'sash','Window bay',bayID);
    continue;
   }
   const stripe=front&&i>0&&!modern&&j===0&&f.style==='theatre';
   const door=front&&modern&&i>0&&!link&&i!==club-1&&j===1&&f.style!=='glass';
   const low=door?0:sill;
   const bar=modern?br:paint;
   // Where neighbouring lights belong to the same frame, one continuous
   // jamb replaces the two half-posts. Keep separate stock at the seams
   // between breakable bays and at both sides of the bridge opening.
   const joinIn=!link&&j!==0&&j!==2,joinOut=!link&&j!==n-1&&j!==1;
   if(!(sign>0?joinIn:joinOut))backing(d(a,0,outside,left,ceiling,z,bar),dark&&!(sign<0&&j===n-1));
   if(!(sign>0?joinOut:joinIn))backing(d(right,0,outside,b,ceiling,z,bar),dark&&!(sign>0&&j===n-1));
   if(joinOut){
    const x=sign*v;
    backing(d(x-post*.5,0,outside,x+post*.5,ceiling,z,bar),dark);
    if(exposed&&j%2===0)d(x-.031,.16,z,x+.031,3.13,z+.059,54);
   }
   backing(d(left,0,outside,right,low,z,paint),frit);
   backing(d(left,top,outside,right,ceiling,z,paint),frit);
   if(stripe){
    d(left,low,outside,right,top,z,paint);continue;
   }
   if(!door){
    const lFrame=curtain?left:left+.047,rFrame=curtain?right:right-.047;
    if(!curtain){
     backing(d(left,low,z-.132,lFrame,top,z-.023,br),dark);
     backing(d(rFrame,low,z-.132,right,top,z-.023,br),dark);
    }
    backing(d(lFrame,low,z-.132,rFrame,low+.05,z-.023,br),dark);
    backing(d(lFrame,top-.05,z-.132,rFrame,top,z-.023,br),dark);
    const mid=(left+right)*.5,lintel=top-(modern?.05:.42);
    if(!modern){
     d(lFrame,lintel-.045,z-.117,rFrame,lintel,z-.021,br);
     d(lFrame,lintel,z-.096,rFrame,top-.05,z-.071,10);
    }
    const cap=modern?lintel:lintel-.045;
    if(modern&&i){
     d(lFrame,low+.05,z-.096,rFrame,cap,z-.071,f.style==='terrace'?10:47);
    }else{
     // One shopfront light, clamped between two narrow pressure beads.
     // The inside and outside profiles stay visible after the glass breaks.
     d(mid-.022,low+.05,z-.132,mid+.022,cap,z-.096,br);
     d(mid-.022,low+.05,z-.071,mid+.022,cap,z-.022,br);
     d(lFrame,low+.05,z-.096,rFrame,cap,z-.071,10);
    }
    if(!modern){
     d(left-.04,sill-.077,z,right+.04,sill,z+.134,41);
     d(left-.03,top,z,right+.03,top+(!i&&loft?.04375:.104),z+.205,41);
    }
    const shade=hash(i*31+j+f.id,face,sign);
    // Keep curtains clear of the adjoining wall at a returning corner.
    const l=Math.max(left,.3125-width),r=Math.min(right,width-.3125);
    if(i>0&&!link&&shade<.32){
     // Linen folds are behind the window, never in the glass layer.
     const w=(r-l)*(.12+.39*shade),x=sign<0?l:r-w;
     const cloth=d(x,low+.04,outside-.101,x+w,top-.04,outside-.053,39);
     const fold=d(x+w*.27,low+.04,outside-.053,x+w*.54,top-.04,outside-.029,39);
     cloth[8]=fold[8]=.06;
     cloth[10]=fold[10]=7;
    }else if(i>0&&!link&&shade>.825){
     const shadeCloth=d(l,top-.37-shade*.5,outside-.082,r,top-.02,outside-.045,39);
     shadeCloth[8]=.064;shadeCloth[10]=6;
    }
   }else{
    // A real opening onto each terrace.
    d(left,top-.25,outside,right,top,z,54);
    d(left,0,z-.14,left+.06,top-.25,z,55);
    d(right-.06,0,z-.14,right,top-.25,z,55);
   }
   if(j===n-1||j===1)fit(s,f,d,i,'sash','Window bay',bayID);
  }
  fit(s,f,d,i,'sash','Window bay',sign+1);
 }
 if(entrance){
  for(const e of [-1,1]){
   const u=e*(limit-.05);
   if(link&&f.side===1&&e>0){
    // Slim, polished leading edge of the glass return. The inside
    // edge and transom still meet at the full width of the exit.
    d(u-.05,0,z-.1125,u,3.11,z-.0625,55)[10]=6;
   }else d(u-.05,0,z-.19,u+.05,3.11,z+.073,55);
   if(!link){
    // Open leaves turned inwards. Keep an uninterrupted three metre entry.
    d(u-.019,.07,z-1.22,u+.019,2.73,z-.19,10);
    d(u-.049,0,z-1.22,u+.049,.07,z-.19,55);
    d(u-.049,2.73,z-1.22,u+.049,2.79,z-.19,55);
    for(const k of [-1,1]){
     const l=u+(k>0?.019:-.0625);
     d(l,.82,z-1.15,l+.04375,1.41,z-1.07,55);
    }
   }
  }
  d(-limit,3.11,outside,limit,ceiling,z,paint);
  d(-limit+.1,2.79,z-.145,limit-.1,2.85,z+.038,55);
  d(-limit+.1,2.85,z-.096,limit-.1,3.11,z-.071,10);
  fit(s,f,d,i,'fixture','Open door');
 }
 // The fascia runs outside the slab and only above the ground floor.
 if(i)ribbon(s,f,i,face,half,z,modern);
}
export function facade(s,f,i){
 for(let face=0;face<4;face++)wall(s,f,i,face);
 if(f.style==='sail')arc(s,f,i);
 if(f.style==='glass'){
  const d=floorPen(f,i);
  for(const e of [-1,1]){
   const x=(f.a-.16)*e;
   d(x-.135,0,f.b+.625,x+.135,H,f.b+.923,34);
   d(x-.075,0,f.b+.923,x+.075,H,f.b+.96,i%5?55:50);
   d(x-.09,.25,f.b,x+.09,.48,f.b+.625,11);
  }
  fit(s,f,d,i,'trim','Fins');
 }
}
// An asymmetric pointed crown with two continuous windward ribs. The
// profile draws in as it rises, preserving full-width inhabited floors.
function arc(s,f,i){
 for(let side of [1,3]){
  const trim=floorPen(f,i,side);
  const dir=side===1?-1:1;
  const n=Math.max(1,Math.ceil((ribAt(f,i+1)-ribAt(f,i))/.078));
  for(let j=0;j<n;j++){
   const a=dir*ribAt(f,i+j/n),b=dir*ribAt(f,i+(j+1)/n);
   const l=Math.min(a,b),r=Math.max(a,b),y=j*H/n,t=(j+1)*H/n;
   trim(l-.29,y,f.a+.37,r+.29,t,f.a+.785,34);
   trim(l-.124,y,f.a+.785,r+.124,t,f.a+.835,55);
  }
  const keel=dir*(-f.b+.375);
  trim(keel-.12,0,f.a+.34,keel+.12,H,f.a+.605,34);
  // Tie the projecting blades back to the head and toe of the curtain
  // wall. The fixing plates stay above the glass and clear of the rail.
  for(const y of [.04,3.19]){
   const x=dir*ribAt(f,i+y/H);
   trim(x-.15,y,f.a,x+.15,y+.0875,f.a+.37,54);
   trim(keel-.096,y,f.a,keel+.096,y+.0875,f.a+.34,54);
  }
  fit(s,f,trim,i,'trim','Sail rib',side===1?2:0);
 }
 if(i!==f.floors-1)return;
 const roof=floorPen(f,i+1);
 for(const e of [-1,1]){
  const x=e*(f.a-.37);
  // The upper arc continues the bronze-backed blade on the short end.
  // Distribute the stations along the curve rather than along the ground.
  const steps=92;
  for(let j=0;j<steps;j++){
   const t=(j/steps)**.78,u=((j+1)/steps)**.78;
   const z=-f.b+t*(f.b+2.65),z1=-f.b+u*(f.b+2.65);
   const h=.11+10.65*(1-Math.pow((u+t)*.5,1.79));
   roof(x-.067,0,z,x+.067,h,z1,47);
   roof(x-.225,h,z,x+.225,h+.306,z1,34);
   if(j%10===0)roof(x-.122,0,z,x+.122,h,Math.min(z1,z+.081),55);
  }
  const tie=e*(f.a+.3125);
  roof(tie-.457,0,2.39,tie+.457,.2375,3.55,34);
  roof(tie-.457,.2375,2.39,tie+.457,.306,3.55,55);
  roof(x-.19,0,-f.b-.11,x+.19,11.08,-f.b+.08,34);
  roof(x-.09,11.08,-f.b-.085,x+.09,11.31,-f.b+.04,52);
 }
 for(let j=0;j<13;j++){
  const x=-f.a+.37+j*(2*f.a-.74)/13;
  roof(x,0,-f.b,x+(2*f.a-.74)/13,10.73,-f.b+.043,47);
  roof(x,0,-f.b-.085,x+.09,10.8,-f.b,55);
 }
 roof(-f.a+.11,10.73,-f.b-.13,f.a-.11,10.96,-f.b+.13,34);
 fit(s,f,roof,i+1,'trim','Sail crown',1,true);
}
export function entrance(s,f){
 const d=floorPen(f,0),z=f.b,main=f.style==='deco'||f.style==='theatre';
 const depth=f.b<5?1.84:2.16;
 const w=f.style==='theatre'?10.2:main?6.75:5.8;
 marquee(d,w,z,depth,main);
 for(const e of [-1,1])d(e*1.59-.15,2.93,z,e*1.59+.15,3.2625,z+.0875,55);
 for(const e of [-1,1]){
  if(f.style==='deco'&&f.b>=5.4){
   porch(d,e,z);
   continue;
  }
  const x=e*2.17;
  d(x-.09,1.45,z,x+.09,2.33,z+.17,55);
  d(x-.065,1.52,z+.17,x+.065,2.26,z+.226,18);
  if(f.b>=5.4)pot(d,e*2.31,0,z+.53,1.21);
 }
 fit(s,f,d,0,'awning','brass canopy',1,true);
 if(main){
  finials(s,f);
  const pitch=Math.min(1.145,(H*(f.floors-1)+1.25)/f.name.length);
  const span=f.name.length*pitch,bottom=3.52;
  for(let i=1;i<=f.floors;i++){
   const q=floorPen(f,i);
   const h=i===f.floors?1.54:H;
   blade(q,f,i,h);
   fit(s,f,q,i,'trim','Fluted spine');
  }
  for(let j=0;j<f.name.length;j++){
   const y=bottom+span-pitch*(j+1);
   letter(s,f,d,f.name[j],y,pitch);
  }
 }else{
  const h=Math.min(.525,(w-.28)/(f.name.length*.93));
  const fascia=z+depth+.155;
  d(-w*.5,3.2625,fascia-.18,w*.5,3.48+h,fascia,35);
  type(d,f.name,0,3.35,fascia,h,18);
  fit(s,f,d,1,'fixture','illuminated sign');
 }
 if(main&&f.style!=='theatre'||f.style==='villa'||f.style==='loft'){
  for(const e of [-1,1]){
   const inner=Math.max(w*.5+.1125,f.a*.3625),outer=f.a*.921;
   const x=e*(inner+outer)/2,W=outer-inner;
   for(let j=0;j<13;j++){
    const a=x+W*(j/13-.5),b=a+W/13;
    const ink=j%2?39:f.canopy;
    // Twelve-centimetre courses follow the cloth's fall. Each one keeps
    // its own cut line, with a 25 mm binding at both sloping ends.
    const n=14;
    for(let k=0;k<n;k++){
     const y=3.075-k*.525/n;
     const sheet=d(a,y-.525/n,z+k*1.68/n,b,y+.025,z+(k+1)*1.68/n,ink);
     sheet[8]=f.x>20&&f.side===1?.054:.09;
     sheet[10]=f.side===1?1025:1026;
    }
    d(a,2.365,z+1.64,b,2.545,z+1.69,ink)[10]=1053;
    for(let k=0;k<5;k++){
     const u=a+(b-a)*k/5,v=a+(b-a)*(k+1)/5;
     d(u,2.365-.078*Math.sqrt(1-((k-2)/2.5)**2),z+1.64,v,2.365,z+1.69,ink)[10]=1053;
    }
   }
   d(x-W*.5,2.52,z+1.545,x+W*.5,2.578,z+1.61,55);
   const panel=fit(s,f,d,0,'awning','Striped awning',e+1,true);
   dress(s,panel,f,x,W);
  }
 }
}
