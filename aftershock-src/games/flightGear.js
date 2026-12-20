// Normalised around the pilot's centre of tension. Nose toward -Z,
// +Y out of the back of the suit. Each rib is a separate air cell.
// The same cloth pattern closes around the forearms as the pilot dives.
export const flightRows=11;
export function flightGear(dst,start){
 let out=start;
 const navy=1,black=2,red=3,orange=4,ivory=5,boot=6,buckle=7,visor=8,strap=9,lamp=10,ink=11,leather=12,shell=13,vent=14,seal=15;
 const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
 const cross=(a,b)=>[a[1]*b[2]-b[1]*a[2],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const norm=v=>{const d=Math.hypot(...v)||1;return v.map(x=>x/d);};
 function vertex(p,n,m,t){
  dst[out++]=p[0];dst[out++]=p[1];dst[out++]=p[2];dst[out++]=m;
  dst[out++]=n[0];dst[out++]=n[1];dst[out++]=n[2];dst[out++]=t;
 }
 function tri(a,b,c,m,normal=null,t=0){
  const n=normal||norm(cross(sub(b,a),sub(c,a)));
  vertex(a,n,m,t);vertex(b,n,m,t);vertex(c,n,m,t);
 }
 function quad(a,b,c,d,m,n=null,t=0){
  tri(a,b,c,m,n,t);tri(c,d,a,m,n,t);
 }
 // Elliptical sections, with optional soft square corners on the
 // parachute pack, sole and forearm. Grow along Z, X or Y.
 function loft(rings,mat,N=12,axis=2,expo=1){
  const hull=[],finish=u=>Math.sign(u)*Math.pow(Math.abs(u),expo);
  for(const [h,a,b,u,v] of rings){
   const row=[];
   for(let i=0;i<N;i++){
    const r=i*2*Math.PI/N,x=a+finish(Math.cos(r))*u,y=b+finish(Math.sin(r))*v;
    row.push(axis===2?[x,y,h]:axis===0?[h,x,y]:[y,h,x]);
   }
   hull.push(row);
  }
  const dir=Math.sign(rings.at(-1)[0]-rings[0][0]);
  for(let j=0;j<hull.length;j++){
   const row=hull[j],before=hull[Math.max(j-1,0)],after=hull[Math.min(j+1,hull.length-1)];
   for(let i=0;i<N;i++){
    const crosswise=sub(row[(i+1)%N],row[(i+N-1)%N]);
    const d=norm(cross(crosswise,sub(after[i],before[i])));
    row[i].n=d.map(t=>dir*t);
   }
  }
  for(let j=0;j+1<hull.length;j++)for(let i=0;i<N;i++){
   const k=(i+1)%N;const a=hull[j][i],b=hull[j][k],c=hull[j+1][k],d=hull[j+1][i];
   const m=rings[j+1][5]||mat;
   for(const p of [a,b,c,c,d,a])vertex(p,p.n,m,0);
  }
  for(const j of [0,hull.length-1]){
   const row=hull[j],n=[0,0,0];n[axis]=dir*(j?1:-1);
   for(let i=1;i+1<N;i++)tri(row[0],row[i],row[i+1],rings[j][5]||mat,n);
  }
 }
 function strip(x,y,z,w,h,len,m){
  const a=w*.5,b=h*.5,r=len*.5;
  // A flat webbing tab should have a flat top and a crisp edge.
  const l=[x-a,y+b,z-r],u=[x+a,y+b,z-r],v=[x+a,y+b,z+r],q=[x-a,y+b,z+r];
  const drop=p=>[p[0],y-b,p[2]],L=drop(l),U=drop(u),V=drop(v),Q=drop(q);
  quad(q,v,u,l,m);quad(L,U,V,Q,m);quad(l,u,U,L,m);
  quad(q,Q,V,v,m);quad(l,L,Q,q,m);quad(u,v,V,U,m);
 }
 // Neck roll, thorax, harness and two shells of the reserve pack.
 loft([[-.634,0,.019,.094,.085],[-.52,0,0,.175,.116],[-.444,0,0,.235,.139],
  [-.341,0,0,.23,.144],[-.183,0,.012,.181,.128],[-.04,0,.011,.161,.112],[.074,0,0,.19,.137],
  [.213,0,.005,.168,.112],[.276,0,.002,.109,.082]],navy,20);
 loft([[-.547,0,.083,.073,.068],[-.487,0,.123,.138,.101],[-.411,0,.131,.164,.132],
  [-.267,0,.141,.17,.135],[-.133,0,.142,.163,.125],[-.063,0,.132,.156,.118],
  [-.015,0,.122,.127,.115],[.049,0,.112,.091,.088]],black,16,2,.67);
 loft([[-.461,0,.239,.076,.009],[-.396,0,.255,.121,.023],[-.257,0,.257,.133,.032],
  [-.201,0,.257,.126,.032],[-.151,0,.254,.118,.031,red],[-.093,0,.246,.105,.034,strap],
  [-.036,0,.231,.098,.031,strap],[.006,0,.201,.087,.027,strap]],navy,12,2,.52);
 for(const k of [-1,1]){
  loft([[-.504,.108*k,.149,.022,.029],[-.441,.12*k,.224,.023,.011],[-.383,.131*k,.255,.023,.01],
   [-.274,.14*k,.26,.023,.01],[-.117,.129*k,.24,.022,.013],[-.049,.109*k,.208,.023,.012],
   [.009,.128*k,.169,.022,.012] ],strap,8,2,.3);
  strip(.135*k,.273,-.347,.053,.014,.043,buckle);
  strip(.135*k,.28,-.347,.039,.007,.018,black);
  strip(.139*k,.271,-.271,.009,.004,.056,ivory);
 }
 // The same harness closes on the chest. The two risers go under the
 // shoulder caps and meet a small sternum strap over the drysuit.
 for(const k of [-1,1]){
  loft([[-.516,.123*k,-.086,.022,.012],[-.431,.115*k,-.128,.023,.012],
   [-.345,.102*k,-.133,.021,.011],[-.212,.09*k,-.11,.023,.013],
   [-.062,.116*k,-.074,.02,.012]],strap,5,2,.43);
 }
 strip(0,-.144,-.347,.204,.016,.029,strap);
 strip(-.023,-.154,-.347,.049,.01,.036,buckle);
 // Raised ripcord pull and its two metal stops.
 strip(0,.277,-.065,.127,.013,.024,black);
 for(const side of [-1,1])strip(.049*side,.273,-.056,.009,.014,.052,buckle);
 strip(0,.287,-.045,.098,.011,.019,red);
 // A cloth recognition patch sits above the reserve closure. Short
 // side loops and a subdued strobe stay clear of the D-handle.
 strip(.102,.283,-.282,.012,.004,.008,lamp);
 for(const k of [-1,1]){
  strip(k*.091,.288,-.21,.017,.008,.084,strap);
  strip(k*.091,.293,-.225,.019,.004,.009,buckle);
 }
 // The helmet seals against the neck. Its downturned chin bar, brow
 // and hinge flanges overlap the lens in all viewing directions.
 loft([[-.863,0,.051,.034,.066],[-.828,0,.059,.085,.116],
  [-.765,0,.067,.112,.144],[-.70,0,.067,.125,.152],
  [-.64,0,.06,.118,.127],[-.589,0,.048,.098,.095],
  [-.562,0,.037,.088,.084,seal],[-.529,0,.027,.084,.08,black]],shell,20);
 function shield(u,v,d){
  const a=1.43*u,f=1.-u*u;
  const y=.068+.018*f+v*(.033+.019*f)+.015*Math.max(0.,-v)*Math.max(0.,1.-Math.abs(u)*4.8);
  const t=(y-.068)/.148,w=Math.sqrt(1.-t*t);
  const x=Math.sin(a),z=-Math.cos(a),p=[w*x*(.136+d),y,-.702+w*z*(.181+d)];
  p.n=norm([w*x/.136,t/.148,w*z/.181]);return p;
 }
 const bands=[[-1.31,-.015],[-1.21,.003,seal],[-1,.005,black],[-.54,.004,visor],[0,.004,visor],
  [.54,.004,visor],[1,.004,visor],[1.16,.007,ink],[1.32,-.009,seal]];
 const lens=bands.map(([v,d])=>Array.from({length:21},(_,i)=>shield(i*.1-1,v,d)));
 for(let j=1;j<lens.length;j++)for(let i=0;i<20;i++){
  const a=lens[j-1][i],b=lens[j-1][i+1],c=lens[j][i+1],d=lens[j][i];
  const m=i===0||i===19?black:bands[j][2];
  for(const p of [a,b,c,c,d,a])vertex(p,p.n,m,0);
 }
 // Jaw guard with a recessed air intake, a collar gasket and camera.
 loft([[-.889,0,-.009,.034,.021],[-.878,0,-.011,.06,.035],[-.83,0,-.016,.081,.047],
  [-.774,0,-.019,.105,.046,shell],[-.716,0,-.025,.102,.043,shell]],vent,12,2,.59);
 strip(0,.217,-.702,.045,.012,.091,black);
 strip(0,.232,-.725,.043,.023,.043,seal);
 loft([[-.751,0,.232,.011,.010],[-.747,0,.232,.012,.012,buckle]],visor,10);
 for(const k of [-1,1]){
  loft([[k*.106,.06,-.709,.061,.072],[k*.127,.06,-.709,.062,.068],
   [k*.139,.06,-.709,.048,.054,strap],[k*.143,.06,-.709,.042,.045,seal],
   [k*.145,.06,-.709,.026,.032,buckle],[k*.147,.06,-.709,.02,.024,black]],black,12,0);
  // Overlapping lower cheeks lead cleanly into the shell and chin.
  loft([[-.864,.049*k,.006,.012,.021],[-.832,.079*k,.002,.013,.026],
   [-.794,.102*k,.001,.014,.022],[-.734,.117*k,.014,.011,.021]],shell,7,2,.7);
  // Split waist webbing sits over the pressure suit and under the reserve.
  loft([[-.12,.145*k,.125,.019,.014],[-.031,.138*k,.145,.022,.015],
   [.053,.097*k,.145,.019,.013],[.139,.128*k,.137,.019,.011],[.221,.18*k,.106,.021,.014]],strap,7,2,.43);
  strip(.118*k,.154,.106,.052,.013,.052,buckle);
  strip(.118*k,.162,.106,.036,.008,.021,seal);
  // Low-profile radio button, just proud of the hinge cap.
  loft([[.146*k,.06,-.709,.011,.011],[.149*k,.06,-.709,.008,.008]],buckle,8,0);
  // A windward sleeve rolls into the membrane from shoulder to wrist.
  const sleeve=[[.144,.012,-.387,.097,.116],[.234,.017,-.403,.106,.113,orange],[.268,.021,-.408,.101,.107],
   [.306,.023,-.409,.095,.102,red],[.337,.022,-.405,.093,.1,ivory],[.441,.028,-.379,.085,.093],
   [.464,.03,-.373,.078,.084],
   [.482,.034,-.372,.085,.09,navy],[.53,.04,-.36,.071,.078,strap],
   [.56,.041,-.35,.075,.08,ink],[.626,.04,-.338,.069,.076,navy],
   [.689,.032,-.317,.066,.07,navy],[.708,.028,-.31,.063,.066,ivory],[.771,.02,-.294,.057,.052,strap],
   [.794,.013,-.292,.047,.051,black],[.807,.012,-.293,.04,.047,seal],
   [.838,.009,-.301,.035,.052,leather],[.866,.002,-.309,.026,.05,leather]];
  loft(sleeve.map(q=>[q[0]*k,...q.slice(1)]),navy,12,0);
  // Thumb forward and down, four slightly curled, separately tapered
  // finger stalls trailing into the leading edge. The last joint carries
  // a dark grip pad. Length and curl differ on the two outside fingers.
  loft([[.804*k,-.002,-.319,.02,.019],[.824*k,-.007,-.349,.02,.022],
   [.847*k,-.02,-.367,.016,.018],[.868*k,-.031,-.37,.011,.011,seal]],leather,8,0);
  for(let f=0;f<4;f++){
   const z=-.347+.025*f,L=[.078,.084,.076,.058][f],r=f===3?.0105:.0123;
   const arc=.004-.003*f;
   loft([[.843*k,.005,z,.019,r*1.04],[(.858+L*.18)*k,.007+arc,z-.004,.016,r],
    [(.858+.54*L)*k,.003+arc,z-.01,.013,r*.96],[(.858+.86*L)*k,-.008+arc,z-.016,.011,r*.91,boot],
    [(.858+L)*k,-.019+arc,z-.02,.006,r*.61,seal]],leather,6,0,.82);
  }
  // Extend the legs as a second small wing. Knee guards, cuffs and
  // solid soles sit proud of the pressurised leading edge.
  const leg=[[.057,.094,0,.102,.11],[.205,.128,.002,.113,.126],[.324,.157,.003,.115,.119],
   [.39,.164,.003,.103,.109,strap],[.452,.18,.004,.091,.091],[.473,.186,.004,.101,.096],
   [.503,.198,.002,.097,.094,strap],
   [.61,.225,-.01,.086,.087,navy],[.701,.253,-.009,.08,.086,navy],[.736,.263,-.013,.078,.083,ivory],
   [.805,.289,-.025,.064,.071,navy],[.872,.313,-.035,.059,.068,boot],[.943,.331,-.034,.062,.072,boot],
   [1.036,.34,-.044,.066,.119,boot],[1.08,.342,-.044,.062,.119,seal],[1.097,.343,-.044,.058,.108,boot]];
  loft(leg.map(q=>[q[0],q[1]*k,...q.slice(2)]),navy,12);
  for(let j=0;j<4;j++)strip(k*.343,-.115+.047*j,1.098,.084,.023,.009,ink);
  // A foil section swells between stitched battens, relaxing again
  // against the pack and along the trailing edge.
  function cell(u,v,top){
   const w=.159+.709*u,x=w*(1-v)+(.112+.212*u)*v;
   const z=-.403+.144*u*u+v*(1.214-.179*u-.112*u*u);
   const rib=.68+.32*Math.sin(Math.PI*10*u)**2;
   const bow=Math.pow(Math.max(0,Math.sin(Math.PI*v)),.553);
   const h=.016+.042*u*(1-u)+bow*(.031-.049*u+.039*top*rib)+.007*top-.045*v;
   return [x*k,h,z];
  }
  const M=30,N=8;
  // The same welded corner belongs to up to four air cells. Form its
  // foil surface once, including the closing battens on both edges.
  function course(u){
   const points=[];
   for(let j=0;j<=N;j++)points.push(cell(u,j/N,-1),cell(u,j/N,1));
   return points;
  }
  let left=course(0);
  for(let i=0;i<M;i++){
   const right=course((i+1)/M);
   for(let j=0;j<N;j++){
    let m=i>=M-2?ink:i===M-3?ivory:i>=M-5?orange:navy;
    if(j===N-1)m=i>M-6?red:strap;
    if(i<3)m=strap;
    if(j===0)m=black;
    for(let side=0;side<2;side++){
     const idx=2*j+side,a=left[idx],b=right[idx],c=right[idx+2],d=left[idx+2];
     const u=b[0]-a[0],v=b[1]-a[1],w=b[2]-a[2];
     const r=d[0]-a[0],s=d[1]-a[1],t=d[2]-a[2];
     const x=v*t-w*s,y=w*r-u*t,z=u*s-v*r;
     const len=(Math.hypot(x,y,z)||1)*(side?-k:k);
     quad(a,b,c,d,m,[x/len,y/len,z/len],1);
     if(side&&i===M-1)quad(b,right[idx-1],right[idx+1],c,black);
     if(side&&j===N-1)quad(d,c,right[idx+1],left[idx+1],red);
    }
   }
   left=right;
  }
 }
 const tail=(u,v)=>[(u*2-1)*(.115+.209*v),-.014-.02*v+.04*Math.sin(Math.PI*v)+.012*Math.sin(6*Math.PI*u)**2,.137+.764*v];
 for(let i=0;i<18;i++)for(let j=0;j<8;j++){
  quad(tail(i/18,j/8),tail(i/18,(j+1)/8),tail((i+1)/18,(j+1)/8),tail((i+1)/18,j/8),
   j>6?black:i<3||i>14?strap:navy,null,1);
 }
 if(out-start>2016*8*flightRows||out>dst.length)throw Error("Suit exceeds its profile");
 return out;
}

// Pilot and spectators see the same bank, angle and arm extension.
// Carry the wearable through the player's regular replicated pose.
export function aircrew(s,row){
 const local=s.wing||s.scout?.wing;
 if(local&&local.visible&&!local.nose)row(local);
 if(!s.company)return;
 for(const t of s.liveGuests||having("suit")){
  const a=t.suit;
  if(!a||a.weapon!==12||!a.linked||a.mine||a.mode!==2||t.player===me)continue;
  row({x:t.at.x,y:t.at.y,z:t.at.z,angle:a.pitch,yaw:Math.PI-t.rotation.y,span:a.pace,bank:a.stride,v:a.kick});
 }
}
export function writePilot(p,j,f){
 if(!Number.isFinite(p.x+p.y+p.z+p.angle+p.yaw+p.bank+p.v+p.span))return j;
 if(j+flightRows>f.length/12)return j;
 const angle=p.angle+.064+.063*p.span,c=Math.cos(angle);
 const x=-Math.sin(p.yaw)*c,y=Math.sin(angle),z=Math.cos(p.yaw)*c;
 for(let w=11;w<11+flightRows;w++){
  const i=12*j++;
  f[i]=p.x;f[i+1]=p.y;f[i+2]=p.z;f[i+3]=p.span;
  f[i+4]=x;f[i+5]=y;f[i+6]=z;f[i+7]=-p.bank;
  f[i+8]=p.v;f[i+9]=p.bank;f[i+10]=3;f[i+11]=w;
 }
 return j;
}
