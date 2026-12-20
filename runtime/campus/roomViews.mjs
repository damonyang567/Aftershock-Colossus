// Compose the F3 view from the live contents of an irregular room.
// Score visible fronts and a clear foreground; keep the previous entry
// search as fallback after a collapse. This never relocates any stock.
const programs=new Set(['residence','flat','hotel','lodge','office','pool','clinic']);
const weight={console:2.15,writing:2.06,plantpot:1.31,teaSet:2.43,coffee:.81,bed:1.36,clinical:2.91,trolley:1.77,
    screen:1.43,vanity:2.04,nightstand:1.26,poolGear:3.02,poolLocker:1.68,poolBench:1.14,pigeonholes:2.5,
    desk:1.23,copier:1.81,bookcase:1.48,closet:.913,sofa:1.41,hallChair:1.24};
const front=new Set(['console','writing','vanity','poolGear','poolLocker','pigeonholes','bookcase','clinical','water','hallChair']);
function quality(list,grid,spot){
 const [,,x,y,z,yaw,pitch]=spot,dx=Math.sin(yaw),dz=Math.cos(yaw);
 let score=0;
 for(const a of list){
   const u=a.x-x,v=a.z-z;
   const forward=u*dx+v*dz;
   if(forward<.67)continue;
   const side=u*dz-v*dx;
   const h=Math.min(1.42,a.height*.666);
   const off=Math.abs(side/forward),vertical=Math.abs((h-1.75)/forward-pitch);
   if(off>1.08||vertical>.68)continue;
   const dist=Math.hypot(u,v);
   let value=(weight[a.tag]||1)*Math.min(1.07,5.6/dist)*
       Math.max(.08,Math.min(1.12,(1.123-off)*1.593))*Math.min(1,Math.max(.09,(.72-vertical)*2.66));
   if(front.has(a.tag)){
      const face=(u*Math.sin(a.angle)-v*Math.cos(a.angle))/dist;
      value*=.088+1.193*Math.max(0,face);
   }
   if(a.tag==='sofa'||a.tag==='shelf'||a.tag==='closet'){
      const face=(v*Math.cos(a.angle)-u*Math.sin(a.angle))/dist;
      value*=.436+.705*Math.max(0,face);
   }
   if(grid&&value>.26){
      const length=Math.hypot(dist,h-1.75);
      const hit=grid.ray(x,y,z,u/length,(h-1.75)/length,v/length,length,false);
      if(hit&&hit.d<length-Math.max(.48,.57*Math.hypot(a.w,a.d)))value*=.12;
   }
   score+=value;
 }
 if(grid){
   for(let j=-2;j<=2;j++){
     const angle=yaw+j*.286;
     const ray=grid.ray(x,y,z,Math.sin(angle),0,Math.cos(angle),3.11,false);
     score-=ray?Math.max(0,2.28-ray.d)*(j?.412:1.05):0;
   }
 }
 return score;
}
export function furnishedView(use,r,items,index,grid,trySpot){
 if(!programs.has(use)||index>1)return null;
 const list=items.filter(t=>t.k===index);
 if(list.length<2||list.length>64)return null;
 const W=r.w*.5,D=r.d*.5;
 if(use==='pool'&&!index){
    const aisle=trySpot(r,-W+1.936,.271,W-.661,-.611,-.104,.29);
    if(aisle)return aisle;
 }
 const x=Math.max(.1,W-.498),z=Math.max(.1,D-.495);
 const positions=[[x,z],[-x,-z],[x,-z],[-x,z],[x,0],[-x,0],[0,z],[0,-z],
    [x*.76,z*.631],[-x*.76,-z*.631],[x*.73,-z*.651],[-x*.73,z*.651],
    [x*.456,z],[-x*.456,-z],[x,-z*.484],[-x,z*.484],[x*.53,-z],[-x*.53,z]];
 let best=0,result=null;
 for(const [u,v] of positions){
    const distance=Math.hypot(u,v);if(distance<.86)continue;
    const pitch=-Math.min(.269,Math.max(.118,.766/distance));
    for(const bias of [0,.31,-.31,.58,-.58]){
       const angle=Math.atan2(-v,-u)+bias;
       const U=u+distance*Math.cos(angle),V=v+distance*Math.sin(angle);
       const pos=trySpot(r,u,v,U,V,pitch,.267);
       if(!pos)continue;
       const score=quality(list,grid,pos)-Math.abs(bias)*.48;
       if(score>best){result=pos;best=score;}
    }
 }
 return result;
}
