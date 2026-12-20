// One complete Last Ride Out community mailbox. The Spawn letter and its
// pad use the same mesh, with the world transform supplied by mailPacket.
const bronze=0x474746,aluminum=0x999993,enamel=0xcc4659;
const uv=[[0,0],[1,0],[1,1],[0,1]];
// Shared by the cabinet sheet metal and the clamp. The underside is last.
export const boxSides=[[4,5,7,6],[1,0,2,3],[0,4,6,2],[5,1,3,7],[7,3,2,6],[0,1,5,4]];
// CBU pairs. Concrete pad and approach share the local walking height.
// Dimensions above the pad are reconstructed from the 1.5–1.7 m tops.
function mailBank({b,frame,H,detail,walkGrade},p,n,count,walk=1.21,skew=0){
  const {xy}=frame(p,n),centre=xy(0,walk);
  // The private paths sit about 11 cm above grade. Public walks expose
  // the actual height of the outside bevel through walkGrade.
  const grade=q=>walkGrade?.(q)??H(...q)+.11;
  const ground=H(...p),base=Math.min(ground+.111,Math.max(ground+.066,grade(centre)+.023*walk));
  const pad=frame(p,n,base);
  const half=(.813*count+.5)*.5,lower=([x,y,z])=>[x,y-.206,z];
  // The pedestals share a level footing. Beyond the control joint,
  // slope each strip to the actual walk edge, including the inside of
  // the Rivendell curve. A fixed-depth slab cut across the footway here.
  const pour=(q,tint,light)=>b.face('concrete',tint,q,q.map(([x,,z])=>[x*.54,z*.54]),light);
  const cheek=(a,c)=>{
    const u=Math.hypot(a[0]-c[0],a[2]-c[2])*.54;
    b.face('concrete',0xaaa497,[a,c,lower(c),lower(a)],[[0,.11],[u,.11],[u,0],[0,0]],[.81,.83,.37,.31]);
  };
  // Keep the joint behind the heaped verge on the two short returns.
  const seam=Math.min(.33,walk-.188),broad=walk<1.55,neck=broad?half:.721;
  const column=x=>{
    const rim=Math.abs(x)===half,drop=rim?.009:0;
    const at=(d,h=0)=>pad.f(x,h-drop,d);
    const run=walk+skew*x,edge=xy(x,run);
    const h=grade(edge)-base;
    const row=[at(-.374,-.01),at(-.352),at(seam-.014),at(seam,-.006),at(seam+.014)];
    if(Math.abs(x)>neck){
      row.push(at(1.157),at(1.175,-.009));
    }else{
      if(!broad){
        row.push(at(1.157),at(1.175,-.009),at(1.193));
        if(walk>2.7){
          const mid=(run+1.193)*.5;
          row.push(at(mid-.014,h*.5),at(mid,h*.5-.006),at(mid+.014,h*.5));
        }
      }
      // The return disappears under the sidewalk bevel. Its leading
      // edge is tucked below the top surface, avoiding a second lip.
      row.push(at(run-.021,h+.006),at(run+.025,h-.004));
    }
    return row;
  };
  const cuts=[-half,-half+.02,...(broad?[]:[-neck]),0,...(broad?[]:[neck]),half-.02,half];
  const rows=cuts.map(column);
  const tone=[.62,.82,.94,.46,.92,...(broad?[]:[.93,.51,.94]),...(walk>2.7?[.93,.47,.94]:[]),.94,.54];
  const shade=(k,side)=>tone[k]*(side===0||side===rows.length-1?.71:1);
  for(let j=1;j<rows.length;j++){
    const a=rows[j-1],c=rows[j],last=Math.min(a.length,c.length)-1;
    for(let k=1;k<=last;k++)pour([a[k-1],a[k],c[k],c[k-1]],0xc6bfb2,
      [shade(k-1,j-1),shade(k,j-1),shade(k,j),shade(k-1,j)]);
    cheek(a[0],c[0]);cheek(c[last],a[last]);
  }
  for(const i of [0,rows.length-1,...(broad?[]:[2,rows.length-3])]){
    const row=rows[i];
    for(let k=row.length-1;k>(i===0||i===rows.length-1?0:6);k--){
      if(i<rows.length/2)cheek(row[k],row[k-1]);
      else cheek(row[k-1],row[k]);
    }
  }
  const {box,panel,f}=frame(p,n,base-.128);
  // The hoods almost touch. Follow the two outer returns across the
  // entire row, leaving the shallow approach and pad clear.
  const pitch=.813,edge=.403,back=-.244,front=.281;
  // The opaque pass discards back faces. Mirror both the winding and
  // the baked light at folded returns so the upper lip stays bright.
  function sideFace(side,tint,points,light){
    if(side>0){points.reverse();light?.reverse();}
    b.face('metal',tint,points,uv,light);
  }

  for(let i=0;i<count;i++){
    const x=(i-(count-1)/2)*pitch,alloy=i?0xaaa99f:0x9f9e95;

    box(x,.243,0,.297,.248,.295,bronze,'metal');
    box(x,.15,0,.359,.052,.36,0x464644,'metal');
    box(x,.962,0,.781,1.203,.46,0x69645d,'metal');
    // Folded drip edge, rain hood and shadow of the rolled sill.
    const hood=(s,z)=>f(x+edge*s,1.607-z*.073,z);
    b.face('metal',0xc5c3bc,[hood(-1,back),hood(-1,front),hood(1,front),hood(1,back)],uv,[.87,.97,1,.86]);
    // The rose enamel follows the turned lip around the hood. Even
    // edge-on to the letter, a runner can recognize the active cabinet.
    box(x,1.566,.268,.805,.038,.027,enamel,'metal');
    box(x,1.592,-.235,.805,.062,.023,enamel,'metal');
    for(const side of [-1,1]){
      const u=x+side*edge;
      sideFace(side,enamel,[f(u,1.551,back),f(u,1.551,front),hood(side,front),hood(side,back)],[.53,.62,1,.88]);
    }
    panel(x,.957,.232,.717,1.121,0x363532);
    for(const s of [-1,1])panel(x+s*.175,.958,.235,.34,1.105,alloy,'metal',[.58,.63,.9,.8]);
    // The outgoing slot and locker doors remain legible from across the street.
    panel(x+.175,1.454,.25,.244,.036,0x292828);
    for(const s of [-1,1])panel(x+s*.175,.536,.244,.32,.225,0x888780,'metal',[.54,.61,.9,.79]);
    detail(()=>{
      // Feather contact into the concrete instead of painting a black
      // rectangle. The four bolt bottoms buried in the plinth pay for it.
      const corners=[[-1,-1],[-1,1],[1,1],[1,-1]];
      const ring=(w,d)=>corners.map(([s,t])=>pad.f(x+s*w,.0015,t*d));
      const inner=ring(.179,.179),outer=ring(.49,.302);
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        b.face('shade',0xc6bfb2,[inner[i],outer[i],outer[j],inner[j]],uv,[.16,.84,.84,.16]);
      }
      // The pedestal is a folded hollow channel. The darker backing
      // and gasket on the master door stay legible at walking distance.
      panel(x,.254,.149,.202,.107,0x323332);
      panel(x,.254,.152,.183,.092,0x686964,'metal',[.53,.56,.86,.8]);
      box(x,.341,0,.564,.048,.375,0x393a39,'metal');
      box(x,.96,.246,.022,1.118,.029,0x75736c,'metal');
      box(x,1.185,.274,.023,.109,.033,0xadaea7,'metal');
      box(x,.385,.239,.778,.039,.033,0x86847f,'metal');
      box(x,1.55,.278,.799,.032,.028,0x524f49,'metal');
      // The outgoing flap has its own recess above the right stack.
      // Keep all sixteen tenant doors, two parcel lockers and the hood
      // inside the surveyed silhouette. No unit labels are reproduced.
      const throat=(x1,x2,y,z)=>[f(x+x1,y,z),f(x+x2,y,z)];
      const roll=throat(.303,.047,1.478,.276);
      b.face('metal',0xd4d1c6,[...throat(.047,.303,1.486,.242),...roll].reverse());
      b.face('metal',0x524f4a,[...roll,...throat(.047,.303,1.471,.274)]);
      b.face('metal',0xaaa99f,[...throat(.053,.297,1.436,.25),...throat(.297,.053,1.43,.266)].reverse());
      // Slightly dished faces catch a separate reflection at the fold.
      const lock=(u,y,z=.2455)=>{
        const face=Array.from({length:6},(_,j)=>{
          const a=j*Math.PI/3;
          return f(u+.017*Math.cos(a),y+.017*Math.sin(a),z);
        });
        b.face('metal',0xc3c2ba,face,null,[.88,1.11,1,.61,.38,.57]);
        panel(u,y,z+.0015,.005,.017,0x373736);
      };
      for(const s of [-1,1]){
        const u=x+s*.175;
        for(let j=0;j<8;j++){
          const pitch=s===1?.093:.104,y=.726+j*pitch;
          const tint=(i+j*5+s)%7===0?0xaaa496:alloy;
          const high=y+pitch*.5-.004,low=y-pitch*.5+.004;
          const edge=(half,v,d)=>[f(u-half,v,d),f(u+half,v,d)];
          const foot=edge(.16,low,.244),head=edge(.16,high-.004,.244);
          // The hood shades the top row. Lower doors catch bounced
          // light, with a little variation between individually pressed faces.
          const wash=j===7?.66:j===6?.86:.94+.035*((j*3+s+3)%4);
          b.face('metal',tint,[...foot,head[1],head[0]],null,[.71*wash,.64*wash,.96*wash,.91*wash]);
          b.face('metal',0xccc8bf,[...head,...edge(.163,high,.236).reverse()]);
          b.face('metal',0x565651,[...edge(.163,low-.003,.236),foot[1],foot[0]]);
          const inner=s===1?0:1;
          sideFace(-s,0x75736d,[foot[inner],head[inner],
            f(u-s*.163,high,.236),f(u-s*.163,low-.003,.236)]);
          lock(u-s*.117,y);
          panel(u+s*.085,y,.246,.056,.023,0xd1cdbd,'solid',[.86,.91,1,.96]);
        }
        panel(u,.561,.248,.285,.145,0xa5a59d,'metal',[.63,.67,.92,.94]);
        lock(u-s*.101,.566,.2495);
        box(u,.478,.266,.103,.023,.04,0x5b5b55,'metal');
        for(const side of [-1,1])box(x+.145*s,.183,.138*side,.028,.016,.028,aluminum,'metal',true);
        const v=x+s*.357;
        for(const y of [.519,1.327])box(v,y,.24,.018,.122,.027,0xaaab9c,'metal');
        const e=x+s*.392;
        sideFace(s,0x8e8a81,[f(e,.41,-.194),f(e,.41,.193),f(e,1.506,.193),f(e,1.506,-.194)],[.58,.64,1,.89]);
        const lip=e+s*.002;
        for(const z of [-.183,.183]){
          sideFace(s,0xb4b1a6,[f(lip,.404,z-.007),f(lip,.404,z+.007),f(lip,1.543,z+.007),f(lip,1.543,z-.007)],[.5,.65,1,.84]);
        }
      }
      panel(x,.96,-.233,.706,1.08,0x534f4a);
      panel(x,.969,-.236,.687,1.045,0x89867d,'metal',[.43,.59,1,.84]);
      panel(x,.97,-.238,.009,1.045,0x474744);
    });
  }
}


