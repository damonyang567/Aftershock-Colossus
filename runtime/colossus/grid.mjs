// A cell has the entire original site.playArea footprint, including the
// outlying quays and tool clearance. The street slab footprint is smaller.
// Keep the existing city, rail and harbour coordinates unchanged and centre
// the grid on (0,0) to stay inside the signed 1/80 m coordinate range.
const wards={
  103:['北门 · 岭南','体育馆 · 松涛园','园东宿舍北','中轴 · 惺亭','英东 · 泳馆','园东湖','南门 · 文科楼','东运动场南','新港西路'],
  2:['西北工业港','北岸新区','东北金融区','西城花园','中央城区','东城商埠','西南街区','南城广场','东南高地'],
  100:['西北塔群','北环双塔','东北塔群','西园双塔','中央双塔','东湾双塔','西南塔群','南环双塔','东南塔群']
};
export const SECTORS=Object.freeze(['A1','A2','A3','B1','B2','B3','C1','C2','C3']);
const bound=n=>Math.min(2,Math.max(0,n));
function plan(id,original,streetBounds,entry,yaw){
  const w=original[1]-original[0],h=original[3]-original[2],x=w*1.5,z=h*1.5; 
  const sectors=SECTORS.map((code,i)=>{
    const cx=(i%3-1)*w,cz=(Math.floor(i/3)-1)*h;
    return {code,name:wards[id][i],i,cx,cz,box:[cx-w/2,cx+w/2,cz-h/2,cz+h/2]};
  });
  return Object.freeze({id,name:id===103?'中山大学南校园':id===2?'Meridian':'Twin Spires',unit:id===103?.5:1,entry,yaw,w,h,
    width:w*3,depth:h*3,area:w*h*9,sectors,
    bounds:[-x,x,-z,z],limits:[-x+5,x-5,-z+5,z-5],
    sector:(px,pz)=>bound(Math.floor(px/w+1.5))+3*bound(Math.floor(pz/h+1.5)),
    contains:(px,pz)=>Math.abs(px)<=x&&Math.abs(pz)<=z,
    original,streetBounds});
}
export const MAPS=Object.freeze({
  103:plan(103,[-448/3,448/3,-240,240],[-448,448,-720,720],[-293.5,1.75,152.5],-.20),
  2:plan(2,[-82,82,-160,105],[-64,64,-160,104],[13,1.75,26],Math.PI+.155),
  100:plan(100,[-64,64,-64,64],[-64,64,-64,64],[0,1.75,22],Math.PI)
});
