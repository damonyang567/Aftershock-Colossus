// Body panels are hollow integer shells. Sample the two principal
// curvatures at 12.5 mm, then collapse equal neighbouring scanlines.
// A skin can be cut off, dented or split with the same tools as a wall.
const round=x=>Math.round(x*80)/80;
const sat=x=>Math.min(1,Math.max(0,x));
const sq=x=>x*x;
const pow4=x=>x*x*x*x;
export function pattern(s,d,x,z,side,taxi,wagon,m){
 const nose=taxi?2.50625:wagon?2.326:2.393,tail=taxi?-2.55:wagon?-2.453:-2.362;
 const roof=taxi?1.481:wagon?1.523:1.421,W=taxi?.938:wagon?.908:.889;
 const front=1.415,rear=-1.427;
 const base=taxi?.933:wagon?.911:.89,cap=round(roof-.079);
 const A=taxi?.389:wagon?.496:.399,C=wagon?-1.836:taxi?-.962:-.949;
 const back=wagon?-2.183:taxi?-1.746:-1.588;
 const hood=taxi?1.124:1.102;
 const table=s.finishes||(s.finishes=[]),index=table.length/16;
 const dir=[[1,0],[0,-1],[-1,0],[0,1]][side];
 table.push(x,z,...dir,W,nose,tail,roof,front,rear,A,C,base,cap,back,hood);
 d.pattern=index<32?2048+index*32:0;
 d.skin=(a,type)=>{
  if(a&&d.pattern)a[10]=d.pattern+type;
  return a;
 };
 d.dark=taxi||m===56||m===35;
 return {d,W,nose,tail,roof,front,rear,A,C,base,cap,back,hood,taxi,wagon,m};
}
// Fill the interval between two longitudinal stations with a curved
// sheet. Each run goes across the car and overlaps the previous step
// by at least one cell, up to a deliberate gap at a panel seam.
function topRows(lo,hi,half,profile){
 const rows=[];
 const l=Math.round(lo*80),r=Math.round(hi*80);
 for(let i=l;i<r;i++){
  const u=(i+.5)/80,w=Math.round(half(u)*80);
  let start=-w,last=0;
  for(let j=-w;j<=w;j++){
   const h=j<w?Math.round(profile(u,(j+.5)/80)*80):0;
   if(last!==h){
    if(last>0)rows.push(i,last,start,j);
    start=j;last=h;
   }
  }
 }
 return new Int16Array(rows);
}
function pressing(c,style,lo,hi,half,profile,weight){
 const {d,m}=c,panel=panels(c);
 const rows=panel[style]||(panel[style]=topRows(lo,hi,half,profile));
 for(let r=0;r<rows.length;r+=4){
  const i=rows[r],last=rows[r+1];
  d.skin(d(i/80,(last-2)/80,rows[r+2]/80,(i+1)/80,last/80,rows[r+3]/80,m,weight),style);
 }
}
function bow(q){
 return .018*sq(q)+.047*pow4(q)-.012*sat(1-Math.abs(q-.786)/.068);
}
function rise(c,x){
 const a=sat((x-c.hood)/(c.nose-c.hood)),b=sat((c.back-x)/(c.back-c.tail));
 return c.base+.031-.058*a-.123*a*a+(.02+.047*sat((-x-.47)*.81))*sat(-x*1.9)-.038*b-.065*pow4(b);
}
function edge(c,x){
 const a=sat((x-c.nose+.647)/.647),b=sat((c.tail+.681-x)/.681);
 return c.W-.124*a*a*a-.127*b*b*b;
}
function width(c,x,y){
 const waist=sq((y-.55)/.467);
 return edge(c,x)-.029*waist-.031*sat((.379-y)/.15)-.052*sq(sat((y-.753)/(c.base-.723)));
}
function greenhouse(c){
 const {d,m,W,A,C,back,base,cap,hood,wagon,roof}=c;
 const y0=Math.round(base*80),y1=Math.round(cap*80);
 for(let j=y0;j<y1;j++){
  const p=(j+.5-y0)/(y1-y0),y=j/80,t=(j+1)/80;
  const sweep=.12*p+.046*p*p;
  const w=W-.096-sweep,round=.048*sat((p-.849)/.151)**2;
  const u=hood+(A-hood)*p+.051*p*(1-p)-round,v=back+(C-back)*p-.076*p*(1-p)+round;
  const T=w-.028;
  // A shallow crown across each laminated screen, sealed into its
  // rubber channel. The windows fill cuttable runs between real posts.
  for(const dir of [-1,1]){
   const a=dir===1?u:v;
   for(let k=0;k<5;k++){
    const near=[0,.393,.63,.783,.901][k]*T,far=[.393,.63,.783,.901,1][k]*T;
    const b=a+dir*(2-k)*.0125;
    for(const s of [-1,1]){
     d.skin(d(b-.019,y,s<0?-far:near,b+.018,t,s<0?-near:far,47,3.16),dir>0?17:16);
    }
   }
  }
  for(const s of [-1,1]){
   const q=s*w,H=(C-back)*.05;
   const z=Math.min(q-.044,q+.044);
   const u0=u-.092,v0=v+(wagon?.138:.21)+H*(1-p);
   d.skin(d(u0,y,z,u+.004,t,q+.044,m,7),19);
   d.skin(d(v-.011,y,z,v0,t,q+.044,m,5.5),20);
   d.skin(d(u0-.027,y,q-.032,u0,t,q+.032,37,3),19);
   d.skin(d(v0,y,q-.029,v0+.02,t,q+.029,37,3),20);
   const post=-.151-.049*p,window=(l,h)=>{
    const bright=p<.043||p>.968,trim=p<.049||p>.948;
    const dim=bright?.04:trim?.029:.009;
    d.skin(d(l,y,q-dim,h,t,q+dim,bright?54:trim?37:47,bright?1.94:trim?3:6.97),18);
   };
   window(post+.044,u0-.027);
   d.skin(d(post-.042,y,q-.033,post+.044,t,q+.033,m,6.06),18);
   if(wagon){
    window(v0+.02,-1.222);
    d.skin(d(-1.222,y,q-.026,-1.133,t,q+.026,56,4.2),18);
    window(-1.133,post-.042);
   }else window(v0+.02,post-.042);
  }
 }
 const half=(A-C)*.5+.054,mid=(A+C)*.5;
 const width=u=>W-.188-.092*pow4(Math.abs(u-mid)/half);
 pressing(c,4,C-.054,A+.054,width,(u,z)=>{
  const a=Math.abs(u-mid)/half,b=Math.abs(z)/(W-.19);
  return roof-.029*a*a-.038*pow4(a)-.031*b*b-.04*pow4(b);
 },4.47);
 for(const k of [-1,1]){
  // Pinch welds and the weatherstrip join the two curved skins.
  const w=k*(W-.265);
  d.skin(d(C+.102,cap-.0125,w-.039,A-.102,cap+.0125,w+.044,m,8.73),4);
  if(wagon)d.skin(d(-1.632,roof-.052,k*.504-.021,.453,roof+.043,k*.504+.021,11,8.17),10);
 }
}
// The two body options fix the local panel contours. Keep only their
// sampled lattice coordinates. Each car still makes its own world
// runs with its own orientation, material, mass and finish.
const contours=[];
function panels(c){
 const key=(c.taxi?1:0)+(c.wagon?2:0);
 return contours[key]||(contours[key]={});
}
function sideRows(c){
 const {front,rear,base,tail,nose,back,hood,W}=c;
 const rows=[];
 // Roll the rocker, the wheel-arch lips and the shoulder continuously
 // into each other. The wheel is a separate sprung assembly.
 for(let j=18;j<Math.ceil((base+.083)*80);j++){
  const y=(j+.5)/80;
  let start=0,last=0,kind=0,hem=false;
  const end=Math.round(nose*80);
  for(let i=Math.round(tail*80);i<=end;i++){
   const u=(i+.5)/80,R=Math.abs(u-(u>0?front:rear));
   const distance=Math.sqrt(sq(R)+sq(Math.max(0,y-.333)));
   const lip=distance<.413;
   const corner=Math.max((u-nose+.381)/.381,(tail+.417-u)/.417,0);
   const low=.223+.044*sat((Math.abs(u)-.94)*2.1)+.045*corner;
   let z=width(c,u,y);
   const upper=u>=back&&u<=hood?round(base)-.0125:rise(c,u)-bow(Math.abs(z)/W)+.006;
   const arch=distance>=.366;
   const noseReveal=u>nose-.172&&y>.516&&y<base-.153;
   const q=i<end&&!noseReveal&&y>low&&y<=upper&&arch;
   const trim=lip?.016*sat((.413-distance)/.038):0;
   const band=y>.437&&y<.486&&R>.367;
   // A folded door edge is only a single cell deep. This keeps an
   // impact on a fender local to its panel without laying a second
   // straight black line under the curved reveal in the paint.
   const fold=R>.34&&(Math.abs(u+.159)<.0069||Math.abs(u-.985)<.0069||Math.abs(u+.989)<.0069);
   const k=q?Math.round((z+trim+(band?.014:0))*80):0;
   // The waist is extruded along a straight line. End its runs at
   // the two tangency stations, before the rounded wings start.
   const curved=u>nose-.647||u<tail+.681;
   const type=lip?21:band?22:curved?21:1;
   if(k!==last||kind!==type||fold!==hem){
    if(last)rows.push(start,j,last,hem?1:0,i,kind);
    start=i;kind=type;last=k;hem=fold;
   }
  }
 }
 return new Int16Array(rows);
}
function sides(c){
 const {d,m,W,base,back,hood}=c;
 const panel=panels(c),rows=panel.side||(panel.side=sideRows(c));
 for(const s of [-1,1]){
  for(let r=0;r<rows.length;r+=6){
   const a=s*rows[r+2]/80,b=a-s*(rows[r+3]?.0125:.025);
   d.skin(d(rows[r]/80,rows[r+1]/80,Math.min(a,b),rows[r+4]/80,(rows[r+1]+1)/80,Math.max(a,b),m,6.21),rows[r+5]);
  }
  const outer=s*(W-.055);
  d.skin(d(-1.078,.206,outer-.031,1.074,.278,outer+.031,56,17),1);
  const h=s*(W-.107),sill=round(base);
  d.skin(d(back-.031,base-.086,h-.066,hood+.047,sill-.0125,h+.066,m,6.44),1);
  d.skin(d(back+.081,sill-.0125,h-.031,hood-.063,sill,h+.031,54,5.11),10);
  for(const u of [-.931,-.107]){
   const v=s*(W-.008),y=base-.142;
   d.skin(d(u,y-.043,v-.013,u+.161,y-.003,v+.013,56,8),1);
   d.skin(d(u+.011,y-.003,v-.026,u+.146,y+.016,v+.026,c.taxi?56:54,3),10);
  }
  for(const u of [-.994,-.166,.984]){
   const z=s*(W-.121);
   d(u-.026,.266,z-.04,u+.035,base-.039,z+.04,11,46);
  }
  // Mirror housing with a recessed silver face.
  const v=s*(W-.044);
  d(.784,base-.033,v-.069,.845,base+.0625,v+.069,56,7);
  for(let j=0;j<9;j++){
   const u=(j-4)*.0125,H=Math.sqrt(1-sq(u/.0575)),h=base+.076+u;
   const b=s*(W+.061);
   d.skin(d(.774-.012*H,h,b-.112*H,.792+.071*H,h+.0125,b+.112*H,56,4.88),26);
   if(j>0&&j<8)d.skin(d(.7615-.012*H,h,b-.102*H,.774-.012*H,h+.0125,b+.102*H,54,3.14),13);
  }
 }
}
export function bodywork(c){
 const {d,W,nose,tail,hood,back,m,base,roof}=c;
 greenhouse(c);
 // Invert the formed end panel to meet each lamp bucket at the
 // same longitudinal station. The wing can't overhang the lens.
 const hoodWidth=x=>{
  const d=Math.min(nose-x+.016,x-tail+.034);
  const extent=(W-.086)*Math.sqrt((Math.sqrt(.000625+.416*d)-.025)/.208);
  return Math.min(edge(c,x)-.071,extent);
 };
 pressing(c,2,hood-.113,nose,hoodWidth,(u,z)=>rise(c,u)-bow(Math.abs(z)/W),5.48);
 pressing(c,3,tail,back+.117,hoodWidth,(u,z)=>rise(c,u)-bow(Math.abs(z)/W),5.26);
 // Inner sills meet the sloped glass and the firewall. Leave free air
 // above the engine, the fuel tank, the seats and the spare wheel.
 d.skin(d(hood-.1,base-.127,-W+.108,hood+.067,base-.009,W-.108,m,12),2);
 d.skin(d(back-.098,base-.107,-W+.122,back+.064,base+.031,W-.122,m,12),3);
 d(back-.08,.456,-W+.146,back-.041,base-.047,W-.146,11,16.39);
 d(hood+.061,.428,-W+.181,hood+.127,base-.053,W-.181,11,12.07);
 sides(c);
 for(const s of [-1,1]){
  const u=s>0?hood:tail,v=s>0?nose:back;
  for(let i=Math.round(u*80);i<Math.round(v*80);i++){
   const x=(i+.5)/80,w=edge(c,x)-.08,h=rise(c,x)-bow(w/W);
   if(x>nose-.098||x<tail+.094)continue;
   for(const k of [-1,1]){
    const a=k*w,b=k*(edge(c,x)-.016);
    d.skin(d(i/80,h-.086,Math.min(a,b),(i+1)/80,h+.003,Math.max(a,b),m,5.19),s>0?2:3);
   }
  }
 }
 if(c.taxi){
  // A low, tapered dispatch light. Its luminous lettering is printed
  // in the same panel coordinates as the registration on the doors.
  const y=round(roof);
  const sign=(a,b,l,w)=>d.skin(d(-.4-l,y+a,-w,-.4+l,y+b,w,56,3.92),23);
  sign(-.025,.025,.4,.2);
  sign(.025,.1625,.3625,.175);
  sign(.1625,.1875,.35,.1625);
 }
}
