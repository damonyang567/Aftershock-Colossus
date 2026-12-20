// The front and Eighth Avenue return are cut with the shop. Register
// their actual trimmed spans, including the pieces clipped by the piers.
// Only a fold or course with all its material still present is fitted.
export function canvasPieces(node,x,z){
 const parts=[];
 for(const side of [false,true]){
  const roof=[],panels=[],skirt=[];
  const origin={x:side?x+1.125:x,z,side};
  for(const a of node.peek()){
   if((a[8]!==.094&&a[10]!==2)||(a[6]!==38&&a[6]!==39)||(a[5]>(z-3)*80)!==side)continue;
   // The shop faces -Z. In the return's frame, out is +X.
   const l=side?z-a[5]/80:x-a[3]/80,r=side?z-a[2]/80:x-a[0]/80;
   const k=side?a[0]/80-origin.x:z-a[5]/80,f=side?a[3]/80-origin.x:z-a[2]/80;
   if(f<4.31)roof.push({a,k,f});
   else if(k<4.49)panels.push({...origin,canvas:'fold',y:a[4]/80,l,r,m:a[6],stock:[a]});
   else skirt.push({a,u:(l+r)*.5});
  }
  panels.sort((a,b)=>a.l-b.l);
  if(!panels.length)continue;
  for(const {a,u} of skirt)panels.find(q=>u>=q.l&&u<q.r)?.stock.push(a);
  const first=panels[0],last=panels[panels.length-1];
  const stripes=[first.l];
  for(let i=0;i<panels.length;i++){
   const p=panels[i];
   p.edge=p===first?-1:p===last?1:0;
   p.panel=i;
   stripes.push(p.r);
   parts.push(p);
  }
  // Short chords through the pitched stock. Keep both faces and the
  // narrow end bindings. Each chord can fall away independently.
  for(const [k,f] of [[3.2,3.5],[3.5,3.9],[3.9,4.3]]){
   const stock=roof.filter(v=>v.k>=k-.001&&v.f<=f+.001).map(v=>v.a);
   parts.push({...origin,canvas:'fly',y:first.y,l:first.l,r:last.r,k,f,stock,stripes});
  }
 }
 return parts;
}

// Drop and offset at each join, measured down and out from the rail.
// The longer flight has a stretched middle and a shorter replacement
// at its far end. The cross-street cloth has one uninterrupted belly.
// Each join is shared by its two neighbours including at a colour change.
const frontPins=[
 [.224,.007],[.276,.002],[.307,.037],[.331,.018],[.389,.011],[.351,.047],[.409,.006],
 [.381,.031],[.339,.002],[.305,.021],[.344,.043],[.281,.006],[.268,.009],[.226,.021]
];
const sidePins=[
 [.246,.018],[.295,.011],[.378,.042],[.394,.018],[.407,.005],
 [.362,.045],[.336,.026],[.354,.008],[.292,.037],[.213,.002]
];
// Extra length, bias on the grain, belly and reverse fold. A positive
// bias keeps one shoulder taut while the opposite one hangs longer.
const frontPanels=[
 [.143,-.27,.051,-.026],[.062,.26,.019,.012],[.184,.14,.063,.031],[.077,-.19,-.012,-.018],
 [.109,-.31,.032,-.031],[.055,.15,.063,.014],[.16,.23,.047,-.026],[.09,.29,-.011,.018],
 [.142,-.19,.073,.038],[.049,-.27,.018,-.014],[.187,-.24,-.014,.024],[.082,.28,.045,-.019],
 [.104,.35,.072,.024]
];
const sidePanels=[
 [.156,.21,.037,.028],[.069,-.3,-.017,-.014],[.163,-.23,.076,-.036],[.05,.26,.022,.019],
 [.127,.34,.023,.046],[.083,-.32,.062,-.013],[.183,.13,.042,-.037],[.057,.24,-.016,.016],
 [.121,-.3,.074,.024]
];
const kingPins=[
 [.044,0],[.097,.006],[.125,.023],[.169,.015],[.138,-.005],[.086,.009],[.044,0],
 [.082,.005],[.106,.024],[.134,-.004],[.111,.018],[.087,.01],[.048,0]
];
const kingPanels=[
 [.148,-.22,.032,-.022],[.105,-.31,.066,.029],[.139,.18,.009,-.032],
 [.171,.27,.047,.034],[.093,-.26,-.009,.016],[.119,-.19,.038,-.037],
 [.154,.31,.014,.029],[.102,-.14,.069,-.017],[.168,-.25,.061,.039],
 [.131,.21,-.008,-.028],[.089,-.29,.024,-.013],[.174,.24,.062,.021]
];
function hang(pins,profiles,i,t){
 const [a,k]=pins[i],[b,f]=pins[i+1],[full,bias,belly,tuck]=profiles[i];
 const u=2*t-1,v=4*t*(1-t),arc=Math.sqrt(Math.max(0,v));
 // The bias moves the low point off the centre of a cut. A tucked
 // shoulder also changes the depth of the binding, not just its height.
 const drop=a+(b-a)*t+full*arc*(1+bias*u-.084*v)+.36*tuck*v*(1-4*u*u);
 const out=k+(f-k)*t+v*(belly+2.5*tuck*u);
 return [drop,out];
}
export function marketDrop(side,i,t){
 return side?hang(sidePins,sidePanels,i,t):hang(frontPins,frontPanels,i,t);
}
export function hemDrop(i,t){return hang(kingPins,kingPanels,i,t);}

