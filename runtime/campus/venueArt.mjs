// Shared conversion for both galleries. Panels, railing and proscenium
// belong to the real walls. Lamps and cornices use the deck above.
// No shell, trim or shadow spans the auditorium aperture.
const sides=[-1,1],quarter=Math.PI*.5;
const walnut=0x774532,gilt=0xc69c5e,plaster=0xf0e0bc,plaster2=0xd8bb8b,
  timber=0x99593c,iron=0x2e3333,shade=0x34272a,ivory=0xffeac0;
export function venueArt(q,y,Y,ceiling,slot,add,bind,lod,words){
 const {small,upper,width,back,end,lip,border,angle,split,door,shape}=q;
 const H=Y-y,near=lod===0,mid=lod<2;
 // v is the cross-aisle coordinate. Layers have their own origin y.
 const box=(u,l,v,w,h,d,c,kind=41,turn=0,prop=0,tilt=0)=>{
    const p=shape(u,v,w,d);
    add(p.x,y+l,p.z,w,h,d,c,kind,angle+turn,prop,tilt);
 };
 const front=(u,l,v,w,h,d,c,kind=41,prop=0,tilt=0)=>box(u,l,v,w,h,d,c,kind,quarter,prop,tilt);
 const sign=(u,l,v,w,h,k)=>{if(words[k]!==undefined)front(u,l,v,w,h,.019,0xffffff,66,words[k]);};
 const lamp=(u,l,v,w,h,d)=>box(u,l,v,w,h,d,ivory,47);
 const railTone=small?0xe0c5a0:0x683728;
 bind(slot,1);
 for(const a of q.pieces){
   const {u,v,width:w,depth:d}=a;
   if(a.tag==='jamb')continue; // dressed by the proscenium and speaker towers
   if(a.tag==='step'){
      box(u,0,v,w,a.h,d,walnut,42);box(u,a.h-.026,v,w+.034,.046,d+.036,small?0xb94838:0xd29263,45);
      box(u-w*.5-.017,a.h-.047,v,.017,.025,d+.022,gilt,44);
   }else if(a.tag==='rail'){
      box(u,0,v,w,a.h-.076,d,railTone,small?41:42);
      box(u,a.h-.091,v,w+.057,.095,d+.047,walnut,42);
      box(u,a.h-.181,v,w+.03,.018,d+.03,gilt,44);
      if(mid&&w<d){
        const n=Math.round(d/.99);
        for(let i=0;i<n;i++){
          const z=v+d*((i+.5)/n-.5);
          box(u+.073,.117,z,.016,.586,d/n-.051,small?0xc49f7a:0x99512e,42);
          if(near)box(u+.091,.16,z,.009,.503,d/n-.144,small?0xe5cda7:0x78412b,42);
        }
      }
   }else if(a.tag==='pillar'){
      box(u,0,v,w,H,d,0xe6d5b5);
      for(const [l,h,r,c] of [[.0,.139,.104,plaster2],[.143,.119,.059,plaster2],[H-.397,.142,.084,plaster2],[H-.255,.111,.128,plaster],[H-.144,.144,.196,plaster2]]){
        box(u,l,v,w+r,h,d+r,c);
      }
   }else{
      box(u,0,v,w,H,d,small?plaster:timber,small?41:61);
      if(mid){
        box(u,.016,v,w+.036,.217,d+.036,walnut,42);
        box(u,H-.177,v,w+.051,.163,d+.053,small?plaster2:0x6a3a2e,42);
      }
   }
 }
 if(!mid)return;
 for(const t of sides){
    const v=t*width;
    for(const s of sides)box(split+s*door*.5,0,v,.104,2.46,.244,walnut,42);
    box(split,2.424,v,door+.135,.139,.271,walnut,42);
    box(split,2.563,v,door+.008,H-2.563,.179,small?plaster:timber,41);
    box(split,2.662,v-t*.096,.446,.163,.05,0x2d9871,47);
    if(near)box(split,2.716,v-t*.129,.275,.051,.023,0xc3f1c7,47);
    if(small){
      // Tall paired drapes and narrow sill mouldings along both aisles.
      for(let i=0;i<3;i++){
         const x=-1.674+i*3.77,z=v-t*.118;
         box(x,.304,z,2.807,H-.787,.138,walnut,42);
         box(x,.371,z-t*.077,2.666,H-.956,.062,0xffe2aa,57,0,i+4);
         for(let j=-1;j<=1;j++)box(x+j*.663,.397,z-t*.128,.052,H-.992,.092,0xa7784e,42);
         box(x,H-.442,z-t*.228,3.024,.087,.073,walnut,42);
         box(x,H-.467,z-t*.246,2.879,.043,.066,gilt,44);
         for(const d of sides){
           box(x+d*1.218,.296,z-t*.213,.624,H-.72,.156,0xc4a16c,53,0,32);
           box(x+d*1.237,1.299,z-t*.301,.616,.099,.05,0xd9bc79,44);
           if(near)box(x+d*1.056,.331,z-t*.132,.254,H-.837,.069,0xe4d1a7,53,0,14);
         }
         box(x,.246,z-t*.178,2.97,.095,.253,plaster2);
      }
    }else{
      for(let i=0;i<9;i++){
        const u=-8.95+i*2.783,z=v-t*.105;
        for(let j=0;j<5;j++)box(u,.164+j*(H-.261)/5,z,2.707,(H-.261)/5-.017,.259,
           (i+j)%2?0xb16e47:0xaa623d,61);
        box(u-1.111,.169,z-t*.176,.478,H-.169,.332,0x724130,42);
        if(near)box(u-.831,.169,z-t*.198,.056,H-.169,.136,gilt,44);
        if(upper&&i%3!==2){
          box(u,1.424,z-t*.317,.574,.849,.431,0x2c2a2a,44);
          for(let n=0;n<6;n++)box(u,1.492+n*.124,z-t*.537,.491,.045,.026,0x403d39,44);
        }
      }
    }
 }
 // Screens occupy their real wall storey; the two parts of a damaged
 // proscenium can no longer float above a destroyed lower wall.
 if(small){
   if(!upper){
     front(end-.05,.613,0,10.132,H-.604,.173,0xdccdad);
     front(end-.151,.606,0,5.447,H-.651,.224,0x373532,44);
     front(end-.278,1.168,0,5.191,H-1.336,.068,0x4c7561,68);
     sign(end-.323,2.113,0,3.48,.871,'swasey');
     sign(end-.325,1.658,0,3.928,.326,'stage');
     for(const s of sides){
        front(end-.25,.718,s*3.392,1.181,H-.819,.152,0x65939f,68);
        for(let k=0;k<3;k++)front(end-.335,.934+k*.18,s*3.392,1.144,.065,.044,0xadc5b2,44);
        front(end-.473,.594,s*4.311,.421,H-.589,.356,plaster2);
        front(end-.472,H-.37,s*4.311,.626,.326,.59,plaster);
        front(end-.607,2.84,s*5.151,.493,.462,.346,iron,44);
     }
   }else{
     front(end-.083,0,0,9.183,H,.171,plaster);
     for(const s of sides){
       front(end-.185,.12,s*4.29,.53,H-.12,.387,plaster2);
       front(end-.21,H-.44,s*4.29,.752,.41,.582,plaster);
     }
     front(end-.181,.07,0,7.952,.269,.172,plaster2);
     front(end-.227,.197,0,7.65,.047,.173,gilt,44);
     front(end-.192,1.058,0,1.328,1.328,.026,0xf8ebc9,67,1);
     for(const t of sides)front(end-.238,1.644,t*2.15,2.439,.041,.073,gilt,44);
   }
   // Three timber arches under the rear gallery. The middle doorway is open.
   if(!upper){
     for(const s of sides){
       front(back+.13,.181,s*2.886,3.56,2.462,.186,0x8d6644,42);
       front(back+.237,.362,s*2.886,3.48,2.124,.067,0x9eb1ac,57,5);
       for(let j=0;j<3;j++)front(back+.292,.292,s*(j*.84+2.057),.082,2.34,.071,walnut,42);
     }
     for(let j=-1;j<=1;j++){
       const v=j*3.36,l=2.515;
       for(let n=0;n<12;n++){
          const a=(n/12-.5)*Math.PI,b=((n+1)/12-.5)*Math.PI;
          const x=1.65*Math.sin(a),z=1.65*Math.sin(b),h=.673*Math.cos(a),k=.673*Math.cos(b);
          front(back+.331,l+(h+k)*.5,v+(x+z)*.5,Math.hypot(z-x,k-h)+.034,.119,.233,walnut,42,0,Math.atan2(k-h,z-x));
       }
     }
     front(back+.206,3.24,0,10.87,H-3.227,.23,walnut,42);
     front(back+.338,3.405,0,.476,.476,.042,0xe8dbc2,67);
   }
 }else{
   const center=end-.204;
   front(center,0,0,18.792,H,.39,0x201e23,45);
   for(const t of sides){
      front(center-.298,0,8.414*t,1.515,H,.247,0x214338,53,57);
      front(center-.645,0,9.818*t,1.41,H,1.105,0xa0633b,61);
      front(center-.712,0,9.029*t,.192,H,1.177,0x78422e,42);
      if(!upper){
         front(center-1.366,1.66,t*10.017,2.54,1.566,.191,0x232733,44);
         front(center-1.476,1.732,t*10.017,2.395,1.406,.069,0x588b78,68);
         sign(center-1.534,2.165,t*10.017,1.83,.491,'sunyat');
         front(center-1.091,0,t*10.27,2.193,1.612,1.16,0x244437,53,39);
      }
   }
   if(!upper){
      front(center-.298,.909,0,14.63,H-.901,.117,0xbfa05f,68);
      sign(center-.393,1.796,0,8.39,1.54,'leung');
   }else{
      front(center-.298,0,0,14.63,1.787,.117,0xbfa05f,68);
      sign(center-.382,.237,0,8.396,.514,'stage');
      front(center-.749,1.844,0,18.606,.554,.342,0x254c3c,53,136);
      front(center-1.026,2.388,0,20.975,H-2.378,.891,0x98603d,61);
      front(center-1.544,2.419,0,20.871,.093,.152,0xc78c57,44);
      for(let i=-9;i<=9;i++){
         front(center-.974,1.624,i*.861,.27,.291,.511,iron,44);
         front(center-1.236,1.682,i*.861,.163,.163,.063,0xffedb3,47);
      }
   }
 }
 bind(ceiling,16);
 if(!upper){
    // Finish the vertical fascia of the 325 mm gallery slab. The
    // projected jambs stand on their own full-height blocking stock.
    if(small){
       front(end-.086,H-.006,0,11.236,.34,.31,plaster2);
       front(end-.294,H+.036,0,10.272,.117,.172,plaster);
       front(end-.332,H+.179,0,10.86,.064,.127,gilt,44);
    }else{
       front(end-.204,H-.006,0,18.793,.339,.39,0x201e23,45);
       front(end-.502,H-.009,0,14.631,.344,.118,0xbfa05f,68);
       bind(slot,1);
       for(const t of sides){
          front(end-.502,H-.005,t*8.414,1.515,.339,.247,0x214338,53,57);
          front(end-.849,H-.004,t*9.818,1.41,.339,1.105,0xa0633b,61);
          front(end-.916,H-.004,t*9.029,.192,.339,1.177,0x78422e,42);
       }
       bind(ceiling,16);
    }
    const n=small?7:15;
    for(let i=0;i<n;i++){
       const v=border*((i+.5)/n-.5)*1.786;
       for(let k=0;k<(small?1:3);k++)lamp(lip-.631-k*2.31,H-.133,v,.117,.036,.117);
    }
    front(lip+.045,H-.148,0,border*2+.42,.135,.316,small?plaster:timber);
    if(near)front(lip+.206,H-.103,0,border*2,.033,.026,gilt,44);
    for(const t of sides)for(let i=0;i<(small?6:9);i++){
       const u=lip+(end-lip)*(i+.43)/(small?6:9);
       lamp(u,H-.083,t*(width+border)*.5,.146,.066,.146);
    }
    return;
 }
 const length=end-back;
 if(small){
   // Shallow segmented cove above the central aisle and two chandeliers.
   const rise=.643,wide=4.084;
   for(let i=0;i<18;i++){
     const a=-wide+i*wide/9,b=a+wide/9;
     const h=rise*(1-a*a/(wide*wide)),k=rise*(1-b*b/(wide*wide));
     front((end+back)*.5,H-1.012+.5*(h+k),(a+b)*.5,Math.hypot(b-a,k-h)+.01,.112,length,
        0xe9d9b7,41,0,Math.atan2(k-h,b-a));
   }
   for(const s of sides){
     box((end+back)*.5,H-1.013,s*4.624,length,.428,1.123,0xd9c39c);
     lamp((end+back)*.5,H-1.012,s*3.987,length,.161,.113);
     for(let i=0;i<13;i++){
       const u=back+length*(i+.55)/13;
       box(u,H-.893,s*2.967,.29,.192,.297,plaster2,44);
       lamp(u,H-.928,s*2.967,.218,.057,.219);
     }
   }
   for(const u of [-1.56,3.893]){
     const top=H-1.096;
     box(u,top-.493,0,.061,1.346,.061,gilt,44);
     for(let row=0;row<4;row++){
        const r=[.368,.721,.535,.274][row],y0=top-.551-row*.214;
        const n=near?22:11;
        for(let i=0;i<n;i++){
          const a=i*Math.PI*2/n,U=u+Math.cos(a)*r,V=Math.sin(a)*r;
          box(U,y0,V,.092,.068,6.61*r/n,gilt,44,a);
          box(U,y0-.151,V,.071,.185,5.27*r/n,ivory,47,a);
        }
     }
     lamp(u,top-1.453,0,.131,.321,.142);
   }
 }else{
   for(let j=0;j<9;j++){
     const u=back+length*(j+.5)/9;
     box(u,H-.47,0,length/9-.049,.421,width*2,0xc58259,61);
     for(let i=-7;i<=7;i++){
        const v=width*i/8;
        box(u,H-.569,v,.254,.112,.256,iron,44);
        lamp(u,H-.591,v,.212,.053,.215);
     }
     if(j%2===0)lamp(u+.843,H-.521,0,.063,.087,16.393);
   }
 }
}
