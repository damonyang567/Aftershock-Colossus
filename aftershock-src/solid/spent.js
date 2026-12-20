// What a thread let go, given back while a fight goes on. A browser's
// collector waits for as many bytes again as a thread holds, so a fight
// stood twice in memory, and iOS ends a page for that. It comes when it has
// bytes to count: this piece is counted as it is made, nothing writes it, so
// it takes none of the device, and it goes at once.
const piece=2**28;
function give(){
 try{
  // Without a way to detach it, a large buffer would itself become garbage.
  if(typeof ArrayBuffer.prototype.transferToFixedLength!=='function')return;
  new ArrayBuffer(piece,{maxByteLength:piece}).transferToFixedLength(0);
 }catch{}
}
// A busy multiplayer solver spends the pauses catching up through
// older contacts. Desktop browsers have headroom to reclaim the same
// short-lived work in fewer passes. Phones keep their one-second cap.
// Count the same simulated steps even if an old room changes mode.
const second=60;
let steps=0;
export function stepped(desktopCrew=false){
 if(++steps<(desktopCrew?10:1)*second)return;
 steps=0;give();
}
// A phone's game thread: soon after a city stands, for what it was built
// from, then every ten seconds.
let due=0;
export function stood(now){
 due||=now+1500;
 if(now<due)return;
 due=now+10000;give();
}
