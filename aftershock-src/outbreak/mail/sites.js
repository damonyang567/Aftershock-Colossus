// The clip faces the walk. Keep the pin 1.7 m out on the same level and
// inside the chart's surveyed streets, even with both garden cuts shut.
// The two pinwheel sites also have plain names for displaced regular mail.
const town={
 crossing:[-18.8,0,-2,0,1,'King St west'],
 pool:[-10,.15,-35.5,1,0,'Park Pharmacy'],
 court:[-3,.15,24.5,1,0,'Café terrace'],
 south:[25,.15,35.5,-1,0,'Park Diner'],
 northBend:[6.5,.15,-42,0,1,'8th Ave north'],
 bend:[-16,.15,24.5,1,0,'M6 bus stop'],
 fork:[35,.15,24,-1,0,'Freight Depot'],
 east:[31,0,3.5,0,-1,'King St east'],
 north:[34,.15,-24.5,-1,0,'Harbor stairs'],
 breeley:[16.5,0,26.9,-1,0,'South pinwheel','8th Ave south'],
 rivendell:[16.5,0,-43,-1,0,'North pinwheel','Exchange Bank']
};
const ship={
 crossing:[-4,44,-30,0,1,'Garden crossing'],
 pool:[-16.5,44,2,1,0,'Port pool walk'],
 court:[25,44,-49,-1,0,'Forward rail'],
 south:[12,44,32,1,0,'Aft sun deck'],
 northBend:[-6,44,-54,1,0,'Port garden'],
 bend:[-9.8,44,26,0,1,'Aft pool bend'],
 fork:[17.5,44,33,-1,0,'Aft starboard'],
 east:[14.5,44,9,1,0,'Starboard pool'],
 north:[5,44,-55,-1,0,'Starboard garden'],
 breeley:[18.5,44,31,1,0,'Aft pinwheel','Aft starboard'],
 rivendell:[18.5,44,-42,1,0,'Forward pinwheel','Forward deck']
};
export function site(map,key){
 const [x,y,z,dx,dz,clue]=(map===5?ship:town)[key];
 return {x,y,z,dx,dz,clue};
}
// Keep the walk pin as a 3D point as well as the source game's x/z pair.
// Both ends can survive a cut that removes the strip between them.
export function supported(nav,item){
 const a=item.apron;
 return !!a&&nav.onFloor(item)&&nav.onFloor(a)&&!nav.inPool?.(item)&&!nav.inPool?.(a)&&nav.connected(item,a);
}
// The fixed floor cannot change between grid edits. Loose parts and
// water can, so retain live probes for those. A pickup always checks
// the whole approach again, independently of this distant-site cache.
export function stillStanding(nav,item){
 if(item.blocked)return false;
 const revision=nav.grid.revision;
 if(revision==null||revision!==item.revision||nav.deposits?.last?.length||
    nav.aim&&nav.hasLoose?.()!==false){
  if(!supported(nav,item))return false;
  item.revision=revision;
  return true;
 }
 return nav.map!==5||!nav.ship||nav.onFloor(item)&&nav.onFloor(item.apron);
}
function support(nav,x,y,z,dx,dz,clue){
 const apron={x:x+dx*1.7,y,z:z+dz*1.7};
 const spot={x,y,z,apron,clue};
 if(!supported(nav,spot))return;
 spot.box=[x,z];spot.p=[apron.x,apron.z];
 return spot;
}
export function placeLetter(nav,item,key,previous,next){
 const {x,y,z,dx,dz,clue}=site(nav.map,key);
 let landmark=key,found=support(nav,x,y,z,dx,dz,clue);
 // A cut under a pedestal must not leave a pickup hanging in mid-air.
 // Prefer adjacent pavement on the same level, then the next dry stop.
 for(let i=1;!found&&i<=24;i++){
  const r=Math.ceil(i/8)*1.5,a=i*Math.PI/4;
  found=support(nav,x+Math.sin(a)*r,y,z+Math.cos(a)*r,dx,dz,clue);
 }
 if(!found||previous===key){
  // Keep a walk between chapters after a whole block disappears. Use
  // the next or the previous cabinet only if no other walk survives.
  const shared=found;
  const stops=nav.map===5?ship:town;
  const tryStop=other=>{
   const [u,h,v,r,f,name,plain]=stops[other];
   landmark=other;
   return support(nav,u,h,v,r,f,!item.vane&&plain||name);
  };
  for(const other in stops){
   if(other===key||other===previous||other===next)continue;
   found=tryStop(other);
   if(found)break;
  }
  if(!found&&next&&next!==previous)found=tryStop(next);
  if(!found&&previous&&previous!==key)found=tryStop(previous);
  if(!found&&shared){found=shared;landmark=key;}
 }
 if(!found)return Object.assign(item,{blocked:true,near:false});
 return Object.assign(item,found,{key,landmark,revision:nav.grid?.revision,blocked:false,near:false});
}
