// Fan-shaped scree aprons grade up into the two rock shoulders.
// Offset breaks in the bedrock interrupt the slope, leaving pockets of scrub.
function grain(i,j,s){
 let k=Math.imul(i+11,17864311)^Math.imul(j+13,93866471)^s;
 k=Math.imul(k^(k>>>15),0x45d9f3b);
 return ((k^(k>>>16))>>>0)/4294967296;
}
const clamp=t=>Math.max(0,Math.min(1,t));
const unit=a=>{const r=1/(Math.hypot(...a)||1);return a.map(v=>v*r);};
const diff=(a,b)=>a.map((v,i)=>v-b[i]);
function field(x,y,seed){
 const i=Math.floor(x),j=Math.floor(y);
 const a=x-i,b=y-j,u=a*a*(3-2*a),v=b*b*(3-2*b);
 const f=(k)=>grain(i,k,seed)*(1-u)+grain(i+1,k,seed)*u;
 return (f(j)*(1-v)+f(j+1)*v)*2-1;
}
// Wind-pruned juniper. Unequal lobes share a shaded base, with a lighter
// outer edge where new growth catches the sun.
function scrub(d,p,h,seed){
 const [x,y,z]=p;
 const f=grain(9,3,seed),base=[.027+.075*f,.069+.069*f,.025+.012*f];
 for(let j=0;j<2;j++){
  const w=h*(j?.57:.8),cx=x+w*(j?.73:-.29),cz=z+.11*h;
  const top=[[cx+.18*w,y+w*(.82+.29*f),cz+.12*w],base.map(v=>v*1.39).concat(27),[0,1,0]];
  const spokes=j?4:5;
  let prev;
  for(let k=0;k<=spokes;k++){
   const i=k%spokes,a=i*Math.PI*2/spokes+seed+j*1.6,u=Math.cos(a),v=Math.sin(a);
   const r=w*(.65+.49*grain(i,j,seed));
   const level=(.03+.63*grain(i,j+4,seed))*w;
   const tip=[[cx+r*u,y+level,cz+.78*r*v],base.map(c=>c*(.62+grain(i,j+3,seed)*.29)).concat(27),[u*.86,.51,v*.86]];
   if(prev){
    d.slope(top,tip,prev);
    d.slope([[cx,y-.51*w,cz],base.map(c=>c*.38).concat(27),[0,-1,0]],prev,tip);
   }
   prev=tip;
  }
 }
}
function bank(d,side){
 const seed=side===1?4511:96577,cols=43,rows=48,front=40;
 const grid=[];
 for(let j=0;j<=rows;j++){
  // Preserve every sample on the dam face. Across the reservoir shelf
  // the spacing widens behind the crest, ending at the same shoreline.
  const rear=Math.max(0,j-front);
  const row=[],f=clamp(j/front),depth=10*f+rear*(2.35+(54.05-8*2.35)*(rear-1)/56);
  const t=depth/64,bend=Math.sin(t*18+side)+.44*Math.cos(t*54+side);
  for(let i=0;i<=cols;i++){
   const u=i/cols,k=grain(i,j,seed)-.5;
   const edge=clamp(u*12),grade=Math.pow(u,.84);
   const roll=field(i*.098+side*8,j*.071+side*6,seed);
   const broken=field(i*.31+j*.078,j*.228-i*.081,seed+376);
   const bench=field(i*.048+side,j*.13-.063*i,seed+645);
   const lip=clamp(.5+bench*3.9);
   const crown=45.6+grade*(21+9*roll+4*broken+5*bend)-1.7*bench;
   const reach=f*(1.17-.17*f);
   const y=-2+(2+crown*(1-(1-edge)**1.8))*reach+edge*f*(.5*broken+.4*k);
   const apron=(1-f)*(1-u);
   const x=36.45+33*u+clamp((depth-11)/22)*(6+bend)+.51*bend+.21*k-2.83*apron+.43*broken+apron*(1.12*roll+.78*broken);
   const width=clamp((u-.065)*4);
   const relief=(3.95*roll+1.33*broken+2.8*(lip-.5)+.58*k)*(.33+.67*width);
   const z=-90-depth+f*(6.47*(1-width)-5.6*width+relief)+2.1*Math.sin(f*3.14)*roll;
   const tone=(.84+.16*broken+.14*roll+.16*lip+.12*k)*(.77+.23*clamp(y/36));
   const moss=clamp(.12+.44*bench+.39*roll+.26*broken+.51*clamp((f-.88)*8)+.41*(1-f));
   const c=[(.31-.241*moss)*tone,(.282-.154*moss)*tone,(.235-.201*moss)*tone,25];
   row.push([[x*side,y,z],c]);
  }
  grid.push(row);
 }
 let trees=0,flakes=0;
 for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
  const v=grid[j][i],p=v[0];
  const a=diff(grid[j][Math.min(cols,i+1)][0],grid[j][Math.max(0,i-1)][0]);
  const b=diff(grid[Math.min(rows,j+1)][i][0],grid[Math.max(0,j-1)][i][0]);
  const n=unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]].map(k=>k*side));
  // Recesses see less sky. Project the neighbouring bedrock onto
  // the local normal so a steep but exposed face stays sunlit.
  if(i>0&&i<cols&&j>0&&j<front){
   const l=grid[j][i-1][0],r=grid[j][i+1][0],u=grid[j-1][i][0],w=grid[j+1][i][0];
   let cavity=0;
   for(let k=0;k<3;k++)cavity+=n[k]*(l[k]+r[k]+u[k]+w[k]-4*p[k]);
   const light=1-.44*clamp(cavity*.85);
   for(let k=0;k<3;k++)v[1][k]*=light;
  }
  v.push(n);
  if(i&&j){
   const q=grid[j-1][i-1],r=grid[j-1][i],s=grid[j][i-1];
   if(side>0){d.slope(q,r,v);d.slope(q,v,s);}
   else{d.slope(q,v,r);d.slope(q,s,v);}
  }
  // Spalled blocks beneath the weathered seams. The top is rough and
  // undercut, with its pale lip shading a dark broken underside.
  if(i>4&&i<39&&j>3&&j<front&&flakes<48&&grain(i,j,seed+792)<.04){
   const [x,y,z]=p,w=.88+grain(i,j,seed+478)*1.82;
   const rise=field(i*.12,j*.15,seed)*w*.79;
   const a=[x-w,y-rise,z-.25],b=[x-.63*w,y-rise+.13*w,z+.26*w];
   const c=[x+.53*w,y+rise+.05*w,z+.21*w],e=[x+w,y+rise,z-.42];
   const q=[x-w*.19,y-.48*w,z-.11],r=[x+.21*w,y+.51*w,z-.27];
   d.face(a,b,r,null,[.269,.244,.194,25]);
   d.face(b,c,r,null,[.319,.296,.24,25]);
   d.face(c,e,r,null,[.257,.235,.213,25]);
   d.face(a,q,b,null,[.147,.138,.121,25]);
   d.face(b,q,c,null,[.154,.142,.12,25]);
   d.face(c,q,e,null,[.173,.158,.141,25]);
   flakes++;
  }
  if(i>4&&i<39&&j>6&&trees<85){
   const grove=field(i*.128,j*.145,seed+77);
   if(grain(i,j,seed+341)<(j<front?.064:.087)*(1+1.52*grove)&&n[1]>.19){
    const h=(j<front?.86:1.46)+(j<front?1.54:2.14)*grain(i,j,seed+957);
    if(j<front){
     // A broken shelf carries soil under the roots on the steep face.
     const [x,y,z]=p,r=h*1.09;
     const a=[x-r,y-r*.21,z-.38],b=[x-.36*r,y-.15*r,z+r*.6];
     const c=[x+r*.49,y-.17*r,z+.46*r],e=[x+r,y-.09*r,z-.52];
     const root=[x-.25*r,y-1.54*r,z-.06],soil=[.093,.112,.038];
     d.face(a,b,c,e,soil);
     d.face(a,root,b,null,[.137,.131,.094,25]);
     d.face(b,root,c,null,[.182,.176,.135,25]);
     d.face(c,root,e,null,[.246,.231,.18,25]);
    }
    scrub(d,p,h,seed+j*137+i);trees++;
   }
  }
  function skirt(q){
   d.face(q,p,[p[0],-4,p[2]],[q[0],-4,q[2]],[.185,.172,.151,25]);
  }
  if(i===cols&&j)skirt(grid[j-1][i][0]);
  if(j===rows&&i)skirt(grid[j][i-1][0]);
 }
}
export function gorge(d){bank(d,-1);bank(d,1);}
