// Distinct room kits for residences, work spaces, the outpatient room
// and the swimming-area annex. All small parts are local to the same
// physical group. b() measures the bottom of each box, in metres.
const wall=0xe9e0cc,oak=0xb87e4e,walnut=0x7b4930,chestnut=0x935231,
 cloth=0x657d76,green=0x24594e,mist=0xbcd8d1,steel=0x879795,grey=0x454f4e,brass=0xb68b53;
const sides=[-1,1];
export function amenityArt(a,b,lod,seed){
 const {tag,width:w,height:h,depth:d}=a,W=w*.5,D=d*.5,near=lod===0,mid=lod<2;
 const book=(x,y,z,col=green,angle=0)=>b(x,y,z,.182,.043,.241,col,42,angle);
 const wheel=(x,z,r=.065)=>b(x,.022,z,r,r,.097,grey,44);
 function jar(x,y,z,skin,top=wall){
    b(x,y,z,.088,.127,.091,skin,44);b(x,y+.126,z,.072,.046,.079,top,44);
    b(x,y+.034,z+.045,.074,.063,.011,wall);
 }
 function drawer(x,y,z,W,H,col=oak){
   b(x,y,z,W,H,.053,col,42);
   b(x,y+H*.551,z+.044,Math.min(.148,W*.497),.022,.037,brass,44);
 }
 function frame(x,y,z,U,V,c){
   b(x,y,z,U,V,.071,walnut,42);
   b(x,y+.04,z+.042,U-.079,V-.081,.041,c,41);
 }
 if(tag==='plantpot'){
   const tw=h-.371;
   b(0,.019,0,w*.75,.348,d*.75,seed%2?0xa45133:0xbfa56d,43);
   b(0,.308,0,w*.84,.078,d*.84,chestnut,42);
   b(0,.382,0,w*.728,.022,d*.721,0x493927,41);
   if(!mid){b(0,.377,0,w*.813,tw,d*.818,green,45);return;}
   for(let i=0;i<(near?17:6);i++){
     const phi=2.4*i+seed*.292,r=.065+.025*(i%5),height=tw*(.456+.067*(i%7));
     const x=r*Math.cos(phi),z=r*Math.sin(phi);
     const v=height*.524;
     b(x*.56,.396,z*.56,.024,v,.024,0x436342,42,phi);
     b(x,.382+v*.944,z,height*.642,.06,.115,[0x3b7b4d,0x285b43,0x5d803d][i%3],45,phi,0,.391+(i%4)*.192);
   }
   return;
 }
 if(tag==='poolLocker'){
   b(0,.043,0,w,h-.046,d-.15,0x415d66,44);
   const n=6,step=w/n,t=(h-.166)*.5;
   for(let j=0;j<2;j++)for(let k=0;k<n;k++){
      const x=(k+.5)*step-W,y=.117+j*t;
      const c=[0x27758a,0x98c6c4,0x4294a6,0x477987][(k+j+a.code)%4];
      b(x,y,D-.067,step-.023,t-.022,.095,c,44);
      if(!near)continue;
      b(x+.037,y+t-.192,D-.009,.145,.077,.029,wall,70,0,(k+1+j*n+(seed%9)*12)%99+1);
      b(x+.094,y+.443,D,.073,.111,.076,0x343d42,44);
      b(x+.094,y+.474,D+.038,.042,.048,.024,brass,44);
      for(let v=0;v<3;v++)b(x,y+.076+v*.041,D-.011,step*.514,.013,.032,grey,44);
   }
   return;
 }
 if(tag==='poolGear'){
    b(0,.042,-D+.045,w-.038,h-.127,.085,0x698688,44);
    for(const s of sides)b(s*(W-.048),.037,0,.072,h-.064,d,0x627a7b,44);
    for(let j=0;j<4;j++)b(0,.114+j*.595,0,w,.063,d,0x89a8ac,44);
    const n=Math.max(3,Math.floor(w/.316)),dx=(w-.27)/n;
    for(let i=0;i<n;i++){
      const x=(i+.5)*dx-(w-.27)*.5;
      b(x,.186,0,dx*.722,.409,d*.791,i%2?0xc4652d:0x27818b,45);
      if(!mid)continue;
      for(let j=0;j<4;j++)b(x,.786+j*.115,.034,dx*.889,.101,d*.87,(j+i)%2?0xe2bc54:0x4c89b8,45);
    }
    if(mid)for(let i=0;i<2;i++){
       const x=(i-.5)*w*.49;
       b(x,1.315,.065,.512,.518,.152,0xe25a2e,69);
       b(x+.239,1.317,.085,.056,.421,.229,0x52758e,44);
    }
    return;
 }
 if(tag==='poolBench'||tag==='hallChair'){
   const wood=tag==='poolBench';
   for(const t of sides){
     b(t*w*.33,.019,0,.081,.389,d*.826,grey,44);
     b(t*w*.33,.014,0,.163,.051,d-.023,steel,44);
   }
   b(0,.304,0,w-.073,.101,.156,grey,44);
   if(wood){
     for(let k=-1;k<=1;k++)b(0,.389,k*.177,w,.068,.162,0xc28343,42);
     if(near&&seed%3===1){
        b(W-.462,.456,0,.577,.071,.344,mist,45);
        b(W-.436,.522,0,.531,.079,.361,wall,45);
     }
   }else{
     const n=Math.max(1,Math.round(w/.596)),pitch=w/n;
     for(let i=0;i<n;i++){
       const x=(i+.5)*pitch-W,color=seed%3?0x487691:cloth;
       b(x,.364,.048,pitch-.043,.118,d-.139,color,45);
       b(x,.469,-D+.087,pitch-.048,h-.481,.116,color,45);
       if(near){
         b(x,.386,-D+.021,pitch-.084,.154,.048,steel,44);
         b(x,.109,-D+.154,.063,.314,.083,grey,44);
         b(x+.242,.46,.023,.036,.162,.061,steel,44);
         b(x+.242,.601,.026,.053,.045,.424,grey,44);
       }
     }
   }
   return;
 }
 if(tag==='screen'){
   for(const s of sides){
     b(s*(W-.07),.042,0,.032,h-.057,.033,steel,44);
     b(s*(W-.07),.057,0,.034,.039,d,steel,44);
     for(const t of sides)wheel(s*(W-.07),t*(D-.061),.052);
   }
   b(0,h-.038,0,w,.042,.042,steel,44);
   b(0,.334,.005,w-.161,h-.402,.072,0x9accc3,53,0,w*32);
   b(0,.311,.005,w-.155,.071,.085,green,45);
   return;
 }
 if(tag==='trolley'){
   for(const x of sides)for(const z of sides){
     b(x*(W-.046),.045,z*(D-.056),.036,h-.049,.033,steel,44);
     if(near)wheel(x*(W-.046),z*(D-.056));
   }
   for(const y of [.144,.477,h-.119]){
     b(0,y,0,w,.038,d,0xc4c4b5,44);
     b(0,y+.029,D-.008,w,.049,.019,steel,44);
   }
   if(near){
     for(let k=-1;k<=1;k++)jar(k*.16,h-.065,.085,k?0x5a959e:0xa86c31);
     b(0,.526,.033,.456,.133,.197,wall);
   }
   return;
 }
 if(tag==='water'){
   b(0,.02,0,w,.988,d,0xdee2d9,44);
   b(0,.919,0,w+.019,.102,d+.013,0x95aeb2,44);
   b(0,1.019,0,w*.787,.357,d*.786,0x6495a6,44);
   if(!mid)return;
   b(0,.497,D,.33,.343,.063,0x293e4d,44);
   b(0,.496,D+.042,.32,.039,.105,steel,44);
   for(let t of sides)b(.068*t,.742,D+.063,.051,.132,.078,t<0?0xb54129:0x4f7ba7,44);
   if(near)for(let k=0;k<4;k++)b(0,1.083+k*.074,0,w*.808,.019,d*.812,0x85b5c6,44);
   return;
 }
 if(tag==='copier'){
   b(0,.034,0,w,.826,d,0xc8ccc7,44);b(0,.811,0,w,.163,d,grey,44);
   b(0,.974,0,w*.913,.082,d*.948,wall,44);
   b(.041,1.046,-.064,w*.721,.102,d*.655,0x839594,44);
   if(!mid)return;
   for(let j=0;j<3;j++)drawer(0,.12+j*.174,D-.014,w-.084,.154,0xd6d8cf);
   b(-.013,.678,D-.005,w-.124,.125,.061,grey);
   b(.103,.679,D+.068,w*.496,.016,.193,wall);
   b(-.202,.913,D+.041,.257,.145,.082,grey,44);
   b(-.202,.925,D+.086,.217,.111,.016,0x6ea8af,48);
   return;
 }
 if(tag==='nightstand'){
   b(0,.045,0,w,h-.067,d,walnut,42);
   b(0,h-.047,0,w+.029,.059,d+.029,oak,42);
   if(mid){
     for(let j=0;j<2;j++)drawer(0,.101+j*.231,D-.011,w-.031,.218);
     b(-.078,h,.058,.177,.046,.169,brass,44);
     b(-.078,h+.044,.058,.036,.337,.033,brass,44);
     b(-.078,h+.309,.058,.287,.212,.279,0xffcf81,47);
     if(near)b(-.078,h+.311,.058,.293,.025,.286,0xc58951,42);
   }
   return;
 }
 if(tag==='teaSet'){
   b(0,.66,0,1.222,.097,.774,walnut,42);
   for(let t of sides){
      b(t*.477,.037,0,.087,.633,.612,walnut,42);
      b(t*.832,.381,0,.441,.098,.532,chestnut,42);
      b(t*.998,.424,0,.077,.506,.527,walnut,42);
      if(!mid)continue;
      b(t*.832,.458,0,.389,.075,.514,cloth,45);
      b(t*.997,.776,0,.086,.224,.54,cloth,45);
      for(const x of sides)for(const z of sides)b(.832*t+x*.163,.022,.193*z,.05,.364,.049,walnut,42);
      b(t*.247,.764,.094,.135,.091,.125,wall,43);
   }
   if(near){
      b(0,.758,-.114,.141,.137,.151,0x955137,43);
      b(0,.896,-.114,.125,.029,.134,chestnut,43);
      b(.116,.824,-.114,.099,.052,.054,chestnut,43);
      book(.417,.756,-.158,green,.214);
   }
   return;
 }
 const tall=tag==='bookcase'||tag==='pigeonholes'||tag==='clinical';
 if(tall){
   const mail=tag==='pigeonholes',med=tag==='clinical',c=med?mist:walnut;
   const n=mail?6:5,p=(h-.144)/n;
   b(0,.046,-D+.048,w,h-.073,.091,c,42);
   for(const t of sides)b(t*(W-.037),.033,.018,.079,h-.046,d,c,42);
   for(let i=0;i<=n;i++)b(0,.073+p*i,0,w,.052,d,c,42);
   if(!mid)return;
   if(!mail)for(const t of sides)drawer(.226*w*t,.124,D-.064,w*.441,p-.073,med?0xb5c2b4:oak);
   for(let j=mail?0:1;j<n;j++){
     const y=.137+p*j;
     if(mail){
       for(let i=-1;i<=1;i++){
         b(i*w*.237,y,0,.032,p-.039,d,oak,42);
         const h=(i+j+7)%3;
         b((i+.5)*w*.237,y,.024,w*.177,.047+h*.04,d*.876,wall,41);
       }
     }else if(med){
       for(let i=0;i<8;i++){
          const x=(i-3.5)*(w-.22)/8;
          if(near&&i%2===1)jar(x,y,.095,(i+j)%4?0x73a399:0xdeb05c);
          else b(x,y,.069,.118,.15,.184,i%2?mist:wall);
       }
     }else b(0,y,0,w-.168,p-.079,d*.866,green,46,0,Math.max(6,Math.round(w*17)+j%3));
   }
   return;
 }
 const writing=tag==='writing',vanity=tag==='vanity',video=tag==='console';
 if(!writing&&!vanity&&!video)throw Error('Unknown room furnishing '+tag);
 const t=video?.514:.778;
 b(0,.044,-D+.071,w-.088,t-.054,.125,walnut,42);
 b(0,t-.089,0,w,.122,d,oak,42);
 for(let s of sides)b(s*(W-.062),.038,0,.106,t-.076,d,walnut,42);
 const n=video?3:1;
 for(let i=0;i<n;i++){
   const x=video?((i+.5)/n-.5)*(w-.28):-W+.348;
   const w0=video?(w-.29)/3:.435;
   b(x,.048,0,w0,t-.13,d-.042,walnut,42);
   if(mid)for(let k=0;k<2;k++)drawer(x,.081+k*(t-.177)*.5,D-.04,w0-.035,(t-.19)*.5);
 }
 if(video){
    b(0,t+.019,-.057,w*.39,.065,d*.57,grey,44);b(0,t+.079,-.054,.085,.169,.072,grey,44);
    b(0,t,-.079,w*.788,.211,.078,0x302f2d,44);
    const h=.424*w;
    b(0,t+.175,-.08,w*.798,h,.107,0x1a2424,44);
    b(0,t+.209,-.013,w*.764,h-.076,.031,0x54819d,71);
 }else{
   frame(0,t+.106,-D+.074,w-.137,h-t-.108,vanity?0x7f9b99:0xcead83);
   if(vanity){
      if(near){jar(W-.187,t+.042,-.072,0x78aca4);jar(W-.319,t+.042,.014,0xb8ae75);}
      b(0,t+.109,-D+.171,w-.236,h-t-.194,.041,0x94b2b4,44);
   }else{
      b(-w*.18,t+.21,-D+.207,w*.467,.612,.131,0x786741,46,0,17);
      b(.268*w,t+.192,-D+.174,w*.269,.689,.092,0xf4e0bc,41);
      if(near){
         book(.11,t+.047,.076,green,.079);
         book(.126,t+.086,.086,chestnut,-.093);
         b(-W+.217,t+.044,.027,.081,.197,.094,grey,44);
         for(let i=-1;i<=1;i++)b(-W+.218+i*.018,t+.22,.028,.011,.096,.013,i?green:brass,42);
      }
   }
 }
}
