import {P} from './mesh.mjs';
import {frontOf,frontage,floors,cream,timber,stone,iron} from './fronts.mjs';
import {historical} from './records.mjs';
import {homePalette,estate,homes,zheSheng} from './estate.mjs';
import {lifeProfile,housing,canteens} from './living.mjs';
import {facultyFinish,institutes} from './institutes.mjs';
import {classics,oldDoor,oldFinish} from './heritage.mjs';

export const finishProfile=f=>f.district?(lifeProfile(f)||facultyFinish[f.id]||oldFinish[f.id]||homePalette(f)):null;
export const entrance=id=>oldDoor.has(id)||homes.includes(id);

function silhouette(F,face,warm){
 const {f,r,wall,roof,rect,lip,beam,box}=F;
 const h=f.height;
 roof();
 // A rolled tile course, a continuous shadow gap and a lower fascia
 // separate the roof from the brick even in backlight.
 const e=warm?.81:.27;
 const tint=warm?0x594634:0x999080;
 lip(0,h-.14,e-.045,2*r+.078,.14,.38,tint);
 lip(0,h+.328,e+.055,2*r+.15,.105,.172,face[3]);
 if(warm&&r>2.7){
   const count=Math.max(3,Math.round(r*1.36));
   for(let j=0;j<count;j++){
    const x=(j+.5)*2*r/count-r;
    const tone=f.id==='334'?0xd49c43:0x875135;
    beam([x,h-.518,.095],[x,h-.091,.714],.118,tone);
    rect(x,h-.351,.298,.29,.148,0xa37548);
   }
   rect(0,h-.712,.115,r*2,.203,0x574234,P.lacquer);
 }
 // Shadow gap at the base plus a stone drip edge.
 wall();
 lip(0,.497,.148,r*2,.138,.152,warm?0xc2ae90:0xb4afa0);
}
function joinery(F,face,warm,front){
 const {r,f,lip,rect,beam,wall}=F;
 const [col,k,bay]=face;
 const w=2*r,n=Math.max(1,Math.round(w/bay)),b=w/n;
 const classical=k===P.classic||k===P.hall||k===P.sash;
 const double=k===P.hall;
 const shutter=['555','371','309','341','306','279','317','324','305','305a','308','241','280','378','304','332','329','345'].includes(f.id);
 const town=f.style==='villa'||f.style==='red'||f.style==='clinic';
 if(n<2||w<5.2)return;
 const windowWidth=b*(classical?.532:k===P.tower?.865:.71);
 const trim=warm?0xc6b38e:0xcecab8;
 const pipes=w>12&&w<94;
 const stoneBay=['537','571','565','555','334','333','341','306','309','371','350','387'].includes(f.id);
 floors(F,(y,Y,j)=>{
   const gutterX=r-.46;
   if(pipes){
     const c=warm?0x596556:0x95988a;
     beam([gutterX,y,.247],[gutterX,Y,.247],.117,c);
     rect(gutterX,y+.718,.315,.151,.063,iron);
   }
   if(f.style==='dorm'||f.style==='garden'||f.floors>10||f.style==='condo')return;
   if(!warm&&j%2&&!front)return;
   if(warm&&j>0)lip(0,y+.022,.098,w,.132,.114,town?0xb6855b:0xa48c72);
   if(b>5.2||!warm&&!front&&w>47)return;
   const sill=y+f.rise*(double?.102:.219);
   for(let i=0;i<n;i++){
     const a=(i+.5)*b-r;
     if(front&&j===0&&Math.abs(a)<2.38)continue;
     const head=y+f.rise*(classical?.9:.84);
     const aperture=windowWidth+.252;
     lip(a,sill-.045,.225,aperture+.062,.124,.246,trim);
     if(!warm)continue;
     if(shutter){
       const sw=Math.min(.457,(b-aperture)*.39);
       if(sw>.12)for(const side of [-1,1]){
         const x=a+side*(aperture+sw-.061)*.5;
         rect(x,sill+.082,.144,sw,f.rise*.553,f.id==='306'?0x375247:0x4e5041,P.shutters,sw,f.rise*.553,sw);
         rect(x,sill+.008,.139,sw+.026,.092,0x332e24);
         rect(x,sill+f.rise*.57,.148,sw+.022,.082,0x342a22);
       }
     }
     if(stoneBay||front){
       if(k===P.sash||k===P.college||k===P.tower){
         lip(a,head+.013,.151,aperture+.059,.133,.163,stoneBay?cream:stone);
         if(k===P.sash)for(const side of [-1,1])rect(a+side*(aperture*.5-.073),sill,.108,.119,head-sill,0xc5ac82);
       }else{
         rect(a,head-.082,.133,.235,.259,cream);
       }
       if(stoneBay&&j&&f.id!=='306'&&b>2.04){
         const ceramic=f.id==='537'||f.id==='555';
         rect(a,y+.162,.128,aperture-.029,.366,ceramic?f.id==='537'?0x658e99:0x8b7383:0xb37045,P.tracery,6,1);
         rect(a,y+.506,.134,aperture+.013,.063,trim);
       }
     }
   }
 });
}
export function fineArt(m,f,sign,bands,face){
 const warm=(historical.has(f.style)||f.style==='hotel'||f.id==='371')&&!['577','392'].includes(f.id);
 const main=frontOf(bands);
 if(!main)return;
 for(const edge of bands){
   if(!edge.outside||edge.wide<3.13)continue;
   const F=frontage(m,f,edge,sign);
   m.cell(f.x,f.z,2,Math.max(69,edge.wide,f.height));
   silhouette(F,face,warm);
   m.cell(f.x,f.z,1,Math.max(69,f.height,edge.wide));
   joinery(F,face,warm,edge===main);
 }
 m.cell(f.x,f.z,0,Math.max(69,f.height,main.wide));
 classics(m,f,sign,bands);
 institutes(m,f,sign,bands);
 estate(m,f,sign,bands);
 zheSheng(m,f,sign,bands);
 housing(m,f,sign,bands);
 canteens(m,f,sign,bands);
}
