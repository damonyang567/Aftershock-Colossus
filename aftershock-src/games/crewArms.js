import {carriedGun,carriedPaint} from './buddyStock.js';
import {receiverShade} from './crewMilling.js';
import {state as s} from '../state.js';
import {lathe} from './tube.js';
import {crewTools} from './crewTools.js';

// The room already sends each player's seat, active weapon, swing and upgrade.
// The suit caches only the discrete silhouette. Tint changes stay in the shader.
export function dressArms(guests,state=s,now){
 const active=state.zombies&&(state.game===2||state.game===5),world=active&&state.outbreak;
 if(active&&now===undefined)now=Math.floor(Date.now()*.001);
 const roster=world?.phase!=='lost'&&world?.players;
 for(let i=0;i<guests.length;i++){
  const q=guests[i]?.suit;if(!q)continue;
  let held=0,finish=0,sight=0,swing=0;
  if(active&&q.mode===state.game&&(q.weapon===9||q.weapon===0)){
   held=19;
   const radio=q.radioID;
   if(roster&&radio&&q.linked&&Math.abs(now-q.radioAt)<5){
    let p;
    for(let j=0;j<roster.length;j++){
     const row=roster[j];if(!row||row.flightOwner||row.away)continue;
     if(row.seat===radio){p=row;break;}
     if(!row.seat&&row.id===radio)p=row;
    }
    const g=p?.gear;
    if(g&&p.hp>0){
     if(p.knifeUntil>world.time){
      held=18;swing=Math.fround(Math.max(0,.48-(p.knifeUntil-world.time)));
     }
     else if(!g.cycle){
      const slot=g.slot,id=slot===0?g.g0:slot===1?g.g1:slot===2?g.g2:-1;
      if(Number.isInteger(id)&&id>=0&&id<=16&&(slot===2)===(id===2)){
       held=id+1;
       // Reconstruct the original slash from the same attack instant that
       // dates the donor first-person blade. A swap clears the cut direction.
       if(id===12&&g.comboUntil>world.time&&(g.cut||g.cutX||g.cutZ)){
        const age=Math.max(0,world.time+.76-g.comboUntil);
        if(!g.combo&&age<.43)swing=Math.fround(-1-age);
        else if(g.combo>=1&&g.combo<=3&&age<.32)swing=Math.fround(g.combo+age);
       }
       if(id!==2&&id!==12&&Number.isFinite(g.ads))sight=Math.fround(Math.max(0,Math.min(1,g.ads)));
       const t=slot===0?g.t0:slot===1?g.t1:g.t2;
       if(Number.isInteger(t)&&t>=1&&t<=5)finish=t;
      }
     }
    }
   }
  }
  if(q.held!==held)q.held=held;
  if(q.finish!==finish)q.finish=finish;
  if(q.sight!==sight)q.sight=sight;
  if(q.swing!==swing)q.swing=swing;
 }
}

