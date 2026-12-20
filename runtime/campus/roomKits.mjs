// A furniture plan is shared between CPU solids and the instanced renderer.
// Coordinates are in metres. A core is the part that blocks movement and
// can be split by the solver. Small mouldings stay on their parent assembly.
import {fitAroundColumns} from './roomClearance.mjs';
import {floorFor,useOf,rect} from './spaces.mjs';
import {seats} from './assembly.mjs';
import {extras,aquatic} from './amenities.mjs';

export function kit(f,j){
 const layer=floorFor(f,j);if(layer.set)return layer.set;
 const use=useOf(f,j),items=[];
 let order=0;
 for(const r of layer.rooms){
   const w=r.w,d=r.d,W=w/2,D=d/2,k=order++,first=k===0;
   const yaw=r.spin?Math.PI/2:0;
   const prior=items.length;
   const place=(tag,u,v,x,y,z,core=0,spin=false,variant=0)=>{
     const a=rect(r,u,v,spin?z:x,spin?x:z);
     if(x<.18||z<.1)return;
     const item={...a,tag,width:x,height:y,depth:z,angle:yaw+(spin?Math.PI*.5:0),core,variant,k};
     items.push(item);
     return item;
   };
   const front=(tag,h,length,col=0)=>place(tag,-W+.113,0,Math.min(length,d-.51),h,.19,0,true,col);
   if(use==='pool'&&aquatic(r,k,place,f.index+k*17))continue;
   if(w<2.54||d<1.72){
     place('locker',0,D-.29,Math.max(.27,Math.min(w-.1,1.6)),1.79,.52,8);continue;
   }
   const compact=w<5.1||d<4;
   if(f.id==='369'&&first)continue; // bespoke multi-court arena
   if(layer.venue&&first){seats(layer.venue,place);continue;}
   if(use==='gym'&&first){
     place('court',0,0,Math.min(38,w-.78),.031,Math.min(22,d-.56),0,false,f.id==='302'?1:0);
     if(w>22&&d>12)for(let s of [-1,1])place('hoop',s*Math.min(14.7,W-1),0,1.7,3.816,.44,11,true,s);
     for(let s of [-1,1])if(D>12.8)for(let x=-W+2.85;x<=W-2.5;x+=6)place('stands',x,s*(D-1.8),4.88,1.52,3.14,8,false,s);
     continue;
   }
   if((use==='basin'||use==='pool')&&w>11&&d>3.2){
     place('tank',0,0,w-1.6,.48,Math.max(1.6,d-2.33),0);
     for(let s of [-1,1])place('rim',0,(D-1.13)*s,w-1.31,.535,.172,20);
     continue;
   }
   if(use==='hall'&&first&&w>7){
      const run=Math.min(4.125,w*.218),length=d*.84;
      place('stage',-W+run*.5+.27,0,run,.62,length,8);
      front('curtain',Math.min(6.3,f.rise-.45),length,1);
      place('lectern',-W+run*.7,0,.891,1.79,.556,0,true);
      const n=Math.max(2,Math.floor((w-run-3.8)/1.285)),pitch=(w-run-2.92)/n;
      for(let i=0;i<n;i++){
        const u=W-1.42-(i+.46)*pitch;
        for(let t of [-1,1])place('audience',u,t*(D*.5+.23),Math.max(.74,D-1.68),.98,.642,(i%2===0?8:0),true,t);
      }
      continue;
   }
   if(use==='archive'||use==='art'){
     if(!compact){
       front('exhibit',2.69,5);
       const N=Math.max(1,Math.floor(w/4.2));
       for(let i=0;i<N;i++){
         const x=-W+(i+.5)*w/N;
         for(const s of [-1,1])place(use==='art'?'easel':'case',x,s*D*.49,Math.min(2.27,w/N-.45),1.4,.82,8,false,i+2*s);
       }
     }else place('case',0,D-.756,Math.min(2.43,w-.4),1.49,.89,8);
     continue;
   }
   if(use==='dorm'){
      // Leave a route from the corridor between facing rows. The 2025
      // accommodation table lists single rooms at 161 and four at 162.
      if(f.id==='161'&&w>3.54&&d>3.27){
        place('bed',-W+.926,-(r.side||-1)*.24,Math.min(2.16,d-.72),.793,1.31,8,true);
        place('desk',W-.627,.17,Math.min(1.73,d-1.024),.766,.747,9,true,-1);
        place('closet',0,(r.side||-1)*(D-.35),Math.min(1.43,w-2.65),2.143,.561,9,false,r.side||-1);
        continue;
      }
      const rotate=w>=3.63&&d>2.61,along=rotate?d:w,across=rotate?w:d;
      const N=Math.max(1,Math.min(f.id==='162'?2:3,Math.floor((along-.21)/2.12)));
      const pitch=Math.min(2.62,(along-.27)/N);
      for(const t of across>3.62?[-1,1]:[r.side||-1]){
        for(let i=0;i<N;i++){
           const x=(i-(N-1)*.5)*pitch;
           const z=t*(across*.5-.697);
           place('loft',rotate?z:x,rotate?x:z,Math.min(pitch-.07,2.32),2.046,1.09,8,rotate,rotate?-t:t);
        }
      }
      if(rotate&&w>4.18)place('closet',0,(r.side||-1)*(D-.334),Math.min(1.56,w-2.93),2.17,.524,9,false,r.side||-1);
      continue;
   }
   if(use==='flat'||use==='residence'||use==='hotel'||use==='clinic'){
      const hotel=use==='hotel'||use==='clinic',a=use==='clinic'?1:0;
      if(hotel||k%2===1||w>7.61){
         const n=w>5.4&&d>3.9&&hotel?2:1;
         for(let i=0;i<n;i++){
           const z=-D+Math.min(D,1.12);
           place('bed',-W+1.304,z+i*(D+.05),2.136,.778,Math.min(1.446,d-.34),8,false,a);
         }
      }
      if(!hotel&&(first||k%2===0)&&d>3.3){
         place('sofa',W-1.386,D-.826,Math.min(2.265,w-.41),.886,.896,8);
         place('coffee',W-1.388,D-2.056,1.276,.436,.58,0);
      }
      if(w>4.16)place('closet',W-.397,-D+1.086,Math.min(1.778,d-.324),2.124,.58,9,true,a);
      if(items.length===prior)place('bed',0,-D+.797,Math.min(w-.24,2.13),.76,1.22,8);
      if(!hotel&&w>5.81&&d>4.72)place('shelf',-W+.331,D-1.162,1.902,2.03,.522,9,true,1);
      continue;
   }
   if(use==='dining'){
     if(!compact){
       place('counter',-W+.888,0,d-.974,1.004,1.012,9,true);
       front('menu',2.73,d-.762);
       const nx=Math.max(1,Math.floor((w-2)/2.87)),nz=Math.max(1,Math.floor((d-.5)/3.036));
       for(let i=0;i<nx;i++)for(let k=0;k<nz;k++)place('meal',-W+2+(i+.5)*(w-2)/nx,-D+(k+.5)*d/nz,1.818,.775,.823,9);
     }else place('meal',0,0,Math.min(1.7,w-.8),.768,.73,9);
     continue;
   }
   if(use==='library'||use==='server'){
     const server=use==='server',aisles=Math.max(1,Math.floor((w-.81)/(server?2:2.535)));
     const run=Math.min(7.52,d-.94);
     for(let i=0;i<aisles;i++){
       const x=-W+(i+.5)*w/aisles;
       const n=Math.max(1,Math.floor(d/(run+.48)));
       for(let z=0;z<n;z++){
         const u=(z-(n-1)*.5)*(run+.895);
         place(server?'rack':'shelf',x,u,run,2.308,.625,server?11:9,true,i);
       }
     }
     continue;
   }
   if(use==='study'||use==='lecture'||use==='lab'){
     const lab=use==='lab',read=use==='study';
     if(!compact){
       front(read?'shelf':'board',2.633,read?d-.66:5.96);
       if(!read)place('podium',-W+1.283,-Math.min(D*.36,1.36),1.633,1.054,.784,9,true);
       const x0=read?.94:2.35;
       const nx=Math.max(1,Math.floor((w-x0-.512)/(lab?2.72:read?2.226:1.392)));
       const two=d>5.28;
       for(let i=0;i<nx;i++){
         const u=-W+x0+(i+.46)*(w-x0-.347)/nx;
         for(const s of two?[-1,1]:[0]){
           const width=two?D-1.154:d-1.42;
           const v=two?s*(D*.5+.164):0;
           place(lab?'bench':read?'computer':'pupil',u,v,width,lab?.935:.776,lab?.982:read?.895:.553,9,true,s);
         }
       }
     }else place('desk',0,-D+.78,Math.min(w-.4,1.873),.779,.68,9,false,1);
     continue;
   }
   // Administration, guard rooms, small rooms at the ends of large halls.
   if(!compact){
     const N=Math.max(1,Math.floor((w-1.23)/2.951));
     for(let i=0;i<N;i++)for(let t of d<5.13?[-1]:[-1,1])
        place('desk',(i-(N-1)*.5)*(w-.836)/N,t*(D-.995),1.836,.768,.762,9,false,t);
     place('locker',W-.377,0,Math.min(d-1.14,1.52),1.964,.56,11,true);
   }else place('desk',0,-D+.619,Math.min(1.57,w-.747),.774,.698,9,false,-1);
 }
 extras(f,layer,use,items);
 if(f.district){
   // A standing body for every row, including the back of a large class.
   // The paint on the sports floor and the water in the pool travel
   // with the deck. The raised coping around the water is solid.
   for(const a of items){
     if(a.core||a.tag==='tank'||a.tag==='court')continue;
     a.core=a.tag==='board'?43:a.tag==='curtain'?46:a.tag==='shelf'?9:8;
   }
   fitAroundColumns(f,layer,items);
   layer.set=items;return items;
 }
 // Surrounding blocks outside the school index keep the simplified stock.
 const core=items.filter(o=>o.core&&!o.extra);
 const limit=Math.min(24,layer.rooms.length+4);
 if(core.length>limit){
   let keep=new Set();
   for(let i=0;i<limit;i++)keep.add(core[Math.floor(i*core.length/limit)]);
   for(const o of core)if(!keep.has(o))o.core=0;
 }
 layer.set=items;
 return items;
}
