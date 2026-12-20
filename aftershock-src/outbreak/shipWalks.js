// Shared by the chart and the horde's stair guide. Keep a single trunk
// for each walk. Two parallel runs to different stops can send the
// return trip back to the pool instead of the next landing. Mark the
// last tread separately from the turn. Projecting one long slope into
// the flat landing can point the chart back up a completed flight.
export const walks=[];
function branch(parent,points){
 for(const [x,y,z] of points){
  walks.push([parent,x,y,z]);
  parent=walks.length-1;
 }
 return parent;
}

// Pass outboard of the boarded Starboard Walk window at (16.59, 7.62).
// The sill still blocks the route after the last plank comes off. Turn
// inboard toward the windscreen only on the forward leg.
const pool=branch(-1,[[21.5,44,-1.5],[17.5,44,-1.5]]);
const glass=branch(pool,[[16.5,44,-13]]);
const east=branch(glass,[[18.75,44,-13]]);
branch(east,[[18.75,44,-16.5]]);
branch(east,[[21.5,44,-13],[26.75,44,-13],[26.75,44,19]]);
const landing=branch(glass,[[16.5,44,-18.5],[16.5,44.375,-20.25],[15.5,44.375,-20.25]]);
const windscreen=branch(landing,[[15,44,-22.75],[15,44,-32]]);
const atrium=branch(landing,[
 [13.5,44,-20.25],[5.45,44,-20.25],[5.45,44,-22.35],[-4,44,-22.35]
]);
const bar=branch(atrium,[[-11.5,44,-22.35]]);
const poolBar=branch(bar,[[-11.5,44,7],[-11.5,44.5375,8.4],[-11.5,44.5375,18.25]]);
branch(bar,[[-13,44,-22.35],[-13,44,-14]]);

// Carry on past the enclosed side of the suite stairs before turning
// into the opening. The music hall switches flights on alternate decks.
const suiteTurn=[-15,44,-66],suiteLip=[-18.75,44,-66];
const suiteFoot=[-18.75,37,-46.9],suiteHall=[-18.75,37,-44.5];
const suite=branch(bar,[
 [-15,44,-22.35],suiteTurn,suiteLip,[-18.75,44,-65.1],
 suiteFoot,suiteHall
]);
branch(suite,[[9.5,37,-44.5]]);
const gallery=branch(suite,[
 [-18.75,37,-37.6],[-14.75,37,-37.6],[-13.56,37,-37.6],
 [1.94,30.7,-37.6],[2.05,30.5,-37.6],[2.6,30.5,-37.6],[2.6,30.5,-34.5],[1.56,30.5,-34.5],
 [-13.94,24.2,-34.5],[-14.02,24,-34.5],[-14.9,24,-34.5]
]);
const arcade=branch(gallery,[[-14.75,24,-32],[-.72,24,-32]]);
branch(arcade,[[0,24,-32],[0,24,-24]]);
branch(arcade,[
 [-.72,24,-28.9],[-6.75,24,-28.9],[-6.75,24,-22.87],
 [-8.5,24,-22.87],[-8.5,24,-20.6],[-9.42,24,-20.6],
 [-23.93,16.25,-20.6],[-24.05,16,-20.6],[-25,16,-20.6],[-25,16,-17],[-18,16,-17],
 [-18,16,12.95],[-14.75,16,12.95],[-14.75,16,13.75]
]);
// At the last music landing clear the end of the ivory guard first.
branch(gallery,[
 [-14.75,24,-37.6],[-13.64,24,-37.6],[1.94,16.2,-37.6],[2.05,16,-37.6],[2.65,16,-37.6],
 [2.65,16,-34.5],[1.58,16,-34.5],[-13.94,9.2,-34.5],[-14.02,9,-34.5],[-14.9,9,-34.5],
 [-14.75,9,-37.6],[-13.58,9,-37.6],[1.94,2.3125,-37.6],[2.05,2.1125,-37.6],[2.75,2.1125,-37.6],
 [2.75,2.1125,-40],[-14.45,2.1125,-40],[-14.45,2.1125,-63.5],[-15.2,2.1125,-67.5],
 [-14.02,2.1125,-67.5],[-.375,-4,-67.5],[23.5,-4,-67.5],[23.5,-4,-76.25]
]);

