// The room owns the parked stock. Only the driver's display moves a copy.
// Preserve the launch berth in the existing rocket material byte so even a
// replay after dismount knows which of the three skis was absent.
export const skiRound=247;
export function ridingSlot(r){
 return r?.type==='jet'?r.index:r?.type==='car'?3:r?.type==='heli'?4:-1;
}

// Non-overlapping sections follow the changes in beam, sill and roof.
// Keep the open space below the cabin and between the skids. The rotating
// blades and the small wave motion at a mooring stay visual only.
export function parkedRides(site,box){
 function stock(tag,runs){
  return site.add('wall',runs,null,0,{pinned:true,tag}).id;
 }
 const ids=[];
 for(const z of [104,112,120])ids.push(stock('Jet ski',ski(z,box)));
 const car=(a,b,w,y,h)=>box(-w,5+y,61+a,w,5+h,61+b,11);
 ids.push(stock('Orange coupe',[
  car(-2.54,-2.05,.88,.16,.57),car(-2.05,-1.03,1.045,.025,.85),
  car(-1.03,1.03,1.01,.125,.82),car(1.03,1.94,1.07,.025,.98),
  car(1.94,2.46,.95,.21,.89),car(-.96,-.48,.81,.82,1.04),
  car(-.48,.84,.735,.82,1.32),car(.84,1.03,.78,.82,1.16),
  car(1.03,1.33,.78,.98,1.09)
 ]));
 const air=(a,b,w,y,h)=>box(-w,44+y,150+a,w,44+h,150+b,11);
 const heli=[
  air(-3.76,-3.38,.59,1,1.95),air(-3.38,-2.96,1.04,.83,2.45),
  air(-2.96,-2.28,1.26,.74,2.77),air(-2.28,-1.65,1.42,.68,3),
  air(-1.65,1.59,1.49,.66,2.81),air(-1.65,1.59,1.04,2.81,3.12),
  air(1.59,2.48,1.29,.83,2.98),air(2.48,3.04,.99,1.08,2.77),
  air(3.04,3.84,.61,1.45,2.54),air(3.84,5.27,.39,1.77,2.58),
  air(5.27,6.77,.31,2.04,2.68),air(6.77,7.67,.24,2.21,2.74),
  air(7.67,9.64,.18,1.52,3.71),air(-.34,.34,.31,3.12,4.16)
 ];
 for(const side of [-1,1]){
  const x=side*1.36;
  heli.push(box(x-.09,44.05,147.42,x+.09,44.23,152.36,11));
  for(const z of [148.44,151.38])heli.push(box(x-.11,44.23,z-.1,x+.11,44.66,z+.1,11));
 }
 ids.push(stock('Helicopter',heli));
 return ids;
}

function ski(z,box){
 const runs=[];
 // Stations along the keel, with separate widths for hull and seat/cowl.
 for(const [a,b,w,low,deck,seat,top] of [
  [-2.09,-1.83,.63,-.17,.35,0,0],[-1.83,-1.62,.73,-.26,.36,.32,.68],
  [-1.62,-.77,.78,-.34,.38,.36,.98],[-.77,-.1,.79,-.35,.41,.31,.86],
  [-.1,.34,.8,-.33,.45,.37,.98],[.34,.96,.76,-.28,.53,.53,1.17],
  [.96,1.45,.65,-.2,.61,.46,1.01],[1.45,1.83,.44,.01,.69,.29,.86],
  [1.83,2.075,.18,.28,.74,0,0]
 ]){
  runs.push(box(23+a,low,z-w,23+b,deck,z+w,11));
  if(seat)runs.push(box(23+a,deck,z-seat,23+b,top,z+seat,11));
 }
 runs.push(box(23.23,.98,z-.35,23.34,1.29,z+.35,11));
 return runs;
}
