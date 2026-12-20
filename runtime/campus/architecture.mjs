import {flags,features,gates,tierY,historical} from './records.mjs';
import {P,TAU,axes,random} from './mesh.mjs';
import {signature} from './landmarks.mjs';
const campusRed=[0xa3523b,0x8a3e31,0xb76041,0xa34e34,0x975444];
const warm=[0xd5c3a0,0xd2c8b3,0xcaba9d,0xe4d6b7,0xdad3bc];
const jade=[0x315d50,0x466954,0x40654c,0x537260,0x376254];
export function profile(f){
  const k=f.index%5,style=f.style;
  const look=finishProfile(f);
  if(look)return look;
  if(f.id==='W301319547')return [0xd3bca4,P.dorm,3.58,0x9b9082];
  const red=campusRed[k],buff=warm[k],roof=jade[k];
  if(style==='basin')return [0xe2dac6,P.render,5.9,0xb7b8b2];
  if(style==='martin')return [0xaa6445,P.classic,3.27,0x315b48];
  if(style==='grant')return [0xab573b,P.hall,3.58,0x4a6948];
  if(style==='black')return [0x473e3b,P.classic,3.33,0x405846];
  if(style==='library')return [0x9e4b34,P.college,3.78,0x486850];
  if(style==='hotel')return [0xb6654a,P.red,3.67,0x405348];
  if(historical.has(style))return [red,style==='college'?P.red:P.classic,3.39,roof];
  if(['faculty','letters','art','garden','gym'].includes(style))return [red,style==='garden'?P.garden:P.college,3.34,0xaa9f8b];
  if(style==='finance')return [0xb19e88,P.tower,3,0x837e76];
  if(style==='guest')return [0xb96047,P.tower,3.72,0x786e61];
  if(style==='song'||style==='crescent')return [0xaf6f54,P.tower,3.35,0x5d765f];
  if(style==='center')return [0xdccdb2,P.tower,3.37,0xa29e8f];
  if(style==='dorm'||style==='flats')return [buff,P.dorm,3.56,0x918879];
  if(style==='lodge'||style==='shed')return [0xb69273,P.classic,3.44,0x505954];
  if(style==='condo')return [f.district?red:buff,P.tower,3.06,0x938e88];
  return [buff,P.college,3.62,0x999487];
}
const isOpen=f=>gates.has(f.style);
const advanced=new Set(['chapel','arena']);
import {crest,plant} from './roofwork.mjs';
import {sides} from './fronts.mjs';
import {fineArt,entrance,finishProfile} from './elevations.mjs';
function shell(m,f,sign){
 const [col,k,bay,roof]=profile(f),old=historical.has(f.style);
 const h=f.height,st=f.style,rand=random(f.index*2917+15);
 const bands=sides(f);
 const caption=bands.filter(a=>a.outside).sort((a,b)=>b.wide-a.wide)[0];
 const light=old?0xe2c697:0xd7cbb6;
 const sideColour=old?0x813e2c:col;
 const roofSlot=f.slot+f.levels-1;
 const feature=f.district&&f.id.length>0;
 const eaves=old?.81:.27;
 const broad=[4,5,19].includes(k);
 for(const edge of bands){
  const {wide:w,side,at,angle}=edge;
  const bit=1<<side,windows=Math.max(1,Math.round(w/bay));
  const wMat=w<1.7||!edge.outside&&w<3?P.brick:k;
  const key=Math.floor(37*rand())+.37*f.index;
  for(let j=0;j<f.levels;j++){
    const low=tierY(f,j),high=tierY(f,j+1);
    m.link(f.slot+j,bit);
    const base=low===0?f.low-f.top-.113:low;
    m.quad(at(0,base),at(w,base),at(w,high),at(0,high),
       col,wMat,windows,(high-base)/f.rise,key,0,base/f.rise);
    if(w>2.8&&feature){
      m.link(f.slot+j,flags.deck);
      const ledge=old?.175:st==='dorm'?.32:.18;
      const c1=at(0,high-.16,ledge),c2=at(w,high-.16,ledge);
      m.quad(c1,c2,at(w,high,ledge),at(0,high,ledge),light,0);
      m.quad(at(0,high-.17),at(w,high-.17),c2,c1,0x97816f);
    }
  }
  if(w>2.2&&feature){
    m.link(roofSlot,flags.roof|flags.deck);
    const A=at(0,h+.07,eaves),B=at(w,h+.07,eaves);
    m.quad(at(0,h-.17),at(w,h-.17),B,A,old?0x685044:light);
    m.quad(A,B,at(w,h+.44,eaves),at(0,h+.44,eaves),old?roof:0xc5bca8,old?2:0,w,.37);
    m.quad(at(0,h+.38),at(w,h+.38),at(w,h+.44,eaves),at(0,h+.44,eaves),roof,2,w,.56);
    m.link(f.slot,bit);
    m.quad(at(0,f.low-f.top-.12,.073),at(w,f.low-f.top-.12,.073),at(w,.58,.073),at(0,.58,.073),
      old?0xa18e78:0x998f7b,P.render,w,1);
    if(w>=7&&edge.outside){
      for(const a of [0,w]){
        for(let j=0;j<f.levels;j++){
          m.link(f.slot+j,bit);
          const y=tierY(f,j),Y=tierY(f,j+1),shift=a?.27:-.27;
          m.quad(at(a,y,.102),at(a-shift,y,.102),at(a-shift,Y,.102),at(a,Y,.102),old?0xb68058:0xbfa98f,0);
        }
      }
    }
  }
  if(!edge.outside||!feature)continue;
  // Recessed porches at a bay, separate real door and lintel planes.
  if(!entrance(f.id)&&w>8.1&&(edge===caption||w>24)&&!['basin','garden','gym','dorm','condo'].includes(st)&&
       !['335','350','333','334','274','487','109','359','301','275','583'].includes(f.id)){
    m.link(f.slot,bit);
    const centre=w*.5,r=Math.max(1.1,Math.min(2.37,w*.13));
    const head=Math.min(3.15,f.rise*.77);
    m.quad(at(centre-r,0,.15),at(centre+r,0,.15),at(centre+r,head,.15),at(centre-r,head,.15),0x213732,P.glass,2,1.9);
    const a=at(centre,head+.04,.62);
    m.box(a[0],a[1],a[2],2*r+1.06,.22,1.48,light,P.stone,angle,2);
    for(const b of [-1,1]){
      const o=at(centre+b*(r+.22),0,.99);m.box(o[0],o[1],o[2],.32,head+.07,.32,old?0x844133:light,old?1:0,angle);
    }
    if(f.name&&f.district&&f.name.length<12&&w>=13&&edge===caption){
      const words=f.name.replace('南校园',''),len=Math.min(7.4,Math.max(2.4,words.length*.66))*.5;
      sign.plate(m,at(centre+len,head+.31,.19),at(centre-len,head+.31,.19),
         at(centre-len,head+1.18,.19),at(centre+len,head+1.18,.19),words,old?2:0);
    }
  }
 }
 m.link(roofSlot,flags.roof|flags.deck);
 const cap=f.cap,H=f.top+h+.09;
 for(let i=0;i<cap.length;i+=6){
   m.tri([cap[i],H,cap[i+1]],[cap[i+2],H,cap[i+3]],[cap[i+4],H,cap[i+5]],roof,P.render);
 }
 if(f.hips.length){
   const [points,tris]=f.hips;
   const p=i=>[points[i*3],H+.26+points[3*i+1],points[i*3+2]];
   for(let i=0;i<tris.length;i+=3)m.tri(p(tris[i]),p(tris[i+1]),p(tris[i+2]),roof,P.roof);
   crest(m,f);
 }else if(h>9&&f.id!=='350'){
   const a=f.bars;
   let u=0;
   for(let i=4;i<a.length;i+=4)if((a[i+2]-a[i])*(a[i+3]-a[i+1])>(a[u+2]-a[u])*(a[u+3]-a[u+1]))u=i;
   let x=(a[u]+a[u+2])/80,z=(a[u+1]+a[u+3])/80;
   const ang=caption.angle;
   if(!f.district)m.box(x,H,z,5.4,1.9,4.55,col,0,ang);
   if(!f.district)m.box(x,H+1.9,z,5.65,.17,4.8,light,0,ang);
   else if(!['474','104','408','503','301'].includes(f.id))plant(m,f,x,z,ang);
 }
 // Pilasters and sunshades retain their own depth close to the camera.
 if(!feature)return;
 fineArt(m,f,sign,bands,[col,k,bay,roof]);
 m.cell(f.x,f.z,1,76);
 for(const {wide:w,side,at,angle,outside} of bands){
   if(!outside||w<9)continue;
   const n=Math.max(2,Math.round(w/bay)),bit=1<<side;
   if((old||broad||st==='garden')&&h<38){
     for(let i=0;i<=n;i+=old?1:2){
       const x=i*w/n;
       for(let j=0;j<f.levels;j++){
         m.link(f.slot+j,bit);
         const y=tierY(f,j),Y=tierY(f,j+1);
         m.quad(at(x-.18,y,.16),at(x+.18,y,.16),at(x+.18,Y,.16),at(x-.18,Y,.16),sideColour,old?1:0,.36,Y-y);
         m.quad(at(x-.18,y,.16),at(x-.18,y,0),at(x-.18,Y,0),at(x-.18,Y,.16),sideColour);
       }
     }
   }
 }
}
export function architecture(m,sign){
  for(const f of features){
    const boundary=f.district&&Math.abs(f.x)>330;
    if(boundary)m.crop(Math.sign(f.x));
    m.cell(f.x,f.z,0,Math.max(29,f.height,Math.sqrt(f.bars.length)*6));
    if(!isOpen(f)&&!advanced.has(f.style))shell(m,f,sign);
    m.cell(f.x,f.z,0,72);
    signature(m,f,sign);
    if(boundary)m.crop(0);
  }
}
