export const clay=m=>m===7||m===25||m===26;
export function stone(m){
 return m===5||m===6||clay(m)||m===20||m===21||m===27||m===28||m===12||m===16||m===51||m===4;
}
// A fractional span only needs fitting if it belongs to an exposed
// stone material. Check before taking a worker slot as well as on
// the worker, where it selects the matching spans in this packet.
export function cutStone(word){
 const m=word&127;
 return stone(m)&&(!(word&128)||clay(m));
}