// Raw millimetres from the trigger palm. +D runs down the sight line (-Z).
// All four distances share the same hand position and muzzle coordinates.
function stock(m,blade){
 let cast=false,shade,corner=0;
 function start(){cast=true;}
 function recess(kind,profile,n,x=0,y=0,steps=0,axis=0){
  corner=0;
  shade=receiverShade(kind,profile,n,x,y,steps,axis);
 }
 const x0=blade?.185:.219,y0=blade?.98:1.005,z0=blade?-.29:-.376;
 function point(x,y,z,nx,ny,nz,paint){
  if(shade&&corner<shade.length)paint=Math.max(paint,Math.round(paint)+(shade.charCodeAt(corner++)-48)*(.44/9));
  m.vertex((x0+x*.001)/.6,(y0+y*.001)/1.8,(z0+z*.001)/.6,paint,7,nx,ny,nz);
 }
 const {turn:spin,block}=lathe({vertex(x,y,z,nx,ny,nz,paint){
  point(x,y,z+.5,nx,ny,nz,paint);
 }},true);
 function box(d,y,w,h,l,c,x=0){
  if(cast)recess(1,[[x,y,d],[w,h,l]],3);
  block(x,y,-d,w,h,l,c);
 }
 function turn(x,y,profile,paint,segments=40,axis=2,part=0,flats=false){
  if(cast)recess(2,profile,2,x,y,segments,axis);
  spin(x,y,profile,paint,segments,axis,part,flats);
 }
 // Extrude a convex, counterclockwise side profile, including the bevels.
 function shape(path,w,c,x=0){
  if(cast)recess(3,path,2,x,w);
  const a=x+w*.5,b=x-w*.5,n=path.length;
  function put(px,v,nx,ny,nz){point(px,v[1],-v[0],nx,ny,nz,c);}
  for(let i=1;i<n-1;i++){
   put(a,path[0],1,0,0);put(a,path[i],1,0,0);put(a,path[i+1],1,0,0);
   put(b,path[0],-1,0,0);put(b,path[i+1],-1,0,0);put(b,path[i],-1,0,0);
  }
  for(let i=0;i<n;i++){
   const u=path[i],v=path[(i+1)%n],dd=v[0]-u[0],dy=v[1]-u[1],l=Math.sqrt(dd*dd+dy*dy);
   const ny=-dd/l,nz=-dy/l;
   put(a,u,0,ny,nz);put(b,u,0,ny,nz);put(a,v,0,ny,nz);
   put(a,v,0,ny,nz);put(b,u,0,ny,nz);put(b,v,0,ny,nz);
  }
 }
 function strip(d,y,D,Y,w,h,c,x=0){
  const a=D-d,b=Y-y,l=.5*h/Math.sqrt(a*a+b*b),p=-l*b,q=l*a;
  shape([[d-p,y-q],[D-p,Y-q],[D+p,Y+q],[d+p,y+q]],w,c,x);
 }
 // Solid profile with an explicit chamfer on each corner. Longitudinal
 // sections describe stocks, action housings, grips and curved magazines.
 // The same cross section can run towards the muzzle or down from the bore.
 function mill(rows,paint,down=false){
  if(cast)recess(4,rows,6,down?1:0);
  let last;
  for(let i=0;i<rows.length;i++){
   const [d,t,width,height,r,side=0,tint=paint,cavity=0]=rows[i];
   const x=width*.5,y=height*.5;
   const ring=[[-x+r,-y],[x-r,-y],[x,-y+r],[x,y-r],[x-r,y],[-x+r,y],[-x,y-r],[-x,-y+r]];
   for(const p of ring){
    p[0]+=side;
    if(down){p[2]=-t-p[1];p[1]=-d;}
    else{p[1]+=t;p[2]=-d;}
   }
   if(i===0||i===rows.length-1){
    const sign=i===0?1:-1;
    const cap=p=>point(p[0],p[1],p[2],0,down?sign:0,down?0:sign,tint);
    for(let j=1;j<7;j++){cap(ring[0]);cap(ring[i?j+1:j]);cap(ring[i?j:j+1]);}
   }
   if(last)for(let j=0;j<8;j++){
    const k=(j+1)&7,A=last[j],B=ring[j],C=last[k],D=ring[k];
    // Diagonals give the face normal even when a cut tapers or twists.
    const a=D[0]-A[0],b=D[1]-A[1],c=D[2]-A[2];
    const d=C[0]-B[0],e=C[1]-B[1],f=C[2]-B[2];
    const nx=b*f-c*e,ny=c*d-a*f,nz=a*e-b*d;
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    const ao=rows[i-1][7]||0;
    const put=p=>point(p[0],p[1],p[2],nx*inv,ny*inv,nz*inv,tint+(p===A||p===C?ao:cavity));
    put(A);put(B);put(C);put(C);put(B);put(D);
   }
   last=ring;
  }
 }
 return {box,shape,strip,turn,mill,start};
}

