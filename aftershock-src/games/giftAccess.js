// The live offer uses the visit flow. Keep direct submission opt-in.
export const liveSignup=false;
export const directSignup=()=>liveSignup;

export function localGiftPlayer(player){
 return !!player&&typeof me!=='undefined'&&player===me;
}

// Reuse a confirmed private thing while Spawn still exposes its property.
// A room hop, a disappearing record or an owner change requires a fresh lookup.
let ticket=null,place,guest,name;
export function privateGift(player){
 if(!localGiftPlayer(player)||typeof having!=='function')return null;
 const here=typeof room==='undefined'?'':room?.name;
 if(ticket){
  try{
   if(place===here&&ticket.player===player&&guest===player.guest&&name===player.name&&ticket.blastGift)return ticket;
  }catch{}
  ticket=null;
 }
 let fallback=null;
 try{
  for(const t of having('blastGift')){
   const owner=t.player;
   if(owner===player&&t.blastGift){
    place=here;guest=player.guest;name=player.name;ticket=t;
    return t;
   }
   // Older private rows can lack an owner. Prefer an explicit match
   // and keep looking next time while the player field is loading.
   if(!owner&&!fallback)fallback=t;
  }
 }catch{return null;}
 return fallback;
}
