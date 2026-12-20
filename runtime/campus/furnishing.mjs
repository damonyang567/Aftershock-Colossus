import {venueFurniture} from './venueFurniture.mjs';
import {amenityArt} from './amenityArt.mjs';
// Small parts are instanced with the transform and damage mask of the
// parent table, bank or bookcase. All dimensions below are in metres.
// LOD 0 for an occupied room, 1 through an opening, 2 across a street.
const dark=0x363e42,metal=0x6e7c7a,light=0xe7e2d2,oak=0xc98d5a,
  veneer=0xe3b27b,walnut=0x8b4c33,frame=0x644438,tea=0x397975,
  felt=0x30505c,sage=0xacc6b7,pale=0xd9dacb,rust=0x965335,blue=0x456a8b;
const linens=[0x759bb5,0xc18068,0x83a99d,0x587893,0xcaa886,0x646f9a];
const journals=[0xe5dbc2,0xb15142,0x508385,0x3f5670,0x976146,0xc5a34d];
const sides=[-1,1],half=Math.PI*.5;
export function furnishing(add,a,y,lod,seed){
 const C=Math.cos(a.angle),S=Math.sin(a.angle);
 const w=a.width,h=a.height,d=a.depth,W=w*.5,D=d*.5,g=a.variant||1,front=-Math.sign(g);
 const ice=linens[seed%linens.length],paper=journals[(seed+4)%journals.length];
 const near=lod===0,mid=lod<2;
 // Box position is the bottom centre relative to the furniture datum.
 function b(x,l,z,X,Y,Z,c,k=41,angle=0,t=0,tilt=0){
   add(a.x+x*C-z*S,y+l,a.z+x*S+z*C,X,Y,Z,c,k,a.angle+angle,t,tilt);
 }
 if(a.venue)return venueFurniture(b,a,lod,seed);
 if(a.extra)return amenityArt(a,b,lod,seed);
 function book(x,l,z,t=0){
   b(x,l,z,.192,.031,.254,paper,42,t);
   b(x,l+.01,z,.196,.013,.256,light,41,t);
 }
 function pc(x,t,z,f){
   b(x,t,z,.298,.028,.172,dark,44);
   b(x,t+.016,z,.064,.216,.064,dark,44);
   b(x,t+.166,z,.512,.32,.047,dark,44);
   b(x,t+.19,z+.025*f,.476,.279,.012,seed%4===0?0x7ebcbc:0x679fc7,48);
   if(near){
     b(x,t+.003,z+.23*f,.386,.025,.128,dark,44);
     b(x+.243,t+.003,z+.224*f,.058,.032,.091,metal,44);
     b(x+.213,t+.173,z+.026*f,.02,.006,.009,0xbdf6c4,47);
   }
 }
 function seat(x,z,f,colour,back=.37,office=false){
   const width=office?.483:.427;
   b(x,.407,z,width,.083,.425,colour,office?45:42);
   b(x,.543,z+.194*f,width,back,.058,colour,office?45:42);
   if(!near){b(x,.037,z,.089,.406,.082,dark,44);return;}
   if(office){
     b(x,.056,z,.063,.368,.07,metal,44);
     for(const t of [0,half])b(x,.047,z,.52,.037,.039,dark,44,t);
     for(const u of sides)b(x+.217*u,.019,z,.058,.055,.067,dark,44);
     b(x,.389,z+.196*f,.057,.321,.043,dark,44);
   }else for(let u of sides){
     b(x+u*.164,.026,z+.16*f,.034,.738,.036,dark,44);
     b(x+u*.164,.026,z-.14*f,.037,.393,.038,dark,44);
     b(x+u*.164,.023,z,.056,.031,.394,dark,44);
   }
 }
 if(a.seat){
   if(!mid)return;
   const office=a.tag==='officeChair',meal=a.tag==='canteenChair';
   const colour=meal?((seed+a.rank)%2?0x527d72:0xcf8758):
      office?felt:a.lab?dark:seed%3?0xab6d48:0x416961;
   seat(0,0,a.variant,colour,meal?.269:.308,office);
   return;
 }
 function cabinet(x,z,width,depth,t,f,c=oak){
   b(x,.025,z,width,t-.022,depth,c,42);
   if(!near)return;
   const n=Math.max(1,Math.round(width/.55));
   b(x,.035,z+f*depth*.5,width-.028,.092,.03,dark,44);
   for(let i=0;i<n;i++){
     const u=x+((i+.5)/n-.5)*width;
     b(u,.164,z+f*(depth*.5+.005),width/n-.037,t-.201,.038,veneer,42);
     b(u+.108,t*.56,z+f*(depth*.5+.032),.025,.184,.037,dark,44);
     b(u,t-.159,z+f*(depth*.5+.025),Math.min(.226,width/n-.064),.058,.02,light);
   }
 }
 function legs(x,z,X,Z,t){
   if(!near){
     for(let s of sides)b(x+s*(X*.5-.078),.017,z,.082,t-.047,Z*.8,metal,44);
   }else for(const s of sides)for(const v of sides)
     b(x+s*(X*.5-.062),.018,z+v*(Z*.5-.069),.053,t-.056,.053,metal,44);
 }
 function top(x,z,X,Z,t,c=oak){
   b(x,t-.099,z,X,.102,Z,c,42);
   if(mid){
      legs(x,z,X,Z,t);
      if(near)b(x,t-.105,z,X-.044,.025,Z-.034,walnut,42);
   }
 }
 function lab(x,z,f){
   b(x,h,z,.419,.249,.374,pale,44);
   b(x-.067,h+.041,z+.196*f,.217,.169,.032,0x598f96,48);
   if(!near)return;
   for(const s of sides){
     b(x+.133,h+.096+s*.047,z+.191*f,.067,.053,.057,dark,44);
     b(x-.267,h,z+s*.089,.061,.239,.062,0x8bacb7,44);
     b(x-.267,h+.216,z+s*.089,.074,.034,.069,tea,44);
   }
 }
 switch(a.tag){
 case 'pupil':case 'computer':case 'desk':case 'meal':case 'bench':{
   const study=a.tag==='computer',work=a.tag==='desk',meal=a.tag==='meal',test=a.tag==='bench';
   const f=work?front:-1;
   const n=work?1:Math.max(1,Math.floor(w/(study?1.12:test?1.5:meal?.865:.735)));
   const X=w/n,c=study?veneer:meal?0xecd4a8:work?oak:test?0x3c5959:0xd6a06b;
   top(0,0,w,d,h,c);
   if(!mid)break;
   if(!meal)b(0,test?.073:.373,-f*(D-.06),w-.077,test?h-.163:.298,.086,
                test?0xb9d2c6:work?walnut:study?0xc4b498:0x96745e,42);
   if(work)cabinet(-W+.327,0,.504,d-.12,h-.076,f,0xa06845);
   for(let i=0;i<n;i++){
     const u=(i+.5)*X-W;
     if(meal){
       if(!a.separateSeats)for(let s of sides)seat(u,s*(D+.211),s,(seed+i)%2?0x527d72:0xcf8758,.269);
       if(near&&i===0){
         b(u,h,0,.212,.122,.129,0xe5d4ae,42);
         b(u,h+.118,0,.088,.061,.026,light);
       }
       continue;
     }
     if(study||work&&seed%4!==1)pc(u+(work?.174:0),h,-f*(D-.21),f);
     if(test){
       cabinet(u,0,X-.059,d-.122,h-.098,-1,0xb6c7ba);
       lab(u,.113,f);
       if(near){
         b(u-.438,h,.29,.033,.582,.042,metal,44);
         b(u-.438,h+.538,.168,.042,.039,.294,metal,44);
         b(u-.438,h+.401,.042,.029,.16,.036,metal,44);
         b(u-.478,h+.002,.006,.398,.014,.365,dark,44);
       }
     }
     if(!a.separateSeats&&(!test||i%2===0))seat(u+(work?.123:0),f*(D+.202),f,work||study?felt:test?dark:seed%3?0xab6d48:0x416961,.308,study||work);
     if(near){
       if(i%2===1||work||test)b(u-X*.484,.037,0,.048,h-.115,d*.86,metal,44);
       if((work||!study&&!test)&&(i+seed)%3!==1)book(work?-W+.25:u-.13,h+.005,f*.056,.21);
       if((i*7+seed)%5===1){
          b(u+.237,h,f*.092,.079,.154,.074,0x749ba4,44);
          b(u+.237,h+.151,f*.092,.061,.037,.053,light);
       }
     }
   }
   break;
 }
 case 'loft':{
   // A welded steel bunk with bedding, a writing desk, drawer unit and
   // a drop ladder. Each bay gets a different blanket and book group.
   const f=front;
   b(0,1.537,0,w,.241,d,0x596c70,44);
   b(0,1.763,0,w-.107,.109,d-.089,light,45);
   b(.179,1.845,0,w-.587,.094,d-.117,ice,45);
   b(-W+.298,1.837,0,.363,.127,.693,pale,45);
   b(-W+.27,.024,0,.53,1.513,d-.062,oak,42);
   b(.213,.679,-f*.167,w-.566,.101,d-.391,veneer,42);
   if(!mid)break;
   for(let s of sides)for(let v of sides)b(s*(W-.046),.018,v*(D-.042),.056,2.053,.064,metal,44);
   b(-W+.271,.162,f*(D-.016),.452,1.361,.054,veneer,42);
   b(-W+.408,.679,f*(D+.017),.024,.156,.033,dark,44);
   b(0,1.965,f*(D-.044),w-.803,.047,.052,metal,44);
   for(const s of sides)b(s*(W-.432),1.707,f*(D-.037),.036,.276,.042,metal,44);
   if(!near)break;
   seat(.097,f*.46,f,seed%2?walnut:tea,.282);
   b(.145,1.21,-f*(D-.157),w-.791,.059,.289,veneer,42);
   b(.138,1.274,-f*(D-.146),w-.886,.262,.25,frame,46,0,23+seed%7);
   for(let t of sides)b(W-.292+t*.172,.031,f*(D+.026),.032,1.835,.047,metal,44);
   for(let i=1;i<=6;i++)b(W-.292,i*.242,f*(D+.041),.38,.038,.071,metal,44);
   if(seed%2===0)pc(.145,.784,-f*.272,f);
   else book(-.229,.783,.038,-.16);
   b(.237,1.931,0,.412,.025,d-.112,light,45);
   b(-W+.47,.886,-f*.36,.159,.133,.123,tea,42);
   b(-W+.47,1.013,-f*.36,.027,.18,.03,metal,44);
   break;
 }
 case 'bed':{
   const c=g===1&&a.variant?0x7ca4a1:ice;
   b(0,.158,0,w,.298,d,walnut,42);
   b(0,.41,0,w-.043,.181,d-.031,light,45);
   b(.211,.554,0,w-.497,.12,d+.019,c,45);
   b(-W+.048,.058,0,.097,.832,d+.025,oak,42);
   b(-W+.328,.563,0,.327,.146,d*.6,0xefe8d7,45);
   if(mid){
     b(.453,.658,0,.268,.034,d,light,45);
     for(let u of sides)for(let v of sides)b(u*(W-.109),.024,v*(D-.11),.115,.193,.118,frame,42);
     if(a.variant)for(let s of sides){
       b(.136,.737,s*D,w*.57,.054,.053,metal,44);
       for(let v of sides)b(.136+.53*v,.446,s*D,.04,.332,.039,metal,44);
     }
   }
   break;
 }
 case 'locker':case 'closet':
   cabinet(0,0,w,d,h,a.tag==='locker'||(a.tag==='closet'&&Math.abs(a.angle%Math.PI-half)<.01&&a.variant===1)?1:front,a.tag==='locker'?0x849592:oak);
   break;
 case 'coffee':
   top(0,0,w,d,h,walnut);if(near)book(0,h+.004,0,.242);
   break;
 case 'sofa':
   b(0,.113,0,w,.36,d,0x566b67,45);
   b(0,.458,D-.113,w,.435,.224,tea,45);
   if(mid)for(let s of sides){
     b(s*(W-.078),.437,0,.153,.187,d,sage,45);
     b(s*w*.21,.462,-.078,w*.412,.109,d-.243,0x698c88,45);
     if(near)b(s*w*.341,.57,.111,.384,.326,.163,s===1?ice:0xc9986e,45,s*.258);
   }
   break;
 case 'shelf':case 'rack':{
   const rack=a.tag==='rack';
   // Covers the whole stock. Inset spines use an atlas-free shader.
   b(0,.013,0,w,h,d,rack?dark:frame,rack?55:42);
   if(!mid)break;
   const n=Math.max(1,Math.ceil(w/(rack?.84:1.11)));
   for(let s of sides){
     if(!rack){
       const shelves=Math.max(3,Math.round((h-.2)/.358));
       for(let row=0;row<shelves;row++){
          const pitch=(h-.173)/shelves;
          b(0,.135+row*pitch,s*(D+.012),w-.059,pitch-.023,.05,frame,46,0,Math.round(w*17.2)+(row+seed)%5);
          b(0,.11+row*pitch,s*(D+.033),w,.031,.075,0xc4a176,42);
       }
     }
     for(let i=0;i<=n;i++){
       const u=-W+.037+(w-.074)*i/n;
       b(u,.024,s*(D+.019),.061,h-.016,.092,rack?metal:rust,rack?44:42);
       if(near&&i!==n)b(u+w/n*.47,h-.149,s*(D+.076),Math.min(w/n*.6,.32),.08,.023,light);
     }
   }
   if(near)for(let s of sides){
     b(s*(W+.013),.03,0,.038,h-.01,d+.04,rack?metal:0x8c4530,rack?44:42);
     b(s*(W+.037),h-.403,0,.018,.19,d*.675,pale,41);
     b(s*(W+.048),h-.348,0,.012,.021,d*.515,tea,44);
   }
   b(0,h,0,w+.061,.041,d+.154,rack?metal:0xb88557,42);
   break;
 }
 case 'board':case 'exhibit':case 'menu':{
   const board=a.tag==='board',can=a.tag==='menu';
   const lo=board?.946:can?1.685:.743,ht=Math.max(.51,h-lo);
   for(const s of sides){
     b(s*w*.41,0,0,.075,lo+.041,d+.022,board?frame:metal,board?42:44);
     if(near){
       b(s*w*.41,.021,0,.135,.073,d+.092,dark,44);
       b(s*w*.41,lo-.133,-.014,.098,.128,d+.038,metal,44);
     }
   }
   b(0,lo,0,w,ht,d,dark,44);
   b(0,lo+.036,-D-.011,w-.087,ht-.072,.032,board?0x25493e:can?0xae6d3b:0x386d69,board?49:48);
   if(mid){
     b(0,lo-.037,-D-.05,w+.077,.047,.197,pale,44);
     if(board&&w>3.2){
       b(w*.187,lo+.066,-D-.05,w*.489,ht-.136,.073,0x292e2d,44);
       b(w*.187,lo+.115,-D-.095,w*.47,ht-.219,.027,0x809fbb,59);
       b(-w*.314,lo+.023,-D-.127,.18,.044,.089,walnut,42);
       for(let s of sides)b(s*(W+.193),lo+.424,.017,.251,.543,.218,dark,44);
     }else for(let i=1;i<Math.ceil(w/1.2);i++)b(-W+i*w/Math.ceil(w/1.2),lo,-D-.027,.044,ht,.048,light,44);
   }
   break;
 }
 case 'podium':case 'lectern':case 'counter':{
   const can=a.tag==='counter',l=a.tag==='lectern'?.615:.029;
   b(0,l,0,w,h-l-.045,d,can?0xbad0c2:walnut,can?43:42);
   b(0,h-.091,0,w+.105,.104,d+.096,can?pale:oak,can?43:42);
   if(!mid)break;
   b(0,l+.107,-D-.02,w-.196,h-l-.338,.048,can?tea:0x995632,42);
   b(0,l+.156,-D-.049,w-.261,.039,.023,can?pale:veneer,42);
   if(can){
      b(0,h+.529,0,w+.004,.075,d*.759,metal,44);
      for(let t=0;t<w-.24;t+=1.162){
        b(t-W+.162,h,0,.054,.529,.055,metal,44);
        if(near)b(t-W+.554,h,-.093,.659,.071,.412,metal,44);
      }
   }else if(near){
     if(a.tag==='podium')pc(.202,h+.019,-.049,1);
     b(-w*.291,h,.017,.029,.335,.033,dark,44);
     b(-w*.291,h+.324,.064,.046,.059,.145,metal,44);
   }
   break;
 }
 case 'stage':
   b(0,.008,0,w,h,d,walnut,42);
   b(0,h-.012,0,w+.05,.048,d+.05,0xb47643,50);
   if(mid){
     b(W+.101,.017,0,.219,.262,d*.672,oak,42);
     b(W+.328,.017,0,.238,.135,d*.672,oak,42);
     for(let s of sides)b(W-.488,h,s*(D-.443),.467,.794,.433,dark,44);
   }
   break;
 case 'curtain':
   b(0,.027,0,w,.629,d,walnut,42);
   b(0,.647,0,w,h-.684,d,0x8b2e2a,53,0,194);
   b(0,h-.536,-.24,w,.462,.242,0xa53826,53,0,184);
   b(0,h-.56,-.268,w,.046,.247,0xc7a356,44);
   for(let s of sides)b(s*w*.427,.669,-.189,w*.139,h-.695,.37,0x792123,53,0,53);
   break;
 case 'audience':{
   const n=Math.max(1,Math.round(w/.642));
   b(0,.253,0,w,.239,d-.028,walnut,42);
   if(!mid){b(0,.481,-.214,w,.455,.145,0x972f27,45);break;}
   for(let i=0;i<n;i++){
     const u=(i+.5)*w/n-W;
     b(u,.472,0,w/n-.081,.089,.446,0xb04435,45);
     b(u,.473,-.249,w/n-.052,.493,.138,0x902f2b,45);
     if(near){
       b(u+w/n*.478,.127,0,.055,.566,.487,walnut,42);
       b(u,.015,0,.087,.285,.244,dark,44);
     }
   }
   break;
 }
 case 'case':case 'easel':{
   const art=a.tag==='easel';
   b(0,.028,0,w,h-.026,d,art?oak:walnut,42);
   b(0,h-.027,0,w+.046,.095,d+.054,light,41);
   if(!mid)break;
   if(art){
     b(0,h+.06,.012,w*.75,.794,.057,frame,42);
     b(0,h+.098,-.028,w*.71,.722,.041,0xe8dab7);
     b(0,h+.154,-.059,w*.52,.335,.038,ice,45);
     b(-w*.094,h+.231,-.083,w*.211,.433,.038,paper);
   }else{
     b(0,h+.059,0,w*.6,.063,d*.579,pale,41);
     b(0,h+.105,0,.259,.237,.26,rust,44);
     b(0,h+.342,0,.138,.097,.144,tea,44);
     b(0,h+.439,0,.227,.038,.226,rust,44);
     b(0,h+.069,-D+.101,.329,.091,.032,light);
   }
   break;
 }
 case 'court':{
   const w0=Math.min(w-.53,28),d0=Math.min(d-.47,15);
   b(0,.025,0,w,.046,d,0x378277,43);
   b(0,.067,0,w0,.034,d0,a.variant?0xc57442:0xc4965e,51);
   if(mid)for(let s of sides)b(0,.102,s*d0*.431,w0*.794,.008,.042,0xf7df98,41);
   break;
 }
 case 'hoop':{
   const t=g;
   b(0,.031,0,.608,2.887,.448,tea,44);
   b(0,2.763,t*.285,1.73,1.063,.124,pale,44);
   b(0,3.038,t*.358,.628,.415,.041,0xa83e28,44);
   b(0,3.067,t*.39,.534,.331,.037,pale,44);
   if(mid){
     for(let i=0;i<12;i++){
       const l=Math.PI*i/6;
       b(.23*Math.sin(l),3.027,t*.625+.23*Math.cos(l),.143,.045,.033,0xcb5a22,44,-l);
       if(near)b(.199*Math.sin(l),2.743,t*.625+.199*Math.cos(l),.013,.284,.016,light,41);
     }
   }
   break;
 }
 case 'stands':
   for(let i=0;i<3;i++){
     const v=g*(i-1)*d*.333;
     b(0,.022,v,w,(i+1)*.393,d*.336,0x898d82,41);
     if(mid)for(let k=0;k<7;k++){
       const x=(k-3)*.652;
       b(x,(i+1)*.393,v,.571,.173,.56,i%2?blue:tea,45);
       b(x,(i+1)*.393+.143,v+g*.22,.571,.353,.098,i%2?blue:tea,45);
     }
   }
   break;
 case 'tank':
   b(0,.021,0,w,h-.046,d,0x357f93,52);
   if(mid)for(let k=1;k<Math.round(d/2.2);k++)
     b(0,h-.029,(k/Math.round(d/2.2)-.5)*d,w-.21,.066,.053,k%2?0xdeb448:light,44);
   break;
 case 'rim':
   b(0,.011,0,w,h,d,0xb4cbc7,43);
   break;
 default:throw Error('No furnishing geometry for '+a.tag);
 }
}
