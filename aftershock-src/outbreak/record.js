// Two alternating checkpoints per elected writer. Never attach it to the
// writer's avatar, which disappears just when a successor needs this data.
export const schema={heat:'u32',reset:'u32',owner:'u32',stamp:'u32',version:'u32',sum:'u32',data:'u32[2560]'};

// Read each replicated scalar once. A torn header can expose the next
// seal first or the next stamp first. Neither may borrow time from a
// different run or from a clock more than 18 room ticks ahead.
function recent(q,tick,stamp,sealed){
 if(stamp>tick+18)stamp=0;
 if(sealed>stamp&&sealed<=tick+18)stamp=sealed;
 return stamp>0&&tick-stamp<105&&stamp>=q.heat&&stamp>=q.reset?stamp:0;
}

// Both the lobby and the election see partially replicated headers.
// A matched pair can be checked after expiry. An unmatched pair
// reserves only the remaining time of either tick, in either order.
// 1 = check the payload, -1 = wait for the header, 0 = ignore.
export function checkpointState(q,tick){
 const stamp=q.stamp,version=q.version,dated=version>>>31,sealed=dated?version&0x7fffffff:0;
 // Channel.digest never writes zero. Wait for that word instead of
 // copying and hashing an entire empty payload on every landing poll.
 if(stamp>0&&stamp<=tick+18&&version&&(!dated||sealed===stamp)&&
    q.owner&&q.sum!==0&&stamp>=q.heat&&stamp>=q.reset)return 1;
 return recent(q,tick,stamp,sealed)?-1:0;
}

// A stamp or its sealed version can be the only part of a final save
// visible before a disconnect. Keep its original deadline, never the
// time we saw it. A hint cannot elect a writer or authenticate a payload.
export function saveStamp(q,tick){
 const version=q.version;
 return recent(q,tick,q.stamp,version>>>31?version&0x7fffffff:0);
}

// Loading and landing can each see one half of the final save. Keep
// the two bank identities per seat separately from the latest room
// stamp. An unknown writer may resolve to a rival on a later draw.
export function rememberBank(probe,one,stamp,writer){
 if(!stamp)return;
 const rows=probe.bank||(probe.bank=new Map());
 const old=rows.get(one);
 if(old){
  // A late copy from the loading screen may predate the live probe.
  // It can identify an anonymous row, never reassign a newer receipt.
  if(stamp<old.stamp&&old.writer)return;
  if(writer&&!old.writer){
   if(!probe.pendingOwner&&probe.pendingAt===old.stamp)probe.pendingOwner=writer;
   if(!probe.captain&&probe.stamp===old.stamp)probe.captain=writer;
  }
  if(writer)old.writer=writer;
  if(stamp>old.stamp)old.stamp=stamp;
  return;
 }
 if(rows.size>=20){
  let first,earliest=Infinity;
  for(const [row,b] of rows)if(b.stamp<earliest){first=row;earliest=b.stamp;}
  if(stamp<earliest)return;
  rows.delete(first);
 }
 rows.set(one,{stamp,writer});
}
