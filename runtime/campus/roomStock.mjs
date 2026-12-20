// Local stock uses the same half-open 40 cell/metre lattice as the shell.
// The room plan is also used by the renderer, so desks, partitions,
// landings and stair openings cannot drift between two layout generators.
import {count,subtract} from '../../aftershock-src/solid/runs.js';
import {features,CELLS,tierY} from './records.mjs';
import {roomPosts} from './interiorPosts.mjs';
import {rect,baseY,ceilingY,floorFor,planFor} from './spaces.mjs';
import {gymStock} from './arena.mjs';
import {amenityStock} from './amenityStock.mjs';
import {kit} from './roomKits.mjs';
import {chairStock} from './studyChairs.mjs';
const px=u=>Math.round(u*CELLS);
export function rectangle(b,y,Y,m,density=1){
 const a=[px(b.x-b.w*.5),px(y),px(b.z-b.d*.5),px(b.x+b.w*.5),px(Y),px(b.z+b.d*.5),m];
 if(density!==1)a[8]=density;
 return a;
}
export function openStair(f,j,runs){
 if(f.collar||j>=f.floors)return runs;
 const p=planFor(f);
 if(!p.stair)return runs;
 const hole=rectangle(p.stair.space,-500,500,6);
 const out=[];
 for(const r of runs)subtract(r,hole,out,[]);
 const opening=j===1&&p.uses.get('hall')?.venue?.opening;
 if(opening){
   const main=rectangle(opening,-500,500,6),left=[];
   for(const r of out)subtract(r,main,left,[]);
   return left;
 }
 return out;
}
export function flight(f,j){
 const t=planFor(f).stair;
 if(!t||j>=f.floors-1)return [];
 const bottom=baseY(f,j),top=baseY(f,j+1);
 const rise=(top-bottom)/t.count,half=t.count/2;
 const result=[];
 for(let i=0;i<t.count;i++){
   const there=i<half;
   const u=t.entry+(there?i+.5:t.count-i-.5)*t.step;
   const y=bottom+rise*(i+1);
   const box=rect(t.r,u,there?-.686:.686,t.step,1.264);
   result.push({...box,y,lo:Math.max(bottom,y-.265),u,step:i});
 }
 const y=bottom+(top-bottom)*.5;
 result.push({...rect(t.r,t.entry+t.span+.486,0,.976,2.672),y,lo:y-.227,step:-1});
 return result;
}
// Long buildings previously rested only at their very ends. Isolate a
// damaged bay by installing real internal posts below the large floors.
// Keep courts and assembly halls clear. Occupied rooms stop at the shaft.
function posts(f,p,add){
 const sites=roomPosts(f,p);if(!sites.length)return;
 for(let j=0;j<f.levels;j++){
   const bottom=j===0?f.low:f.top+tierY(f,j),top=px(f.top+tierY(f,j+1))/CELLS-.325;
   for(const spot of sites){
     const post=add('post',[rectangle(spot,bottom,top,6)],j,0);
     if(post)post.roomPost=true;
   }
 }
}
export function fixtureStock(a,y,ceiling,list=[]){
 if(a.seat)return chairStock(a,y,list,rectangle);
 if(a.extra)return amenityStock(a,y,ceiling,list,rectangle);
 if(['board','exhibit','menu','lectern','curtain'].includes(a.tag)){
   // Wall panels and fabric have an elevated bottom edge. A cut must
   // leave the space underneath open. Pulpits rest on the raised stage.
   const off={board:.946,exhibit:.743,menu:1.685,lectern:.615,curtain:0}[a.tag];
   const box={x:a.x,z:a.z,w:a.w-.018,d:a.d-.018};
   const solid=rectangle(box,y+off,Math.min(y+a.height,ceiling-.07),a.core,a.tag==='board'?.057:.16);
   if(solid[4]<=solid[1])return list;
   if(a.tag!=='curtain'&&a.tag!=='lectern'){
      // The underside remains open. Place the uprights precisely within
      // the board, connected on the lattice to both floor and lower edge.
      const long=Math.abs(Math.cos(a.angle))>.5?0:2;
      const span=solid[long+3]-solid[long];
      for(const side of [-1,1]){
         const post=solid.slice();
         const mid=Math.round(solid[long]+span*(.5+side*.41));
         post[long]=mid-1;post[long+3]=mid+1;
         post[1]=px(y);post[4]=solid[1];post[6]=8;post[8]=.38;
         list.push(post);
      }
   }
   list.push(solid);
   return list;
 }
 // A long bank of desks has a solid top, with knee room below.
 let hi=a.height,lo=0,density=.18;
 if(['desk','meal','pupil','computer','bench','podium','stage','coffee'].includes(a.tag)){
   hi=a.tag==='podium'?.976:a.height;lo=hi-.086;density=.85;
 }else if(a.tag==='loft'){hi=1.758;lo=1.553;density=.44;}
 else if(a.tag==='bed'){lo=.18;hi=.535;density=.48;}
 else if(a.tag==='hoop'){lo=2.71;hi=3.795;density=.075;}
 else if(a.tag==='audience'){lo=.28;hi=a.venue?.875:.462;density=a.venue?.41:.77;}
 else if(a.tag==='stands'){hi=.417;density=.29;}
 else if(a.tag==='rim')density=.62;
 else if(a.tag==='sofa'){lo=.135;hi=.458;}
 const block={x:a.x,z:a.z,w:Math.max(.125,a.w-.114),d:Math.max(.095,a.d-.124)};
 if(a.tag==='hoop'){block.w=Math.min(.205,block.w);block.d=Math.min(.205,block.d);}
 const piece=rectangle(block,y+lo,Math.min(y+hi,ceiling-.075),a.core,density);
 const old=count(piece)*density;
 if(lo>0){
    // Real load paths let the native island splitter keep a remote
    // bunk or desk on the floor after a tiny hit to its neighbour.
    const top=['loft','pupil','desk','computer','meal','hoop','coffee','bench'].includes(a.tag);
    if(top){
      const leg=piece.slice();
      leg[1]=px(y);leg[4]=piece[1];
      const long=Math.abs(Math.cos(a.angle))>.5?0:2;
      const reverse=Math.cos(a.angle)+Math.sin(a.angle)<-.5;
      const width=Math.min(piece[3+long]-piece[long],a.tag==='loft'?16:a.tag==='hoop'?8:3);
      if(reverse)leg[long]=piece[long+3]-width;
      else leg[long+3]=piece[long]+width;
      if(a.tag==='loft'){
         // Each bunk carries its low desk on the wardrobe, exactly inside
         // the bunk footprint. Split the original mass across the three
         // joined members so adding a writing surface cannot overload a bay.
         const desk=piece.slice(),side=2-long;
         desk[1]=px(y+.679);desk[4]=px(y+.78);
         if(reverse)desk[long+3]=leg[long];else desk[long]=leg[long+3];
         const f=-(a.variant||1)*(long===0?1:-1)*(reverse?-1:1);
         desk[side]+=(f>0?1:11);desk[side+3]-=(f>0?11:1);
         if(desk[side+3]>desk[side]&&desk[long+3]>desk[long]){
           piece[8]=leg[8]=desk[8]=old/(count(leg)+count(piece)+count(desk));
           list.push(desk);
         }else piece[8]=leg[8]=old/(count(leg)+count(piece));
      }else if(a.tag!=='hoop'&&piece[3+long]-piece[long]>3*width){
         // End supports can be severed independently. Preserve the
         // overall furniture mass when distributing it between supports.
         const other=piece.slice();
         other[1]=leg[1];other[4]=leg[4];
         if(reverse)other[long+3]=piece[long]+width;
         else other[long]=piece[long+3]-width;
         piece[8]=leg[8]=other[8]=old/(count(leg)+count(other)+count(piece));
         list.push(other);
      }else piece[8]=leg[8]=old/(count(leg)+count(piece));
      list.push(leg);
    }else{
      piece[1]=px(y);piece[8]=old/count(piece);
    }
 }
 list.push(piece);
 return list;
}
export function finishRooms(s,register){
 for(const f of features){
   if(f.collar)continue;
   const frame=s.frames[f.index],p=planFor(f);
   let floor=0;
   function add(k,spans,seat,flag){
     if(!spans.length)return null;
     const n=s.add(k,spans,frame,seat,{solid:true,bay:0,strength:1.84e7});
     if(!n)return null;
     n.extended=true;
     if(flag){
       n.inside=flag;n.roomLevel=floor;
       register(s,n,f.roomSlot+floor,flag);
     }
     return n;
   }
   posts(f,p,add);
   for(;floor<f.floors;floor++){
     const j=floor,seat=Math.floor(j/f.step),y=baseY(f,j),ceiling=ceilingY(f,j);
     const layer=floorFor(f,j);
     if(j===0){
       const base=[];
       for(let k=0;k<f.bars.length;k+=4){
         const r=[f.bars[k],px(f.top)-2,f.bars[k+1],f.bars[k+2],px(y),f.bars[k+3],45];
         r[8]=.27;base.push(r);
       }
       add('slab',base,0,16);
     }else if(j%f.step!==0){
       // The outer skyline shares load between several storeys. The
       // infill floors are cuttable too, including the open stairwell.
       const spans=p.rects.map(v=>rectangle(rect(v,0,0,v.w,v.d),y-.15,y,6,.38));
       add('slab',openStair(f,j,spans),seat,16);
     }
     if(f.id==='369')gymStock(layer.rooms[0],y,add,rectangle);
     const wall=layer.walls.map(r=>rectangle(r,y,ceiling-.02,49,.31));
     if(layer.venue)for(const a of layer.venue.pieces){
       const upper=a.tag==='jamb'&&!layer.venue.upper?baseY(f,1):ceiling-.021;
       wall.push(rectangle(a,y,a.h?y+a.h:upper,a.mat,.31));
     }
     add('wall',wall,seat,1);
     const sets=[[],[]],stock=kit(f,j);
     for(const a of stock){
       if(!a.core)continue;
       fixtureStock(a,y,ceiling,sets[a.k&1]);
     }
     for(let k=0;k<2;k++)add('furniture',sets[k],seat,2<<k);
     if(p.stair&&j<f.floors-1){
       const steps=flight(f,j).map(o=>rectangle(o,o.lo,o.y,5,.57));
       add('stair',steps,seat,8);
     }
   }
   frame.recompute();
   for(const l of frame.levels){
     const factor=Math.max(1,...l.posts.map(n=>n.ratio/.68));
     if(factor>1)for(const n of l.posts)n.strength*=factor;
   }
   frame.recompute();
 }
}
