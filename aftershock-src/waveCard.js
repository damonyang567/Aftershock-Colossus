// Four best rounds, kept apart from the player's existing inventory.
// A private per-player property travels with this account across rooms.
export const schema={townSolo:'u32',townCrew:'u32',shipSolo:'u32',shipCrew:'u32'};
const valid=n=>Number.isInteger(n)&&n>=0&&n<=999999;
let owner,records=new Map(),nextTry=0;
const now=()=>typeof time==='undefined'?0:time.now;
const visitor=()=>typeof me==='undefined'?null:me;
function current(row){
 if(owner!==visitor()||row.owner!==owner||records.get(row.field)!==row)return false;
 return row.guest===(owner?.guest===true);
}
function account(){
 if(typeof me==='undefined'||!me||typeof having!=='function')return null;
 try{for(const t of having('waveCard','player'))if(t.player===me)return t.waveCard;}
 catch{}
 return null;
}
// Only the four existing fields for the current player can be pending.
// The world clock can restart, so never wait more than two seconds.
function again(){
 const t=now()+2;
 if(!nextTry||nextTry>t)nextTry=t;
}
// A guest's device history and the account's private round are independent.
// Only rounds actually earned during this visit may advance an account.
function submit(row){
 const card=account(),saved=card?.[row.field],ticket=row.ticket;
 ticket.saved=valid(saved);
 row.pending=!ticket.saved;
 if(row.pending){again();return;}
 if(saved>ticket.local)ticket.prior=Math.max(ticket.prior,saved);
 row.value=Math.max(row.value,saved);
 if(row.played>saved)card[row.field]=row.played;
}
function flush(row){
 if(!row.guest||row.busy||!row.loaded||row.value<=row.written||!current(row))return;
 const value=row.value;
 row.busy=true;
 function done(ok){
  row.busy=false;
  if(!current(row))return;
  if(!ok){
   // A lost acknowledgement or another tab can hide a higher result.
   row.loaded=false;again();return;
  }
  row.written=Math.max(row.written,value);
  if(row.value>value)flush(row);
 }
 try{storage.write(row.key,String(value)).then(()=>done(true),()=>done(false));}
 catch{done(false);}
}
function read(row){
 if(!row.guest||row.busy||row.loaded||!current(row))return;
 row.busy=true;
 function failed(){row.busy=false;if(current(row))again();}
 function accept(raw){
  if(!current(row))return;
  // Never replace damaged, foreign or unreadable history with a lower result.
  if(raw!==null&&raw!==undefined&&raw!==''&&
     (typeof raw!=='string'||!/^[1-9]\d{0,5}$/.test(raw)))return failed();
  const first=!row.checked;
  row.busy=false;row.loaded=true;row.checked=true;row.written=Number(raw)||0;
  row.value=Math.max(row.value,row.written);
  // Reading our own successful save after a lost acknowledgement must
  // not make the just-earned high look like a tie.
  if(row.ticket&&(first||row.written>row.ticket.local))row.ticket.prior=Math.max(row.ticket.prior,row.written);
  flush(row);
 }
 try{storage.read(row.key).then(accept,failed);}catch{failed();}
}
export function retryCards(ticket){
 // Existing reports can survive a live edit. Keep their earned result
 // independent of any earlier guest data already read from this device.
 const row=ticket?.row;
 if(row&&row.guest===undefined&&owner===visitor()&&row.owner===owner&&records.get(row.field)===row){
  row.guest=owner?.guest===true;
  row.played=row.ticket?.local||0;
  row.pending=row.played>0&&!row.ticket?.saved;
  again();
 }
 if(!nextTry)return;
 const t=now();
 if(t<nextTry&&nextTry<=t+2)return;
 nextTry=0;
 for(const row of records.values()){
  if(!current(row))continue;
  if(row.pending)submit(row);
  if(!row.loaded)read(row);
  flush(row);
 }
}
export function newCard(map,team){
 const who=visitor(),guest=who?.guest===true;
 if(who!==owner){records.clear();owner=who;nextTry=0;}
 const field=(map===5?'ship':'town')+(team?'Crew':'Solo');
 let row=records.get(field);
 if(!row||row.guest!==guest){
  row={field,owner,guest,key:'aftershock.zombies.best.v1.'+field,value:0,written:0,played:0};
  records.set(field,row);
 }
 const ticket={row,prior:row.value,local:0};
 row.ticket=ticket;
 read(row);
 return ticket;
}
export function recordRound(ticket,round){
 const row=ticket.row;
 if(!current(row)||ticket!==row.ticket||!valid(round)||!round)return row.value;
 row.played=Math.max(row.played,round);
 submit(row);
 ticket.local=Math.max(ticket.local,round);
 row.value=Math.max(row.value,round);
 if(!row.loaded)read(row);
 flush(row);
 return row.value;
}