const black=67,steel=68,silver=69,brass=70,hole=71,bone=72,green=73,pink=74,ice=75,gold=76,trim=77;
const fins=[0,0,0,3,5,2,2,5,4,6,7,0,0,4,2,0,3];
function bladeMesh(a,tier,short){
 const {box,shape,strip,turn}=a;
 const guard=short?61:93,end=short?282:825,wrap=short?black:90;
 strip(-87,0,guard+1,0,30,33,wrap);
 box(guard,0,short?26:79,short?68:87,14,short?steel:brass);
 if(tier>=2){
  shape([[guard,-19],[end-62,short?-12:11],[end,short?20:51],[guard,19]],11,short?silver:ice);
  if(tier===2)strip(guard,13,end,short?20:49,12,12,steel);
  return;
 }
 const steps=short?3:tier===1?5:12;
 let prev=guard,up=0;
 for(let i=1;i<=steps;i++){
  const t=i/steps,d=guard+(end-guard)*t,y=(short?0:42)*t*t*t;
  const last=i===steps,tip=last?35:0;
  const back=prev===guard?prev:prev-1;
  shape(last?[[back,up-16],[d,y+19],[back,up+19]]:
   [[back,up-16],[d,y-16],[d,y+19],[back,up+19]],11,short?silver:steel);
  strip(back,up-16,d,y-16+tip,12,7,short?bone:ice);
  if(!tier){
   strip(back,up+18,d,y+18,11,3,short?black:brass);
   strip(back,up-10,last?d-14:d,last?y+13:y-10,12,4,short?steel:trim);
  }
  prev=d;up=y;
 }
 box(-85,0,34,37,14,brass);
 if(tier)return;
 turn(0,0,[[-guard-18,15,trim],[-guard-6,22,brass],[-guard+5,22]],brass,10);
 for(let i=-72;i<guard-10;i+=16)strip(i-6,-17,i+5,17,32,6,short?steel:black);
 for(let i=0;i<3;i++)strip(guard+24+i*12,11,guard+30+i*12,1,13,5,brass);
}

