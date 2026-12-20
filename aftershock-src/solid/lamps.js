// Separate buckets, reflectors, indicators, vents and the fascia. The
// outer corners recede into the wings along a fourth-order profile.
function number(c,sign,n,y){
 const {d}=c;
 const plate=(l,b,k,h,t,f,m)=>d.skin(d(sign>0?k:-f,b,sign>0?-h:l,sign>0?f:-k,t,sign>0?-l:h,m,2.57),14);
 const u=sign*n;
 if(c.taxi){
  // The enamel registration is a printed face on the cuttable plate.
  plate(-.1625,y-.0125,u,.1625,y+.1375,u+.025,56);
  plate(-.15,y,u+.025,.15,y+.125,u+.0375,22);
  return;
 }
 plate(-.182,y-.012,u,.182,y+.128,u+.035,56);
 const enamel=plate(-.168,y,u+.035,.168,y+.119,u+.0475,22);
 // Enamel and raised ink share the same cuttable aluminium. Bind the
 // stock from the old relief (51 or 57 square cells) to its face.
 const area=Math.max(enamel[3]-enamel[0],enamel[5]-enamel[2])*(enamel[4]-enamel[1]);
 enamel[8]*=1+(c.wagon?51:57)/area;
}
const cut=v=>Math.max(0,Math.min(1,v));
const square=x=>x*x;
export function lamps(c){
 const {d,W,nose,tail,m,taxi,wagon}=c;
 const L=Math.round((W-.086)*80);
 const grille=taxi?.399:wagon?.286:.362;
 const face=taxi?56:m;
 for(let j=-L;j<L;j++){
  const z=j/80,Z=(j+1)/80,q=Math.abs((j+.5)/80),edge=q/(W-.086);
  const arc=.025*edge*edge+.104*square(edge*edge),x=nose-arc;
  const u=tail+.943*arc;
  const fall=.027*edge*edge;
  const plate=(style,a,b,l,h,M,kg=4.8)=>d.skin(d(a,b,z,l,h,Z,M,kg),style);
  // The crossmember and energy absorber are behind the rolled cover.
  for(const end of [-1,1]){
   const f=end===1?x:u,t=end===1?.542:.599;
   const skin=(a,b,h,H,mat,style=5)=>plate(style,f+(end>0?a:-h),b,f+(end>0?h:-a),H,mat);
   if(j!==-L&&j!==L-1)skin(-.068,.208+fall,.036,.286+fall,56,25);
   skin(-.093,.231+fall,.081,.324,m);
   skin(.006,.315,.093,.403,m);
   skin(-.073,.401,.102,t-.037,m);
   skin(.077,t-.037,.105,t-.007,m);
   skin(-.089,t-.017,.071,t+.014,m);
   const low=taxi?56:37;
   if(end===1&&q<.675&&q>.174){
    const e=.055*cut((q-.61)*18);
    skin(.081,.281+e,.108,.369-e*.45,low,15);
   }
  }
  // Cranked fenders meet the headlamps at a single stamped reveal.
  const H=c.base-.144-.033*edge*edge;
  const lip=.055*square(cut((q-grille+.144)/.164));
  const grilleY=taxi?.735:wagon?.686:.698;
  plate(6,x-.143,.529,x-.052,H,m);
  if(taxi&&q<grille+.033){
   // The taxi has a steep, chrome-edged grille ahead of the hood.
   // Keep the exposed border on the same cuttable stock as the mesh.
   const toe=cut((q-.315)/.119),brow=cut((q-.381)/.052);
   const lo=.536+.126*toe*toe,hi=.789-.014*square(q/.432)-.047*brow*brow;
   plate(6,x-.086,.514,x+.019,H,m);
   plate(9,x+.019,lo,x+.094,hi,56,3.17);
  }else if(q<grille+.033){
   const y=grilleY-.015*square(q/grille)-lip*.78;
   plate(6,x-.023,.514,x+.006,y+.014,face);
   plate(6,x-.021,y+.014,x+.042,H,m);
   const trim=taxi?56:54;
   plate(10,x+.006,.523+lip*.53,x+.027,y+.014,trim);
   if(q<grille)plate(9,x+.027,.541+lip,x+.043,y,56,2.57);
  }else{
   const s=taxi?.598:.574;
   const b=s-.035+.014*edge+.021*square(cut((q-W+.147)/.069));
   const y=H-(taxi?.035:.009)-.026*square(cut((q-W+.193)/.109));
   plate(6,x-.084,.514,x+.027,H,m);
   if(q>grille+.047&&q<W-.105){
    if(taxi){
     // One moulded lens and an inlaid amber reflector. The narrow
     // gasket follows the perimeter of the cover, including a cut.
     plate(7,x+.027,b-.0125,x+.0625,y+.0125,50);
     if(q>W-.225)plate(8,x+.0625,b+.025,x+.075,y-.029,23,2.8);
    }else{
     plate(10,x+.027,b-.0125,x+.051,b,56);
     plate(10,x+.027,y,x+.051,y+.0125,56);
     plate(7,x+.044,b,x+.0625,y,50);
     if(q>W-.196)plate(8,x+.0625,b+.048,x+.075,y-.043,23,2.8);
    }
    if(q>W-.13){
     plate(7,x-.139,b,x+.046,y,50,2.3);
     plate(8,x-.126,b+.033,x+.028,y-.039,23,2.23);
    }
   }else plate(10,x+.027,b-.0125,x+.051,y+.0125,56);
  }
  const top=c.base-.003-.056*edge*edge;
  plate(24,u-.004,.548,u+.076,top,m);
  const left=taxi?.503:wagon?.511:.45;
  if(q>left){
   const a=cut((q-left)/.138),b=cut((W-.079-q)/.087);
   const lo=.636+.014*edge-.028*a;
   const h=lo+(.22-.046*edge)*Math.min(a*1.63,b*1.97,1);
   plate(10,u-.022,lo-.031,u+.009,h+.021,56,4.03);
   plate(11,u-.041,lo,u-.019,h,52,3.41);
   if(a>.32&&b>.32)plate(27,u-.052,lo+.068,u-.038,lo+.102,22,2.5);
  }else{
   plate(24,u-.016,.597,u+.016,.628,m);
   plate(10,u-.018,.813,u+.007,.836,taxi?56:54);
   if(q<.263)plate(24,u-.026,.63,u+.006,.817,56,3.1);
  }
 }
 d(nose-.223,.349,-W+.156,nose-.072,.491,W-.156,11,49.7);
 d(tail+.072,.349,-W+.156,tail+.223,.491,W-.156,11,49.7);
 // A narrow chrome bezel and recessed enamel centre on the grille.
 if(!taxi)for(let j=-2;j<=2;j++){
  const w=[.069,.061,.04][Math.abs(j)],y=.625+j*.0125;
  d.skin(d(nose+.042,y,-w,nose+.055,y+.0125,w,54,2.45),10);
  if(Math.abs(j)<2)d.skin(d(nose+.055,y,.0125-w,nose+.0675,y+.0125,w-.0125,33,3.12),10);
 }
 number(c,1,nose+.097,.334);
 number(c,-1,tail-.022,.651);
 const tip=tail-.047;
 d(tip,.167,.416,-1.88,.218,.473,54,13.39);
 d(tip-.0125,.181,.43,tip,.206,.46,56,2.71);
}
