// The collision and cutting stock remains the pressed, 12.5 mm steel
// lattice. These are the continuous dies for the pieces that are whole.
// Units are metres, in the same unposed frame as pattern() in pressings.
const clamp=x=>Math.max(0,Math.min(1,x));
const soft=x=>{const v=clamp(x);return v*v*(3-2*v);};
const sq=x=>x*x,p4=x=>sq(sq(x));
const mix=(a,b,t)=>a+(b-a)*t;
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const scale=(a,m)=>[a[0]*m,a[1]*m,a[2]*m];
export function section(){
 const points=[],quads=[];
 function point(v,n){
  const k=127/Math.hypot(...n);
  return points.push([v[0],v[1],v[2],Math.round(n[0]*k),Math.round(n[1]*k),Math.round(n[2]*k)])-1;
 }
 function face(a,b,c,d,m,tag){
  const u=minus(points[c],points[a]),v=minus(points[d],points[b]);
  const n=cross(u,v),p=points[a];
  if(n[0]*p[3]+n[1]*p[4]+n[2]*p[5]<0){const t=b;b=d;d=t;}
  quads.push([a,b,c,d,m,tag]);
 }
 return {points,quads,point,face};
}
// A panel has a weather face, an inside and a folded edge, never
// internal walls between stations. A common point carries the same
// normal into every adjoining patch including across a material seam.
export function sheet(rows,inset,mark,material=null,opening=null,{rolled=false,liner=false,normal=null,wrap=false,well=null}={}){
 const q=section(),N=rows.length-1,M=rows[0].length-1;
 // Close the coarse inside against every point of the weather face.
 // A four-interval edge joins two intervals inside via three quads.
 // Preserve both narrow outer beads where the span has two extra cuts.
 liner=liner&&M>=8&&!(M&1)&&N>=4&&!material&&!opening;
 const margin=(M&2)>>1;
 const slots=liner?new Uint16Array((N+1)*(M+1)):null;
 const index=liner?(i,j)=>slots[i*(M+1)+j]:(i,j)=>2*(i*(M+1)+j);
 for(let i=0;i<=N;i++)for(let j=0;j<=M;j++){
  const p=rows[i][j];
  const u=minus(rows[Math.min(N,i+1)][j],rows[Math.max(0,i-1)][j]);
  const v=minus(rows[i][Math.min(M,j+1)],rows[i][Math.max(0,j-1)]);
  let n=cross(u,v);if(dot(n,inset)>0)n=scale(n,-1);
  if(normal)n=normal(p,i,j,n);
  const id=q.point(p,n);
  if(liner)slots[i*(M+1)+j]=id;
  // The inboard liner bridges the shallow swages in the outer door.
  // Keep the arch mouth, both end returns and the deep tail-lamp bend.
  if(!liner||i<2||i===N||!j||j===M||(j&1)===margin){
   // Carry the arch return behind the tyre. Taper it back into the
   // liner before the upper quarter. The original wheel and its
   // independently breakable suspension remain inside the tub.
   const inner=minus(p,scale(inset,-1));
   if(well&&well[i]&&j<6)inner[2]+=Math.sign(inset[2])*(j===0?.148:j===2?.061:.018);
   q.point(inner,scale(n,-1));
  }
 }
 // A rolled hem keeps its tangent across adjacent segments. Share
 // smooth stations, leaving a separate normal on each sharp corner.
 const folded=[];
 function fold(i,n){
  const prior=folded[i];
  if(prior!==undefined){
   const p=q.points[prior],k=127/Math.hypot(...n);
   if(!rolled){
    if(p[3]===Math.round(n[0]*k)&&p[4]===Math.round(n[1]*k)&&p[5]===Math.round(n[2]*k))return prior;
   }else if((p[3]*n[0]+p[4]*n[1]+p[5]*n[2])*k>13800){
    const a=p[3]+n[0]*k,b=p[4]+n[1]*k,c=p[5]+n[2]*k,r=127/Math.hypot(a,b,c);
    p[3]=Math.round(a*r);p[4]=Math.round(b*r);p[5]=Math.round(c*r);
    return prior;
   }
  }
  return folded[i]=q.point(q.points[i],n);
 }
 function hem(a,b,inside,tag,m,shoulder=false){
  const A=q.points[a],B=q.points[b];
  let n=cross(minus(A,B),inset);
  if(dot(n,minus(q.points[inside],A))>0)n=scale(n,-1);
  // A folded shoulder shares the tangent of the weather face on
  // its outer edge. Keep the inside of the fold a distinct plane.
  if(shoulder)q.face(fold(b+1,n),fold(a+1,n),a,b,m,tag);
  else q.face(fold(a,n),fold(b,n),fold(b+1,n),fold(a+1,n),m,tag);
 }
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  if(opening&&opening(i,j))continue;
  const a=index(i,j),b=index(i+1,j),c=index(i+1,j+1),d=index(i,j+1);
  const tag=typeof mark==='number'?mark:mark(i,j);
  const m=material?material(i,j):0;
  q.face(a,b,c,d,m,tag);
  // The rub strip ends on the weather face. Leave the inside one
  // continuous pressing so it can simplify across the trim edges.
  const backing=well?21:tag;
  if(!liner||!i||j<margin||j>=M-margin)q.face(a+1,d+1,c+1,b+1,m,backing);
  else if(i>1&&i<N-1){
   if((j&1)===margin)q.face(a+1,index(i,j+2)+1,index(i+1,j+2)+1,b+1,m,backing);
  }else if((j&3)===margin){
   // Carry all five edge points into the three across the liner.
   // Each endpoint belongs to exactly two faces, even after detaching.
   const edge=k=>index(i===1?1:N,j+k)+1,inner=k=>index(i===1?2:N-1,j+k)+1;
   q.face(edge(0),inner(0),inner(2),edge(1),m,backing);
   q.face(inner(2),edge(3),edge(2),edge(1),m,backing);
   q.face(edge(3),inner(2),inner(4),edge(4),m,backing);
  }
  if(!i||opening?.(i-1,j))hem(a,d,b,tag,m);
  if(i===N-1||opening?.(i+1,j))hem(b,c,a,tag,m);
  if(!j||opening?.(i,j-1))hem(a,b,d,tag,m,wrap);
  if(j===M-1||opening?.(i,j+1))hem(d,c,a,tag,m,!!normal);
 }
 return q;
}
function shoulder(c,x){
 return c.W-.124*clamp((x-c.nose+.647)/.647)**3-.127*clamp((c.tail+.681-x)/.681)**3;
}
function flank(c,x,y){
 return shoulder(c,x)-.029*sq((y-.55)/.467)-.031*clamp((.379-y)/.15)-.052*sq(clamp((y-.753)/(c.base-.723)));
}
// The mating edges of the lid and wing are sampled at different
// distances along the car. Use the same slope at their shared seam.
function flankNormal(c,[x,y,z]){
 const nose=clamp((x-c.nose+.647)/.647),tail=clamp((c.tail+.681-x)/.681);
 const rise=.266*(y-.55)+.104*clamp((y-.753)/(c.base-.723))/(c.base-.723);
 return [.575*nose*nose-.559*tail*tail,rise,Math.sign(z)];
}
function bez(a,b,c,d,t){
 const u=1-t;
 return a*u*u*u+3*t*u*(b*u+c*t)+d*t*t*t;
}
function deck(c,x,z){
 const a=clamp((x-c.hood)/(c.nose-c.hood)),b=clamp((c.back-x)/(c.back-c.tail));
 const h=c.base+.031-.058*a-.123*a*a+(.02+.047*clamp((-x-.47)*.81))*clamp(-x*1.9)-.038*b-.065*p4(b);
 const w=Math.abs(z)/c.W;
 // A low crown between the hinges and the folded leading edge.
 const rise=.036*a*(1-a)+.018*b*(1-b);
 return h+rise-.018*w*w-.039*p4(w);
}
function belt(c,x){
 const sill=Math.round(c.base*80)/80-.0125;
 const h=deck(c,x,shoulder(c,x)-.054)-.052;
 return mix(sill,h,soft(Math.max(x-c.hood+.057,c.back-x+.057)/.107));
}
// The last four stations share a cubic shoulder with the wing.
// Its inboard tangent comes from the bonnet, its outboard tangent
// from the quarter. Roll down into the side instead of flattening
// several rows into the last millimetre of the folded edge.
function lid(c,front,edge=null){
 const start=front?c.hood-.111:c.back+.115,end=front?c.nose:c.tail;
 const across=[0,.291,.556,.718,.76,.796];
 const turnOut=[.366,.676,.902,1],curve=[.276,.546,.796,1];
 const stops=front?[0,.098,.225,.374,.521,.653,.744,.826,.887,.932,.968,1]:
  [0,.107,.239,.424,.613,.768,.883,.95,1];
 const rows=stops.map(t=>{
  const x=mix(start,end,t),e=shoulder(c,x),turn=soft(Math.max(x-c.hood+.103,c.back-x+.103)/.103);
  const limit=mix(e-.071,flank(c,x,belt(c,x)),turn);
  const l=Math.min(c.W*.796,limit-.136);
  const point=index=>{
   const s=Math.sign(index),j=Math.abs(index);
   const a=j<=5?l*across[j]/.796:mix(l,limit,turnOut[j-6]);
   const k=a/(c.W-.086),arc=.025*k*k+.104*p4(k);
   const u=x+(front?-1:1)*Math.max(0,arc-(front?.016:.034))*soft((t-.74)/.26);
   const y=belt(c,u),lat=flank(c,u,y)-.001;
   const z0=Math.min(c.W*.796,lat-.136);
   if(j<=5){
    const z=mix(l,z0,turn)*across[j]/.796;
    return [u,deck(c,u,z),s*z];
   }
   const h0=deck(c,u,z0),w=z0/c.W,slope=(.036*w+.156*w*w*w)/c.W;
   const z1=lat,h1=y-.004,depth=.424*(z1-z0),drop=.59*(h0-h1);
   const g=flankNormal(c,[u,y,1])[1],v=curve[j-6];
   const z=bez(z0,z0+depth,z1-drop*g,z1,v);
   const h=bez(h0,h0-slope*depth,h1+drop,h1,v);
   return [u,mix(deck(c,u,a),h,turn),s*mix(a,z,turn)];
  };
  return Array.from({length:19},(_,j)=>point(j-9));
 });
 if(edge)edge.push(...rows[rows.length-1].slice(9));
 const normal=(p,i,j,n)=>i>0&&(j===0||j===18)?flankNormal(c,p):n;
 return sheet(rows,[0,-.023,0],front?2:3,null,null,{rolled:true,liner:true,normal,wrap:true});
}
function canopy(c){
 const half=(c.A-c.C)*.5+.054,mid=(c.A+c.C)*.5;
 const rows=[];
 for(const u of [-1,-.973,-.891,-.739,-.53,-.24,0,.24,.53,.739,.891,.973,1]){
  const w=c.W-.188-.092*p4(u);
  const row=[];
  for(const v of [-1,-.955,-.824,-.62,-.33,0,.33,.62,.824,.955,1]){
   const x=mid+u*half-Math.sign(u)*.043*sq(clamp((Math.abs(u)-.68)/.32))*sq(clamp((Math.abs(v)-.79)/.21));
   const z=w*v,a=(x-mid)/half,b=z/(c.W-.19);
   const p=.029*a*a+.038*p4(a),q=.031*b*b+.04*p4(b);
   // Give the crown a compound bow. Keep the glazing seat at both
   // headers and taper the roof down to its rolled drip edge.
   const arch=.011*(1-p4(a))*(1-p4(b));
   const edge=.008*sq(clamp((Math.abs(v)-.896)/.104))*(1-p4(u));
   row.push([x,c.roof-p-q+13.75*p*q+arch-edge,z]);
  }
  rows.push(row);
 }
 return sheet(rows,[0,-.024,0],4,null,null,{rolled:true,liner:true});
}
// The aperture is a semicircle in the wheel frame. Four concentric
// tracks curl its hem outwards and back. The next courses continue
// across the doors without a single vertical riser on the wheel well.
function bodySide(c,s){
 const rows=[],well=[];
 function column(at,angle=null,foot=false){
  const arch=angle!==null,ca=arch?Math.cos(angle):0,sa=arch?Math.sin(angle):0;
  const x=arch?at-(foot?.439:.414)*ca:at,toe=.024*sq(p4(ca));
  const hem=.223+.044*clamp((Math.abs(x)-.94)*2.1)+.045*Math.max(0,(x-c.nose+.381)/.381,(c.tail+.417-x)/.417);
  const row=[],tip=soft((x-c.nose+.32)/.282),tail=soft((c.tail+.262-x)/.243);
  function push(u,y,bulge){
   // The lower aprons turn in behind the sliding bumper returns.
   // Keep the upper quarter at the original lamp and lid stations.
   u-=tip*(.083+.053*soft((y-.439)/.10));
   u+=tail*(.134-.085*soft((y-.705)/.127));
   const tuck=.040*(tip+tail)*(1-soft((y-.493)/.093));
   const side=flank(c,u,y)+bulge-tuck;
   row.push([u,y,s*side]);
  }
  const radii=[.366,.376,.393,.414],roll=[.006,.013,.013,.003];
  for(let i=0;i<4;i++){
   const r=radii[i];
   // Carry the lip vertically down to the rocker before it rolls
   // under the wing. A diagonal chord here clips the opening short.
   if(foot)push(at-(r+[.003,.009,.017,.025][i])*ca,mix(hem,.357,i/3),roll[i]-.004);
   else if(arch)push(at-r*ca,.333+r*sa+toe*i/3,roll[i]);
   else push(x,mix(hem,.333,[0,.19,.58,1][i]),[-.006,-.001,.003,0][i]);
  }
  // The trim has a fixed height on the straight part of each wing.
  // Let its depth run out before lifting the stations over the arch.
  const lo=.333+.414*sa+toe;
  const bandDepth=.013*soft((Math.abs(x-(x>0?c.front:c.rear))-.38)/.078);
  const hi=belt(c,x-tip*.136+tail*.049);
  const blend=soft((lo-.407)/.078);
  for(const [t,level] of [[.16,.437],[.227,.461],[.316,.488],[.729,Math.min(.73,mix(.488,hi,.75))],[1,hi]]){
   const y=mix(level,mix(lo,hi,t),blend);
   const band=bandDepth*soft(1-Math.abs(y-.461)/.04);
   const roll=.0045*soft(1-Math.abs(y-.718)/.055)*(1-soft((t-.72)/.28));
   push(x,y,band+roll);
  }
  rows.push(row);well.push(arch);
 }
 function arch(a){
  column(a,0,true);
  for(let i=0;i<=22;i++)column(a,Math.PI*i/22);
  column(a,Math.PI,true);
 }
 for(const x of [c.tail+.019,c.tail+.089,c.tail+.206,c.tail+.361,c.rear-.504])column(x);
 arch(c.rear);
 for(const x of [c.rear+.472,-.892,.735,c.front-.471])column(x);
 arch(c.front);
 for(const x of [c.front+.492,c.nose-.357,c.nose-.252,c.nose-.146,c.nose-.038])column(x);
 return sheet(rows,[0,0,-s*.024],(i,j)=>{
  const p=rows[i][j],q=rows[i+1][j+1],x=.5*(p[0]+q[0]);
  const y=.5*(p[1]+q[1]),a=x>0?c.front:c.rear;
  return Math.abs(y-.461)<.031&&Math.abs(x-a)>.366?22:Math.abs(x-a)<.439||x>c.nose-.647||x<c.tail+.681?21:1;
 },null,null,{rolled:true,liner:true,well,normal:(p,i,j,n)=>j===8?flankNormal(c,p):n});
}
// Turn the tread, shoulder, bead, wheel dish and hub about the actual
// axle. The two low shoulders spread into a short flat contact patch.
// The spindle is separate stock and never belongs to the casting.
export function wheel(c,axle,s,dark,spokes=5,street=false){
 const q=section();
 function point(x,y,z,nx,ny,nz){
  return q.point([axle+x,.327+y,s*(c.W-.113+z)],[nx,ny,s*nz]);
 }
 function lathe(n,profile,material,cap=false,back=material,front=material){
  const rings=[],rubber=material===37;
  for(const [r,z,nr,nz] of profile){
   const row=[];
   for(let i=0;i<n;i++){
    const t=2*Math.PI*i/n,a=Math.cos(t),b=Math.sin(t);
    const load=rubber?soft((r-.245)/.074)*soft((-r*b-.18)/.138):0;
    const squash=Math.max(-.327,r*b-(street?.0075:.00665)*load);
    row.push(point(r*a,squash,z+Math.sign(z)*.006*load,nr*a,nr*b,nz));
   }
   rings.push(row);
  }
  for(let j=0;j<rings.length-(cap?1:0);j++){
   const a=rings[j],b=rings[(j+1)%rings.length];
   for(let i=0;i<n;i++){
    const k=(i+1)%n;
    q.face(a[i],a[k],b[k],b[i],material,rubber?12:28);
   }
  }
  if(cap)for(const j of [0,rings.length-1]){
   const r=rings[j].map(i=>q.point(q.points[i],[0,0,j?s:-s]));
   for(let i=1;i<n-2;i+=2)q.face(r[0],r[i],r[i+1],r[i+2],j?front:back,28);
  }
 }
 // The contact patch spreads under the two shoulders. The pressure
 // moves only the rubber, not the tread radius or the axle. Seat the
 // inner bead directly in the flange instead of inside the wheel.
 // Spend the buried brake-side samples on the silhouette. Keep the
 // loaded radius and the hollow bead where it meets the steel rim.
 lathe(street?40:32,street?[
  [.195,-.107,-.41,-1],[.318,-.103,.54,-.84],
  [.327,-.075,1,0],[.327,.073,1,0],[.319,.091,.716,.698],
  [.291,.113,.12,1],[.195,.107,-.24,1]
 ]:[
  [.195,-.107,-.65,-1],[.288,-.111,.16,-1],[.318,-.089,.85,-.54],
  [.327,-.063,1,0],[.327,.066,1,0],[.318,.094,.77,.64],
  [.295,.108,.3,1],[.248,.114,-.09,1],[.202,.11,-.26,1],[.195,.092,-1,0]
 ],37);
 const metal=dark?56:54;
 // The uninterrupted pressed dish encloses the brake. Revolve its
 // outside and the cap in a single pass without the buried rotor,
 // inner rim return and hub wall that used to occupy the same space.
 if(street&&dark){
  lathe(32,[[.199,-.069,1,-.3],[.199,.104,.95,.3],[.193,.118,.24,1],
   [.176,.112,-.47,.89],[.149,.091,-.12,1],[.085,.112,.27,1],
   [.069,.126,.75,.66],[.059,.135,.36,1]],56,true,11);
  return q;
 }
 // The brake face closes the inside of the open alloy rim. Keep the
 // slots between the five spokes open, including on a detached wheel.
 if(street){
  lathe(28,[[.199,-.069,1,-.3],[.199,.104,.95,.3],[.193,.118,.24,1],
   [.177,.113,-.47,.89],[.168,.066,-1,.13]],54,true,11,11);
 }else{
  lathe(28,[[.169,-.069,-1,-.4],[.199,-.069,1,-.3],[.199,.104,.95,.3],[.193,.118,.24,1],[.177,.113,-.47,.89],[.168,.096,-1,.13]],metal);
  lathe(20,[[.17,-.025,1,0],[.17,.066,1,0]],11,true);
 }
 if(dark){
  lathe(24,[[.07,.065,-.7,-1],[.171,.065,.7,-1],[.171,.104,.15,1],[.148,.09,-.12,1],[.085,.112,.2,1],[.067,.121,-.55,.87]],56);
 }else{
  // Open slots leave the brake visible behind the five cast spokes.
  for(let i=0;i<spokes;i++){
   const angle=(i+.25)*2*Math.PI/spokes,a=Math.cos(angle),b=Math.sin(angle);
   const vertex=(r,w,z)=>[axle+r*a-w*b,.327+r*b+w*a,s*(c.W-.113+z)];
   const p=[];
   for(const z of [.067,.118])for(const [r,w] of [[.05,-.027],[.177,-.018],[.177,.018],[.05,.027]])p.push(vertex(r,w,z));
   // The four soft edges of each cast spoke share a fillet normal.
   const rim=street?p.map((v,i)=>{
    const radial=((i+1)&2)?.23:-.23,across=(i&2)?.31:-.31;
    return q.point(v,[radial*a-across*b,radial*b+across*a,s*(i<4?-1:1)]);
   }):null;
   for(const [i,j,k,l] of [[0,1,2,3],[7,6,5,4],[0,4,5,1],[1,5,6,2],[2,6,7,3],[3,7,4,0]]){
    if(rim){q.face(rim[i],rim[j],rim[k],rim[l],54,28);continue;}
    let n=cross(minus(p[k],p[i]),minus(p[l],p[j]));
    if(s>0)n=scale(n,-1);
    q.face(q.point(p[i],n),q.point(p[j],n),q.point(p[k],n),q.point(p[l],n),54,28);
   }
  }
 }
 lathe(16,[[.071,.076,1,0],[.071,.123,1,.09],[.059,.135,.36,1]],metal,true);
 return q;
}
// Sweep one closed, demountable pressing. The section travels from one
// cut end to the other and the normals turn with the actual bend, even
// where the skin changes from rubber to polished metal or clear lens.
function casing(rows,sign,finish,cap,rolled=false){
 const q=section(),N=rows.length-1,M=rows[0].length;
 const indices=rows.map((row,i)=>row.map((p,j)=>{
  const across=minus(rows[Math.min(i+1,N)][j],rows[Math.max(i-1,0)][j]);
  const u=minus(p,row[(j+M-1)%M]),v=minus(row[(j+1)%M],p);
  const along=minus(scale(u,1/Math.hypot(...u)),scale(v,-1/Math.hypot(...v)));
  return q.point(p,scale(cross(along,across),sign));
 }));
 for(let i=0;i<N;i++)for(let j=0;j<M;j++){
  const a=indices[i],b=indices[i+1],k=(j+1)%M;
  const [m,tag]=finish(i,j);
  q.face(a[j],a[k],b[k],b[j],m,tag);
 }
 for(const i of [0,N]){
  const row=rows[i],p=row[0],normal=cross(minus(row[1],p),minus(row[M-1],p));
  // Where a bumper returns to the wing, the end is a rolled lip.
  // Share its points across the end so the highlight turns with it.
  const n=scale(normal,sign*(i===0?-1:1)),edge=rolled?indices[i]:row.map(p=>q.point(p,n));
  const mid=q.point(row.reduce((a,p)=>a.map((x,k)=>x+p[k]/M),[0,0,0]),n);
  for(let j=0;j<M;j+=2)q.face(mid,edge[j],edge[j+1],edge[(j+2)%M],...cap(j));
 }
 return q;
}
// A common frontal curve locates the lens heel, the headlight bucket
// and the absorber. The turn signal continues round the outer corner
// onto the wing. The last two cuts are nearly longitudinal.
function noseBend(c,z){
 const t=z/(c.W-.086);
 return .025*t*t+.104*p4(t);
}
function lens(c,s){
 const cab=c.nose>2.46,start=cab?.446:c.C< -1.2?.326:.393;
 const split=c.W-(cab?.225:.196),L=c.W-.086,span=split-start;
 const f=flank(c,c.nose-.174,.649);
 // The clear cover rises over both lamp cups, with a shallow saddle
 // at the divider. The amber prism has a separately rolled shoulder.
 const stations=[[start-.014,-.012],[start-.005,.001],[start+.011,.009],
  [start+.221*span,.013],[start+.439*span,.009],[start+.716*span,.014],
  [split-.009,.009],[split,.003],[split+.013,.019],[L-.054,.022],
  [L-.021,.011],[L+.003,-.006],[f-.007,-.029],[f-.002,-.042]];
 const rows=stations.map(([z,bow])=>{
  const edge=z/L,t=clamp((z-c.W+.147)/.069),b=clamp((z-c.W+.193)/.109);
  const low=(cab?.5505:.539)+.014*edge+.021*t*t;
  const high=c.base-(cab?.1665:.153)-.033*edge*edge-.026*b*b;
  const corner=soft((z-L+.056)/.083);
  // Recede into the surround at the grille heel. Let the outside
  // radius run across the amber prism and return under the wing.
  const heel=sq(clamp((start+.042-z)/.056));
  const tip=sq(clamp((z-L+.041)/(f-L+.039)));
  const lo=mix(low-.004,.577,corner)+.022*heel+.018*tip;
  const hi=mix(high+.002,c.base-.216,corner)-.013*heel-.031*tip;
  const x=c.nose+.05-noseBend(c,z)+bow;
  const angle=corner*1.16,dx=Math.cos(angle),dz=Math.sin(angle);
  const p=(d,y)=>[x+d*dx,y,s*(z+d*dz)];
  return [p(-.041,lo+.004),p(-.009,lo),p(.001,lo+.008),
   p(.006,lo+.021),p(.008,mix(lo,hi,.48)),p(.001,hi-.022),
   p(-.005,hi-.008),p(-.014,hi),p(-.04,hi-.004),p(-.056,mix(lo,hi,.5))];
 });
 const black=[56,10],bright=[54,10],clear=[50,7],amber=[23,8];
 return casing(rows,s,(i,j)=>{
  if(!i||i===rows.length-2||j===0||j>=7)return black;
  if(j===1||j===6)return bright;
  return i>=7?amber:clear;
 },()=>black);
}
// The painted cross-panel ends behind the lens return. Its lower lip
// sits in the bumper shelf and the top slips under the hood pressing.
function carrier(c){
 const cab=c.nose>2.46,L=c.W-.086;
 const glass=cab?.432:c.C< -1.2?.319:.394;
 const f=flank(c,c.nose-.174,.649);
 const half=[0,glass*.76,glass,L*.632,L*.776,L*.86,L-.058,L-.027,L-.005,L+.009,f-.003];
 const stations=[...half.slice(1).reverse().map(z=>-z),...half];
 const rows=stations.map(z=>{
  const v=Math.abs(z),corner=soft((v-L+.047)/.085),arc=noseBend(c,v);
  const middle=1-soft((v-glass+.016)/.033);
  const wing=soft((v-L-.009)/.022);
  const x=c.nose-arc+.023-(cab?.011:.019)*middle-.033*wing;
  const h=mix(c.base-.146-.033*sq(v/L),c.base-.202,corner);
  const p=(dx,y,dz=0)=>{
   const edge=flank(c,c.nose-.174,y)+.001+.38*dz;
   return [x+dx,y,Math.sign(z)*mix(v+dz*corner,edge,wing)];
  };
  return [p(-.151,.528,-.039),p(-.032,.521,-.007),p(.003,.55),
   p(.004,.569),p(.003,h-.032),p(-.005,h-.012,-.004),
   p(-.023,h-.006,-.009),p(-.139,h-.012,-.032)];
 });
 const enamel=[0,6];
 return casing(rows,1,()=>enamel,()=>enamel);
}
function duct(c,s){
 const rows=[.175,.185,.409,.591,.637,.673].map(z=>{
  const e=.055*clamp((z-.61)*18),x=c.nose+.108-noseBend(c,z);
  const lo=.281+e,hi=.369-.45*e;
  const p=(d,t)=>[x+d,mix(lo,hi,t),s*z];
  return [p(-.032,.03),p(-.009,0),p(-.001,.119),p(0,.865),p(-.008,1),p(-.032,.95)];
 });
 const trim=[c.nose>2.46?56:37,15];
 return casing(rows,s,()=>trim,()=>trim);
}
// One closed bumper cover from wheel side to wheel side. The middle
// follows the same fourth-order die as the intact lamp and intake
// buckets. Cubic end sections turn both the paint and lower air dam
// onto the quarter. Each end keeps its own original cutting stock.
function bumper(c,front){
 const dir=front?1:-1,end=front?c.nose:c.tail;
 const H=front?.542:.599,L=c.W-.086,K=front?1:.943;
 // Projection and height through the rolled cross section. The black
 // lower return starts at the back and ends at the paint break.
 const profile=[[-.079,.232],[-.018,.211],[.009,.218],[.027,.241],
  [.071,.309],[.089,.358],[.088,.383],[.096,.411],
  [.103,H-.061],[.102,H-.031],[.091,H-.011],[.063,H+.006],
  [-.064,H+.007],[-.094,.319]];
 // Match the slope on both sides of the corner. Space cuts densely
 // where the silhouette turns fastest, and taper the lower returns.
 const corner=.738;
 const stops=[0,.252,.461,.639,corner,...[.132,.205,.395,.514,.671,.789,.966,1].map(t=>mix(corner,1,t))];
 const around=[...stops.slice(1).reverse().map(t=>-t),...stops];
 const arc=u=>K*(.025*u*u+.104*p4(u));
 const rows=around.map(station=>profile.map(([d,h])=>{
  const v=Math.abs(station);
  const y=h+.026*sq(v)*(1-soft((h-.235)/.10));
  let x=d-arc(v),z=v*L;
  if(v>corner){
   const t=(v-corner)/(1-corner),start=d-arc(corner);
   // The top of the cover sweeps back into the quarter. Start the
   // return on the wing side of the rolled hem to hide its cut end.
   const X=(front?-.287:-.261)+.097*(.45-y);
   const belt=.011*soft(1-Math.abs(y-.461)/.04);
   const tip=flank(c,end+dir*X,y)+belt-.007+.216*(d-.096);
   const slope=K*(.05*corner+.416*corner**3)/L;
   const span=front?.647:.681;
   const turn=3*(front?.124:.127)*sq(1+X/span)/span;
   const lead=front?.155:.146;
   const w=t+1.595*(.103-d)*t*(1-t);
   x=bez(start,start-lead*slope,X+.12,X,w);
   z=bez(corner*L,corner*L+lead,tip-.12*turn,tip,w);
  }
  return [end+dir*x,y,Math.sign(station)*z];
 }));
 const lower=[56,25],paint=[0,5];
 return casing(rows,dir,(_,j)=>j<3?lower:paint,j=>j<2?lower:paint,true);
}
// Keep the reversing window between the two stop-light prisms. The
// ten stations carry one seal from the trunk cut, over the shoulder,
// and back into the quarter. The lens stands proud of its carrier.
function tailStart(c){
 return c.nose>2.46?.503:c.C< -1.2?.511:.45;
}
function tailLens(c,s){
 const left=tailStart(c),L=c.W-.086;
 const stations=[[left+.003,-.014],[left+.014,-.004],[left+.048,.001],
  [left+.083,.003],[left+.126,.004],[L-.135,.005],[L-.082,.004],
  [L-.041,.001],[L-.014,-.007],[L+.006,-.023],[L+.019,-.051]];
 const rows=stations.map(([z,bow])=>{
  const v=z/L;
  const h=1-.74*sq(1-clamp((z-left)/.127))-.69*sq(clamp((z-L+.061)/.08));
  const height=(.22-.046*v)*h;
  const lo=.636+.014*v-.028*soft((z-left)/.138)+.016*(1-h);
  const x=c.tail+.943*noseBend(c,z);
  const p=(d,t)=>[x-d-bow,lo+t*height,s*z];
  // Form the clear reversing light into the ruby cover. Its ends
  // taper around the fillet instead of slicing across both prisms.
  const band=soft((z-left-.027)/.061)*soft((L+.002-z)/.073);
  return [p(-.007,.005),p(.013,-.051),p(.03,-.005),p(.041,.084),
   p(.05,.371-.037*band),p(.052,.553+.037*band),p(.043,.91),p(.032,1.002),
   p(.011,1.051),p(-.007,.99)];
 });
 const seal=[56,10],ruby=[52,11],clear=[22,27];
 return casing(rows,-s,(i,j)=>{
  if(!i||i===rows.length-2||j<2||j>=7)return seal;
  return j===4&&i>=2&&i<8?clear:ruby;
 },()=>seal);
}
// The trunk has a shallow number recess and a continuous pull strip.
// The original separately cut plate sits on the pad. The rolled top
// laps under the lid, and the side returns tuck under both lamps.
function rearPanel(c,rim){
 const L=c.W-.086,left=tailStart(c);
 // Sample the tight closing radius just before the side return.
 const half=[0,.248,.271,left,rim[3][2],rim[6][2],rim[8][2],rim[9][2],L+.027];
 const stations=[...half.slice(1).reverse().map(z=>-z),...half];
 const rows=stations.map(z=>{
  const q=Math.abs(z),turn=soft((q-L+.068)/.095);
  const pad=1-soft((q-.248)/.023),x=c.tail+.943*noseBend(c,q)+.028*turn;
  // Fit the top fold to the actual trailing contour. At the estate
  // shoulder, the short steep deck rises over 45 mm above a simple
  // extrapolation of the stamped steel under the lamps.
  let j=1;while(j<rim.length-1&&rim[j][2]<q)j++;
  const a=rim[j-1],b=rim[j],t=clamp((q-a[2])/(b[2]-a[2]));
  const h=mix(a[1],b[1],t)-.01;
  const lip=mix(a[0],b[0],t)+.006;
  const p=(d,y)=>[x-d,y,z];
  const edge=Math.min(h-.041,.81);
  return [p(-.071,.577),p(.002,.579),p(.009,.616),p(.012+.008*pad,.633),
   p(.011+.009*pad,edge),p(.008+.01*(1-soft((q-left)/.06)),edge+.021),[mix(lip,x-.002,turn),h,z],p(-.061,h+.002)];
 });
 const paint=[0,24],pad=[56,24],trim=[c.nose>2.46?56:54,10];
 return casing(rows,-1,(i,j)=>{
  const z=Math.abs(stations[i]+stations[i+1])*.5;
  if(j===3&&z<.261)return pad;
  return j===4&&z<left?trim:paint;
 },()=>paint);
}
// Pierced taxi surround. The rear return, shoulder, bright roll and
// recessed grille share one contour. A cut anywhere through this
// casting releases the original individually severable steel strips.
function intake(c){
 const q=section(),half=[[0,.541,.788],[.181,.541,.786],[.315,.542,.781],
  [.374,.553,.776],[.413,.584,.766],[.431,.631,.728]];
 const bottom=[...half.slice(1).reverse().map(([z,a,b])=>[-z,a,b]),...half];
 const seam=[...bottom.map(([z,y])=>[z,y]),...bottom.slice().reverse().map(([z,,y])=>[z,y])];
 const N=seam.length,M=N/2;
 const path=seam.map(([z,y],i)=>{
  const tangent=a=>{const p=seam[(i+a+N)%N],u=a*(p[0]-z),v=a*(p[1]-y);
   const k=1/Math.hypot(u,v);return [-u*k,v*k];};
  const a=tangent(-1),b=tangent(1),h=a[0]+b[0],v=a[1]+b[1],k=1/Math.hypot(h,v);
  const ny=h*k,nz=v*k;
  // Inset, projection above the press and outward slope of each roll.
  return [[.004,.012,-.73,.69],[0,.086,.45,.91],[.011,.101,.96,.12],[.024,.069,.43,-.89]].map(([d,x,forward,rim])=>{
   const u=y-d*ny,w=z-d*nz,t=w/(c.W-.086);
   const bend=.025*t*t+.104*p4(t),rake=x<.019?0:.163;
   return q.point([c.nose+x-bend-rake*(u-.536),u,w],
    [forward,rake*forward+rim*ny,forward*(.05*t+.416*t**3)/(c.W-.086)+rim*nz]);
  });
 });
 for(let i=0;i<N;i++){
  const a=path[i],b=path[(i+1)%N];
  for(let j=0;j<3;j++)q.face(a[j],b[j],b[j+1],a[j+1],54,9);
 }
 for(let i=0;i<M-1;i++)for(const j of [0,3]){
  q.face(path[i][j],path[i+1][j],path[N-2-i][j],path[N-1-i][j],56,9);
 }
 return q;
}
// A painted pillar rolls into a bright reveal and a recessed black
// gasket. Sweep the section on the same die as the breakable laminate.
// Each side, including both rails, comes off its own cutting stock.
function doorFrame(c,s){
 const q=section(),wagon=c.C< -1.2,sill=Math.round(c.base*80)/80;
 const span=c.cap-sill;
 const waist=t=>c.W-.096-t*(.12+.046*t);
 const glass=(t,d)=>d>0?mix(c.hood,c.A,t)+.051*t*(1-t)-.048*sq(clamp((t-.849)/.151)):
  mix(c.back,c.C,t)-.076*t*(1-t)+.048*sq(clamp((t-.849)/.151));
 const roof=(x,z)=>{
  const a=(2*x-c.A-c.C)/(c.A-c.C+.108),b=z/(c.W-.19);
  const p=.029*a*a+.038*p4(a),q=.031*b*b+.04*p4(b);
  return c.roof-p-q+13.75*p*q;
 };
 const quarter=t=>(wagon?.138:.21)+(c.C-c.back)*.05*(1-t);
 // The two caps point along the sweep. All intermediate sections share
 // vertices, keeping the curve continuous across the material change.
 function sweep(rows,materials,tag,axis){
  const M=materials.length,N=rows.length-1;
  const centre=row=>row.reduce((a,p)=>a.map((x,k)=>x+p[k]/M),[0,0,0]);
  const first=centre(rows[0]);let turn=1;
  const indices=rows.map((row,i)=>row.map((p,j)=>{
   const along=minus(rows[Math.min(i+1,N)][j],rows[Math.max(i-1,0)][j]);
   const a=minus(p,row[(j+M-1)%M]),b=minus(row[(j+1)%M],p);
   const across=minus(scale(a,1/Math.hypot(...a)),scale(b,-1/Math.hypot(...b)));
   const n=cross(along,across);
   if(!i&&!j&&dot(n,minus(p,first))<0)turn=-1;
   return q.point(p,scale(n,turn));
  }));
  for(let i=0;i<N;i++)for(let j=0;j<M;j++){
   const a=indices[i],b=indices[i+1],k=(j+1)%M,m=materials[j];
   q.face(a[j],b[j],b[k],a[k],m,m===54?18:tag);
  }
  for(const i of [0,N]){
   const n=[0,0,0];n[axis]=i?1:-1;
   const row=rows[i],edge=row.map(p=>q.point(p,n)),mid=q.point(centre(row),n);
   for(let j=0;j<M;j+=2)q.face(mid,edge[j],edge[j+1],edge[(j+2)%M],37,18);
  }
 }
 // Taper the outer posts at the windscreen, round the window corners
 // under the header and leave a triangular sail behind the door mirror.
 for(const d of [-1,1]){
  const rows=[-.027,.081,.275,.55,.793,.862,.926,.971,1].map(t=>{
   const w=waist(t),x=glass(t,d);
   const lift=Math.min(.024,Math.max(0,roof(x-d*.026,w-.028)-.014-c.cap));
   const y=sill+span*t+(lift+.002)*soft((t-.85)/.15);
   const turn=sq(clamp((t-.79)/.21)),foot=sq(clamp((.296-t)/.296));
   const edge=(d>0?.092:quarter(t))+.058*turn+.017*foot;
   const sail=d>0?.137*foot:0;
   return [[.055,-.047],[.024,-.041],[.009,-.02],[.013,.007],
    [.033,.026],[edge-.006,.033],[edge+.006,.03],[edge+.017+.45*sail,.022],
    [edge+.052+sail,.009],[edge+.048+sail,-.028]].map(([u,v])=>{
    const a=x-d*u;
    const h=glass(1,d)-d*u,f=(2*h-c.A-c.C)/(c.A-c.C+.108);
    const tuck=Math.max(0,.092*p4(f)+v-.067)*soft((t-.74)/.26);
    const z=w+v-tuck;
    return [a,t>.94?Math.min(y,roof(a,z)-.003):y,s*z];
   });
  });
  sweep(rows,[37,37,0,0,0,54,37,37,37,37],d>0?19:20,1);
 }
 for(const extra of wagon?[false,true]:[false]){
  const rows=[0,.131,.51,.822,.946,1].map(t=>{
   const x=extra?-1.1775:-.151-.049*t,y=sill+span*t-.015*(1-soft(t/.131));
   const w=waist(t),roll=.018*sq(clamp((t-.809)/.191));
   return [[.052+roll,.008],[.041+roll,.022],[.031+roll,.031],
    [-.031-roll,.031],[-.041-roll,.022],[-.052-roll,.008],
    [-.052-roll,-.023],[.052+roll,-.023]].map(([u,v])=>[x+u,y,s*(w+v)]);
  });
  sweep(rows,[37,54,extra?56:0,54,37,37,37,37],18,1);
 }
 const upper=[0,.098,.261,.533,.752,.904,1].map(t=>{
  const x=mix(c.C+.103,c.A-.084,t);
  const f=(2*x-c.A-c.C)/(c.A-c.C+.108);
  const tip=.092*p4(f),w=waist(1);
  return [[-.033,-.012],[-.031,.019],[-.023,.034],[-.015,.043],
   [-.008,.061-tip*.7],[.003,.069-tip],[.005,-.016],[-.017,-.024]]
   .map(([h,d])=>[x,c.cap+h,s*(w+d)]);
 });
 sweep(upper,[37,37,54,0,0,0,37,37],4,0);
 const lower=[c.back+quarter(0)-.033,c.hood-.119].map(x=>
  [[-.014,-.014],[-.014,.043],[-.006,.05],[.01,.041],[.025,.024],[.029,.008],[.029,-.017],[0,-.019]]
   .map(([h,d])=>[x,sill+h,s*(waist(0)+d)]));
 sweep(lower,[37,37,54,54,37,37,37,37],18,0);
 return q;
}
// Keep the reusable dies flat. The modeller's small per-face arrays are
// temporary. The same die fits all four street directions, so turn its
// normals just once. The high byte carries the dominant face direction.
function direction(x,y,z){
 const axis=Math.abs(y)>=Math.max(Math.abs(x),Math.abs(z))?1:Math.abs(x)>Math.abs(z)?0:2;
 const face=axis*2+((axis===0?x:axis===1?y:z)>0?1:0);
 return (x&255)|((y&255)<<8)|((z&255)<<16)|(face<<24);
}
export function compact(shape){
 const size=shape.points.length,points=new Float64Array(size*3),quads=new Uint32Array(shape.quads.length*4);
 const normal=Array.from({length:4},()=>new Uint32Array(size));
 const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
 for(let i=0;i<size;i++){
  const p=shape.points[i],x=p[3],y=p[4],z=p[5];
  for(let j=0;j<3;j++){
   points[i*3+j]=p[j];lo[j]=Math.min(lo[j],p[j]);hi[j]=Math.max(hi[j],p[j]);
  }
  normal[0][i]=direction(x,y,z);normal[1][i]=direction(z,y,-x);
  normal[2][i]=direction(-x,y,-z);normal[3][i]=direction(-z,y,x);
 }
 for(let i=0;i<shape.quads.length;i++){
  const p=shape.quads[i],k=i*4;
  quads[k]=p[0];quads[k+1]=p[1]|(p[4]<<20);quads[k+2]=p[2]|(p[5]<<20);quads[k+3]=p[3]|0x60000000;
 }
 return {points,normal,quads,lo,hi};
}
export function saloonShapes(c,dark,templates){
 const key=c.nose+(dark?1:0);
 let shapes=templates.get(key);
 if(!shapes){
  // Steel and alloy wheels fit the same body. The colour and transform
  // belong to the vehicle when packed, never to its shared template.
  const other=templates.get(c.nose+(dark?0:1));
  if(other){
   shapes=other.slice();let at=5;
   for(const x of [c.rear,c.front])for(const s of [-1,1])shapes[at++]=compact(wheel(c,x,s,dark,5,true));
   templates.set(key,shapes);return shapes;
  }
  const rim=[];
  shapes=[lid(c,true),lid(c,false,rim),canopy(c),bodySide(c,-1),bodySide(c,1)];
  for(const x of [c.rear,c.front])for(const s of [-1,1])shapes.push(wheel(c,x,s,dark,5,true));
  shapes.push(bumper(c,true),bumper(c,false));
  if(c.nose>2.46)shapes.push(intake(c));
  shapes[12]=doorFrame(c,-1);shapes[13]=doorFrame(c,1);
  shapes.push(lens(c,-1),lens(c,1),carrier(c),duct(c,-1),duct(c,1));
  shapes.push(tailLens(c,-1),tailLens(c,1),rearPanel(c,rim));
  shapes=shapes.map(compact);templates.set(key,shapes);
 }
 return shapes;
}
