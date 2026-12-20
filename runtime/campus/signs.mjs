import {mipTexture,paper} from './ground.mjs';
export function inscriptions(){
 const words=new Map();
 // Large signs use individual glyphs in a local atlas. No external fonts or photos.
 function plate(m,a,b,c,d,text,scheme=0){
   const key=scheme+'/'+text;
   if(!words.has(key))words.set(key,{text,scheme,order:words.size});
   const j=words.get(key).order;
   if(j>=256)return;
   const u=(j%8)/8,v=Math.floor(j/8)/32;
   m.quad(a,b,c,d,0xffffff,scheme===6?26:scheme===7?27:15,.1242,-.03095,0,u+.0005,v+.0311);
 }
 function upload(device){
   const page=paper(4096,4096),p=page.getContext('2d',{alpha:false});
   p.textAlign='center';p.textBaseline='middle';
   for(const {text,scheme,order} of words.values()){
     if(order>=256)continue;
     const [paper,ink]=[['#e5d4b1','#683625'],['#ebe4d7','#a32f27'],['#384841','#f8dda2'],['#832f22','#f5d993'],['#286660','#e4ead8'],['#faf5e7','#33454b'],['#000000','#ffe492'],['#000000','#efeacf']][scheme];
     const x=order%8*512,y=Math.floor(order/8)*128;
     p.fillStyle=paper;p.fillRect(x,y,512,128);
     if(scheme===7){
       // Circular garden emblem, drawn in the atlas at the same physical
       // size in both axes. No photo, remote font or institution logo file.
       p.save();p.translate(x+256,y+64);p.scale(4,1);
       function dot(r,c){p.beginPath();p.arc(0,0,r,0,2*Math.PI);p.fillStyle=c;p.fill();}
       dot(63,ink);dot(60,'#1f5c43');dot(57,ink);dot(42,'#1f5c43');
       p.fillStyle=ink;p.fillRect(-2,-13,4,34);
       for(const t of [-1,1]){
         p.beginPath();p.moveTo(0,2);p.lineTo(22*t,-12);p.lineWidth=3;p.strokeStyle=ink;p.stroke();
         for(const [u,v,r] of [[0,-17,12],[10,-15,9],[20,-10,8],[25,-7,6]]){
            p.beginPath();p.ellipse(t*u,v,r,r*.72,0,0,Math.PI*2);p.fill();
         }
       }
       p.font='bold 13px serif';p.fillText('1924',0,26);
       p.fillStyle='#225c43';p.font='bold 14px "KaiTi",serif';
       for(let j=0;j<4;j++){
         p.save();p.rotate((j-1.5)*.47);p.fillText('中山大学'[j],0,-49);p.restore();
       }
       p.restore();continue;
     }
     if(scheme!==6){p.strokeStyle=ink;p.lineWidth=2.5;p.strokeRect(x+6,y+7,500,114);}
     p.fillStyle=ink;
     p.font='bold '+(scheme===6?113:94)+'px "STKaiti","KaiTi","SimSun",serif';
     if(scheme===6){
       p.save();p.translate(x+256,y+64);p.scale(4,1);
       p.fillText(text,0,4,116);p.restore();continue;
     }
     const dx=476/(text.length+.12);
     for(let i=0;i<text.length;i++)p.fillText(text[i],x+256+(i-(text.length-1)*.5)*dx,y+67,dx*.96);
   }
   return mipTexture(device,page,6,'SYSU / cast inscriptions');
 }
 return {plate,upload,words};
}
