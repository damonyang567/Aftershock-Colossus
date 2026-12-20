// These maps share the lobby, round clock and multiplayer strike journal.
export const roundMap=id=>id===2||id===4||id===5||id>=100;
// The district maps below use the same rocket, seat journal and
// agreed simulation turns. Unknown maps can supply their own actions.
export const sharedTurns=id=>id===2||id===4||id===5||id===101||id===102;
// One point per litre of material removed. Keep full precision until display.
export function credit(s,id,before){
 const amount=s.total-before;
 if(!id||!(amount>0))return;
 const scores=s.scores||(s.scores={});
 scores[id]=(scores[id]||0)+amount;
}
export function standings(stats){
 let leader=0,high=0,tie=false;
 for(const [key,n] of Object.entries(stats?.scores||{})){
  if(n>high){leader=+key;high=n;tie=false;}
  else if(n===high)tie=true;
 }
 return {leader:tie?0:leader,high:Math.round(high/512),total:Math.round((stats?.removed||0)/512)};
}
// Everybody a round has seen by the number their page plays under, kept
// after they leave it, so a result still says who it was.
function refreshNames(s){
 const names=s.roundHandles||(s.roundHandles=new Map());
 for(const g of having("suit"))if(g.suit.radioID&&g.player?.name)names.set(g.suit.radioID,String(g.player.name).slice(0,15));
 return names;
}
function handle(names,id){return names.get(id)||"P"+String(id).slice(-4);}
export function nameOf(s,id){return handle(refreshNames(s),id);}
// The marker that rebuilds the city carries the round it closes. Each
// page keeps the scores it watched; one that came late has the winner's.
export function settle(s,a){
 if(a.tick!==s.resultTick){
  s.lastScores={...(s.liveStats||s.stats)?.scores};
  s.record=s.roomBest>0&&a.x>s.roomBest;
 }
 s.resultTick=a.tick;s.roomBest=Math.max(s.roomBest||0,a.z||0);
 s.lastWinner=a.owner;s.lastPoints=a.x||0;
}
const place=n=>n+(n%10===1&&n!==11?"st":n%10===2&&n!==12?"nd":n%10===3&&n!==13?"rd":"th");
export function results(s,ids,solo){
 const points=new Map(ids.map(id=>[id,0]));
 for(const [id,n] of Object.entries(s.lastScores||{}))points.set(+id,Math.round(n/512));
 if(s.lastWinner)points.set(s.lastWinner,s.lastPoints);
 const order=[...points].sort((a,b)=>(b[0]===s.lastWinner)-(a[0]===s.lastWinner)||b[1]-a[1]||a[0]-b[0]);
 const mine=order.findIndex(q=>q[0]===s.owner),won=s.lastWinner===s.owner;
 const high=s.record?"New high score!":"High score   "+commas(s.roomBest);
 // Each results frame can show ten names and a winner. Resolve that
 // frame from one roster snapshot, including players who have left.
 let names;
 const label=id=>handle(names||(names=refreshNames(s)),id);
 return {
  title:solo?commas(s.lastPoints):won?"YOU WIN":s.lastWinner?label(s.lastWinner).toUpperCase()+" WINS":"DEAD HEAT",
  note:(s.guest?s.guest+" joined   ·   ":"")+(won||mine<0||!order[mine][1]?"":"You came "+place(mine+1)+"   ·   ")+high,
  rows:order.slice(0,10).map(([id,n])=>({name:id===s.owner?"You":label(id),points:commas(n),mine:id===s.owner}))
 };
}
export const commas=n=>String(n).replace(/\B(?=(\d{3})+(?!\d))/g,",");
// How long the results stand before the next round, in ticks.
export const interval=480;
// The round's plate lies across the top of a narrow glass. What stands
// in its top corners on a wider one starts this far below there.
export const brow=()=>canvas.width<680?58:0;
// The side buttons can start well below the HUD on a tall phone.
// Only reserve the rail for rows that reach it.
export function rail(top=0,bottom=Infinity){
 let edge=0;
 for(const [x,y,w,h] of canvas.cutouts||[])if(y<bottom&&y+h>top&&x+w>=canvas.width-1&&w<canvas.width*.25)edge=Math.max(edge,canvas.width-x);
 return edge;
}
export function menuRail(){
 const y=canvas.safeArea[1];
 return rail(y,y+90);
}
// How far the thumbs' buttons stand in from the glass's right edge to be
// clear of Spawn's: as far as they ever had to on this glass. Spawn's
// column grows and shrinks in play, and a button under a thumb stays.
// Each of the edge's buttons is its own right edge and its top, from
// the glass's corner.
let berth=0,berthOf=0;
export function thumbs(edges){
 const [x,y,w,h]=canvas.safeArea,glass=canvas.width*8192+canvas.height;
 if(berthOf!==glass){berthOf=glass;berth=0;}
 berth=Math.max(berth,canvas.width-x-w);
 const column=rail();
 for(const [cx,cy,cw,ch] of canvas.cutouts||[])if(canvas.width-cx===column)
  for(const [right,top] of edges)if(cy+ch>y+h-top)berth=Math.max(berth,column+4-right);
 return berth;
}
export const roundSeconds=300;
export function clockText(now){
 const left=roundSeconds-Math.floor(now)%roundSeconds;
 return Math.floor(left/60)+":"+String(left%60).padStart(2,"0");
}