// The stock's heel meets the aiming shoulder at (.161,1.405,-.091) m.
// The cheek piece twists outward around the respirator. Its lower brace
// is open, with a separate recoil pad, latch and buffer extension.
const glass=96,park=97,blue=98,rubber=99,edge=100,pressed=101,rail=102,orange=103;
function furniture(a,tier){
 const {mill,strip,box,turn,shape}=a;
 if(tier>=2){
  // Keep the heel at the shoulder and the same magazine toe at every cut.
  shape([[-299,-145],[-272,-145],[-79,-30],[-70,6],[-292,-46]],42,rubber,45);
  strip(108,-31,142,-190,38,63,rail);
  strip(222,-139,222,-28,33,38,rubber);
  strip(-20,-139,4,-24,34,47,rubber);
  return;
 }
 if(tier===1){
  mill([[-296,-94,39,105,8,64],[-249,-64,45,65,8,56],[-102,-8,33,29,7,13],[-67,-4,32,31,6,0]],rubber);
  strip(104,-30,139,-190,38,65,rail);
  strip(215,-135,222,-29,34,40,rubber);
  strip(-20,-139,4,-24,34,47,rubber);
  return;
 }
 mill([[-303,-98,34,95,8,64],[-300,-97,43,114,9,64],[-285,-95,45,118,9,64],[-280,-94,39,109,8,63]],rubber);
 mill([[-286,-91,42,107,8,64],[-275,-87,43,105,8,62],[-254,-62,41,63,9,56],[-168,-25,37,45,9,30],[-125,-14,34,34,8,18]],rail);
 mill([[-282,-131,25,14,4,64],[-255,-121,23,17,4,58],[-152,-55,23,15,4,26],[-128,-32,25,25,6,18]],rail);
 mill([[-276,-50,44,26,8,62],[-262,-41,50,29,11,57],[-161,-17,46,32,11,29],[-148,-17,40,29,10,26]],rubber);
 mill([[-146,-15,33,30,7,23],[-105,-9,36,33,7,9],[-73,-4,36,36,10,0]],blue);
 turn(-93,265,[[34,0,hole],[34,10,park],[70,10,edge],[78,9,hole],[78,0]],blue,8,0);
 strip(-194,-61,-145,-35,25,8,blue,33);
 // Textured rubber grip, upper tang, undercut and heel.
 mill([[20,1,36,54,7],[51,2,40,53,8],[64,1,39,55,8],[95,-6,41,52,10],[130,-14,43,54,9],[142,-15,42,53,9],[147,-15,38,47,7]],rubber,true);
 mill([[28,222,44,51,8],[45,222,43,48,8],[53,222,40,41,10,-4],[110,220,41,43,10,-4],[132,219,42,45,10,-4],[137,219,38,40,9,-4]],rubber,true);
 for(let j=0;j<6;j++)box(220,-63-11*j,42,2.7,36,rail,-4);
 // Stamped magazine bends in two places, preserving a flat rear spine.
 mill([[37,104,36,62,5],[65,104,36,63,5,0,pressed,.32],[81,104,36,63,5,0,pressed,.1],[125,110,35,65,5],[155,120,35,65,5],[184,134,35,64,6,0,pressed,.21]],pressed,true);
 mill([[178,131,37,67,4],[184,134,40,71,5],[193,138,39,70,5],[196,139,34,63,4]],rail,true);
 for(let j=-1;j<=1;j++){
  const d=j*15;
  strip(104+d,-72,110+d,-124,37,5,rail);
  strip(110+d,-124,120+d,-155,37,5,rail);
  strip(120+d,-155,130+d,-176,37,5,rail);
 }
 // Worn metal guide rails catch the edge light on both sides.
 strip(78,-72,83,-125,37,2,edge);
 strip(83,-125,104,-177,37,2,edge);
 // An actual void separates the guard and the curved trigger.
 strip(17,-55,27,-73,12,6,blue);
 strip(27,-73,59,-72,12,6,blue);
 strip(59,-72,72,-49,12,6,blue);
 strip(45,-39,37,-55,8,6,park);
 strip(37,-55,39,-65,8,5,edge);
}
function optic(a,tier){
 const {mill,box,turn,shape}=a;
 if(tier>=2){box(35,59,41,46,60,blue);return;}
 // Angled rail clamp and the recessed coated lenses of a compact reflex sight.
 if(tier===1){
  box(36,42,42,22,65,rail);
  turn(0,66,[[-73,0,glass],[-73,20,rail],[0,20,glass],[0,0]],rail,8);
  return;
 }
 mill([[-5,42,35,11,3],[-1,43,41,15,4],[64,43,41,15,4],[69,43,33,11,3]],blue);
 shape([[7,48],[57,48],[69,60],[-5,60]],28,rail);
 turn(0,68,[[-60,0,glass],[-62,15,blue],[-72,15,edge],[-73,17,rail],[-72,21,park],[-67,22,blue],[-63,20,rail],[-5,20,park],[-2,22,blue],[5,22,edge],[6,19,blue],[6,16,glass],[0,15,glass],[0,0]],rail,12);
 turn(69,-34,[[14,10,rail],[22,11,park],[25,10,rail],[25,0]],blue,9,0);
 turn(0,-34,[[84,9,park],[91,10,rail],[93,8,rail],[93,0]],park,8,1);
 // Rear iron and folded front post with protective ears.
 shape([[-69,31],[-37,31],[-37,41],[-61,47],[-69,45]],27,blue);
 shape([[357,30],[396,30],[392,42],[363,43]],26,blue);
 for(let side=-1;side<=1;side+=2)shape([[370,40],[391,40],[385,56],[379,57]],5,park,side*10);
}
function rifle(a,tier,id,color,light){
 const {mill,box,strip,shape,turn}=a;
 const near=tier===0,original=id===0,bell=id===6,loom=id===7;
 const tip=573;
 const skin=original?park:color;
 if(near)a.start();
 furniture(a,tier);
 if(tier>=2){
  box(40,0,52,64,250,skin);
  box(277,-1,49,54,275,rail);
  box(493,1,bell?62:25,bell?62:25,160,blue);
  if(tier===2){
   optic(a,tier);
   box(111,-35,48,46,75,park);
   box(530,0,bell?105:37,bell?105:37,84,skin);
   box(379,0,54,56,49,original?park:skin);
   if(!original)box(303,0,57,61,29,skin);
  }
  return;
 }
 // Upper, lower and flared magazine well are separately forged parts.
 if(near){
  mill([[-96,-3,31,37,7],[-83,-2,46,48,8],[-71,0,50,53,8,0,skin,.09],[128,0,50,53,8,0,skin,.12],[142,0,48,53,7],[152,0,42,49,7]],skin);
  mill([[-63,-24,30,20,4],[-36,-30,39,30,5],[14,-31,43,33,6],[65,-28,42,26,5],[141,-26,43,26,4]],rail);
  mill([[18,104,43,87,5],[48,104,44,83,5],[51,104,49,88,6],[61,104,48,87,5],[63,104,44,82,4]],park,true);
  // Ejection port, bolt face, charging handle, pins and selector.
  shape([[3,-4],[72,-4],[79,1],[79,11],[73,15],[1,15],[-2,11],[-2,0]],2,hole,25.4);
  shape([[7,-1],[61,-1],[68,6],[68,11],[7,11]],2,blue,26);
  box(39,8,2,3,61,pressed,27.3);
  box(-64,19,65,7,11,blue);box(-67,15,56,7,9,rail);
  for(const [d,y,r] of [[-15,-22,6],[72,-26,4],[127,-23,4],[-45,-14,4]]){
   turn(y,-d,[[-24,0,blue],[-24,r,blue],[24,r,park],[24,0]],blue,6,0);
  }
  strip(-14,-23,-37,-35,5,8,blue,-24);
  strip(-31,-17,-26,-14,3,3,orange,-25);
  box(101,-16,52,3,26,trim);
  // Radiused bolt stop, selector detent and two inset tool-drive heads.
  strip(102,12,134,12,4,9,blue,25);
  strip(106,12,121,12,3,5,park,28);
  for(const d of [-34,89]){
   turn(-7,-d,[[-28,0,hole],[-27.8,2,edge],[-27.8,4,park],[28,4,edge],[28,2,hole],[28,0]],rail,6,0);
  }
 }else{
  mill([[-93,-3,38,40,6],[-77,0,50,54,7],[143,0,49,55,7]],skin);
  box(38,-28,41,26,194,rail);
  box(104,-39,46,44,83,park);
  box(40,6,52,12,76,blue);
 }
 // Octagonal fore-end around the free-floating barrel. Milling slots are
 // recessed into the dark heat shield and remain below the sight line.
 if(near){
  mill([[141,0,43,44,7],[151,0,53,57,9],[183,0,54,57,9,0,rail,.18],[388,0,52,55,9,0,rail,.07],[404,0,49,52,8],[411,0,42,45,8]],rail);
  turn(0,0,[[-159,27,park],[-150,30,blue],[-143,30,park],[-139,26]],blue,10);
  for(let j=0;j<7;j++){
   const d=191+29*j;
   shape([[d-9,-14],[d+10,-14],[d+11,-11],[d+8,-6],[d-10,-6],[d-11,-10]],54.4,hole);
   shape([[d-10,6],[d+7,6],[d+11,10],[d+10,14],[d-10,14],[d-12,10]],54.6,hole);
  }
  box(162,28,19,5,479,blue);
  for(let j=0;j<23;j++){
   const d=-66+j*20;
   shape([[d-7,30],[d+7,30],[d+5,35],[d-5,35]],23,park);
  }
  box(224,-28,25,7,83,blue);
 }else{
  mill([[146,0,48,51,7],[398,0,50,54,8]],rail);
  box(174,30,23,8,451,blue);
  for(let j=0;j<4;j++)box(212+47*j,3,51,12,31,hole);
 }
 optic(a,tier);
 if(original){
  if(near){
   // Recessed crown, steel bore, flash hider ports and stepped gas block.
   turn(0,0,[[-549,0,hole],[-549,6,hole],[-573,6,edge],[-573,12,park],[-571,14,blue],[-565,14,rail],[-541,14,park],[-538,15,blue],[-534,15,edge],[-532,11,blue],[-476,11,park],[-472,13,blue],[-461,13,park],[-459,11,blue],[-406,11]],park,12);
   for(let j=0;j<2;j++)box(553,5-j*10,27,4,15,hole);
  }else turn(0,0,[[-569,0,hole],[-573,7,edge],[-573,14,blue],[-535,14,park],[-532,11,blue],[-403,11]],rail,7);
  return;
 }
 const r=bell?58:id===16?24:20;
 turn(0,0,[[-tip+16,0,hole],[-tip+16,r*.59,hole],[-tip,r*.59,edge],[-tip,r,skin],[-tip+28,r,blue],[-tip+31,14,blue],[-383,14]],rail,near?10:6);
 if(bell){
  turn(0,0,[[-548,53,brass],[-530,51,skin],[-465,30,brass],[-441,39,skin],[-397,18]],brass,near?10:6);
  if(near)for(const side of [-1,1])strip(459,0,534,0,5,6,brass,side*41);
 }else if(loom){
  const n=near?9:3;
  for(const side of [-1,1])for(let i=0;i<n;i++){
   const t=i/n,u=(i+1)/n;
   strip(371+177*t,30*side*Math.sin(t*6.283),371+177*u,30*side*Math.sin(u*6.283),side===1?37:42,9,side===1?edge:skin);
  }
 }else{
  const n=fins[id];
  for(let j=0;j<n;j++){
   const d=361+(j+.5)*176/n,lean=id===5?-5:6,h=27+(j%2)*5;
   strip(d-lean,-h,d+lean,h,56,126/n,skin);
   if(near)strip(d-lean*.55,-h*.55,d+lean*.55,h*.55,57,Math.max(3,27/n),light);
  }
 }
}

