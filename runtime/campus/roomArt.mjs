import {at,rect,baseY,ceilingY,useOf,floorFor,planFor} from './spaces.mjs';
import {flight} from './roomStock.mjs';
import {kit} from './roomKits.mjs';
import {pitchedArt} from './roofFrame.mjs';
import {atticFrame} from './ridges.mjs';
import {gymArt} from './arena.mjs';
import {venueArt} from './venueArt.mjs';
import {innerWalls} from './innerSkin.mjs';
import {furnishing} from './furnishing.mjs';

const half=Math.PI*.5,sides=[-1,1],trim=0x8d5b39,iron=0x527578;
const wallTint={lecture:0xe3e1d4,lab:0xd1dcd1,dorm:0xebe4d6,office:0xd9ddcf,clinic:0xd2e3dc,pool:0xcddfe2};
const floors={lab:0x9eb7af,library:0xb39271,hall:0x9d643e,residence:0xcb9763,hotel:0xc09e74,flat:0xcca679,
 dorm:0xd3caba,lecture:0xddd5be,gym:0xbe8653,study:0xc6ae8e,office:0xc6c0b3,dining:0xcdc6b8,pool:0x8cb7c4,lodge:0xbbbaae};
export const floorTint=use=>floors[use]||0xccc7b9;
export const INSTANCE_SIZE=48;
export function deckSlot(f,j){
 // j is the storey above this horizontal deck, from 0 to floor count.
 return j===f.floors?f.slot+f.levels-1:j===0||j%f.step?f.roomSlot+j:f.slot+j/f.step-1;
}
function outsideOpening(q,space,put){
 if(!space){put(q.x,q.z,q.w,q.d);return;}
 const x=q.x-q.w*.5,z=q.z-q.d*.5,X=x+q.w,Z=z+q.d;
 const i=Math.max(x,space.x-space.w*.5),k=Math.max(z,space.z-space.d*.5);
 const I=Math.min(X,space.x+space.w*.5),K=Math.min(Z,space.z+space.d*.5);
 if(i>=I||k>=K){put(q.x,q.z,q.w,q.d);return;}
 if(x<i)put((x+i)*.5,q.z,i-x,q.d);
 if(I<X)put((I+X)*.5,q.z,X-I,q.d);
 if(z<k)put((i+I)*.5,(z+k)*.5,I-i,k-z);
 if(K<Z)put((i+I)*.5,(K+Z)*.5,I-i,Z-K);
}
export function writer(){
 const groups=[];
 let a=new Float32Array(12*512),u=new Uint32Array(a.buffer),offset=0,link=0;
 function bind(slot,bit){
    const key=slot*256+bit;
    if(key!==link){
       if(groups.length)groups.at(-1).end=offset;
       groups.push({slot,bit,start:offset,end:offset});link=key;
    }
 }
 function add(x,l,z,w,h,d,col,k=41,angle=0,prop=0,slope=0){
   if(w<=.002||d<=.002||h<=.002)return;
   if(offset===a.length){
     const t=new Float32Array(a.length*2);t.set(a);a=t;u=new Uint32Array(t.buffer);
   }
   const i=offset;
   a[i]=x;a[i+1]=l+h*.5;a[i+2]=z;a[i+3]=Math.cos(angle);
   a[i+4]=w;a[i+5]=h;a[i+6]=d;a[i+7]=Math.sin(angle);
   u[i+8]=(k<<24)|col;u[i+9]=link;a[i+10]=prop;a[i+11]=slope;
   offset+=12;
 }
 return {bind,add,finish(){
   if(groups.length)groups.at(-1).end=offset;
   return {data:a.slice(0,offset),groups:groups.filter(g=>g.end>g.start),count:offset/12};
 }};
}
export function makeFloor(f,j,lod=0,words={},freed){
 const {bind,add,finish}=writer();
 const p=planFor(f),q=floorFor(f,j),use=useOf(f,j),set=kit(f,j);
 const y=baseY(f,j),Y=ceilingY(f,j),height=Y-y,t=p.stair;
 const ground=deckSlot(f,j),ceiling=deckSlot(f,j+1),slot=f.roomSlot+j;
 const near=lod===0,mid=lod<2;
 const warm=['library','residence','flat','hotel','gym','hall','study'].includes(use);
 function box(r,u,l,v,w,h,d,col,k=41,angle=0,prop=0){
   const [x,z]=at(r,u,v);
   add(x,l,z,w,h,d,col,k,angle+(r.spin?half:0),prop);
 }
 bind(ground,16);
 for(const r of p.rects){
   const area=rect(r,0,0,r.w,r.d);
   outsideOpening(area,j===1?q.venue?.opening:null,(x,z,w,d)=>outsideOpening({x,z,w,d},j>0?t?.space:null,(x,z,w,d)=>{
     add(x,y-.021,z,w,.042,d,floorTint(use),warm?50:43);
   }));
 }
 if(mid)for(const r of q.halls){
    for(const s of sides)box(r,0,y+.021,r.v+s*(r.d*.5-.152),r.w,.006,.093,0x747e75,43);
 }
 bind(ceiling,16);
 if(mid)for(const r of p.rects){
    const space=j<f.floors-1?t?.space:null;
    const area=rect(r,0,0,r.w,r.d);
    outsideOpening(area,j===0?q.venue?.opening:null,(x,z,w,d)=>outsideOpening({x,z,w,d},space,(x,z,w,d)=>{
       add(x,Y-.018,z,w,.042,d,0xe6e3d9,41);
    }));
    if(q.venue&&r===p.rects[0])continue;
    if(!near&&r.w<5||f.id==='369'&&r===p.rects[0])continue;
    const w=r===p.rects[0]&&space?r.w-t.length:r.w;
    const n=Math.max(1,Math.round(w/(height>6?6:4.22)));
    const m=Math.max(1,Math.round(r.d/(height>6?5.3:3.86)));
    const over=height>6;
    for(let i=0;i<n;i++){
       const u=-r.w*.5+(i+.5)*w/n;
       if(i&&height>3.26)box(r,u-w/n*.5,Y-.166,0,.238,.162,r.d,0xcdcabd);
       for(let k=0;k<m;k++){
          const v=((k+.5)/m-.5)*r.d,span=Math.min(over?2.29:1.296,w/n-.13);
          box(r,u,Y-.137,v,span,.128,.292,0x939c92,44);
          box(r,u,Y-.154,v,span-.056,.035,.238,0xffedce,47);
          if(near){
            box(r,u,Y-.164,v,span-.056,.024,.029,0xb5aa91,44);
            for(let s of sides)box(r,u+s*(span*.5-.059),Y-.176,v,.036,.06,.296,0xc2c6bb,44);
          }
       }
    }
 }
 if(q.walls.length){
   bind(slot,1);
   const colour=wallTint[use]||0xe1d9c4;
   for(const h of q.walls){
     const span=h.spin?h.d:h.w;
     box(h,0,y+.014,0,span,height-.019,.197,colour);
     box(h,0,y+.024,0,span,.107,.225,warm?trim:0x716f5f,42);
     if(near){
       box(h,0,y+.131,0,span,.785,.21,warm?0xcca177:0xc6cfbb,warm?42:41);
       box(h,0,y+.916,0,span,.038,.234,warm?trim:0x79978c,42);
       box(h,0,Y-.123,0,span,.113,.229,0xf0ead8,41);
     }
   }
   if(mid)for(const r of q.rooms){
     if(!r.door)continue;
     const v=-r.side*(r.d*.5+.09),top=Math.min(2.312,height-.27);
     box(r,0,y+top,v,r.door+.12,height-top-.013,.189,colour);
     box(r,0,y+top-.084,v,r.door+.235,.117,.289,trim,42);
     for(let s of sides){
       box(r,s*(r.door*.5+.042),y,v,.114,top,.275,trim,42);
       if(near)box(r,s*(r.door*.5+.017),y,v,.044,top,.293,0xd79e6b,42);
     }
     if(near&&words[use]!==undefined){
       const v0=v-r.side*.123;
       // A half turn presents the printed front towards the aisle.
       box(r,0,y+top+.042,v0,1.039,.266,.048,0xffffff,54,r.side<0?0:Math.PI,words[use]);
     }
   }
 }
 if(t&&j<f.floors-1&&mid){
   bind(slot,8);
   const pieces=flight(f,j);
   for(const s of pieces){
     add(s.x,s.y-.011,s.z,s.w,.033,s.d,0xc3bdac,43);
     if(s.step<0||!near)continue;
     const side=s.step<t.count*.5?-1:1;
     box(t.r,s.u+side*(t.step*.5-.044),s.y+.022,side*.686,.037,.009,1.244,0x65584b,44);
     box(t.r,s.u,s.y+.01,side*.092,.043,.839,.043,iron,44);
     box(t.r,s.u,s.y+.818,side*.092,t.step+.026,.068,.085,trim,42);
   }
 }
 innerWalls(add,bind,f,j,y,Y,use,lod,wallTint[use]||0xe5dbc8);
 // Small objects which don't warrant an extra solid share their room's
 // bank. Where there is no furniture bank use the actual deck instead.
 for(let side=0;side<2;side++){
   const stock=set.some(a=>(a.k&1)===side&&a.core);
   if(stock)bind(slot,2<<side);else bind(ground,16);
   for(let i=0;i<set.length;i++){
     const a=set[i];if((a.k&1)!==side||freed?.has(i))continue;
     if(near&&!['board','exhibit','curtain','menu','tank','rim','court'].includes(a.tag)){
       const desk=['desk','bench','meal','pupil','computer'].includes(a.tag);
       const spread=a.seat?.176:.329;
       add(a.x,y+.022,a.z,a.width+spread,.003,a.depth+(desk&&!a.separateSeats?.842:a.seat?.148:.354),floorTint(use),58,a.angle,ground*2+(warm?1:0));
     }
     furnishing(add,a,y,lod,(f.index*53+i*109+j*41)%10099);
   }
 }
 if(f.id==='369')gymArt(f,q.rooms[0],y,height,add,bind,lod,words);
 if(q.venue)venueArt(q.venue,y,Y,ceiling,slot,add,bind,lod,words);
 if(j===f.floors-1&&mid&&f.ridge>.81){
   const frame=atticFrame(f);
   if(frame){
      bind(ceiling,16);
      const floor=Math.round((f.top+f.height)*40)/40;
      for(const r of p.rects){
        box(r,0,floor-.009,0,r.w,.021,r.d,0x837b68,43);
      }
      bind(f.slot+f.levels-1,32);
      pitchedArt(add,f,frame,Math.round((f.top+f.height)*40)/40,lod);
   }
 }
 return finish();
}

export function singleFixture(f,j,index,slot,lod=0){
 const a=kit(f,j)[index],{bind,add,finish}=writer();
 bind(slot,1);
 furnishing(add,a,baseY(f,j),lod,(f.index*53+index*109+j*41)%10099);
 return finish();
}
