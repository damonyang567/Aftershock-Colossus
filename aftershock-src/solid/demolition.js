// Real-time structural building demolition tracker for Solo Speedrun.
// Counts initial structural cells per building frame (excluding terrain/roads
// and tiny decorative prop frames) and reports live % demolished, cleared
// buildings, and remaining target locations.
const MIN_BUILDING_CELLS=2000000;
const BUILDING_CLEAR_RATIO=0.65;
const TOTAL_CLEAR_RATIO=0.85;

// Either win condition can finish a run. The leaderboard stores finish
// times, so a live pace compares the same fraction of the faster route.
export function goalProgress(demo){
 if(!demo)return 0;
 if(demo.complete)return 1;
 return Math.min(1,Math.max((demo.pct||0)/TOTAL_CLEAR_RATIO,demo.total?demo.cleared/demo.total:0));
}

export function initDemolition(site){
 const tracked=[];
 let totalCells=0;
 for(const f of site?.frames||[]){
  let cells=0,wx=0,wz=0;
  for(const n of f.nodes){
   const c=n.data?.cells||0;
   if(c<=0)continue;
   cells+=c;
   wx+=c*(n.data.x||0);
   wz+=c*(n.data.z||0);
  }
  if(cells<MIN_BUILDING_CELLS)continue;
  tracked.push({
   frame:f,
   name:f.name||"Building",
   initialCells:cells,
   x:wx/cells,
   z:wz/cells
  });
  totalCells+=cells;
 }
 return {frames:tracked,totalCells,splits:[]};
}

export function measureDemolition(tracker,solver,status){
 const list=tracker?.frames;
 if(list&&list.length){
  let standing=0,cleared=0;
  const remaining=[];
  for(let i=0;i<list.length;i++){
   const b=list[i];
   let alive=0;
   for(const n of b.frame.nodes){
    if(!n.loose)alive+=n.data?.cells||0;
   }
   standing+=alive;
   const ratio=b.initialCells>0?Math.max(0,Math.min(1,1-alive/b.initialCells)):1;
   if(ratio>=BUILDING_CLEAR_RATIO){
    cleared++;
    // Keep a cumulative, immutable snapshot. The renderer can skip packets,
    // and two buildings with the same display name are still separate splits.
    if(!b.cleared){
     b.cleared=true;
     tracker.splits=tracker.splits.concat({id:i,name:b.name});
    }
   }else if(remaining.length<3){
    remaining.push({name:b.name,x:Math.round(b.x),z:Math.round(b.z),pct:Math.round(ratio*100)});
   }
  }
  const total=list.length;
  const pct=tracker.totalCells>0?Math.max(0,Math.min(1,1-standing/tracker.totalCells)):0;
  const complete=pct>=TOTAL_CLEAR_RATIO||cleared>=total;
  const hints=remaining.length<=2?remaining:[];
  return {kind:"buildings",pct,cleared,total,complete,remaining:hints,splits:tracker.splits};
 }
 // Capsize (Odyssey): no building frames — speedrun goal is sinking the ship.
 const ship=status?.ship;
 if(ship){
  const pct=Math.max(0,Math.min(1,ship.flood||0));
  const tanks=ship.compartments||[];
  let cleared=0;
  for(let i=0;i<tanks.length;i++)if(tanks[i]>=BUILDING_CLEAR_RATIO)cleared++;
  const total=tanks.length||8;
  const complete=pct>=TOTAL_CLEAR_RATIO||cleared>=total;
  return {kind:"ship",pct,cleared,total,complete,remaining:[]};
 }
 return {kind:"buildings",pct:0,cleared:0,total:0,complete:false,remaining:[]};
}