// Share the weapon family with the rig. Catalog IDs start at zero, while
// the suit reserves zero for demolition tools and sends id + 1.
const sidearms=[1,3,8,9,11,14,15];
function firearm(a,tier,id){
 const {box,mill,turn,strip,shape}=a;
 const pulse=id===11||id===15,plain=id===1;
 const color=78+id,light=id===11?green:id===15||id===9?pink:id===5||id===14?ice:id===3||id===7?green:gold;
 if(!sidearms.includes(id))return rifle(a,tier,id,color,light);
 const tip=pulse?291:plain?173:201,front=pulse?113:plain?165:97,near=tier===0;
 const shell=plain?park:color;
 if(tier>=2){
  strip(-19,-135,4,-20,37,51,rubber);
  box((front-60)/2,0,pulse?50:39,pulse?59:43,front+60,shell);
  box((tip+front)/2-15,-3,pulse?55:28,pulse?59:31,tip-front+30,blue);
  box(-12,-25,41,25,83,rail);
  if(tier===2){
   box(-37,27,26,13,14,blue);
   if(!plain)box(tip-62,0,pulse?71:47,pulse?74:46,62,color);
   box(-19,-137,40,10,57,rail);
   box(33,3,46,4,67,trim);
  }
  return;
 }
 // Contoured backstrap, flared heel, removable magazine and trigger guard.
 if(near){
  mill([[17,5,32,52,7],[40,0,37,54,7],[57,2,34,51,8],[93,-11,37,54,10],[123,-17,38,54,9],[132,-17,40,57,10]],rubber,true);
  mill([[129,-17,40,57,7],[133,-17,43,59,7],[140,-18,43,58,7],[143,-18,39,55,7]],rail,true);
  for(let j=0;j<5;j++)strip(2-j*3,-70-j*12,14-j*3,-72-j*12,39,3,rail);
  strip(12,-57,19,-70,13,8,rail);
  strip(19,-70,60,-67,14,7,rail);
  strip(60,-67,67,-58,14,7,rail);
  strip(67,-58,65,-27,14,7,rail);
  strip(39,-34,34,-48,9,7,blue);
  strip(34,-48,37,-58,9,6,pressed);
  mill([[-57,-24,27,17,4],[-37,-28,33,25,6],[3,-31,37,29,6],[23,-26,36,21,5],[70,-25,34,25,6],[front-6,-21,32,19,5]],rail);
 }else{
  strip(-16,-134,4,-16,38,54,rubber);
  box(-17,-135,42,12,57,rail);
  box((front-52)/2,-24,34,21,front+47,rail);
  box(37,-65,14,9,57,rail);box(62,-45,14,8,10,rail);
 }
 const w=pulse?51:plain?36:43,h=pulse?56:plain?37:42;
 mill([[-62,0,w-8,h-11,7],[-54,0,w,h,7,0,shell,.08],[front-7,0,w,h,6],[front,0,w-4,h-4,6]],shell);
 const r=pulse?20:plain?10:14,b=pulse?10:plain?5:7;
 turn(0,2,[[-tip+13,0,pulse?light:hole],[-tip+13,b,hole],[-tip,b,edge],[-tip,r-2,park],[-tip+2,r,blue],
  [-tip+19,r,rail],[-tip+24,r-1,blue],[-front+5,r-1]],blue,near?12:7);
 if(pulse){
  // Two power cells behind a ceramic shield and a separate sprung emitter.
  turn(0,2,[[-tip+21,18,blue],[-tip+46,18,trim],[-tip+49,28,brass],[-tip+75,40,color],[-125,41,blue],[-108,36,rail],[-101,22]],blue,near?12:7);
  mill([[-19,1,52,40,6],[-11,4,57,48,8],[89,1,57,46,6],[101,-3,48,39,6]],bone);
  box(38,-10,59,7,88,light);
  if(id===11)strip(9,15,69,8,60,7,80);
  else turn(11,-42,[[-31,0,95],[-31,8,brass],[31,8,95],[31,0]],95,near?10:6,0);
  if(near){
   for(let j=0;j<4;j++){
    strip(5+17*j,-16,10+17*j,-4,60,4,brass);
    const d=tip-27-j*5;turn(0,2,[[-d,17,blue],[-d,20,light],[-d+2,20,blue],[-d+2,17]],blue,10);
   }
   turn(0,2,[[-213,39,light],[-206,42,edge],[-200,42,brass],[-197,43,color],[-127,43,blue],[-119,39,light],[-114,37]],brass,12);
   turn(0,2,[[53,26,color],[61,36,brass],[70,33,light],[78,21,blue],[80,0]],steel,12);
   for(const side of [-1,1])strip(139,17,187,-12,6,10,bone,side*41);
  }
 }else if(!plain){
  const n=fins[id];
  for(let j=0;j<n;j++){
   const d=98+(j+.5)*81/n,k=28+(j%2)*4,slant=id===14?-5:id===8?13:7;
   const fin=id===8&&j%2?bone:color;
   strip(d-slant,-k,d+slant,k,47,55/n,fin);
   if(near){
    strip(d-slant*.48,-k*.48,d+slant*.77,k*.77,49,17/n,light);
    if(id===8)turn(k*.58,-d-slant*.58,[[-27,0,brass],[-27,6,blue],[-23,8],[23,8],[27,6,brass],[27,0]],blue,7,0);
   }
  }
 }
 // Two rear notches and a narrow tritium foresight.
 const sight=h*.5;
 box(-40,sight+2,31,6,19,blue);
 box(tip-(pulse?65:27),pulse?43:sight+4,7,12,15,blue);
 if(!near)return;
 for(const side of [-1,1]){
  box(-40,sight+7,9,9,17,blue,side*10);
  box(-49,sight+8,4,4,2,plain?bone:light,side*10);
 }
 box(tip-(pulse?65:27),pulse?48:sight+8,4,4,16,plain?bone:light);
 turn(-24,-4,[[-21,0,blue],[-21,4,park],[21,4,blue],[21,0]],rail,6,0);
 // Inset ejection window, slide stop and the shallow serrations on each end.
 if(!pulse){
  shape([[8,0],[52,0],[55,12],[12,12]],2,hole,w*.5);
  shape([[10,2],[45,2],[49,9],[12,9]],2,pressed,w*.5+.8);
  strip(-12,-18,18,-18,6,6,blue,-w*.5);
  for(let j=0;j<6;j++)strip(-49+j*7,-10,-44+j*7,10,w+1.6,2.8,blue);
  if(plain)for(let j=0;j<5;j++)strip(120+j*7,-10,125+j*7,10,w+1.6,2.8,blue);
  box(68,-13,w+2,2,24,trim);
 }
}

