import {norm,cubeRoot,sine,cosine} from './scalar.js';
// Trunks fork above pedestrian clearance. Each limb has a continuously
// connected woody core and clusters of leaf-bearing twigs. When hit, a
// crown follows its own nearest surviving branch and can fall as one.
import {pen,cylinder} from './kit.js';
import {sequence,hash} from './matter.js';
export {limbs} from './limbs.js';
export function tree(s,x,z,seed,size=1,wall=0,leader=1.036+.154*sine(seed*.227),pruned=false){
 const r=sequence(seed*71279),draw=pen(x,.15,z);
 // A crown trained beside a wall grows toward the street. Bend
 // branch endpoints before sampling, retaining full twig thickness.
 const curb=u=>wall*u>.6?wall*(.6+.24*(1-1/(1+(wall*u-.6)/.24))):u;
 const joints=(a,b)=>Math.max(3,Math.ceil(norm(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.094));
 const branch=(from,to,r0,r1,kink=0,lift=-Math.abs(kink)*.4,sites=null,steps=0)=>{
  const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2];
  const n=steps||joints(from,to);
  let u=from[0],v=from[1],w=from[2];
  for(let j=1;j<=n;j++){
   const t=j/n,arc=sine(t*3.1416),bend=arc*kink,rad=r0+(r1-r0)*t;
   const a=from[0]+dx*t+dz*bend,b=from[1]+dy*t+lift*arc,c=from[2]+dz*t-dx*bend;
   const run=draw(Math.min(u,a)-rad,Math.min(v,b)-rad*.31,Math.min(w,c)-rad,Math.max(u,a)+rad,Math.max(v,b)+rad*.31,Math.max(w,c)+rad,15);
   // Store the signed rise of this short length of wood in its own
   // cell. Collision and fractures still use the original full spans.
   const delta=[Math.round((x+a)*80)-Math.round((x+u)*80),
    Math.round(b*80)-Math.round(v*80),Math.round((z+c)*80)-Math.round((z+w)*80)];
   const acrossX=Math.abs(delta[0]),acrossZ=Math.abs(delta[2]);
   const axis=Math.abs(delta[1])>=Math.max(acrossX,acrossZ)?1:acrossX>acrossZ?0:2;
   const along=delta[axis]<0?-1:1;
   const across=i=>8+Math.max(-7,Math.min(7,along*delta[(axis+i)%3]));
   run[10]=2048+axis*256+across(1)+16*across(2);
   if(sites)sites.push(a,b,c);
   u=a;v=b;w=c;
  }
 };
 const trunk=2.43*size,lean=(r()-.5)*.23;
 const column=r()<.227,spread=(column?.71:1.24)*size,swirl=r()*4.6;
 const crown=trunk+(column?4.05:3.06)*size*leader;
 // Stepped one-cell root flare around an octagonal butt.
 cylinder(draw,0,0,0,.172*size,.197,15,8);
 branch([0,.072,0],[lean,trunk,lean*.39],.122*size,.067*size);
 const mature=Math.max(0,leader-1.27);
 const apex=[lean*1.86+mature*.52,crown,lean*2.17-mature*.61];
 // Each leader favours a different opening. A compact tree invests
 // more in height, a spreading specimen in its lower arms.
 // Keep the original knot count in every member. The same number
 // of cuttable sections now follows its individual growth habit.
 const space=hash(seed,55,3)*2-1,depth=hash(seed,55,2)*2-1;
 const vigor=hash(seed,83,16)*2-1,flare=hash(seed,38,7)*2-1;
 const height=1+.148*vigor,reach=1-.097*vigor+.101*flare;
 const dxTree=wall?-wall*(.28+.21*space):.66*space;
 const dzTree=.56*depth;
 // Trees trained along a boulevard keep the compact, pruned fork
 // pattern. Their canopies must leave the service lane clear.
 const tip=pruned?apex:[curb(apex[0]+dxTree),trunk+(crown-trunk)*height,apex[2]+dzTree];
 const spire=[];
 branch([lean,trunk,lean*.39],tip,.075,.025,.067,undefined,spire,joints([lean,trunk,lean*.39],apex));
 const baseColor=r()>.6?42:14;
 const ends=[],forks=13+Math.round(mature*3.35);
 for(let j=0;j<forks;j++){
  const k=(j+r()*.72)/forks,angle=swirl+j*2.399963;
  const sx=cosine(angle),sz=sine(angle);
  const radius=(.95+.43*r())*spread*Math.sqrt(1.-k*k*.79);
  const h0=trunk-.34+k*(crown-trunk)*.78;
  const h1=trunk+.74+k*(crown-trunk)*.84+r()*.46;
  const width=radius*(1+.22*(leader-1));
  const rise=Math.max(0,(h0-trunk)/(crown-trunk));
  const dx=apex[0]-lean,dz=apex[2]-lean*.39,bend=sine(rise*3.1416)*.067;
  const start=[lean+dx*rise+dz*bend,h0,lean*.39+dz*rise-dx*bend];
  const mid=[curb(start[0]+sx*width*.59),h0+(h1-h0)*.49,start[2]+sz*radius*.59];
  const end=[curb(start[0]+sx*width),h1,start[2]+sz*radius];
  // First sweep out of the trunk, then turn back up toward the light.
  // Opposite bends meet at the fork without an abrupt change in direction.
  const twist=(r()-.5)*.19+(j%2?.055:-.055);
  const lift=(.093-.042*k)*(h1-h0);
  // Keep the actual curved centreline until its shoots have been placed.
  const limb=[],arm=[];
  const root=pruned||h0<2?start:[lean+(tip[0]-lean)*rise+(tip[2]-lean*.39)*bend,
   h0<trunk?h0:trunk+(tip[1]-trunk)*rise-.4*bend,
   lean*.39+(tip[2]-lean*.39)*rise-(tip[0]-lean)*bend];
  // Neighbouring arms seek the same opening. Vary the sweep at
  // each fork and let heavier, lower limbs hang below the leader.
  const load=hash(seed,17,j)-.5,light=sx*dxTree+sz*dzTree;
  const out=reach+.24*light+.41*load+.16*flare*(1-2*k);
  const outward=width*out,cross=radius*out;
  const turnTo=pruned?0:.35*(sx*dzTree-sz*dxTree)+.47*(hash(seed,33,j)-.5);
  const ax=cosine(angle+turnTo)*outward,az=sine(angle+turnTo)*cross;
  const dy=(h1-h0)*(height+.31*load)+.18*light-.24*(1-k)*flare;
  // Leave the understorey at pedestrian height untouched.
  const elbow=pruned||h0<2?mid:[curb(root[0]+ax*.55+az*twist),root[1]+dy*(.437-.19*load),root[2]+az*.55-ax*twist];
  const shoot=pruned?end:[curb(root[0]+ax),root[1]+dy,root[2]+az];
  branch(root,elbow,.052-.014*k,.033,twist,lift,limb,joints(start,mid));
  branch(elbow,shoot,.035,.014,-twist,-lift*.82,limb,joints(mid,end));
  ends.push({end,rad:.83+r()*.31,heading:angle+turnTo,primary:true,sites:limb});
  const t=angle+(j%2?1.07:-1.07),len=spread*(.36+r()*.27);
  const side=[curb(mid[0]+cosine(t)*len),mid[1]+.21+r()*.57,mid[2]+sine(t)*len];
  // Divide an existing lateral into a taper and a small woody fork.
  // Both arms use the usual cuttable, colliding bark, with no extra spans.
  const dySide=side[1]-mid[1],steps=joints(mid,side);
  const extra=steps>=6?2:0,ratio=(steps-extra)/steps;
  const lateral=t+turnTo;
  const last=pruned?
   [mid[0]+ratio*(side[0]-mid[0]),mid[1]+ratio*dySide,mid[2]+ratio*(side[2]-mid[2])]:
   [curb(elbow[0]+ratio*len*cosine(lateral)),elbow[1]+ratio*dySide,elbow[2]+ratio*len*sine(lateral)];
  branch(elbow,last,.026,.013,twist*.81,-.12*dySide*ratio,arm,steps-extra);
  let fork;
  const turn=lateral+(j%2?-1:1)*(1.24+twist);
  if(extra){
   const anchor=3*Math.floor(arm.length/3*(.47+.6*twist));
   fork=[curb(arm[anchor]+cosine(turn)*.134),arm[anchor+1]+.092,arm[anchor+2]+sine(turn)*.134];
   branch(arm.slice(anchor,anchor+3),fork,.015,.008,.053,-.014,null,extra);
  }
  ends.push({end:side,rad:.65+r()*.21,heading:lateral,sites:arm,fork,turn});
 }
 ends.push({end:apex,rad:1.08,heading:swirl,primary:true,leaderTip:true,sites:spire});
 for(const {end,rad,heading,primary,leaderTip,sites,fork,turn} of ends){
  const reach=rad*spread*(column?.97:.842);
  const sprays=mature>.32?8:column?(primary?7:5):primary?8:6;
  const last=sites.length/3-1;
  const fall=leaderTip?Math.min(.25,1.04/((last+1)*.094)):primary?.423+(rad-.83)*.84:.53+(rad-.65)*1.37;
  for(let j=0;j<sprays;j++){
   const bend=leaderTip?j*2.4:(j%2?1:-1)*(.147+.357*(j>>1));
   const sideShoot=fork&&(j===2||j===3);
   const a=(sideShoot?turn+(j===2?-.39:.45):heading+bend)+(r()-.5)*.52;
   const bud=r(),h=(leaderTip?.27:column?.10:-.258)+bud*(leaderTip?.65:column?.82:1.126);
   // Stagger attachment points down the parent. The upper leader bears
   // shoots along its last metre. Leave the lowest pedestrian forks clear.
   const cut=Math.max(0,(j-.18+.51*bud)/(sprays-.25));
   const at=sideShoot?fork:sites;
   const index=sideShoot?0:3*(last-Math.round(fall*cut*(.32+.68*cut)*last));
   // Translate the old cells by whole grid units, preserving their size.
   const ox=end[0]+Math.round((at[index]-end[0])*80)/80;
   const oy=end[1]+Math.round((at[index+1]-end[1])*80)/80;
   const oz=end[2]+Math.round((at[index+2]-end[2])*80)/80;
   const l=.32+.66*cubeRoot(r()),extent=reach*Math.sqrt(1-h*h)*l*(1.086-.14*cut);
   const fanX=cosine(a),fanZ=sine(a);
   // Pair adjacent headings. Their low bit is invisible to shootCount,
   // so the same ten finish bits can carry the whole tree's growth habit
   // through cuts and falls. Both headings use the pair's midpoint.
   const direction=(Math.round(a*5.092958)&30)+Number(column)+32*Math.round((h+.34)*5.5);
   let u=ox,v=oy,t=oz;
   for(let k=0;k<3;k++){
    const f=.137+.379*k,bow=(r()-.5)*.156;
    const x=curb(ox+(fanX+fanZ*bow)*extent*f);
    const y=oy+h*l*rad*(column?1.18:.99)*f+.076*(4*f*(1-f))+(r()-.5)*.086;
    const z=oz+(fanZ-fanX*bow)*extent*f;
    // Limit the spacing of consecutive leaves along the shoot.
    // Diagonal tips can otherwise float clear of their parent in a gust.
    const dx=(x-u)*80,dy=(y-v)*80,dz=(z-t)*80;
    const d2=dx*dx+dy*dy+dz*dz;
    const step=d2>841?29/Math.sqrt(d2):1;
    const cx=u+Math.round(dx*step)/80,cy=v+Math.round(dy*step)/80,cz=t+Math.round(dz*step)/80;
    const w=(column?.11:.102)+r()*.123,b=.088+r()*.115;
    // Young tips catch the sun. Older leaves share a warmer or
    // cooler family with their neighbours, not a random checkerboard.
    const age=r()+(bud*1.64-.71)*.25+k*.14;
    const green=age>1.128?58:age>.81?14:age>.46?baseColor:42;
    const tip=draw(cx-w,cy-b,cz-w*.86,cx+w,cy+b,cz+w*.86,green);
    tip[10]=2048+direction+256*k;
    u=cx;v=cy;t=cz;
   }
  }
 }
 draw.send(s,'tree');
 cylinder(draw,0,0,0,.657,.025,29,13,.275);
 for(let k=0;k<12;k++){
  const a=-.469+k*.085,b=a+.023,clear=Math.abs(a+.0115)<.23?.2375:0;
  draw(a,.025,-.47,b,.05,clear?-clear:.47,11);
  if(clear)draw(a,.025,clear,b,.05,.47,11);
 }
 s.add("road",draw.take(),null,0,{pinned:true});
}