// The atrium descends past the grand. Bridge and bow share one
// wheelhouse stair, centred between its rails all the way down.
const salon=branch(atrium,[[-4,44,-79.75]]);
branch(salon,[[-1.6,44,-79.75]]);
const wheelhouse=[-5.375,29,-126.15];
const bowWalk=[[-12.1,29,-126.15],[-12.1,29,-138],[-13,29,-141.2],[-13,27,-145.75],[-13,27,-146.25]];
const bridge=branch(salon,[
 [-4,44,-80.95],[-4,40,-87.5],[-4.5,36.25,-93.66],[-5.25,34,-97.32],
 [-5.375,34,-114.31],[-5.375,29,-124.7],wheelhouse
]);
branch(bridge,[[-2,29,-126.15],[-2,29.5,-135.5]]);
branch(bridge,[...bowWalk,[0,27,-146.25],[0,27,-149]]);

// Between the outboard flume posts and the aft funnel, leave enough
// room for the player's wider stance and some momentum out of a turn.
// Each tower switchback crosses on the solid landing outside the risers.
const flumes=branch(pool,[[17.25,44,70]]);
branch(flumes,[
 [5.45,44,70],[5.45,44,100],[3.95,44,100],[3.8,44.25,100],[-3.56,48.25,100],
 [-4.85,48.25,100],[-4.85,48.25,102.3],[-3.95,48.25,102.3],[-3.8,48.5,102.3],
 [3.56,52.5,102.3],[4.85,52.5,102.3],[4.85,52.5,100],[3.95,52.5,100],[3.8,52.75,100],
 [-3.56,56.75,100],[-4.85,56.75,100],[-4.85,56.75,102.3],
 [-3.95,56.75,102.3],[-3.8,57,102.3],[3.56,61,102.3],[12,61,102.3],[12,61,98]
]);
const stern=branch(flumes,[[17.25,44,130]]);
branch(stern,[[6.5,44,130],[6.5,44,145]]);
const aft=branch(stern,[
 [20,44,130],[20,44,137.4],[20,37,153.1],[20,37,154.1],
 [16,37,154.1],[16,37,152.68],[16,29,136.9],[16,29,136.1],
 [12,29,136.1],[12,29,137.36],[12,22,153.1],[12,22,154.1],
 [16,22,154.1],[16,22,152.62],[16,15,136.9],[16,15,136.1],
 [12,15,136.1],[12,15,137.44],[12,9.3,153.1],[12,9.3,154.1],
 [16,9.3,154.1],[16,9.3,152.48],[16,4.65,136.87],[16,4.65,135.65]
]);
branch(aft,[[16,4.65,128.99],[16,.65,121.44],[16,.65,101.5]]);
const garage=branch(aft,[[3.5,4.65,135.65]]);
branch(garage,[[3.5,4.65,87.85],[3.5,5,86.5],[3.5,5,55]]);
// Pass the foot of the stairs before turning under the high end.
// Continue through the engine hatch before moving across its bulkhead.
branch(garage,[
 [-12,4.65,135.65],[-12,4.65,137.33],[-12,.85,144.95],[-12,.65,145.1],[-12,.65,145.8],[-8.5,.65,145.8],
 [-8.5,.65,135.3],[-10.4,.65,135.3],[-10.4,.65,86.72],[-10.4,-5,76.95],[-10.4,-5,75.75],
 [-12.85,-5,75.75],[-12.85,-5,70],[-14.25,-5,70],[-14.25,-5,68.5],[-14.25,-2.9625,64.25]
]);

// Keep the far corners within the chart's 18 m projection radius. Append
// these two connections so earlier branches keep their original indices.
const starboardTurn=[15,44,-66];
branch(windscreen,[starboardTurn]);
branch(poolBar,[[-10.5,44,33]]);