export function crewArms(m,tier,suit){
 if(!suit)return false;
 const tool=suit.weapon;
 if(tool!==9&&tool!==0)return false;
 const held=suit.held;
 if(!held)return false;
 if(held===3)crewTools(m,tier,0);
 else if(held===13||held===18)bladeMesh(stock(m,true),tier,held===18);
 else if(held===1||held===2)carriedGun(m,held===2,tier);
 else if(held>=1&&held<=17)firearm(stock(m,false),tier,held-1);
 return true;
}

// Linear albedos and material classes for crewFabric. The enamel table uses
// the original catalog colors, including both distinct pulse pistol cores.
const enamels=[0x545b5f,0x55565b,0x1ca77f,2525578,12210736,10403798,7349566,1537129,4215163,9848414,
 15053903,0x19756a,0x234456,0xc45125,0x395da1,0x19756a,2258290,0xdb347f];
const levels=[12415487,4705535,16735032,11534135,16764487];
function dye(rgb){
 return 'vec3f('+[16,8,0].map(shift=>{
  const x=(rgb>>shift&255)/255;return (x<.04045?x/12.92:Math.pow((x+.055)/1.055,2.4)).toFixed(5);
 }).join(',')+')';
}
export const crewArmWGSL=`
${carriedPaint}
fn crewSidearm(item:f32)->bool{
 return (${sidearms.reduce((mask,id)=>mask|(1<<(id+1)),0)}u & (1u<<u32(item)))!=0u;
}
// Use the notch on each slide, or the centre of the reflex sight. These
// landmarks stay fixed even when the distant mesh omits the iron sights.
fn crewSightPoint(item:f32,pistol:bool)->vec3f{
 if(!pistol){return vec3f(.219,1.073,-.410);}
 if(item==2.){return vec3f(.221,1.065,-.323);}
 return vec3f(.219,select(1.035,1.045,item==12.||item==16.),-.336);
}
fn crewGrip(item:f32,right:bool)->vec3f{
 let held=u32(item);
 if(held==13u||held==18u||held==19u){return select(vec3f(-.024,.892,-.237),vec3f(.185,.98,-.29),right);}
 // Last Ride Out crewEquipment, support relative to the trigger.
 if(right){return select(vec3f(.219,.924,-.359),vec3f(.221,.916,-.365),held<=2u);}
 if(held==1u){return vec3f(.193,.957,-.597);}
 if(held==2u){return vec3f(.172,.899,-.381);}
 // Cup the firing hand below the trigger guard. The long guns have a
 // separate vertical grip under the fore-end, centred 220 mm forward.
 return select(vec3f(.215,.921,-.596),vec3f(.18,.89,-.377),crewSidearm(item));
}
const crewEnamel=array<vec3f,18>(${enamels.map(dye).join(',')});
const crewVesper=array<vec3f,5>(${levels.map(dye).join(',')});
fn crewArmPaint(code:u32,finish:f32)->vec4f{
 if(code==96u){return vec4f(.014,.059,.054,4.);}
 if(code==97u){return vec4f(.031,.038,.043,5.);}
 if(code==98u){return vec4f(.018,.025,.035,6.);}
 if(code==99u){return vec4f(.017,.019,.022,7.);}
 if(code==100u){return vec4f(.118,.134,.148,6.);}
 if(code==101u){return vec4f(.038,.042,.046,5.);}
 if(code==102u){return vec4f(.023,.027,.032,5.);}
 if(code==103u){return vec4f(.57,.172,.041,5.);}
 if(code>=78u){
  let enamel=crewEnamel[min(17u,code-78u)];
  return vec4f(mix(enamel,vec3f(.036,.042,.049),.27),5.);
 }
 if(code==67u){return vec4f(.014,.018,.025,7.);}
 if(code==68u){return vec4f(.043,.057,.074,5.);}
 if(code==69u){return vec4f(.389,.451,.486,1.);}
 if(code==70u){return vec4f(.66,.29,.068,1.);}
 if(code==71u){return vec4f(.001,.0015,.002,0.);}
 if(code==72u){return vec4f(.871,.738,.507,0.);}
 if(finish>.5){return vec4f(crewVesper[min(4u,u32(finish)-1u)],3.2);}
 if(code==73u){return vec4f(.044,.96,.27,3.);}
 if(code==74u){return vec4f(.96,.16,.59,3.);}
 if(code==75u){return vec4f(.065,.665,1.,3.);}
 if(code==76u){return vec4f(1.,.47,.095,3.);}
 return vec4f(.293,.164,.067,6.);
}
`;