export function cabinet(emit){
 const b={face(kind,color,points,ignored,values){emit(points,null,color,false,values);}};
 function frame(p,n,base=0){
  const xy=(x,z)=>[x,z],f=(x,y,z)=>[x,y+base-2.055,z];
  function box(x,y,z,w,h,d,color,kind,buried=false){
   const points=Array.from({length:8},(_,k)=>f(x+(k&1?.5:-.5)*w,y+(k&2?.5:-.5)*h,z+(k&4?.5:-.5)*d));
   for(let j=0;j<(buried?5:6);j++){
    const light=color===enamel&&j<2?[.53,.61,1.09,.93]:null;
    emit(boxSides[j].map(i=>points[i]),null,color,false,light);
   }
  }
  function panel(x,y,z,w,h,color,kind,light){
   const points=[f(x-w/2,y-h/2,z),f(x+w/2,y-h/2,z),f(x+w/2,y+h/2,z),f(x-w/2,y+h/2,z)];
   if(z<0){points.reverse();light?.reverse();}
   emit(points,null,color,false,light);
  }
  return {xy,f,box,panel};
 }
 // Both decks and town streets meet the apron at the navigation plane.
 mailBank({b,frame,H:()=>0,walkGrade:()=>0,detail:draw=>draw()},[0,0],[0,1],1);
}