// Tilt the normal with the cloth. Differentiating the depth at a fixed
// height removes the apparent tilt from the scallop's curved outline.
function pitch(sample,t,width){
 const l=Math.max(0,t-.002),r=Math.min(1,t+.002);
 const [a,z]=sample(l),[b,Z]=sample(r);
 const [drop,roll]=sample(t),up=roll/drop;
 const dx=(up*(b-a)-(Z-z))/((r-l)*width);
 return [drop,roll,Math.max(-1.15,Math.min(1.15,dx)),up];
}

export function canvasForm({canvas,side,k,f,l,r,m,edge,panel,stripes}){
 const points=[],faces=[];
 function point(u,v,d,a,b,c,tone=0){
  const scale=127/Math.hypot(a,b,c);
  const x=Math.round(scale*a),y=Math.round(scale*b),z=Math.round(scale*c);
  return points.push(side?[-d,v,u,-z,y,x,tone]:[u,v,d,x,y,z,tone])-1;
 }
 function strip(a,b,m){
  for(let i=1;i<a.length;i++)faces.push([a[i-1],a[i],b[i],b[i-1],m]);
 }
 if(canvas==='king'){
  // King Street has a stiff sign apron, then a short, freely hanging
  // skirt. Keep the gold binding and its underside on the same turn.
  const sample=t=>hemDrop(panel,t);
  let prev;
  for(let j=0;j<=6;j++){
   const t=.5-.5*Math.cos(j*Math.PI/6),u=t*r;
   const [drop,roll,fold,up]=pitch(sample,t,r);
   const hem=-drop+.025;
   const a=point(u,0,0,fold*.18,up*.26,1),b=point(u,hem,roll,fold,up-.087,1);
   // The edge is rounded under the seam. Blend both sides towards
   // the downward normal of the binding, including on a steep bias.
   const turn=Math.max(-.62,Math.min(.62,(sample(Math.max(0,t-.012))[0]-
    sample(Math.min(1,t+.012))[0])/(.024*r)));
   const c=point(u,-drop,roll+.005,.51*turn+.17*fold,-.62+.18*up,1);
   // Two separate bays meet above the centre bracket. Their outer
   // lips touch. Turn each lining in by half a cell so the end caps
   // close their own cloth without occupying the same plane.
   const bevel=panel===5&&j===6||panel===6&&!j;
   const inner=bevel?u-edge*.00625:u;
   const d=point(inner,-drop,roll-.024,.51*turn-.17*fold,-.63-.14*up,-1);
   const e=point(inner,0,-.03,-fold*.18,-up*.26,-1);
   if(prev){
    const [A,B,C,D,E]=prev;
    faces.push([A,B,b,a,60,3<<8],[B,C,c,b,39,5<<8],[C,D,d,c,39,5<<8],[D,E,e,d,60,3<<8]);
   }
   if(!j&&edge<0||j===6&&edge>0){
    const cap=(y,z,x=u)=>point(x,y,z,edge,0,bevel?-.21:0);
    const A=cap(0,0),E=cap(0,-.03,inner),B=cap(hem,roll);
    const C=cap(-drop,roll+.005),D=cap(-drop,roll-.024,inner);
    const lip=cap(hem,roll-.024-(roll+.006)*.025/drop,inner);
    faces.push(edge<0?[A,E,lip,B,60]:[A,B,lip,E,60],
     edge<0?[B,lip,D,C,39,5<<8]:[B,C,D,lip,39,5<<8]);
   }
   prev=[a,b,c,d,e];
  }
 }else if(canvas==='kingFly'){
  // A cable anchored at each return leaves the centre of the pitched
  // cloth slacker. Both sides share a station where the bays meet.
  function rail(t,under){
   const n=under?-1:1;
   return [0,.32,.69,1].map(u=>{
    const span=4*u*(1-u),sag=.009+span*(panel?.041:.056);
    const h=-.325*t-4*t*(1-t)*sag;
    const slope=(.325+4*(1-2*t)*sag)/1.05;
    const pull=4*(1-2*u)*(panel?.041:.056)*4*t*(1-t)/r;
    const tuck=under&&u===1-panel?(panel?1:-1)*.00625:0;
    return point(u*r+tuck,h-(under?.022:0),t*1.05,n*pull,n,n*slope);
   });
  }
  const a=rail(k,false),b=rail(f,false),c=rail(f,true),d=rail(k,true);
  strip(b,a,60);
  // Give the backing the same diagonal as its corresponding outer
  // quad so a deeply pitched panel still has uniform thickness.
  for(let i=1;i<d.length;i++)faces.push([c[i-1],d[i-1],d[i],c[i],60]);
  for(const face of faces)face[5]=6<<8;
  for(const i of [0,a.length-1]){
   const ends=(i?[a,b,c,d]:[a,d,c,b]).map(row=>{
    const [x,y,z]=points[row[i]];
    const mitre=i?panel===0:panel===1;
    return point(x,y,z,i?1:-1,mitre?-.28:0,mitre?-.086:0);
   });
   faces.push([...ends,60,6<<8]);
  }
 }else if(canvas==='fly'){
  // Striped outer cloth, continuous red lining. The stripe seams run
  // cleanly from the wall plate to the leading roll. Match the join
  // positions to the snapped cuttable panels, not the nominal pitch.
  const inner=side?[0,3,6,9]:[0,3,7,10,13];
  const cross=(depth,under)=>{
   const t=(depth-3.2)/1.1,j=under?-1:1;
   const stations=under?inner.map(i=>stripes[i]):stripes;
   return stations.map(u=>{
    const x=(u-l)/(r-l),span=4*x*(1-x),slack=side?.044:.064;
    const sag=.015+slack*span;
    const h=(1-t)*(.294-4*t*sag);
    const pull=16*t*(1-t)*slack*(1-2*x)/(r-l);
    const g=(.294+4*(1-2*t)*sag)/1.1;
    return point(u,h-(under?.024:0),depth,j*pull,j,j*g,under?38^19:0);
   });
  };
  const a=cross(k,false),b=cross(f,false),c=cross(f,true),d=cross(k,true);
  for(let j=1;j<a.length;j++)faces.push([b[j-1],b[j],a[j],a[j-1],j%2?38:39,0x680|(side?16:0)|(j-1)]);
  strip(d,c,38);
  if(k===3.2){
   const rear=h=>[l,r].map(x=>point(x,h,k,0,0,-1));
   strip(rear(.294),rear(.27),38);
  }
  for(const i of [0,1]){
   const caps=[a,b,c,d].map(row=>{
    const [x,y,z]=points[row[i?row.length-1:0]];
    return point(side?z:x,y,side?-x:z,i?1:-1,0,0);
   });
   if(!i)caps.reverse();
   faces.push([...caps,38]);
  }
 }else{
  // Cloth over the roll is tightest above the two outriggers. The
  // free edge bows between them. Follow the bias through the piping so
  // neither a colour change nor the inner return opens up a pinhole.
  const red=m===38,n=red&&!edge?5:4;
  // Pin the shoulder at both joins. A crease fans out from one pin
  // and eases into a counterfold at the hem. Keep the cuttable drop,
  // seam positions and end closures, including on a detached panel.
  const [,bias,,tuck]=(side?sidePanels:frontPanels)[panel];
  const sample=t=>{
   const [drop,roll]=marketDrop(side,panel,t);
   const x=2*t-1,v=4*t*(1-t);
   return [drop,roll+v*(.036*bias+.58*tuck*(1-4*x*x))];
  };
  const over=x=>{
   const u=x/(side?2.75:4.425);
   // The leading cable is high over the two arms. Slightly unequal
   // tension on either side of the splice lifts one shoulder.
   return (side?-.023:-.029)+u*u*(side?.052:.059)+.008*u+
    (1-u*u)*(.009+.016*Math.sin((side?4.8:6.1)*u+(side?.3:-.9)));
  };
  const atLeft=over(l),atRight=over(r);
  const seam=m^19;
  // Oxide red weathers to ochre across the exposed shoulder. On the
  // ecru panels the same runoff leaves a darker, warm backing near a
  // joint. The shadow side stays in the original dyelot.
  const faded=m^(red?9:8),lot=(panel*5+(side?1:4))%7;
  let prev;
  for(let i=0;i<=n;i++){
   const t=.5-.5*Math.cos(Math.PI*i/n),x=l+(r-l)*t;
   const [drop,roll,fold]=pitch(sample,t,r-l);
   const head=atLeft+(atRight-atLeft)*t,up=roll/(drop+head);
   const y=-drop,z=4.525+roll,ridge=i===0||i===n;
   const worn=up>.132||lot===3;
   const wear=ridge?seam|64:roll<.011?seam:worn?faded:0;
   const sun=lot<2?faded|64:lot===4||lot===6?faded:0;
   // Gather at the double seam. Let this pull die out along the
   // bias instead of putting the same highlight on every stripe.
   const lean=(1-2*t)*(ridge?.41:.094)+tuck*2.4;
   const top=point(x,head,4.525,fold*.32+lean,.19+up*.32+bias*.27,1,ridge?seam:sun);
   const back=point(x,-.047,4.496,-fold*.16,-.28,-1,seam|64);
   const bottom=point(x,y,z,-fold,-.14-up,-1,seam);
   const lip=point(x,y,z,fold,-.52+up*.37,1,red?0:wear);
   const skirt=red?point(x,y+.024,z-.024*up+(ridge?0:.008),fold,up-.064,1,wear):lip;
   if(prev){
    faces.push([top,prev.top,prev.skirt,skirt,m],[back,bottom,prev.bottom,prev.back,m]);
    // Follow the lining's diagonal around the lower turn. Reversing
    // this diagonal lets a steep tuck poke through the narrow welt.
    if(red)faces.push([prev.lip,lip,skirt,prev.skirt,39]);
   }
   prev={top,back,bottom,lip,skirt};
  }
  const rolled=(x,under)=>under?[point(x,-.024,4.3,0,-1,-.16,seam),point(x,-.047,4.496,0,-1,-.44,seam)]:
   [point(x,0,4.3,0,1,.17),point(x,over(x),4.525,0,1,.55-over(x)*3.)];
  const a=rolled(l,false),b=rolled(r,false),c=rolled(l,true),d=rolled(r,true);
  strip(a,b,m);strip(d,c,m);
  if(edge){
   const x=edge<0?l:r,[drop,roll]=sample(edge<0?0:1),y=-drop,z=4.525+roll;
   const cap=(h,w)=>point(x,h,w,edge,0,0,seam);
   const border=[cap(0,4.3),cap(over(x),4.525),cap(-.047,4.496),cap(-.024,4.3)];
   const tip=[border[2],border[1],cap(y+.024,z-.024*roll/(drop+over(x))),cap(y,z)];
   if(edge<0){border.reverse();[tip[1],tip[3]]=[tip[3],tip[1]];}
   faces.push([...border,m],[...tip,m]);
  }
  // The low five bits identify the return and the actual width of
  // the cut. The mark travels with the fitted faces, never the stock.
  for(const face of faces)face[5]=0x680|(side?16:0)|panel;
 }
 return {points,faces};
}

export function kingPieces(n,bay){
 const runs=n.peek(),parts=[];
 const sort=(i,j)=>i[0]-j[0]||j[1]-i[1];
 const hem=runs.filter(a=>a[6]===60&&a[10]===3||a[8]===.091).sort(sort);
 const roof=runs.filter(a=>a[6]===60&&a[10]===6).sort((i,j)=>i[2]-j[2]);
 if(hem.length!==36||roof.length!==12)return parts;
 const z=roof[11][5]/80+.05;
 for(let j=0;j<6;j++){
  const stock=hem.slice(6*j,6*j+6),x=stock[0][0]/80;
  parts.push({canvas:'king',stock,x,y:stock[0][4]/80,z,r:stock[5][3]/80-x,
   panel:bay*6+j,edge:j===0?-1:j===5?1:0});
 }
 const a=roof[0];
 for(let j=0;j<4;j++){
  parts.push({canvas:'kingFly',stock:roof.slice(3*j,3*j+3),x:a[0]/80,y:a[4]/80,z:a[2]/80,
   r:(a[3]-a[0])/80,k:j/4,f:(j+1)/4,panel:bay});
 }
 return parts;
}
