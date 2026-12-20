// Art built in each physical bench / dais transform, including moving
// pieces handled by roomMotion. The central aisle stays a metre wide.
const sides=[-1,1],bronze=0xb59562,walnut=0x70402c,steel=0x303330;
export function venueFurniture(b,a,lod,seed){
 const small=a.venue===1,w=a.width,d=a.depth,h=a.height,W=w/2,D=d/2,near=lod===0;
 if(a.tag==='daisTable'){
   b(0,.019,0,w,.767,d,0x155e42,45);
   b(0,.763,0,w+.031,.029,d+.021,0x247354,45);
   b(0,.026,.332,w,.694,.026,0x146347,53,0,127);
   if(near)for(let i=-1;i<=1;i++){
      const x=i*w*.31;
      b(x,.793,.11,.254,.119,.046,0xd4ac93,41);
      b(x-.072,.797,-.115,.225,.011,.141,0xe6e2ca,41,.073);
      b(x+.207,.791,.134,.069,.186,.072,0x7ea39d,44);
      b(x+.207,.977,.134,.057,.031,.059,0xfaf4d8,45);
      b(x+.207,.849,.134,.071,.054,.074,0xb53d35,45);
   }
   return;
 }
 if(a.tag==='stage'){
   b(0,.013,0,w,h-.01,d,walnut,42);
   b(0,h-.084,0,w+.039,.056,d+.06,bronze,44);
   b(0,h-.017,0,w+.048,.045,d+.036,small?0xb12b2c:0xb98152,small?45:50);
   if(lod===2)return;
   for(let j=0;j<Math.round(d/.86);j++)
     b(-W-.018,.069,-D+.45+j*.86,.035,h-.235,.791,0x845038,42);
   const v=small?-3.39:-6.251;
   b(-.256,h,v,.561,1.044,.836,0x5a3628,42);
   b(-.256,h+.064,v,.616,.118,.912,0x734832,42);
   b(-.266,h+1.008,v,.708,.086,.943,0x885436,42);
   b(-.547,h+.311,v,.051,.621,.618,0x174c3e,42);
   b(-.587,h+.633,v,.033,.284,.284,0xe3c48e,44);
   b(-.628,h+.711,v,.051,.121,.128,0x286449,42);
   for(const s of sides){
     b(-.214,h+1.079,v+s*.187,.031,.311,.033,steel,44);
     b(-.181,h+1.375,v+s*.187,.154,.057,.061,steel,44);
   }
   // A line of flower boxes across the small hall. Speaker cabinets
   // and monitor wedges sit downstage at the larger auditorium.
   if(small){
      b(-W+.146,h+.014,0,.32,.107,5.877,0x315437,45);
      if(near)for(let i=0;i<64;i++){
        const z=-2.826+i*.09,t=(i*47+seed)%109/109;
        b(-W+.154,h+.081,z,.23,.073+.124*t,.087,0x48753d,45,t*.61);
        b(-W+.123,h+.156+t*.091,z,.148,.085+.047*t,.102,t<.23?0xe0bb59:0xbf4346,45,t*.87);
      }
   }else for(const s of sides){
     for(let j=0;j<2;j++){
       const v=s*(2.947+j*4.63);
       b(-W+.462,h+.01,v,.557,.332,.848,0x25282b,44,s*.061);
       if(near)for(let k=0;k<9;k++)
          b(-W+.162,h+.089+k*.021,v,.02,.009,.773,0x454849,44,s*.061);
     }
     for(let j=0;j<3;j++)b(.202,h+.02+j*.749,s*(D-.441),.88,.73,.64,steel,44);
   }
   return;
 }
 const n=Math.max(1,Math.floor(w/(small?.561:.59))),pitch=w/n;
 const cloth=small?0x9c997a:0xac4a32,frame=small?0x734735:0x774031;
 b(0,.231,0,w,.176,.273,frame,42);
 if(lod===2){
   b(0,.39,0,w,.127,.524,cloth,45);
   b(0,.473,-.243,w,.509,.137,cloth,45);return;
 }
 for(let i=0;i<n;i++){
   const x=(i+.5)*pitch-W,seat=small?(i%3?0xb4a88a:0xb7ac91):0x405576;
   b(x,.407,.029,pitch-.088,.117,.477,seat,45);
   b(x,.453,-.241,pitch-.061,.548,.127,frame,42);
   b(x,.522,-.229,pitch-.102,.445,.158,seat,45);
   b(x,.492,-.312,pitch-.098,.472,.029,cloth,45);
   if(near){
      if(!small){
         b(x,.671,-.332,pitch-.164,.046,.023,0x733b2a,44);
         b(x,.871,-.333,.081,.037,.018,bronze,44);
      }
      b(x,.023,0,.098,.349,.27,steel,44);
      b(x,.023,0,.274,.048,.32,steel,44);
      for(const s of small?sides:[1]){
        b(x+s*(pitch*.5-.024),.319,.054,.039,.39,.187,frame,42);
        b(x+s*(pitch*.5-.024),.662,.037,.053,.063,.483,small?walnut:0xba7345,42);
      }
   }
 }
}