// stairAim hands back to local pursuit within 2.4 m of the target deck
// or directly under the survivor. Finish the turn before a direct heading
// takes the walker back down the last tread or up onto the bridge dais.
const climb=[suiteHall,suiteFoot,suiteLip],suiteExit=[suiteLip,suiteTurn];
const portExit=[suiteLip,[-23,44,-66]],across=[suiteLip,suiteTurn,starboardTurn];
const bowExit=[wheelhouse,...bowWalk];
export function finishLanding(nav,e,goal){
 let turns,start=0;
 if(e.y===37&&e.x>=-19&&e.x<=10&&e.z>=-47.1&&e.z< -43.5&&
    goal.y>=43.95&&goal.y<44.5&&(e.x-goal.x)**2+(e.z-goal.z)**2<36){
  turns=climb;
  if(e.z< -44.6&&Math.abs(e.x+18.75)<.5)start=1;
 }else if(e.z> -66&&e.z< -57&&e.x> -22&&e.x< -16&&e.y>=41&&e.y<=44&&
    goal.y>=43.95&&goal.z> -65&&Math.abs(goal.y-e.y)<2.4){
  turns=goal.x< -19?portExit:goal.x>11.5&&goal.z< -30?across:suiteExit;
 }else if(e.z> -145.75&&e.z< -123&&e.x>=-14.25&&e.x<=-4.25&&e.y>=27&&e.y<=29.5&&
    goal.z<=-145.75&&goal.y>=26.95&&goal.y<=27.1&&Math.abs(goal.y-e.y)<2.4&&
    (goal.x-e.x)**2+(goal.z-e.z)**2<=28*28){
  turns=bowExit;
  // The long-distance guide can release anywhere along the port wing.
  // Keep the next corner ahead of the walker after a host change too.
  if(e.x< -6.5){
   start=1;
   while(start+1<turns.length&&e.z<turns[start][2]-.1)start++;
  }
 }else return;
 if(e.action||e.windup||e.iceTicks>0||e.actionArg<0||!nav.rememberApproach||
    nav.routes?.has(e)||nav.inPool?.(goal))return;
 // Keep each waypoint inside Navigation.move's one-metre route leash.
 // It still checks every stride against live floors, gates and loose steel.
 const path=[];
 let x=e.x,z=e.z;
 for(let k=start;k<turns.length;k++){
  const [X,,Z]=turns[k],n=Math.ceil(Math.hypot(X-x,Z-z)/.75);
  for(let i=1;i<=n;i++)path.push({x:x+(X-x)*i/n,z:z+(Z-z)*i/n});
  x=X;z=Z;
 }
 if(path.length)nav.rememberApproach(e,goal,path.reverse());
}

// Meridian. Keep the freight yard route, then lead the Lyric walk
// around the parked vehicles and through the center of the bronze doors.
export const freight=[[-1,13.5,0,1.5],[0,13.5,0,-77.5],[1,-7.5,0,-77.5],[2,-7.5,0,-78.5],[3,-13.5,0,-78.5],[4,-13.5,0.15,-103.5],[5,-23.5,0.15,-103.5],[6,-23.5,0.15,-111.5],[7,-30.5,0.15,-111.5],[8,-30.5,0.15,-112.5],[9,-31.5,0.15,-112.5],[10,-31.5,0.15,-113.5],[11,-32.5,0.15,-113.5],[12,-32.5,0.15,-117.5],[13,-47.5,0.15,-117.5],[0,13.5,0,5.5],[15,8,0,5.5],[16,7.5,0.15,5.5],[17,7.5,0.15,6.5],[18,7.5,0.1375,7],[19,7.5,0.125,7.5],[20,7.5,0.125,8],[21,7.5,0.15,8.5],[22,7,0.15,8.5],[23,7,0.15,12.5],[24,6,0.15,12.5],[25,6,0.15,19.5],[26,2.5,0.15,19.5],[27,2.5,0.15,24],[28,1,0.15,24],[29,1,0.15,25.5],[30,1,0,26],[31,1,0,34],[32,-14,0,34],[33,-14,0,34.5],[34,-14,0.15,35],[35,-15.5,0.15,35],[36,-15.5,0.15,36],[37,-27,0.15,36],[38,-27,0.15,42],[39,-28.5,0.15,42],[40,-29,0,42],[41,-37,0,42],[42,-37.5,0.15,42],[43,-40.5,0.15,42],[44,-41,0.1625,42],[45,-41.5,0.1625,42],[46,-41.5,0.15,44]];
