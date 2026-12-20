import {localGiftPlayer,privateGift} from './giftAccess.js';
export {privateGift};

// Keep an accepted gift across a delayed private profile or a room hop.
// The device backup is keyed by account and contains only the unlock bit.
let active,cache=null;
function storeUnlock(row){
 if(!row.key||row.stored||row.writing)return;
 row.writing=true;
 try{
  storage.write(row.key,'1').then(()=>{
   row.stored=true;row.writing=false;
  },()=>{row.writing=false;});
 }catch{row.writing=false;}
}
function connect(row){
 // Preserve existing backups without aliasing a named account to a guest.
 const prefix=!row.guest&&row.id==='guest'?'aftershock.nuke.account.v1.':'aftershock.nuke.v1.';
 row.key=prefix+row.id;
 if(row.unlocked){storeUnlock(row);return;}
 try{
  storage.read(row.key).then(raw=>{
   if(cache===row&&raw==='1')row.stored=row.unlocked=true;
  },()=>{});
 }catch{}
}
function device(player){
 const guest=!!player.guest,id=guest?'guest':player.name||'';
 if(!cache||active!==player||cache.guest!==guest||(cache.id&&cache.id!==id)){
  active=player;
  cache={guest,id,key:'',stored:false,writing:false,unlocked:false,seen:0,source:null};
 }
 // Spawn can supply the name after the first frame. Bind once it arrives,
 // preserving any grant made while the player was still loading.
 if(!cache.id&&id)cache.id=id;
 if(!cache.key&&id&&typeof storage!=='undefined')connect(cache);
 return cache;
}
export function profile(player){
 if(!localGiftPlayer(player))return null;
 const row=device(player);
 try{
  const value=privateGift(player)?.blastGift;
  if(value){
   if(value.unlocked)row.unlocked=true;
   else if(row.unlocked)value.unlocked=true;
   // Reconcile on attachment only. A failed count clears its bit on the
   // live record and must stay cleared so the next visit can retry it.
   const seen=value.seen|0;
   const merged=row.source===value?seen:seen|row.seen;
   if(merged!==seen)value.seen=merged;
   row.seen=merged;row.source=value;
   return value;
  }
 }catch{}
 row.source=null;
 return row;
}
export function saveUnlocked(player){
 const data=profile(player);
 if(!data)return false;
 const row=cache;
 row.unlocked=true;
 try{if(!data.unlocked)data.unlocked=true;}catch{}
 storeUnlock(row);
 return true;
}
