// The reticle reads the exact span returned by the same ray as the tool.
// Match its material and six bounds, including smaller surviving slices.
// Do not select a desk behind a wall or a chair that has already moved.
import {features,UNIT,CELLS} from './records.mjs';
import {kit} from './roomKits.mjs';
import {baseY,ceilingY} from './spaces.mjs';
import {fixtureStock} from './roomStock.mjs';

export const titles={
 desk:'办公桌',locker:'储物柜',pigeonholes:'文件格',hallChair:'等候椅',water:'饮水机',
 console:'边柜',officeChair:'办公椅',bookcase:'书柜',copier:'复印机',plantpot:'盆栽',
 bed:'床',closet:'衣柜',nightstand:'床头柜',vanity:'梳妆台',board:'黑板',podium:'讲台',
 pupil:'课桌',classChair:'课椅',loft:'高架床',sofa:'沙发',coffee:'茶几',shelf:'书架',
 writing:'书桌',bench:'实验台',teaSet:'茶座',counter:'餐台',menu:'菜单牌',
 meal:'餐桌',canteenChair:'餐椅',stage:'舞台',curtain:'舞台幕布',lectern:'演讲台',
 audience:'礼堂座席',exhibit:'展板',case:'展柜',computer:'电脑桌',poolLocker:'更衣柜',
 poolBench:'长凳',poolGear:'泳具架',hoop:'篮球架',stands:'看台',daisTable:'主席台桌',
 clinical:'器械柜',trolley:'手推车',screen:'屏风',easel:'画架',rim:'池沿',rack:'机柜'
};
const bounds=[];
function index(){
 for(const f of features){
   if(!f.district||f.collar)continue;
   let x=Infinity,z=Infinity,X=-Infinity,Z=-Infinity;
   for(let k=0;k<f.bars.length;k+=4){
      x=Math.min(x,f.bars[k]);z=Math.min(z,f.bars[k+1]);
      X=Math.max(X,f.bars[k+2]);Z=Math.max(Z,f.bars[k+3]);
   }
   bounds.push({x,z,X,Z,f});
 }
}
// Cache only nearby floor plans. Keys use the first cell of the hit so a
// freshly cut fragment is also found if the source spanned several tiles.
const bins=new Map(),tile=(x,z)=>Math.floor(x/96)*1024+Math.floor(z/96);
function stock(f,j){
 const slot=f.roomSlot+j;
 if(bins.has(slot))return bins.get(slot);
 const layer=new Map(),h=baseY(f,j),top=ceilingY(f,j);
 const set=kit(f,j);
 for(let i=0;i<set.length;i++){
   const a=set[i];if(!a.core)continue;
   for(const r of fixtureStock(a,h,top)){
     const part={a,r,i,f,j};
     for(let x=Math.floor(r[0]/96);x*96<r[3];x++)
       for(let z=Math.floor(r[2]/96);z*96<r[5];z++){
         const k=x*1024+z;
         if(!layer.has(k))layer.set(k,[]);
         layer.get(k).push(part);
       }
   }
 }
 if(bins.size>=10)bins.delete(bins.keys().next().value);
 bins.set(slot,layer);
 return layer;
}
export function targetPart(a){
 if(!a||a.length<7)return null;
 if(!bounds.length)index();
 const x=(a[0]+a[3])*.5,z=(a[2]+a[5])*.5,h=(a[1]+a[4])*.5/CELLS;
 for(const b of bounds){
   if(x<b.x-1||x>b.X+1||z<b.z-1||z>b.Z+1)continue;
   const f=b.f,j=Math.floor((h-f.top)/f.rise);
   if(j<0||j>=f.floors||a[1]<Math.round(baseY(f,j)*CELLS)||a[4]>Math.round(ceilingY(f,j)*CELLS))continue;
   const list=stock(f,j).get(tile(a[0],a[2]));
   if(!list)continue;
   for(const t of list){
     const r=t.r;
     if(r[6]===a[6]&&a[0]>=r[0]&&a[1]>=r[1]&&a[2]>=r[2]&&a[3]<=r[3]&&a[4]<=r[4]&&a[5]<=r[5])return t;
   }
 }
 return null;
}
export function aimInfo(aim,tool,held){
 if(held&&tool===12)return ['','已抓取','右键放下 · 左键抛出'];
 if(!aim.hit)return ['远空','',''];
 const d=aim.d/UNIT,range=d.toFixed(1)+' m';
 if(d>32)return [range,'',''];
 const hit=targetPart(aim.part);
 const name=hit?(hit.a.lab?'实验凳':titles[hit.a.tag]||''):'';
 const help=tool===12?'右键拿起':tool===1?'左键切割':tool===7&&d<=6.5?'左键敲击':'';
 return [range,name,name?help:''];
}
